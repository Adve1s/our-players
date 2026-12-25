import {
  type GameLogEntry,
  type LineStats,
  type PlayerResponse,
  type PublicId,
  type SeasonStatsEntry,
  savePct,
  toi,
} from '@our-players/shared';
import { CAP_EM, layout, space } from '../tokens';
import { countryLabel } from './countries';
import { DECISIONS, monthDay, PLUS_MINUS, plusMinus, spokenToi, statusLabel } from './format';
import { positionName } from './players';
import { countsAsPlayoffs } from './playoffs';
import { seasonOf } from './search-line';
import { shootingLine } from './stat-table';
import { currentTeam, teamName } from './team-names';

export type Cell = { label: string; value: string };

const DASH = '–';
const pct = (p: number) => (p * 100).toFixed(1);

export function seasonCells(entry: SeasonStatsEntry): Cell[] {
  const cells = (pairs: [string, string | number][]) =>
    pairs.map(([label, value]) => ({ label, value: String(value) }));
  switch (entry.kind) {
    case 'hockey_skater': {
      const s = entry.stats;
      return cells([
        ['GP', s.gamesPlayed],
        ['G', s.goals],
        ['A', s.assists],
        ['PTS', s.points],
        [PLUS_MINUS, plusMinus(s.plusMinus)],
        ['SOG', s.shots],
        ['TOI/GP', toi(Math.round(s.toiPerGameSeconds))],
      ]);
    }
    case 'hockey_goalie': {
      const s = entry.stats;
      return cells([
        ['GP', s.gamesPlayed],
        ['W', s.wins],
        ['L', s.losses],
        ['OTL', s.otLosses],
        ['GAA', s.goalsAgainstAverage.toFixed(2)],
        ['SV%', s.savePct === undefined ? DASH : savePct(s.savePct)],
        ['SO', s.shutouts],
      ]);
    }
    case 'basketball_player': {
      const s = entry.stats;
      // D-043: ESPN's season rows are totals; per game is what ESPN's own avg* fields show.
      const avg = (n: number) =>
        s.gamesPlayed === 0 ? DASH : (entry.basis === 'totals' ? n / s.gamesPlayed : n).toFixed(1);
      const share = (p: number) => (s.gamesPlayed === 0 ? DASH : pct(p));
      return cells([
        ['GP', s.gamesPlayed],
        ['PTS', avg(s.points)],
        ['REB', avg(s.rebounds)],
        ['AST', avg(s.assists)],
        ['MIN', avg(s.minutes)],
        ['FG%', share(s.fgPct)],
        ['3P%', share(s.threePct)],
        ['FT%', share(s.ftPct)],
      ]);
    }
  }
}

const SEASON_TYPES = { PRE: 'Preseason', REG: 'Regular season', POST: 'Playoffs' } as const;

// Data keeps "2025-26"; the heading shows a range with an en dash, like the scores.
export const seasonHeading = (entry: Pick<SeasonStatsEntry, 'seasonType' | 'season'>): string =>
  `${SEASON_TYPES[entry.seasonType]} ${entry.season.replace('-', '–')}`;

// Both YYYY-MM-DD, so the month-day parts compare as strings.
export function age(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

const lastSide = ({ gameLog: [last] }: PlayerResponse) => last?.game[last.side];

// "#17 Right wing, Pittsburgh Penguins"; a free agent with no game logged is just "#90 Goalie". Without
// `number` ("Right wing, Pittsburgh Penguins") the hero's number column shows it instead.
export function playerRole(p: PlayerResponse, number = true): string {
  const head = [
    p.jersey === null || !number ? null : `#${p.jersey}`,
    p.position && positionName(p.league, p.position),
  ]
    .filter((part) => part !== null)
    .join(' ');
  // Without a current team, the side of his last game in words, as Search's row shows it; the no-break
  // space keeps the name with "the" when the line wraps (screen readers read it as a space).
  const last = lastSide(p);
  const team =
    currentTeam(p) ?? (last ? `last played for the\u00a0${teamName(p.league, last.abbrev)}` : '');
  return [head, team].filter((part) => part !== '').join(', ');
}

// The team the role line names, for its link; null when the line names none or it came without an ID.
export const roleTeamId = (p: PlayerResponse): PublicId | null =>
  (p.team ?? lastSide(p))?.id ?? null;

type Size = { width: number; height: number };

type Line = { fontSize: number; lineHeight: number };

// Where a line's ink is, from its line box's top, at the system font scale (which grows both sizes).
export const capHeight = (s: Line, scale: number): number => CAP_EM * s.fontSize * scale;
export const baseline = (s: Line, scale: number): number =>
  (s.lineHeight / 2 + (CAP_EM / 2) * s.fontSize) * scale;

// The hero's number column only while the name's longest word still fits beside it (`gap` between
// them), so the name never breaks inside a word, and while it reaches at most `overhang` below the
// hero's other lines (it takes no height in the row, so what follows the hero stays put). Widths are
// rounded up; until all are measured the column shows.
export function jerseyFits(
  words: (number | undefined)[],
  column: Size | undefined,
  hero: Size | null,
  gap: number,
  overhang: number,
): boolean {
  if (hero === null || column === undefined || words.some((w) => w === undefined)) return true;
  const widest = Math.max(...words.map((w) => Math.ceil(w ?? 0)));
  return (
    widest + gap + Math.ceil(column.width) <= hero.width && column.height <= hero.height + overhang
  );
}

export type Fact = Cell;

// No-break spaces hold a place name together ("United States"), so a wrap falls after its comma or dot.
const whole = (name: string) => name.replaceAll(' ', '\u00a0');

// Born names the country; Plays for (the sporting nationality) shows only when Born doesn't already
// say it (an override, or no birth country), and the hero's flag chip carries the code.
export function factCells(p: PlayerResponse, today: string): Fact[] {
  const born = [p.birthCity, p.birthCountry && countryLabel(p.birthCountry)]
    .filter((part) => part !== null)
    .map(whole)
    .join(', ');
  const nationality =
    p.nationality === null ||
    (p.nationality === p.birthCountry && p.nationalitySource !== 'override')
      ? null
      : p.nationality;
  const cells: (Fact | null)[] = [
    p.birthDate === null ? null : { label: 'Age', value: String(age(p.birthDate, today)) },
    born === '' ? null : { label: 'Born', value: born },
    nationality === null ? null : { label: 'Plays for', value: whole(countryLabel(nationality)) },
  ];
  return cells.filter((c) => c !== null);
}

export type LogResult = { mark: 'W' | 'L' | null; text: string };

type Sided = {
  game: Pick<
    GameLogEntry['game'],
    'status' | 'endedIn' | 'startTimeUtc' | 'gameDate' | 'away' | 'home'
  >;
  side: GameLogEntry['side'];
};

// The period a game ran past regulation into, if it did.
export const extraTime = (endedIn: Sided['game']['endedIn']): 'OT' | 'SO' | null =>
  endedIn === 'OT' || endedIn === 'SO' ? endedIn : null;

// One side's score ("4–3 SO", the period only once final), its result and where it was played.
function sideParts({ game, side }: Sided): {
  mark: LogResult['mark'];
  score: string | null;
  where: string;
} {
  const own = game[side];
  const opp = game[side === 'home' ? 'away' : 'home'];
  const where = `${side === 'home' ? 'vs' : '@'} ${opp.abbrev}`;
  if (own.score === null || opp.score === null) return { mark: null, score: null, where };
  if (game.status !== 'FINAL') return { mark: null, score: `${own.score}–${opp.score}`, where };
  const ended = extraTime(game.endedIn);
  const extra = ended ? ` ${ended}` : '';
  const mark = own.score > opp.score ? 'W' : own.score < opp.score ? 'L' : null;
  return { mark, score: `${own.score}–${opp.score}${extra}`, where };
}

// A game from one side, as sports apps list a game log: "W" and "4–3 SO vs PIT" (that side's score
// first, @ for away); a result only once the game is final. Today's side headers read the same.
export function sideResult(entry: Sided): LogResult {
  const { mark, score, where } = sideParts(entry);
  return { mark, text: score === null ? where : `${score} ${where}` };
}

// A final with both scores is settled; anything else keeps its status beside the score.
export const settled = ({
  status,
  away,
  home,
}: Pick<Sided['game'], 'status' | 'away' | 'home'>): boolean =>
  status === 'FINAL' && away.score !== null && home.score !== null;

// The player's side of a log entry; a game without a final result keeps its status ("137–131 @ DAL, Live").
export function logResult(entry: Sided, locale?: string, timeZone?: string): LogResult {
  const result = sideResult(entry);
  if (settled(entry.game)) return result;
  return { ...result, text: `${result.text}, ${statusLabel(entry.game, locale, timeZone)}` };
}

// A log row's lead in two lines, "Jan 17 @ CBJ" over "L 3–4 SO": the opponent on the date line keeps the
// result short enough that no sport wraps it to a third line beside the stats.
export function logLead(
  entry: Sided,
  locale?: string,
  timeZone?: string,
): LogResult & { day: string; where: string } {
  const { mark, score, where } = sideParts(entry);
  const status = settled(entry.game) ? null : statusLabel(entry.game, locale, timeZone);
  return {
    day: monthDay(entry.game.gameDate),
    where,
    mark,
    text: [score, status].filter((part) => part !== null).join(', '),
  };
}

const RESULT_WORDS = { W: 'Win', L: 'Loss' } as const;

// Screen readers say "W" as a letter and "@" unevenly, so the label spells both out.
export const logResultLabel = ({ mark, text }: LogResult): string =>
  `${mark ? `${RESULT_WORDS[mark]}, ` : ''}${text.replace('@', 'at')}`;

// One stat of the last game against his season: the bar is value ÷ (2 × average), capped, so his
// average sits at the middle of every track; past 2× the multiple says how far ("2.5×"). `delta` is
// the signed difference from his average ("+11.0", "−2:52"). `better` is at or above it (at or under
// it for GA, whose bar runs mirrored so a better night always reaches past the middle).
export type NormalRow = {
  stat: string;
  value: string;
  delta: string;
  multiple: string | null;
  share: number;
  better: boolean;
  label: string;
};

// The average as shown, the number it's compared with (so "21" against "21.0" is never "below"), how a
// difference from it is written, and how it's spoken.
type Shown = { text: string; n: number; format: (n: number) => string; spoken?: string };
const decimals =
  (digits: number) =>
  (avg: number): Shown => ({
    text: avg.toFixed(digits),
    n: Number(avg.toFixed(digits)),
    format: (n) => n.toFixed(digits),
  });
const minutes = (avg: number): Shown => ({
  text: toi(Math.round(avg)),
  n: Math.round(avg),
  format: (n) => toi(Math.round(n)),
  spoken: spokenToi(Math.round(avg)),
});
const percent = (avg: number): Shown => ({
  text: savePct(avg),
  n: Number(avg.toFixed(3)),
  format: savePct,
});

// "+11.0" or "−2.7" with a true minus, as +/− is written; a difference that rounds to nothing has no sign.
function signedDelta(d: number, format: Shown['format']): string {
  const text = format(Math.abs(d));
  if (text === format(0)) return text;
  return `${d > 0 ? '+' : '\u2212'}${text}`;
}

type Stat = {
  stat: string;
  name: string;
  value: number;
  text: string;
  spoken?: string;
  average: Shown;
  lowerIsBetter?: boolean;
  share?: (value: number, average: number) => number;
};

// Spoken, as the heading over the rows is hidden from screen readers.
const AVERAGES = { PRE: 'season', REG: 'season', POST: 'playoff' } as const;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

const ratio = (v: number, a: number) => (a === 0 ? (v > 0 ? 1 : 0.5) : clamp(v / (2 * a)));
// Save percentages sit close together, so their track runs from his average (middle) to 1.000 (full).
const savePctShare = (v: number, a: number) =>
  a === 1 ? (v === 1 ? 0.5 : 0) : clamp(0.5 + (v - a) / (2 * (1 - a)));
// Fewer goals against is better: a shutout fills the track, twice his GAA leaves it empty.
const mirrored = (v: number, a: number) => 1 - ratio(v, a);

function normalRow(
  { stat, name, value, text, spoken = text, average, lowerIsBetter, share = ratio }: Stat,
  averageOf: string,
): NormalRow {
  const a = average.n;
  // "Below average" would sound bad for a goalie's goals against, so his says fewer or more goals.
  const side =
    value === a
      ? 'at average'
      : lowerIsBetter
        ? `${value > a ? 'more' : 'fewer'} goals than his average`
        : `${value > a ? 'above' : 'below'} average`;
  // Rounded first, so a bar never reads "2.0×" past a full track that 2× fills exactly.
  const times = share === ratio && a > 0 ? (value / a).toFixed(1) : null;
  const multiple = times !== null && Number(times) > 2 ? times : null;
  return {
    stat,
    value: text,
    delta: signedDelta(value - a, average.format),
    multiple: multiple === null ? null : `${multiple}\u00D7`,
    share: share(value, a),
    better: lowerIsBetter ? value <= a : value >= a,
    label: `${name} ${spoken}, ${averageOf} average ${average.spoken ?? average.text}, ${side}${multiple === null ? '' : `, ${multiple} times his average`}`,
  };
}

const count = (stat: string, name: string, value: number, average: Shown): Stat => ({
  stat,
  name,
  value,
  text: String(value),
  average,
});

function normalStats(line: LineStats, season: SeasonStatsEntry): Stat[] | null {
  if (line.kind === 'hockey_skater' && season.kind === 'hockey_skater') {
    const g = line.stats;
    const s = season.stats;
    const per = (n: number) => n / s.gamesPlayed;
    return [
      count('G', 'Goals', g.goals, decimals(2)(per(s.goals))),
      count('A', 'Assists', g.assists, decimals(2)(per(s.assists))),
      count('SOG', 'Shots on goal', g.shots, decimals(1)(per(s.shots))),
      {
        stat: 'TOI',
        name: 'Time on ice',
        value: g.toiSeconds,
        text: toi(g.toiSeconds),
        spoken: spokenToi(g.toiSeconds),
        average: minutes(s.toiPerGameSeconds),
      },
    ];
  }
  if (line.kind === 'hockey_goalie' && season.kind === 'hockey_goalie') {
    const g = line.stats;
    const s = season.stats;
    // SV, SV%, GA: the order of his Today tiles and the box score.
    return [
      count('SV', 'Saves', g.saves, decimals(1)(s.saves / s.gamesPlayed)),
      ...(g.savePct !== null && s.savePct !== undefined
        ? [
            {
              stat: 'SV%',
              name: 'Save percentage',
              // As shown, so ".938" against ".915" is "+.023".
              value: Number(g.savePct.toFixed(3)),
              text: savePct(g.savePct),
              average: percent(s.savePct),
              share: savePctShare,
            },
          ]
        : []),
      // GAA is per 60 minutes, the average fans know; the Season card shows the same number.
      {
        ...count('GA', 'Goals against', g.goalsAgainst, decimals(2)(s.goalsAgainstAverage)),
        lowerIsBetter: true,
        share: mirrored,
      },
    ];
  }
  if (line.kind === 'basketball_player' && season.kind === 'basketball_player') {
    const g = line.stats;
    const s = season.stats;
    // D-043: ESPN's season rows are totals; per game is what ESPN's own avg* fields show.
    const per = (n: number) => decimals(1)(season.basis === 'totals' ? n / s.gamesPlayed : n);
    return [
      count('PTS', 'Points', g.points, per(s.points)),
      count('REB', 'Rebounds', g.rebounds, per(s.rebounds)),
      count('AST', 'Assists', g.assists, per(s.assists)),
      count('MIN', 'Minutes', g.minutes, per(s.minutes)),
    ];
  }
  return null;
}

// The last game's numbers against his season of the same type ("vs 2025–26 avg"), a playoff game's against his
// regular season until his playoffs count (countsAsPlayoffs); null (the plain tiles) for a DNP, no such season entry,
// one of another kind or season, or a season without games.
export function normalRows(
  entry: GameLogEntry,
  seasons: SeasonStatsEntry[],
): { heading: string; rows: NormalRow[] } | null {
  if (entry.type !== 'line') return null;
  const inPlayoffs = entry.game.seasonType === 'POST';
  const ofKind = seasons.filter((s) => s.kind === entry.line.kind);
  const season = inPlayoffs
    ? (ofKind.find(countsAsPlayoffs) ?? ofKind.find((s) => s.seasonType === 'REG'))
    : ofKind.find((s) => s.seasonType === entry.game.seasonType);
  // The API sends only the current season, which last spring's game isn't part of early in a new one.
  if (!season || season.stats.gamesPlayed === 0 || season.season !== seasonOf(entry.game.gameDate))
    return null;
  const stats = normalStats(entry.line, season);
  if (!stats) return null;
  const heading =
    season.seasonType === 'REG' && !inPlayoffs
      ? `vs ${season.season.replace('-', '–')} avg`
      : `vs ${SEASON_TYPES[season.seasonType]} avg`;
  const averageOf =
    inPlayoffs && season.seasonType === 'REG' ? 'regular-season' : AVERAGES[season.seasonType];
  return { heading, rows: stats.map((s) => normalRow(s, averageOf)) };
}

// What the rows leave out, in one muted line under them, with its spoken form. The value leads "+1 +/−",
// as in "2 G", so the two signs never touch. A goalie's decision leads every time: without "No decision"
// a won game's W tag would read as his win.
export function normalNote(line: LineStats): { text: string; label: string } | null {
  switch (line.kind) {
    case 'hockey_skater': {
      const pm = plusMinus(line.stats.plusMinus);
      return { text: `${pm} ${PLUS_MINUS}`, label: `Plus/minus ${pm}` };
    }
    case 'hockey_goalie': {
      const { decision, shotsAgainst, toiSeconds } = line.stats;
      return {
        text: `${decision === null ? 'No decision' : `DEC ${decision}`} · SA ${shotsAgainst} · TOI ${toi(toiSeconds)}`,
        label: `${decision === null ? 'No decision' : `Decision ${DECISIONS[decision]}`}, shots against ${shotsAgainst}, time on ice ${spokenToi(toiSeconds)}`,
      };
    }
    case 'basketball_player': {
      const text = shootingLine(line);
      const s = line.stats;
      return text === null
        ? null
        : {
            text,
            label: `Field goals ${s.fgMade} of ${s.fgAttempted}, three-pointers ${s.threeMade} of ${s.threeAttempted}, free throws ${s.ftMade} of ${s.ftAttempted}`,
          };
    }
  }
}

// The track's width beside the label, value and average columns (they grow with the font); under
// layout.normalTrackMin the track takes a line of its own.
export const normalTrack = (width: number, fontScale: number): number =>
  Math.max(
    0,
    Math.floor(
      width -
        (layout.normalLabel + layout.normalValue + layout.normalAverage) * Math.max(1, fontScale) -
        3 * space.sm,
    ),
  );
