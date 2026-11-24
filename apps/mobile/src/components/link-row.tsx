import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text } from 'react-native';
import { pressTint, useTheme } from '../theme';

// A row that goes somewhere (more countries, the privacy page): ink with a chevron, not amber,
// which means "yours".
export function LinkRow({
  label,
  onPress,
  role = 'button',
}: {
  label: string;
  onPress: () => void;
  role?: 'button' | 'link';
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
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
      <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
    </Pressable>
  );
}
