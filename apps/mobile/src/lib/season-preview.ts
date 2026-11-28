import type { GameStatus, PlayerResponse, PublicId, SeasonStatsEntry } from '@our-players/shared';
import { PLUS_MINUS, statWord } from './format';
import { type Cell, seasonCells, seasonHeading } from './player-page';
import { LAST_GAMES_MAX, seasonOf } from './search-line';
import type { LineKind } from './stat-table';

// An upcoming row's form going in: "Regular season 2025–26 · 72 games" over four of the player page's season
// tiles, the ones a fan asks before a game, and the season grid's spoken form for the row's label.
// `season`, `heading` and `games` let a card reword the caption (cardPreviews); `gp` is the label's.
export type SeasonPreview = {
  season: string;
  heading: string;
  gp: string;
  games: string;
  caption: string;
  kind: LineKind;
  cells: Cell[];
  label: string;
};

const spoken = (heading: string, gp: string, cells: Cell[]) =>
  [heading, gp, ...cells.map((c) => `${c.value} ${c.label}`)].join(', ');

const PICKS: Record<LineKind, string[]> = {
  hockey_skater: ['G', 'A', 'PTS', PLUS_MINUS],
  hockey_goalie: ['W', 'GAA', 'SV%', 'SO'],
  basketball_player: ['PTS', 'REB', 'AST', 'MIN'],
};

// The newest regular season with games, or null (a rookie's first night, playoffs only).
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
  const n = entry.stats.gamesPlayed;
  const gp = `${n} GP`;
  const games = `${n} ${statWord('GP', n)}`;
  return {
    season: entry.season,
    heading,
    gp,
    games,
    caption: `${heading} · ${games}`,
    kind: entry.kind,
    cells,
    label: spoken(heading, gp, cells),
  };
}

// One card's previews in row order, for its game's date: the season before the game's says "Last
// season" (in October that's what the numbers are), and a later row of a season already headed shows
// only its games. Labels keep the heading: the screen reader reads one row at a time.
export function cardPreviews(gameDate: string, previews: readonly Preview[]): Preview[] {
  // The season of the same date a year back.
  const last = seasonOf(`${Number(gameDate.slice(0, 4)) - 1}${gameDate.slice(4)}`);
  const headed = new Set<string>();
  return previews.map((p) => {
    if (typeof p !== 'object' || p === null) return p;
    const heading = p.season === last ? 'Last season' : p.heading;
    const caption = headed.has(p.season) ? p.games : `${heading} · ${p.games}`;
    headed.add(p.season);
    return { ...p, caption, label: spoken(heading, p.gp, p.cells) };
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
