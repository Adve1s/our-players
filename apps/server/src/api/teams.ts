import {
  isShown,
  leagueSchema,
  type Prefs,
  type PublicId,
  seasonStatsEntrySchema,
  type TeamResponse,
} from '@our-players/shared';
import { and, asc, desc, eq, gte, inArray, or, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { currentSeason } from '../db/games';
import { games, players, seasonStats, standings, teams } from '../db/schema';
import { RESULTS_WINDOW_MS } from '../jobs/results';
import { loadGameSummaries } from './game-summary';
import { toStandingRow } from './standings';

const NEXT_GAMES_LIMIT = 3;
const LAST_GAMES_LIMIT = 5;

type Team = typeof teams.$inferSelect;
type RosterEntry = TeamResponse['roster'][number];

const playsIn = (team: Team) => or(eq(games.homeTeamId, team.id), eq(games.awayTeamId, team.id));

const nextGames = (db: Db, team: Team, now: Date) =>
  loadGameSummaries(db, {
    where: and(
      playsIn(team),
      inArray(games.status, ['LIVE', 'SCHEDULED']),
      // A game stuck in either status is not a next game.
      gte(games.startTimeUtc, new Date(now.getTime() - RESULTS_WINDOW_MS)),
    ),
    orderBy: [desc(eq(games.status, 'LIVE')), asc(games.startTimeUtc), asc(games.publicId)],
    limit: NEXT_GAMES_LIMIT,
  });

async function lastGames(db: Db, team: Team, now: Date) {
  const season = await currentSeason(db, team.league, now);
  if (season === null) return [];
  const picked = await loadGameSummaries(db, {
    where: and(playsIn(team), eq(games.status, 'FINAL'), eq(games.season, season)),
    // Preseason games last, so they only fill the places the others leave.
    orderBy: [asc(eq(games.seasonType, 'PRE')), desc(games.startTimeUtc), asc(games.publicId)],
    limit: LAST_GAMES_LIMIT,
  });
  return picked.sort((a, b) => b.startTimeUtc.localeCompare(a.startTimeUtc));
}

// What a player is ordered by: a goalie's games, anyone else's points as the league ranks them.
function rankValue({ seasonStats: entry }: RosterEntry): number {
  if (!entry) return 0;
  if (entry.kind === 'hockey_goalie') return entry.stats.gamesPlayed;
  const { points, gamesPlayed } = entry.stats;
  if (entry.kind === 'hockey_skater' || entry.basis === 'per_game') return points;
  return gamesPlayed === 0 ? 0 : points / gamesPlayed;
}

const byRosterOrder = (a: RosterEntry, b: RosterEntry): number =>
  Number(b.shown) - Number(a.shown) ||
  Number(a.positionGroup === 'goalie') - Number(b.positionGroup === 'goalie') ||
  Number(b.seasonStats !== null) - Number(a.seasonStats !== null) ||
  rankValue(b) - rankValue(a);

async function roster(db: Db, team: Team, prefs: Prefs, now: Date): Promise<RosterEntry[]> {
  const season = await currentSeason(db, team.league, now, { skipPreseason: true });
  const rows = await db
    .select({ player: players, stats: seasonStats })
    .from(players)
    .leftJoin(
      seasonStats,
      and(
        eq(seasonStats.playerId, players.id),
        // season null: no game stored, so nothing matches.
        sql`${seasonStats.season} = ${season}`,
        eq(seasonStats.seasonType, 'REG'),
        // The key includes the kind, so without this a player with both hockey kinds comes twice.
        sql`(${seasonStats.kind} = 'hockey_goalie') = (${players.positionGroup} is not distinct from 'goalie')`,
      ),
    )
    .where(and(eq(players.currentTeamId, team.id), eq(players.active, true)))
    // The tie-break: the sort below is stable.
    .orderBy(asc(sql`${players.lastName} collate "und-x-icu"`), asc(players.publicId));
  return rows
    .map(({ player, stats }) => ({
      id: player.publicId,
      firstName: player.firstName,
      lastName: player.lastName,
      nationality: player.nationality,
      position: player.position,
      positionGroup: player.positionGroup,
      jersey: player.jersey,
      shown: isShown(player, prefs),
      seasonStats: stats && seasonStatsEntrySchema.parse(stats),
    }))
    .sort(byRosterOrder);
}

// null: no team with that ID.
export async function loadTeam(
  db: Db,
  teamId: PublicId,
  prefs: Prefs,
  now: Date,
): Promise<TeamResponse | null> {
  const [prefix = '', externalId = ''] = teamId.split('-');
  const league = leagueSchema.parse(prefix.toUpperCase());
  const [row] = await db
    .select({ team: teams, standing: standings })
    .from(teams)
    .leftJoin(standings, eq(standings.teamId, teams.id))
    .where(and(eq(teams.league, league), eq(teams.externalId, externalId)));
  if (!row) return null;
  const { team, standing } = row;
  return {
    team: { id: teamId, league, abbrev: team.abbrev, name: team.name },
    standing: standing && toStandingRow({ team, standing }),
    nextGames: await nextGames(db, team, now),
    lastGames: await lastGames(db, team, now),
    roster: await roster(db, team, prefs, now),
  };
}
