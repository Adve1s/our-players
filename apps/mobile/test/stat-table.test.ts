import type { BoxScoreRow, HockeyGoalieStats, LineStats, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  balancedColumns,
  boxGroups,
  type ColumnSet,
  columnStarts,
  columns,
  columnWidth,
  cutMask,
  fitGap,
  leadWidth,
  shootingLine,
  tileColumns,
  tileGrid,
  tileMin,
  tileSpans,
  tilesFit,
  todayGroups,
  values,
} from '../src/lib/stat-table';
import { layout, type } from '../src/tokens';

const skater: LineStats = {
  kind: 'hockey_skater',
  stats: {
    goals: 1,
    assists: 1,
    points: 2,
    plusMinus: 1,
    shots: 3,
    toiSeconds: 1025,
    pim: 2,
    hits: 4,
    blocks: 1,
    powerPlayGoals: 0,
  },
};

const goalieStats: HockeyGoalieStats = {
  saves: 25,
  shotsAgainst: 27,
  goalsAgainst: 2,
  savePct: 0.926,
  toiSeconds: 3600,
  decision: 'W',
};
const goalie: LineStats = { kind: 'hockey_goalie', stats: goalieStats };

const porzingis: LineStats = {
  kind: 'basketball_player',
  stats: {
    minutes: 26,
    points: 30,
    rebounds: 5,
    assists: 4,
    fgMade: 8,
    fgAttempted: 13,
    threeMade: 1,
    threeAttempted: 5,
    ftMade: 13,
    ftAttempted: 14,
    turnovers: 3,
    steals: 0,
    blocks: 2,
    offRebounds: 1,
    defRebounds: 4,
    fouls: 2,
    plusMinus: -7,
  },
};

const labels = (kind: LineStats['kind'], set: ColumnSet) => columns(kind, set).map((c) => c.label);
const wideLabels = (kind: LineStats['kind'], set: ColumnSet) =>
  columns(kind, set)
    .filter((c) => c.wide)
    .map((c) => c.label);
const strongLabels = (kind: LineStats['kind'], set: ColumnSet) =>
  columns(kind, set)
    .filter((c) => c.strong)
    .map((c) => c.label);

describe('columns', () => {
  it.each<[LineStats['kind'], ColumnSet, string[], string[], string[]]>([
    ['hockey_skater', 'today', ['G', 'A', '+/\u2212', 'SOG', 'TOI'], ['TOI'], ['G', 'A']],
    ['hockey_goalie', 'today', ['SV/SA', 'SV%', 'GA', 'DEC'], ['SV/SA', 'SV%'], ['DEC']],
    ['basketball_player', 'today', ['PTS', 'REB', 'AST', 'MIN'], [], ['PTS']],
    [
      'hockey_skater',
      'box',
      ['G', 'A', 'PTS', '+/\u2212', 'SOG', 'TOI', 'PIM', 'HIT', 'BLK', 'PPG'],
      ['TOI'],
      ['PTS'],
    ],
    ['hockey_goalie', 'box', ['SV/SA', 'SV%', 'GA', 'TOI', 'DEC'], ['SV/SA', 'SV%', 'TOI'], []],
    [
      'basketball_player',
      'box',
      [
        'MIN',
        'PTS',
        'REB',
        'AST',
        'FG',
        '3PT',
        'FT',
        'OREB',
        'DREB',
        'STL',
        'BLK',
        'TO',
        'PF',
        '+/\u2212',
      ],
      ['FG', '3PT', 'FT'],
      ['PTS'],
    ],
  ])('%s %s columns are labelled, sized and weighted', (kind, set, expected, wide, strong) => {
    expect(labels(kind, set)).toEqual(expected);
    expect(wideLabels(kind, set)).toEqual(wide);
    expect(strongLabels(kind, set)).toEqual(strong);
  });
});

describe('values', () => {
  it('a skater today shows goals, assists, signed plus-minus, shots and time on ice', () => {
    expect(values(skater, 'today')).toEqual(['1', '1', '+1', '3', '17:05']);
  });

  it('a goalie today shows saves of shots, save percentage, goals against and decision', () => {
    expect(values(goalie, 'today')).toEqual(['25/27', '.926', '2', 'W']);
  });

  it('a goalie without a save percentage or decision shows dashes there', () => {
    const line: LineStats = {
      kind: 'hockey_goalie',
      stats: { ...goalieStats, savePct: null, decision: null },
    };
    expect(values(line, 'today')).toEqual(['25/27', '–', '2', '–']);
  });

  it('a basketball player today shows points, rebounds, assists and minutes', () => {
    expect(values(porzingis, 'today')).toEqual(['30', '5', '4', '26']);
  });

  it('a basketball box line shows every counting and shooting stat', () => {
    expect(values(porzingis, 'box')).toEqual([
      '26',
      '30',
      '5',
      '4',
      '8–13',
      '1–5',
      '13–14',
      '1',
      '4',
      '0',
      '2',
      '3',
      '2',
      '\u22127',
    ]);
  });

  it('a skater box line shows points, penalty minutes, hits, blocks and power-play goals', () => {
    expect(values(skater, 'box')).toEqual(['1', '1', '2', '+1', '3', '17:05', '2', '4', '1', '0']);
  });

  it('a skater box line without the optional stats shows dashes for them', () => {
    const line: LineStats = {
      kind: 'hockey_skater',
      stats: { goals: 1, assists: 1, points: 2, plusMinus: 1, shots: 3, toiSeconds: 1025 },
    };
    expect(values(line, 'box').slice(6)).toEqual(['–', '–', '–', '–']);
  });

  it('a goalie box line adds time on ice before the decision', () => {
    expect(values(goalie, 'box')).toEqual(['25/27', '.926', '2', '60:00', 'W']);
  });

  it.each<[LineStats, ColumnSet]>([
    [skater, 'today'],
    [goalie, 'today'],
    [porzingis, 'today'],
    [skater, 'box'],
    [goalie, 'box'],
    [porzingis, 'box'],
  ])('values line up with the columns (case %#)', (line, set) => {
    expect(values(line, set)).toHaveLength(columns(line.kind, set).length);
  });
});

describe('shootingLine', () => {
  it('a basketball line reads its makes and attempts from the field, from three and from the line', () => {
    expect(shootingLine(porzingis)).toBe('FG 8–13 · 3PT 1–5 · FT 13–14');
  });

  it('keeps a kind of shot he took none of, when he took others', () => {
    const line: LineStats = {
      kind: 'basketball_player',
      stats: { ...porzingis.stats, fgMade: 0, fgAttempted: 0, threeMade: 0, threeAttempted: 0 },
    } as LineStats;
    expect(shootingLine(line)).toBe('FG 0–0 · 3PT 0–0 · FT 13–14');
  });

  it('is null when he took no shots', () => {
    const line = {
      kind: 'basketball_player',
      stats: {
        ...porzingis.stats,
        fgMade: 0,
        fgAttempted: 0,
        threeMade: 0,
        threeAttempted: 0,
        ftMade: 0,
        ftAttempted: 0,
      },
    } as LineStats;
    expect(shootingLine(line)).toBeNull();
  });

  it.each([skater, goalie])('is null for a hockey line (case %#)', (line) => {
    expect(shootingLine(line)).toBeNull();
  });
});

const player = (id: string) => ({ id, firstName: 'A', lastName: id, nationality: null });
const lineRow = (id: string, line: LineStats): PlayerRow => ({
  type: 'line',
  side: 'away',
  player: player(id),
  line,
});
const dnpRow = (id: string): PlayerRow => ({
  type: 'dnp',
  side: 'away',
  player: player(id),
  reason: null,
});

describe('todayGroups', () => {
  it('starts a new group at every stat kind change and keeps server order', () => {
    const rows = [
      lineRow('nhl-1', skater),
      lineRow('nhl-2', skater),
      lineRow('nhl-3', goalie),
      lineRow('nhl-5', skater),
    ];
    const groups = todayGroups(rows);
    expect(groups.map((g) => g.kind)).toEqual(['hockey_skater', 'hockey_goalie', 'hockey_skater']);
    expect(groups.map((g) => g.rows)).toEqual([[rows[0], rows[1]], [rows[2]], [rows[3]]]);
  });

  // A player's log with a DNP in it: one table, so its column labels show once, over the whole log.
  it('a text row stays in the run it sits in, so a DNP never starts a second header', () => {
    const rows = [
      lineRow('nhl-1', skater),
      dnpRow('nhl-2'),
      lineRow('nhl-3', skater),
      lineRow('nhl-4', skater),
    ];
    expect(todayGroups(rows)).toEqual([{ kind: 'hockey_skater', rows }]);
  });

  it('a text row between two kinds closes the run before it', () => {
    const rows = [lineRow('nhl-1', skater), dnpRow('nhl-2'), lineRow('nhl-3', goalie)];
    expect(todayGroups(rows)).toEqual([
      { kind: 'hockey_skater', rows: [rows[0], rows[1]] },
      { kind: 'hockey_goalie', rows: [rows[2]] },
    ]);
  });

  it('leading text rows take the kind of the stat rows after them', () => {
    const rows = [dnpRow('nhl-1'), dnpRow('nhl-2'), lineRow('nhl-3', skater)];
    expect(todayGroups(rows)).toEqual([{ kind: 'hockey_skater', rows }]);
  });

  it('text rows alone are one group without a kind', () => {
    const rows = [dnpRow('nhl-1'), dnpRow('nhl-2')];
    expect(todayGroups(rows)).toEqual([{ kind: null, rows }]);
  });

  it('no rows make no groups', () => {
    expect(todayGroups([])).toEqual([]);
  });
});

describe('boxGroups', () => {
  it('puts forwards first, then defense, goalies and text rows, each in server order', () => {
    const shown = (
      row: PlayerRow,
      isShown: boolean,
      positionGroup: BoxScoreRow['positionGroup'] = 'forward',
    ): BoxScoreRow => ({ ...row, shown: isShown, positionGroup });
    const goalieShown = shown(lineRow('nhl-1', goalie), true, 'goalie');
    const defense = shown(lineRow('nhl-7', skater), true, 'defense');
    const nilShown = shown({ type: 'not-in-lineup', side: 'away', player: player('nhl-2') }, true);
    const skater1 = shown(lineRow('nhl-3', skater), false);
    const skater2 = shown(lineRow('nhl-4', skater), false);
    const goalie2 = shown(lineRow('nhl-5', goalie), false, 'goalie');
    const dnp = shown(dnpRow('nhl-6'), false, 'defense');
    expect(boxGroups([goalieShown, nilShown, defense, skater1, skater2, goalie2, dnp])).toEqual([
      { title: 'Forwards', kind: 'hockey_skater', rows: [skater1, skater2] },
      { title: 'Defense', kind: 'hockey_skater', rows: [defense] },
      { title: 'Goalies', kind: 'hockey_goalie', rows: [goalieShown, goalie2] },
      { title: 'Did not play', kind: null, rows: [nilShown, dnp] },
    ]);
  });

  it('keeps skaters together when an older API sends no position group', () => {
    const rows = [lineRow('nhl-1', skater), lineRow('nhl-2', skater)];
    expect(boxGroups(rows)).toEqual([{ title: 'Skaters', kind: 'hockey_skater', rows }]);
  });

  it('drops empty groups', () => {
    const p1 = lineRow('nba-1', porzingis);
    const p2 = lineRow('nba-2', porzingis);
    expect(boxGroups([p1, p2])).toEqual([
      { title: 'Players', kind: 'basketball_player', rows: [p1, p2] },
    ]);
  });
});

describe('columnWidth', () => {
  it.each<[boolean, number, number]>([
    [false, 1, 34],
    [true, 1, 52],
    [true, 2, 104],
    [false, 0.85, 34],
    [false, 1.3, 45],
  ])('wide %s at font scale %s is %s', (wide, fontScale, expected) => {
    expect(columnWidth(wide, fontScale)).toBe(expected);
  });

  it('a mid column fits between a narrow and a wide one, and grows with the font', () => {
    expect(columnWidth('mid', 1)).toBe(44);
    expect(columnWidth('mid', 2)).toBe(88);
  });

  it.each([
    ['two', 19, 38],
    ['three', 28, 56],
  ] as const)(
    'a column of %s digits is narrower still, and grows with the font',
    (wide, at1, at2) => {
      expect(columnWidth(wide, 1)).toBe(at1);
      expect(columnWidth(wide, 2)).toBe(at2);
    },
  );
});

describe('leadWidth', () => {
  // About a third of the box, 104–140 dp at font scale 1: a 412 dp phone keeps its full names, a
  // 320 dp one gives the stats more room; never past 45% of the box.
  it.each<[number | null, number, number]>([
    [388, 1, 140],
    [600, 1, 140],
    [296, 1, 107],
    [200, 1, 90],
    [null, 1, 140],
    [388, 2, 175],
  ])('a %s dp box at font scale %s gives names %s dp', (edge, fontScale, expected) => {
    expect(leadWidth(edge, fontScale)).toBe(expected);
  });

  it.each([
    ['widens for your player’s name', 336, 135, 135],
    ['stays as it is when the name fits', 388, 120, 140],
    ['leaves half the box to the stats', 296, 200, 148],
  ])('%s', (_, edge, need, expected) => {
    expect(leadWidth(edge, 1, need)).toBe(expected);
  });
});

describe('tileColumns', () => {
  // Goalies get a skater's five columns, so a goalie's tiles line up under a skater's.
  it.each([
    ['hockey_skater', 5],
    ['hockey_goalie', 5],
    ['basketball_player', 4],
  ] as const)('%s takes %i columns where they fit', (kind, n) => {
    expect(tileColumns(kind, 356, 64)).toBe(n);
  });

  it('takes the sport count before the width is measured', () => {
    expect(tileColumns('hockey_goalie', null, 64)).toBe(5);
  });

  it('drops columns that would be narrower than the minimum', () => {
    expect(tileColumns('hockey_skater', 256, 64)).toBe(4);
  });

  it('drops to two columns at a large font scale', () => {
    expect(tileColumns('basketball_player', 256, 128)).toBe(2);
  });

  it('keeps one column however narrow', () => {
    expect(tileColumns('hockey_skater', 40, 64)).toBe(1);
  });
});

describe('tileMin', () => {
  const small = type.statSmall.fontSize / type.stat.fontSize;
  const columnsAt = (width: number, scale: number, ratio: number) =>
    balancedColumns(
      'hockey_skater',
      4,
      tileColumns('hockey_skater', width, tileMin(layout.statTile, scale, ratio)),
    );

  it("a small grid's columns are as much narrower as its figures, so four tiles stay one row at 304 and 1.3 with room to spare", () => {
    expect(columnsAt(304, 1.3, small)).toBe(5);
    expect(columnsAt(304, 1.3, 1)).toBe(2);
  });

  it('grows with the font scale, never shrinks under it', () => {
    expect(tileMin(60, 1.5, 1)).toBe(90);
    expect(tileMin(60, 0.85, 1)).toBe(60);
  });
});

describe('balancedColumns', () => {
  // Fewer columns than tiles: rows as even as the count allows, so no tile sits alone on the last.
  it.each([
    ['basketball_player', 4, 3, 2],
    ['hockey_goalie', 4, 3, 2],
    ['hockey_skater', 5, 4, 3],
    ['hockey_skater', 5, 3, 3],
    ['hockey_skater', 5, 2, 2],
    ['basketball_player', 4, 1, 1],
  ] as const)('%s: %i tiles in %i columns take %i', (kind, tiles, n, expected) => {
    expect(balancedColumns(kind, tiles, n)).toBe(expected);
  });

  it('keeps the columns when every tile fits on one row', () => {
    expect(balancedColumns('basketball_player', 4, 4)).toBe(4);
    expect(balancedColumns('hockey_goalie', 4, 4)).toBe(4);
  });

  // The season grid wraps at the sport's columns so it lines up under the last game's tiles.
  it("keeps the sport's columns at full width however many tiles wrap", () => {
    expect(balancedColumns('hockey_skater', 7, 5)).toBe(5);
    expect(balancedColumns('hockey_goalie', 4, 5)).toBe(5);
  });

  it('balances a narrowed season grid too', () => {
    expect(balancedColumns('hockey_skater', 7, 4)).toBe(4);
    expect(balancedColumns('basketball_player', 9, 3)).toBe(3);
    expect(balancedColumns('basketball_player', 7, 3)).toBe(3);
    expect(balancedColumns('hockey_goalie', 7, 4)).toBe(4);
    expect(balancedColumns('hockey_goalie', 6, 4)).toBe(3);
  });
});

describe('tileSpans', () => {
  // A goalie's SV/SA and SV% take a column and a half, so GA and DEC sit under a skater's SOG and TOI.
  it('gives wide tiles a column and a half when the row still fits', () => {
    expect(tileSpans('hockey_goalie', [true, true, false, false], 5)).toEqual([1.5, 1.5, 1, 1]);
  });

  it("keeps a skater's tiles one column each: a wide TOI would overflow the row", () => {
    expect(tileSpans('hockey_skater', [false, false, false, false, true], 5)).toEqual([
      1, 1, 1, 1, 1,
    ]);
  });

  // Past the sport's columns nothing lines up with a skater anyway, and "30/33" needs the room.
  it('shares fewer columns by weight when a narrow row still holds every tile', () => {
    expect(tileSpans('hockey_goalie', [true, true, false, false], 4)).toEqual([1.2, 1.2, 0.8, 0.8]);
  });

  it('keeps one column each when the tiles wrap anyway', () => {
    expect(tileSpans('hockey_goalie', [true, true, false, false], 3)).toEqual([1, 1, 1, 1]);
  });

  it('keeps one column each without wide tiles', () => {
    expect(tileSpans('basketball_player', [false, false, false, false], 4)).toEqual([1, 1, 1, 1]);
  });
});

// A hockey box at font scale 1: G A PTS +/- SOG TOI PIM HIT BLK PPG, and a goalie's five.
const SKATER = [34, 34, 34, 34, 34, 52, 34, 34, 34, 34];
const GOALIE = [52, 52, 34, 52, 34];
// A basketball box: MIN PTS REB AST, FG 3PT FT, then seven narrow columns.
const BALL = [34, 34, 34, 34, 52, 52, 52, 34, 34, 34, 34, 34, 34, 34];

describe('fitGap', () => {
  it('keeps the gap when the columns fit', () => {
    expect(fitGap(GOALIE, 8, 2, 316, 16, 16)).toBe(8);
  });

  // 412 dp: a goalie's columns need 256 dp with 8 dp gaps in a 232 dp pane, 232 with 2 dp gaps.
  it('narrows the gaps of a table that overflows by less than them, so it needs no scroll', () => {
    expect(fitGap(GOALIE, 8, 2, 248, 16, 16)).toBe(2);
  });

  // 412 dp: G A PTS +/- SOG take 202 dp at 8 dp gaps, TOI needs 232 at 2 dp: no blank band before the hint.
  it('narrows the gaps of a scrolling table when that brings the next whole column in', () => {
    expect(fitGap(SKATER, 8, 2, 248, 16, 16)).toBe(2);
  });

  // 412 dp basketball: MIN PTS REB AST FG end at 220 with 8 dp gaps; 3PT can't come in.
  it('spreads the leftover over the visible gaps when no other column fits', () => {
    expect(fitGap(BALL, 8, 2, 248, 16, 16)).toBe(11);
  });

  // 320 dp: five skater columns need 178 dp at 2 dp gaps in 173, so four show, spread.
  it('spreads the gaps of the columns that fit when the next one would need less than the least gap', () => {
    expect(fitGap(SKATER, 8, 2, 189, 16, 16)).toBe(12);
  });

  it('spreads no wider than twice the gap', () => {
    expect(fitGap([68, 68, 68, 104], 8, 2, 213, 16, 16)).toBe(16);
  });

  it('keeps the gap when not even two columns fit the visible width', () => {
    expect(fitGap([52, 52, 34], 8, 2, 96, 16, 16)).toBe(8);
  });

  it('keeps the gap of a single column', () => {
    expect(fitGap([52], 8, 2, 56, 16, 16)).toBe(8);
  });
});

describe('cutMask', () => {
  // Column ends with 8 dp gaps: 34 76 118 160 202 262 304 …
  it('covers the pane from the last column that ends clear of the scroll hint', () => {
    expect(cutMask(SKATER, 8, 0, 248, 20)).toBe(46);
  });

  it('follows the scroll: one column in, the next whole column shows', () => {
    expect(cutMask(SKATER, 8, 42, 248, 20)).toBe(28);
  });

  it('covers nothing when every column shows whole', () => {
    expect(cutMask(GOALIE, 2, 0, 248, 20)).toBe(0);
  });

  it('covers nothing once scrolled to the last column', () => {
    expect(cutMask(SKATER, 8, 200, 248, 20)).toBe(0);
  });

  // By period's cells abut: an SO game's five 46.8 dp periods (font scale 1.3) in a 186 dp pane.
  it('covers abutting period cells past the last whole one', () => {
    expect(cutMask(Array(5).fill(46.8), 0, 0, 186, 16)).toBeCloseTo(45.6);
  });

  // By period's row: a 48 dp team column, then the periods pane (flex 5) and T (flex 1) share the rest
  // less T's 1 dp hairline, which counts in its flex basis; cells are 36 dp. All grow with the font.
  const periodsPane = (inner: number, scale: number) => (5 / 6) * (inner - 48 * scale - 1);
  it.each([
    ['plain 320', 264, 1],
    ['360 at font scale 1.15', 304, 1.15],
  ])('lets periods that fit but for the hairline show whole (%s)', (_, inner, scale) => {
    const cells = Array(5).fill(36 * scale);
    expect(cutMask(cells, 0, 0, periodsPane(inner, scale), 16)).toBe(0);
    expect(cutMask(cells, 0, 0, periodsPane(inner - 1, scale), 16)).toBeGreaterThan(0);
  });
});

// The box's stats pane at 412 dp: 248 dp, 16 dp right padding, a 16 dp scroll hint. Both functions
// measure the same pane, so a column fitGap brings in is never under cutMask's mask.
describe('fitGap and cutMask in one pane', () => {
  it.each([
    ['hockey: TOI', SKATER, 16],
    ['basketball: FG', BALL, 16],
  ])('leaves the last column fitGap fits unmasked (%s)', (_, widths, mask) => {
    const gap = fitGap(widths, 8, 2, 248, 16, 16);
    expect(cutMask(widths, gap, 0, 248, 16)).toBe(mask);
  });
});

describe('columnStarts', () => {
  it('gives each column its left edge, the scroll offsets a column snaps to', () => {
    expect(columnStarts(GOALIE, 8)).toEqual([0, 60, 120, 162, 222]);
  });
});

describe('tilesFit', () => {
  // A goalie's four tiles on three columns of a 198 dp grid (66 dp each, less 4 dp padding).
  const spans = [1, 1, 1, 1];

  it('fits before the grid is measured', () => {
    expect(tilesFit(null, spans, 3, 4, [64.6, 48.8, 14, 22])).toBe(true);
  });

  it('fits when every value is narrower than its column', () => {
    expect(tilesFit(198, spans, 3, 4, [61.9, 48.8, 14, 22])).toBe(true);
  });

  it("doesn't fit when one value is wider than its column", () => {
    expect(tilesFit(198, spans, 3, 4, [64.6, 48.8, 14, 22])).toBe(false);
  });

  it('gives a wide tile its span of the row', () => {
    expect(tilesFit(356, [1.5, 1.5, 1, 1], 5, 4, [64.6, 48.8, 14, 37])).toBe(true);
  });

  it('counts a value not yet measured as fitting', () => {
    expect(tilesFit(198, spans, 3, 4, [48.8])).toBe(true);
  });
});

describe('tileGrid', () => {
  const skaterLine = { kind: 'hockey_skater', wide: [false, false, false, false, true] } as const;
  const goalieLine = { kind: 'hockey_goalie', wide: [true, true, false, false] } as const;
  const base = { fontScale: 1, small: false, needs: [], pad: 4 };

  it("lends a skater's ice time room from the other four", () => {
    const grid = tileGrid({ ...base, ...skaterLine, width: 356 });
    expect(grid).toEqual({ n: 5, spans: [0.9, 0.9, 0.9, 0.9, 1.4], fits: true });
  });

  it("gives a goalie's SV/SA and SV% more than GA and DEC", () => {
    const grid = tileGrid({ ...base, ...goalieLine, width: 356 });
    expect(grid).toEqual({ n: 5, spans: [1.7, 1.4, 0.9, 1], fits: true });
  });

  it("doesn't fit when a figure is wider than its column, so the line steps down", () => {
    // 150 dp holds two columns; "30/33" needs more than one of them.
    const grid = tileGrid({ ...base, ...goalieLine, width: 150, needs: [80, 60, 20, 20] });
    expect(grid.n).toBe(2);
    expect(grid.fits).toBe(false);
  });

  it("puts a skater's season on one line where every tile has room, else in rows", () => {
    const season = {
      ...base,
      kind: 'hockey_skater',
      wide: Array(7).fill(false),
      small: true,
    } as const;
    expect(tileGrid({ ...season, width: 350 }).n).toBe(7);
    expect(tileGrid({ ...season, width: 349 }).n).toBe(4);
    expect(tileGrid({ ...season, width: 350, fontScale: 1.3 }).n).toBe(4);
  });

  it("keeps a basketball season's eight tiles four to a row", () => {
    const season = {
      ...base,
      kind: 'basketball_player',
      wide: Array(8).fill(false),
      small: true,
    } as const;
    expect(tileGrid({ ...season, width: 600 }).n).toBe(4);
  });

  it('takes fewer columns before it cuts a season figure, down to one', () => {
    const team = {
      ...base,
      kind: 'basketball_player',
      wide: Array(4).fill(false),
      small: true,
    } as const;
    expect(tileGrid({ ...team, width: 288, needs: [68] }).n).toBe(4);
    expect(tileGrid({ ...team, width: 288, needs: [69] }).n).toBe(2);
    expect(tileGrid({ ...team, width: 100, needs: [200] })).toMatchObject({ n: 1, fits: false });
  });
});
