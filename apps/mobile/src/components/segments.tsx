import { useRef } from 'react';
import { Platform, Pressable, Text, View, type ViewInstance } from 'react-native';
import { pressTint, useTheme } from '../theme';
import { spaceKey } from './space-key';

// One of a few views of the same page, all in sight: a recessed track, the chosen one raised in it. Neutral, as amber
// means "yours".
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const t = useTheme();
  const items = useRef<(ViewInstance | null)[]>([]);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        backgroundColor: t.colors.plate,
        borderRadius: t.radius.control,
      }}
    >
      {options.map((o, i) => {
        const selected = o.value === value;
        const press = () => {
          if (!selected) onChange(o.value);
        };
        const space = spaceKey(press);
        // Web: one Tab stop, and the arrows move the choice, as in any radio group. Native never calls it.
        const step = (key: string) => {
          const by =
            key === 'ArrowRight' || key === 'ArrowDown'
              ? 1
              : key === 'ArrowLeft' || key === 'ArrowUp'
                ? -1
                : 0;
          const to = (i + by + options.length) % options.length;
          const next = options[to];
          if (by === 0 || !next) return false;
          onChange(next.value);
          items.current[to]?.focus();
          return true;
        };
        return (
          <Pressable
            key={o.value}
            ref={(node) => {
              items.current[i] = node;
            }}
            accessibilityRole="radio"
            aria-checked={selected}
            accessibilityLabel={o.label}
            tabIndex={Platform.OS === 'web' ? (selected ? 0 : -1) : undefined}
            onPress={press}
            onKeyDown={
              space &&
              ((e) => {
                const { key, altKey, ctrlKey, metaKey } = e.nativeEvent;
                // Alt+Left is the browser's Back.
                if (altKey || ctrlKey || metaKey) return;
                if (step(key)) e.preventDefault();
                else space(e);
              })
            }
            // The whole track is the target; the choice is drawn a little inside it.
            style={{ flex: 1, minHeight: t.layout.target, padding: t.space.xs }}
          >
            {(state) => (
              <View
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  paddingVertical: t.space.xs,
                  borderRadius: t.radius.control - t.space.xs / 2,
                  backgroundColor: selected ? t.colors.surface : pressTint(t, state),
                }}
              >
                <Text
                  style={{
                    textAlign: 'center',
                    color: selected ? t.colors.text : t.colors.textMuted,
                    ...(selected ? t.type.bodyStrong : t.type.body),
                  }}
                >
                  {o.label}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
