import type { League, PlayerSummary, PublicId } from '@our-players/shared';
import type { QueryObserverResult } from '@tanstack/react-query';
import type { Mark } from '../state/prefs';
import { currentTeam, teamName } from './team-names';

export const SEARCH_MIN = 2;
export const SEARCH_MAX = 50;

export function searchTerm(raw: string): string | null {
  const term = raw.trim().slice(0, SEARCH_MAX);
  return term.length < SEARCH_MIN ? null : term;
}

// A term with no match is often a misspelt name ("merzlikens"): its first letters usually still find him.
// Null for a term already that short, or one the cut leaves under SEARCH_MIN.
export const FALLBACK_LENGTH = 4;
export function fallbackTerm(term: string | null): string | null {
  const letters = [...(term ?? '')];
  if (letters.length <= FALLBACK_LENGTH) return null;
  const short = letters.slice(0, FALLBACK_LENGTH).join('').trimEnd();
  return short.length < SEARCH_MIN ? null : short;
}

export type SearchView = 'hint' | 'offline' | 'error' | 'loading' | 'empty' | 'results';
type SearchState = Pick<
  QueryObserverResult<{ players: PlayerSummary[] }>,
  'data' | 'isPending' | 'isError' | 'fetchStatus' | 'isPlaceholderData'
>;

export function searchView(term: string | null, r: SearchState): SearchView {
  if (term === null) return 'hint';
  // keepPreviousData makes a new term start as success, not pending, after any earlier search resolved.
  if (r.fetchStatus === 'paused' && (r.isPending || r.isPlaceholderData)) return 'offline';
  // A failed background refetch keeps its data; only show the error with nothing to show.
  if (r.isError && !r.data) return 'error';
  // An old empty result would claim the new term has no match.
  // Pick drops the union that ties data to isPending, hence the ?? 0.
  const count = r.data?.players.length ?? 0;
  if (r.isPending || (r.isPlaceholderData && count === 0)) return 'loading';
  return count === 0 ? 'empty' : 'results';
}

const POSITIONS: Record<League, Record<string, string>> = {
  NHL: { C: 'Center', L: 'Left wing', R: 'Right wing', D: 'Defense', G: 'Goalie' },
  NBA: {
    PG: 'Point guard',
    SG: 'Shooting guard',
    SF: 'Small forward',
    PF: 'Power forward',
    G: 'Guard',
    F: 'Forward',
    C: 'Center',
  },
};

// A code the adapters start sending later still shows, as it is.
export const positionName = (league: League, code: string): string =>
  Object.hasOwn(POSITIONS[league], code) ? (POSITIONS[league][code] ?? code) : code;

// The flag chip beside it carries the nationality; the team in words ("Columbus Blue Jackets, Goalie"), without
// one the side of his last game (when a search row has it), else the league, says where he plays.
export function playerMeta(p: PlayerSummary, lastTeam: string | null = null): string {
  const team = currentTeam(p) ?? (lastTeam === null ? null : teamName(p.league, lastTeam));
  return [team ?? p.league, p.position && positionName(p.league, p.position)]
    .filter((part) => part !== null)
    .join(', ');
}

// Search results: players from the countries you follow first, then any nationality, then the
// unknown (stub players, who'd otherwise read as failed rows); the server's order within each.
export function searchOrder(
  players: readonly PlayerSummary[],
  countries: readonly string[],
): PlayerSummary[] {
  const rank = (p: PlayerSummary) =>
    p.nationality === null ? 2 : countries.includes(p.nationality) ? 0 : 1;
  return [...players].sort((a, b) => rank(a) - rank(b));
}

export type ListRow = { player: PlayerSummary; removed: boolean };

export function listRows(
  players: readonly PlayerSummary[],
  ids: readonly PublicId[],
  leagues: readonly League[],
  removed: ReadonlySet<PublicId>,
): ListRow[] {
  // keepPreviousData can hand over the previous key's players, some no longer in the list.
  // A fixed name order keeps a row in place after Remove/Undo.
  return players
    .filter((player) => ids.includes(player.id) && leagues.includes(player.league))
    .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName))
    .map((player) => ({ player, removed: removed.has(player.id) }));
}

export type ListView = 'empty' | 'offline' | 'error' | 'loading' | 'none-shown' | 'rows';

export function listView(
  ids: readonly PublicId[],
  r: SearchState,
  rows: readonly ListRow[],
): ListView {
  if (ids.length === 0) return 'empty';
  if (r.fetchStatus === 'paused' && (r.isPending || r.isPlaceholderData)) return 'offline';
  if (r.isError && !r.data) return 'error';
  // An older key's players can all fall outside the new IDs; that's not "none shown" yet.
  if (r.isPending || (r.isPlaceholderData && rows.length === 0)) return 'loading';
  // Stored IDs but no row: all in a deselected league, or gone from the server.
  return rows.length === 0 ? 'none-shown' : 'rows';
}

export function listIds(
  list: readonly PublicId[],
  removed: ReadonlyMap<PublicId, Mark>,
  mark: Mark,
): PublicId[] {
  // Removed IDs stay in the query, so Remove doesn't change its key and refetch.
  const gone = [...removed].filter(([, m]) => m === mark).map(([id]) => id);
  return [...new Set([...list, ...gone])].sort();
}
