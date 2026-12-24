import type { BoxScoreRow, GameResponse } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  boxSections,
  cachedGame,
  compactScore,
  linkAreas,
  nameBoxes,
  namesShareLine,
  type PeriodTable,
  pastPlate,
  periodTable,
  periodTableLabel,
  plateFits,
} from '../src/lib/game-page';

const hockey: GameResponse = {
  id: 'nhl-2025021126',
  league: 'NHL',
  seasonType: 'REG',
  gameDate: '2026-03-16',
  startTimeUtc: '2026-03-16T23:00:00.000Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { abbrev: 'PIT', score: 7 },
  home: { abbrev: 'COL', score: 2 },
  rows: [],
  periodScores: [
    { period: '1', away: 2, home: 1 },
    { period: '2', away: 3, home: 0 },
    { period: '3', away: 2, home: 1 },
  ],
};

describe('periodTableLabel', () => {
  it('names each period beside its goals', () => {
    const table: PeriodTable = {
      labels: ['1', '2', '3', 'OT', 'SO', 'T'],
      rows: [
        { abbrev: 'CBJ', cells: ['1', '1', '1', '0', '1', '4'] },
        { abbrev: 'PIT', cells: ['0', '2', '1', '0', '0', '3'] },
      ],
    };
    expect(periodTableLabel(table, 'NHL')).toBe(
      'Columbus Blue Jackets, period 1: 1, period 2: 1, period 3: 1, OT: 0, SO: 1, total: 4; ' +
        'Pittsburgh Penguins, period 1: 0, period 2: 2, period 3: 1, OT: 0, SO: 0, total: 3',
    );
  });

  it('a quarter keeps its own name', () => {
    const table: PeriodTable = {
      labels: ['Q1', 'Q2', 'Q3', 'Q4', 'T'],
      rows: [{ abbrev: 'DAL', cells: ['30', '25', '28', '27', '110'] }],
    };
    expect(periodTableLabel(table, 'NBA')).toBe(
      'Dallas Mavericks, Q1: 30, Q2: 25, Q3: 28, Q4: 27, total: 110',
    );
  });
});

describe('periodTable', () => {
  it.each<[string, GameResponse, PeriodTable]>([
    [
      'a regulation game has three periods and the total',
      hockey,
      {
        labels: ['1', '2', '3', 'T'],
        rows: [
          { abbrev: 'PIT', cells: ['2', '3', '2', '7'] },
          { abbrev: 'COL', cells: ['1', '0', '1', '2'] },
        ],
      },
    ],
    [
      'an overtime game adds the OT column',
      {
        ...hockey,
        endedIn: 'OT',
        away: { abbrev: 'PIT', score: 3 },
        home: { abbrev: 'COL', score: 2 },
        periodScores: [
          { period: '1', away: 1, home: 0 },
          { period: '2', away: 0, home: 1 },
          { period: '3', away: 1, home: 1 },
          { period: 'OT', away: 1, home: 0 },
        ],
      },
      {
        labels: ['1', '2', '3', 'OT', 'T'],
        rows: [
          { abbrev: 'PIT', cells: ['1', '0', '1', '1', '3'] },
          { abbrev: 'COL', cells: ['0', '1', '1', '0', '2'] },
        ],
      },
    ],
    [
      'a shootout game totals the final score',
      {
        ...hockey,
        endedIn: 'SO',
        away: { abbrev: 'CBJ', score: 4 },
        home: { abbrev: 'PIT', score: 3 },
        periodScores: [
          { period: '1', away: 1, home: 1 },
          { period: '2', away: 1, home: 2 },
          { period: '3', away: 1, home: 0 },
          { period: 'OT', away: 0, home: 0 },
          { period: 'SO', away: 1, home: 0 },
        ],
      },
      {
        labels: ['1', '2', '3', 'OT', 'SO', 'T'],
        rows: [
          { abbrev: 'CBJ', cells: ['1', '1', '1', '0', '1', '4'] },
          { abbrev: 'PIT', cells: ['1', '2', '0', '0', '0', '3'] },
        ],
      },
    ],
    [
      'a basketball overtime game has quarters, OT and the total',
      {
        ...hockey,
        id: 'nba-401810000',
        league: 'NBA',
        endedIn: 'OT',
        away: { abbrev: 'GS', score: 137 },
        home: { abbrev: 'DAL', score: 131 },
        periodScores: [
          { period: 'Q1', away: 30, home: 28 },
          { period: 'Q2', away: 31, home: 33 },
          { period: 'Q3', away: 29, home: 30 },
          { period: 'Q4', away: 32, home: 31 },
          { period: 'OT', away: 15, home: 9 },
        ],
      },
      {
        labels: ['Q1', 'Q2', 'Q3', 'Q4', 'OT', 'T'],
        rows: [
          { abbrev: 'GS', cells: ['30', '31', '29', '32', '15', '137'] },
          { abbrev: 'DAL', cells: ['28', '33', '30', '31', '9', '131'] },
        ],
      },
    ],
    [
      'a live game totals the current score',
      {
        ...hockey,
        status: 'LIVE',
        endedIn: null,
        away: { abbrev: 'PIT', score: 2 },
        home: { abbrev: 'COL', score: 3 },
        periodScores: [
          { period: '1', away: 1, home: 2 },
          { period: '2', away: 1, home: 1 },
        ],
      },
      {
        labels: ['1', '2', 'T'],
        rows: [
          { abbrev: 'PIT', cells: ['1', '1', '2'] },
          { abbrev: 'COL', cells: ['2', '1', '3'] },
        ],
      },
    ],
  ])('%s', (_, game, table) => {
    expect(periodTable(game)).toEqual(table);
  });

  it('a missing score totals the periods', () => {
    const game: GameResponse = {
      ...hockey,
      away: { abbrev: 'PIT', score: null },
      home: { abbrev: 'COL', score: null },
    };
    expect(periodTable(game)?.rows.map((r) => r.cells.at(-1))).toEqual(['7', '2']);
  });

  it.each<[string, GameResponse['periodScores']]>([
    ['no periods', []],
    ['no box score', null],
  ])('%s gives no table', (_, periodScores) => {
    expect(periodTable({ ...hockey, periodScores })).toBeNull();
  });
});

const row = (side: 'away' | 'home', id: string, shown: boolean): BoxScoreRow => ({
  type: 'upcoming',
  side,
  player: { id, firstName: 'A', lastName: id, nationality: null },
  shown,
});

describe('boxSections', () => {
  it('splits rows into away then home, each in server order', () => {
    const rows = [
      row('home', 'nhl-3', true),
      row('away', 'nhl-1', true),
      row('home', 'nhl-4', false),
      row('away', 'nhl-2', false),
    ];
    expect(boxSections({ ...hockey, rows })).toEqual([
      { side: 'away', abbrev: 'PIT', rows: [rows[1], rows[3]] },
      { side: 'home', abbrev: 'COL', rows: [rows[0], rows[2]] },
    ]);
  });

  it('leaves out a side with no rows', () => {
    const rows = [row('home', 'nhl-3', true)];
    expect(boxSections({ ...hockey, status: 'SCHEDULED', rows })).toEqual([
      { side: 'home', abbrev: 'COL', rows },
    ]);
  });
});

describe('plateFits', () => {
  // GS–DAL: abbreviations 36 and 46 dp, the scores "137" and "131" 66 dp, "Final/OT" over "NBA" 61 dp.
  const sides = [36, 66, 46, 66];

  it('keeps the status between the scores where both sides and the gaps fit', () => {
    expect(plateFits(264, 61, sides, 8)).toBe(true);
  });

  it('moves the status off the row when the widest side twice, the status and two gaps overflow it', () => {
    expect(plateFits(190, 61, sides, 8)).toBe(false);
  });

  it('fits a row exactly as wide as it needs', () => {
    expect(plateFits(209, 61, sides, 8)).toBe(true);
  });

  it("sizes both sides by the wider one, as the plate's sides share the row equally", () => {
    expect(plateFits(190, 61, [36, 22, 46, 66], 8)).toBe(false);
  });

  it('fits before the row is measured', () => {
    expect(plateFits(null, 61, sides, 8)).toBe(true);
  });
});

describe('namesShareLine', () => {
  it.each<[string, number | null, number, boolean]>([
    ['before it is measured', null, 1, true],
    ['a 360 dp phone', 280, 1, true],
    ['a 320 dp phone', 240, 1, true],
    ['200% zoom', 126, 1, false],
    ['a 360 dp phone at twice the font', 280, 2, false],
  ])('%s', (_, row, scale, shares) => {
    expect(namesShareLine(row, scale)).toBe(shares);
  });
});

describe('nameBoxes', () => {
  const size = (width: number, height: number) => ({ width, height });

  it('puts names that share a line at the row’s two ends', () => {
    // The teams' block, 16 in and 8 down, ends with the names' row; the row keeps 12 free at each end.
    const teams = { x: 16, y: 8, ...size(356, 100) };
    expect(nameBoxes(teams, size(356, 54), size(90, 54), size(80, 54), 12)).toEqual({
      away: { x: 28, y: 54, width: 90, height: 54 },
      home: { x: 280, y: 54, width: 80, height: 54 },
      stacked: false,
    });
  });

  it('puts the home name under the away one when the row is taller than either', () => {
    const teams = { x: 16, y: 8, ...size(150, 170) };
    expect(nameBoxes(teams, size(150, 102), size(101, 48), size(74, 54), 12)).toEqual({
      away: { x: 28, y: 76, width: 101, height: 48 },
      home: { x: 80, y: 124, width: 74, height: 54 },
      stacked: true,
    });
  });

  it('keeps rounded heights of one line from reading as two', () => {
    const teams = { x: 16, y: 8, ...size(356, 100) };
    expect(nameBoxes(teams, size(356, 54.4), size(90, 54), size(80, 54), 12).stacked).toBe(false);
  });
});

describe('linkAreas', () => {
  const box = (x: number, y: number, width: number, height = 54) => ({ x, y, width, height });
  const halves = {
    away: { top: 0, bottom: 0, left: 0, width: 194 },
    home: { top: 0, bottom: 0, left: 194, right: 0 },
  };

  it('halves the plate while both names keep to their half', () => {
    expect(linkAreas(388, box(28, 54, 90), box(280, 54, 80))).toEqual(halves);
  });

  it('halves the plate until the names are measured', () => {
    expect(linkAreas(388, undefined, undefined)).toEqual(halves);
  });

  it('halves the plate before its own width is known', () => {
    expect(linkAreas(0, undefined, undefined)).toEqual({
      away: { top: 0, bottom: 0, left: 0, width: '50%' },
      home: { top: 0, bottom: 0, left: '50%', right: 0 },
    });
  });

  it('draws the line between the names when the away one runs past the middle', () => {
    const { away, home } = linkAreas(300, box(28, 54, 152), box(192, 54, 80));
    expect(away).toEqual({ top: 0, bottom: 0, left: 0, width: 186 });
    expect(home).toEqual({ top: 0, bottom: 0, left: 186, right: 0 });
  });

  it('draws the line between the names when the home one runs past the middle', () => {
    expect(linkAreas(300, box(28, 54, 60), box(100, 54, 172)).home).toEqual({
      top: 0,
      bottom: 0,
      left: 94,
      right: 0,
    });
  });

  it('gives each name its own band across the plate when they stack', () => {
    expect(linkAreas(182, box(28, 54, 101), box(80, 108, 74))).toEqual({
      away: { top: 54, height: 54, left: 0, right: 0 },
      home: { top: 108, bottom: 0, left: 0, right: 0 },
    });
  });
});

describe('compactScore', () => {
  it('gives each side its abbreviation by its score, the loser muted', () => {
    expect(
      compactScore({ away: { abbrev: 'GS', score: 137 }, home: { abbrev: 'DAL', score: 131 } }),
    ).toEqual([
      { text: 'GS 137', muted: false },
      { text: '131 DAL', muted: true },
    ]);
  });

  it('mutes the away side when it lost', () => {
    expect(compactScore(hockey)).toEqual([
      { text: 'PIT 7', muted: false },
      { text: '2 COL', muted: true },
    ]);
    expect(
      compactScore({ away: { abbrev: 'CBJ', score: 3 }, home: { abbrev: 'PIT', score: 4 } }),
    ).toEqual([
      { text: 'CBJ 3', muted: true },
      { text: '4 PIT', muted: false },
    ]);
  });

  it('leaves both sides bright on a tie', () => {
    expect(
      compactScore({ away: { abbrev: 'CBJ', score: 2 }, home: { abbrev: 'PIT', score: 2 } }),
    ).toEqual([
      { text: 'CBJ 2', muted: false },
      { text: '2 PIT', muted: false },
    ]);
  });

  it('has nothing to show for a game without scores', () => {
    expect(
      compactScore({ away: { abbrev: 'CBJ', score: null }, home: { abbrev: 'PIT', score: null } }),
    ).toBeNull();
  });
});

describe('pastPlate', () => {
  it('is false until the plate is measured', () => {
    expect(pastPlate(500, null)).toBe(false);
  });

  it('is false while any of the plate is still below the header', () => {
    expect(pastPlate(0, 120)).toBe(false);
    expect(pastPlate(119, 120)).toBe(false);
  });

  it('is true once the plate bottom has scrolled under the header', () => {
    expect(pastPlate(120, 120)).toBe(true);
    expect(pastPlate(900, 120)).toBe(true);
  });
});

describe('cachedGame', () => {
  const day = (ids: string[]) => ({
    gameDate: '2026-03-16',
    prevGameDate: null,
    nextGameDate: null,
    games: ids.map((id) => ({ ...hockey, id, rows: [] })),
  });
  // A cached day query's state, as the query cache holds it.
  const cached = (data: ReturnType<typeof day> | undefined) => ({ data, dataUpdatedAt: 1 });

  it("finds the game in whichever cached day holds it, so the plate shows before the game's own request", () => {
    const found = cachedGame(
      [cached(undefined), cached(day(['nhl-1'])), cached(day(['nhl-2', hockey.id]))],
      hockey.id,
    );
    expect(found?.id).toBe(hockey.id);
    expect(found?.away).toEqual({ abbrev: 'PIT', score: 7 });
  });

  it('takes the game from the newest cached day when several hold it', () => {
    const at = (d: ReturnType<typeof day>, n: number, score: number) => ({
      data: { ...d, games: d.games.map((g) => ({ ...g, away: { abbrev: 'PIT', score } })) },
      dataUpdatedAt: n,
    });
    const older = at(day([hockey.id]), 100, 3);
    const newer = at(day([hockey.id]), 200, 7);
    expect(cachedGame([newer, older], hockey.id)?.away.score).toBe(7);
    expect(cachedGame([older, newer], hockey.id)?.away.score).toBe(7);
  });

  it('gives nothing when no cached day has the game', () => {
    expect(cachedGame([cached(day(['nhl-1'])), cached(undefined)], hockey.id)).toBeNull();
    expect(cachedGame([], hockey.id)).toBeNull();
    expect(cachedGame([cached(day([hockey.id]))], null)).toBeNull();
  });
});
