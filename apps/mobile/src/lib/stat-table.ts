import {
  type BasketballPlayerStats,
  type BoxScoreRow,
  type HockeyGoalieStats,
  type HockeySkaterStats,
  type LineStats,
  savePct,
  toi,
} from '@our-players/shared';
import { layout, type } from '../tokens';
import { PLUS_MINUS, plusMinus } from './format';

export type LineKind = LineStats['kind'];
export type ColumnSet = 'today' | 'box';
// `wide`: 'mid' fits a percentage ("1.000"), 'two' and 'three' so many digits ("82", "131").
export type ColumnWide = boolean | 'mid' | 'two' | 'three';
export type Column = { label: string; wide: ColumnWide; strong: boolean };
export type RowGroup<R> = { kind: LineKind | null; rows: R[] };

// A stat line has only the plain columns, and its tiles know only wide or not.
type LineColumn = Column & { wide: boolean };
type Cell<S> = LineColumn & { value: (s: S) => string };

const DASH = '–';
const opt = (n: number | null | undefined): string => (n == null ? DASH : String(n));
// Made–attempted with the en dash the app sets elsewhere; screen readers get "7 of 17" from format.ts.
const pair = (made: number, attempted: number): string => `${made}${DASH}${attempted}`;
const cell = <S>(label: string, value: (s: S) => string, wide = false): Cell<S> => ({
  label,
  wide,
  strong: false,
  value,
});
// The headline numbers of a set (the approved mockups set them bold).
const strong = <S>(c: Cell<S>): Cell<S> => ({ ...c, strong: true });

const skater = {
  G: cell<HockeySkaterStats>('G', (s) => String(s.goals)),
  A: cell<HockeySkaterStats>('A', (s) => String(s.assists)),
  PTS: cell<HockeySkaterStats>('PTS', (s) => String(s.points)),
  PM: cell<HockeySkaterStats>(PLUS_MINUS, (s) => plusMinus(s.plusMinus)),
  SOG: cell<HockeySkaterStats>('SOG', (s) => String(s.shots)),
  TOI: cell<HockeySkaterStats>('TOI', (s) => toi(s.toiSeconds), true),
  PIM: cell<HockeySkaterStats>('PIM', (s) => opt(s.pim)),
  HIT: cell<HockeySkaterStats>('HIT', (s) => opt(s.hits)),
  BLK: cell<HockeySkaterStats>('BLK', (s) => opt(s.blocks)),
  PPG: cell<HockeySkaterStats>('PPG', (s) => opt(s.powerPlayGoals)),
};
const goalie = {
  SVSA: cell<HockeyGoalieStats>('SV/SA', (s) => `${s.saves}/${s.shotsAgainst}`, true),
  // Wide: a shutout's "1.000" wraps in a narrow column.
  SVP: cell<HockeyGoalieStats>(
    'SV%',
    (s) => (s.savePct === null ? DASH : savePct(s.savePct)),
    true,
  ),
  GA: cell<HockeyGoalieStats>('GA', (s) => String(s.goalsAgainst)),
  TOI: cell<HockeyGoalieStats>('TOI', (s) => toi(s.toiSeconds), true),
  DEC: cell<HockeyGoalieStats>('DEC', (s) => s.decision ?? DASH),
};
const ball = {
  MIN: cell<BasketballPlayerStats>('MIN', (s) => String(s.minutes)),
  PTS: cell<BasketballPlayerStats>('PTS', (s) => String(s.points)),
  REB: cell<BasketballPlayerStats>('REB', (s) => String(s.rebounds)),
  AST: cell<BasketballPlayerStats>('AST', (s) => String(s.assists)),
  FG: cell<BasketballPlayerStats>('FG', (s) => pair(s.fgMade, s.fgAttempted), true),
  TP: cell<BasketballPlayerStats>('3PT', (s) => pair(s.threeMade, s.threeAttempted), true),
  FT: cell<BasketballPlayerStats>('FT', (s) => pair(s.ftMade, s.ftAttempted), true),
  OREB: cell<BasketballPlayerStats>('OREB', (s) => String(s.offRebounds)),
  DREB: cell<BasketballPlayerStats>('DREB', (s) => String(s.defRebounds)),
  STL: cell<BasketballPlayerStats>('STL', (s) => String(s.steals)),
  BLK: cell<BasketballPlayerStats>('BLK', (s) => String(s.blocks)),
  TO: cell<BasketballPlayerStats>('TO', (s) => String(s.turnovers)),
  PF: cell<BasketballPlayerStats>('PF', (s) => String(s.fouls)),
  PM: cell<BasketballPlayerStats>(PLUS_MINUS, (s) => plusMinus(s.plusMinus)),
};

const SETS = {
  hockey_skater: {
    today: [strong(skater.G), strong(skater.A), skater.PM, skater.SOG, skater.TOI],
    box: [
      skater.G,
      skater.A,
      strong(skater.PTS),
      skater.PM,
      skater.SOG,
      skater.TOI,
      skater.PIM,
      skater.HIT,
      skater.BLK,
      skater.PPG,
    ],
  },
  hockey_goalie: {
    today: [goalie.SVSA, goalie.SVP, goalie.GA, strong(goalie.DEC)],
    box: [goalie.SVSA, goalie.SVP, goalie.GA, goalie.TOI, goalie.DEC],
  },
  basketball_player: {
    today: [strong(ball.PTS), ball.REB, ball.AST, ball.MIN],
    box: [
      ball.MIN,
      strong(ball.PTS),
      ball.REB,
      ball.AST,
      ball.FG,
      ball.TP,
      ball.FT,
      ball.OREB,
      ball.DREB,
      ball.STL,
      ball.BLK,
      ball.TO,
      ball.PF,
      ball.PM,
    ],
  },
};

export const columns = (kind: LineKind, set: ColumnSet): LineColumn[] =>
  SETS[kind][set].map(({ label, wide, strong }) => ({ label, wide, strong }));

export function values(line: LineStats, set: ColumnSet): string[] {
  // One case per kind: TS can't correlate SETS[line.kind] with line.stats.
  switch (line.kind) {
    case 'hockey_skater':
      return SETS.hockey_skater[set].map((c) => c.value(line.stats));
    case 'hockey_goalie':
      return SETS.hockey_goalie[set].map((c) => c.value(line.stats));
    case 'basketball_player':
      return SETS.basketball_player[set].map((c) => c.value(line.stats));
  }
}

type Row = { type: string; line?: LineStats };
const kindOf = (row: Row): LineKind | null => row.line?.kind ?? null;

// A text row (DNP) has no columns of its own, so it stays in the run it sits in: a player's log is one
// table under one header, however many DNPs it has. Only a change of stat kind starts a new table.
export function todayGroups<R extends Row>(rows: R[]): RowGroup<R>[] {
  const groups: RowGroup<R>[] = [];
  for (const row of rows) {
    const kind = kindOf(row);
    const last = groups.at(-1);
    if (last && (kind === null || last.kind === null || last.kind === kind)) {
      last.rows.push(row);
      last.kind ??= kind;
    } else groups.push({ kind, rows: [row] });
  }
  return groups;
}

// Forwards, then defense (or basketball players) lead, goalies follow, text rows close the box under their own
// name, so a skater there never reads as a goalie. An API without position groups (a rolled-back one) keeps
// 'Skaters' together.
const BOX_ORDER = ['Forwards', 'Defense', 'Skaters', 'Players', 'Goalies', 'Did not play'] as const;
type BoxTitle = (typeof BOX_ORDER)[number];
type BoxRow = Row & Pick<BoxScoreRow, 'positionGroup'>;

function boxTitle(row: BoxRow): BoxTitle {
  switch (kindOf(row)) {
    case 'hockey_skater':
      if (!row.positionGroup) return 'Skaters';
      return row.positionGroup === 'defense' ? 'Defense' : 'Forwards';
    case 'hockey_goalie':
      return 'Goalies';
    case 'basketball_player':
      return 'Players';
    case null:
      return 'Did not play';
  }
}

export const boxGroups = <R extends BoxRow>(rows: R[]): (RowGroup<R> & { title: BoxTitle })[] =>
  BOX_ORDER.flatMap((title) => {
    const own = rows.filter((row) => boxTitle(row) === title);
    return own[0] ? [{ title, kind: kindOf(own[0]), rows: own }] : [];
  });

const COLUMN_WIDTHS = {
  false: layout.statColumn,
  mid: layout.statColumnMid,
  true: layout.statColumnWide,
  two: layout.statColumnTwo,
  three: layout.statColumnThree,
};

export function columnWidth(wide: ColumnWide, fontScale: number): number {
  const base = COLUMN_WIDTHS[`${wide}`];
  return Math.ceil(base * Math.max(1, fontScale));
}

// A scrolling box score's fixed name column: about a third of the box, between `statLeadMin` and
// `statLead` (both grow with the font), never past 45% so a stat column always shows. `need`: what your players'
// names take on one line; the column gives it to them up to half the box.
export function leadWidth(edge: number | null, fontScale: number, need = 0): number {
  const scale = Math.max(1, fontScale);
  const box = edge ?? Number.POSITIVE_INFINITY;
  const share = Math.max(layout.statLeadMin * scale, box * 0.36);
  const lead = Math.min(layout.statLead * scale, share, box * 0.45);
  return Math.round(Math.max(lead, Math.min(Math.ceil(need), box * 0.5)));
}

// Stat tiles sit in equal columns, as many per row for every row of a sport, so stacked rows line up
// (goalies leave a skater's fifth empty); a column narrower than `min` drops out, so values never clip.
const TILE_COLUMNS: Record<LineKind, number> = {
  hockey_skater: 5,
  hockey_goalie: 5,
  basketball_player: 4,
};

export const tileColumns = (kind: LineKind, width: number | null, min: number): number =>
  width === null
    ? TILE_COLUMNS[kind]
    : Math.max(1, Math.min(TILE_COLUMNS[kind], Math.floor(width / min)));

// A column's narrowest width: `base` (layout.statTile, sized for type.stat) at the font scale, times
// `ratio` for a grid set smaller (type.statSmall over type.stat).
export const tileMin = (base: number, fontScale: number, ratio: number): number =>
  base * Math.max(1, fontScale) * ratio;

// Narrowed below the sport's columns, rows as even as the count allows (4 tiles in 3 columns go 2 × 2,
// 5 go 3 + 2) so no tile sits alone; at full width the sport's columns stay, so a season grid lines up.
export const balancedColumns = (kind: LineKind, tiles: number, n: number): number =>
  n >= TILE_COLUMNS[kind] || n >= tiles ? n : Math.ceil(tiles / Math.ceil(tiles / n));

// How many columns each tile takes: a wide one ("30/33") a column and a half when the row still fits
// in `n` columns (a goalie's line). Narrower than the sport's columns, a row that still holds every
// tile shares them by those weights; otherwise every tile takes one and the row wraps.
export function tileSpans(kind: LineKind, wide: readonly boolean[], n: number): number[] {
  const spans = wide.map((w) => (w ? 1.5 : 1));
  const sum = spans.reduce((total, s) => total + s, 0);
  if (sum <= n) return spans;
  if (n < TILE_COLUMNS[kind] && wide.length <= n) return spans.map((s) => (s * n) / sum);
  return wide.map(() => 1);
}

// Whether every tile's value (its measured width at type.stat) fits its column, less the tile's right
// padding `pad`; a line that doesn't steps down to type.statSmall rather than wrap a figure.
export const tilesFit = (
  width: number | null,
  spans: readonly number[],
  n: number,
  pad: number,
  needs: readonly (number | undefined)[],
): boolean =>
  width === null ||
  needs.every((need, i) => need === undefined || need <= (width * (spans[i] ?? 1)) / n - pad);

// Shares of five columns: a skater's ice time borrows from the other four, and a goalie's SV/SA and SV% from his GA
// and DEC. "30/33" is the widest figure of all and a goals-against the narrowest.
const SHARES = 5;
const LENT = { wide: 1.4, rest: 0.9 };
const GOALIE = [1.7, 1.4, 0.9, 1];

// How a grid of tiles stands: `spans` out of `n` columns, and whether every figure then fits (`fits`; a game's line that
// doesn't steps down a size). `small`: a season's grid. `needs`: each figure's own width.
export function tileGrid({
  kind,
  wide,
  width,
  fontScale,
  small,
  needs,
  pad,
}: {
  kind: LineKind;
  wide: readonly boolean[];
  width: number | null;
  fontScale: number;
  small: boolean;
  needs: readonly (number | undefined)[];
  pad: number;
}): { n: number; spans: readonly number[]; fits: boolean } {
  const count = wide.length;
  const grid = (ratio: number, most = small ? 4 : 5) => {
    const min = tileMin(layout.statTile, fontScale, ratio);
    // A hockey season takes one line where every tile has room (seven at 412 dp), rather than 5 + 2.
    // Basketball's eight go 4 + 4, and so do a team's tiles.
    const line =
      small &&
      ratio < 1 &&
      kind !== 'basketball_player' &&
      width !== null &&
      width / count >= layout.tileLine * Math.max(1, fontScale);
    const n = line
      ? count
      : balancedColumns(kind, count, Math.min(most, tileColumns(kind, width, min)));
    const spans = tileSpans(kind, wide, n);
    return { n, spans, fits: tilesFit(width, spans, n, pad, needs) };
  };
  // A small grid's columns are as much narrower as its figures, unless one then doesn't fit.
  const scaled = small ? grid(type.statSmall.fontSize / type.stat.fontSize) : null;
  let full = scaled?.fits ? scaled : grid(1);
  // A season's figures are never cut: a team's "17-10-8" on a narrow phone takes a wider column instead.
  while (small && !full.fits && full.n > 1) full = grid(1, full.n - 1);
  if (small) return full;
  // On every skater's line alike, so a "9:45" stands in the same column as the "14:03" above it.
  const lent =
    kind === 'hockey_skater' && count === full.n
      ? wide.map((w) => (w ? LENT.wide : LENT.rest))
      : kind === 'hockey_goalie' && count <= GOALIE.length
        ? GOALIE.slice(0, count)
        : null;
  return lent && tilesFit(width, lent, SHARES, pad, needs)
    ? { n: SHARES, spans: lent, fits: true }
    : full;
}

// A table that overflows its stats pane (less its right padding `pad`) by less than its gaps narrows
// them (to `min`) and needs no scroll. Past that it scrolls, and its gaps end the most whole columns at
// the pane less the scroll hint, narrowed to `min` or spread up to twice `gap`, so no blank band sits
// before the hint. `pane` is the one cutMask measures, so no column brought in here is masked.
export function fitGap(
  widths: number[],
  gap: number,
  min: number,
  pane: number,
  pad: number,
  hint: number,
): number {
  const room = pane - pad;
  const visible = pane - hint;
  const gaps = widths.length - 1;
  const sum = widths.reduce((total, w) => total + w, 0);
  if (gaps < 1 || sum + gap * gaps <= room) return gap;
  const fit = Math.floor((room - sum) / gaps);
  if (fit >= min) return fit;
  for (let k = widths.length - 1; k >= 2; k--) {
    const shown = widths.slice(0, k).reduce((total, w) => total + w, 0);
    const spread = Math.floor((visible - shown) / (k - 1));
    if (spread >= min) return Math.min(spread, 2 * gap);
  }
  return gap;
}

// Each column's left edge: the offsets a scrolling table snaps to.
export const columnStarts = (widths: number[], gap: number): number[] =>
  widths.map((_, i) => widths.slice(0, i).reduce((x, w) => x + w + gap, 0));

// How much of a scrolled pane's right edge to veil so no cut column reads as whole: from the end of the last
// column that ends `hint` (the scroll hint's room) before the edge. Nothing once the last column shows,
// to within a hairline: By period's total rule counts in the flex share, so fitting periods measure up
// to a hairline short, and a column cut by under a pixel reads whole.
export function cutMask(
  widths: number[],
  gap: number,
  x: number,
  pane: number,
  hint: number,
): number {
  const ends = columnStarts(widths, gap).map((start, i) => start + (widths[i] ?? 0));
  const edge = x + pane;
  if ((ends.at(-1) ?? 0) <= edge + layout.hairline) return 0;
  const whole = ends.filter((end) => end <= edge - hint).at(-1);
  return whole === undefined ? 0 : edge - whole;
}

// A basketball line's shooting under its tiles, as the box score's FG, 3PT and FT columns word it;
// null for hockey and for a player who took no shots.
export function shootingLine(line: LineStats): string | null {
  if (line.kind !== 'basketball_player') return null;
  const s = line.stats;
  if (s.fgAttempted + s.threeAttempted + s.ftAttempted === 0) return null;
  return [ball.FG, ball.TP, ball.FT].map((c) => `${c.label} ${c.value(s)}`).join(' · ');
}
