import { useEffect, useRef } from 'react';
import { Animated, Platform, View } from 'react-native';
import { useReducedMotion, useTheme } from '../theme';

// Today and the game page load as two game-box shapes, a plate over three rows; the player page as its
// own: the hero's chip, name and role on the page, the facts box, then a box of rows.
export function Skeleton({ shape = 'games' }: { shape?: 'games' | 'player' }) {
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
  const line = (width: `${number}%`, height: number = t.space.md) => (
    <View
      style={{
        height,
        width,
        backgroundColor: t.colors.border,
        borderRadius: t.radius.full,
      }}
    />
  );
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
          </View>
          <View style={[box, { flexDirection: 'row', padding: t.space.lg, gap: t.space.lg }]}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={{ flex: 1, gap: t.space.sm }}>
                {line('50%')}
                {line('80%')}
              </View>
            ))}
          </View>
          <View style={box}>{rows}</View>
        </>
      ) : (
        [0, 1].map((i) => (
          <View key={i} style={box}>
            <View style={{ height: t.layout.target, backgroundColor: t.colors.plate }} />
            {rows}
          </View>
        ))
      )}
    </Animated.View>
  );
}
