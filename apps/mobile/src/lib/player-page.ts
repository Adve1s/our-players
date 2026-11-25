import {
  countryName,
  type GameLogEntry,
  type PlayerResponse,
  type SeasonStatsEntry,
  savePct,
  toi,
} from '@our-players/shared';
import { monthDay, plusMinus, statusLabel } from './format';
import { positionName } from './players';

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
        ['+/-', plusMinus(s.plusMinus)],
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

export type Fact = Cell & { tag?: string };

// Born names the country; Nationality shows only when Born doesn't already say it (an override, or no
// birth country), and the hero's flag chip carries the code.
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
    nationality === null
      ? null
      : {
          label: 'Nationality',
          value: countryName(nationality),
          ...(p.nationalitySource === 'override' ? { tag: 'override' } : {}),
        },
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
