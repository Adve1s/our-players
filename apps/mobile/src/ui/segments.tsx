import { type ReactNode, useRef } from 'react';
import { type KeyDownEvent, Platform, Pressable, View, type ViewInstance } from 'react-native';
import { tint, useColors } from '../theme';
import { layout, space } from '../tokens';
import { Txt } from './text';

// One of a few, side by side. A radio group: on web the arrow keys move the choice, Tab leaves it.
export function Segments<V extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: V; label: string; mark?: ReactNode }[];
  value: V;
  onChange: (v: V) => void;
}) {
  const c = useColors();
  const items = useRef<(ViewInstance | null)[]>([]);
  const key = (i: number) => (e: KeyDownEvent) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.nativeEvent.key];
    const pick = by
      ? (i + by + options.length) % options.length
      : e.nativeEvent.key === ' '
        ? i
        : null;
    const next = pick === null ? undefined : options[pick];
    if (pick === null || !next) return;
    e.preventDefault();
    onChange(next.value);
    items.current[pick]?.focus();
  };
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            ref={(v) => {
              items.current[i] = v;
            }}
            accessibilityRole="radio"
            aria-checked={on}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.value)}
            {...(Platform.OS === 'web'
              ? { tabIndex: on ? (0 as const) : (-1 as const), onKeyDown: key(i) }
              : {})}
            style={(state) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              minHeight: layout.target,
              paddingHorizontal: space.lg,
              borderRadius: 26,
              borderWidth: 1,
              borderColor: on ? c.paint : c.muted,
              backgroundColor: on ? c.paint : tint(c, state),
            })}
          >
            {o.mark}
            <Txt v="strong" c={on ? 'onPaint' : 'ink'}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
