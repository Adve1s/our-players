import { describe, expect, it } from 'vitest';
import { type Colors, dark, HORIZON, light, type Tone } from '../src/tokens';
import { contrast, over } from './contrast';

type Role = keyof Colors;
const skies = (['light', 'dark'] as const).flatMap((scheme) =>
  (['day', 'dusk', 'night', 'ground'] as Tone[]).map(
    (tone) => [`${scheme} ${tone}`, (scheme === 'light' ? light : dark)[tone]] as const,
  ),
);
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
const cases = skies.flatMap(([sky, c]) =>
  words.map(([fg, bg]) => [sky, fg, bg, c[fg], c[bg]] as const),
);
const tinted = skies.flatMap(([sky, c]) =>
  (['hover', 'pressed'] as const).flatMap((tint) =>
    words
      .filter(([, bg]) => bg === 'wall')
      .map(([fg, bg]) => [sky, fg, bg, tint, c[fg], over(c[tint], c[bg])] as const),
  ),
);

describe('the sky’s inks', () => {
  it.each(cases)('%s: %s on %s reaches 4.5:1', (_s, _fg, _bg, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(tinted)('%s: %s on %s under %s reaches 4.5:1', (_s, _fg, _bg, _t, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(skies)('%s: a star stands out', (_s, c) => {
    expect(contrast(c.star, c.wall)).toBeGreaterThanOrEqual(3);
  });
  it('the horizon begins and ends in the sky beside it', () => {
    for (const [scheme, sky] of [
      ['light', light],
      ['dark', dark],
    ] as const) {
      expect(HORIZON[scheme][0]).toBe(sky.day.wall);
      expect(HORIZON[scheme].at(-1)).toBe(sky.night.wall);
    }
  });
});
