import { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme, useWindowDimensions } from 'react-native';
import { type Colors, dark, light, type Sky, type Tone, WIDE } from './tokens';

export const useDark = (): boolean => useColorScheme() === 'dark';
export const useSky = (): Sky => (useDark() ? dark : light);

// Which part of the sky the words stand on; ui/sky.tsx's bands set it.
export const ToneContext = createContext<Tone>('day');
export function useColors(): Colors {
  const sky = useSky();
  return sky[useContext(ToneContext)];
}

// `tight`: so narrow, or its text so large, that a drawing beside a line would leave the words no room.
export function useRoom(): { width: number; wide: boolean; tight: boolean; fontScale: number } {
  const { width, fontScale } = useWindowDimensions();
  return { width, wide: width >= WIDE, tight: width / Math.max(1, fontScale) < 270, fontScale };
}

// react-native-web adds `hovered` to Pressable's state; Android never sets it.
export const tint = (
  c: Colors,
  { pressed, hovered }: { pressed: boolean; hovered?: boolean },
): string | undefined => (pressed ? c.pressed : hovered ? c.hover : undefined);

// null until the system answers, so nothing moves before we know it may.
export function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (live) setReduced(on);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduced;
}
