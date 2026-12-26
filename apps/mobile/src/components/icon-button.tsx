import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable } from 'react-native';
import { pressTint, useTheme } from '../theme';

// A bar's icon at a 48 dp round target: Back, Home and Today's three pages.
export function IconButton({
  icon,
  label,
  onPress,
  onFocus,
  muted = false,
  marginLeft,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  onFocus?: () => void;
  muted?: boolean;
  marginLeft?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onFocus={onFocus}
      style={(state) => ({
        width: t.layout.target,
        height: t.layout.target,
        marginLeft,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: t.radius.full,
        backgroundColor: pressTint(t, state),
      })}
    >
      <Ionicons name={icon} size={t.icon.bar} color={muted ? t.colors.textMuted : t.colors.text} />
    </Pressable>
  );
}
