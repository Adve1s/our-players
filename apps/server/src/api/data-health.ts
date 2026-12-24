import { type GameStatus, type League, leagueSchema, type SeasonType } from '@our-players/shared';
import { and, between, desc, eq, gte, inArray, lte, max, ne, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { currentSeason } from '../db/games';
import type { JobStatus } from '../db/job-runs';
import { notPlayIn } from '../db/playoffs';
import { games, jobRuns, players, seasonStats } from '../db/schema';
import type { JobName } from '../jobs';

const HOUR = 3_600_000;
// Spec values (S10b): a box score this late, or no schedule or standings run for this long, means ingestion stalled.
const LINES_LATE_MS = 4 * HOUR;
// The longest playoff games run six overtimes, about six hours; a game live for longer than this is stuck.
const LIVE_LATE_MS = 8 * HOUR;
const LINES_WINDOW_MS = 48 * HOUR;
const DAILY_STALE_MS = 50 * HOUR;
// The daily run after a game, and the next day's if that one failed.
const STATS_LATE_MS = 54 * HOUR;
const RESULTS_RUNS = 3;

export type DataHealthInput = {
  games: {
    publicId: string;
    status: GameStatus;
    startTimeUtc: Date;
    boxscoreFetchedAt: Date | null;
  }[];
  // per league, the last finished (not 'running') results runs started within 48 h, newest first, at most 3
  resultsRuns: Partial<Record<League, Exclude<JobStatus, 'running'>[]>>;
  // per league, max finished_at of schedule runs with status succeeded or partial; a missing league never succeeded
  lastScheduleSuccess: Partial<Record<League, Date>>;
  // the same for standings runs, but only status succeeded: a failed fetch still freezes records and ends partial
  lastStandingsSuccess: Partial<Record<League, Date>>;
  // per league and season type of the current season that has a final game started STATS_LATE_MS ago:
  // when the newest such game started, and when a stat of that type last changed (null: none stored)
  seasonStats: {
    league: League;
    seasonType: SeasonType;
    lastGameStart: Date;
    lastStored: Date | null;
  }[];
};

export function staleReasons(now: Date, input: DataHealthInput): string[] {
  const t = now.getTime();
  const reasons: string[] = [];
  for (const g of input.games) {
    const started = g.startTimeUtc.getTime();
    const late = g.status === 'LIVE' ? LIVE_LATE_MS : LINES_LATE_MS;
    const inWindow = started >= t - LINES_WINDOW_MS && started <= t - late;
    const off = g.status === 'POSTPONED' || g.status === 'CANCELLED';
    const done = g.status === 'FINAL' && g.boxscoreFetchedAt !== null;
    if (inWindow && !off && !done) {
      reasons.push(`${g.publicId}: started over ${late / HOUR} h ago, no box score yet`);
    }
  }
  for (const [league, runs] of Object.entries(input.resultsRuns)) {
    if (runs.length === RESULTS_RUNS && !runs.includes('succeeded')) {
      reasons.push(`${league}: last 3 results runs failed or partial`);
    }
  }
  // Each league runs its own jobs, so one league's success can't hide the other's failures.
  for (const league of leagueSchema.options) {
    for (const [job, lastSuccess] of [
      ['schedule', input.lastScheduleSuccess],
      ['standings', input.lastStandingsSuccess],
    ] as const) {
      const last = lastSuccess[league];
      if (last === undefined || t - last.getTime() > DAILY_STALE_MS) {
        reasons.push(`${league}: no successful ${job} run in 50 h`);
      }
    }
  }
  // Every game changes somebody's totals, so stats older than a game that long ago have stopped,
  // whether the job fails or the source repeats itself. Without games there is nothing to miss.
  for (const { league, seasonType, lastGameStart, lastStored } of input.seasonStats) {
    if (lastStored !== null && lastStored >= lastGameStart) continue;
    const since = lastStored
      ? `not updated since ${lastStored.toISOString().slice(0, 10)}`
      : 'never stored';
    reasons.push(`${league}: ${seasonType} season stats ${since}`);
  }
  return reasons;
}

// Per league, when the job last finished with one of the statuses.
async function lastFinished(
  db: Db,
  job: JobName,
  statuses: JobStatus[],
): Promise<Partial<Record<League, Date>>> {
  const league = sql<string>`${jobRuns.args}->>'league'`;
  const rows = await db
    .select({ league, at: max(jobRuns.finishedAt) })
    .from(jobRuns)
    .where(and(eq(jobRuns.job, job), inArray(jobRuns.status, statuses)))
    .groupBy(league);
  const last: Partial<Record<League, Date>> = {};
  for (const row of rows) {
    const parsed = leagueSchema.safeParse(row.league);
    if (parsed.success && row.at) last[parsed.data] = row.at;
  }
  return last;
}

async function loadSeasonStats(db: Db, now: Date): Promise<DataHealthInput['seasonStats']> {
  const rows: DataHealthInput['seasonStats'] = [];
  for (const league of leagueSchema.options) {
    const season = await currentSeason(db, league, now);
    if (season === null) continue;
    // The preseason's stats are never shown, and the NHL has none.
    for (const seasonType of ['REG', 'POST'] as const) {
      const [game] = await db
        .select({ start: max(games.startTimeUtc) })
        .from(games)
        .where(
          and(
            eq(games.league, league),
            eq(games.season, season),
            eq(games.seasonType, seasonType),
            notPlayIn,
            eq(games.status, 'FINAL'),
            lte(games.startTimeUtc, new Date(now.getTime() - STATS_LATE_MS)),
          ),
        );
      if (!game?.start) continue;
      const [stored] = await db
        .select({ at: max(seasonStats.fetchedAt) })
        .from(seasonStats)
        .innerJoin(players, eq(players.id, seasonStats.playerId))
        .where(
          and(
            eq(players.league, league),
            eq(seasonStats.season, season),
            eq(seasonStats.seasonType, seasonType),
          ),
        );
      rows.push({ league, seasonType, lastGameStart: game.start, lastStored: stored?.at ?? null });
    }
  }
  return rows;
}

export async function loadDataHealth(db: Db, now: Date): Promise<string[]> {
  const t = now.getTime();
  // A prefilter with the same bounds; staleReasons is the rule.
  const windowGames = await db
    .select({
      publicId: games.publicId,
      status: games.status,
      startTimeUtc: games.startTimeUtc,
      boxscoreFetchedAt: games.boxscoreFetchedAt,
    })
    .from(games)
    .where(between(games.startTimeUtc, new Date(t - LINES_WINDOW_MS), new Date(t - LINES_LATE_MS)));
  const resultsRuns: DataHealthInput['resultsRuns'] = {};
  for (const league of leagueSchema.options) {
    const rows = await db
      .select({ status: jobRuns.status })
      .from(jobRuns)
      .where(
        and(
          eq(jobRuns.job, 'results'),
          eq(sql`${jobRuns.args}->>'league'`, league),
          ne(jobRuns.status, 'running'),
          // A box score that always fails alerts for two days, then stops (and the off-season stays quiet).
          gte(jobRuns.startedAt, new Date(t - LINES_WINDOW_MS)),
        ),
      )
      // id breaks ties: runs started within one clock tick share a started_at.
      .orderBy(desc(jobRuns.startedAt), desc(jobRuns.id))
      .limit(RESULTS_RUNS);
    // The query already left out 'running'; this only narrows the type.
    resultsRuns[league] = rows.flatMap(({ status }) => (status === 'running' ? [] : [status]));
  }
  return staleReasons(now, {
    games: windowGames,
    resultsRuns,
    // A partial schedule run still stored games, so it counts as a success.
    lastScheduleSuccess: await lastFinished(db, 'schedule', ['succeeded', 'partial']),
    lastStandingsSuccess: await lastFinished(db, 'standings', ['succeeded']),
    seasonStats: await loadSeasonStats(db, now),
  });
}
