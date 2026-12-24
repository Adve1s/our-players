import {
  type Conference,
  conferenceSchema,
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
import { pageId } from './format';
import { seasonOf } from './search-line';
import { type Column, columnWidth } from './stat-table';
import { teamName } from './team-names';

const DASH = '–';
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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

export const placeText = ({ conference, rank }: { conference: Conference; rank: number }): string =>
  `${rank}${SUFFIXES[rank] ?? 'th'} in ${CONFERENCES[conference]}`;

// What the link over a team's half of the game page's plate says.
export const teamLinkLabel = (league: League, { abbrev, standing }: GameSummary['away']): string =>
  [
    teamName(league, abbrev),
    standing ? spokenRecord(standing) : null,
    standing?.place ? placeText(standing.place) : null,
    'open team',
  ]
    .filter((part) => part !== null)
    .join(', ');

type Side = 'away' | 'home';
type Sides = Pick<GameSummary, 'league' | 'away' | 'home'>;

// The known sides' records in reading order; an unknown one is left out, never a dash.
function knownRecords(
  game: Sides,
  first: Side,
  text: (abbrev: string, standing: GameStanding) => string,
): string[] {
  const sides: Side[] = first === 'away' ? ['away', 'home'] : ['home', 'away'];
  return sides.flatMap((side) => {
    const { abbrev, standing } = game[side];
    return standing ? [text(abbrev, standing)] : [];
  });
}

export const recordsLine = (game: Sides, first: Side = 'away'): string | null =>
  knownRecords(game, first, (abbrev, s) => `${abbrev} ${recordText(s)}`).join(' · ') || null;

export const spokenRecords = (game: Sides, first: Side = 'away'): string | null =>
  knownRecords(
    game,
    first,
    (abbrev, s) => `${teamName(game.league, abbrev)} ${spokenRecord(s)}`,
  ).join(', ') || null;

// `cuts`: a line after the nth row.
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
const COLUMNS: Record<League, Cell[]> = {
  NHL: [
    cell('GP', (r) => String(r.gamesPlayed)),
    cell('W-L-OTL', recordText, { wide: 'record' }),
    cell('PTS', (r) => String(r.points ?? DASH), { strong: true }),
    lastTen(true),
  ],
  NBA: [
    cell('W', (r) => String(r.wins), { strong: true }),
    cell('L', (r) => String(r.losses)),
    // Mid: a perfect "1.000" wraps in a narrow column.
    cell('PCT', (r) => savePct(r.winPct), { wide: 'mid' }),
    // `||`: the leader's 0 is a dash too.
    cell('GB', (r) => String(r.gamesBehind || DASH)),
    lastTen('mid'),
  ],
};

export const standingsColumns = (league: League): Column[] =>
  COLUMNS[league].map(({ label, wide, strong }) => ({ label, wide, strong }));

export const standingValues = (league: League, row: StandingRow): string[] =>
  COLUMNS[league].map((c) => c.value(row));

// The longest word of a nickname at type.body ("Blackhawks" 80.1 dp, "Timberwolves" 97.1) and 3 dp to spare; two
// words may take two lines.
// shortcut: measured by hand; measure again when a team with a longer name joins or type.body's font changes.
const NICKNAME: Record<League, number> = { NHL: 84, NBA: 101 };
// What stands before the name: the place and the stripe, with their gaps.
export const LEAD_GAP = space.xs / 2;
// A nickname may run this far into the gap before the first column: its two digits leave half of it empty.
export const LEAD_OVERLAP = space.sm;
const LEAD = layout.statRank + LEAD_GAP + layout.stripe + 2 * space.xs;

// Whether every nickname has room beside the columns; if not, the whole table shows codes. Reckoned from the window
// rather than measured, so the first frame is already right.
export function nicknamesFit(league: League, windowWidth: number, fontScale: number): boolean {
  const widths = COLUMNS[league].map((c) => columnWidth(c.wide, fontScale));
  const stats = widths.reduce((sum, w) => sum + w, 0) + layout.statGap * (widths.length - 1);
  const table = Math.min(windowWidth, layout.maxWidth) - 2 * (layout.gutter + space.xs);
  return (
    table - stats - space.md + LEAD_OVERLAP >= (LEAD + NICKNAME[league]) * Math.max(1, fontScale)
  );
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
    placeText({ conference: row.conference, rank: row.conferenceRank }),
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

// The standings route's parameters; anything missing or invalid falls back to the first league that is on, East.
export function standingsParams(
  raw: Record<string, string | string[] | undefined>,
  leagues: League[],
): { league: League; conference: Conference; team: PublicId | null } {
  const first = leagueSchema.options.find((l) => leagues.includes(l)) ?? 'NHL';
  return {
    league: leagueSchema.catch(first).parse(raw.league),
    conference: conferenceSchema.catch('EAST').parse(raw.conference),
    team: pageId(raw.team),
  };
}
