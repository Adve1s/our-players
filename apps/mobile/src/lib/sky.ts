import type { DayGameResponse } from '@our-players/shared';

// The hour a game began where the fan lives, as a number: 1.5 is 01:30.
export function localHour(iso: string, timeZone?: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(new Date(iso));
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return part('hour') + part('minute') / 60;
}

export type Tone = 'day' | 'night';
// Not astronomy: the same sky all year, so a game at 19:00 always hangs in the dark.
export const toneAt = (hour: number): Tone => (hour >= 18 || hour < 7 ? 'night' : 'day');

// Hours since noon, so an evening comes before the small hours after it.
export const sinceNoon = (hour: number): number => (hour + 12) % 24;

export type Hour<T> = { start: string; hour: number; items: T[] };

// A night's things by the time they began, the latest first: going down the page goes back in time.
export function byHour<T>(
  items: readonly T[],
  startOf: (t: T) => string,
  timeZone?: string,
): Hour<T>[] {
  const hours = new Map<string, Hour<T>>();
  for (const item of items) {
    const start = startOf(item);
    const known = hours.get(start);
    if (known) known.items.push(item);
    else hours.set(start, { start, hour: localHour(start, timeZone), items: [item] });
  }
  return [...hours.values()].sort((a, b) => b.start.localeCompare(a.start));
}

// The part of the day a panorama shows, in hours since noon: seven to seven, wider when a game falls outside it.
export function span(hours: readonly number[]): { from: number; to: number } {
  const at = hours.map(sinceNoon);
  return {
    from: Math.floor(Math.min(7, ...at.map((h) => h - 0.5))),
    to: Math.ceil(Math.max(19, ...at.map((h) => h + 0.5))),
  };
}

export type Placed<T> = { item: T; x: number; lane: number; left: boolean };

// Labels of `width` beside stars at `x`, in as few lanes as keep them apart. Past two thirds of the sky a label
// hangs on the star's left, or it would run out of the window. null: more than `lanes` would be needed.
export function lanes<T>(
  items: readonly { item: T; x: number }[],
  width: number,
  room: number,
  most: number,
): Placed<T>[] | null {
  const taken: [number, number][][] = [];
  const placed: Placed<T>[] = [];
  for (const { item, x } of [...items].sort((a, b) => a.x - b.x)) {
    const left = x + width > room;
    const from = left ? x - width : x - 24;
    const to = left ? x + 24 : x + width;
    let lane = taken.findIndex((spans) => spans.every(([a, b]) => to <= a || from >= b));
    if (lane < 0) {
      lane = taken.length;
      taken.push([]);
    }
    if (lane >= most) return null;
    taken[lane]?.push([from, to]);
    placed.push({ item, x, lane, left });
  }
  return placed;
}

// A label hangs under its star, to one side. Where the line to the next star would run down through it, it hangs on
// the other side, if there is room for `width` between `edge` and the star and no line comes up from there.
export const untangle = <T>(
  placed: readonly Placed<T>[],
  width: number,
  edge: number,
): Placed<T>[] =>
  placed.map((p, i) => {
    const next = placed[i + 1];
    const before = placed[i - 1];
    if (!next || joins(p, next) || (before && before.lane > p.lane)) return p;
    const from = p.x - width;
    const free = placed.every(
      (o) => o === p || o.lane !== p.lane || o.x > p.x || o.x + (o.left ? 24 : width) <= from,
    );
    return from >= edge && free ? { ...p, left: true } : p;
  });

// Whether a line from one star to the next (always further right) keeps clear of both their labels.
export const joins = <T>(a: Placed<T>, b: Placed<T>): boolean =>
  b.x - a.x < 30 || !((b.lane > a.lane && !a.left) || (b.lane < a.lane && b.left));

export const startOf = (h: { game: Pick<DayGameResponse, 'startTimeUtc'> }): string =>
  h.game.startTimeUtc;
