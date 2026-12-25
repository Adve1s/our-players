import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import { ToneContext, useDark, useRoom, useSky } from '../theme';
import { HORIZON, type Tone } from '../tokens';

// A stretch of one sky. Whatever stands in it takes its inks from it.
export function Band({
  tone,
  style,
  children,
}: {
  tone: Tone;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const sky = useSky();
  return (
    <ToneContext.Provider value={tone}>
      <View style={[{ backgroundColor: sky[tone].wall }, style]}>{children}</View>
    </ToneContext.Provider>
  );
}

// Between two skies: dawn, going down the page from the morning into the night, or dusk, out of it. No words in it.
export function Horizon({ dusk = false, height }: { dusk?: boolean; height?: number }) {
  const dark = useDark();
  const { wide } = useRoom();
  const colors = dark ? HORIZON.dark : HORIZON.light;
  const [a, b, ...rest] = dusk ? [...colors].reverse() : colors;
  if (!a || !b) return null;
  return (
    <LinearGradient
      aria-hidden
      colors={[a, b, ...rest]}
      // Laid a pixel over its neighbours: where the screen's pixels don't fall on whole ones, a seam would show.
      style={{ height: (height ?? (wide ? 130 : 150)) + 2, marginVertical: -1 }}
    />
  );
}
