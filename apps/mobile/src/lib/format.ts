import {
  type DayGameResponse,
  dnpText,
  finalLabel,
  type GameStatus,
  gameDateSchema,
  type League,
  type LineStats,
  lineText,
  localDate,
  type MetaResponse,
  type PlayerRow,
  type PublicId,
  publicIdSchema,
  savePct,
  sentenceCase,
  signed,
  upcomingText,
} from '@our-players/shared';

// No locale or zone passed: the device decides both. timeStyle, not hour: 'numeric', keeps the
// locale's own pattern (en-GB "04:00", en-US "9:00 PM"). A night stays on its US game day (owner),
// so a start on another local date gets the local weekday: "Sat 04:00". The weekday is English like
// dayLabel's (v1 is English-only, owner); only the 12/24 h clock follows the device.
export function startTime(
  iso: string,
  gameDate: string,
  locale?: string,
  timeZone?: string,
): string {
  const at = new Date(iso);
  const time = clockTime(at, locale, timeZone);
  const day = localDate(at, timeZone);
  if (day === gameDate) return time;
  return `${abbr(WEEKDAYS, utc(day).getUTCDay())} ${time}`;
}

// No-break spaces inside the time, so a forced wrap falls after startTime's weekday, never before "PM".
export const clockTime = (at: Date, locale?: string, timeZone?: string): string =>
  new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(at).replace(/ /g, ' ');

const WEEKDAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const MONTHS =
  'January February March April May June July August September October November December'.split(
    ' ',
  );
const full = (names: string[], i: number) => names[i] ?? '';
const abbr = (names: string[], i: number) => full(names, i).slice(0, 3);
const utc = (date: string) => new Date(`${date}T00:00:00Z`);

// Without Intl, so neither Hermes' locale data nor the device's zone can shift the calendar day.
export function dayLabel(date: string): string {
  return `${abbr(WEEKDAYS, utc(date).getUTCDay())}, ${monthDay(date)}`;
}

export function monthDay(date: string): string {
  const d = utc(date);
  return `${abbr(MONTHS, d.getUTCMonth())} ${d.getUTCDate()}`;
}

// A no-break space ties the day number to its month, so a wrapped title never strands the number.
export function dayTitle(date: string): string {
  const d = utc(date);
  return `${full(WEEKDAYS, d.getUTCDay())}, ${full(MONTHS, d.getUTCMonth())}\u00a0${d.getUTCDate()}`;
}

// UTC days are all 24 h, so stepping by a day's milliseconds never skips or repeats one at DST.
export function stripDays(date: string, span = 14): string[] {
  const start = utc(date).getTime();
  return Array.from({ length: 2 * span + 1 }, (_, i) =>
    new Date(start + (i - span) * 86_400_000).toISOString().slice(0, 10),
  );
}

// A strip day's top line: its weekday, or on the 1st its short month, so a strip crossing into a new
// month says so (the dock is the only date left on a scrolled page).
export function stripTopLabel(date: string): string {
  const d = utc(date);
  return d.getUTCDate() === 1 ? abbr(MONTHS, d.getUTCMonth()) : abbr(WEEKDAYS, d.getUTCDay());
}

// Where a held day swipe lands, in the strip it uncovers: the next day on the right ("Tue 17 ›"),
// the previous on the left ("‹ Sun 15"), with the dock's top line.
export function swipePeek(date: string, key: 'increment' | 'decrement'): string {
  const next = key === 'increment';
  const to = new Date(utc(date).getTime() + (next ? 1 : -1) * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const label = `${stripTopLabel(to)} ${utc(to).getUTCDate()}`;
  return next ? `${label} \u203a` : `\u2039 ${label}`;
}

const STEPS: Record<string, number> = { ArrowLeft: -1, decrement: -1, ArrowRight: 1, increment: 1 };

// The calendar day an arrow key (web) or a screen reader's adjust gesture (native) moves the strip to.
export function stripStep(date: string, key: string): string | null {
  const step = STEPS[key];
  if (step === undefined) return null;
  return new Date(utc(date).getTime() + step * 86_400_000).toISOString().slice(0, 10);
}

// A day's width in the strip: the view split into the most whole days of at least `min`, an odd
// number so the centred day leaves whole days on both sides and no half-cut day at either edge.
export function stripCell(view: number, min: number): number {
  const fit = Math.floor(view / min);
  return view / Math.max(1, fit % 2 === 0 ? fit - 1 : fit);
}

// Where the day strip starts scrolled before anything is measured: the middle of `count` equal items
// centred in the view, so the first paint already shows the right week.
export function stripOffset(view: number, item: number, count: number): number {
  return Math.max(0, (count * item) / 2 - view / 2);
}

export function statusLabel(
  game: Pick<DayGameResponse, 'status' | 'endedIn' | 'startTimeUtc' | 'gameDate'>,
  locale?: string,
  timeZone?: string,
): string {
  switch (game.status) {
    case 'FINAL':
      return finalLabel(game.endedIn);
    case 'LIVE':
      return 'Live';
    case 'SCHEDULED':
      return startTime(game.startTimeUtc, game.gameDate, locale, timeZone);
    case 'POSTPONED':
      return 'Postponed';
    case 'CANCELLED':
      return 'Cancelled';
  }
}

// Shared's signed() with a minus sign (U+2212), as wide as "+", so a column of +/- lines up; screen
// readers say "minus" for it, and the row labels spell the number out anyway.
export const plusMinus = (n: number): string => signed(n).replace('-', '\u2212');
// Its label with the same minus sign, so the header doesn't show a hyphen over "\u22123".
export const PLUS_MINUS = '+/\u2212';

export function scoreText({ away, home }: Pick<DayGameResponse, 'away' | 'home'>): string {
  return away.score === null || home.score === null
    ? `${away.abbrev} @ ${home.abbrev}`
    : `${away.abbrev} ${away.score}–${home.score} ${home.abbrev}`;
}

export function rowText(row: PlayerRow, status: GameStatus): string[] {
  switch (row.type) {
    case 'line':
      return lineText(row.line);
    case 'dnp':
      return [dnpText(row.reason)];
    case 'not-in-lineup':
      return ['Not in lineup'];
    case 'upcoming':
      return [upcomingText(status)];
  }
}

// A box score's text row: under the box's "Did not play" heading a DNP row gives only why, and nothing when
// there is none (a dressed backup goalie), which "No reason given" made read as missing data. Today keeps "DNP — …".
export function boxNote(row: PlayerRow, status: GameStatus): string | undefined {
  if (row.type !== 'dnp') return rowText(row, status)[0];
  return row.reason === null ? undefined : sentenceCase(row.reason);
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Each stat's word, one and many: words where you read (the headline tiles, previews, the player page),
// codes where you scan tables. The row labels say the same words (lineParts), so seen and heard agree.
const WORDS: Record<string, readonly [string, string]> = {
  PTS: ['point', 'points'],
  REB: ['rebound', 'rebounds'],
  AST: ['assist', 'assists'],
  MIN: ['minute', 'minutes'],
  G: ['goal', 'goals'],
  A: ['assist', 'assists'],
  SOG: ['shot', 'shots'],
  SV: ['save', 'saves'],
  GP: ['game', 'games'],
  W: ['win', 'wins'],
  L: ['loss', 'losses'],
  OTL: ['OT loss', 'OT losses'],
  SO: ['shutout', 'shutouts'],
  TOI: ['ice time', 'ice time'],
  'TOI/GP': ['avg ice time', 'avg ice time'],
  'SV/SA': ['saves', 'saves'],
  'SV%': ['save %', 'save %'],
  GA: ['allowed', 'allowed'],
  GAA: ['avg allowed', 'avg allowed'],
  DEC: ['decision', 'decision'],
};

// One only for a count of exactly 1 ("1.0 points" stays plural); +/− and FG%/3P%/FT% keep their codes.
export function statWord(key: string, value: string | number): string {
  const word = WORDS[key];
  if (word === undefined) return key;
  return String(value) === '1' ? word[0] : word[1];
}
const say = (n: number, key: string) => `${n} ${statWord(key, n)}`;

export const DECISIONS = { W: 'win', L: 'loss', OTL: 'overtime loss' } as const;

// "17 minutes 5 seconds" ("65 minutes" on the minute): screen readers say "17:05" as a clock time.
export const spokenToi = (seconds: number): string => {
  const rest = seconds % 60;
  return `${count(Math.floor(seconds / 60), 'minute')}${rest === 0 ? '' : ` ${count(rest, 'second')}`}`;
};

// Screen readers can't say "SOG" or "+2", so the label spells the card out.
function lineParts(line: LineStats): (string | null)[] {
  switch (line.kind) {
    case 'hockey_skater': {
      const s = line.stats;
      const pm = s.plusMinus;
      return [
        say(s.goals, 'G'),
        say(s.assists, 'A'),
        pm > 0 ? `plus ${pm}` : pm < 0 ? `minus ${-pm}` : 'plus-minus 0',
        `${say(s.shots, 'SOG')} on goal`,
        spokenToi(s.toiSeconds),
      ];
    }
    case 'hockey_goalie': {
      const s = line.stats;
      return [
        `${say(s.saves, 'SV')} on ${say(s.shotsAgainst, 'SOG')}`,
        s.savePct === null ? null : `save percentage ${savePct(s.savePct)}`,
        `${say(s.goalsAgainst, 'G')} against`,
        s.decision === null ? null : DECISIONS[s.decision],
      ];
    }
    case 'basketball_player': {
      const s = line.stats;
      return [
        say(s.points, 'PTS'),
        say(s.rebounds, 'REB'),
        say(s.assists, 'AST'),
        say(s.minutes, 'MIN'),
        `field goals ${s.fgMade} of ${s.fgAttempted}`,
        `three-pointers ${s.threeMade} of ${s.threeAttempted}`,
        `free throws ${s.ftMade} of ${s.ftAttempted}`,
      ];
    }
  }
}

function rowParts(row: PlayerRow, status: GameStatus): (string | null)[] {
  switch (row.type) {
    case 'line':
      return lineParts(row.line);
    case 'dnp':
      return ['did not play', row.reason === null ? null : sentenceCase(row.reason)];
    case 'not-in-lineup':
      return ['not in lineup'];
    case 'upcoming':
      return [upcomingText(status).toLowerCase()];
  }
}

// The text under a row's name: a line shows tiles instead, and a scheduled game's plate already says it hasn't started.
export function rowNote(row: PlayerRow, status: GameStatus): string | null {
  if (row.type === 'line' || (row.type === 'upcoming' && status === 'SCHEDULED')) return null;
  return rowText(row, status)[0] ?? null;
}

const EYEBROWS: Record<number, string> = { [-1]: 'Last night', 0: 'Tonight', 1: 'Tomorrow' };

// today is the device's local date; a game day is a US date, so "last night" is the day before it.
export function dayEyebrow(gameDate: string, today: string): string | null {
  const days = Math.round((utc(gameDate).getTime() - utc(today).getTime()) / 86_400_000);
  return EYEBROWS[days] ?? null;
}

// One line in a box score's name column; NHL already sends some first names as "B.".
export function shortName(first: string, last: string): string {
  const initial = [...first][0];
  if (initial === undefined) return last;
  return `${first.endsWith('.') ? first : `${initial}.`} ${last}`;
}

// "E. Gudbranson" until it would be cut (need: its measured width, room: the column's), then the surname,
// unless a teammate in the table shares it (shared): two "Lindholm"s can't be told apart, so it ellipsizes.
export function boxName(
  first: string,
  last: string,
  need: number | null,
  room: number | null,
  shared = false,
): string {
  return !shared && need !== null && room !== null && need > room ? last : shortName(first, last);
}

// The surnames more than one player in a team's box has.
export function sharedSurnames(players: readonly { lastName: string }[]): Set<string> {
  const seen = new Set<string>();
  const shared = new Set<string>();
  for (const { lastName } of players) (seen.has(lastName) ? shared : seen).add(lastName);
  return shared;
}

// The Latest cell's name: the words it shows ("Latest" over the date) in both directions, so voice
// control finds it; back points from a later day, forward from an earlier one.
export function pillLabel(shown: string, latest: string): { text: string; back: boolean } {
  return { text: `Latest: ${dayLabel(latest)}`, back: shown > latest };
}

export function rowLabel(
  row: PlayerRow,
  status: GameStatus,
  team: string,
  favorite = false,
): string {
  return [
    `${row.player.firstName} ${row.player.lastName}`,
    favorite ? 'favorite' : null,
    team,
    ...rowParts(row, status),
  ]
    .filter((part) => part !== null)
    .join(', ');
}

export function latestDate(meta: MetaResponse, leagues: readonly League[]): string | null {
  return meta.leagues
    .filter((l) => leagues.includes(l.league))
    .reduce<string | null>(
      (latest, { latestGameDate: d }) =>
        d !== null && (latest === null || d > latest) ? d : latest,
      null,
    );
}

// A repeated `?date=` arrives as an array; anything but one valid YYYY-MM-DD means the latest day.
export function dateParam(raw: string | string[] | undefined): string | null {
  return typeof raw === 'string' && gameDateSchema.safeParse(raw).success ? raw : null;
}

// Likewise for `?id=`: anything but one valid public ID is no page.
export const pageId = (raw: string | string[] | undefined): PublicId | null =>
  typeof raw === 'string' && publicIdSchema.safeParse(raw).success ? raw : null;

// The URL param for a stepped-to day: none on the latest, or the screen would stay pinned to it after the
// latest moves on (and Latest, disabled on that day, couldn't unpin it).
export function dateParamFor(day: string, latest: string | null): string | undefined {
  return day === latest ? undefined : day;
}

// Other games' groups: a header per league only when both leagues are listed, in first-seen order.
export function leagueGroups<G extends { league: League }>(
  games: readonly G[],
): { league: League | null; games: G[] }[] {
  const leagues = [...new Set(games.map((g) => g.league))];
  if (leagues.length <= 1) return games.length === 0 ? [] : [{ league: null, games: [...games] }];
  return leagues.map((league) => ({ league, games: games.filter((g) => g.league === league) }));
}
