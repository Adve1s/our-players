import { useEffect, useRef } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { useReducedMotion, useTheme } from '../theme';

// A placeholder's opacity: a slow pulse, held still under reduce motion.
export function usePulse(): Animated.Value {
  const t = useTheme();
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    pulse.setValue(1);
    if (reduced) return;
    const half = t.motion.pulse / 2;
    // Web has no native animated module.
    const native = Platform.OS !== 'web';
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: t.opacity.dimmed,
          duration: half,
          useNativeDriver: native,
        }),
        Animated.timing(pulse, { toValue: 1, duration: half, useNativeDriver: native }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [reduced, pulse, t.motion.pulse, t.opacity.dimmed]);
  return pulse;
}

// A placeholder bar, as tall as a line of small text by default.
export function Bar({ width, height }: { width: number | `${number}%`; height?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        height: height ?? t.space.md,
        width,
        backgroundColor: t.colors.border,
        borderRadius: t.radius.full,
      }}
    />
  );
}

// Today and the game page load as two game-box shapes, a plate over three rows; the player page as its
// own: the hero's chip, name, role and facts line on the page, then a box of rows.
export function Skeleton({ shape = 'games' }: { shape?: 'games' | 'player' }) {
  const t = useTheme();
  const pulse = usePulse();
  const line = (width: `${number}%`, height?: number) => <Bar width={width} height={height} />;
  const box = {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.sheet,
    overflow: 'hidden',
  } as const;
  const rows = (
    <View style={{ padding: t.space.lg, gap: t.space.lg }}>
      {line('70%')}
      {line('85%')}
      {line('55%')}
    </View>
  );
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[t.column, { padding: t.layout.gutter, gap: t.space.md, opacity: pulse }]}
    >
      {shape === 'player' ? (
        <>
          <View style={{ paddingHorizontal: t.space.xs, gap: t.space.sm }}>
            {line('20%')}
            {line('60%', t.space.xl)}
            {line('45%')}
            {line('55%')}
          </View>
          <View style={box}>{rows}</View>
        </>
      ) : (
        [0, 1].map((i) => (
          <View key={i} style={box}>
            {/* As tall as a card's side header (status over league), at any font size, so nothing shifts. */}
            <View
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              style={{
                paddingVertical: t.space.sm,
                backgroundColor: t.colors.plate,
                borderBottomWidth: t.layout.hairline,
                borderBottomColor: t.colors.border,
              }}
            >
              <Text style={t.type.bodyStrong}> </Text>
              <Text style={t.type.meta}> </Text>
            </View>
            {rows}
          </View>
        ))
      )}
    </Animated.View>
  );
}
