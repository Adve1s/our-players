import {
  type League,
  type StandingRow,
  type StandingsResponse,
  standingRowSchema,
  teamPublicId,
} from '@our-players/shared';
import { asc, eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { standings, teams } from '../db/schema';

type Row = { standing: typeof standings.$inferSelect; team: typeof teams.$inferSelect };

// A stored row the contract rejects fails loudly (500).
export function toStandingRow({ standing, team }: Row): StandingRow {
  return standingRowSchema.parse({
    ...standing,
    team: {
      id: teamPublicId(team.league, team.externalId),
      abbrev: team.abbrev,
      name: team.name,
      fullName: standing.fullName,
    },
  });
}

export async function loadStandings(db: Db, league: League): Promise<StandingsResponse> {
  const rows = await db
    .select({ standing: standings, team: teams })
    .from(standings)
    .innerJoin(teams, eq(teams.id, standings.teamId))
    .where(eq(teams.league, league))
    .orderBy(asc(standings.conference), asc(standings.conferenceRank));
  const newest = rows
    .map((r) => r.standing)
    .reduce<Row['standing'] | null>((a, b) => (a && a.updatedAt >= b.updatedAt ? a : b), null);
  return {
    league,
    season: newest?.season ?? null,
    updatedAt: newest?.updatedAt.toISOString() ?? null,
    teams: rows.map(toStandingRow),
  };
}
