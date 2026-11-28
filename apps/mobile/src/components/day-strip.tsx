import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  type LayoutRectangle,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  dayLabel,
  stripCell,
  stripDays,
  stripOffset,
  stripStep,
  stripTopLabel,
} from '../lib/format';
import { laidOut } from '../lib/laid-out';
import { pressTint, useTheme } from '../theme';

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
  // biome-ignore lint/correctness/useExhaustiveDependencies: on mount only; later moves are measured.
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ x: start, animated: false });
  }, []);
  const centre = () => {
    if (width > 0 && mid)
      scroller.current?.scrollTo({ x: mid.x + mid.width / 2 - width / 2, animated: false });
  };
  // Also on a new date with the same layout: a strip the user scrolled re-centres on the new day, and
  // on a step that settled without its day (asked, or loading ending), so the shown day is back in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: date, asked and disabled are triggers, not inputs.
  useEffect(() => {
    if (!disabled) centre();
  }, [date, asked, disabled, width, mid]);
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
          >
            {days.map((d, i) => {
              const selected = d === date;
              const color = selected ? t.colors.accent : t.colors.text;
              // A day disabled under focus can drop it to <body> on web: the focused day stays
              // enabled while the next day loads, and its press and steps wait instead.
              const off = disabled && !(web && selected);
              return (
                <Pressable
                  // biome-ignore lint/suspicious/noArrayIndexKey: by position, the shown day stays the middle item, so a new date keeps its measured layout.
                  key={i}
                  // One keyboard / screen-reader stop, the selected day; the others stay tappable. Web:
                  // the rest leave the Tab order and arrows step the day (focus stays on the middle
                  // item, the new selection). Native: the rest are hidden and the day is adjustable.
                  accessibilityRole={web ? 'radio' : selected ? 'adjustable' : 'button'}
                  accessibilityLabel={!web && selected ? `${dayLabel(d)}, day` : dayLabel(d)}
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
                  aria-selected={web ? undefined : selected}
                  aria-disabled={off}
                  disabled={off}
                  onPress={() => !disabled && onGo(d)}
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
                      color: selected ? color : t.colors.textMuted,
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
