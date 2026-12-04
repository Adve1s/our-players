import type { LayoutChangeEvent, LayoutRectangle } from 'react-native';
import { describe, expect, it } from 'vitest';
import { laidOut } from '../src/lib/laid-out';

const event = (layout: LayoutRectangle) => ({ nativeEvent: { layout } }) as LayoutChangeEvent;

describe('laidOut', () => {
  it('passes a measured layout on', () => {
    const seen: LayoutRectangle[] = [];
    laidOut((l) => seen.push(l))(event({ x: 4, y: 8, width: 320, height: 44 }));
    expect(seen).toEqual([{ x: 4, y: 8, width: 320, height: 44 }]);
  });

  // A screen covered by a pushed page reports zeros; the last real size has to survive until Back.
  it('skips a layout with a 0 width or height, so the last value stays', () => {
    const seen: number[] = [];
    const on = laidOut((l) => seen.push(l.width));
    on(event({ x: 0, y: 0, width: 320, height: 44 }));
    on(event({ x: 0, y: 0, width: 0, height: 0 }));
    on(event({ x: 0, y: 0, width: 0, height: 44 }));
    on(event({ x: 0, y: 0, width: 320, height: 0 }));
    on(event({ x: 0, y: 0, width: 300, height: 44 }));
    expect(seen).toEqual([320, 300]);
  });
});
