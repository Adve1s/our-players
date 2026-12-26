import type { DayResponse } from '@our-players/shared';
import { onlineManager, QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { dayQuery, dockDayQueries } from '../src/api/queries';
import { refreshBanner } from '../src/lib/day-message';
import { neighbours } from '../src/lib/day-swipe';
import { dayLabel } from '../src/lib/format';
import { DEFAULT_PREFS } from '../src/state/prefs';

// Real observers over a fake fetch, so the flags the screen reads are TanStack's own.
const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const dayOf = (gameDate: string): DayResponse => ({
  gameDate,
  prevGameDate: null,
  nextGameDate: null,
  games: [],
});
const never = () => new Promise<DayResponse>(() => {});

async function settled<R>(observer: { refetch(): Promise<unknown>; getCurrentResult(): R }) {
  await observer.refetch();
  return observer.getCurrentResult();
}

const A = '2026-03-16';
const B = '2026-03-17';
const failing = async (): Promise<DayResponse> => {
  throw new Error('server down');
};
const freshMeta = (qc: QueryClient) =>
  settled(new QueryObserver(qc, { queryKey: ['meta'], queryFn: async () => ({}) }));

// Day A on screen, as Today has it before a step.
async function showingA(qc: QueryClient) {
  const observer = new QueryObserver(qc, {
    ...dayQuery(A, DEFAULT_PREFS),
    queryFn: async () => dayOf(A),
  });
  const unsubscribe = observer.subscribe(() => {});
  await settled(observer);
  return { observer, unsubscribe };
}

// onlineManager is global: always back online, so other tests see a normal network.
function offline<T>(run: () => T): T {
  try {
    onlineManager.setOnline(false);
    return run();
  } finally {
    onlineManager.setOnline(true);
  }
}

describe('dayQuery', () => {
  it('keeps the previous day on screen while the next day loads', async () => {
    const qc = client();
    const observer = new QueryObserver(qc, {
      ...dayQuery('2026-03-16', DEFAULT_PREFS),
      queryFn: async () => dayOf('2026-03-16'),
    });
    const unsubscribe = observer.subscribe(() => {});
    await settled(observer);
    observer.setOptions({ ...dayQuery('2026-03-17', DEFAULT_PREFS), queryFn: never });
    const result = observer.getCurrentResult();
    unsubscribe();
    expect(result.data?.gameDate).toBe('2026-03-16');
    expect(result.isPlaceholderData).toBe(true);
  });

  it('shows no day once there is no date to load', async () => {
    const qc = client();
    const observer = new QueryObserver(qc, {
      ...dayQuery('2026-03-16', DEFAULT_PREFS),
      queryFn: async () => dayOf('2026-03-16'),
    });
    const unsubscribe = observer.subscribe(() => {});
    await settled(observer);
    observer.setOptions(dayQuery(null, DEFAULT_PREFS));
    const result = observer.getCurrentResult();
    unsubscribe();
    expect(result.data).toBeUndefined();
  });

  it('a step whose fetch fails drops the previous day', async () => {
    const qc = client();
    const { observer, unsubscribe } = await showingA(qc);
    observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: failing });
    const result = await settled(observer);
    unsubscribe();
    expect(result.data).toBeUndefined();
    expect(result.isLoadingError).toBe(true);
  });
});

// One dock day's options; the list has one entry per day asked.
function dockOf(date: string, online: boolean) {
  const [options] = dockDayQueries([date], DEFAULT_PREFS, () => online);
  if (!options) throw new Error('no options');
  return options;
}

describe('dockDayQueries', () => {
  it('shares the day key, so the shown day and a dock day are one request', () => {
    expect(dockOf(A, true).queryKey).toEqual(dayQuery(A, DEFAULT_PREFS).queryKey);
  });

  it('loads only the days asked for, not the whole strip', () => {
    const enabled = (day: string) =>
      dockDayQueries([A, B], DEFAULT_PREFS, (d) => d === day).map((q) => q.enabled);
    expect(enabled(A)).toEqual([true, false]);
    expect(enabled(B)).toEqual([false, true]);
  });

  it('never shows another day while its own loads, so a dot is only ever its own day', async () => {
    const qc = client();
    const observer = new QueryObserver(qc, { ...dockOf(A, true), queryFn: async () => dayOf(A) });
    const unsubscribe = observer.subscribe(() => {});
    await settled(observer);
    observer.setOptions({ ...dockOf(B, true), queryFn: never });
    const result = observer.getCurrentResult();
    unsubscribe();
    expect(result.data).toBeUndefined();
    expect(result.isPlaceholderData).toBe(false);
  });

  it('offline, reads only what is cached', async () => {
    const qc = client();
    const { unsubscribe } = await showingA(qc);
    const queryFn = vi.fn(async () => dayOf(B));
    const cached = new QueryObserver(qc, { ...dockOf(A, false), queryFn });
    const missing = new QueryObserver(qc, { ...dockOf(B, false), queryFn });
    const stopCached = cached.subscribe(() => {});
    const stopMissing = missing.subscribe(() => {});
    // A mounted observer would have started its fetch by the next macrotask.
    await new Promise((done) => setTimeout(done, 0));
    expect(cached.getCurrentResult().data?.gameDate).toBe(A);
    expect(missing.getCurrentResult().data).toBeUndefined();
    expect(queryFn).not.toHaveBeenCalled();
    stopCached();
    stopMissing();
    unsubscribe();
  });
});

describe('refreshBanner', () => {
  it('no banner when meta failed its first load and the day is fresh', async () => {
    const qc = client();
    const meta = await settled(
      new QueryObserver(qc, {
        queryKey: ['meta'],
        queryFn: async () => {
          throw new Error('meta down');
        },
      }),
    );
    const day = await settled(
      new QueryObserver(qc, { queryKey: ['day'], queryFn: async () => dayOf('2026-03-16') }),
    );
    expect(meta.isError).toBe(true);
    expect(refreshBanner(meta, day, A, A)).toBeNull();
  });

  it('a failed refetch of shown data says the data is saved and offers a retry', async () => {
    const qc = client();
    let up = true;
    const observer = new QueryObserver(qc, {
      queryKey: ['day'],
      queryFn: async () => {
        if (!up) throw new Error('server down');
        return dayOf('2026-03-16');
      },
    });
    const meta = await settled(
      new QueryObserver(qc, { queryKey: ['meta'], queryFn: async () => ({}) }),
    );
    await settled(observer);
    up = false;
    const day = await settled(observer);
    expect(refreshBanner(meta, day, A, A)).toEqual({
      text: 'Couldn’t refresh — showing saved data.',
      retry: true,
    });
  });

  it('a step to another day that errors names the day and offers a retry', async () => {
    const qc = client();
    const meta = await freshMeta(qc);
    const { observer, unsubscribe } = await showingA(qc);
    observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: failing });
    const day = await settled(observer);
    unsubscribe();
    expect(refreshBanner(meta, day, B, A)).toEqual({
      text: `Couldn’t load ${dayLabel(B)}.`,
      retry: true,
    });
  });

  it('a step to another day while offline names the day it could not open', async () => {
    const qc = client();
    const meta = await freshMeta(qc);
    const { observer, unsubscribe } = await showingA(qc);
    const day = offline(() => {
      observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: async () => dayOf(B) });
      return observer.getCurrentResult();
    });
    unsubscribe();
    expect(refreshBanner(meta, day, B, A)).toEqual({
      text: `You’re offline — couldn’t open ${dayLabel(B)}.`,
      retry: false,
    });
  });

  it('a step paused offline opens the day once back online', async () => {
    const qc = client();
    // Mounting subscribes the client to onlineManager, as QueryClientProvider does in the app.
    qc.mount();
    const meta = await freshMeta(qc);
    const { observer, unsubscribe } = await showingA(qc);
    offline(() =>
      observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: async () => dayOf(B) }),
    );
    await vi.waitFor(() => expect(observer.getCurrentResult().fetchStatus).toBe('idle'));
    const day = observer.getCurrentResult();
    unsubscribe();
    qc.unmount();
    expect(day.data?.gameDate).toBe(B);
    expect(refreshBanner(meta, day, B, B)).toBeNull();
  });

  it('new prefs for the same day that error keep the saved day and offer a retry', async () => {
    const qc = client();
    const meta = await freshMeta(qc);
    const { observer, unsubscribe } = await showingA(qc);
    observer.setOptions({
      ...dayQuery(A, { ...DEFAULT_PREFS, countries: ['EST'] }),
      queryFn: failing,
    });
    const day = await settled(observer);
    unsubscribe();
    expect(refreshBanner(meta, day, A, A)).toEqual({
      text: 'Couldn’t refresh — showing saved data.',
      retry: true,
    });
  });

  it('new prefs for the same day while offline keep the saved day', async () => {
    const qc = client();
    const meta = await freshMeta(qc);
    const { observer, unsubscribe } = await showingA(qc);
    const day = offline(() => {
      observer.setOptions({
        ...dayQuery(A, { ...DEFAULT_PREFS, countries: ['EST'] }),
        queryFn: async () => dayOf(A),
      });
      return observer.getCurrentResult();
    });
    unsubscribe();
    expect(refreshBanner(meta, day, A, A)).toEqual({
      text: 'You’re offline — showing saved data.',
      retry: false,
    });
  });

  it('no banner while a step is still loading', async () => {
    const qc = client();
    const meta = await freshMeta(qc);
    const { observer, unsubscribe } = await showingA(qc);
    observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: never });
    const day = observer.getCurrentResult();
    unsubscribe();
    expect(refreshBanner(meta, day, B, A)).toBeNull();
  });

  it('a failed step outranks a failed meta refresh', async () => {
    const qc = client();
    let up = true;
    const metaObserver = new QueryObserver(qc, {
      queryKey: ['meta'],
      queryFn: async () => {
        if (!up) throw new Error('meta down');
        return {};
      },
    });
    await settled(metaObserver);
    up = false;
    const meta = await settled(metaObserver);
    const { observer, unsubscribe } = await showingA(qc);
    observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: failing });
    const day = await settled(observer);
    unsubscribe();
    expect(meta.isRefetchError).toBe(true);
    expect(refreshBanner(meta, day, B, A)).toEqual({
      text: `Couldn’t load ${dayLabel(B)}.`,
      retry: true,
    });
  });
});

describe('neighbours', () => {
  it('the days either side of a settled day', async () => {
    const qc = client();
    const { observer, unsubscribe } = await showingA(qc);
    const result = observer.getCurrentResult();
    unsubscribe();
    expect(neighbours(result, true)).toEqual(['2026-03-15', B]);
  });

  it('none while offline', async () => {
    const qc = client();
    const { observer, unsubscribe } = await showingA(qc);
    const result = observer.getCurrentResult();
    unsubscribe();
    expect(neighbours(result, false)).toEqual([]);
  });

  it('none while the next day loads under the old one', async () => {
    const qc = client();
    const { observer, unsubscribe } = await showingA(qc);
    observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: never });
    const result = observer.getCurrentResult();
    unsubscribe();
    expect(neighbours(result, true)).toEqual([]);
  });

  it('none after a step fails', async () => {
    const qc = client();
    const { observer, unsubscribe } = await showingA(qc);
    observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: failing });
    const result = await settled(observer);
    unsubscribe();
    expect(neighbours(result, true)).toEqual([]);
  });

  it('none after a refresh of the shown day fails', async () => {
    const qc = client();
    let up = true;
    const observer = new QueryObserver(qc, {
      ...dayQuery(A, DEFAULT_PREFS),
      queryFn: async () => {
        if (!up) throw new Error('server down');
        return dayOf(A);
      },
    });
    const unsubscribe = observer.subscribe(() => {});
    await settled(observer);
    up = false;
    const result = await settled(observer);
    unsubscribe();
    expect(neighbours(result, true)).toEqual([]);
  });

  it('a prefetched neighbour shows at once, not under the old day', async () => {
    const qc = client();
    const { observer, unsubscribe } = await showingA(qc);
    await qc.query({ ...dayQuery(B, DEFAULT_PREFS), queryFn: async () => dayOf(B) });
    observer.setOptions({ ...dayQuery(B, DEFAULT_PREFS), queryFn: never });
    const result = observer.getCurrentResult();
    unsubscribe();
    expect(result.data?.gameDate).toBe(B);
    expect(result.isPlaceholderData).toBe(false);
  });
});
