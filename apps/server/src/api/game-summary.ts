import { type GameSummary, gameStandingSchema, teamPublicId } from '@our-players/shared';
import { eq, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Db } from '../db/client';
import { playoffFields, toPlayoffGame } from '../db/playoffs';
import { games, teams } from '../db/schema';

export const homeTeam = alias(teams, 'home_team');
export const awayTeam = alias(teams, 'away_team');

// For a query that joins homeTeam and awayTeam.
export const gameSummaryFields = {
  gameId: games.publicId,
  league: games.league,
  seasonType: games.seasonType,
  gameDate: games.gameDate,
  startTimeUtc: games.startTimeUtc,
  status: games.status,
  endedIn: games.endedIn,
  awayExternalId: awayTeam.externalId,
  awayAbbrev: awayTeam.abbrev,
  awayScore: games.awayScore,
  awayStanding: games.awayStanding,
  homeExternalId: homeTeam.externalId,
  homeAbbrev: homeTeam.abbrev,
  homeScore: games.homeScore,
  homeStanding: games.homeStanding,
  ...playoffFields,
};

const summaryQuery = (db: Db) =>
  db
    .select(gameSummaryFields)
    .from(games)
    .innerJoin(homeTeam, eq(homeTeam.id, games.homeTeamId))
    .innerJoin(awayTeam, eq(awayTeam.id, games.awayTeamId));

type GameSummaryRow = Awaited<ReturnType<typeof summaryQuery>>[number];

export function toGameSummary(row: GameSummaryRow): GameSummary {
  return {
    id: row.gameId,
    league: row.league,
    seasonType: row.seasonType,
    gameDate: row.gameDate,
    startTimeUtc: row.startTimeUtc.toISOString(),
    status: row.status,
    endedIn: row.endedIn,
    away: {
      id: teamPublicId(row.league, row.awayExternalId),
      abbrev: row.awayAbbrev,
      score: row.awayScore,
      standing: gameStandingSchema.nullable().parse(row.awayStanding),
    },
    home: {
      id: teamPublicId(row.league, row.homeExternalId),
      abbrev: row.homeAbbrev,
      score: row.homeScore,
      standing: gameStandingSchema.nullable().parse(row.homeStanding),
    },
    playoff: toPlayoffGame(row),
  };
}

export async function loadGameSummaries(
  db: Db,
  { where, orderBy, limit }: { where: SQL | undefined; orderBy: SQL[]; limit: number },
): Promise<GameSummary[]> {
  const rows = await summaryQuery(db)
    .where(where)
    .orderBy(...orderBy)
    .limit(limit);
  return rows.map(toGameSummary);
}
