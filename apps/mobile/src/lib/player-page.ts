import {
  countryName,
  type GameLogEntry,
  type LineStats,
  type PlayerResponse,
  type SeasonStatsEntry,
  savePct,
  toi,
} from '@our-players/shared';
import { layout, space } from '../tokens';
import { monthDay, PLUS_MINUS, plusMinus, statusLabel } from './format';
import { positionName } from './players';
import { shootingLine } from './stat-table';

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
        ['MIN', avg(s.minutes)],
        ['PTS', avg(s.points)],
        ['REB', avg(s.rebounds)],
        ['AST', avg(s.assists)],
        ['FG%', share(s.fgPct)],
        ['3P%', share(s.threePct)],
        ['FT%', share(s.ftPct)],
      ]);
    }
  }
}

const SEASON_TYPES = { PRE: 'Preseason', REG: 'Regular season', POST: 'Playoffs' } as const;

// Data keeps "2025-26"; the heading shows a range with an en dash, like the scores.
export const seasonHeading = (entry: SeasonStatsEntry): string =>
  `${SEASON_TYPES[entry.seasonType]} ${entry.season.replace('-', '–')}`;

// Both YYYY-MM-DD, so the month-day parts compare as strings.
export function age(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

// "#17 Right wing, Penguins"; a free agent is just "#90 Goalie".
export function playerRole(p: PlayerResponse): string {
  const head = [
    p.jersey === null ? null : `#${p.jersey}`,
    p.position && positionName(p.league, p.position),
  ]
    .filter((part) => part !== null)
    .join(' ');
  return [head, p.team?.name ?? ''].filter((part) => part !== '').join(', ');
}

export type Fact = Cell;

// Born names the country; National team (the sporting nationality) shows only when Born doesn't already
// say it (an override, or no birth country), and the hero's flag chip carries the code.
export function factCells(p: PlayerResponse, today: string): Fact[] {
  const born = [p.birthCity, p.birthCountry && countryName(p.birthCountry)]
    .filter((part) => part !== null)
    .join(', ');
  const nationality =
    p.nationality === null ||
    (p.nationality === p.birthCountry && p.nationalitySource !== 'override')
      ? null
      : p.nationality;
  const cells: (Fact | null)[] = [
    p.birthDate === null ? null : { label: 'Age', value: String(age(p.birthDate, today)) },
    born === '' ? null : { label: 'Born', value: born },
    nationality === null ? null : { label: 'National team', value: countryName(nationality) },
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
  const extra = game.endedIn === 'OT' || game.endedIn === 'SO' ? ` ${game.endedIn}` : '';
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
export const settled = ({ status, away, home }: Sided['game']): boolean =>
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
// average sits at the middle of every track. `better` is at or above it (at or under it for GA).
export type NormalRow = {
  stat: string;
  value: string;
  average: string;
  share: number;
  better: boolean;
  label: string;
};

// The average as shown and the number it's compared with, so "21" against "21.0" is never "below".
type Shown = { text: string; n: number };
const decimals =
  (digits: number) =>
  (avg: number): Shown => ({
    text: avg.toFixed(digits),
    n: Number(avg.toFixed(digits)),
  });
const minutes = (avg: number): Shown => ({ text: toi(Math.round(avg)), n: Math.round(avg) });
const percent = (avg: number): Shown => ({ text: savePct(avg), n: Number(avg.toFixed(3)) });

type Stat = {
  stat: string;
  name: string;
  value: number;
  text: string;
  average: Shown;
  lowerIsBetter?: boolean;
  share?: (value: number, average: number) => number;
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));

const ratio = (v: number, a: number) => (a === 0 ? (v > 0 ? 1 : 0.5) : clamp(v / (2 * a)));
// Save percentages sit close together, so their track runs from his average (middle) to 1.000 (full).
const savePctShare = (v: number, a: number) =>
  a === 1 ? (v === 1 ? 0.5 : 0) : clamp(0.5 + (v - a) / (2 * (1 - a)));

function normalRow({
  stat,
  name,
  value,
  text,
  average,
  lowerIsBetter,
  share = ratio,
}: Stat): NormalRow {
  const a = average.n;
  const side = value === a ? 'at' : value > a ? 'above' : 'below';
  return {
    stat,
    value: text,
    average: average.text,
    share: share(value, a),
    better: lowerIsBetter ? value <= a : value >= a,
    label: `${name} ${text}, season average ${average.text}, ${side} average`,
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
        average: minutes(s.toiPerGameSeconds),
      },
    ];
  }
  if (line.kind === 'hockey_goalie' && season.kind === 'hockey_goalie') {
    const g = line.stats;
    const s = season.stats;
    const stats: Stat[] = [
      count('SV', 'Saves', g.saves, decimals(1)(s.saves / s.gamesPlayed)),
      // GAA is per 60 minutes, the average fans know; the Season card shows the same number.
      {
        ...count('GA', 'Goals against', g.goalsAgainst, decimals(2)(s.goalsAgainstAverage)),
        lowerIsBetter: true,
      },
    ];
    if (g.savePct !== null && s.savePct !== undefined) {
      stats.push({
        stat: 'SV%',
        name: 'Save percentage',
        value: g.savePct,
        text: savePct(g.savePct),
        average: percent(s.savePct),
        share: savePctShare,
      });
    }
    return stats;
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

// The last game's numbers against his season of the same type ("2025–26 avg"); null (the plain tiles)
// for a DNP, no such season entry, one of another kind, or a season without games.
export function normalRows(
  entry: GameLogEntry,
  seasons: SeasonStatsEntry[],
): { heading: string; rows: NormalRow[] } | null {
  if (entry.type !== 'line') return null;
  const season = seasons.find(
    (s) => s.seasonType === entry.game.seasonType && s.kind === entry.line.kind,
  );
  if (!season || season.stats.gamesPlayed === 0) return null;
  const stats = normalStats(entry.line, season);
  if (!stats) return null;
  const heading =
    season.seasonType === 'REG'
      ? `${season.season.replace('-', '–')} avg`
      : `${SEASON_TYPES[season.seasonType]} avg`;
  return { heading, rows: stats.map(normalRow) };
}

const DECISION_WORDS = { W: 'win', L: 'loss', OTL: 'overtime loss' } as const;

// What the rows leave out, in one muted line under them, with its spoken form.
export function normalNote(line: LineStats): { text: string; label: string } | null {
  switch (line.kind) {
    case 'hockey_skater': {
      const pm = plusMinus(line.stats.plusMinus);
      return { text: `${PLUS_MINUS} ${pm}`, label: `Plus/minus ${pm}` };
    }
    case 'hockey_goalie': {
      const { decision, toiSeconds } = line.stats;
      const time = toi(toiSeconds);
      return decision === null
        ? { text: `TOI ${time}`, label: `Time on ice ${time}` }
        : {
            text: `DEC ${decision} · TOI ${time}`,
            label: `Decision ${DECISION_WORDS[decision]}, time on ice ${time}`,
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
