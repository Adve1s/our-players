import type { Game } from '@our-players/shared';
import { eq } from 'drizzle-orm';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { DbHandle } from '../src/db/client';
import { upsertGames } from '../src/db/games';
import { games, standings, statLines, teams } from '../src/db/schema';
import { upsertTeams } from '../src/db/teams';
import { backfillJob } from '../src/jobs/backfill';
import { createLogger, type JobArgs, type JobContext, runJob } from '../src/jobs/runner';
import { standingsJob } from '../src/jobs/standings';
import { espnUrls } from '../src/sources/espn-nba';
import { mapBoxscore, mapScheduleCalendar, nhlUrls } from '../src/sources/nhl';
import { createTestDb } from './db';
import { NO_OVERRIDES, nhlGame } from './db-data';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';
import { list, obj } from './json';

let handle: DbHandle;
let ctx: JobContext;
let warnings: string[];

beforeAll(async () => (await createTestDb()).close(), 30_000);

beforeEach(async () => {
  handle = await createTestDb();
  warnings = [];
  ctx = {
    db: handle.db,
    client: fakeClient({}),
    now: () => new Date('2026-03-24T12:00:00Z'),
    log: createLogger((level, line) => {
      if (level === 'warn') warnings.push((JSON.parse(line) as { msg: string }).msg);
    }),
    overrides: NO_OVERRIDES,
  };
});

afterEach(() => handle.close());

function useRoutes(routes: Record<string, unknown>) {
  ctx.client = fakeClient(routes);
}

async function gameRow(publicId: string) {
  const [row] = await handle.db.select().from(games).where(eq(games.publicId, publicId));
  if (!row) throw new Error(`test setup: game ${publicId} not stored`);
  return row;
}

describe('standingsJob', () => {
  const run = () => runJob(ctx, 'standings', standingsJob, { league: 'NHL' });
  const table = () => loadFixture('nhl', 'standings', '2026-03-23');
  const useTable = (payload: unknown) => useRoutes({ [nhlUrls.standings('now')]: payload });
  // Pittsburgh on 2026-03-23.
  const PIT_RECORD = {
    wins: 35,
    losses: 19,
    otLosses: 16,
    place: { conference: 'EAST', rank: 6 },
  };

  const storeGame = () =>
    upsertGames(handle.db, [
      {
        ...nhlGame,
        publicId: 'nhl-2025030111',
        externalId: '2025030111',
        season: '2025-26',
        seasonType: 'POST',
        gameDate: '2026-04-18',
        startTimeUtc: '2026-04-18T23:00:00.000Z',
        status: 'SCHEDULED',
        homeTeamExternalId: '5', // PIT
        awayTeamExternalId: '29', // CBJ
        homeScore: null,
        awayScore: null,
        periodScores: null,
        endedIn: null,
      },
    ]);

  beforeEach(async () => {
    const calendar = mapScheduleCalendar(loadFixture('nhl', 'schedule-calendar', '2026-10-18'));
    await upsertTeams(handle.db, calendar.teams);
  });

  it('stores the 32 teams and freezes the records of a scheduled game', async () => {
    await storeGame();
    useTable(table());
    expect(await run()).toMatchObject({
      status: 'succeeded',
      counts: { standings: 32, gamesFrozen: 1 },
    });
    expect(await handle.db.select().from(standings)).toHaveLength(32);
    expect((await gameRow('nhl-2025030111')).homeStanding).toEqual(PIT_RECORD);
  });

  it('a second run over the same table changes nothing', async () => {
    await storeGame();
    useTable(table());
    await run();
    expect(await run()).toMatchObject({
      status: 'succeeded',
      counts: { standings: 0, gamesFrozen: 0 },
    });
  });

  const withUnknownTeam = () => {
    const raw = table();
    obj(list(raw, 'standings')[0], 'teamAbbrev').default = 'XXX';
    return raw;
  };

  // The game is stored after the first run, so only the second one can freeze it.
  it.each<[string, () => Record<string, unknown>, unknown]>([
    [
      'an empty answer succeeds',
      () => ({ [nhlUrls.standings('now')]: loadFixture('nhl', 'standings', '2026-09-28') }),
      { status: 'succeeded', error: null },
    ],
    ['a 404 is partial', () => ({}), { status: 'partial', error: expect.stringContaining('404') }],
    [
      'an unknown team is partial',
      () => ({ [nhlUrls.standings('now')]: withUnknownTeam() }),
      { status: 'partial', error: expect.stringContaining('unknown team NHL/XXX') },
    ],
  ])('%s, keeps the stored table and still freezes a playoff game', async (_, routes, outcome) => {
    useTable(table());
    await run();
    await storeGame();
    useRoutes(routes());

    const result = await run();
    expect(result).toMatchObject({ counts: { gamesFrozen: 1 } });
    expect(result).toMatchObject(outcome as object);
    expect(await handle.db.select().from(standings)).toHaveLength(32);
    expect((await gameRow('nhl-2025030111')).homeStanding).toEqual(PIT_RECORD);
  });

  // CBJ against PIT, a regular-season game that hasn't started.
  const nextGame: Game = {
    ...nhlGame,
    publicId: 'nhl-2025021140',
    externalId: '2025021140',
    season: '2025-26',
    gameDate: '2026-03-25',
    startTimeUtc: '2026-03-25T23:00:00.000Z',
    status: 'SCHEDULED',
    homeTeamExternalId: '5',
    awayTeamExternalId: '29',
    homeScore: null,
    awayScore: null,
    periodScores: null,
    endedIn: null,
  };
  const playedOn = (startTimeUtc: string): Game => ({
    ...nhlGame,
    season: '2025-26',
    gameDate: startTimeUtc.slice(0, 10),
    startTimeUtc,
  });
  const NO_TABLE = '2026-09-28';

  it('a failed fetch without any stored table leaves a record unknown, not 0-0', async () => {
    await upsertGames(handle.db, [nextGame]);
    useRoutes({});
    expect(await run()).toMatchObject({ status: 'partial', counts: { gamesFrozen: 0 } });
    expect(await gameRow(nextGame.publicId)).toMatchObject({
      homeStanding: null,
      awayStanding: null,
    });
  });

  it('an empty answer before the first game gives that game 0-0-0', async () => {
    await upsertGames(handle.db, [nextGame]);
    useTable(loadFixture('nhl', 'standings', NO_TABLE));
    expect(await run()).toMatchObject({ status: 'succeeded', counts: { gamesFrozen: 1 } });
    expect((await gameRow(nextGame.publicId)).homeStanding).toEqual({
      wins: 0,
      losses: 0,
      otLosses: 0,
      place: null,
    });
  });

  // The clock is 2026-03-24 12:00.
  it.each<[string, Game[], string]>([
    [
      'between two regular-season games',
      [playedOn('2026-03-22T23:00:00.000Z'), nextGame],
      'partial',
    ],
    ['on the first day', [playedOn('2026-03-23T23:00:00.000Z'), nextGame], 'succeeded'],
    ['after the last game', [playedOn('2026-03-22T23:00:00.000Z')], 'succeeded'],
    ['after a long break', [playedOn('2026-03-10T23:00:00.000Z'), nextGame], 'succeeded'],
  ])('an empty answer %s', async (_, stored, status) => {
    await upsertGames(handle.db, stored);
    useTable(loadFixture('nhl', 'standings', NO_TABLE));
    expect(await run()).toMatchObject({
      status,
      error:
        status === 'partial'
          ? expect.stringContaining('no NHL table in mid-season: nhl standings: empty list')
          : null,
    });
  });

  it('logs the warnings of the source', async () => {
    useTable(loadFixture('nhl', 'standings', '2026-09-28'));
    await run();
    expect(warnings).toEqual(['nhl standings: empty list']);
  });
});

describe('backfillJob records', () => {
  const backfill = (args: JobArgs) => runJob(ctx, 'backfill', backfillJob, args);

  // score/<date> with only the given games, so the job asks for no box score we haven't recorded.
  function scoreOnly(date: string, keep: number[]): unknown {
    const score = loadFixture('nhl', 'score', date) as { games: { id: number }[] };
    score.games = score.games.filter((g) => keep.includes(g.id));
    return score;
  }

  it('gives an NHL game the table of the day before', async () => {
    useRoutes({
      [nhlUrls.score('2026-01-17')]: scoreOnly('2026-01-17', [2025020760]),
      [nhlUrls.boxscore('2025020760')]: loadFixture('nhl', 'boxscore', '2025020760'),
      [nhlUrls.standings('2026-01-16')]: loadFixture('nhl', 'standings', '2026-01-16'),
    });
    const result = await backfill({ league: 'NHL', from: '2026-01-17', to: '2026-01-17' });
    expect(result).toMatchObject({ counts: { recordsFilled: 1 } });

    const row = await gameRow('nhl-2025020760');
    expect(row.awayStanding).toEqual({
      wins: 21,
      losses: 19,
      otLosses: 7,
      place: { conference: 'EAST', rank: 15 },
    });
    expect(row.homeStanding).toEqual({
      wins: 22,
      losses: 14,
      otLosses: 10,
      place: { conference: 'EAST', rank: 8 },
    });
  });

  it("gives NBA games the records of the day's own scoreboard, without a place", async () => {
    useRoutes({
      [espnUrls.scoreboard('2026-03-16')]: loadFixture('espn-nba', 'scoreboard', '2026-03-16'),
    });
    await backfill({ league: 'NBA', from: '2026-03-16', to: '2026-03-16' });

    const stored = await handle.db.select().from(teams);
    const rows = await handle.db.select().from(games);
    const standingOf = (abbrev: string) => {
      const id = stored.find((t) => t.abbrev === abbrev)?.id;
      const game = rows.find((g) => g.homeTeamId === id || g.awayTeamId === id);
      return game?.homeTeamId === id ? game?.homeStanding : game?.awayStanding;
    };
    const record = (wins: number, losses: number) => ({
      wins,
      losses,
      otLosses: null,
      place: null,
    });
    expect(standingOf('GS')).toEqual(record(32, 35));
    expect(standingOf('ATL')).toEqual(record(36, 31));
    expect(standingOf('ORL')).toEqual(record(38, 28));
  });

  it('stores the games and lines of every day when the standings fail', async () => {
    const boxscore = loadFixture('nhl', 'boxscore', '2025021127');
    useRoutes({
      [nhlUrls.score('2026-03-23')]: scoreOnly('2026-03-23', []),
      [nhlUrls.score('2026-03-24')]: scoreOnly('2026-03-24', [2025021127]),
      [nhlUrls.boxscore('2025021127')]: boxscore,
    });
    const result = await backfill({ league: 'NHL', from: '2026-03-23', to: '2026-03-24' });

    expect(result).toMatchObject({
      status: 'partial',
      error: expect.stringMatching(/records 2026-03-23: .*records 2026-03-24: /),
    });
    expect((await gameRow('nhl-2025021127')).status).toBe('FINAL');
    expect(await handle.db.select().from(statLines)).toHaveLength(
      mapBoxscore(boxscore).lines.length,
    );
  });
});
