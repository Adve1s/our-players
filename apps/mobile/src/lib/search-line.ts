import { type PlayerResponse, type PublicId, seasonLabel } from '@our-players/shared';
import { dayLabel, daysBetween } from './format';

// Each row asks for the player's page, so a short term ("ins") stays a few requests; past this the rows
// stay as they were, under the API's 120 a minute.
export const LAST_GAMES_MAX = 8;

export const lastGameIds = (players: readonly { id: PublicId }[]): PublicId[] =>
  players.length > LAST_GAMES_MAX ? [] : players.map((p) => p.id);

// "2025-26", the API's season form, for a date: both leagues start in the autumn and end by June.
export function seasonOf(date: string): string {
  const year = Number(date.slice(0, 4));
  return seasonLabel(Number(date.slice(5, 7)) >= 7 ? year : year - 1);
}

// From an earlier season or over half a year back, a game's date also says the year.
const dated = (gameDate: string, today: string): boolean =>
  daysBetween(gameDate, today) > 180 || seasonOf(gameDate) !== seasonOf(today);

// The player and game pages' "Sat, Jan 17", with the year when the game is `dated`.
export const logDay = (gameDate: string, today: string): string =>
  `${dayLabel(gameDate)}${dated(gameDate, today) ? `, ${gameDate.slice(0, 4)}` : ''}`;

// The Recent games title's season suffix ("2024–25"): its rows say "Jan 17" without the year, so once any
// is `dated` the title names the seasons they cover, newest first as the rows run.
export function logSeasons(gameDates: readonly string[], today: string): string | undefined {
  if (!gameDates.some((d) => dated(d, today))) return undefined;
  return [...new Set(gameDates.map(seasonOf))].map((s) => s.replace('-', '–')).join(', ');
}

// The side of his last game, which stands for a player without a current team ("CBJ, Goalie").
export const lastSide = ({ gameLog: [last] }: PlayerResponse) => last?.game[last.side];
export const lastTeam = (p: PlayerResponse): string | null => lastSide(p)?.abbrev ?? null;
