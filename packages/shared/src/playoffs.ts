import * as z from 'zod';
import type { GameStatus, League, SeasonType } from './enums';

// Round 0 is the NBA's play-in: it decides the last seeds, and its stats count for neither the regular season nor
// the playoffs. Its `game` says which of a conference's three it is: 1 the 7th against the 8th, 2 the 9th against
// the 10th, 3 the one for the 8th seed.
export const PLAY_IN = 0;
export const SERIES_WINS = 4;

// What adapters return for a playoff game; `game` is null when the source leaves the number out.
export type PlayoffSlot = { round: number; game: number | null };

// The series score is the one after a final game, and the one going into any other.
export const playoffGameSchema = z.object({
  round: z.int().min(0),
  game: z.int().min(1).nullable(),
  awayWins: z.int().min(0),
  homeWins: z.int().min(0),
});
export type PlayoffGame = z.infer<typeof playoffGameSchema>;

const LAST_ROUNDS: Record<League, Record<number, string>> = {
  NHL: { 3: 'Conference Final', 4: 'Stanley Cup Final' },
  NBA: { 3: 'Conference Finals', 4: 'NBA Finals' },
};
export const roundName = (league: League, round: number): string =>
  round === PLAY_IN ? 'Play-In' : (LAST_ROUNDS[league][round] ?? `Round ${round}`);

const PLAY_IN_GAMES: Record<number, string> = {
  1: '7th vs 8th',
  2: '9th vs 10th',
  3: 'For the 8th seed',
};

type Game = {
  league: League;
  seasonType: SeasonType;
  status: GameStatus;
  away: { abbrev: string };
  home: { abbrev: string };
  playoff?: PlayoffGame | null | undefined;
};

// One side could have its four wins before this game, counting the ones still to play in between.
const ifNeeded = ({ game, awayWins, homeWins }: PlayoffGame): boolean =>
  game !== null && Math.max(awayWins, homeWins) + (game - 1 - awayWins - homeWins) >= SERIES_WINS;

// "PIT leads 2–1"; null before anyone has won.
export function seriesScore(
  { away, home }: Pick<Game, 'away' | 'home'>,
  { awayWins, homeWins }: Pick<PlayoffGame, 'awayWins' | 'homeWins'>,
): string | null {
  if (awayWins + homeWins === 0) return null;
  if (awayWins === homeWins) return `Series tied ${awayWins}–${homeWins}`;
  const [leader, most, least] =
    awayWins > homeWins ? [away, awayWins, homeWins] : [home, homeWins, awayWins];
  return `${leader.abbrev} ${most >= SERIES_WINS ? 'wins series' : 'leads'} ${most}–${least}`;
}

// "Game 6 if needed"; null when the source leaves the number out.
export const gameNumber = (p: PlayoffGame, status: GameStatus): string | null =>
  p.game === null
    ? null
    : `Game ${p.game}${status === 'SCHEDULED' && ifNeeded(p) ? ' if needed' : ''}`;

// "Round 1 · Game 3 · PIT leads 2–1"; null for a game that is not a playoff game.
export function playoffText(g: Game): string | null {
  if (g.seasonType !== 'POST') return null;
  const p = g.playoff;
  if (!p) return 'Playoffs';
  const parts =
    p.round === PLAY_IN
      ? [p.game === null ? null : PLAY_IN_GAMES[p.game]]
      : [gameNumber(p, g.status), seriesScore(g, p)];
  return [roundName(g.league, p.round), ...parts].filter(Boolean).join(' · ');
}
