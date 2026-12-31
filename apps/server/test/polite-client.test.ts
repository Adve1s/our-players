import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createPoliteClient,
  HttpError,
  type PoliteClientOptions,
  userAgent,
} from '../src/http/polite-client';

const UA = userAgent('0.1.0', 'https://github.com/Adve1s/our-players');
const NOW = Date.parse('2026-10-17T12:00:00Z');

type Reply = (init: RequestInit | undefined) => Response | Promise<Response>;
const ok =
  (body = 'ok'): Reply =>
  () =>
    new Response(body, { status: 200 });
const status =
  (code: number, headers: Record<string, string> = {}): Reply =>
  () =>
    new Response('nope', { status: code, headers });
// Resolves only when aborted, so the request can end only through the client's timeout.
const hang: Reply = (init) =>
  new Promise((_, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  });

function setup(replies: Reply[], opts: Partial<PoliteClientOptions> = {}) {
  const times: number[] = [];
  const fetch = vi.fn<typeof globalThis.fetch>(async (_input, init) => {
    times.push(Date.now());
    const reply = replies.shift();
    if (!reply) throw new Error('unexpected fetch');
    return reply(init);
  });
  const client = createPoliteClient({ userAgent: UA, fetch, random: () => 0, ...opts });
  return { client, fetch, times };
}

// Lets every sleep, spacing wait and timeout fire; returns the settled outcome.
async function settle<T>(p: Promise<T>): Promise<T | unknown> {
  const caught = p.catch((e: unknown) => e);
  await vi.runAllTimersAsync();
  return caught;
}

const gaps = (times: number[]) => times.slice(1).map((t, i) => t - (times[i] ?? 0));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe('redirects', () => {
  const URL_NOW = 'https://api-web.nhle.com/v1/standings/now';
  const to = (location: string) => status(307, { location });

  it('follows one on the same host, spaced and counted like any request', async () => {
    const { client, fetch, times } = setup([to('/v1/standings/2026-10-17'), ok('table')]);
    expect(await settle(client.get(URL_NOW))).toMatchObject({ status: 200, text: 'table' });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      URL_NOW,
      'https://api-web.nhle.com/v1/standings/2026-10-17',
    ]);
    expect(fetch.mock.calls[0]?.[1]?.redirect).toBe('manual');
    expect(gaps(times)[0]).toBeGreaterThanOrEqual(1000);
    expect(client.requestCount).toBe(2);
  });

  it.each([
    'https://evil.example/x',
    'http://api-web.nhle.com/v1/x',
    'http://10.0.0.1:5432/',
    'https://api-web.nhle.com:8443/x',
  ])('refuses one to %s without asking it', async (location) => {
    const { client, fetch } = setup([to(location)]);
    const e = await settle(client.get(URL_NOW));
    expect(e).toBeInstanceOf(HttpError);
    expect((e as Error).message).toContain('redirect');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('gives up on a loop', async () => {
    const { client, fetch } = setup(Array.from({ length: 10 }, () => to(URL_NOW)));
    expect(await settle(client.get(URL_NOW))).toBeInstanceOf(HttpError);
    expect(fetch.mock.calls.length).toBeLessThan(6);
  });
});

describe('body size', () => {
  it('reads a body up to the limit whole, a character split over two chunks included', async () => {
    const [a, b] = [Uint8Array.of(0x22, 0xc4), Uint8Array.of(0xbc, 0x22)];
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(a);
        c.enqueue(b);
        c.close();
      },
    });
    const { client } = setup([() => new Response(body)], { maxBytes: 4 });
    expect(await settle(client.get('https://a.example/x'))).toMatchObject({
      text: '"ļ"',
      bytes: 4,
    });
  });

  it('stops reading a larger one and does not ask again', async () => {
    let chunks = 0;
    const long = new ReadableStream<Uint8Array>({
      pull(c) {
        // Finite, so a client without the limit fails this test instead of filling the memory.
        if (chunks++ < 50) c.enqueue(new Uint8Array(1000));
        else c.close();
      },
    });
    const { client, fetch } = setup([() => new Response(long)], { maxBytes: 5000 });
    const e = await settle(client.get('https://a.example/x'));
    expect(e).toBeInstanceOf(HttpError);
    expect((e as Error).message).toContain('larger than 5000 bytes');
    expect(chunks).toBeLessThan(10);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('createPoliteClient', () => {
  it('spaces two requests to the same host by ≥ 1000 ms', async () => {
    const { client, times } = setup([ok(), ok()]);
    await settle(client.get('https://api-web.nhle.com/v1/a'));
    await settle(client.get('https://api-web.nhle.com/v1/b'));
    expect(gaps(times)[0]).toBeGreaterThanOrEqual(1000);
  });

  it('spaces concurrent requests to the same host by ≥ 1000 ms', async () => {
    const { client, times } = setup([ok(), ok(), ok()]);
    await settle(
      Promise.all([
        client.get('https://api-web.nhle.com/v1/a'),
        client.get('https://api-web.nhle.com/v1/b'),
        client.get('https://api-web.nhle.com/v1/c'),
      ]),
    );
    expect(times).toHaveLength(3);
    for (const gap of gaps(times)) expect(gap).toBeGreaterThanOrEqual(1000);
  });

  it('does not delay requests to different hosts', async () => {
    const { client, times } = setup([ok(), ok()]);
    await settle(
      Promise.all([
        client.get('https://api-web.nhle.com/v1/a'),
        client.get('https://api.nhle.com/stats/b'),
      ]),
    );
    expect(times).toEqual([NOW, NOW]);
  });

  it('retries 429 with exponential backoff', async () => {
    const { client, times } = setup([status(429), status(429), status(429), ok('done')]);
    const res = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(res).toMatchObject({ status: 200, text: 'done' });
    expect(times).toHaveLength(4);
    const [g0, g1, g2] = gaps(times);
    expect(g0).toBeGreaterThanOrEqual(1000);
    expect(g1).toBeGreaterThanOrEqual(2000);
    expect(g2).toBeGreaterThanOrEqual(4000);
  });

  it('holds other queued requests to the host during a retry pause', async () => {
    const { client, times } = setup([status(429, { 'Retry-After': '5' }), ok(), ok()]);
    await settle(
      Promise.all([
        client.get('https://api-web.nhle.com/v1/a'),
        client.get('https://api-web.nhle.com/v1/b'),
      ]),
    );
    expect(times).toHaveLength(3);
    expect(times[1]).toBeGreaterThanOrEqual(NOW + 5000);
    expect(gaps(times)[1]).toBeGreaterThanOrEqual(1000);
  });

  it('retries 503', async () => {
    const { client, times } = setup([status(503), ok()]);
    const res = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(res).toMatchObject({ status: 200 });
    expect(times).toHaveLength(2);
  });

  it('gives up after maxRetries and throws HttpError with the last status', async () => {
    const { client, times } = setup([status(503), status(503), status(503), status(500)]);
    const err = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(err).toBeInstanceOf(HttpError);
    expect(err).toMatchObject({ status: 500, url: 'https://api-web.nhle.com/v1/a' });
    expect(times).toHaveLength(4);
  });

  it('honors Retry-After seconds', async () => {
    const { client, times } = setup([status(429, { 'Retry-After': '5' }), ok()]);
    await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(gaps(times)[0]).toBeGreaterThanOrEqual(5000);
  });

  it('honors Retry-After as an HTTP date', async () => {
    const at = new Date(NOW + 10_000).toUTCString();
    const { client, times } = setup([status(503, { 'Retry-After': at }), ok()]);
    await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(gaps(times)[0]).toBeGreaterThanOrEqual(10_000);
  });

  it.each([
    ['a past date', new Date(NOW - 60_000).toUTCString()],
    ['an unparsable value', 'soon'],
  ])('ignores %s in Retry-After', async (_label, value) => {
    // baseDelayMs 3000 makes the computed backoff distinguishable from the 1000 ms spacing.
    const { client, times } = setup([status(429, { 'Retry-After': value }), ok()], {
      baseDelayMs: 3000,
    });
    await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(gaps(times)[0]).toBe(3000);
  });

  it('throws without waiting when Retry-After exceeds 60 s', async () => {
    const { client, times } = setup([status(429, { 'Retry-After': '61' }), ok()]);
    const err = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(err).toBeInstanceOf(HttpError);
    expect(err).toMatchObject({ status: 429 });
    expect(times).toEqual([NOW]);
    expect(Date.now()).toBe(NOW);
  });

  it('aborts a request after timeoutMs and retries', async () => {
    const { client, times } = setup([hang, ok('late')]);
    const res = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(res).toMatchObject({ status: 200, text: 'late' });
    expect(gaps(times)[0]).toBeGreaterThanOrEqual(15_000);
  });

  it('throws HttpError with null status when every attempt times out', async () => {
    const { client, times } = setup([hang, hang], { maxRetries: 1 });
    const err = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(err).toBeInstanceOf(HttpError);
    expect(err).toMatchObject({ status: null });
    expect(times).toHaveLength(2);
  });

  it('does not retry 404', async () => {
    const { client, times } = setup([status(404), ok()]);
    const err = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(err).toBeInstanceOf(HttpError);
    expect(err).toMatchObject({ status: 404 });
    expect(times).toHaveLength(1);
  });

  it('sends the User-Agent header', async () => {
    const { client, fetch } = setup([ok()]);
    await settle(client.get('https://api-web.nhle.com/v1/a'));
    const headers = new Headers(fetch.mock.calls[0]?.[1]?.headers);
    expect(headers.get('User-Agent')).toBe(
      'OurPlayers/0.1.0 (+https://github.com/Adve1s/our-players)',
    );
  });

  it('returns url, status, text and its UTF-8 byte length', async () => {
    const { client } = setup([ok('Kārlis')]);
    const res = await settle(client.get('https://api-web.nhle.com/v1/a'));
    expect(res).toEqual({
      url: 'https://api-web.nhle.com/v1/a',
      status: 200,
      text: 'Kārlis',
      bytes: 7,
    });
  });

  it('counts every attempt in requestCount and requestsByHost', async () => {
    const { client } = setup([status(503), ok(), ok()]);
    await settle(client.get('https://api-web.nhle.com/v1/a'));
    await settle(client.get('https://api.nhle.com/stats/b'));
    expect(client.requestCount).toBe(3);
    expect(Object.fromEntries(client.requestsByHost)).toEqual({
      'api-web.nhle.com': 2,
      'api.nhle.com': 1,
    });
  });
});
