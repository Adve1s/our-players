import { useRef } from 'react';
import { Platform, Pressable, Text, View, type ViewInstance } from 'react-native';
import { pressTint, useTheme } from '../theme';
import { spaceKey } from './space-key';

// One of a few views of the same page, all in sight, no wider than its words: a pill track with the chosen one raised
// in it, or with `tabs` plain headings with the chosen one underlined, for what the whole page is about. Neutral, as
// amber means "yours".
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
  tabs = false,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  tabs?: boolean;
}) {
  const t = useTheme();
  const items = useRef<(ViewInstance | null)[]>([]);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        maxWidth: '100%',
        gap: tabs ? t.space.xl : 0,
      }}
    >
      {/* The track is drawn inside the 48 dp target, so it stays slim. */}
      {tabs ? null : (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: t.space.xs,
            bottom: t.space.xs,
            backgroundColor: t.colors.plate,
            borderRadius: t.radius.full,
          }}
        />
      )}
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
            style={{
              minWidth: t.layout.target,
              minHeight: t.layout.target,
              // A single word would break in the middle; a label of two takes a second line instead.
              flexShrink: o.label.includes(' ') ? 1 : 0,
              ...(tabs ? {} : { paddingVertical: 2 * t.space.xs, paddingHorizontal: t.space.xs }),
            }}
          >
            {(state) => (
              <View
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  ...(tabs
                    ? {
                        borderBottomWidth: t.layout.markBar,
                        borderColor: selected ? t.colors.text : 'transparent',
                        backgroundColor: pressTint(t, state),
                      }
                    : {
                        // So "Playoffs | Regular season" breaks no word at 206 dp.
                        paddingHorizontal: t.space.md - t.space.xs / 2,
                        borderRadius: t.radius.full,
                        backgroundColor: selected ? t.colors.surface : pressTint(t, state),
                      }),
                }}
              >
                <Text
                  style={{
                    textAlign: 'center',
                    color: selected ? t.colors.text : t.colors.textMuted,
                    ...(tabs ? t.type.heading : t.type.bodyStrong),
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
