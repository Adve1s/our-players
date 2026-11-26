import {
  type BasketballPlayerStats,
  type HockeyGoalieStats,
  type HockeySkaterStats,
  type LineStats,
  savePct,
  toi,
} from '@our-players/shared';
import { layout } from '../tokens';
import { PLUS_MINUS, plusMinus } from './format';

export type LineKind = LineStats['kind'];
export type ColumnSet = 'today' | 'tiles' | 'box';
export type Column = { label: string; wide: boolean; strong: boolean };
export type RowGroup<R> = { kind: LineKind | null; rows: R[] };

type Cell<S> = Column & { value: (s: S) => string };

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
    // A line's four tiles; its +/− goes in the muted line under them.
    // "17:05" fits an equal tile column at stat size, so the tile isn't wide.
    tiles: [strong(skater.G), strong(skater.A), skater.SOG, { ...skater.TOI, wide: false }],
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
    tiles: [goalie.SVSA, goalie.SVP, goalie.GA, strong(goalie.DEC)],
    box: [goalie.SVSA, goalie.SVP, goalie.GA, goalie.TOI, goalie.DEC],
  },
  basketball_player: {
    today: [strong(ball.PTS), ball.REB, ball.AST, ball.MIN],
    tiles: [strong(ball.PTS), ball.REB, ball.AST, ball.MIN],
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

export const columns = (kind: LineKind, set: ColumnSet): Column[] =>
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

export function todayGroups<R extends Row>(rows: R[]): RowGroup<R>[] {
  const groups: RowGroup<R>[] = [];
  for (const row of rows) {
    const kind = kindOf(row);
    const last = groups.at(-1);
    if (last && last.kind === kind) last.rows.push(row);
    else groups.push({ kind, rows: [row] });
  }
  return groups;
}

// Skaters (or basketball players) lead, goalies follow, text rows close the box.
const BOX_ORDER: (LineKind | null)[] = [
  'hockey_skater',
  'basketball_player',
  'hockey_goalie',
  null,
];

export const boxGroups = <R extends Row>(rows: R[]): RowGroup<R>[] =>
  BOX_ORDER.map((kind) => ({ kind, rows: rows.filter((row) => kindOf(row) === kind) })).filter(
    (group) => group.rows.length > 0,
  );

export const columnWidth = (wide: boolean, fontScale: number): number =>
  Math.ceil((wide ? layout.statColumnWide : layout.statColumn) * Math.max(1, fontScale));

// A scrolling box score's fixed name column: about a third of the box, between `statLeadMin` and
// `statLead` (both grow with the font), never past 45% so a stat column always shows.
export function leadWidth(edge: number | null, fontScale: number): number {
  const scale = Math.max(1, fontScale);
  const box = edge ?? Number.POSITIVE_INFINITY;
  const share = Math.max(layout.statLeadMin * scale, box * 0.36);
  return Math.round(Math.min(layout.statLead * scale, share, box * 0.45));
}

// Stat tiles sit in equal columns, as many per row for every row, so stacked rows line up: four for a
// game's line, a hockey player's seven season numbers five; a column narrower than `min` drops out, so
// values never clip.
export type TileSet = 'line' | 'season';
const SEASON_COLUMNS: Record<LineKind, number> = {
  hockey_skater: 5,
  hockey_goalie: 5,
  basketball_player: 4,
};

export function tileColumns(
  kind: LineKind,
  set: TileSet,
  width: number | null,
  min: number,
): number {
  const most = set === 'line' ? 4 : SEASON_COLUMNS[kind];
  return width === null ? most : Math.max(1, Math.min(most, Math.floor(width / min)));
}

// Every tile one column, unless a column (`width`) is too narrow for a wide value ("30/33") at stat:
// then a row that still holds every tile shares it by weight, a wide tile a column and a half.
export function tileSpans(
  wide: boolean[],
  n: number,
  width: number | null,
  fontScale: number,
): number[] {
  const even = wide.map(() => 1);
  if (width === null || width >= layout.statTileWide * Math.max(1, fontScale) || wide.length > n)
    return even;
  const weights = wide.map((w) => (w ? 1.5 : 1));
  const sum = weights.reduce((total, w) => total + w, 0);
  return weights.map((w) => (w * n) / sum);
}

// A line's tile values at statHero when one column (`width`) holds the widest of them, else at stat.
export const heroSize = (width: number | null, fontScale: number): 'statHero' | 'stat' =>
  width !== null && width >= layout.statHeroTile * Math.max(1, fontScale) ? 'statHero' : 'stat';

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

// How much of a scrolled pane's right edge to cover so no column shows cut: from the end of the last
// column that ends `hint` (the scroll hint's room) before the edge. Nothing once the last column shows.
export function cutMask(
  widths: number[],
  gap: number,
  x: number,
  pane: number,
  hint: number,
): number {
  const ends = columnStarts(widths, gap).map((start, i) => start + (widths[i] ?? 0));
  const edge = x + pane;
  if ((ends.at(-1) ?? 0) <= edge) return 0;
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
