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
import { dayLabel, stripCell, stripDays, stripOffset, stripStep } from '../lib/format';
import { pressTint, useTheme } from '../theme';

type Props = {
  date: string;
  disabled: boolean;
  onGo: (date: string) => void;
  // A cell after the days, outside their radio group (Today's Latest cell), `target + sm` wide.
  trailing?: ReactNode;
};

const web = Platform.OS === 'web';
const ADJUST = [{ name: 'increment' }, { name: 'decrement' }];

// Calendar days around the shown one; the window and its centre move with `date`. Today docks it
// above the tab bar, so its chrome is the bar's: the surface colour and a hairline on top.
export function DayStrip({ date, disabled, onGo, trailing }: Props) {
  const t = useTheme();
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
  const item = t.layout.target + t.space.sm;
  const view = width || Math.min(screenWidth, t.layout.maxWidth) - (trailing ? item : 0);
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
  // Also on a new date with the same layout: a strip the user scrolled re-centres on the new day.
  // biome-ignore lint/correctness/useExhaustiveDependencies: date is the trigger, not an input.
  useEffect(centre, [date, width, mid]);
  // True when the key or action is a step, so the caller can swallow it even while disabled.
  const step = (key: string) => {
    const to = stripStep(date, key);
    if (to && !disabled) onGo(to);
    return to !== null;
  };
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderTopWidth: t.layout.hairline,
        borderTopColor: t.colors.border,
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
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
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
                  onLayout={selected ? (e) => setMid(e.nativeEvent.layout) : undefined}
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
                      paddingTop: t.space.sm,
                      ...t.type.label,
                    }}
                  >
                    {dayLabel(d).slice(0, 3)}
                  </Text>
                  <Text
                    style={{
                      color,
                      fontVariant: ['tabular-nums'],
                      paddingBottom: t.space.sm,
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
