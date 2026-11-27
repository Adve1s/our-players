import type { PlayerResponse, PublicId } from '@our-players/shared';
import { dayLabel } from './format';

// Each row asks for the player's page, so a short term ("ins") stays a few requests; past this the rows
// stay as they were, under the API's 120 a minute.
export const LAST_GAMES_MAX = 8;

export const lastGameIds = (players: readonly { id: PublicId }[]): PublicId[] =>
  players.length > LAST_GAMES_MAX ? [] : players.map((p) => p.id);

const DAY_MS = 86_400_000;
const days = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

// "2025-26", the API's season form, for a date: both leagues start in the autumn and end by June.
export function seasonOf(date: string): string {
  const year = Number(date.slice(0, 4));
  const start = Number(date.slice(5, 7)) >= 7 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

// How a game's date reads against today: within a week it is news; from an earlier season or over half
// a year back, its date also says the year.
export type LineAge = 'recent' | 'older' | 'dated';
export function lineAge(gameDate: string, today: string): LineAge {
  const ago = days(gameDate, today);
  if (ago > 180 || seasonOf(gameDate) !== seasonOf(today)) return 'dated';
  return ago > 7 ? 'older' : 'recent';
}

// The player and game pages' "Sat, Jan 17", with the year when the game is `dated`.
export const logDay = (gameDate: string, today: string): string =>
  `${dayLabel(gameDate)}${lineAge(gameDate, today) === 'dated' ? `, ${gameDate.slice(0, 4)}` : ''}`;

// The Recent games title's season suffix ("2024–25"): its rows say "Jan 17" without the year, so once any
// is `dated` the title names the seasons they cover, newest first as the rows run.
export function logSeasons(gameDates: readonly string[], today: string): string | undefined {
  if (!gameDates.some((d) => lineAge(d, today) === 'dated')) return undefined;
  return [...new Set(gameDates.map(seasonOf))].map((s) => s.replace('-', '–')).join(', ');
}

// The side of his last game, which a row's meta uses when the player has no current team ("CBJ, Goalie").
export function lastTeam(p: PlayerResponse): string | null {
  const last = p.gameLog[0];
  return last ? last.game[last.side].abbrev : null;
}
