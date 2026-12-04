import type { LayoutChangeEvent, LayoutRectangle } from 'react-native';

// A screen covered by a pushed page lays out at 0 (web hides it), and sizes stored from that would lay
// the first frames after Back out from zeros; so a 0 width or height is skipped and the last size kept.
export function laidOut(set: (layout: LayoutRectangle) => void) {
  return (e: LayoutChangeEvent): void => {
    const { layout } = e.nativeEvent;
    if (layout.width > 0 && layout.height > 0) set(layout);
  };
}
