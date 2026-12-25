import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Animated, Platform, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useColors, useReducedMotion } from '../theme';

const native = Platform.OS !== 'web';

// How far a star reaches: a quiet night is a point, a great one a flare.
export const starSize = (glow: number, scale = 1): number =>
  Math.round((26 + 46 * Math.max(0, Math.min(1, glow))) * scale);

// One player's night. Brightness is all it says, and the words beside it say it too.
export function Star({
  glow,
  size,
  gold = false,
  hollow = false,
}: {
  glow: number;
  size: number;
  // A favorite's.
  gold?: boolean;
  // He didn't play, or hasn't yet.
  hollow?: boolean;
}) {
  const c = useColors();
  const id = `g${useId().replace(/\W/g, '')}`;
  const color = gold ? c.paint : c.star;
  // The spikes grow with the night; the core stays small.
  const arm = 20 + 26 * glow;
  const waist = 3.5 + 3 * glow;
  const spikes = `M50 ${50 - arm} Q${50 + waist * 0.6} ${50 - waist * 0.6} ${50 + arm} 50 Q${50 + waist * 0.6} ${50 + waist * 0.6} 50 ${50 + arm} Q${50 - waist * 0.6} ${50 + waist * 0.6} ${50 - arm} 50 Q${50 - waist * 0.6} ${50 - waist * 0.6} 50 ${50 - arm} Z`;
  return (
    <View aria-hidden style={{ width: size, height: size, pointerEvents: 'none' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {hollow ? (
          <Circle cx={50} cy={50} r={13} fill="none" stroke={c.muted} strokeWidth={5} />
        ) : (
          <>
            <Defs>
              <RadialGradient id={id}>
                <Stop offset="0" stopColor={color} stopOpacity={0.25 + 0.6 * glow} />
                <Stop offset="0.35" stopColor={color} stopOpacity={0.1 + 0.25 * glow} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={50} cy={50} r={50} fill={`url(#${id})`} />
            <Path d={spikes} fill={color} />
            <Circle cx={50} cy={50} r={7 + 5 * glow} fill={color} />
          </>
        )}
      </Svg>
    </View>
  );
}

// The stars come out, one after another, when a night opens. Once, and not for those who asked for less motion.
export function ComesOut({ order, children }: { order: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const out = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced === null) return;
    if (reduced) {
      out.setValue(1);
      return;
    }
    Animated.timing(out, {
      toValue: 1,
      duration: 700,
      delay: 120 + Math.min(order, 8) * 140,
      useNativeDriver: native,
    }).start();
  }, [reduced, out, order]);
  return (
    <Animated.View
      style={{
        opacity: out,
        transform: [
          { scale: out.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.2, 1.25, 1] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
