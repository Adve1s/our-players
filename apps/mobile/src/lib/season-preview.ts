import type {
  GameStatus,
  GameSummary,
  PlayerResponse,
  PublicId,
  SeasonStatsEntry,
} from '@our-players/shared';
import { PLUS_MINUS } from './format';
import { type Cell, seasonCells, seasonHeading } from './player-page';
import { countsAsPlayoffs } from './playoffs';
import { LAST_GAMES_MAX, seasonOf } from './search-line';
import type { LineKind } from './stat-table';

// An upcoming row's form going in: "Regular season 2025–26 · 72 GP" over four of the player page's season figures,
// the ones a fan asks before a game, and the season grid's spoken form for the row's label.
// `season`, `heading` and `gp` let a card reword the caption (cardPreviews).
export type SeasonPreview = {
  season: string;
  heading: string;
  gp: string;
  caption: string;
  kind: LineKind;
  cells: Cell[];
  label: string;
  // His playoffs once they count (countsAsPlayoffs), for a card of a playoff game.
  playoffs?: SeasonPreview;
};

const spoken = (heading: string, gp: string, cells: Cell[]) =>
  [heading, gp, ...cells.map((c) => `${c.value} ${c.label}`)].join(', ');

const PICKS: Record<LineKind, string[]> = {
  hockey_skater: ['G', 'A', 'PTS', PLUS_MINUS],
  hockey_goalie: ['W', 'GAA', 'SV%', 'SO'],
  basketball_player: ['PTS', 'REB', 'AST', 'MIN'],
};

// The newest regular season with games, or null (a rookie's first night, playoffs only), with that season's playoffs.
export function seasonPreview(seasons: readonly SeasonStatsEntry[]): SeasonPreview | null {
  const entry = seasons
    .filter((s) => s.seasonType === 'REG' && s.stats.gamesPlayed > 0)
    .reduce<SeasonStatsEntry | null>((a, s) => (a === null || s.season > a.season ? s : a), null);
  if (entry === null) return null;
  const playoffs = seasons.find((s) => s.season === entry.season && countsAsPlayoffs(s));
  return { ...toPreview(entry), ...(playoffs ? { playoffs: toPreview(playoffs) } : {}) };
}

function toPreview(entry: SeasonStatsEntry): SeasonPreview {
  const all = seasonCells(entry);
  const cells = PICKS[entry.kind]
    .map((label) => all.find((c) => c.label === label))
    .filter((c) => c !== undefined);
  const heading = seasonHeading(entry);
  const gp = `${entry.stats.gamesPlayed} GP`;
  return {
    season: entry.season,
    heading,
    gp,
    caption: `${heading} · ${gp}`,
    kind: entry.kind,
    cells,
    label: spoken(heading, gp, cells),
  };
}

// A card's previews worded for its game's date: "This season · 4 GP", in October "Last season · 72 GP", with
// "per game" where the numbers are averages; before a playoff game "Playoffs", or
// "Regular season" until those count. Every row says it, or early in a season its small totals read as a
// game's line.
export function cardPreviews(
  { gameDate, seasonType }: Pick<GameSummary, 'gameDate' | 'seasonType'>,
  previews: readonly Preview[],
): Preview[] {
  // The season of the same date a year back.
  const last = seasonOf(`${Number(gameDate.slice(0, 4)) - 1}${gameDate.slice(4)}`);
  return previews.map((preview) => {
    if (typeof preview !== 'object' || preview === null) return preview;
    const p = (seasonType === 'POST' && preview.playoffs) || preview;
    const season =
      p.season === seasonOf(gameDate)
        ? seasonType === 'POST'
          ? p === preview.playoffs
            ? 'Playoffs'
            : 'Regular season'
          : 'This season'
        : p.season === last
          ? 'Last season'
          : p.heading;
    const heading = p.kind === 'basketball_player' ? `${season}, per game` : season;
    return { ...p, caption: `${heading} · ${p.gp}`, label: spoken(heading, p.gp, p.cells) };
  });
}

// Each preview asks for the player's page, as Search's rows do, so a day with more upcoming rows than
// LAST_GAMES_MAX asks for none and keeps its rows as they were. Scheduled games only: under a live
// score a season's numbers would read as tonight's.
export function previewIds(
  games: readonly {
    status: GameStatus;
    rows: readonly { type: string; player: { id: PublicId } }[];
  }[],
): PublicId[] {
  const ids = games
    .filter((g) => g.status === 'SCHEDULED')
    .flatMap((g) => g.rows.filter((r) => r.type === 'upcoming').map((r) => r.player.id));
  return ids.length > LAST_GAMES_MAX ? [] : ids;
}

// 'none': his page loaded without a season to show (no games yet), which the row says in words.
export type Preview = SeasonPreview | 'loading' | 'none' | null;

// Placeholders while the page loads; nothing on an error or offline (paused): the row keeps its name.
export function previewState(q: {
  data?: Pick<PlayerResponse, 'seasonStats'> | undefined;
  fetchStatus: 'fetching' | 'paused' | 'idle';
}): Preview {
  if (q.data) return seasonPreview(q.data.seasonStats) ?? 'none';
  return q.fetchStatus === 'fetching' ? 'loading' : null;
}
