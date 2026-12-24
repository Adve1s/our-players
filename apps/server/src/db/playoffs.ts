import {
  type League,
  PLAY_IN,
  type PlayoffGame,
  playoffGameSchema,
  SERIES_WINS,
} from '@our-players/shared';
import { and, eq, gt, not, type SQL, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Db } from './client';
import { games } from './schema';

// The play-in is stored as POST, but its stats count for no season type.
export const notPlayIn = sql`${games.playoffRound} is distinct from ${PLAY_IN}`;

// A decided series' leftover games: they were never going to be news, so no list shows them.
export const isUnneeded = (g: { seasonType: string; status: string }): boolean =>
  g.seasonType === 'POST' && g.status === 'CANCELLED';
export const notUnneeded = not(
  and(eq(games.seasonType, 'POST'), eq(games.status, 'CANCELLED')) as SQL,
);

// How many games of this game's series the team has won, counted from the finals stored (`before`: up to this game
// only). Two teams meet in one series a year, so the pair and the round name it.
const winsOf = (team: AnyPgColumn, before: SQL = sql`true`): SQL<number> =>
  sql<number>`(select count(*)::int from ${games} as s
    where s.league = ${games.league} and s.season = ${games.season}
      and s.playoff_round = ${games.playoffRound} and s.status = 'FINAL' and ${before}
      and least(s.home_team_id, s.away_team_id) = least(${games.homeTeamId}, ${games.awayTeamId})
      and greatest(s.home_team_id, s.away_team_id) = greatest(${games.homeTeamId}, ${games.awayTeamId})
      and case when s.home_score > s.away_score then s.home_team_id else s.away_team_id end = ${team})`;

const upToThisGame = sql`s.start_time_utc <= ${games.startTimeUtc}`;

// For a query on games, with toPlayoffGame.
export const playoffFields = {
  playoffRound: games.playoffRound,
  playoffGame: games.playoffGame,
  awaySeriesWins: winsOf(games.awayTeamId, upToThisGame),
  homeSeriesWins: winsOf(games.homeTeamId, upToThisGame),
};

export const toPlayoffGame = (row: {
  playoffRound: number | null;
  playoffGame: number | null;
  awaySeriesWins: number;
  homeSeriesWins: number;
}): PlayoffGame | null =>
  row.playoffRound === null
    ? null
    : playoffGameSchema.parse({
        round: row.playoffRound,
        game: row.playoffGame,
        awayWins: row.awaySeriesWins,
        homeWins: row.homeSeriesWins,
      });

// Sources drop a series' leftover games or go on listing them; either way they would stay SCHEDULED here and look
// overdue. Judged by the wins stored, never by a response that lacks a game.
export async function cancelUnneeded(db: Db, league: League): Promise<number> {
  const cancelled = await db
    .update(games)
    .set({ status: 'CANCELLED', updatedAt: sql`now()` })
    .where(
      and(
        eq(games.league, league),
        eq(games.status, 'SCHEDULED'),
        gt(games.playoffRound, PLAY_IN),
        sql`greatest(${winsOf(games.homeTeamId)}, ${winsOf(games.awayTeamId)}) >= ${SERIES_WINS}`,
      ),
    )
    .returning({ id: games.id });
  return cancelled.length;
}
