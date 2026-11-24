import Ionicons from '@expo/vector-icons/Ionicons';
import { localDate } from '@our-players/shared';
import { useLayoutEffect, useRef } from 'react';
import { Animated, Platform, Pressable, Text } from 'react-native';
import { pillLabel } from '../lib/format';
import { pressTint, useReducedMotion, useTheme } from '../theme';

// Floats over the list, above the tab bar; the screen mounts it only off the latest day. Its chevron
// points the way it goes: back from a later day, forward from an earlier one.
export function LatestPill({
  date,
  shown,
  onPress,
}: {
  date: string;
  shown: string;
  onPress: () => void;
}) {
  const t = useTheme();
  const { text, back } = pillLabel(shown, date, localDate(new Date()));
  const reduced = useReducedMotion();
  const fade = useRef(new Animated.Value(0)).current;
  // Before paint, so it never shows a frame at full opacity before fading in.
  useLayoutEffect(() => {
    if (reduced) {
      fade.setValue(1);
      return;
    }
    // Web has no native animated module.
    const anim = Animated.timing(fade, {
      toValue: 1,
      duration: t.motion.expand,
      useNativeDriver: Platform.OS !== 'web',
    });
    anim.start();
    return () => anim.stop();
  }, [reduced, fade, t.motion.expand]);
  return (
    // A raised surface: the shadow lifts it, the hairline edges it where the shadow is faint (light).
    <Animated.View
      style={{
        position: 'absolute',
        bottom: t.space.lg,
        alignSelf: 'center',
        opacity: fade,
        backgroundColor: t.colors.inverse,
        borderRadius: t.radius.full,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        boxShadow: t.shadow.float,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text}
        onPress={onPress}
        style={(state) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space.sm,
          minHeight: t.layout.target,
          paddingHorizontal: t.space.lg,
          borderRadius: t.radius.full,
          backgroundColor: pressTint(t, state),
        })}
      >
        {back ? (
          <Ionicons name="chevron-back" size={t.icon.inline} color={t.colors.onInverse} />
        ) : null}
        <Text style={{ color: t.colors.onInverse, ...t.type.bodyStrong }}>{text}</Text>
        {back ? null : (
          <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.onInverse} />
        )}
      </Pressable>
    </Animated.View>
  );
}
