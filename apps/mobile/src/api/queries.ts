import { ApiError, type League, type PublicId } from '@our-players/shared';
import {
  keepPreviousData,
  onlineManager,
  queryOptions,
  useQueries,
  useQuery,
} from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { type Preview, previewState } from '../lib/season-preview';
import { type StoredPrefs, toPrefs } from '../state/prefs';
import { api } from './client';

// Once, since the default 3 with backoff makes "API down" take ~7 s to show; never a 404, which
// can't change on retry ("No such player." would show ~1 s late).
export const retryQuery = (failures: number, error: unknown) =>
  failures < 1 && !(error instanceof ApiError && error.status === 404);

// Both leagues always, so the list doesn't change when a league is toggled.
export const useCountries = () =>
  useQuery({ queryKey: ['countries'], queryFn: () => api.countries(new Set(['NBA', 'NHL'])) });

export const useMeta = () => useQuery({ queryKey: ['meta'], queryFn: api.meta });

// The stored lists are sorted, so equal prefs give equal keys.
export const dayQuery = (date: string | null, prefs: StoredPrefs) =>
  queryOptions({
    queryKey: ['day', date, prefs.leagues, prefs.countries, prefs.favorites, prefs.hidden],
    // biome-ignore lint/style/noNonNullAssertion: `enabled` keeps this from running without a date.
    queryFn: () => api.day(date!, toPrefs(prefs)),
    enabled: date !== null,
    // A new day or new prefs keep the old day (and its stepper) on screen until the new one is in;
    // without a date there is none coming, so the screen can say "No games yet."
    placeholderData: date === null ? undefined : keepPreviousData,
  });

export const useDay = (date: string | null, prefs: StoredPrefs) => useQuery(dayQuery(date, prefs));

const isOnline = () => onlineManager.isOnline();

// The online state as a subscription, so a screen re-renders when it changes.
export const useOnline = () => useSyncExternalStore(onlineManager.subscribe, isOnline);

// The dock's days, for their dots: each day's own response under the day's key (the shown day is
// the same request), never another day's as a placeholder, so a dot only ever comes from its day.
// `fetch` false (offline, Today covered by Settings, so a tick doesn't load the week, or a day out of view) reads
// only what's cached.
export const dockDayQueries = (
  days: string[],
  prefs: StoredPrefs,
  fetch: (day: string) => boolean,
) => days.map((d) => ({ ...dayQuery(d, prefs), placeholderData: undefined, enabled: fetch(d) }));

export const useDockDays = (days: string[], prefs: StoredPrefs, fetch: (day: string) => boolean) =>
  useQueries({ queries: dockDayQueries(days, prefs, fetch) });

export const searchQuery = (term: string | null, leagues: League[]) =>
  queryOptions({
    queryKey: ['search', term, leagues],
    // biome-ignore lint/style/noNonNullAssertion: `enabled` keeps this from running without a term.
    queryFn: () => api.searchPlayers(term!, new Set(leagues)),
    enabled: term !== null,
    // Results don't blank between keystrokes, but a league change drops them: a deselected
    // league's players must not stay listed until the new results land.
    placeholderData: (prev, prevQuery) =>
      String(prevQuery?.queryKey[2]) === String(leagues) ? prev : undefined,
  });

export const useSearch = (term: string | null, leagues: League[]) =>
  useQuery(searchQuery(term, leagues));

// The no-match retry with a shorter term keeps no placeholder: an earlier retry's players would stand
// under the new term's caption until it lands.
export const fallbackSearchQuery = (term: string | null, leagues: League[]) => ({
  ...searchQuery(term, leagues),
  placeholderData: undefined,
});

export const useFallbackSearch = (term: string | null, leagues: League[]) =>
  useQuery(fallbackSearchQuery(term, leagues));

// Callers pass sorted IDs, so equal lists give equal keys.
export const usePlayers = (ids: PublicId[]) =>
  useQuery({
    queryKey: ['players', ids],
    queryFn: () => api.players(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });

// The endpoint takes no prefs: the page shows the player whatever is followed. Search rows read the same
// query, so a tap on a row opens his page from cache.
export const playerQuery = (id: PublicId | null) =>
  queryOptions({
    queryKey: ['player', id],
    // biome-ignore lint/style/noNonNullAssertion: `enabled` keeps this from running without an ID.
    queryFn: () => api.player(id!),
    enabled: id !== null,
  });

export const usePlayer = (id: PublicId | null) => useQuery(playerQuery(id));

// Players' pages by ID: callers pass at most LAST_GAMES_MAX (lib/search-line). `fetch` false (an
// earlier term's rows, still on screen) reads only what's cached.
export const lastGameQueries = (ids: PublicId[], fetch: boolean) =>
  ids.map((id) => ({ ...playerQuery(id), enabled: fetch }));

export const useLastGames = (ids: PublicId[], fetch: boolean) =>
  useQueries({ queries: lastGameQueries(ids, fetch) });

// Upcoming rows' seasons by player, from the same pages (lib/season-preview picks at most LAST_GAMES_MAX),
// so a tap on a row opens his page from cache.
// `fetch` false (offline, or the screen covered) reads only what's cached.
export function useSeasonPreviews(
  ids: PublicId[],
  fetch = true,
): Partial<Record<PublicId, Preview>> {
  const queries = useLastGames(ids, fetch);
  return Object.fromEntries(ids.map((id, i) => [id, queries[i] ? previewState(queries[i]) : null]));
}

export const useGame = (id: PublicId | null, prefs: StoredPrefs) =>
  useQuery({
    queryKey: ['game', id, prefs.leagues, prefs.countries, prefs.favorites, prefs.hidden],
    // biome-ignore lint/style/noNonNullAssertion: `enabled` keeps this from running without an ID.
    queryFn: () => api.game(id!, toPrefs(prefs)),
    enabled: id !== null,
    // A prefs change keeps the game on screen while the marks refetch; another game never shows this one.
    placeholderData: (prev, prevQuery) => (prevQuery?.queryKey[1] === id ? prev : undefined),
  });

// No placeholder: a league switch never shows the other league's table.
export const standingsQuery = (league: League) =>
  queryOptions({ queryKey: ['standings', league], queryFn: () => api.standings(league) });

export const useStandings = (league: League) => useQuery(standingsQuery(league));

// null: an address that names no league.
export const bracketQuery = (league: League | null) =>
  queryOptions({
    queryKey: ['bracket', league],
    // biome-ignore lint/style/noNonNullAssertion: `enabled` keeps this from running without a league.
    queryFn: () => api.bracket(league!),
    enabled: league !== null,
  });

export const useBracket = (league: League | null) => useQuery(bracketQuery(league));

export const teamQuery = (id: PublicId | null, prefs: StoredPrefs) =>
  queryOptions({
    queryKey: ['team', id, prefs.leagues, prefs.countries, prefs.favorites, prefs.hidden],
    // biome-ignore lint/style/noNonNullAssertion: `enabled` keeps this from running without an ID.
    queryFn: () => api.team(id!, toPrefs(prefs)),
    enabled: id !== null,
    // As useGame: a prefs change keeps the team on screen, another team never shows this one.
    placeholderData: (prev, prevQuery) => (prevQuery?.queryKey[1] === id ? prev : undefined),
  });

export const useTeam = (id: PublicId | null, prefs: StoredPrefs) => useQuery(teamQuery(id, prefs));
