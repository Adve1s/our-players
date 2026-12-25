import type {
  BoxScoreRow,
  DayGameResponse,
  DayResponse,
  GameResponse,
  League,
} from '@our-players/shared';
import { icon, space } from '../tokens';
import { teamName } from './team-names';

export type PeriodTable = { labels: string[]; rows: { abbrev: string; cells: string[] }[] };

const SIDES = ['away', 'home'] as const;

export function periodTable(game: GameResponse): PeriodTable | null {
  const periods = game.periodScores;
  if (periods === null || periods.length === 0) return null;
  return {
    labels: [...periods.map((p) => p.period), 'T'],
    rows: SIDES.map((side) => {
      const goals = periods.map((p) => p[side]);
      // The game's score, so a shootout totals the result and a live game the score so far.
      const total = game[side].score ?? goals.reduce((sum, n) => sum + n, 0);
      return { abbrev: game[side].abbrev, cells: [...goals, total].map(String) };
    }),
  };
}

// A screen reader gets each number with its period, or "1, 1, 1, 0, 1" can't tell OT from SO; and the
// team by its full name, as every spoken label (the cells keep codes).
export function periodTableLabel(table: PeriodTable, league: League): string {
  const last = table.labels.length - 1;
  const names = table.labels.map((l, i) =>
    i === last ? 'total' : /^\d+$/.test(l) ? `period ${l}` : l,
  );
  return table.rows
    .map((r) =>
      [teamName(league, r.abbrev), ...r.cells.map((c, i) => `${names[i]}: ${c}`)].join(', '),
    )
    .join('; ');
}

export type BoxSection = { side: 'away' | 'home'; abbrev: string; rows: BoxScoreRow[] };

export const boxSections = (game: GameResponse): BoxSection[] =>
  SIDES.map((side) => ({
    side,
    abbrev: game[side].abbrev,
    rows: game.rows.filter((r) => r.side === side),
  })).filter((s) => s.rows.length > 0);

// Whether the plate's status fits between its scores: its two sides share the row equally, so each
// needs room for the widest abbreviation or score (a side wraps its score under the abbreviation),
// plus the status column and a gap either side of it. Unmeasured, it stays where it was.
export const plateFits = (
  row: number | null,
  center: number,
  sides: number[],
  gap: number,
): boolean => row === null || 2 * Math.max(0, ...sides) + center + 2 * gap <= row;

// The room every full name needs to stand on two lines at type.meta ("Timberwolves" 84.1 dp) and 3 dp to spare.
// shortcut: measured by hand; measure again when a team with a longer name joins or type.meta's font changes.
const NAME = 87;
// The chevron beside a name that opens its team, less the empty margin of its glyph.
export const CHEVRON_INSET = space.xs;
const CHEVRON = icon.mark - CHEVRON_INSET;

// Whether the plate's two names stand side by side in their row; until measured, they do.
export const namesShareLine = (row: number | null, fontScale: number): boolean =>
  row === null || row >= 2 * (NAME * fontScale + CHEVRON) + space.md;

type Size = { width: number; height: number };
type Box = Size & { x: number; y: number };

// Where the plate's two names stand in it, reckoned from sizes: on web onLayout reports a box that grew or shrank,
// not one that only moved. Their row ends the teams' block and keeps `inset` free at each end; the away name starts
// it, the home name ends it, on the next line when they don't share one (the row is then as tall as both).
export function nameBoxes(teams: Box, names: Size, away: Size, home: Size, inset: number) {
  const x = teams.x + inset;
  const y = teams.y + teams.height - names.height;
  // A dp of slack for rounding.
  const stacked = names.height > Math.max(away.height, home.height) + 1;
  return {
    away: { x, y, width: away.width, height: away.height },
    home: {
      x: teams.x + names.width - inset - home.width,
      y: stacked ? y + names.height - home.height : y,
      width: home.width,
      height: home.height,
    },
    stacked,
  };
}

// Where each team's link lies over the plate, so that it holds all of its team's name, › and record (the boxes, in
// the plate's own coordinates): a half each; the line moved between the names when one of them runs past the
// middle; when they stack, a band each across the plate, since neither side of it is one team's alone.
export function linkAreas(plate: number, away: Box | undefined, home: Box | undefined) {
  if (away && home && home.y > away.y)
    return {
      away: { top: away.y, height: home.y - away.y, left: 0, right: 0 },
      home: { top: home.y, bottom: 0, left: 0, right: 0 },
    };
  const awayEnd = away ? away.x + away.width : 0;
  const homeStart = home ? home.x : plate;
  const middle = plate / 2;
  const between = awayEnd <= middle && middle <= homeStart ? middle : (awayEnd + homeStart) / 2;
  // The first frame has no width yet (0): a line at 0 would give the home team the whole plate.
  const line = plate === 0 ? ('50%' as const) : between;
  return {
    away: { top: 0, bottom: 0, left: 0, width: line },
    home: { top: 0, bottom: 0, left: line, right: 0 },
  };
}

// The header's one-line score once the plate has scrolled away: "GS 137", "131 DAL" with the loser
// muted, as the plate has it (a tie leaves both bright); nothing for a game without scores.
export type CompactSide = { text: string; muted: boolean };

export function compactScore({
  away,
  home,
}: Pick<GameResponse, 'away' | 'home'>): [CompactSide, CompactSide] | null {
  if (away.score === null || home.score === null) return null;
  return [
    { text: `${away.abbrev} ${away.score}`, muted: away.score < home.score },
    { text: `${home.score} ${home.abbrev}`, muted: home.score < away.score },
  ];
}

// The scroll view starts under the header, so the plate is gone once the offset reaches its bottom.
export const pastPlate = (offset: number, plateBottom: number | null): boolean =>
  plateBottom !== null && offset >= plateBottom;

// The game as a cached day lists it (opened from Today), so its plate can show before the game's own
// request lands; null when no cached day holds it. Several can (other prefs' keys): the newest wins.
export const cachedGame = (
  days: readonly { data: Pick<DayResponse, 'games'> | undefined; dataUpdatedAt: number }[],
  id: string | null,
): DayGameResponse | null =>
  [...days]
    .sort((a, b) => b.dataUpdatedAt - a.dataUpdatedAt)
    .flatMap((d) => d.data?.games ?? [])
    .find((g) => g.id === id) ?? null;
