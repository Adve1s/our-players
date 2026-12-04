import { describe, expect, it } from 'vitest';
import { keepsDot, lineRows } from '../src/lib/dot-line';

// A meta line of three parts (each with its dot's room) and the line's 21 dp between them.
const parts = [59, 68, 70];

describe('lineRows', () => {
  it('puts every part on one row when the line holds them all', () => {
    expect(lineRows(parts, 21, 300)).toEqual([0, 0, 0]);
  });

  it('starts a row with the part that would run past the line', () => {
    expect(lineRows(parts, 21, 200)).toEqual([0, 0, 1]);
  });

  it('keeps a part that ends exactly at the line on its row', () => {
    expect(lineRows(parts, 21, 239)).toEqual([0, 0, 0]);
  });

  // A part as wide as the line (it wraps inside itself) holds its row alone.
  it('keeps a first part wider than the line on row one and moves the next down', () => {
    expect(lineRows([250, 40, 40], 21, 200)).toEqual([0, 1, 1]);
  });

  // Today's card header: the matchup and the status stack, md apart.
  it('tells when a header row holds its status', () => {
    expect(lineRows([230, 46], 12, 288)).toEqual([0, 0]);
    expect(lineRows([230, 46], 12, 280)).toEqual([0, 1]);
  });

  // Web reports each width and the line rounded to a whole px (±0.5 each): a line that hugs its parts
  // can measure a px or so narrower than they add up to.
  it('keeps a line that hugs its parts on one row though rounding puts it over', () => {
    expect(lineRows([37, 75], 12, 123)).toEqual([0, 0]);
    expect(lineRows([37, 75], 12, 122.5)).toEqual([0, 0]);
    expect(lineRows([30, 40, 50], 12, 142)).toEqual([0, 0, 0]);
  });

  it('still wraps a part that runs past the line by more than rounding can explain', () => {
    expect(lineRows([37, 75], 12, 122)).toEqual([0, 1]);
    expect(lineRows([30, 40, 50], 12, 141)).toEqual([0, 0, 1]);
  });

  it('is null until the line and every part are measured', () => {
    expect(lineRows(parts, 21, null)).toBeNull();
    expect(lineRows([59, undefined, 70], 21, 300)).toBeNull();
  });
});

describe('keepsDot', () => {
  it('keeps the dots between parts on one row', () => {
    const rows = lineRows(parts, 21, 300);
    expect(keepsDot(rows, 0)).toBe(true);
    expect(keepsDot(rows, 1)).toBe(true);
  });

  it('drops the dot when the next part starts a row lower', () => {
    const rows = lineRows(parts, 21, 200);
    expect(keepsDot(rows, 0)).toBe(true);
    expect(keepsDot(rows, 1)).toBe(false);
  });

  it('drops the dot after a part that wraps inside itself', () => {
    expect(keepsDot(lineRows([250, 40], 21, 200), 0)).toBe(false);
  });

  it('shows the dot again once the line is wide enough', () => {
    expect(keepsDot(lineRows(parts, 21, 200), 1)).toBe(false);
    expect(keepsDot(lineRows(parts, 21, 260), 1)).toBe(true);
  });

  it('keeps the dot until everything is measured', () => {
    expect(keepsDot(null, 0)).toBe(true);
  });
});
