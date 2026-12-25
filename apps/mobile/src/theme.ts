import { useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme, useWindowDimensions } from 'react-native';
import { type Colors, dark, light, SIDE_RAIL, WIDE } from './tokens';

export const useDark = (): boolean => useColorScheme() === 'dark';
export const useColors = (): Colors => (useDark() ? dark : light);

// `width`: what a page has, beside the side rail on a wide window.
// `tight`: so narrow, or its text so large, that a drawing beside a line would leave the words no room.
export function useRoom(): { width: number; wide: boolean; tight: boolean; fontScale: number } {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= WIDE;
  return {
    width: wide ? width - SIDE_RAIL : width,
    wide,
    tight: width / Math.max(1, fontScale) < 270,
    fontScale,
  };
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
