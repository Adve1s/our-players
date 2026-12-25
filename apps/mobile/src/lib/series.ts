import {
  type BracketResponse,
  type BracketSeries,
  type GameSummary,
  gameNumber,
  type League,
  leagueSchema,
  localDate,
  PLAY_IN,
  type PublicId,
} from '@our-players/shared';
import { icon, layout, space } from '../tokens';
import { pageId, scoreText, statusLabel } from './format';
import { extraTime } from './player-page';
import { opensSeries } from './playoffs';
import { logDay } from './search-line';
import { withTeamNames } from './team-names';

// A series has no ID of its own: a team plays one a round, so its round and one of its teams name it.
export type SeriesRef = { league: League; round: number; team: PublicId };

// Where a bracket's box leads; null while no game of it is known.
export function seriesHref(league: League, round: number, s: BracketSeries) {
  if (s.top.team && opensSeries(round, s))
    return `/series?league=${league}&round=${round}&team=${s.top.team.id}` as const;
  return s.gameId === null ? null : (`/game/${s.gameId}` as const);
}

// null: an address that can't name a series.
export function seriesParams(params: Record<string, unknown>): SeriesRef | null {
  const league = leagueSchema.safeParse(params.league);
  const team = typeof params.team === 'string' ? pageId(params.team) : null;
  const round = typeof params.round === 'string' ? Number(params.round) : Number.NaN;
  if (!league.success || team === null || !Number.isInteger(round) || round <= PLAY_IN) return null;
  return { league: league.data, round, team };
}

type Team = NonNullable<BracketSeries['top']['team']>;
export type SeriesPage = {
  series: BracketSeries;
  top: Team & { wins: number };
  bottom: Team & { wins: number };
  games: GameSummary[];
};

export function findSeries(
  { rounds }: Pick<BracketResponse, 'rounds'>,
  { round, team }: Pick<SeriesRef, 'round' | 'team'>,
): SeriesPage | null {
  const series = rounds
    .find((r) => r.round === round)
    ?.series.find((s) => s.top.team?.id === team || s.bottom.team?.id === team);
  if (!series?.top.team || !series.bottom.team || !series.games?.length) return null;
  const { top, bottom, games } = series;
  return {
    series,
    top: { ...series.top.team, wins: top.wins },
    bottom: { ...series.bottom.team, wins: bottom.wins },
    games,
  };
}

// Whether a game's two scores stand beside its name in a window this wide; else under it, for the whole list. Reckoned,
// not left to flexWrap, which has broken a line that had room on Android.
export function scoresBeside(width: number, fontScale: number): boolean {
  const room = Math.min(width, layout.maxWidth) - 2 * (layout.gutter + space.xs);
  const text = (layout.statLeadMin + 2 * layout.abbrevSlot) * Math.max(1, fontScale);
  return text + 3 * space.sm + icon.inline <= room;
}

export type SeriesRow = {
  id: PublicId;
  title: string;
  line: string;
  // The plate's left team first, whoever was at home.
  scores: [number, number] | null;
  // Without a score: when it starts, or why it doesn't.
  status: string | null;
  label: string;
};

export function seriesRows(
  games: readonly GameSummary[],
  top: Pick<Team, 'id'>,
  now: Date,
  locale?: string,
  timeZone?: string,
): SeriesRow[] {
  const today = localDate(now, timeZone);
  return games.map((g) => {
    const [first, second] = g.home.id === top.id ? [g.home, g.away] : [g.away, g.home];
    const scores: SeriesRow['scores'] =
      first.score === null || second.score === null ? null : [first.score, second.score];
    const title = (g.playoff && gameNumber(g.playoff, g.status)) ?? 'Game';
    const day = logDay(g.gameDate, today);
    const status = statusLabel(g, locale, timeZone);
    // A plain final needs no word beside its score.
    const more = scores === null ? null : g.status === 'FINAL' ? extraTime(g.endedIn) : status;
    return {
      id: g.id,
      title,
      line: [day, `at ${g.home.abbrev}`, more].filter((part) => part !== null).join(' · '),
      scores,
      status: scores === null ? status : null,
      label: [title, day, scoreText(withTeamNames(g)), status, 'open game'].join(', '),
    };
  });
}
