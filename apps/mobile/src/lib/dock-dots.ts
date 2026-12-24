import type { DayResponse } from '@our-players/shared';

// A day holds the viewer's players when any game has a row for one: a line, DNP, not in lineup or
// upcoming (the API leaves hidden players out). Not loaded counts as none.
export function hasOurPlayers(day: DayResponse | undefined): boolean {
  return day?.games.some((g) => g.rows.length > 0) ?? false;
}

// What a dock day's spoken label adds: "played" once any of them has a result (a line, DNP or not in
// lineup), "play" while all are still to come.
export function ourPlayersSuffix(day: DayResponse | undefined): string {
  if (!day || !hasOurPlayers(day)) return '';
  const played = day.games.some((g) => g.rows.some((r) => r.type !== 'upcoming'));
  return played ? ', your players played' : ', your players play';
}

// The strip days in view at scroll `offset`: those whose middle is inside the `width` (at rest,
// the whole days the strip shows).
// shortcut: assumes every cell is `cell` wide, measure the cells if large fonts ever widen them past it.
export function visibleDays(days: string[], offset: number, cell: number, width: number): string[] {
  return days.filter((_, i) => {
    const middle = (i + 0.5) * cell - offset;
    return middle >= 0 && middle <= width;
  });
}

// The whole strip in the order to load it: the days in view, then the rest by how far they are from them.
export function nearestFirst(days: string[], inView: string[]): string[] {
  const first = days.indexOf(inView[0] ?? '');
  const away = (d: string) => {
    const i = days.indexOf(d);
    return Math.max(first - i, i - (first + inView.length - 1), 0);
  };
  return [...days].sort((a, b) => away(a) - away(b));
}
