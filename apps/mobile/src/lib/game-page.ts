import type {
  BoxScoreRow,
  DayGameResponse,
  DayResponse,
  GameResponse,
  League,
} from '@our-players/shared';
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
// team by its nickname, as every spoken label (the cells keep codes).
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
