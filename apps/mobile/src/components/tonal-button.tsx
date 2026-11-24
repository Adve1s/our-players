import { Pressable, Text } from 'react-native';
import { useTheme } from '../theme';

// The neutral filled button of empty and error states: quieter than the content, and not amber,
// which means "yours". 48 px tall at least, Android's touch-target minimum.
export function TonalButton({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: t.colors.fill,
        borderRadius: t.radius.control,
        minHeight: t.layout.target,
        justifyContent: 'center',
        paddingVertical: t.space.sm,
        paddingHorizontal: t.space.lg,
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      <Text style={{ color: t.colors.text, textAlign: 'center', ...t.type.bodyStrong }}>
        {label}
      </Text>
    </Pressable>
  );
}
