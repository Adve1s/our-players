import type { GameStatus, PlayerResponse, PublicId, SeasonStatsEntry } from '@our-players/shared';
import { PLUS_MINUS } from './format';
import { type Cell, seasonCells, seasonHeading } from './player-page';
import { LAST_GAMES_MAX } from './search-line';
import type { LineKind } from './stat-table';

// An upcoming row's form going in: "Regular season 2025–26 · 72 GP" over four of the player page's season
// tiles, the ones a fan asks before a game, and the season grid's spoken form for the row's label.
export type SeasonPreview = { caption: string; kind: LineKind; cells: Cell[]; label: string };

const PICKS: Record<LineKind, string[]> = {
  hockey_skater: ['G', 'A', 'PTS', PLUS_MINUS],
  hockey_goalie: ['W', 'GAA', 'SV%', 'SO'],
  basketball_player: ['PTS', 'REB', 'AST', 'MIN'],
};

// The newest regular season with games; none (a rookie's first night, playoffs only) leaves the name alone.
export function seasonPreview(seasons: readonly SeasonStatsEntry[]): SeasonPreview | null {
  const entry = seasons
    .filter((s) => s.seasonType === 'REG' && s.stats.gamesPlayed > 0)
    .reduce<SeasonStatsEntry | null>((a, s) => (a === null || s.season > a.season ? s : a), null);
  if (entry === null) return null;
  const all = seasonCells(entry);
  const cells = PICKS[entry.kind]
    .map((label) => all.find((c) => c.label === label))
    .filter((c) => c !== undefined);
  const heading = seasonHeading(entry);
  const gp = `${entry.stats.gamesPlayed} GP`;
  return {
    caption: `${heading} · ${gp}`,
    kind: entry.kind,
    cells,
    label: [heading, gp, ...cells.map((c) => `${c.value} ${c.label}`)].join(', '),
  };
}

// Each preview asks for the player's page, as Search's rows do, so a day with more upcoming rows than
// LAST_GAMES_MAX asks for none and keeps its rows as they were.
export function previewIds(
  games: readonly {
    status: GameStatus;
    rows: readonly { type: string; player: { id: PublicId } }[];
  }[],
): PublicId[] {
  const ids = games
    .filter((g) => g.status === 'SCHEDULED' || g.status === 'LIVE')
    .flatMap((g) => g.rows.filter((r) => r.type === 'upcoming').map((r) => r.player.id));
  return ids.length > LAST_GAMES_MAX ? [] : ids;
}

export type Preview = SeasonPreview | 'loading' | null;

// Placeholders while the page loads; nothing on an error or offline (paused): the row keeps its name.
export function previewState(q: {
  data?: Pick<PlayerResponse, 'seasonStats'> | undefined;
  fetchStatus: 'fetching' | 'paused' | 'idle';
}): Preview {
  if (q.data) return seasonPreview(q.data.seasonStats);
  return q.fetchStatus === 'fetching' ? 'loading' : null;
}
