import {
  type GameSummary,
  type League,
  localDate,
  type StandingRow,
  type TeamRecord,
  type TeamResponse,
} from '@our-players/shared';
import { shortName, spokenStart, statusLabel } from './format';
import {
  type Cell,
  extraTime,
  logLead,
  logResultLabel,
  seasonCells,
  settled,
  sideResult,
} from './player-page';
import { seriesBrief, spokenSeries } from './playoffs';
import { logDay } from './search-line';
import { cardBand } from './side';
import { recordText, shownStanding, spokenRecord } from './standings';
import type { Column } from './stat-table';
import { withTeamNames } from './team-names';

const DASH = '–';

// `spoken`: what a screen reader says for a tile whose value it would read as a sum or a date ("13-2-2").
// `wide`: a three-part record ("17-14-10") needs more than one of five columns.
export type SeasonTile = Cell & { spoken?: string; wide?: boolean };

export function seasonTiles(league: League, row: StandingRow): SeasonTile[] {
  const tile = (label: string, value: string | number | null): SeasonTile[] =>
    value === null ? [] : [{ label, value: String(value) }];
  const average = (label: string, value: number | null, digits: number) =>
    tile(label, value === null ? null : value.toFixed(digits));
  const record = (label: string, name: string, value: TeamRecord | null): SeasonTile[] =>
    value === null
      ? []
      : [{ label, value: recordText(value), spoken: `${name}: ${spokenRecord(value)}` }];
  return [
    ...(league === 'NHL'
      ? [
          ...tile('PTS', row.points),
          ...average('GF/GP', row.scoredPerGame, 2),
          ...average('GA/GP', row.allowedPerGame, 2),
        ]
      : [
          ...tile('W', row.wins),
          ...tile('L', row.losses),
          ...average('PPG', row.scoredPerGame, 1),
          ...average('OPP PPG', row.allowedPerGame, 1),
        ]),
    ...record('L10', 'last 10', row.lastTen),
    ...tile('STREAK', row.streak),
    ...[...record('HOME', 'home', row.home), ...record('AWAY', 'away', row.away)].map((cell) => ({
      ...cell,
      wide: league === 'NHL',
    })),
  ];
}

type RosterPlayer = TeamResponse['roster'][number];
type RosterRow = { player: RosterPlayer; values: string[] };
export type RosterGroup = {
  title: 'Forwards' | 'Defense' | 'Goalies' | 'Players';
  columns: Column[];
  rows: RosterRow[];
};

const column = (label: string, over: Partial<Column> = {}): Column => ({
  label,
  wide: false,
  strong: false,
  ...over,
});
const POINTS = column('PTS', { strong: true });
const SKATER = [column('GP'), column('G'), column('A'), POINTS];
const COLUMNS: Record<RosterGroup['title'], Column[]> = {
  Forwards: SKATER,
  Defense: SKATER,
  // Mid: "1.000" and "10.00" wrap in a narrow column.
  Goalies: [
    column('GP'),
    column('W'),
    column('GAA', { wide: 'mid' }),
    column('SV%', { wide: 'mid' }),
  ],
  Players: [column('GP'), POINTS, column('REB'), column('AST')],
};

// The roster's tables, each keeping the API's order (yours first, then the best).
export function rosterGroups(league: League, roster: TeamResponse['roster']): RosterGroup[] {
  const group = (title: RosterGroup['title'], players: RosterPlayer[]): RosterGroup => ({
    title,
    columns: COLUMNS[title],
    rows: players.map((player) => {
      const cells = player.seasonStats ? seasonCells(player.seasonStats) : [];
      return {
        player,
        values: COLUMNS[title].map(
          ({ label }) => cells.find((c) => c.label === label)?.value ?? DASH,
        ),
      };
    }),
  });
  const of = (position: 'defense' | 'goalie') => roster.filter((p) => p.positionGroup === position);
  const groups =
    league === 'NHL'
      ? [
          group(
            'Forwards',
            roster.filter((p) => p.positionGroup !== 'defense' && p.positionGroup !== 'goalie'),
          ),
          group('Defense', of('defense')),
          group('Goalies', of('goalie')),
        ]
      : [group('Players', roster)];
  return groups.filter((g) => g.rows.length > 0);
}

// "2025–26", the season the roster's numbers are from: before a new one starts, last season's.
export const rosterSeason = (roster: TeamResponse['roster']): string | undefined =>
  roster.find((p) => p.seasonStats !== null)?.seasonStats?.season.replace('-', '–');

// A crowded roster's names, in its order: "V. Wembanyama", but two players who would read the same (Jalen and Jaylin
// Williams) keep their full names.
export function rosterShortNames(
  roster: readonly Pick<RosterPlayer, 'firstName' | 'lastName'>[],
): string[] {
  const short = roster.map((p) => shortName(p.firstName, p.lastName));
  return roster.map((p, i) =>
    short.filter((s) => s === short[i]).length > 1
      ? `${p.firstName} ${p.lastName}`
      : (short[i] ?? ''),
  );
}

export const rosterLabel = ({ columns }: RosterGroup, { player, values }: RosterRow): string =>
  [
    `${player.firstName} ${player.lastName}`,
    ...(player.seasonStats
      ? values.map((v, i) => `${v} ${columns[i]?.label}`)
      : ['no season stats yet']),
    ...(player.shown ? ['your player'] : []),
  ].join(', ');

export type TeamGame = {
  day: string;
  where: string;
  record: string | null;
  mark: 'W' | 'L' | null;
  // The score, or without one the start or status; `note` says more about a score: "OT", "SO", "Live".
  status: string;
  note: string | null;
  label: string;
};

// A game from one team's side, by its code: a game's team IDs may be missing (a rolled-back API).
// `record` is the opponent's (shownStanding), null where it isn't known; for a playoff game, the series.
export function teamGame(
  g: GameSummary,
  abbrev: string,
  now: Date,
  locale?: string,
  timeZone?: string,
): TeamGame {
  const side = g.home.abbrev === abbrev ? 'home' : 'away';
  const entry = { game: withTeamNames(g), side } as const;
  const { where, mark, text } = logLead(entry, locale, timeZone);
  const { score, status: word } = cardBand(g, side, { status: statusLabel(g, locale, timeZone) });
  const standing = shownStanding(g, side === 'home' ? 'away' : 'home');
  const day = logDay(g.gameDate, localDate(now, timeZone));
  // The score's own words already say a final.
  const status = settled(g)
    ? null
    : g.status === 'SCHEDULED'
      ? spokenStart(g.startTimeUtc, locale, timeZone)
      : statusLabel(g);
  return {
    day,
    where,
    record: standing ? recordText(standing) : seriesBrief(g),
    mark,
    status: score?.join('–') ?? text,
    note: score === null ? null : settled(g) ? extraTime(g.endedIn) : word,
    label: [
      day,
      logResultLabel(sideResult(entry)),
      standing ? spokenRecord(standing) : spokenSeries(g),
      status,
      'open game',
    ]
      .filter((part) => part !== null)
      .join(', '),
  };
}
