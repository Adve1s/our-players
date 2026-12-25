// YYYY-MM-DD in a time zone (the device's when none is given).
export function localDate(at: Date, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

// The league's schedule date for "now" (CLAUDE.md rule 8). The last US games are on the West Coast,
// so the Pacific date stays on last night's game day until every game of it has ended.
export const usGameDay = (now: Date): string => localDate(now, 'America/Los_Angeles');

// YYYY-MM-DD plus n calendar days; UTC midnight, so no DST shift.
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
