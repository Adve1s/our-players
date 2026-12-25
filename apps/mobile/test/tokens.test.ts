import { describe, expect, it } from 'vitest';
import { type Colors, dark, light } from '../src/tokens';
import { contrast, over } from './contrast';

const schemes: [string, Colors][] = [
  ['light', light],
  ['dark', dark],
];
type Role = keyof Colors;

// Everything written, on everything it is written on.
const words: [Role, Role][] = [
  ['ink', 'wall'],
  ['muted', 'wall'],
  ['paint', 'wall'],
  ['horn', 'wall'],
  ['ink', 'panel'],
  ['muted', 'panel'],
  ['paint', 'panel'],
  ['onPaint', 'paint'],
];
const cases = schemes.flatMap(([scheme, c]) =>
  words.map(([fg, bg]) => [scheme, fg, bg, c[fg], c[bg]] as const),
);
// Press and hover tint whatever a control sits on; its text must still read there.
const tinted = schemes.flatMap(([scheme, c]) =>
  (['hover', 'pressed'] as const).flatMap((tint) =>
    words
      .filter(([, bg]) => bg !== 'paint')
      .map(([fg, bg]) => [scheme, fg, bg, tint, c[fg], over(c[tint], c[bg])] as const),
  ),
);
// Marks that mean something without a word: a control's edge, a chosen one, the bars against his average.
const marks: [Role, Role][] = [
  ['muted', 'wall'],
  ['paint', 'wall'],
  ['paint', 'panel'],
  ['muted', 'panel'],
  ['ink', 'panel'],
];
const markCases = schemes.flatMap(([scheme, c]) =>
  marks.map(([fg, bg]) => [scheme, fg, bg, c[fg], c[bg]] as const),
);

describe('colour tokens', () => {
  it('contrast of black on white is 21', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });
  it('lays a half-transparent tint halfway over its background', () => {
    expect(over('#00000080', '#FFFFFF')).toBe('#7f7f7f');
  });
  it.each(cases)('%s: %s on %s reaches 4.5:1', (_s, _fg, _bg, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(tinted)('%s: %s on %s under %s reaches 4.5:1', (_s, _fg, _bg, _t, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(markCases)('%s: %s stands out on %s', (_s, _fg, _bg, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
