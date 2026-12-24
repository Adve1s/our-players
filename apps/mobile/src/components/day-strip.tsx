import { useIsFocused } from 'expo-router';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  type LayoutRectangle,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDockDays, useOnline } from '../api/queries';
import { hasOurPlayers, nearestFirst, ourPlayersSuffix, visibleDays } from '../lib/dock-dots';
import {
  dayLabel,
  stripCell,
  stripDays,
  stripOffset,
  stripStep,
  stripTopLabel,
} from '../lib/format';
import { laidOut } from '../lib/laid-out';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useTheme } from '../theme';
import { spaceKey } from './space-key';

type Props = {
  date: string;
  disabled: boolean;
  onGo: (date: string) => void;
  // The day asked for, when it isn't the shown one yet: a step that settles without it (failed or
  // offline) brings the strip back to the shown day.
  asked?: string | null;
  // A cell after the days, outside their radio group (Today's Latest cell), as wide as its text.
  trailing?: ReactNode;
};

const web = Platform.OS === 'web';
// Android sends an address five requests at a time: a wave leaves one free for a tap.
const WAVE = 4;
const ADJUST = [{ name: 'increment' }, { name: 'decrement' }];

// Calendar days around the shown one; the window and its centre move with `date`. Today docks it
// at the bottom as its only bar: the chrome colour, a hairline on top, and the navigation bar's
// inset under the days (Android draws edge to edge).
export function DayStrip({ date, asked, disabled, onGo, trailing }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const days = stripDays(date);
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [mid, setMid] = useState<LayoutRectangle | null>(null);
  // Before anything is measured, the strip starts where the selected day should be (each day is its
  // cell width at normal font sizes), so it never paints another week first; the measured centring
  // below corrects the rest. Android takes contentOffset; web scrolls before its first paint.
  const { width: screenWidth } = useWindowDimensions();
  // The days share the strip's width (measured, or estimated from the window) in whole days, so
  // none is cut in half at either edge when it's at rest.
  // shortcut: the Latest cell's width is guessed as 1.5 targets before layout, measure it if the first paint ever shows the wrong week.
  const view =
    width || Math.min(screenWidth, t.layout.maxWidth) - (trailing ? t.layout.target * 1.5 : 0);
  const cell = stripCell(view, t.layout.target);
  const start = stripOffset(view, cell, days.length);
  // The days in view get a dot when their own day holds your players: loaded as the strip shows them
  // (at rest centred on the day; after a hand scroll, where it settled), so they double as prefetch.
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const online = useOnline();
  const focused = useIsFocused();
  // A hand scroll counts for the strip it scrolled: a new day or a new cell width (the Latest cell
  // arriving, the strip measured) re-centres it, so an offset taken before reads the wrong days.
  // Web: a strip covered by another screen reads 0 wide and scrolled to 0; that's no hand scroll.
  const [scrolled, setScrolled] = useState<{ date: string; cell: number; x: number } | null>(null);
  // Web's scroll events don't say who scrolled: a touch or the wheel since the last centring did.
  const byHand = useRef(false);
  const settle = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (byHand.current) drag();
    if (e.layoutMeasurement.width > 0) setScrolled({ date, cell, x: e.contentOffset.x });
  };
  const here = scrolled?.date === date && scrolled.cell === cell;
  const inView = visibleDays(days, here ? scrolled.x : start, cell, view);
  // A finger dragging the strip loads the rest of it too, so the dots are there before a fast scroll reaches them.
  // Not on opening: most visits never scroll it, and the API allows an address 120 requests a minute. `more`: how
  // many days past those in view, a wave at a time, so a tapped day or game never waits behind the whole strip.
  const [dragged, setDragged] = useState<{ date: string; more: number } | null>(null);
  if (dragged && (!focused || dragged.date !== date)) setDragged(null);
  const drag = () => setDragged((d) => (d?.date === date ? d : { date, more: WAVE }));
  const prefs = { leagues, countries, favorites, hidden };
  const load = nearestFirst(days, inView).slice(0, inView.length + (dragged?.more ?? 0));
  const loading = useDockDays(load, prefs, online && focused);
  const waveDone = loading.every((q) => q.fetchStatus !== 'fetching');
  useEffect(() => {
    if (dragged && waveDone && dragged.more < days.length)
      setDragged({ ...dragged, more: dragged.more + WAVE });
  }, [dragged, waveDone, days.length]);
  // Every day already in the cache shows its dot.
  const dock = useDockDays(days, prefs, false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: on mount only; later moves are measured.
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ x: start, animated: false });
  }, []);
  const centre = () => {
    byHand.current = false;
    if (width > 0 && mid)
      scroller.current?.scrollTo({ x: mid.x + mid.width / 2 - width / 2, animated: false });
  };
  // Also on a new date with the same layout: a strip the user scrolled re-centres on the new day, and
  // on a step that settled without its day (asked, or loading ending), so the shown day is back in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: date, asked and disabled are triggers, not inputs.
  useEffect(() => {
    if (!disabled) centre();
  }, [date, asked, disabled, width, mid]);
  const hand = () => {
    byHand.current = true;
  };
  // True when the key or action is a step, so the caller can swallow it even while disabled.
  const step = (key: string) => {
    const to = stripStep(date, key);
    if (to && !disabled) onGo(to);
    return to !== null;
  };
  return (
    <View
      style={{
        backgroundColor: t.colors.chrome,
        borderTopWidth: t.layout.hairline,
        borderTopColor: t.colors.border,
        paddingBottom: insets.bottom,
      }}
    >
      <View style={[t.column, { flexDirection: 'row' }]}>
        <View
          // Web: one radio group, so a reader names the strip and the selected day as "checked".
          role={web ? 'radiogroup' : undefined}
          aria-label={web ? 'Game day' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            ref={scroller}
            horizontal
            contentOffset={{ x: start, y: 0 }}
            showsHorizontalScrollIndicator={false}
            onLayout={laidOut((l) => setWidth(l.width))}
            // Web's onScroll fires as a scroll starts and once it has rested; native reports the end.
            onScroll={web ? settle : undefined}
            // react-native-web never calls onScrollBeginDrag (and RN's types have no onWheel).
            {...(web ? { onTouchMove: hand, onWheel: hand } : { onScrollBeginDrag: drag })}
            onScrollEndDrag={web ? undefined : settle}
            onMomentumScrollEnd={web ? undefined : settle}
          >
            {days.map((d, i) => {
              const selected = d === date;
              // Only the selected day is amber; the rest stay gray, so the dock doesn't compete with the page.
              const color = selected ? t.colors.accent : t.colors.textMuted;
              // A day disabled under focus can drop it to <body> on web: the focused day stays
              // enabled while the next day loads, and its press and steps wait instead.
              const off = disabled && !(web && selected);
              const query = dock[i];
              const ours = query?.data;
              const label = `${dayLabel(d)}${ourPlayersSuffix(ours)}`;
              const press = () => !disabled && onGo(d);
              const space = selected ? spaceKey(press) : undefined;
              return (
                <Pressable
                  // biome-ignore lint/suspicious/noArrayIndexKey: by position, the shown day stays the middle item, so a new date keeps its measured layout.
                  key={i}
                  // One keyboard / screen-reader stop, the selected day; the others stay tappable. Web:
                  // the rest leave the Tab order and arrows step the day (focus stays on the middle
                  // item, the new selection). Native: the rest are hidden and the day is adjustable.
                  accessibilityRole={web ? 'radio' : selected ? 'adjustable' : 'button'}
                  accessibilityLabel={!web && selected ? `${label}, day` : label}
                  tabIndex={web ? (selected ? 0 : -1) : undefined}
                  aria-hidden={web || selected ? undefined : true}
                  accessibilityActions={!web && selected ? ADJUST : undefined}
                  onAccessibilityAction={
                    selected ? (e) => step(e.nativeEvent.actionName) : undefined
                  }
                  onKeyDown={
                    web && selected
                      ? (e) => {
                          if (step(e.nativeEvent.key)) e.preventDefault();
                          else space?.(e);
                        }
                      : undefined
                  }
                  // Focus can scroll the strip; leaving it puts the selected day back in the middle. A press
                  // on another day moves focus there on mousedown: re-centring then would scroll the
                  // target out from under the pointer, and its onPress re-centres anyway.
                  onBlur={
                    web && selected
                      ? (e) => {
                          const { target, relatedTarget: to } =
                            e.nativeEvent as unknown as FocusEvent;
                          const group = (n: unknown) =>
                            n instanceof Element ? n.closest('[role="radiogroup"]') : null;
                          if (to === null || group(to) !== group(target)) centre();
                        }
                      : undefined
                  }
                  // Not aria-current="date": that means today's date, and the shown day often isn't.
                  aria-checked={web ? selected : undefined}
                  // Web: a day still loading its first answer (and with it its dot) says so.
                  aria-busy={web && !ours && query?.fetchStatus === 'fetching' ? true : undefined}
                  aria-selected={web ? undefined : selected}
                  aria-disabled={off}
                  disabled={off}
                  onPress={press}
                  onLayout={selected ? laidOut(setMid) : undefined}
                  style={(state) => ({
                    minWidth: cell,
                    alignItems: 'center',
                    // Large fonts can outgrow the cell: neighbours keep a gap.
                    paddingHorizontal: t.space.xs,
                    borderBottomLeftRadius: t.radius.control,
                    borderBottomRightRadius: t.radius.control,
                    backgroundColor: pressTint(t, state),
                  })}
                >
                  {/* The selected day's bar on the dock's top edge, under the hairline. */}
                  <View
                    style={{
                      alignSelf: 'stretch',
                      height: t.layout.markBar,
                      backgroundColor: selected ? t.colors.accent : undefined,
                    }}
                  />
                  <Text
                    style={{
                      color,
                      paddingTop: t.space.xs,
                      ...t.type.label,
                    }}
                  >
                    {stripTopLabel(d)}
                  </Text>
                  <Text
                    style={{
                      color,
                      fontVariant: ['tabular-nums'],
                      paddingBottom: t.space.xs,
                      ...t.type.heading,
                    }}
                  >
                    {Number(d.slice(8))}
                  </Text>
                  {/* This night has your players: amber on the selected day, gray on the rest (most nights have a dot). */}
                  <View
                    style={{
                      width: t.layout.dayDot,
                      height: t.layout.dayDot,
                      marginBottom: t.layout.dayDotGap,
                      borderRadius: t.radius.full,
                      backgroundColor: hasOurPlayers(ours) ? color : undefined,
                    }}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        {trailing}
      </View>
    </View>
  );
}
