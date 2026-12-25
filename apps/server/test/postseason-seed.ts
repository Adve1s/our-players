import { addDays, type League } from '@our-players/shared';
import { eq } from 'drizzle-orm';
import type { DbHandle } from '../src/db/client';
import { upsertPlayers } from '../src/db/players';
import { games, statLines } from '../src/db/schema';
import { upsertStandings } from '../src/db/standings';
import { upsertTeams } from '../src/db/teams';
import { resultsJob } from '../src/jobs/results';
import type { JobContext } from '../src/jobs/runner';
import { scheduleJob } from '../src/jobs/schedule';
import { seasonStatsJob } from '../src/jobs/season-stats';
import { createLogger } from '../src/log';
import { espnUrls, mapStandings as mapEspnStandings, mapTeams } from '../src/sources/espn-nba';
import { mapStandings as mapNhlStandings, mapScheduleCalendar, nhlUrls } from '../src/sources/nhl';
import { runSeedJob } from './api-seed';
import { girgensons, NO_OVERRIDES } from './db-data';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';
import { clubStatsRoutes } from './nhl-club-stats';

// Last spring as the sources told it, day by day: the NHL from round 1, the NBA from the play-in, both to the final.
const FIRST: Record<League, string> = { NHL: '2026-04-18', NBA: '2026-04-14' };
const LAST = '2026-06-14';

const recorded = (day: string): unknown => {
  try {
    return loadFixture('espn-nba', 'scoreboard', day);
  } catch {
    return { events: [] }; // a day off
  }
};

type RawNhlWeek = { gameWeek: { date: string; games: object[] }[] };

// Stores the league's table as it ended, then its playoffs. `to`: the last day whose results are in; the days after
// it are not listed yet, as a source lists a round only once it knows who plays.
export async function seedPostseason(
  { db }: DbHandle,
  league: League,
  { to = LAST } = {},
): Promise<void> {
  const routes: Record<string, unknown> = {};
  const weeks: string[] = [];
  for (let week = FIRST[league]; week <= to; week = addDays(week, 7)) {
    weeks.push(week);
    if (league === 'NHL') {
      const raw = loadFixture('nhl', 'schedule', week) as RawNhlWeek;
      raw.gameWeek = raw.gameWeek.filter((d) => d.date <= to);
      routes[nhlUrls.schedule(week)] = raw;
    } else
      for (let i = 0; i < 7; i++) {
        const day = addDays(week, i);
        routes[espnUrls.scoreboard(day)] = day <= to ? recorded(day) : { events: [] };
      }
  }
  const { teams } =
    league === 'NHL'
      ? mapScheduleCalendar(loadFixture('nhl', 'schedule-calendar', '2025-12-01'))
      : mapTeams(loadFixture('espn-nba', 'teams', '2026-10-18'));
  const { standings } =
    league === 'NHL'
      ? mapNhlStandings(loadFixture('nhl', 'standings', '2026-04-17'))
      : mapEspnStandings(loadFixture('espn-nba', 'standings', '2026'));
  const ctx: JobContext = {
    db,
    client: fakeClient(routes),
    now: () => new Date(`${addDays(to, 1)}T12:00:00Z`),
    log: createLogger(() => {}),
    overrides: NO_OVERRIDES,
  };
  await upsertTeams(db, teams);
  await upsertStandings(db, league, standings);
  for (const date of weeks) await runSeedJob(ctx, 'schedule', scheduleJob, { league, date });
}

const NIGHT = '2026-04-25';
const TONIGHT = '2026-04-26';
const PIT_PHI = { game3: 'nhl-2025030143', game4: '2025030144' };
const PLAY_IN_NIGHT = '2026-04-15';
const GS_LAC = '401866756';

// The next day as the league listed it the morning before: the recorded games without their results.
function tonight(): unknown {
  const raw = loadFixture('nhl', 'schedule', NIGHT) as {
    gameWeek: {
      date: string;
      games: { gameState: string; awayTeam: { score?: number }; homeTeam: { score?: number } }[];
    }[];
  };
  raw.gameWeek = raw.gameWeek.filter((d) => d.date === TONIGHT);
  for (const game of raw.gameWeek.flatMap((d) => d.games)) {
    game.gameState = 'FUT';
    delete game.awayTeam.score;
    delete game.homeTeam.score;
  }
  return raw;
}

// The morning of 2026-04-26 on top of seedApiDb, for the screenshots: both leagues' round 1 under way, PIT@PHI and the
// play-in GS@LAC with their box scores, that evening's NHL games still to come. The playoff stats are the finished
// playoffs' (the source keeps no others), and PIT@PHI's game 3 repeats game 4's lines, as only one was recorded.
export async function seedPlayoffNight(handle: DbHandle): Promise<void> {
  const { db } = handle;
  await seedPostseason(handle, 'NHL', { to: NIGHT });
  await seedPostseason(handle, 'NBA', { to: NIGHT });
  await upsertPlayers(db, [{ ...girgensons, currentTeamExternalId: '14' }], NO_OVERRIDES);
  const ctx: JobContext = {
    db,
    client: fakeClient({
      ...clubStatsRoutes(2, 3),
      [nhlUrls.score(NIGHT)]: loadFixture('nhl', 'score', NIGHT),
      [nhlUrls.boxscore(PIT_PHI.game4)]: loadFixture('nhl', 'boxscore', PIT_PHI.game4),
      [nhlUrls.schedule(TONIGHT)]: tonight(),
      [espnUrls.scoreboard(PLAY_IN_NIGHT)]: recorded(PLAY_IN_NIGHT),
      [espnUrls.summary(GS_LAC)]: loadFixture('espn-nba', 'summary', GS_LAC),
    }),
    now: () => new Date(`${TONIGHT}T12:00:00Z`),
    log: createLogger(() => {}),
    overrides: NO_OVERRIDES,
  };
  await runSeedJob(ctx, 'results', resultsJob, { league: 'NHL', date: NIGHT });
  await runSeedJob(ctx, 'schedule', scheduleJob, { league: 'NHL', date: TONIGHT });
  await runSeedJob(ctx, 'results', resultsJob, { league: 'NBA', date: PLAY_IN_NIGHT });
  await runSeedJob(ctx, 'season-stats', seasonStatsJob, { league: 'NHL' });
  const idOf = async (publicId: string) => {
    const [row] = await db.select({ id: games.id }).from(games).where(eq(games.publicId, publicId));
    if (!row) throw new Error(`seed: no game ${publicId}`);
    return row.id;
  };
  const gameId = await idOf(PIT_PHI.game3);
  const lines = await db
    .select()
    .from(statLines)
    .where(eq(statLines.gameId, await idOf(`nhl-${PIT_PHI.game4}`)));
  await db.insert(statLines).values(lines.map((line) => ({ ...line, gameId })));
}
