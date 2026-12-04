import type { DayResponse } from '@our-players/shared';
import { layout } from '../tokens';
import { stripStep } from './format';

// A drag on Today's list, in dp from where it started (x0 from the screen's left, width the screen's).
export type Drag = { x0: number; dx: number; dy: number; vx: number; width: number };

// Mostly sideways (2:1), so a scroll that drifts stays a scroll; never from an edge, which Android's
// back gesture owns.
function sideways({ x0, dx, dy, width }: Drag): boolean {
  const edge = x0 < layout.swipeEdge || x0 > width - layout.swipeEdge;
  return !edge && Math.abs(dx) > 2 * Math.abs(dy) && Math.abs(dx) >= layout.swipeSlop;
}

// Whether the drag is a day swipe yet, taking it from a card's press and the list's scroll.
export function swipeClaims(d: Drag): boolean {
  return sideways(d);
}

// On release, the strip step it makes: a left swipe brings the next day in from the right. Far
// enough, or a fling the drag's way.
export function swipeStep(d: Drag): 'increment' | 'decrement' | null {
  if (!sideways(d)) return null;
  const far = Math.abs(d.dx) >= layout.swipeDistance;
  const fling = Math.abs(d.vx) >= layout.swipeFling && Math.sign(d.vx) === Math.sign(d.dx);
  if (!far && !fling) return null;
  return d.dx < 0 ? 'increment' : 'decrement';
}

// Where the list sits under a drag of dx: with the finger up to the step distance, then stiffer
// (rubber-banded), so pulling further says the step is already taken.
export function swipeFollow(dx: number): number {
  const far = Math.abs(dx) - layout.swipeDistance;
  if (far <= 0) return dx;
  return Math.sign(dx) * Math.min(layout.swipeDistance + far * layout.swipeRubber, layout.swipeMax);
}

// The days a swipe or a step lands on next, to fetch ahead once the shown day has settled. None
// offline or after an error: a paused or failing fetch would only queue more of the same.
export function neighbours(
  day: { data?: DayResponse; isSuccess: boolean; isPlaceholderData: boolean; fetchStatus: string },
  online: boolean,
): string[] {
  if (!online || !day.isSuccess || day.isPlaceholderData || day.fetchStatus !== 'idle' || !day.data)
    return [];
  const shown = day.data.gameDate;
  return ['decrement', 'increment'].flatMap((key) => stripStep(shown, key) ?? []);
}
