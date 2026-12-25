import { addDays, type DayResponse, localDate, type PublicId } from '@our-players/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { dayMessage, refreshBanner } from '../lib/day-message';
import { neighbours } from '../lib/day-swipe';
import { dayEyebrow, latestDate } from '../lib/format';
import { loadingSummary, nightSummary, otherPrefs } from '../lib/night-summary';
import { LAST_GAMES_MAX } from '../lib/search-line';
import { previewIds } from '../lib/season-preview';
import { latestNight, tenseDay, tonightDate as tonightOf, tonightRows } from '../lib/tonight';
import type { StoredPrefs } from '../state/prefs';
import { usePrefs } from '../state/prefs-store';
import {
  dayQuery,
  useCountries,
  useDay,
  useDockDays,
  useLastGames,
  useMeta,
  useOnline,
  usePlayers,
  useSeasonPreviews,
} from './queries';

// How far back the bench looks for the rest of the squad.
const SQUAD_NIGHTS = 6;

// Everything the main page says about one night, `param` or the latest. The page only draws it.
export function useNight(param: string | null) {
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const prefs: StoredPrefs = { leagues, countries, favorites, hidden };
  const meta = useMeta();
  const latest = meta.data ? latestDate(meta.data, leagues) : null;
  const date = param ?? latest;
  const day = useDay(date, prefs);
  const counts = useCountries();
  const hiddenPlayers = usePlayers(hidden);
  const online = useOnline();
  const focused = useIsFocused();
  const live = online && focused;

  // TanStack drops the placeholder when a new key errors, so the last day that arrived is kept here, with the
  // prefs it answered.
  const [settled, setSettled] = useState<{ day: DayResponse; prefs: StoredPrefs } | null>(null);
  useEffect(() => {
    if (day.data && !day.isPlaceholderData)
      setSettled({ day: day.data, prefs: { leagues, countries, favorites, hidden } });
  }, [day.data, day.isPlaceholderData, leagues, countries, favorites, hidden]);
  const data = day.data ?? (day.isLoadingError ? settled?.day : undefined);
  const stale = otherPrefs(day.isPlaceholderData, settled?.prefs ?? null, prefs);

  const today = localDate(new Date());
  const tonightDate = data
    ? tonightOf(data.gameDate, latest, today, data.nextGameDate, data.games)
    : null;
  const [latestDay] = useDockDays(latest === null ? [] : [latest], prefs, live);
  const known = useRef<DayResponse | undefined>(undefined);
  // shortcut: reads a ref during render, keep it in state if this hook must be compilable.
  const night = latestNight(latest, latestDay?.data, data, known.current);
  useEffect(() => {
    if (night) known.current = night;
  }, [night]);
  const tense = tenseDay(latest, today, night?.nextGameDate ?? null, night?.games);
  const [tonight] = useDockDays(tonightDate === null ? [] : [tonightDate], prefs, live);

  // The night's neighbours load ahead, so most steps open from cache; the rest of the squad's week after it.
  const client = useQueryClient();
  const [before, after] = neighbours(day, live);
  useEffect(() => {
    for (const d of [before, after])
      if (d) client.query(dayQuery(d, { leagues, countries, favorites, hidden })).catch(() => {});
  }, [before, after, leagues, countries, favorites, hidden, client]);
  const back =
    data && !day.isPlaceholderData
      ? Array.from({ length: SQUAD_NIGHTS }, (_, i) => addDays(data.gameDate, -1 - i))
      : [];
  const nights = useDockDays(back, prefs, live).flatMap((q) => (q.data ? [q.data] : []));

  const summary = data
    ? stale
      ? loadingSummary(prefs)
      : nightSummary(data, counts.data?.countries, prefs, tense, hiddenPlayers.data?.players)
    : null;
  const eyebrow = data ? dayEyebrow(data.gameDate, tense) : date ? dayEyebrow(date, tense) : null;
  const now = Date.now();

  const retry = () => {
    void meta.refetch();
    if (date !== null) void day.refetch();
  };
  const refresh = async () => {
    await Promise.all([meta.refetch(), date === null ? null : day.refetch()]);
  };

  return {
    prefs,
    meta,
    day,
    data,
    latest,
    date,
    today,
    stale,
    eyebrow,
    summary,
    message: data ? dayMessage(data, latest, summary && summary.lead + summary.rest, today) : null,
    banner: data ? refreshBanner(meta, day, date ?? data.gameDate, data.gameDate) : null,
    offline: meta.fetchStatus === 'paused' || day.fetchStatus === 'paused',
    // A step on its way: another one now would race it.
    stepping: day.isPlaceholderData && day.fetchStatus === 'fetching',
    // Starts under "Tonight" drop their weekday within a day of now.
    near: eyebrow === 'Tonight' ? now : undefined,
    tonight:
      data && tonightDate !== null
        ? {
            rows: tonightRows(
              tonight?.data,
              today,
              latest,
              data.gameDate,
              undefined,
              undefined,
              now,
              favorites,
            ),
            games: tonight?.data?.games ?? [],
          }
        : null,
    nights,
    retry,
    refresh,
  };
}

// Shirt numbers for rows from an API that doesn't send them yet, from the players' own pages (which a tap then
// opens from cache); a crowd keeps its shirts without, rather than ask for a page each.
export function useNumbers(
  players: readonly { id: PublicId; jersey?: string | null | undefined }[],
): (p: { id: PublicId; jersey?: string | null | undefined }) => string | null {
  const online = useOnline();
  const missing = [...new Set(players.filter((p) => p.jersey === undefined).map((p) => p.id))];
  const ids = missing.length > LAST_GAMES_MAX ? [] : missing;
  const pages = useLastGames(ids, online);
  return (p) =>
    p.jersey === undefined ? (pages[ids.indexOf(p.id)]?.data?.jersey ?? null) : p.jersey;
}

export function useNightSeasons(games: Parameters<typeof previewIds>[0]) {
  const online = useOnline();
  const focused = useIsFocused();
  return useSeasonPreviews(previewIds(games), online && focused);
}
