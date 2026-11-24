import Ionicons from '@expo/vector-icons/Ionicons';
import { type DayResponse, localDate } from '@our-players/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDay, useMeta } from '../../api/queries';
import { DayMessageCard, PageMessage } from '../../components/day-message';
import { DayStrip } from '../../components/day-strip';
import { ErrorPage } from '../../components/error-state';
import { Chip, FlagChip } from '../../components/flag-chip';
import { GameCard } from '../../components/game-card';
import { LatestPill } from '../../components/latest-pill';
import { OtherGames } from '../../components/other-games';
import { Skeleton } from '../../components/skeleton';
import { type DayMessage, dayMessage, refreshBanner } from '../../lib/day-message';
import { errorMessage } from '../../lib/errors';
import { dateParam, dateParamFor, dayEyebrow, dayTitle, latestDate } from '../../lib/format';
import { usePrefs } from '../../state/prefs-store';
import { pressTint, useTheme } from '../../theme';

const ACTION_LABELS = {
  prev: 'Previous game day',
  next: 'Next game day',
  settings: 'Open Settings',
} as const;

// A slim notice above the day, on the neutral fill so it never reads as the day's empty card; one shape
// for a failed refresh, a failed step and offline.
function Banner({
  text,
  offline,
  onRetry,
}: {
  text: string;
  offline: boolean;
  onRetry?: () => void;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: t.space.sm,
        backgroundColor: t.colors.fill,
        borderRadius: t.radius.control,
        paddingHorizontal: t.space.md,
        paddingVertical: t.space.md,
      }}
    >
      <Ionicons
        name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
        size={t.icon.inline}
        color={t.colors.text}
      />
      <Text style={{ flex: 1, color: t.colors.text, ...t.type.meta }}>{text}</Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={onRetry}
          style={(state) => ({
            minHeight: t.layout.target,
            // The target reaches into the box's padding, so one line of text keeps the 48 px box.
            marginVertical: -t.space.md,
            justifyContent: 'center',
            paddingHorizontal: t.space.sm,
            marginRight: -t.space.sm,
            borderRadius: t.radius.control,
            backgroundColor: pressTint(t, state),
          })}
        >
          <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function Today() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const { date: rawDate } = useLocalSearchParams<{ date?: string | string[] }>();
  const meta = useMeta();
  const latest = meta.data ? latestDate(meta.data, leagues) : null;
  const param = dateParam(rawDate);
  const date = param ?? latest;
  const day = useDay(date, { leagues, countries, favorites, hidden });
  const [refreshing, setRefreshing] = useState(false);
  const favoriteCount = `${favorites.length} ${favorites.length === 1 ? 'player' : 'players'}`;
  // TanStack drops the placeholder when a new key errors, so the screen keeps the last day itself.
  const last = useRef<DayResponse | undefined>(undefined);
  useEffect(() => {
    if (day.data && !day.isPlaceholderData) last.current = day.data;
  }, [day.data, day.isPlaceholderData]);
  // shortcut: reads a ref during render (React forbids it; the React Compiler already skips Today), keep the last day in state if Today is ever made compilable.
  const data = day.data ?? (day.isLoadingError ? last.current : undefined);

  const retry = () => {
    void meta.refetch();
    if (date !== null) void day.refetch();
  };

  // Only the pull shows the spinner; focus refetches stay silent.
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([meta.refetch(), day.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  // The same date is no URL change, so a step back toward a day that failed would do nothing.
  const go = (d: string) =>
    d === date ? retry() : router.setParams({ date: dateParamFor(d, latest) });
  // The tab hides the navigator's header, so the status bar inset is the screen's own.
  const screen = (child: ReactNode) => (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: t.colors.background }}>
      {child}
    </View>
  );
  // Without a day yet there is no date to name, so the title is just "Today". The eyebrow is relative
  // to the device's date ("Last night"), and the chips say whose night this is.
  const header = (d: string | null, localTimes = false) => {
    const eyebrow = d === null ? null : dayEyebrow(d, localDate(new Date()));
    return (
      <View
        style={[
          t.column,
          { padding: t.space.lg, paddingHorizontal: t.layout.gutter + t.space.xs, gap: t.space.sm },
        ]}
      >
        <View>
          {eyebrow ? (
            <Text style={{ color: t.colors.textMuted, ...t.type.bodyStrong }}>{eyebrow}</Text>
          ) : null}
          <Text accessibilityRole="header" style={{ color: t.colors.text, ...t.type.title }}>
            {d === null ? 'Today' : dayTitle(d)}
          </Text>
        </View>
        {countries.length > 0 ? (
          <View
            accessible
            accessibilityLabel={`Following ${countries.join(', ')}`}
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.xs }}
          >
            {countries.map((c) => (
              <FlagChip key={c} code={c} />
            ))}
          </View>
        ) : favorites.length > 0 ? (
          // Favorites alone: the chip says whose night it is all the same.
          <View accessible accessibilityLabel={`Following ${favoriteCount}`}>
            <Chip text={`★ ${favoriteCount}`} />
          </View>
        ) : null}
        {/* A night stays on its US game day, so a start can fall on the next local day ("Sat 04:00"). */}
        {localTimes ? (
          <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>
            Start times are in your time zone.
          </Text>
        ) : null}
      </View>
    );
  };
  // An error sits where the first box would, under the strip when there is a day to step from.
  const failed = (error: unknown) => <ErrorPage message={errorMessage(error)} onRetry={retry} />;

  if (!data) {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    const offline = meta.fetchStatus === 'paused' || day.fetchStatus === 'paused';
    const bare = (child: ReactNode) =>
      screen(
        <>
          {header(date)}
          {date === null ? null : <DayStrip date={date} disabled={false} onGo={go} />}
          {child}
        </>,
      );
    if (date === null) {
      // Meta is in but no selected league has a game day.
      if (meta.data) return bare(<PageMessage text="No games yet." />);
      if (meta.isError || offline) return bare(failed(meta.error));
      return bare(<Skeleton />);
    }
    if (day.isError || offline) return bare(failed(day.error));
    return bare(<Skeleton />);
  }

  const message: DayMessage | null = dayMessage(
    data,
    latest,
    countries.length > 0 || favorites.length > 0,
    localDate(new Date()),
  );
  const shown = data.games.filter((g) => g.rows.length > 0);
  const others = data.games.filter((g) => g.rows.length === 0);
  const loading = day.isPlaceholderData && day.fetchStatus === 'fetching';
  const actions = {
    prev: () => data.prevGameDate && go(data.prevGameDate),
    next: () => data.nextGameDate && go(data.nextGameDate),
    settings: () => router.navigate('/settings'),
  };
  // date is non-null here: without one there is no day data.
  const banner = refreshBanner(meta, day, date ?? data.gameDate, data.gameDate);

  const offLatest = latest !== null && data.gameDate !== latest;

  return screen(
    <>
      <ScrollView
        // The header scrolls away; the strip (child 1) stays reachable at the top.
        stickyHeaderIndices={[1]}
        contentContainerStyle={{
          // Room to scroll the last box out from under the pill: its height, its offset and a gap.
          paddingBottom: offLatest ? t.layout.target + 2 * t.space.lg : 0,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            colors={[t.colors.accent]}
            tintColor={t.colors.accent}
            progressBackgroundColor={t.colors.surface}
          />
        }
      >
        {header(
          data.gameDate,
          data.games.some((g) => g.status === 'SCHEDULED'),
        )}
        <DayStrip
          date={data.gameDate}
          // While the next day loads, a tap would race the pending step; once the step has
          // failed (paused or error) the strip works again around the kept day on screen.
          disabled={loading}
          onGo={go}
        />
        <View style={[t.column, { padding: t.layout.gutter, gap: t.space.md }]}>
          {banner ? (
            <Banner
              text={banner.text}
              // refreshBanner's offline lines are the paused ones.
              offline={meta.fetchStatus === 'paused' || day.fetchStatus === 'paused'}
              onRetry={banner.retry ? retry : undefined}
            />
          ) : null}
          {message ? (
            <DayMessageCard
              text={message.text}
              actions={message.actions.map((a) => ({
                label: ACTION_LABELS[a],
                onPress: actions[a],
              }))}
            />
          ) : (
            shown.map((g) => <GameCard key={g.id} game={g} />)
          )}
          {others.length > 0 ? <OtherGames key={data.gameDate} games={others} /> : null}
        </View>
      </ScrollView>
      {offLatest ? (
        <LatestPill
          date={latest}
          // undefined drops the param, so the day follows the latest again.
          onPress={() => router.setParams({ date: undefined })}
        />
      ) : null}
    </>,
  );
}
