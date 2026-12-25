import {
  type Conference,
  type GameStanding,
  type GameSummary,
  type League,
  leagueSchema,
  type PublicId,
  type StandingRow,
  savePct,
  type TeamRecord,
} from '@our-players/shared';
import { layout, space } from '../tokens';
import { count, pageId } from './format';
import { settled } from './player-page';
import { seasonOf } from './search-line';
import { type Column, columnWidth } from './stat-table';
import { teamName } from './team-names';

const DASH = '–';

// "23-12-9"; the NBA has no overtime losses, so "32-35".
export const recordText = ({ wins, losses, otLosses }: TeamRecord): string =>
  [wins, losses, otLosses].filter((n) => n !== null).join('-');

export const spokenRecord = ({ wins, losses, otLosses }: TeamRecord): string =>
  [
    count(wins, 'win'),
    count(losses, 'loss', 'losses'),
    otLosses === null ? null : count(otLosses, 'overtime loss', 'overtime losses'),
  ]
    .filter((part) => part !== null)
    .join(', ');

const CONFERENCES: Record<Conference, string> = { EAST: 'East', WEST: 'West' };
// shortcut: right up to 20th; a conference has at most 16 teams.
const SUFFIXES: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };

const ordinal = (n: number) => `${n}${SUFFIXES[n] ?? 'th'}`;
const placeIn = (rank: number, where: string) => `${ordinal(rank)} in ${where}`;

export const placeText = ({ conference, rank }: { conference: Conference; rank: number }): string =>
  placeIn(rank, CONFERENCES[conference]);

// A team's place as its league's fans count it: in the NHL by division, whose top three make the playoffs;
// in the NBA by conference.
export const rowPlace = (
  league: League,
  row: Pick<StandingRow, 'conference' | 'conferenceRank' | 'division' | 'divisionRank'>,
): string =>
  league === 'NHL' && row.division !== null && row.divisionRank !== null
    ? placeIn(row.divisionRank, row.division)
    : placeText({ conference: row.conference, rank: row.conferenceRank });

// The place a game carries is a conference one, so an NHL game shows none.
export const gamePlace = (
  league: League,
  standing: GameStanding | null | undefined,
): string | null => (league === 'NBA' && standing?.place ? placeText(standing.place) : null);

// What the link over a team's half of the game page's plate says.
export const teamLinkLabel = (league: League, { abbrev, standing }: GameSummary['away']): string =>
  [
    teamName(league, abbrev),
    standing ? spokenRecord(standing) : null,
    gamePlace(league, standing),
    'open team',
  ]
    .filter((part) => part !== null)
    .join(', ');

type Side = 'away' | 'home';
type Sides = Pick<GameSummary, 'league' | 'seasonType' | 'status' | 'endedIn' | 'away' | 'home'>;

// The record to show with a game; none for a playoff game, whose line is its series. The API's is from before it; a regular-season final's own result is added, as
// league sites do, and its place left out, since one result can't tell the new one.
// shortcut: the NBA Cup final counts for none either, but nothing marks it; one frozen live (next in December 2027)
// gets a result too many, until the server leaves its records out.
export function shownStanding(game: Sides, side: Side): GameStanding | null {
  const team = game[side];
  const { standing } = team;
  if (!standing || game.seasonType === 'POST') return null;
  const other = game[side === 'away' ? 'home' : 'away'].score;
  if (game.seasonType !== 'REG' || !settled(game) || team.score === null || other === null)
    return standing;
  const { wins, losses, otLosses } = standing;
  if (team.score > other) return { wins: wins + 1, losses, otLosses, place: null };
  return otLosses !== null && (game.endedIn === 'OT' || game.endedIn === 'SO')
    ? { wins, losses, otLosses: otLosses + 1, place: null }
    : { wins, losses: losses + 1, otLosses, place: null };
}

// The known sides' records in reading order; an unknown one is left out, never a dash.
export function spokenRecords(game: Sides, first: Side = 'away'): string | null {
  const sides: Side[] = first === 'away' ? ['away', 'home'] : ['home', 'away'];
  const known = sides.flatMap((side) => {
    const standing = shownStanding(game, side);
    return standing
      ? [`${teamName(game.league, game[side].abbrev)} ${spokenRecord(standing)}`]
      : [];
  });
  return known.join(', ') || null;
}

export const CONFERENCE_TITLES: Record<Conference, string> = {
  EAST: 'Eastern Conference',
  WEST: 'Western Conference',
};

// `title`: null for the NBA's one list, which its conference names. `cuts`: a line after the nth row.
export type StandingsGroup = { title: string | null; rows: StandingRow[]; cuts: number[] };

const group = (title: string | null, rows: StandingRow[], cuts: number[] = []): StandingsGroup => ({
  title,
  rows,
  cuts: cuts.filter((n) => n < rows.length),
});

// One conference as a playoff picture: the NHL's division top threes and its wild-card race, the NBA's one list.
export function standingsGroups(
  league: League,
  conference: Conference,
  teams: StandingRow[],
): StandingsGroup[] {
  const rows = teams
    .filter((r) => r.conference === conference)
    .sort((a, b) => a.conferenceRank - b.conferenceRank);
  if (rows.length === 0) return [];
  if (league === 'NBA') return [group(null, rows, [6, 10])];

  const top = rows.filter((r) => r.division !== null && (r.divisionRank ?? 4) <= 3);
  const last = Number.MAX_VALUE;
  // Everyone else, so a team without a wild-card rank is still listed: at the end, in conference order.
  const rest = rows
    .filter((r) => !top.includes(r))
    .sort((a, b) => (a.wildcardRank ?? last) - (b.wildcardRank ?? last));
  return [
    ...[...new Set(top.map((r) => r.division))].sort().map((division) =>
      group(
        division,
        top.filter((r) => r.division === division),
      ),
    ),
    group('Wild card', rest, [2]),
  ].filter((g) => g.rows.length > 0);
}

export const playoffNote = (league: League): string =>
  league === 'NHL'
    ? 'The top 3 in each division and two wild cards make the playoffs.'
    : 'The top 6 make the playoffs, 7th to 10th the play-in.';

type Cell = Column & { value: (row: StandingRow) => string };
const cell = (
  label: string,
  value: Cell['value'],
  { wide = false, strong = false }: Partial<Column> = {},
): Cell => ({ label, value, wide, strong });

const lastTen = (wide: Column['wide']) =>
  cell('L10', (r) => (r.lastTen === null ? DASH : recordText(r.lastTen)), { wide });
// Wins and losses each in a column of their own, as every table has them: two teams' stand one over the other.
const COLUMNS: Record<League, Cell[]> = {
  NHL: [
    cell('GP', (r) => String(r.gamesPlayed), { wide: 'two' }),
    cell('W', (r) => String(r.wins), { wide: 'two' }),
    cell('L', (r) => String(r.losses), { wide: 'two' }),
    cell('OTL', (r) => String(r.otLosses ?? DASH), { wide: 'three' }),
    cell('PTS', (r) => String(r.points ?? DASH), { wide: 'three', strong: true }),
    lastTen(true),
  ],
  NBA: [
    cell('W', (r) => String(r.wins), { wide: 'three', strong: true }),
    cell('L', (r) => String(r.losses), { wide: 'three' }),
    // Mid: a perfect "1.000" wraps in a narrow column.
    cell('PCT', (r) => savePct(r.winPct), { wide: 'mid' }),
    // `||`: the leader's 0 is a dash too.
    cell('GB', (r) => String(r.gamesBehind || DASH)),
    lastTen('mid'),
  ],
};

// The last ten ends the columns and is the first to go; a team's page has it too.
const cells = (league: League, last: boolean) =>
  last ? COLUMNS[league] : COLUMNS[league].slice(0, -1);

export const standingsColumns = (league: League, last = true): Column[] =>
  cells(league, last).map(({ label, wide, strong }) => ({ label, wide, strong }));

export const standingValues = (league: League, row: StandingRow, last = true): string[] =>
  cells(league, last).map((c) => c.value(row));

// The room every nickname, the wider of a name's two lines, needs on one line at type.bodyStrong ("Golden Knights"
// 109.6 dp, "Timberwolves" 100.3) and 3 dp to spare.
// shortcut: measured by hand; measure again when a team with a longer name joins or type.bodyStrong's font changes.
const NAME: Record<League, number> = { NHL: 112.6, NBA: 103.3 };
// What stands before the name: the place and the stripe, with their gaps.
export const LEAD_GAP = space.xs / 2;
const LEAD = layout.statRank + LEAD_GAP + layout.stripe + 2 * space.xs;

// What the window has room for: full names beside every column, names without the last ten, or codes beside every
// column. Reckoned from the window rather than measured, so the first frame is already right.
export function standingsFit(
  league: League,
  windowWidth: number,
  fontScale: number,
): 'all' | 'names' | 'codes' {
  const table = Math.min(windowWidth, layout.maxWidth) - 2 * (layout.gutter + space.xs);
  const fits = (last: boolean) => {
    const widths = cells(league, last).map((c) => columnWidth(c.wide, fontScale));
    const stats = widths.reduce((sum, w) => sum + w, 0) + layout.statGap * (widths.length - 1);
    return table - stats - space.md >= (LEAD + NAME[league]) * Math.max(1, fontScale);
  };
  return fits(true) ? 'all' : fits(false) ? 'names' : 'codes';
}

type Span = { y: number; height: number };

// Where to scroll so a row stands mid-screen; null when all of it is already in view.
export const revealOffset = (row: Span, view: Span): number | null =>
  row.y >= view.y && row.y + row.height <= view.y + view.height
    ? null
    : Math.max(0, row.y - (view.height - row.height) / 2);

// Screen readers can't say "44-20-7" or "GB", so the label spells the row out.
export const standingLabel = (league: League, row: StandingRow): string =>
  [
    teamName(league, row.team.abbrev),
    rowPlace(league, row),
    // The playoff line is only drawn, so the label says which side of it a team is on.
    row.wildcardRank === null
      ? null
      : row.wildcardRank <= 2
        ? `${ordinal(row.wildcardRank)} wild card`
        : `${ordinal(row.wildcardRank)} in the wild-card race`,
    ...(league === 'NHL'
      ? [
          `${count(row.gamesPlayed, 'game')} played`,
          spokenRecord(row),
          row.points === null ? null : count(row.points, 'point'),
        ]
      : [
          spokenRecord(row),
          `win percentage ${savePct(row.winPct)}`,
          row.gamesBehind ? `${count(row.gamesBehind, 'game')} behind` : null,
        ]),
    row.lastTen === null ? null : `last 10: ${spokenRecord(row.lastTen)}`,
  ]
    .filter((part) => part !== null)
    .join(', ');

export const isLastSeason = (season: string, today: string): boolean => season !== seasonOf(today);

// The standings route's parameters; anything missing or invalid falls back to the first league that is on.
export function standingsParams(
  raw: Record<string, string | string[] | undefined>,
  leagues: League[],
): { league: League; team: PublicId | null } {
  const first = leagueSchema.options.find((l) => leagues.includes(l)) ?? 'NHL';
  return {
    league: leagueSchema.catch(first).parse(raw.league),
    team: pageId(raw.team),
  };
}
