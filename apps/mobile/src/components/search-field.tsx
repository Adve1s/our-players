import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Pressable, TextInput, type TextInputInstance, View } from 'react-native';
import { useTheme } from '../theme';

export function SearchField({
  value,
  onChangeText,
  label,
  maxLength,
  disabled = false,
  autoFocus = false,
}: {
  value: string;
  onChangeText: (s: string) => void;
  label: string;
  maxLength?: number;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const t = useTheme();
  // Disabled greys the icon and text; Clear stays live, so a query typed before can still go.
  const ink = disabled ? t.colors.textDisabled : t.colors.textMuted;
  const [focused, setFocused] = useState(false);
  const input = useRef<TextInputInstance>(null);
  const border = focused ? 2 * t.layout.hairline : t.layout.hairline;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.sm,
        minHeight: t.layout.target,
        backgroundColor: t.colors.surface,
        // A muted ink border is the focus indicator: ≥ 3:1, not the brightest stroke in dark, and not
        // amber ("yours"); the padding takes up its extra width, so the text doesn't move.
        borderWidth: border,
        borderColor: focused ? t.colors.textMuted : t.colors.border,
        borderRadius: t.radius.control,
        paddingHorizontal: t.space.md + 2 * t.layout.hairline - border,
      }}
    >
      <Ionicons name="search" size={t.icon.inline} color={ink} />
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChangeText}
        placeholder={label}
        accessibilityLabel={label}
        maxLength={maxLength}
        autoFocus={autoFocus}
        editable={!disabled}
        aria-disabled={disabled}
        autoCorrect={false}
        placeholderTextColor={ink}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          flex: 1,
          // Web inputs keep their intrinsic width (~200 px) otherwise, pushing Clear out of a narrow field.
          minWidth: 0,
          alignSelf: 'stretch',
          color: disabled ? t.colors.textDisabled : t.colors.text,
          ...t.type.body,
          // A 0-width solid outline hides the browser's own focus ring (style auto ignores width).
          outlineStyle: 'solid',
          outlineWidth: 0,
          paddingVertical: t.space.sm,
          // Android's own inset would push the text off the icon gap.
          paddingHorizontal: 0,
        }}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          // Clear goes with the query; focus moves to the field rather than falling to the page.
          onPress={() => {
            onChangeText('');
            input.current?.focus();
          }}
          // The icon is small; the slop makes its target full size.
          hitSlop={(t.layout.target - t.icon.bar) / 2}
          style={({ pressed }) => ({ opacity: pressed ? t.opacity.pressed : 1 })}
        >
          <Ionicons name="close-circle" size={t.icon.bar} color={t.colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}
