// The row each part of a wrapping row lands on, filled as flexbox fills it: a part that, with the gap
// before it, would run past the line starts the next row; a row's first part stays however wide it is.
// Null until the line and every part are measured. From widths, not positions: web's onLayout fires on
// a size change only, so a part's stored position goes stale when the line widens.
// shortcut: web's onLayout rounds widths to whole px, so a line within ~1 px of full can misjudge one dot; measure with getBoundingClientRect if that shows.
export const lineRows = (
  widths: (number | undefined)[],
  gap: number,
  line: number | null,
): number[] | null => {
  if (line === null || widths.some((w) => w === undefined)) return null;
  let row = 0;
  let end = 0;
  return widths.map((w = 0, i) => {
    if (i > 0 && end + gap + w > line) {
      row += 1;
      end = w;
    } else end += (i > 0 ? gap : 0) + w;
    return row;
  });
};

// Whether a dot line's part keeps its trailing "·": not when the next part starts a row lower.
export const keepsDot = (rows: number[] | null, i: number): boolean =>
  rows === null || rows[i] === rows[i + 1];
