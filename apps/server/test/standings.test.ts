import type { Game, GameStanding, League, PastRecord, Standing } from '@our-players/shared';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Db, DbHandle } from '../src/db/client';
import { upsertGames } from '../src/db/games';
import { games, standings } from '../src/db/schema';
import { fillPast, freezeUpcoming, upsertStandings } from '../src/db/standings';
import { upsertTeams } from '../src/db/teams';
import { createTestDb } from './db';
import { bos, cbj, celtics, nbaGame, nhlGame, nyi, sixers } from './db-data';

const NOW = new Date('2026-12-23T12:00:00.000Z');
const TOMORROW = '2026-12-24T00:00:00.000Z';
const AFTER_START = new Date('2026-12-24T00:05:00.000Z');

// The Date read back has millisecond resolution, so a later write needs a strictly later clock.
const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

const row = (over: Partial<Standing>): Standing => ({
  season: '2026-27',
  teamExternalId: null,
  teamAbbrev: 'CBJ',
  fullName: 'Columbus Blue Jackets',
  conference: 'EAST',
  division: 'Metropolitan',
  conferenceRank: 5,
  divisionRank: 3,
  wildcardRank: null,
  gamesPlayed: 29,
  wins: 18,
  losses: 8,
  otLosses: 3,
  points: 39,
  winPct: 0.6206896551724138,
  gamesBehind: null,
  scoredPerGame: 3.2,
  allowedPerGame: 2.7,
  lastTen: { wins: 6, losses: 3, otLosses: 1 },
  streak: 'W2',
  home: { wins: 10, losses: 3, otLosses: 1 },
  away: { wins: 8, losses: 5, otLosses: 2 },
  ...over,
});
const cbjRow = row({});
const nyiRow = row({
  teamAbbrev: 'NYI',
  fullName: 'New York Islanders',
  conferenceRank: 12,
  gamesPlayed: 30,
  wins: 12,
  losses: 14,
  otLosses: 4,
});
const table = [cbjRow, nyiRow];
// The same table a game later.
const newerTable = [
  { ...cbjRow, gamesPlayed: 30, wins: 19, conferenceRank: 4 },
  { ...nyiRow, gamesPlayed: 31, losses: 15, conferenceRank: 13 },
];

const nhlRecord = (
  wins: number,
  losses: number,
  otLosses: number,
  rank: number | null,
): GameStanding => ({
  wins,
  losses,
  otLosses,
  place: rank === null ? null : { conference: 'EAST', rank },
});
const nbaRecord = (wins: number, losses: number, rank: number | null): GameStanding => ({
  wins,
  losses,
  otLosses: null,
  place: rank === null ? null : { conference: 'EAST', rank },
});
const CBJ_STORED = nhlRecord(18, 8, 3, 5);
const NYI_STORED = nhlRecord(12, 14, 4, 12);
const FROZEN = { home: CBJ_STORED, away: NYI_STORED };
const NEWER = { home: nhlRecord(19, 8, 3, 4), away: nhlRecord(12, 15, 4, 13) };
const NHL_ZERO = nhlRecord(0, 0, 0, null);
const NBA_ZERO = nbaRecord(0, 0, null);
const EMPTY = { home: null, away: null };

// Home CBJ, away NYI.
const upcoming: Game = {
  ...nhlGame,
  publicId: 'nhl-2026020500',
  externalId: '2026020500',
  gameDate: '2026-12-23',
  startTimeUtc: TOMORROW,
  status: 'SCHEDULED',
  homeScore: null,
  awayScore: null,
  periodScores: null,
  endedIn: null,
};
// Home Celtics, away 76ers.
const nbaUpcoming: Game = {
  ...nbaGame,
  publicId: 'nba-401810500',
  externalId: '401810500',
  gameDate: '2026-12-23',
  startTimeUtc: TOMORROW,
  status: 'SCHEDULED',
  homeScore: null,
  awayScore: null,
  periodScores: null,
  endedIn: null,
};
const asFinal = (game: Game): Game => ({
  ...game,
  status: 'FINAL',
  homeScore: 3,
  awayScore: 2,
  endedIn: 'REG',
});

const past = (
  teamAbbrev: string,
  teamExternalId: string | null,
  standing: GameStanding,
  season = '2026-27',
): PastRecord => ({ season, teamExternalId, teamAbbrev, standing });

let handle: DbHandle;
let db: Db;

beforeEach(async () => {
  handle = await createTestDb();
  db = handle.db;
  await upsertTeams(db, [cbj, nyi, bos, celtics, sixers]);
});
afterEach(() => handle.close());

async function gameRow(game: Game) {
  const [stored] = await db.select().from(games).where(eq(games.publicId, game.publicId));
  if (!stored) throw new Error(`test setup: game ${game.publicId} not stored`);
  return stored;
}
async function sides(game: Game) {
  const { homeStanding, awayStanding } = await gameRow(game);
  return { home: homeStanding, away: awayStanding };
}
// A game as an earlier freeze left it.
async function storeFrozen(game: Game, home: GameStanding, away: GameStanding) {
  await upsertGames(db, [game]);
  await db
    .update(games)
    .set({ homeStanding: home, awayStanding: away })
    .where(eq(games.publicId, game.publicId));
}

describe('upsertStandings', () => {
  it('stores each row under its team', async () => {
    expect(await upsertStandings(db, 'NHL', table)).toBe(2);
    const { teamExternalId: _id, teamAbbrev: _abbrev, ...columns } = cbjRow;
    const stored = await db.select().from(standings).where(eq(standings.conferenceRank, 5));
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject(columns);
  });

  it('storing the same standings twice writes nothing the second time', async () => {
    await upsertStandings(db, 'NHL', table);
    const first = await db.select().from(standings).orderBy(standings.teamId);
    expect(first).toHaveLength(2);
    await tick();
    expect(await upsertStandings(db, 'NHL', table)).toBe(0);
    expect(await db.select().from(standings).orderBy(standings.teamId)).toEqual(first);
  });

  it('an unknown abbreviation among valid rows throws and stores no row', async () => {
    await expect(
      upsertStandings(db, 'NHL', [cbjRow, { ...nyiRow, teamAbbrev: 'XYZ' }]),
    ).rejects.toThrow('unknown team NHL/XYZ');
    expect(await db.select().from(standings)).toEqual([]);
  });

  it('an abbreviation two stored teams share throws and stores no row', async () => {
    await upsertTeams(db, [{ ...nyi, externalId: '99' }]);
    await expect(upsertStandings(db, 'NHL', table)).rejects.toThrow('ambiguous team NHL/NYI');
    expect(await db.select().from(standings)).toEqual([]);
  });

  it('a count the API would refuse throws and leaves the stored table', async () => {
    await upsertStandings(db, 'NHL', table);
    const before = await db.select().from(standings).orderBy(standings.teamId);
    await expect(upsertStandings(db, 'NHL', [cbjRow, { ...nyiRow, losses: -1 }])).rejects.toThrow(
      /standings NHL\/NYI: [\s\S]*losses/,
    );
    expect(await db.select().from(standings).orderBy(standings.teamId)).toEqual(before);
  });

  it("removes a row of this season or later that the league's new table leaves out", async () => {
    await upsertStandings(db, 'NBA', [
      row({ teamExternalId: '2', teamAbbrev: 'BOS', otLosses: null }),
    ]);
    await upsertStandings(db, 'NHL', [...table, row({ teamAbbrev: 'BOS', season: '2099-00' })]);
    expect(await upsertStandings(db, 'NHL', table)).toBe(1);
    // CBJ and NYI, and the NBA's Celtics untouched.
    expect(await db.select().from(standings)).toHaveLength(3);
  });

  it('refuses a table that leaves out three teams of this season: it is cut short', async () => {
    const more = ['1', '3', '4'].map((externalId) => ({
      ...cbj,
      externalId,
      name: externalId,
      abbrev: `T${externalId}`,
    }));
    await upsertTeams(db, more);
    await upsertStandings(db, 'NHL', [...table, ...more.map((t) => row({ teamAbbrev: t.abbrev }))]);
    await expect(upsertStandings(db, 'NHL', table)).rejects.toThrow('leaves out 3 teams');
    expect(await db.select().from(standings)).toHaveLength(5);
  });

  // Seen 2026-09-30: the new season's table starts with only some of the teams.
  it("keeps last season's row of a team the new table does not have yet", async () => {
    await upsertStandings(db, 'NHL', [cbjRow, { ...nyiRow, season: '2025-26' }]);
    await upsertStandings(db, 'NHL', [cbjRow]);
    expect(await db.select().from(standings)).toHaveLength(2);
  });

  it('matches by external ID, not abbreviation, when the source gives one', async () => {
    await upsertStandings(db, 'NBA', [
      row({ teamExternalId: '2', teamAbbrev: 'BSN', fullName: 'Boston Celtics', otLosses: null }),
    ]);
    await upsertGames(db, [nbaUpcoming]);
    await freezeUpcoming(db, 'NBA', NOW);
    expect((await sides(nbaUpcoming)).home).toEqual(nbaRecord(18, 8, 5));
  });

  it('an unknown external ID throws even when the abbreviation is known', async () => {
    await expect(
      upsertStandings(db, 'NBA', [row({ teamExternalId: '999', teamAbbrev: 'BOS' })]),
    ).rejects.toThrow('unknown team NBA/BOS');
  });
});

describe('freezeUpcoming', () => {
  it('a scheduled game tomorrow holds both stored records and places', async () => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [upcoming]);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(1);
    expect(await sides(upcoming)).toEqual(FROZEN);
  });

  it('freezing twice writes nothing the second time', async () => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [upcoming]);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(1);
    const first = await gameRow(upcoming);
    await tick();
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(0);
    expect(await gameRow(upcoming)).toEqual(first);
  });

  it('newer standings before the start replace the record and move updated_at', async () => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [upcoming]);
    await freezeUpcoming(db, 'NHL', NOW);
    const first = await gameRow(upcoming);
    await tick();
    await upsertStandings(db, 'NHL', newerTable);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(1);
    expect(await sides(upcoming)).toEqual(NEWER);
    expect((await gameRow(upcoming)).updatedAt.getTime()).toBeGreaterThan(
      first.updatedAt.getTime(),
    );
  });

  it.each<[string, Game, Date]>([
    ['past its start but still SCHEDULED', upcoming, AFTER_START],
    ['exactly at its start', upcoming, new Date(TOMORROW)],
    // NOW is before the start, so only the status can stop these two.
    ['LIVE', { ...upcoming, status: 'LIVE', homeScore: 0, awayScore: 0 }, NOW],
    ['FINAL', asFinal(upcoming), NOW],
  ])('new standings leave a game %s unchanged', async (_name, game, now) => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [upcoming]);
    await freezeUpcoming(db, 'NHL', NOW);
    await upsertGames(db, [game]);
    await upsertStandings(db, 'NHL', newerTable);
    expect(await freezeUpcoming(db, 'NHL', now)).toBe(0);
    expect(await sides(upcoming)).toEqual(FROZEN);
  });

  it('a preseason game gets no record', async () => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [{ ...upcoming, seasonType: 'PRE' }]);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(0);
    expect(await sides(upcoming)).toEqual(EMPTY);
  });

  it('a playoff game holds the regular-season record and place', async () => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [{ ...upcoming, seasonType: 'POST' }]);
    await freezeUpcoming(db, 'NHL', NOW);
    expect(await sides(upcoming)).toEqual(FROZEN);
  });

  it.each<[League, Game, Standing[], GameStanding]>([
    ['NHL', upcoming, table, NHL_ZERO],
    [
      'NBA',
      nbaUpcoming,
      [
        row({ teamExternalId: '2', teamAbbrev: 'BOS', otLosses: null }),
        row({ teamExternalId: '20', teamAbbrev: 'PHI', otLosses: null }),
      ],
      NBA_ZERO,
    ],
  ])(
    "a new %s season's opener shows 0-0, not last season's record",
    async (league, game, rows, zero) => {
      await upsertStandings(
        db,
        league,
        rows.map((r) => ({ ...r, season: '2025-26' })),
      );
      await upsertGames(db, [game]);
      await freezeUpcoming(db, league, NOW);
      expect(await sides(game)).toEqual({ home: zero, away: zero });
    },
  );

  it('a playoff game without a row of its season has no record', async () => {
    await upsertGames(db, [{ ...upcoming, seasonType: 'POST' }]);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(0);
    expect(await sides(upcoming)).toEqual(EMPTY);
  });

  it('once the opener starts, a team without a row of this season loses its 0-0 on the next game', async () => {
    const opener: Game = {
      ...upcoming,
      publicId: 'nhl-2026020001',
      externalId: '2026020001',
      awayTeamExternalId: bos.externalId,
    };
    // CBJ's second game; NYI is still before its first.
    const second: Game = { ...upcoming, startTimeUtc: '2026-12-26T00:00:00.000Z' };
    await upsertGames(db, [opener, second]);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(2);
    expect(await sides(second)).toEqual({ home: NHL_ZERO, away: NHL_ZERO });
    expect(await freezeUpcoming(db, 'NHL', AFTER_START)).toBe(1);
    expect(await sides(second)).toEqual({ home: null, away: NHL_ZERO });
    expect(await sides(opener)).toEqual({ home: NHL_ZERO, away: NHL_ZERO });
  });

  it.each<[string, Partial<Game>]>([
    ['postponed', { status: 'POSTPONED' }],
    ['cancelled', { status: 'CANCELLED' }],
    ['preseason', { seasonType: 'PRE' }],
    ["last season's", { season: '2025-26' }],
  ])('a %s earlier game does not count as started', async (_name, over) => {
    await upsertGames(db, [{ ...nhlGame, ...over }, upcoming]);
    await freezeUpcoming(db, 'NHL', NOW);
    expect(await sides(upcoming)).toEqual({ home: NHL_ZERO, away: NHL_ZERO });
  });

  it('a row of this season with 0 games played gives 0-0 without a place', async () => {
    const unplayed = { gamesPlayed: 0, wins: 0, losses: 0, otLosses: 0 };
    await upsertStandings(
      db,
      'NHL',
      table.map((r) => ({ ...r, ...unplayed })),
    );
    await upsertGames(db, [upcoming]);
    await freezeUpcoming(db, 'NHL', NOW);
    expect(await sides(upcoming)).toEqual({ home: NHL_ZERO, away: NHL_ZERO });
  });

  it('a postponed game scheduled again takes the newer record', async () => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [upcoming]);
    await freezeUpcoming(db, 'NHL', NOW);
    await upsertGames(db, [{ ...upcoming, status: 'POSTPONED' }]);
    await upsertStandings(db, 'NHL', newerTable);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(0);
    await upsertGames(db, [
      { ...upcoming, gameDate: '2027-01-20', startTimeUtc: '2027-01-21T00:00:00.000Z' },
    ]);
    expect(await freezeUpcoming(db, 'NHL', AFTER_START)).toBe(1);
    expect(await sides(upcoming)).toEqual(NEWER);
  });

  it('upsertGames over a frozen game leaves both records unchanged', async () => {
    await upsertStandings(db, 'NHL', table);
    await upsertGames(db, [upcoming]);
    await freezeUpcoming(db, 'NHL', NOW);
    expect(await upsertGames(db, [asFinal(upcoming)])).toBe(1);
    expect(await sides(upcoming)).toEqual(FROZEN);
  });

  it("leaves the other league's games alone", async () => {
    await upsertGames(db, [upcoming, nbaUpcoming]);
    expect(await freezeUpcoming(db, 'NHL', NOW)).toBe(1);
    expect(await sides(nbaUpcoming)).toEqual(EMPTY);
  });
});

describe('fillPast', () => {
  const final = asFinal(upcoming);
  const nbaFinal = asFinal(nbaUpcoming);
  const date = '2026-12-23';

  it('a different record overwrites a frozen one', async () => {
    await storeFrozen(final, CBJ_STORED, NYI_STORED);
    const records = [past('CBJ', null, NEWER.home), past('NYI', null, NEWER.away)];
    expect(await fillPast(db, 'NHL', date, records)).toBe(1);
    expect(await sides(final)).toEqual(NEWER);
    expect(await fillPast(db, 'NHL', date, records)).toBe(0);
  });

  it('NBA: the same record keeps the stored place', async () => {
    await storeFrozen(nbaFinal, nbaRecord(18, 8, 5), nbaRecord(12, 14, 9));
    const records = [
      past('BOS', '2', nbaRecord(18, 8, null)),
      past('PHI', '20', nbaRecord(12, 14, null)),
    ];
    expect(await fillPast(db, 'NBA', date, records)).toBe(0);
    expect(await sides(nbaFinal)).toEqual({
      home: nbaRecord(18, 8, 5),
      away: nbaRecord(12, 14, 9),
    });
  });

  it('NBA: a different record replaces the stored one, place included', async () => {
    await storeFrozen(nbaFinal, nbaRecord(18, 8, 5), nbaRecord(12, 14, 9));
    const records = [past('BOS', '2', nbaRecord(19, 8, null))];
    expect(await fillPast(db, 'NBA', date, records)).toBe(1);
    expect(await sides(nbaFinal)).toEqual({
      home: nbaRecord(19, 8, null),
      away: nbaRecord(12, 14, 9),
    });
  });

  it("NHL: no records on the team's first game gives 0-0-0", async () => {
    await upsertGames(db, [final]);
    expect(await fillPast(db, 'NHL', date, [])).toBe(1);
    expect(await sides(final)).toEqual({ home: NHL_ZERO, away: NHL_ZERO });
  });

  it.each<[string, PastRecord[]]>([
    ['lacks a playing team', [past('CBJ', null, CBJ_STORED)]],
    [
      "is last season's",
      [past('CBJ', null, CBJ_STORED, '2025-26'), past('NYI', null, NYI_STORED, '2025-26')],
    ],
  ])('NHL: a table that %s throws and writes nothing that day', async (_name, records) => {
    // Stored first and fully covered by the first table, so an early write would show.
    const covered: Game = {
      ...final,
      publicId: 'nhl-2026020499',
      externalId: '2026020499',
      awayTeamExternalId: bos.externalId,
    };
    await upsertGames(db, [covered]);
    await upsertGames(db, [final]);
    await expect(
      fillPast(db, 'NHL', date, [...records, past('BOS', null, nhlRecord(20, 5, 2, 1))]),
    ).rejects.toThrow(/^no past record for NHL\/(CBJ|NYI)$/);
    expect(await sides(covered)).toEqual(EMPTY);
    expect(await sides(final)).toEqual(EMPTY);
  });

  it('NHL: a playoff game missing from a filled table throws', async () => {
    await upsertGames(db, [{ ...final, seasonType: 'POST' }]);
    await expect(fillPast(db, 'NHL', date, [past('CBJ', null, CBJ_STORED)])).rejects.toThrow(
      'no past record for NHL/NYI',
    );
    expect(await sides(final)).toEqual(EMPTY);
  });

  it("NBA: a team missing from the day's records keeps its column as it was", async () => {
    await storeFrozen(nbaFinal, nbaRecord(18, 8, 5), nbaRecord(12, 14, 9));
    await upsertTeams(db, [{ ...celtics, externalId: '13', abbrev: 'LAL', name: 'Lakers' }]);
    expect(await fillPast(db, 'NBA', date, [past('LAL', '13', nbaRecord(9, 9, null))])).toBe(0);
    expect(await sides(nbaFinal)).toEqual({
      home: nbaRecord(18, 8, 5),
      away: nbaRecord(12, 14, 9),
    });
  });

  it('NHL: no records after an earlier game leaves that team unchanged', async () => {
    await upsertGames(db, [{ ...nhlGame, awayTeamExternalId: bos.externalId }, final]);
    await fillPast(db, 'NHL', date, []);
    expect(await sides(final)).toEqual({ home: null, away: NHL_ZERO });
  });

  it('NHL: no records on a playoff game leaves it unchanged', async () => {
    await storeFrozen({ ...final, seasonType: 'POST' }, CBJ_STORED, NYI_STORED);
    expect(await fillPast(db, 'NHL', date, [])).toBe(0);
    expect(await sides(final)).toEqual(FROZEN);
  });

  it('NBA: no records leaves the game unchanged', async () => {
    await upsertGames(db, [nbaFinal]);
    expect(await fillPast(db, 'NBA', date, [])).toBe(0);
    expect(await sides(nbaFinal)).toEqual(EMPTY);
  });

  it.each<[string, Game]>([
    ['preseason', { ...final, seasonType: 'PRE' }],
    ['not final', upcoming],
    ["another day's", { ...final, gameDate: '2026-12-22' }],
  ])('a %s game is not touched', async (_name, game) => {
    await upsertGames(db, [game]);
    expect(await fillPast(db, 'NHL', date, [past('CBJ', null, CBJ_STORED)])).toBe(0);
    expect(await sides(game)).toEqual(EMPTY);
  });

  it('records of teams not playing that day are ignored, stored or not', async () => {
    await upsertGames(db, [final]);
    const records = [
      past('BOS', null, nhlRecord(20, 5, 2, 1)),
      past('XYZ', null, nhlRecord(1, 25, 2, 16)),
      past('CBJ', null, CBJ_STORED),
      past('NYI', null, NYI_STORED),
    ];
    expect(await fillPast(db, 'NHL', date, records)).toBe(1);
    expect(await sides(final)).toEqual(FROZEN);
  });
});
