import { useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import {
  type Colors,
  dark as darkColors,
  icon,
  layout,
  light as lightColors,
  motion,
  opacity,
  radius,
  shadow,
  space,
  teams,
  type,
} from './tokens';

export type Theme = {
  colors: Colors;
  space: typeof space;
  radius: typeof radius;
  type: typeof type;
  motion: typeof motion;
  icon: typeof icon;
  layout: typeof layout;
  shadow: typeof shadow;
  opacity: typeof opacity;
  column: typeof column;
  teams: typeof teams;
  dark: boolean;
};

// Wide windows: every screen's content sits in one centered column.
const column = { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' } as const;
const shared = { space, radius, type, motion, icon, layout, shadow, opacity, column, teams };
const light: Theme = { colors: lightColors, ...shared, dark: false };
const dark: Theme = { colors: darkColors, ...shared, dark: true };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

// react-native-web adds `hovered` to Pressable's state; Android never sets it, so there it's press only.
type PressState = { pressed: boolean; hovered?: boolean };

// Press and web-hover feedback for a row or button: a translucent tint over whatever it sits on.
// Icon-only buttons dim with opacity.pressed instead.
export function pressTint(t: Theme, { pressed, hovered }: PressState): string | undefined {
  return pressed ? t.colors.pressed : hovered ? t.colors.hover : undefined;
}

// false until the system answers, so the first frame may animate; with reduce motion on, show end states.
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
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
