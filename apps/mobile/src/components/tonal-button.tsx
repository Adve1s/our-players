import { Pressable, Text, View } from 'react-native';
import { pressTint, useTheme } from '../theme';

// The neutral filled button of empty and error states: quieter than the content, and not amber,
// which means "yours". 48 px tall at least, Android's touch-target minimum.
export function TonalButton({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    // The fill sits under the button, so the press tint darkens it rather than replacing it.
    <View style={{ backgroundColor: t.colors.fill, borderRadius: t.radius.control }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={(state) => ({
          borderRadius: t.radius.control,
          minHeight: t.layout.target,
          justifyContent: 'center',
          paddingVertical: t.space.sm,
          paddingHorizontal: t.space.lg,
          backgroundColor: pressTint(t, state),
        })}
      >
        <Text style={{ color: t.colors.text, textAlign: 'center', ...t.type.bodyStrong }}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}
