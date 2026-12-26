import {
  addDays,
  type DayGameResponse,
  dnpText,
  finalLabel,
  type GameStatus,
  gameDateSchema,
  type League,
  type LineStats,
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
// dayLabel's (v1 is English-only, owner); only the 12/24 h clock follows the device. Given `now` (a day
// under a "Tonight" eyebrow), a start within a day of it is bare too: "Tonight" over "Wed 01:00" read
// as a contradiction, and a late start still waiting is no further off.
export function startTime(
  iso: string,
  gameDate: string,
  locale?: string,
  timeZone?: string,
  now?: number,
): string {
  const at = new Date(iso);
  const time = clockTime(at, locale, timeZone);
  const day = localDate(at, timeZone);
  if (day === gameDate || (now !== undefined && Math.abs(at.getTime() - now) < 86_400_000))
    return time;
  return `${abbr(WEEKDAYS, utc(day).getUTCDay())} ${time}`;
}

// No-break spaces inside the time, so a forced wrap falls after startTime's weekday, never before "PM".
const clockTime = (at: Date, locale?: string, timeZone?: string): string =>
  new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(at).replace(/ /g, ' ');

const WEEKDAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const MONTHS =
  'January February March April May June July August September October November December'.split(
    ' ',
  );
const full = (names: string[], i: number) => names[i] ?? '';
// A start said aloud: its local weekday in full and the clock ("Wednesday 01:00"), even on the game day itself.
export function spokenStart(iso: string, locale?: string, timeZone?: string): string {
  const at = new Date(iso);
  return `${full(WEEKDAYS, utc(localDate(at, timeZone)).getUTCDay())} ${clockTime(at, locale, timeZone)}`;
}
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

// Calendar days from one date to another, below 0 when `to` is earlier. UTC days are all 24 h, so DST never shifts it.
export const daysBetween = (from: string, to: string): number =>
  (utc(to).getTime() - utc(from).getTime()) / 86_400_000;

// Parses the date once, not once a day as `addDays` would: the dock asks on every render.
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
  const to = addDays(date, next ? 1 : -1);
  const label = `${stripTopLabel(to)} ${utc(to).getUTCDate()}`;
  return next ? `${label} \u203a` : `\u2039 ${label}`;
}

const STEPS: Record<string, number> = { ArrowLeft: -1, decrement: -1, ArrowRight: 1, increment: 1 };

// The calendar day an arrow key (web) or a screen reader's adjust gesture (native) moves the strip to.
export function stripStep(date: string, key: string): string | null {
  const step = STEPS[key];
  return step === undefined ? null : addDays(date, step);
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
  now?: number,
): string {
  switch (game.status) {
    case 'FINAL':
      return finalLabel(game.endedIn);
    case 'LIVE':
      return 'Live';
    case 'SCHEDULED':
      return startTime(game.startTimeUtc, game.gameDate, locale, timeZone, now);
    case 'POSTPONED':
      return 'Postponed';
    case 'CANCELLED':
      return 'Cancelled';
  }
}

// The period a game ran past regulation into, if it did.
export const extraTime = (endedIn: DayGameResponse['endedIn']): 'OT' | 'SO' | null =>
  endedIn === 'OT' || endedIn === 'SO' ? endedIn : null;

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

// The text for a row without a stat line; a line shows its numbers instead.
export function rowText(row: PlayerRow, status: GameStatus): string | undefined {
  switch (row.type) {
    case 'line':
      return undefined;
    case 'dnp':
      return dnpText(row.reason);
    case 'not-in-lineup':
      return 'Not in lineup';
    case 'upcoming':
      return upcomingText(status);
  }
}

// A box score's text row: under the box's "Did not play" heading a DNP row gives only why, and nothing when
// there is none (a dressed backup goalie), which "No reason given" made read as missing data. Today keeps "DNP — …".
export function boxNote(row: PlayerRow, status: GameStatus): string | undefined {
  if (row.type !== 'dnp') return rowText(row, status);
  return row.reason === null ? undefined : sentenceCase(row.reason);
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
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
        count(s.goals, 'goal'),
        count(s.assists, 'assist'),
        pm > 0 ? `plus ${pm}` : pm < 0 ? `minus ${-pm}` : 'plus-minus 0',
        `${count(s.shots, 'shot')} on goal`,
        spokenToi(s.toiSeconds),
      ];
    }
    case 'hockey_goalie': {
      const s = line.stats;
      return [
        `${count(s.saves, 'save')} on ${count(s.shotsAgainst, 'shot')}`,
        s.savePct === null ? null : `save percentage ${savePct(s.savePct)}`,
        `${count(s.goalsAgainst, 'goal')} against`,
        s.decision === null ? null : DECISIONS[s.decision],
      ];
    }
    case 'basketball_player': {
      const s = line.stats;
      return [
        count(s.points, 'point'),
        count(s.rebounds, 'rebound'),
        count(s.assists, 'assist'),
        count(s.minutes, 'minute'),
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
  if (row.type === 'upcoming' && status === 'SCHEDULED') return null;
  return rowText(row, status) ?? null;
}

const EYEBROWS: Record<number, string> = { [-1]: 'Last night', 0: 'Tonight', 1: 'Tomorrow' };

// today is the game day Today counts from (lib/tonight tenseDay), so "last night" is the day before it.
export function dayEyebrow(gameDate: string, today: string): string | null {
  return EYEBROWS[daysBetween(today, gameDate)] ?? null;
}

// How far the day is from tonight, for the days without a word of their own: the newest night can be two or
// three days back over a holiday, and its date alone doesn't say so.
export function dayDistance(gameDate: string, today: string): string {
  const days = daysBetween(today, gameDate);
  const named = EYEBROWS[days];
  if (named) return named;
  const past = days < 0;
  const n = Math.abs(days);
  const [count, unit] =
    n < 14
      ? [n, past ? 'night' : 'day']
      : n < 60
        ? [Math.round(n / 7), 'week']
        : [Math.round(n / 30.4), 'month'];
  return past ? `${count} ${unit}s ago` : `In ${count} ${unit}s`;
}

// One line in a box score's name column; NHL already sends some first names as "B.".
export function shortName(first: string, last: string): string {
  const initial = [...first][0];
  if (initial === undefined) return last;
  return `${first.endsWith('.') ? first : `${initial}.`} ${last}`;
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
