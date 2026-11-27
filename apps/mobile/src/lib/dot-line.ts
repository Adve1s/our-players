// The row each part of a wrapping row lands on, filled as flexbox fills it: a part that, with the gap
// before it, would run past the line starts the next row; a row's first part stays however wide it is.
// Null until the line and every part are measured. From widths, not positions: web's onLayout fires on
// a size change only, so a part's stored position goes stale when the line widens.
// Web's onLayout rounds each width and the line to a whole px (±0.5 each), so a line that hugs its
// parts (a right-aligned caption) can measure narrower than they add up to: a part fits while it runs
// past by no more than that rounding.
export const lineRows = (
  widths: (number | undefined)[],
  gap: number,
  line: number | null,
): number[] | null => {
  if (line === null || widths.some((w) => w === undefined)) return null;
  let row = 0;
  let end = 0;
  let count = 0;
  return widths.map((w = 0, i) => {
    if (i > 0 && end + gap + w > line + (count + 2) / 2) {
      row += 1;
      end = w;
      count = 1;
    } else {
      end += (i > 0 ? gap : 0) + w;
      count += 1;
    }
    return row;
  });
};

// Whether a dot line's part keeps its trailing "·": not when the next part starts a row lower.
export const keepsDot = (rows: number[] | null, i: number): boolean =>
  rows === null || rows[i] === rows[i + 1];
