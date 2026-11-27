import { describe, expect, it } from 'vitest';
import { keepsDot } from '../src/lib/dot-line';

// A meta line's part: 18 dp tall, on row one (y 0) or row two (y 18).
const top = { y: 0, height: 18 };
const below = { y: 18, height: 18 };

describe('keepsDot', () => {
  it('keeps the dot between two parts on one row', () => {
    expect(keepsDot([top, top], 0)).toBe(true);
  });

  // The plate's bold status sits on the date's baseline, a few dp above it.
  it('keeps the dot beside a taller lead part on the same row', () => {
    expect(
      keepsDot(
        [
          { y: 0, height: 22 },
          { y: 4, height: 18 },
        ],
        0,
      ),
    ).toBe(true);
  });

  it('drops the dot when the next part starts a row lower', () => {
    expect(keepsDot([top, below], 0)).toBe(false);
  });

  it('drops the dot after a part that wraps inside itself', () => {
    expect(
      keepsDot(
        [
          { y: 0, height: 36 },
          { y: 36, height: 18 },
        ],
        0,
      ),
    ).toBe(false);
  });

  it('keeps the dot until both parts are measured', () => {
    expect(keepsDot([top], 0)).toBe(true);
    expect(keepsDot([undefined, below], 0)).toBe(true);
  });
});
