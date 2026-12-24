import type { StandingsResponse, TeamResponse } from '@our-players/shared';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { standingsQuery, teamQuery } from '../src/api/queries';
import { DEFAULT_PREFS } from '../src/state/prefs';

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const PENGUINS: TeamResponse = {
  team: { id: 'nhl-5', league: 'NHL', abbrev: 'PIT', name: 'Penguins' },
  standing: null,
  nextGames: [],
  lastGames: [],
  roster: [],
};
const NHL_TABLE: StandingsResponse = { league: 'NHL', season: null, updatedAt: null, teams: [] };
const never = () => new Promise<never>(() => {});

describe('teamQuery', () => {
  // The Penguins' page on screen, then the query changes and its answer never lands.
  async function after(next: ReturnType<typeof teamQuery>) {
    const observer = new QueryObserver(client(), {
      ...teamQuery('nhl-5', DEFAULT_PREFS),
      queryFn: async () => PENGUINS,
    });
    const unsubscribe = observer.subscribe(() => {});
    await observer.refetch();
    observer.setOptions({ ...next, queryFn: never });
    const { data } = observer.getCurrentResult();
    unsubscribe();
    return data;
  }

  it('keys on the team and every preference', () => {
    const prefs = {
      ...DEFAULT_PREFS,
      leagues: ['NHL' as const],
      countries: ['LVA' as const],
      favorites: ['nhl-1'],
      hidden: ['nhl-2'],
    };
    expect(teamQuery('nhl-5', prefs).queryKey).toEqual([
      'team',
      'nhl-5',
      ['NHL'],
      ['LVA'],
      ['nhl-1'],
      ['nhl-2'],
    ]);
  });

  it('keeps the team on screen while new preferences load', async () => {
    const data = await after(teamQuery('nhl-5', { ...DEFAULT_PREFS, countries: ['EST'] }));
    expect(data?.team.id).toBe('nhl-5');
  });

  it('never shows one team under another', async () => {
    expect(await after(teamQuery('nhl-6', DEFAULT_PREFS))).toBeUndefined();
  });

  it('asks for nothing without an ID', () => {
    expect(teamQuery(null, DEFAULT_PREFS).enabled).toBe(false);
  });
});

describe('standingsQuery', () => {
  it('keys on the league', () => {
    expect(standingsQuery('NBA').queryKey).toEqual(['standings', 'NBA']);
  });

  it('never shows one league’s table under the other', async () => {
    const observer = new QueryObserver(client(), {
      ...standingsQuery('NHL'),
      queryFn: async () => NHL_TABLE,
    });
    const unsubscribe = observer.subscribe(() => {});
    await observer.refetch();
    observer.setOptions({ ...standingsQuery('NBA'), queryFn: never });
    const { data } = observer.getCurrentResult();
    unsubscribe();
    expect(data).toBeUndefined();
  });
});
