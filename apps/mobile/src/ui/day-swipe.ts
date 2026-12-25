import { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  type GestureResponderEvent,
  PanResponder,
  Platform,
} from 'react-native';
import { swipeClaims, swipeFollow, swipeStep } from '../lib/day-swipe';

const web = Platform.OS === 'web';

// A sideways drag on the page steps a night: left for the next, right for the one before. The arrows by the date are
// the same step for a keyboard or a screen reader.
export function useDaySwipe(onStep: (key: 'increment' | 'decrement') => void) {
  const shift = useRef(new Animated.Value(0)).current;
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  });
  const responder = useRef(
    (() => {
      let start = { x: 0, y: 0 };
      // On web a mouse drag selects text, so only a touch swipes.
      const touch = (e: GestureResponderEvent) =>
        !web || ((e.nativeEvent as unknown as { type?: string }).type ?? '').startsWith('touch');
      const drag = (g: { moveX: number; moveY: number; vx: number }) => ({
        x0: start.x,
        dx: g.moveX - start.x,
        dy: g.moveY - start.y,
        vx: g.vx,
        width: Dimensions.get('window').width,
      });
      const settle = () => {
        // The finger moved it, so easing back is its answer, reduced motion or not; it is over at once.
        Animated.timing(shift, { toValue: 0, duration: 120, useNativeDriver: !web }).start();
      };
      return PanResponder.create({
        onStartShouldSetPanResponderCapture: (e) => {
          start = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          return false;
        },
        onMoveShouldSetPanResponderCapture: (e, g) => touch(e) && swipeClaims(drag(g)),
        onPanResponderMove: (_e, g) => shift.setValue(swipeFollow(drag(g).dx)),
        onPanResponderRelease: (_e, g) => {
          const key = swipeStep(drag(g));
          settle();
          if (key) step.current(key);
        },
        onPanResponderTerminate: settle,
      });
    })(),
  ).current;
  return { handlers: responder.panHandlers, style: { transform: [{ translateX: shift }] } };
}
