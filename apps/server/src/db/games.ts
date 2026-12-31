import {
  type Game,
  gameDateSchema,
  LEAGUE_SPORT,
  type League,
  type PublicId,
  parseStatPayload,
  publicIdSchema,
  type Source,
  type StatLine,
} from '@our-players/shared';
import {
  and,
  asc,
  desc,
  eq,
  gt,
  inArray,
  isNotNull,
  lte,
  ne,
  notInArray,
  or,
  sql,
} from 'drizzle-orm';
import type { Db } from './client';
import { playerLookup } from './players';
import { games, statLines } from './schema';
import { awayTeam, homeTeam, teamLookup } from './teams';
import { conflictUpdate, lastByKey } from './upsert';

const SOURCE_LEAGUES: Record<Source, League> = { nhl: 'NHL', espn: 'NBA' };

// A postponed or cancelled game never started, so it neither marks a season as begun nor keeps one going.
export const playedOrPlaying = notInArray(games.status, ['POSTPONED', 'CANCELLED']);

// The season of the last game that started, so the summer stays on the finished season and the
// rollover comes with the first preseason game; before any game started, the first one scheduled.
// skipPreseason: the rollover comes with the first regular-season game instead.
export async function currentSeason(
  db: Db,
  league: League,
  now: Date,
  { skipPreseason = false } = {},
): Promise<string | null> {
  const ofLeague = and(
    eq(games.league, league),
    skipPreseason ? ne(games.seasonType, 'PRE') : undefined,
  );
  const [started] = await db
    .select({ season: games.season })
    .from(games)
    .where(and(ofLeague, lte(games.startTimeUtc, now), playedOrPlaying))
    .orderBy(desc(games.startTimeUtc))
    .limit(1);
  if (started) return started.season;
  const [next] = await db
    .select({ season: games.season })
    .from(games)
    .where(and(ofLeague, gt(games.startTimeUtc, now), eq(games.status, 'SCHEDULED')))
    .orderBy(asc(games.startTimeUtc))
    .limit(1);
  return next?.season ?? null;
}

// What the API's contract would refuse to serve. null: nothing wrong.
function gameProblem(g: Game): string | null {
  if (!publicIdSchema.safeParse(g.publicId).success) return 'not a public ID';
  if (!gameDateSchema.safeParse(g.gameDate).success) return `"${g.gameDate}" is not a date`;
  const round = g.playoff?.round ?? 0;
  return round >= 0 && round <= 4 ? null : `unknown playoff round ${round}`;
}

export async function upsertGames(db: Db, list: readonly Game[]): Promise<number> {
  const batch = lastByKey(list, (g) => g.publicId);
  if (batch.length === 0) return 0;
  const team = await teamLookup(
    db,
    batch.flatMap((g) => [
      { source: g.source, externalId: g.homeTeamExternalId },
      { source: g.source, externalId: g.awayTeamExternalId },
    ]),
  );
  const withBoxScore = new Map(
    (
      await db
        .select({ publicId: games.publicId, home: games.homeTeamId, away: games.awayTeamId })
        .from(games)
        .where(
          and(
            inArray(
              games.publicId,
              batch.map((g) => g.publicId),
            ),
            isNotNull(games.boxscoreFetchedAt),
          ),
        )
    ).map((g) => [g.publicId, g]),
  );
  // Every game is checked before anything is written: one bad game rejects the batch.
  const rows = batch.map((game) => {
    const { homeTeamExternalId, awayTeamExternalId, startTimeUtc, playoff, ...g } = game;
    const fail = (problem: string): never => {
      throw new Error(`game ${g.publicId}: ${problem}`);
    };
    const problem = gameProblem(game);
    if (problem) fail(problem);
    if (SOURCE_LEAGUES[g.source] !== g.league) {
      fail(`league ${g.league} does not fit source ${g.source}`);
    }
    if (homeTeamExternalId === awayTeamExternalId) fail('home and away are the same team');
    const teamId = (externalId: string) => {
      const { id, league } = team(g.source, externalId);
      if (league !== g.league) fail(`team ${g.source}/${externalId} is in league ${league}`);
      return id;
    };
    const homeTeamId = teamId(homeTeamExternalId);
    const awayTeamId = teamId(awayTeamExternalId);
    // Its stat lines would belong to neither side, and every page with one of them would fail.
    const before = withBoxScore.get(g.publicId);
    if (
      before &&
      ![before.home, before.away].every((id) => id === homeTeamId || id === awayTeamId)
    ) {
      fail('its teams changed after its box score was stored');
    }
    return {
      ...g,
      startTimeUtc: new Date(startTimeUtc),
      homeTeamId,
      awayTeamId,
      playoffRound: playoff?.round ?? null,
      playoffGame: playoff?.game ?? null,
    };
  });
  const { set, setWhere } = conflictUpdate(
    games,
    [
      'source',
      'externalId',
      'league',
      'season',
      'seasonType',
      'gameDate',
      'startTimeUtc',
      'status',
      'homeTeamId',
      'awayTeamId',
      'homeScore',
      'awayScore',
      'endedIn',
    ],
    'updatedAt',
  );
  // A feed without period scores (schedule, a postponed game) keeps the stored ones but updates the rest; one that
  // doesn't name a playoff game's round keeps that too, or a finished series would lose a win for good.
  const kept = {
    periodScores: sql`coalesce(excluded.period_scores, ${games.periodScores})`,
    playoffRound: sql`coalesce(excluded.playoff_round, ${games.playoffRound})`,
    playoffGame: sql`coalesce(excluded.playoff_game, ${games.playoffGame})`,
  };
  const written = await db
    .insert(games)
    .values(rows)
    .onConflictDoUpdate({
      target: games.publicId,
      // finalAt, boxscoreFetchedAt and correctedAt are the jobs' bookkeeping, not the model's.
      set: { ...set, ...kept },
      // A stale feed (a FINAL game listed as LIVE) skips the row whole.
      setWhere: and(
        or(
          setWhere,
          sql`${games.periodScores} is distinct from ${kept.periodScores}`,
          sql`${games.playoffRound} is distinct from ${kept.playoffRound}`,
          sql`${games.playoffGame} is distinct from ${kept.playoffGame}`,
        ),
        sql`not (${games.status} = 'FINAL' and excluded.status <> 'FINAL')`,
      ),
    })
    .returning({ id: games.id });
  return written.length;
}

// The lines are the game's complete set: stored lines of players not in it are deleted.
export async function upsertStatLines(
  db: Db,
  gamePublicId: PublicId,
  lines: readonly StatLine[],
): Promise<number> {
  // A box score always lists players; an empty one is broken upstream data and would delete every line.
  if (lines.length === 0) throw new Error(`stat lines ${gamePublicId}: empty batch`);
  const [game] = await db
    .select({
      id: games.id,
      league: games.league,
      source: games.source,
      homeTeamId: games.homeTeamId,
      homeExternalId: homeTeam.externalId,
      awayTeamId: games.awayTeamId,
      awayExternalId: awayTeam.externalId,
    })
    .from(games)
    .innerJoin(homeTeam, eq(homeTeam.id, games.homeTeamId))
    .innerJoin(awayTeam, eq(awayTeam.id, games.awayTeamId))
    .where(eq(games.publicId, gamePublicId));
  if (!game) throw new Error(`unknown game ${gamePublicId}`);
  const gameTeams = new Map([
    [game.homeExternalId, game.homeTeamId],
    [game.awayExternalId, game.awayTeamId],
  ]);
  const sport = LEAGUE_SPORT[game.league];

  // Checks a line and returns its team's row ID.
  const check = (line: StatLine): number => {
    const fail = (problem: string): never => {
      throw new Error(`stat line ${line.gamePublicId}/${line.playerPublicId}: ${problem}`);
    };
    if (line.gamePublicId !== gamePublicId) fail(`not a line of game ${gamePublicId}`);
    if (!line.kind.startsWith(`${sport}_`)) fail(`${line.kind} is not a ${sport} kind`);
    if (line.played) {
      try {
        parseStatPayload(line.kind, line.stats);
      } catch (e) {
        fail((e as Error).message);
      }
    } else if (line.stats !== null) {
      fail('a line not played must have stats null');
    }
    return (
      gameTeams.get(line.teamExternalId) ??
      fail(`team ${game.source}/${line.teamExternalId} is not the home or away team`)
    );
  };
  // Every line is checked before anything is written: one bad line rejects the batch.
  const checked = lines.map((line) => ({ line, teamId: check(line) }));
  const batch = lastByKey(checked, (c) => c.line.playerPublicId);
  const player = await playerLookup(
    db,
    batch.map((c) => c.line.playerPublicId),
  );
  const rows = batch.map(({ line, teamId }) => ({
    gameId: game.id,
    playerId: player(line.playerPublicId).id,
    teamId,
    kind: line.kind,
    played: line.played,
    dnpReason: line.dnpReason,
    starter: line.starter,
    stats: line.stats,
  }));

  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(statLines)
      .where(
        and(
          eq(statLines.gameId, game.id),
          notInArray(
            statLines.playerId,
            rows.map((r) => r.playerId),
          ),
        ),
      )
      .returning({ playerId: statLines.playerId });
    const written = await tx
      .insert(statLines)
      .values(rows)
      .onConflictDoUpdate({
        target: [statLines.gameId, statLines.playerId],
        ...conflictUpdate(
          statLines,
          ['teamId', 'kind', 'played', 'dnpReason', 'starter', 'stats'],
          'updatedAt',
        ),
      })
      .returning({ playerId: statLines.playerId });
    return deleted.length + written.length;
  });
}
