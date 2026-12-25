import { type ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { useColors, useReducedMotion } from '../theme';
import { Hanger, SHIRT_RATIO } from './shirt';

// A steel tube, lit from above.
export function Rail() {
  const c = useColors();
  return (
    <View aria-hidden style={{ alignSelf: 'stretch' }}>
      <View style={{ height: 3, backgroundColor: c.railTop }} />
      <View style={{ height: 4, backgroundColor: c.railBottom }} />
    </View>
  );
}

// The bench's plank, and its front edge.
export function Plank() {
  const c = useColors();
  return (
    <View aria-hidden style={{ alignSelf: 'stretch' }}>
      <View style={{ height: 7, backgroundColor: c.bench }} />
      <View style={{ height: 4, backgroundColor: c.benchEdge }} />
    </View>
  );
}

// The one moment that moves by itself: a shirt just hung up swings to rest, each a little after the last.
export function Hanging({
  width,
  order = 0,
  children,
}: {
  width: number;
  order?: number;
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const swing = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced !== false) return;
    const native = Platform.OS !== 'web';
    const to = (toValue: number, duration: number) =>
      Animated.timing(swing, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: native,
      });
    const run = Animated.sequence([
      Animated.delay(Math.min(order, 6) * 70),
      to(1, 170),
      to(-0.55, 340),
      to(0.25, 320),
      to(0, 300),
    ]);
    run.start();
    return () => run.stop();
  }, [reduced, swing, order]);
  const hook = width * 0.19;
  return (
    <Animated.View
      style={{
        width,
        height: hook + width * SHIRT_RATIO - width * 0.09,
        transformOrigin: 'top',
        transform: [
          {
            rotate: swing.interpolate({ inputRange: [-1, 1], outputRange: ['-3.5deg', '3.5deg'] }),
          },
        ],
      }}
    >
      <Hanger width={width} />
      {/* The collar sits up on the hanger's arms. */}
      {children ? <View style={{ marginTop: -width * 0.09 }}>{children}</View> : null}
    </Animated.View>
  );
}
