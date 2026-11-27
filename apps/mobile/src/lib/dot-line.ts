export type Box = { y: number; height: number };

// Whether a dot line's part keeps its trailing "·": not when the next part starts a row lower. Half
// the part's height, so a lead part set on the others' baseline (a few dp higher) still counts as one row.
export const keepsDot = (boxes: (Box | undefined)[], i: number): boolean => {
  const part = boxes[i];
  const next = boxes[i + 1];
  return !part || !next || next.y < part.y + part.height / 2;
};
