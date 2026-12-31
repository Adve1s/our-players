import {
  dataHealthResponseSchema,
  errorResponseSchema,
  type Game,
  healthResponseSchema,
} from '@our-players/shared';
import { and, eq, sql } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/api/app';
import type { Db, DbHandle } from '../src/db/client';
import { upsertGames } from '../src/db/games';
import { finishJobRun, type JobStatus, startJobRun } from '../src/db/job-runs';
import { upsertPlayers } from '../src/db/players';
import { games, jobRuns, seasonStats } from '../src/db/schema';
import { upsertSeasonStats } from '../src/db/season-stats';
import { upsertTeams } from '../src/db/teams';
import { createLogger } from '../src/log';
import { createTestDb, unreachableDb } from './db';
import { cbj, girgensons, NO_OVERRIDES, nhlGame, nhlSeasonStats, nyi } from './db-data';

// Before the wall clock, so job runs (finished_at = DB now()) are never older than the 50 h schedule limit.
const NOW = new Date('2026-03-17T12:00:00Z');

async function run(db: Db, job: string, status: JobStatus, league = 'NHL') {
  const id = await startJobRun(db, job, { league });
  if (status !== 'running') await finishJobRun(db, id, { status, counts: {}, error: null });
}

let handle: DbHandle;
beforeEach(async () => {
  handle = await createTestDb();
});
afterEach(() => handle.close());

function appOn(db: Db, lines: string[] = []) {
  return createApp({ db, now: () => NOW, log: createLogger((_, line) => lines.push(line)) });
}

async function setup() {
  const roster = await startJobRun(handle.db, 'roster', { league: 'NHL' });
  await finishJobRun(handle.db, roster, { status: 'succeeded', counts: {}, error: null });
  const results = await startJobRun(handle.db, 'results', { league: 'NHL' });
  await finishJobRun(handle.db, results, { status: 'failed', counts: {}, error: 'boom' });
  await run(handle.db, 'standings', 'succeeded');
  await run(handle.db, 'standings', 'succeeded', 'NBA');
  const lines: string[] = [];
  return { app: appOn(handle.db, lines), lines };
}

it('GET /health answers ok with the last success per job, skipping jobs that never succeeded', async () => {
  const { app } = await setup();
  const res = await app.request('/health');
  expect(res.status).toBe(200);
  const body = healthResponseSchema.parse(await res.json());
  expect(body.ok).toBe(true);
  expect(body.lastSuccess).toHaveProperty('roster');
  expect(body.lastSuccess).not.toHaveProperty('results');
});

it('GET /health answers 503 UNAVAILABLE when the database is down', async () => {
  const res = await appOn(unreachableDb()).request('/health');
  expect(res.status).toBe(503);
  const body = errorResponseSchema.parse(await res.json());
  expect(body.error.code).toBe('UNAVAILABLE');
});

it('an unknown route answers 404 NOT_FOUND in the error format', async () => {
  const { app } = await setup();
  const res = await app.request('/nope');
  expect(res.status).toBe(404);
  expect(errorResponseSchema.parse(await res.json()).error.code).toBe('NOT_FOUND');
});

it('request logs carry the path but never the query string', async () => {
  const { app, lines } = await setup();
  await app.request('/health?countries=LVA&fav=nhl-8475810');
  const logged = lines.map((l) => JSON.parse(l) as Record<string, unknown>);
  expect(logged).toContainEqual(
    expect.objectContaining({ msg: 'request', path: '/health', status: 200 }),
  );
  for (const line of lines) {
    expect(line).not.toContain('?');
    expect(line).not.toContain('LVA');
    expect(line).not.toContain('8475810');
  }
});

it('request logs cut a long path, so a few thousand requests cannot rotate the log away', async () => {
  const { app, lines } = await setup();
  await app.request(`/${'a'.repeat(16_000)}`);
  await app.request(`/v1/days/${'a'.repeat(16_000)}`);
  expect(lines).toHaveLength(2);
  for (const line of lines) expect(line.length).toBeLessThan(400);
});

it.each(['/health', '/health/data'])(
  'concurrent requests for %s share one set of queries',
  async (path) => {
    await dataSetup();
    let selects = 0;
    const counting = new Proxy(handle.db, {
      get(target, key, receiver) {
        if (key === 'select') selects++;
        return Reflect.get(target, key, receiver);
      },
    });
    const app = appOn(counting);
    await app.request(path);
    const alone = selects;
    selects = 0;
    const all = await Promise.all(Array.from({ length: 20 }, () => app.request(path)));
    expect(all.map((r) => r.status)).toEqual(Array(20).fill(200));
    expect(alone).toBeGreaterThan(0);
    expect(selects).toBe(alone);
  },
);

// setup() also stores one failed NHL results run, short of the three that count as stale.
async function dataSetup() {
  const s = await setup();
  await run(handle.db, 'schedule', 'succeeded');
  await run(handle.db, 'schedule', 'succeeded', 'NBA');
  return s;
}

it('GET /health/data answers ok when the schedule ran and no game is late', async () => {
  const { app } = await dataSetup();
  const res = await app.request('/health/data');
  expect(res.status).toBe(200);
  expect(dataHealthResponseSchema.parse(await res.json()).ok).toBe(true);
});

it('GET /health/data answers 503 STALE naming a game with no box score 5 h after its start', async () => {
  const { app } = await dataSetup();
  await upsertTeams(handle.db, [cbj, nyi]);
  const startTimeUtc = new Date(NOW.getTime() - 5 * 3_600_000).toISOString();
  await upsertGames(handle.db, [{ ...nhlGame, status: 'SCHEDULED', startTimeUtc }]);
  const res = await app.request('/health/data');
  expect(res.status).toBe(503);
  const body = errorResponseSchema.parse(await res.json());
  expect(body.error.code).toBe('STALE');
  expect(body.error.message).toContain(nhlGame.publicId);
  expect((await app.request('/health')).status).toBe(200);
});

it('GET /health/data answers 503 when the newest 3 finished NHL results runs all fell short', async () => {
  const { app } = await dataSetup();
  // An older success and a newer running run must both be left out of the last 3.
  for (const status of ['succeeded', 'partial', 'partial', 'partial', 'running'] as const) {
    await run(handle.db, 'results', status);
  }
  await run(handle.db, 'results', 'succeeded', 'NBA');
  const res = await app.request('/health/data');
  expect(res.status).toBe(503);
  const body = errorResponseSchema.parse(await res.json());
  expect(body.error.message).toContain('NHL: last 3 results runs failed or partial');
  expect(body.error.message).not.toContain('NBA');
});

it('GET /health/data ignores results runs started more than 48 h ago', async () => {
  const { app } = await dataSetup();
  for (let i = 0; i < 3; i++) await run(handle.db, 'results', 'partial');
  // started_at defaults to the DB's now(), so the test moves the runs back before the fixed clock.
  await handle.db
    .update(jobRuns)
    .set({ startedAt: new Date(NOW.getTime() - 49 * 3_600_000) })
    .where(eq(jobRuns.job, 'results'));
  const res = await app.request('/health/data');
  expect(res.status).toBe(200);
});

// finished_at is the DB's now(), after the fixed clock, so any counted run is fresh.
it('GET /health/data counts a partial schedule run as a success', async () => {
  const { app } = await setup();
  await run(handle.db, 'schedule', 'partial');
  await run(handle.db, 'schedule', 'partial', 'NBA');
  expect((await app.request('/health/data')).status).toBe(200);
});

it('GET /health/data does not count a failed schedule run as a success', async () => {
  const { app } = await setup();
  await run(handle.db, 'schedule', 'failed');
  await run(handle.db, 'schedule', 'succeeded', 'NBA');
  const res = await app.request('/health/data');
  expect(res.status).toBe(503);
  expect(errorResponseSchema.parse(await res.json()).error.message).toContain(
    'NHL: no successful schedule run in 50 h',
  );
});

it('GET /health/data answers 503 when only the NBA schedule keeps failing', async () => {
  const { app } = await setup();
  await run(handle.db, 'schedule', 'succeeded');
  await run(handle.db, 'schedule', 'failed', 'NBA');
  const res = await app.request('/health/data');
  expect(res.status).toBe(503);
  const message = errorResponseSchema.parse(await res.json()).error.message;
  expect(message).toContain('NBA: no successful schedule run in 50 h');
  expect(message).not.toContain('NHL');
});

it('GET /health/data does not count a partial standings run as a success', async () => {
  const { app } = await dataSetup();
  await handle.db
    .update(jobRuns)
    .set({ status: 'partial' })
    .where(and(eq(jobRuns.job, 'standings'), eq(sql`${jobRuns.args}->>'league'`, 'NHL')));
  const res = await app.request('/health/data');
  expect(res.status).toBe(503);
  const message = errorResponseSchema.parse(await res.json()).error.message;
  expect(message).toContain('NHL: no successful standings run in 50 h');
  expect(message).not.toContain('NBA');
});

describe('GET /health/data and the season stats', () => {
  const HOUR = 3_600_000;
  const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * HOUR);
  const finalGame = (id: string, start: Date, over: Partial<Game> = {}): Game => ({
    ...nhlGame,
    publicId: `nhl-${id}`,
    externalId: id,
    status: 'FINAL',
    startTimeUtc: start.toISOString(),
    ...over,
  });

  async function health(list: Game[], stored: { at: Date; seasonType: 'REG' | 'POST' }[]) {
    const { app } = await dataSetup();
    await upsertTeams(handle.db, [cbj, nyi]);
    await upsertPlayers(handle.db, [girgensons], NO_OVERRIDES);
    await upsertGames(handle.db, list);
    // Box scores in, so only the season stats can be late.
    await handle.db.update(games).set({ boxscoreFetchedAt: NOW });
    for (const { at, seasonType } of stored) {
      await upsertSeasonStats(handle.db, [{ ...nhlSeasonStats, seasonType }]);
      await handle.db
        .update(seasonStats)
        .set({ fetchedAt: at })
        .where(eq(seasonStats.seasonType, seasonType));
    }
    const res = await app.request('/health/data');
    const body: unknown = await res.json();
    return res.status === 200 ? 'ok' : errorResponseSchema.parse(body).error.message;
  }

  it('is stale when games were played but the stats stopped changing', async () => {
    const message = await health(
      [finalGame('1', daysAgo(30)), finalGame('2', daysAgo(3))],
      [{ at: daysAgo(20), seasonType: 'REG' }],
    );
    expect(message).toBe('NHL: REG season stats not updated since 2026-02-25');
  });

  it('is stale when the playoffs run without playoff stats, though the regular season has them', async () => {
    const message = await health(
      [finalGame('1', daysAgo(9)), finalGame('2', daysAgo(3), { seasonType: 'POST' })],
      [{ at: daysAgo(8), seasonType: 'REG' }],
    );
    expect(message).toBe('NHL: POST season stats never stored');
  });

  it('is fine two days after a game, before the second daily run has had its chance', async () => {
    const message = await health(
      [finalGame('1', daysAgo(9)), finalGame('2', daysAgo(2))],
      [{ at: daysAgo(8), seasonType: 'REG' }],
    );
    expect(message).toBe('ok');
  });

  it('is fine in the summer, months after the last game and the last change', async () => {
    const message = await health(
      [finalGame('1', daysAgo(90)), finalGame('2', daysAgo(60), { seasonType: 'POST' })],
      [
        { at: daysAgo(89), seasonType: 'REG' },
        { at: daysAgo(59), seasonType: 'POST' },
      ],
    );
    expect(message).toBe('ok');
  });

  it('asks no stats of a season that has only had preseason games', async () => {
    const preseason = finalGame('1', daysAgo(5), { seasonType: 'PRE', season: '2026-27' });
    expect(await health([preseason], [])).toBe('ok');
  });
});

it('GET /health/data answers 503 UNAVAILABLE when the database is down', async () => {
  const res = await appOn(unreachableDb()).request('/health/data');
  expect(res.status).toBe(503);
  expect(errorResponseSchema.parse(await res.json()).error.code).toBe('UNAVAILABLE');
});
