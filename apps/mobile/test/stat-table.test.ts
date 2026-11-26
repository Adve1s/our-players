import type { BoxScoreRow, HockeyGoalieStats, LineStats, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  boxGroups,
  type ColumnSet,
  columnStarts,
  columns,
  columnWidth,
  cutMask,
  fitGap,
  heroSize,
  leadWidth,
  shootingLine,
  tileColumns,
  tileSpans,
  todayGroups,
  values,
} from '../src/lib/stat-table';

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
    // A line's tiles: four for every kind, a skater's +/− in the muted line under them.
    // A tile's "17:05" fits an equal column at stat size, so only a goalie's tiles are wide.
    ['hockey_skater', 'tiles', ['G', 'A', 'SOG', 'TOI'], [], ['G', 'A']],
    ['hockey_goalie', 'tiles', ['SV/SA', 'SV%', 'GA', 'DEC'], ['SV/SA', 'SV%'], ['DEC']],
    ['basketball_player', 'tiles', ['PTS', 'REB', 'AST', 'MIN'], [], ['PTS']],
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

  it("a skater's tiles show goals, assists, shots and time on ice", () => {
    expect(values(skater, 'tiles')).toEqual(['1', '1', '3', '17:05']);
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
  it('starts a new group at every kind change and keeps server order', () => {
    const rows = [
      lineRow('nhl-1', skater),
      lineRow('nhl-2', skater),
      lineRow('nhl-3', goalie),
      dnpRow('nhl-4'),
      lineRow('nhl-5', skater),
    ];
    const groups = todayGroups(rows);
    expect(groups.map((g) => g.kind)).toEqual([
      'hockey_skater',
      'hockey_goalie',
      null,
      'hockey_skater',
    ]);
    expect(groups.map((g) => g.rows)).toEqual([
      [rows[0], rows[1]],
      [rows[2]],
      [rows[3]],
      [rows[4]],
    ]);
  });

  it('no rows make no groups', () => {
    expect(todayGroups([])).toEqual([]);
  });
});

describe('boxGroups', () => {
  it('puts skaters first, then goalies, then text rows, each in server order', () => {
    const shown = (row: PlayerRow, isShown: boolean): BoxScoreRow => ({ ...row, shown: isShown });
    const goalieShown = shown(lineRow('nhl-1', goalie), true);
    const nilShown = shown({ type: 'not-in-lineup', side: 'away', player: player('nhl-2') }, true);
    const skater1 = shown(lineRow('nhl-3', skater), false);
    const skater2 = shown(lineRow('nhl-4', skater), false);
    const goalie2 = shown(lineRow('nhl-5', goalie), false);
    const dnp = shown(dnpRow('nhl-6'), false);
    expect(boxGroups([goalieShown, nilShown, skater1, skater2, goalie2, dnp])).toEqual([
      { kind: 'hockey_skater', rows: [skater1, skater2] },
      { kind: 'hockey_goalie', rows: [goalieShown, goalie2] },
      { kind: null, rows: [nilShown, dnp] },
    ]);
  });

  it('drops empty groups', () => {
    const p1 = lineRow('nba-1', porzingis);
    const p2 = lineRow('nba-2', porzingis);
    expect(boxGroups([p1, p2])).toEqual([{ kind: 'basketball_player', rows: [p1, p2] }]);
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
});

describe('tileColumns', () => {
  // Round 44: every game line on four equal columns (a skater's +/− went under the tiles, a goalie's
  // SV/SA and SV% no longer take a column and a half), so the old 5-column line cases became 'line' ones;
  // the season grid keeps a hockey player's five.
  it.each([
    ['hockey_skater', 'line', 4],
    ['hockey_goalie', 'line', 4],
    ['basketball_player', 'line', 4],
    ['hockey_skater', 'season', 5],
    ['hockey_goalie', 'season', 5],
    ['basketball_player', 'season', 4],
  ] as const)('a %s %s takes %i columns where they fit', (kind, set, n) => {
    expect(tileColumns(kind, set, 356, 64)).toBe(n);
  });

  it('takes the full count before the width is measured', () => {
    expect(tileColumns('hockey_goalie', 'line', null, 64)).toBe(4);
    expect(tileColumns('hockey_goalie', 'season', null, 64)).toBe(5);
  });

  it('drops columns that would be narrower than the minimum', () => {
    expect(tileColumns('hockey_skater', 'season', 256, 64)).toBe(4);
    expect(tileColumns('hockey_skater', 'line', 200, 64)).toBe(3);
  });

  it('drops to two columns at a large font scale', () => {
    expect(tileColumns('basketball_player', 'line', 256, 128)).toBe(2);
  });

  it('keeps one column however narrow', () => {
    expect(tileColumns('hockey_skater', 'line', 40, 64)).toBe(1);
  });
});

describe('tileSpans', () => {
  // Round 44: equal columns replace round 3's 1.5/1.5/1/1 goalie spans at every width a column holds
  // "30/33" (at 412 dp: 89 dp at statHero); the old cases pinned those spans by sport column count.
  it('keeps one column each where a column holds a wide value', () => {
    expect(tileSpans([true, true, false, false], 4, 89, 1)).toEqual([1, 1, 1, 1]);
  });

  it('keeps one column each before the width is measured', () => {
    expect(tileSpans([true, true, false, false], 4, null, 1)).toEqual([1, 1, 1, 1]);
  });

  // 320 dp: a 66 dp column can't hold "30/33" at stat (63 dp) with a gap, so it would wrap at the slash.
  it('shares a narrow row by weight when it still holds every tile', () => {
    expect(tileSpans([true, true, false, false], 4, 66, 1)).toEqual([1.2, 1.2, 0.8, 0.8]);
  });

  it('measures the narrow threshold against the font scale', () => {
    expect(tileSpans([true, true, false, false], 4, 89, 1.3)).toEqual([1.2, 1.2, 0.8, 0.8]);
  });

  it('keeps one column each when the tiles wrap anyway', () => {
    expect(tileSpans([true, true, false, false], 3, 66, 1)).toEqual([1, 1, 1, 1]);
  });

  it('keeps one column each without wide tiles', () => {
    expect(tileSpans([false, false, false, false], 4, 66, 1)).toEqual([1, 1, 1, 1]);
  });
});

describe('heroSize', () => {
  // A 412 dp phone's 89 dp columns hold "30/33" at 28 px (80 dp) with 8 dp before the next tile.
  it('sets the tiles at statHero where a column holds them', () => {
    expect(heroSize(89, 1)).toBe('statHero');
  });

  it.each([
    ['a 320 dp phone', 66, 1],
    ['a 412 dp phone at font scale 1.3', 89, 1.3],
    ['a column not measured yet', null, 1],
  ] as const)('falls back to stat on %s', (_, width, scale) => {
    expect(heroSize(width, scale)).toBe('stat');
  });

  it('steps down just under the threshold', () => {
    expect(heroSize(88, 1)).toBe('statHero');
    expect(heroSize(87.9, 1)).toBe('stat');
  });

  // As with the columns' minimum: a small system font doesn't narrow the threshold.
  it('keeps the font scale 1 threshold under a smaller font', () => {
    expect(heroSize(80, 0.85)).toBe('stat');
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
