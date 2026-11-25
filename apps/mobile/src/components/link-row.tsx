import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text } from 'react-native';
import { pressTint, useTheme } from '../theme';

// A row that goes somewhere (the privacy page) or opens more in place (more countries): ink with a
// chevron, not amber, which means "yours". `expanded` makes it a toggle, its chevron down or up.
export function LinkRow({
  label,
  onPress,
  role = 'button',
  expanded,
}: {
  label: string;
  onPress: () => void;
  role?: 'button' | 'link';
  expanded?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      aria-expanded={expanded}
      onPress={onPress}
      style={(state) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: t.space.sm,
        minHeight: t.layout.target,
        // The tint reaches a little past the text.
        marginHorizontal: -t.space.sm,
        paddingHorizontal: t.space.sm,
        borderRadius: t.radius.control,
        backgroundColor: pressTint(t, state),
      })}
    >
      <Text style={{ flexShrink: 1, color: t.colors.text, ...t.type.bodyStrong }}>{label}</Text>
      <Ionicons
        name={expanded === undefined ? 'chevron-forward' : expanded ? 'chevron-up' : 'chevron-down'}
        size={t.icon.inline}
        color={t.colors.textMuted}
      />
    </Pressable>
  );
}
