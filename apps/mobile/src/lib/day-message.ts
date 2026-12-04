import { addDays, type DayResponse } from '@our-players/shared';
import type { QueryObserverResult } from '@tanstack/react-query';
import { dayLabel } from './format';

export type DayMessage = { text: string; actions: ('prev' | 'next' | 'settings')[] };

// The schedule job stores seven days from its own date, which can be a day behind the phone's,
// so this many days after today are normally stored (a failed daily run leaves them a day short).
const LOADED_DAYS = 5;

// The design's states 4–7, in its priority; null means the day has rows to show. `summary` is the night's
// sentence (lib/night-summary), null when nothing is followed; a day without your rows takes it as its text.
export function dayMessage(
  day: Pick<DayResponse, 'gameDate' | 'games' | 'prevGameDate' | 'nextGameDate'>,
  latest: string | null,
  summary: string | null,
  today: string,
): DayMessage | null {
  const label = dayLabel(day.gameDate);
  // Nothing stored after a day the schedule job hasn't reached says nothing about that day; a loaded
  // day with nothing after it is a real day off (the off-season too).
  const unscheduled = day.nextGameDate === null && day.gameDate > addDays(today, LOADED_DAYS);
  if (day.games.length === 0)
    return {
      text: unscheduled
        ? `No games on ${label} yet. The schedule is loaded about a week ahead.`
        : `No games on ${label}.`,
      actions: [
        ...(day.prevGameDate === null ? [] : (['prev'] as const)),
        ...(day.nextGameDate === null ? [] : (['next'] as const)),
      ],
    };
  if (summary === null)
    return {
      text: 'Pick a country or star a player to see their lines here each morning.',
      actions: ['settings'],
    };
  if (day.games.some((g) => g.rows.length > 0)) return null;
  // Without a latest game day (meta failed) the day reads as past.
  if (latest !== null && day.gameDate > latest)
    return { text: summary, actions: day.nextGameDate === null ? [] : ['next'] };
  return { text: summary, actions: day.prevGameDate === null ? [] : ['prev'] };
}

type QueryState = Pick<
  QueryObserverResult,
  'fetchStatus' | 'isRefetchError' | 'isLoadingError' | 'isPlaceholderData'
>;

export type DayBanner = { text: string; retry: boolean };

// The line above the day on screen (`shown`), or null when it is the fresh `requested` day.
export function refreshBanner(
  meta: QueryState,
  day: QueryState,
  requested: string,
  shown: string,
): DayBanner | null {
  const paused = day.fetchStatus === 'paused' && day.isPlaceholderData;
  // A failed step names the day asked for, so it outranks a meta failure.
  if (day.isLoadingError || paused) {
    if (requested !== shown)
      return paused
        ? { text: `You’re offline — couldn’t open ${dayLabel(requested)}.`, retry: false }
        : { text: `Couldn’t load ${dayLabel(requested)}.`, retry: true };
    return {
      text: paused
        ? 'You’re offline — showing saved data.'
        : 'Couldn’t refresh — showing saved data.',
      // The shown day has the old prefs, and web has no pull to refresh.
      retry: !paused,
    };
  }
  if (meta.fetchStatus === 'paused' || day.fetchStatus === 'paused')
    return { text: 'You’re offline — showing saved data.', retry: false };
  // A first-load failure has no saved data to show, so only refetch errors count.
  // Web has no pull to refresh, so a failed background refetch offers the retry too.
  return day.isRefetchError || meta.isRefetchError
    ? { text: 'Couldn’t refresh — showing saved data.', retry: true }
    : null;
}
