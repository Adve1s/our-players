import type { League } from '@our-players/shared';
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { kitOf } from '../lib/kits';
import { useColors } from '../theme';

// A team: a planet banded in its colours, never its logo. A drawing, so whoever places it names the team.
export function Planet({ league, abbrev, size }: { league: League; abbrev: string; size: number }) {
  const c = useColors();
  const id = `p${useId().replace(/\W/g, '')}`;
  const k = kitOf(league, abbrev);
  const big = size >= 60;
  return (
    <View aria-hidden style={{ width: size, height: size, pointerEvents: 'none' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <ClipPath id={id}>
            <Circle cx={50} cy={50} r={47} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${id})`}>
          <Path d="M0 0 H100 V100 H0 Z" fill={k.base} />
          {big ? (
            <>
              <Path d="M-4 46 Q50 66 104 26 V42 Q50 82 -4 62 Z" fill={k.trim} />
              <Path d="M-4 66 Q50 86 104 46 V52 Q50 92 -4 72 Z" fill={k.second} />
              <Path d="M-4 24 Q50 40 104 6 V10 Q50 44 -4 28 Z" fill={k.second} opacity={0.75} />
              {/* The night side. */}
              <Path d="M62 0 Q92 50 48 100 H100 V0 Z" fill="#000000" opacity={0.22} />
            </>
          ) : (
            // Small, one broad band is all that reads.
            <Path d="M-4 42 Q50 62 104 26 V50 Q50 86 -4 66 Z" fill={k.trim} />
          )}
        </G>
        {/* A dark planet in a dark sky, a white band on a pale one: the edge holds either. */}
        <Circle
          cx={50}
          cy={50}
          r={47}
          fill="none"
          stroke={c.muted}
          strokeWidth={big ? 1.2 : 5}
          opacity={0.8}
        />
      </Svg>
    </View>
  );
}
