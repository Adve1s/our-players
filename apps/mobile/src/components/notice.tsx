import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { pressTint, useTheme } from '../theme';

// A slim notice: a hairline-outlined surface (the dark fill read as a plate without its box), a muted
// icon, a line and an ink action. One shape for Today's failed refresh, failed step and offline, and a hidden player.
// `alert` announces it at once (an error); otherwise its text is a polite live region.
export function Notice({
  icon,
  text,
  action,
  alert = false,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  text: string;
  action?: { label: string; accessibilityLabel?: string; onPress: () => void };
  alert?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole={alert ? 'alert' : undefined}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        // One height with or without an action, so the line sits at the same place either way.
        minHeight: t.layout.target,
        alignContent: 'center',
        columnGap: t.space.sm,
        backgroundColor: t.colors.surface,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        borderRadius: t.radius.control,
        paddingHorizontal: t.space.md,
        paddingVertical: t.space.md - t.layout.hairline,
      }}
    >
      <Ionicons name={icon} size={t.icon.inline} color={t.colors.textMuted} />
      <Text
        aria-live={alert ? undefined : 'polite'}
        style={{ flex: 1, color: t.colors.text, ...t.type.meta }}
      >
        {text}
      </Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          onPress={action.onPress}
          style={(state) => ({
            minHeight: t.layout.target,
            // The target reaches through the box's padding and hairline, so one line of text keeps the 48 px box.
            marginVertical: -t.space.md,
            justifyContent: 'center',
            paddingHorizontal: t.space.sm,
            marginRight: -t.space.sm,
            borderRadius: t.radius.control,
            backgroundColor: pressTint(t, state),
          })}
        >
          <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
