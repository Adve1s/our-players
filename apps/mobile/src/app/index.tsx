import Ionicons from '@expo/vector-icons/Ionicons';
import { type DayResponse, localDate } from '@our-players/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type Href, router, useIsFocused, useLocalSearchParams, useNavigation } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  type GestureResponderEvent,
  PanResponder,
  type PanResponderGestureState,
  Platform,
  Pressable,
  RefreshControl,
  type ScrollViewInstance,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  dayQuery,
  useCountries,
  useDay,
  useDockDays,
  useMeta,
  useOnline,
  usePlayers,
  useSeasonPreviews,
} from '../api/queries';
import { SectionHeading } from '../components/card';
import { PageMessage } from '../components/day-message';
import { DayStrip } from '../components/day-strip';
import { ErrorPage } from '../components/error-state';
import { Chip, FlagChip } from '../components/flag-chip';
import { GameCard } from '../components/game-card';
import { LatestCell } from '../components/latest-cell';
import { NotPlaying } from '../components/not-playing';
import { Notice } from '../components/notice';
import { OtherGames } from '../components/other-games';
import { Skeleton } from '../components/skeleton';
import { TonalButton } from '../components/tonal-button';
import { Tonight } from '../components/tonight';
import { countryLabel } from '../lib/countries';
import { type DayMessage, dayMessage, refreshBanner } from '../lib/day-message';
import { neighbours, swipeClaims, swipeFollow, swipeStep } from '../lib/day-swipe';
import { errorMessage } from '../lib/errors';
import {
  dateParam,
  dateParamFor,
  dayDistance,
  dayEyebrow,
  dayTitle,
  latestDate,
  stripStep,
  swipePeek,
} from '../lib/format';
import { laidOut } from '../lib/laid-out';
import { loadingSummary, nightSummary, otherPrefs } from '../lib/night-summary';
import { previewIds } from '../lib/season-preview';
import { bySide, satOut } from '../lib/side';
import { latestNight, tenseDay, tonightDate as tonightOf, tonightRows } from '../lib/tonight';
import type { StoredPrefs } from '../state/prefs';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useReducedMotion, useTheme } from '../theme';

const web = Platform.OS === 'web';

const ACTION_LABELS = {
  prev: 'Previous game day',
  next: 'Next game day',
  settings: 'Choose countries',
} as const;

export default function Today() {
  const t = useTheme();
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const { date: rawDate, id: stray } = useLocalSearchParams<{
    date?: string | string[];
    id?: string | string[];
  }>();
  // Under a deep-linked game or player page, Today inherits its id ("/?id=…" as Back's href); drop
  // it once on Today's own route, so Back lands on a clean "/" and day steps don't carry it.
  const navigation = useNavigation<{ setParams: (p: { id?: string }) => void }>();
  useEffect(() => {
    if (stray !== undefined) navigation.setParams({ id: undefined });
  }, [stray, navigation]);
  const meta = useMeta();
  const latest = meta.data ? latestDate(meta.data, leagues) : null;
  const param = dateParam(rawDate);
  const date = param ?? latest;
  const day = useDay(date, { leagues, countries, favorites, hidden });
  // How many players each country has, for "1 of 7" (summed over the leagues on); the line drops
  // "of 7" while it loads or if it fails.
  const counts = useCountries();
  // The hidden players' countries and leagues, to take them out of that count too (same key as Settings').
  const hiddenPlayers = usePlayers(hidden);
  const [refreshing, setRefreshing] = useState(false);
  // A 48 dp target around chips that are less than half as tall. The card under them takes its own touches, so
  // the target gets only the gap there and the rest above.
  const [chipsHeight, setChipsHeight] = useState(0);
  const chipSlack = Math.max(0, t.layout.target - chipsHeight);
  const chipBelow = Math.min(chipSlack / 2, t.space.sm);
  const chipAbove = chipSlack - chipBelow;
  const favoriteCount = `${favorites.length} ${favorites.length === 1 ? 'player' : 'players'}`;
  // The header scrolls away with the list yet comes before the day dock in reading order (header →
  // days → content), so it can't sit inside the list: it lies over the list's top padding and moves
  // with its offset (on the native thread on Android, like a sticky header).
  const scrollY = useRef(new Animated.Value(0)).current;
  const lift = useRef(Animated.multiply(scrollY, -1)).current;
  const onScroll = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
      useNativeDriver: Platform.OS !== 'web',
    }),
  ).current;
  const list = useRef<ScrollViewInstance>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  // TanStack drops the placeholder when a new key errors, so the screen keeps the last day itself.
  const last = useRef<DayResponse | undefined>(undefined);
  // The day a swipe went to: while it loads, the screen shows it under the skeleton rather than the
  // old day (the dock's steps keep the old day until the new one is in).
  const [swiped, setSwiped] = useState<string | null>(null);
  useEffect(() => {
    if (day.data && !day.isPlaceholderData) last.current = day.data;
  }, [day.data, day.isPlaceholderData]);
  // The prefs of the last day that arrived: a placeholder kept from other prefs (a country just ticked)
  // has none of the new rows, so the screen says it's loading rather than count the old ones.
  const [settled, setSettled] = useState<StoredPrefs | null>(null);
  useEffect(() => {
    if (day.data && !day.isPlaceholderData) setSettled({ leagues, countries, favorites, hidden });
  }, [day.data, day.isPlaceholderData, leagues, countries, favorites, hidden]);
  // shortcut: reads a ref during render (React forbids it; the React Compiler already skips Today), keep the last day in state if Today is ever made compilable.
  const data = day.data ?? (day.isLoadingError ? last.current : undefined);
  const online = useOnline();
  const focused = useIsFocused();
  // Upcoming rows show their season going in, from the player pages (none on a day with too many).
  const seasons = useSeasonPreviews(previewIds(data?.games ?? []), online && focused);
  // On the latest game day once the device's date is past it and its games are over, tonight's games
  // (the league's next game day) under last night's: the dock's own query for that day (same key, no
  // placeholder, offline or under Settings from cache), so no extra request.
  const localToday = localDate(new Date());
  const tonightDate = data
    ? tonightOf(data.gameDate, latest, localToday, data.nextGameDate, data.games)
    : null;
  // Every day's "Last night" / "Tonight" / "played" counts from Tonight's day (the latest day's next), or
  // the latest while its night is in play, so a day still to start never reads as last night after local
  // midnight: the latest day's own query.
  const [latestDay] = useDockDays(
    latest === null ? [] : [latest],
    { leagues, countries, favorites, hidden },
    online && focused,
  );
  // Under new prefs that day's own query has no cache until it lands: the shown day, if it is the latest,
  // or the latest day last known holds the tense meanwhile.
  const knownLatest = useRef<DayResponse | undefined>(undefined);
  // shortcut: reads a ref during render, as `last` above; keep it in state if Today is ever made compilable.
  const night = latestNight(latest, latestDay?.data, data, knownLatest.current);
  useEffect(() => {
    if (night) knownLatest.current = night;
  }, [night]);
  const tense = tenseDay(latest, localToday, night?.nextGameDate ?? null, night?.games);
  const [tonight] = useDockDays(
    tonightDate === null ? [] : [tonightDate],
    { leagues, countries, favorites, hidden },
    online && focused,
  );
  // Once a day has settled, the days either side load in the background (our API, same key as the
  // day's own), so most swipes and steps open from cache.
  const queryClient = useQueryClient();
  const [before, after] = neighbours(day, online && focused);
  useEffect(() => {
    for (const d of [before, after])
      if (d)
        queryClient.query(dayQuery(d, { leagues, countries, favorites, hidden })).catch(() => {});
  }, [before, after, leagues, countries, favorites, hidden, queryClient]);

  const retry = () => {
    void meta.refetch();
    if (date !== null) void day.refetch();
  };

  // Only the pull shows the spinner; focus refetches stay silent.
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Without a date (meta failed) the pull is Try again for meta alone.
      await Promise.all([meta.refetch(), date === null ? null : day.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  // The same date is no URL change, so a step back toward a day that failed would do nothing.
  const go = (d: string, swipe = false) => {
    setSwiped(swipe ? d : null);
    if (d === date) retry();
    else router.setParams({ date: dateParamFor(d, latest) });
  };
  // Latest leaves the dock on its tap and the strip re-centres, sliding a day under the finger: the
  // dock ignores presses briefly after it, so a quick second tap doesn't open that day. Time, not
  // loading, because a cached latest day shows at once.
  const latestAt = useRef(0);
  const dockGo = (d: string) => {
    if (Date.now() - latestAt.current >= t.motion.tapGuard) go(d);
  };
  // A sideways swipe on the list steps the day as the dock does (left: the next day); the dock's
  // days stay the screen reader's path. The responder lives for the screen, so it reads the day
  // shown, and whether the dock is waiting on a step, through a ref.
  const loading = day.isPlaceholderData && day.fetchStatus === 'fetching';
  const skeleton = swiped !== null && swiped === date && loading;
  // Once in (or failed, as a dock step fails), it's an ordinary day: new prefs keep it on screen.
  useEffect(() => {
    if (swiped !== null && swiped === date && !loading) setSwiped(null);
  }, [swiped, date, loading]);
  const reduced = useReducedMotion();
  // The list follows a taken drag (finger-driven, so under reduced motion too); on release the day
  // leaves the swipe's way and the next comes in from the other side, or the list eases back. With
  // reduced motion nothing animates after the finger lifts. At rest the list has no transform.
  const shift = useRef(new Animated.Value(0)).current;
  const [moving, setMoving] = useState(false);
  // The step on its way: it slides in once the URL names it, as the day or as its skeleton.
  const [entering, setEntering] = useState<{ to: string; side: number } | null>(null);
  // A finger on the list (not the release's slide), for the peek at where letting go lands.
  const [held, setHeld] = useState(false);
  const busy = useRef(false);
  const slide = (toValue: number, duration: number, done: () => void) =>
    Animated.timing(shift, {
      toValue,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: !web,
    }).start(({ finished }) => {
      if (finished) done();
    });
  const rest = () => {
    shift.setValue(0);
    busy.current = false;
    setMoving(false);
  };
  const swipeTo = useRef<SwipeHandlers>({ grant: () => {}, move: () => {}, release: () => {} });
  useEffect(() => {
    swipeTo.current = {
      grant: () => {
        busy.current = true;
        setMoving(true);
        setHeld(true);
      },
      move: (dx) => shift.setValue(swipeFollow(dx)),
      release: (key) => {
        setHeld(false);
        const from = data?.gameDate ?? date;
        const to = key === null || from === null || loading ? null : stripStep(from, key);
        if (!to) return reduced ? rest() : slide(0, t.motion.swipeBack, rest);
        if (reduced) {
          rest();
          return go(to, true);
        }
        const side = key === 'increment' ? -1 : 1;
        slide(side * t.layout.swipeExit, t.motion.swipeOut, () => {
          setEntering({ to, side });
          go(to, true);
        });
      },
    };
  });
  // The swiped day comes in as soon as the URL has it: the day if cached, else the skeleton, which
  // the day then replaces in place.
  useEffect(() => {
    if (!entering || date !== entering.to) return;
    setEntering(null);
    shift.setValue(-entering.side * t.layout.swipeExit);
    slide(0, t.motion.swipeIn, rest);
  });
  const swipe = useRef(swipeResponder(swipeTo, busy)).current;
  const follow = moving
    ? {
        transform: [{ translateX: shift }],
        opacity: shift.interpolate({
          inputRange: [
            -t.layout.swipeExit,
            -t.layout.swipeMax,
            0,
            t.layout.swipeMax,
            t.layout.swipeExit,
          ],
          outputRange: [0, t.opacity.swipe, 1, t.opacity.swipe, 0],
          extrapolate: 'clamp',
        }),
      }
    : null;
  // Today hides the stack's header, so the status bar inset is the screen's own.
  const screen = (child: ReactNode) => (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: t.colors.background }}>
      {/* Back from a game or player page, the web tab gets the app's name again (Head keeps the last title). */}
      <Head>
        <title>Our Players</title>
      </Head>
      {child}
    </View>
  );
  // Reached from the dock with Shift+Tab after a scroll, the header comes back into view with it.
  const toTop = () => list.current?.scrollTo({ y: 0, animated: false });
  // The rare pages, pushed over Today so its day and scroll wait underneath. Last in the header's
  // tree, so reading order is title → Search → Standings → Settings, but drawn at the eyebrow line's end.
  const inset = (t.layout.target - t.icon.bar) / 2;
  const pageButton = (
    label: string,
    icon: 'search-outline' | 'podium-outline' | 'settings-outline',
    to: Href,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.navigate(to)}
      onFocus={toTop}
      style={(state) => ({
        width: t.layout.target,
        height: t.layout.target,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: t.radius.full,
        backgroundColor: pressTint(t, state),
      })}
    >
      <Ionicons name={icon} size={t.icon.bar} color={t.colors.textMuted} />
    </Pressable>
  );
  // What Today follows is changed in Settings, so the chips lead there. The target reaches over the
  // gaps around them by as much as it adds, so the chips sit where they would unlinked.
  const follows = (label: string, chips: ReactNode) => (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}, change countries`}
      onPress={() => router.navigate('/settings')}
      style={(state) => ({
        maxWidth: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.xs,
        paddingTop: chipAbove,
        paddingBottom: chipBelow,
        marginTop: -chipAbove,
        marginBottom: -chipBelow,
        marginHorizontal: -t.space.sm,
        paddingHorizontal: t.space.sm,
        borderRadius: t.radius.control,
        backgroundColor: pressTint(t, state),
      })}
    >
      <View
        onLayout={laidOut((l) => setChipsHeight(l.height))}
        style={{ flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', gap: t.space.xs }}
      >
        {chips}
      </View>
      <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
    </Pressable>
  );
  // Without a day yet there is no date to name, so the title is just "Today". The eyebrow is relative
  // to Tonight's game day ("Last night", "3 nights ago"); until that day is known, only the words that hold
  // by the device's date, or a night would read "2 nights ago" first after local midnight.
  const header = (d: string | null) => {
    const eyebrow = d === null ? null : (night ? dayDistance : dayEyebrow)(d, tense);
    const buttons = 3 * t.layout.target - inset;
    // A narrow window or a large font: a word would break in what the buttons leave.
    const under =
      windowWidth - 2 * (t.layout.gutter + t.space.xs) - buttons <
      t.layout.eyebrow * Math.max(1, fontScale);
    return (
      <View
        style={[
          t.column,
          {
            padding: t.space.lg,
            paddingHorizontal: t.layout.gutter + t.space.xs,
            paddingBottom: t.space.sm,
            // Lying over the list, only the buttons take touches; a drag anywhere else scrolls it.
            pointerEvents: 'box-none',
          },
        ]}
      >
        {/* The eyebrow line is always there, so the header holds one height and the list under it starts
            at one y on every day. */}
        <View style={{ pointerEvents: 'none' }}>
          <Text
            aria-hidden={eyebrow ? undefined : true}
            style={{
              // The buttons' targets reach up into the header's padding; the line grows to their
              // bottom, so the title starts under them, and its text stops short of the glyphs.
              ...(under
                ? { paddingTop: t.layout.target - t.space.lg }
                : { minHeight: t.layout.target - t.space.lg, marginRight: buttons }),
              color: t.colors.textMuted,
              ...t.type.bodyStrong,
            }}
          >
            {eyebrow ?? '\u00a0'}
          </Text>
          <Text accessibilityRole="header" style={{ color: t.colors.text, ...t.type.title }}>
            {d === null ? 'Today' : dayTitle(d)}
          </Text>
        </View>
        <View
          style={{
            position: 'absolute',
            top: 0,
            // Each glyph's right edge on the content's edge.
            right: t.layout.gutter + t.space.xs - inset,
            flexDirection: 'row',
          }}
        >
          {pageButton('Search players', 'search-outline', '/search')}
          {pageButton('Standings', 'podium-outline', '/standings')}
          {pageButton('Settings', 'settings-outline', '/settings')}
        </View>
      </View>
    );
  };
  // "Your players" and, at the line's other end, whose: the chips of what Today follows. With many
  // countries they take the lines under it.
  const yoursHeading = (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: t.space.md,
        rowGap: t.space.xs,
        paddingRight: t.space.xs,
      }}
    >
      <SectionHeading title="Your players" quiet />
      {countries.length > 0
        ? follows(
            `Following ${countries.map(countryLabel).join(', ')}`,
            countries.map((c) => <FlagChip key={c} code={c} />),
          )
        : favorites.length > 0
          ? // Favorites alone: the chip says whose night it is all the same.
            follows(`Following ${favoriteCount}`, <Chip star text={favoriteCount} />)
          : follows('Not following anyone', <Chip text="Not following anyone" />)}
    </View>
  );
  // An error is printed where the first box would sit, with the dock under it when there is a day to step from;
  // a section under Today's own h1, so the tab keeps Today's title.
  const failed = (error: unknown) => (
    <ErrorPage message={errorMessage(error)} onRetry={retry} section />
  );

  // Under a held swipe, the strip the list uncovers names the day letting go lands on, brighter as
  // the drag nears its cap. Only while the finger is down; the dock's days say it to screen readers.
  const peek = (d: string) =>
    (['increment', 'decrement'] as const).map((key) => {
      const sign = key === 'increment' ? -1 : 1;
      return (
        <Animated.View
          key={key}
          aria-hidden
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            [key === 'increment' ? 'right' : 'left']: t.space.sm,
            justifyContent: 'center',
            pointerEvents: 'none',
            opacity: shift.interpolate({
              inputRange: sign < 0 ? [-t.layout.swipeMax, 0] : [0, t.layout.swipeMax],
              outputRange: sign < 0 ? [1, 0] : [0, 1],
              extrapolate: 'clamp',
            }),
          }}
        >
          <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{swipePeek(d, key)}</Text>
        </Animated.View>
      );
    });

  // One tree for every state, so the header and the dock keep their place (and the strip its scroll)
  // between loading, error and the day. The dock is the only bottom bar and clears the navigation bar.
  const page = (d: string | null, dock: ReactNode, body: ReactNode) =>
    screen(
      // Reversed, so the dock (second in reading order, after the header) sits under the list.
      <View style={{ flex: 1, flexDirection: 'column-reverse', overflow: 'hidden' }}>
        <Animated.View
          onLayout={laidOut((l) => setHeaderHeight(l.height))}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 1,
            pointerEvents: 'box-none',
            backgroundColor: t.colors.background,
            transform: [{ translateY: lift }],
          }}
          // The title and chip rows take the swipe too; its buttons and chips keep their taps.
          {...swipe.panHandlers}
        >
          {header(d)}
        </Animated.View>
        {dock}
        <View style={{ flex: 1 }}>
          {held && !loading && d !== null ? peek(d) : null}
          <Animated.View style={[{ flex: 1 }, follow]} {...swipe.panHandlers}>
            <Animated.ScrollView
              ref={list}
              // Web: the browser keeps vertical scroll and pinch zoom, and leaves sideways drags to the swipe.
              style={web ? ({ touchAction: 'pan-y pinch-zoom' } as object) : undefined}
              onScroll={onScroll}
              // react-native-web sends no scroll events at 0 (the default); 1 ms sends every one.
              scrollEventThrottle={1}
              // Without the dock (no day to step from), the list itself clears the navigation bar.
              contentContainerStyle={{
                paddingTop: headerHeight,
                paddingBottom: dock ? 0 : insets.bottom,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void onRefresh()}
                  progressViewOffset={headerHeight}
                  colors={[t.colors.textMuted]}
                  tintColor={t.colors.textMuted}
                  progressBackgroundColor={t.colors.surface}
                />
              }
            >
              {body}
            </Animated.ScrollView>
          </Animated.View>
        </View>
      </View>,
    );

  if (!data) {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    const offline = meta.fetchStatus === 'paused' || day.fetchStatus === 'paused';
    const bare = (child: ReactNode) =>
      page(date, date === null ? null : <DayStrip date={date} disabled={false} onGo={go} />, child);
    if (date === null) {
      // Meta is in but no selected league has a game day.
      if (meta.data) return bare(<PageMessage text="No games yet." section />);
      if (meta.isError || offline) return bare(failed(meta.error));
      return bare(<Skeleton heading={yoursHeading} />);
    }
    if (day.isError || offline) return bare(failed(day.error));
    return bare(<Skeleton heading={yoursHeading} />);
  }

  // date is non-null with data: without one there is no day.
  const asked = date ?? data.gameDate;
  const strip = (d: string) => (
    <DayStrip
      date={d}
      asked={asked}
      // While the next day loads, a tap would race the pending step; once the step has
      // failed (paused or error) the strip works again around the kept day on screen.
      disabled={loading}
      onGo={dockGo}
      trailing={
        latest !== null && d !== latest ? (
          <LatestCell
            date={latest}
            shown={d}
            // undefined drops the param, so the day follows the latest again.
            onPress={() => {
              latestAt.current = Date.now();
              setSwiped(null);
              router.setParams({ date: undefined });
            }}
          />
        ) : undefined
      }
    />
  );
  // A swiped day on its way: its title, its place in the dock, and the skeleton in its list.
  if (skeleton) return page(asked, strip(asked), <Skeleton heading={yoursHeading} />);

  const today = localToday;
  const prefs = { leagues, countries, favorites, hidden };
  const stale = otherPrefs(day.isPlaceholderData, settled, prefs);
  const summary = stale
    ? loadingSummary(prefs)
    : nightSummary(data, counts.data?.countries, prefs, tense, hiddenPlayers.data?.players);
  const message: DayMessage | null = dayMessage(
    data,
    latest,
    summary && summary.lead + summary.rest,
    today,
  );
  const shown = data.games.filter((g) => g.rows.length > 0);
  const others = data.games.filter((g) => g.rows.length === 0);
  const actions = {
    prev: () => data.prevGameDate && go(data.prevGameDate),
    next: () => data.nextGameDate && go(data.nextGameDate),
    settings: () => router.navigate('/settings'),
  };
  const banner = refreshBanner(meta, day, asked, data.gameDate);
  // Tonight's starts, and those of a day under a "Tonight" eyebrow, drop the weekday within a day of now.
  const now = Date.now();
  const near = dayEyebrow(data.gameDate, tense) === 'Tonight' ? now : undefined;
  const tonightList = tonightRows(
    tonight?.data,
    today,
    latest,
    data.gameDate,
    undefined,
    undefined,
    now,
    favorites,
  );

  const muted = { paddingHorizontal: t.space.xs, color: t.colors.textMuted, ...t.type.body };
  const steps =
    message && message.actions.length > 0 ? (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm }}>
        {message.actions.map((a) => (
          <TonalButton key={a} label={ACTION_LABELS[a]} onPress={actions[a]} />
        ))}
      </View>
    ) : null;
  // One box per game; with your players on both sides it splits into the two teams inside. The games they
  // sat out share one small box under the rest.
  const missed = shown.filter((g) => satOut(g.rows));
  const yours = (
    <>
      {shown
        .filter((g) => !satOut(g.rows))
        .map((g) => (
          <GameCard key={g.id} game={g} sides={bySide(g.rows)} seasons={seasons} now={near} />
        ))}
      {missed.length > 0 ? (
        <NotPlaying games={missed.map((g) => ({ game: g, sides: bySide(g.rows) }))} now={near} />
      ) : null}
    </>
  );

  return page(
    data.gameDate,
    strip(data.gameDate),
    <View style={[t.column, { padding: t.layout.gutter, gap: t.space.md }]}>
      {banner ? (
        // A section's space.xl under it, as over Other games, so it doesn't read as part of the heading below.
        <View style={{ marginBottom: t.space.xl - t.space.md }}>
          <Notice
            alert
            text={banner.text}
            // refreshBanner's offline lines are the paused ones.
            icon={
              meta.fetchStatus === 'paused' || day.fetchStatus === 'paused'
                ? 'cloud-offline-outline'
                : 'alert-circle-outline'
            }
            action={banner.retry ? { label: 'Try again', onPress: retry } : undefined}
          />
        </View>
      ) : null}
      {/* Your players get a heading like Other games. A day with none of them says whose night it is
              ("None of the 7 players from Latvia played."), its step button right under it instead of a
              card; following nobody reads the same way, its button leading to Settings, and so does a
              day with no games ("No games on …"). A day with cards drops the line: the cards already say
              who played, and the count only competed with their stats. While new prefs load, the old
              day's cards stand dimmed. */}
      <View style={{ gap: message ? t.space.md : t.space.sm }}>
        <View style={{ gap: t.space.sm }}>
          {yoursHeading}
          {message ? (
            <Text style={muted}>
              {summary && data.games.length > 0 ? (
                <>
                  <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>{summary.lead}</Text>
                  {summary.rest}
                </>
              ) : (
                message.text
              )}
            </Text>
          ) : null}
        </View>
        <View style={[{ gap: t.space.md }, stale ? { opacity: t.opacity.disabled } : null]}>
          {message ? steps : yours}
        </View>
      </View>
      {tonightList.length > 0 && tonightDate !== null ? <Tonight rows={tonightList} /> : null}
      {others.length > 0 ? <OtherGames key={data.gameDate} games={others} now={near} /> : null}
    </View>,
  );
}

type SwipeHandlers = {
  grant: () => void;
  move: (dx: number) => void;
  release: (key: 'increment' | 'decrement' | null) => void;
};

// Touch only on web (a mouse drag selects text there); a tap stays a card's press until the drag is
// sideways, and then the swipe takes it, so the card neither opens nor stays pressed. Not while the
// last swipe's day is still on its way.
function swipeResponder(on: { current: SwipeHandlers }, busy: { current: boolean }) {
  let start = { x: 0, y: 0 };
  const touch = (e: GestureResponderEvent) =>
    !web || ((e.nativeEvent as unknown as { type?: string }).type ?? '').startsWith('touch');
  // The responder's own dx and dy restart at its grant, so the drag is measured from the touch's start.
  const drag = (g: PanResponderGestureState) => ({
    x0: start.x,
    dx: g.moveX - start.x,
    dy: g.moveY - start.y,
    vx: g.vx,
    width: Dimensions.get('window').width,
  });
  return PanResponder.create({
    onStartShouldSetPanResponderCapture: (e) => {
      start = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      return false;
    },
    onMoveShouldSetPanResponderCapture: (e, g) => !busy.current && touch(e) && swipeClaims(drag(g)),
    onPanResponderGrant: () => on.current.grant(),
    onPanResponderMove: (_e, g) => on.current.move(drag(g).dx),
    onPanResponderRelease: (_e, g) => on.current.release(swipeStep(drag(g))),
    onPanResponderTerminate: () => on.current.release(null),
  });
}
