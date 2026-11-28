import { describe, expect, it } from 'vitest';
import { swipeClaims, swipeFollow, swipeStep } from '../src/lib/day-swipe';
import { layout } from '../src/tokens';

const width = 412;
const mid = width / 2;
const drag = (dx: number, dy = 0, vx = 0, x0 = mid) => ({ x0, dx, dy, vx, width });

describe('swipeClaims', () => {
  it('takes a sideways drag past the slop', () => {
    expect(swipeClaims(drag(-(layout.swipeSlop + 1)))).toBe(true);
    expect(swipeClaims(drag(layout.swipeSlop + 1))).toBe(true);
  });

  it('leaves a drag within the slop to a press', () => {
    expect(swipeClaims(drag(layout.swipeSlop - 1))).toBe(false);
  });

  it('leaves a mostly vertical drag to the scroll (direction lock at 2:1)', () => {
    // ~20° off vertical: dx ≈ 0.36·dy.
    expect(swipeClaims(drag(36, 100))).toBe(false);
    expect(swipeClaims(drag(40, 20))).toBe(false);
    expect(swipeClaims(drag(41, 20))).toBe(true);
  });

  it('ignores a drag from either screen edge (Android back)', () => {
    expect(swipeClaims(drag(60, 0, 0, layout.swipeEdge - 1))).toBe(false);
    expect(swipeClaims(drag(-60, 0, 0, width - layout.swipeEdge + 1))).toBe(false);
    expect(swipeClaims(drag(60, 0, 0, layout.swipeEdge))).toBe(true);
  });
});

describe('swipeStep', () => {
  it('steps to the next day on a left swipe and the previous on a right swipe', () => {
    expect(swipeStep(drag(-layout.swipeDistance))).toBe('increment');
    expect(swipeStep(drag(layout.swipeDistance))).toBe('decrement');
  });

  it('does nothing short of the distance without a fling', () => {
    expect(swipeStep(drag(-(layout.swipeDistance - 1)))).toBeNull();
  });

  it('steps on a short fast fling the same way', () => {
    expect(swipeStep(drag(-20, 0, -layout.swipeFling))).toBe('increment');
    expect(swipeStep(drag(20, 0, layout.swipeFling))).toBe('decrement');
  });

  it('ignores a fling against the drag or within the slop', () => {
    expect(swipeStep(drag(-20, 0, layout.swipeFling))).toBeNull();
    expect(swipeStep(drag(layout.swipeSlop - 1, 0, layout.swipeFling))).toBeNull();
  });

  it('ignores a drag that ends mostly vertical', () => {
    expect(swipeStep(drag(-80, 60))).toBeNull();
  });

  it('ignores an edge start', () => {
    expect(swipeStep(drag(80, 0, 0, layout.swipeEdge - 1))).toBeNull();
    expect(swipeStep(drag(-80, 0, 0, width - layout.swipeEdge + 1))).toBeNull();
  });
});

describe('swipeFollow', () => {
  const d = layout.swipeDistance;

  it('follows the finger 1:1 up to the step distance, either way', () => {
    expect(swipeFollow(0)).toBe(0);
    expect(swipeFollow(20)).toBe(20);
    expect(swipeFollow(-d)).toBe(-d);
  });

  it('rubber-bands past the distance', () => {
    expect(swipeFollow(d + 10)).toBeCloseTo(d + 10 * layout.swipeRubber);
    expect(swipeFollow(-(d + 10))).toBeCloseTo(-(d + 10 * layout.swipeRubber));
  });

  it('stops at the cap', () => {
    expect(swipeFollow(10_000)).toBe(layout.swipeMax);
    expect(swipeFollow(-10_000)).toBe(-layout.swipeMax);
  });
});
