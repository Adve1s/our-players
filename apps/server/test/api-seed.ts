import type { DbHandle } from '../src/db/client';
import { upsertPlayers } from '../src/db/players';
import { upsertTeams } from '../src/db/teams';
import { backfillJob } from '../src/jobs/backfill';
import { resultsJob } from '../src/jobs/results';
import { rosterJob } from '../src/jobs/roster';
import { createLogger, type Job, type JobArgs, type JobContext, runJob } from '../src/jobs/runner';
import { scheduleJob } from '../src/jobs/schedule';
import { seasonStatsJob } from '../src/jobs/season-stats';
import { standingsJob } from '../src/jobs/standings';
import { loadNationalityOverrides } from '../src/nationality/overrides';
import { espnUrls, mapAthlete, mapTeams } from '../src/sources/espn-nba';
import { nhlUrls } from '../src/sources/nhl';
import { createTestDb } from './db';
import { freeAgent, girgensons, NO_OVERRIDES } from './db-data';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';

export const MERZLIKINS = 'nhl-8478007';
export const SILOVS = 'nhl-8481668';
export const RUST = 'nhl-8475810';
export const GIRGENSONS = 'nhl-8476878';
export const FREE_AGENT = 'nhl-8479356';
export const PORZINGIS = 'nba-3102531';
export const LEONS = 'nba-4897449';
export const EMBIID = 'nba-3059318';
export const TOWNS = 'nba-3136195';
// Not on any recorded roster, so the real roster run deactivates him.
export const GUSTAVSEN = 'nhl-1000001';
export const FORSLING = 'nhl-8478055';

const ROSTER_DAY = '2026-10-18';
const TEAMS = ['CBJ', 'FLA', 'PIT'];
const NHL_DAY = '2026-01-17';
const NHL_GAME = '2025020760';
const NHL_WEEK = '2026-03-24';
const NBA_DAYS = ['2026-03-16', '2026-03-23'];

function calendar(): unknown {
  const raw = loadFixture('nhl', 'schedule-calendar', ROSTER_DAY) as {
    teams: { abbrev: string }[];
  };
  raw.teams = raw.teams.filter((t) => TEAMS.includes(t.abbrev));
  return raw;
}

// Page 1 of the recorded 2025-26 regular season as the only page, so the job asks for no other.
function byathletePageOne(): unknown {
  const raw = loadFixture('espn-nba', 'byathlete', '2026') as {
    pagination: { pages: number; count: number };
  };
  raw.pagination = { ...raw.pagination, pages: 1, count: 50 };
  return raw;
}

function score(): unknown {
  const raw = loadFixture('nhl', 'score', NHL_DAY) as { games: { id: number }[] };
  raw.games = raw.games.filter((g) => String(g.id) === NHL_GAME);
  return raw;
}

// runJob records a failure instead of throwing and the log is silenced, so a broken seed must fail here.
// A partial run passes: some seeds (a 404ing box score, stub players) are partial on purpose.
export async function runSeedJob(
  ctx: JobContext,
  name: string,
  job: Job,
  args: JobArgs,
): Promise<void> {
  const result = await runJob(ctx, name, job, args);
  if (result.status === 'failed' || result.status === 'skipped') {
    const error = result.status === 'failed' ? result.error : 'skipped';
    const what = [name, args.league, args.date].filter(Boolean).join(' ');
    throw new Error(`seed: ${what} failed: ${error}`);
  }
}

// Every API test's data, stored by the real jobs over recorded fixtures; any other URL is a 404.
export async function seedApiDb(): Promise<DbHandle> {
  const handle = await createTestDb();
  const ctx: JobContext = {
    db: handle.db,
    client: fakeClient({
      [nhlUrls.scheduleCalendar(ROSTER_DAY)]: calendar(),
      ...Object.fromEntries(TEAMS.map((t) => [nhlUrls.roster(t), loadFixture('nhl', 'roster', t)])),
      [nhlUrls.score(NHL_DAY)]: score(),
      [nhlUrls.boxscore(NHL_GAME)]: loadFixture('nhl', 'boxscore', NHL_GAME),
      [nhlUrls.playerLanding('8476878')]: loadFixture('nhl', 'player-landing', '8476878'),
      [nhlUrls.playerLanding('8478007')]: loadFixture('nhl', 'player-landing', '8478007'),
      [nhlUrls.schedule(NHL_WEEK)]: loadFixture('nhl', 'schedule', NHL_WEEK),
      ...Object.fromEntries(
        NBA_DAYS.map((d) => [espnUrls.scoreboard(d), loadFixture('espn-nba', 'scoreboard', d)]),
      ),
      [espnUrls.summary('401810839')]: loadFixture('espn-nba', 'summary', '401810839'),
      [espnUrls.summary('401810899')]: loadFixture('espn-nba', 'summary', '401810899'),
      [espnUrls.athlete('3102531')]: loadFixture('espn-nba', 'athlete', '3102531'),
      [nhlUrls.summary('skater', '20252026', 2)]: loadFixture(
        'nhl',
        'skater-summary-reg-all',
        '20252026',
      ),
      [nhlUrls.summary('goalie', '20252026', 2)]: loadFixture(
        'nhl',
        'goalie-summary-reg-all',
        '20252026',
      ),
      [espnUrls.byathlete('2026', 2, 1)]: byathletePageOne(),
    }),
    now: () => new Date(`${ROSTER_DAY}T12:00:00Z`),
    log: createLogger(() => {}),
    overrides: NO_OVERRIDES,
  };
  const run = (name: string, job: Job, args: JobArgs) => runSeedJob(ctx, name, job, args);
  await upsertPlayers(
    handle.db,
    [
      {
        ...freeAgent,
        publicId: GUSTAVSEN,
        externalId: '1000001',
        firstName: 'Ola',
        lastName: 'Gustavsen',
        birthCountry: 'NOR',
        currentTeamExternalId: null,
      },
    ],
    NO_OVERRIDES,
  );
  await run('roster', rosterJob, { league: 'NHL' });
  await run('results', resultsJob, { league: 'NHL', date: NHL_DAY });
  await run('schedule', scheduleJob, { league: 'NHL', date: NHL_WEEK });
  for (const date of NBA_DAYS) await run('results', resultsJob, { league: 'NBA', date });
  await upsertPlayers(
    handle.db,
    [
      { ...girgensons, currentTeamExternalId: '29' },
      { ...freeAgent, birthCountry: 'LVA' },
    ],
    NO_OVERRIDES,
  );
  await upsertTeams(handle.db, mapTeams(loadFixture('espn-nba', 'teams', '2026-10-18')).teams);
  const [embiid, towns] = ['3059318', '3136195'].map(
    (id) => mapAthlete(loadFixture('espn-nba', 'athlete', id)).player,
  );
  if (!embiid || !towns) throw new Error('seed: athletes not mapped');
  await upsertPlayers(handle.db, [embiid, towns], await loadNationalityOverrides());
  await run('season-stats', seasonStatsJob, { league: 'NHL' });
  await run('season-stats', seasonStatsJob, { league: 'NBA' });
  return handle;
}

const UPCOMING_WEEK_GAME = '2025021127';
const UPCOMING_DAY = '2026-10-16';
const LIVE_GAME = 2026020119;

// PIT@COL in progress: the recorded FUT day with the one game's state and score changed in memory.
function liveScore(): unknown {
  const raw = loadFixture('nhl', 'score', `${UPCOMING_DAY}-states`) as {
    games: {
      id: number;
      gameState: string;
      awayTeam: { score?: number };
      homeTeam: { score?: number };
    }[];
  };
  const game = raw.games.find((g) => g.id === LIVE_GAME);
  if (!game) throw new Error(`seed: game ${LIVE_GAME} not in the 2026-10-16 fixture`);
  game.gameState = 'LIVE';
  game.awayTeam.score = 1;
  game.homeTeam.score = 2;
  return raw;
}

// Days with games but no box score yet, on top of seedApiDb: 2026-03-24 (every box score but MIN@TBL's 404s, so
// that run is partial) and the 2026-10-16 FUT day, its PIT@COL LIVE with `live`.
export async function seedUpcoming(handle: DbHandle, opts: { live?: boolean } = {}): Promise<void> {
  const ctx: JobContext = {
    db: handle.db,
    client: fakeClient({
      [nhlUrls.score(NHL_WEEK)]: loadFixture('nhl', 'score', NHL_WEEK),
      [nhlUrls.boxscore(UPCOMING_WEEK_GAME)]: loadFixture('nhl', 'boxscore', UPCOMING_WEEK_GAME),
      [nhlUrls.score(UPCOMING_DAY)]: opts.live
        ? liveScore()
        : loadFixture('nhl', 'score', `${UPCOMING_DAY}-states`),
    }),
    now: () => new Date(`${ROSTER_DAY}T12:00:00Z`),
    log: createLogger(() => {}),
    overrides: NO_OVERRIDES,
  };
  for (const date of [NHL_WEEK, UPCOMING_DAY])
    await runSeedJob(ctx, 'results', resultsJob, { league: 'NHL', date });
}

const MIXED_DAY = '2026-03-16';
const MIXED_GAMES = ['2025021064', '2025021067'];

// BOS@NJD (OT) and PIT@COL (Silovs and Rust next to Porziņģis's NBA line that night) only.
function mixedScore(): unknown {
  const raw = loadFixture('nhl', 'score', MIXED_DAY) as { games: { id: number }[] };
  raw.games = raw.games.filter((g) => MIXED_GAMES.includes(String(g.id)));
  return raw;
}

// The 2026-03-16 NHL results on top of seedApiDb. Players not on a recorded roster (COL, BOS, NJD) become stubs.
export async function seedMixedNight(handle: DbHandle): Promise<void> {
  const ctx: JobContext = {
    db: handle.db,
    client: fakeClient({
      [nhlUrls.score(MIXED_DAY)]: mixedScore(),
      ...Object.fromEntries(
        MIXED_GAMES.map((id) => [nhlUrls.boxscore(id), loadFixture('nhl', 'boxscore', id)]),
      ),
    }),
    now: () => new Date(`${ROSTER_DAY}T12:00:00Z`),
    log: createLogger(() => {}),
    overrides: NO_OVERRIDES,
  };
  await runSeedJob(ctx, 'results', resultsJob, { league: 'NHL', date: MIXED_DAY });
}

// The league tables of 2026-03-23 and the records on the stored games, on top of seedApiDb: the standings job freezes
// the 2026-03-24 week, the backfill fills the past days.
export async function seedStandings(handle: DbHandle): Promise<void> {
  const ctx: JobContext = {
    db: handle.db,
    client: fakeClient({
      [nhlUrls.standings('now')]: loadFixture('nhl', 'standings', '2026-03-23'),
      [espnUrls.standings()]: loadFixture('espn-nba', 'standings', '2026'),
      [nhlUrls.score(NHL_DAY)]: score(),
      [nhlUrls.standings('2026-01-16')]: loadFixture('nhl', 'standings', '2026-01-16'),
      ...Object.fromEntries(
        NBA_DAYS.map((d) => [espnUrls.scoreboard(d), loadFixture('espn-nba', 'scoreboard', d)]),
      ),
    }),
    now: () => new Date('2026-03-24T12:00:00Z'),
    log: createLogger(() => {}),
    overrides: NO_OVERRIDES,
  };
  await runSeedJob(ctx, 'standings', standingsJob, { league: 'NHL' });
  await runSeedJob(ctx, 'standings', standingsJob, { league: 'NBA' });
  await runSeedJob(ctx, 'backfill', backfillJob, { league: 'NHL', from: NHL_DAY, to: NHL_DAY });
  for (const day of NBA_DAYS)
    await runSeedJob(ctx, 'backfill', backfillJob, { league: 'NBA', from: day, to: day });
}

const WARRIORS = '9';

// The Warriors' recorded roster on top of seedApiDb, so one team has all its players. Every other team's roster is a
// 404: the run is partial on purpose, and a partial run deactivates nobody. The real overrides, since the job recomputes
// every nationality.
export async function seedNbaRoster(handle: DbHandle): Promise<void> {
  const ctx: JobContext = {
    db: handle.db,
    client: fakeClient({
      [espnUrls.teams()]: loadFixture('espn-nba', 'teams', ROSTER_DAY),
      [espnUrls.roster(WARRIORS)]: loadFixture('espn-nba', 'roster', WARRIORS),
    }),
    now: () => new Date(`${ROSTER_DAY}T12:00:00Z`),
    log: createLogger(() => {}),
    overrides: await loadNationalityOverrides(),
  };
  await runSeedJob(ctx, 'roster', rosterJob, { league: 'NBA' });
}
