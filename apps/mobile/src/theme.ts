import { useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform, useColorScheme, useWindowDimensions } from 'react-native';
import {
  type Colors,
  dark as darkColors,
  darkTeams,
  icon,
  layout,
  light as lightColors,
  lightTeams,
  motion,
  opacity,
  radius,
  space,
  type Teams,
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
  opacity: typeof opacity;
  column: typeof column;
  teams: Teams;
  dark: boolean;
};

// Wide windows: every screen's content sits in one centered column.
const column = { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' } as const;
const shared = { space, radius, type, motion, icon, layout, opacity, column };
const light: Theme = { colors: lightColors, teams: lightTeams, ...shared, dark: false };
const dark: Theme = { colors: darkColors, teams: darkTeams, ...shared, dark: true };

// Web's stack header spans the window; its buttons sit this far in from each side, so on a wide window
// they line up with the content column (as Today's header icons do). Phone widths: 0.
export function useHeaderInset(): number {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' ? Math.max(0, (width - layout.maxWidth) / 2) : 0;
}

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

// react-native-web adds `hovered` to Pressable's state; Android never sets it, so there it's press only.
type PressState = { pressed: boolean; hovered?: boolean };

// Press and web-hover feedback for a row or button: a translucent tint over whatever it sits on.
// The mark buttons and the search field's clear button dim with opacity.pressed instead.
export function pressTint(t: Theme, { pressed, hovered }: PressState): string | undefined {
  return pressed ? t.colors.pressed : hovered ? t.colors.hover : undefined;
}

// Press and hover shared by Pressables that act as one row, keyed by row: a box score row's name and
// stats halves, or a search row's name and the space behind its star, tint together.
export function useRowPress(t: Theme) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const leave = (key: string) => (k: string | null) => (k === key ? null : k);
  return {
    tint: (key: string) => pressTint(t, { pressed: pressed === key, hovered: hovered === key }),
    handlers: (key: string) => ({
      onHoverIn: () => setHovered(key),
      onHoverOut: () => setHovered(leave(key)),
      onPressIn: () => setPressed(key),
      onPressOut: () => setPressed(leave(key)),
    }),
  };
}

// One listener for the whole app, on from its first reader.
let reduced = false;
let listening = false;
const readers = new Set<() => void>();
function subscribeReduced(reader: () => void) {
  readers.add(reader);
  if (!listening) {
    listening = true;
    const update = (on: boolean) => {
      reduced = on;
      for (const read of readers) read();
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(update);
    AccessibilityInfo.addEventListener('reduceMotionChanged', update);
  }
  return () => {
    readers.delete(reader);
  };
}

// false until the system answers, so the first frame may animate; with reduce motion on, show end states.
export const useReducedMotion = (): boolean =>
  useSyncExternalStore(subscribeReduced, () => reduced);
