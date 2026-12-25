import { useRef, useState } from 'react';
import { TextInput, type TextInputInstance, View } from 'react-native';
import { useColors } from '../theme';
import { layout, space, type } from '../tokens';
import { Icon, IconButton } from './button';

export function Field({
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
  const c = useColors();
  const [focused, setFocused] = useState(false);
  const input = useRef<TextInputInstance>(null);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 52,
        paddingLeft: space.md,
        borderRadius: 27,
        borderWidth: 2,
        borderColor: focused ? c.paint : c.muted,
        backgroundColor: c.panel,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <Icon name="search" color={c.muted} />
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
        placeholderTextColor={c.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          flex: 1,
          // Web inputs keep their intrinsic width (~200 px) otherwise, pushing Clear out of a narrow field.
          minWidth: 0,
          minHeight: layout.target,
          color: c.ink,
          fontFamily: type.body.fontFamily,
          fontSize: 17,
          paddingHorizontal: space.sm,
          paddingVertical: space.sm,
          // The box's own border is the focus mark; a 0-width solid outline hides the browser's ring.
          outlineStyle: 'solid',
          outlineWidth: 0,
        }}
      />
      {value ? (
        <IconButton
          icon="close-circle"
          label="Clear search"
          color={c.muted}
          // Clear goes with the query; focus moves to the field rather than falling to the page.
          onPress={() => {
            onChangeText('');
            input.current?.focus();
          }}
        />
      ) : null}
    </View>
  );
}
