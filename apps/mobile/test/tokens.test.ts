import { describe, expect, it } from 'vitest';
import {
  type ColorRole,
  type Colors,
  dark,
  darkTeams,
  light,
  lightTeams,
  type Teams,
} from '../src/tokens';

// WCAG 2.x relative luminance of a #RRGGBB color.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// Text, at 4.5:1, so what else is drawn in the same pair passes its 3:1 too: the W/L tag's outline and the Last game's
// bars, tick and gaps.
const pairs: [ColorRole, ColorRole][] = [
  ['text', 'background'],
  ['textMuted', 'background'],
  ['accent', 'background'],
  ['danger', 'background'],
  ['text', 'surface'],
  ['textMuted', 'surface'],
  ['accent', 'surface'],
  ['danger', 'surface'],
  // The day dock: day numbers, weekdays, Latest and its chevron, the selected day with its bar and dot.
  ['text', 'chrome'],
  ['textMuted', 'chrome'],
  ['accent', 'chrome'],
  ['onPlate', 'plate'],
  ['onPlateMuted', 'plate'],
  // A final's loser on Today's cards.
  ['textMuted', 'plate'],
  ['accent', 'accentWash'],
  ['text', 'accentWash'],
  ['text', 'fill'],
  // An upcoming player's season box.
  ['text', 'season'],
  ['textMuted', 'season'],
];

// A #RRGGBBAA tint laid over an opaque #RRGGBB background, as the screen shows it.
function over(tint: string, bg: string): string {
  const a = Number.parseInt(tint.slice(7, 9), 16) / 255;
  const mix = [1, 3, 5].map((i) => {
    const f = Number.parseInt(tint.slice(i, i + 2), 16);
    const b = Number.parseInt(bg.slice(i, i + 2), 16);
    return Math.round(f * a + b * (1 - a))
      .toString(16)
      .padStart(2, '0');
  });
  return `#${mix.join('')}`;
}

// Press and hover tint whatever a control sits on; its text must still read there.
const tinted: [ColorRole, ColorRole][] = [
  ['text', 'surface'],
  ['textMuted', 'surface'],
  ['accent', 'surface'],
  // A pressed or hovered dock day, and the Latest cell.
  ['text', 'chrome'],
  ['textMuted', 'chrome'],
  ['accent', 'chrome'],
  ['text', 'background'],
  ['textMuted', 'background'],
  ['text', 'accentWash'],
  ['onPlate', 'plate'],
  ['onPlateMuted', 'plate'],
  ['textMuted', 'plate'],
  ['text', 'fill'],
  // An upcoming player's season box.
  ['text', 'season'],
  ['textMuted', 'season'],
];

const schemes: [string, Colors][] = [
  ['light', light],
  ['dark', dark],
];

// The pairs under `min`, each with its ratio: [] when all pass. One test for a whole list, as Vitest took longer to
// register a test per color than to check it.
const tooFaint = (min: number, list: (readonly [name: string, fg: string, bg: string])[]) =>
  list
    .map(([name, fg, bg]) => [name, contrast(fg, bg)] as const)
    .filter(([, ratio]) => !(ratio >= min));

describe('color tokens', () => {
  it('contrast of black on white is 21', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });

  it('a pair under its minimum is named with its ratio, a color that is no color too', () => {
    expect(tooFaint(21, [['black on white', '#000000', '#FFFFFF']])).toEqual([]);
    expect(
      tooFaint(4.5, [
        ['white on white', '#FFFFFF', '#FFFFFF'],
        ['nothing on white', '', '#FFFFFF'],
      ]),
    ).toEqual([
      ['white on white', 1],
      ['nothing on white', Number.NaN],
    ]);
  });

  it.each(schemes)('%s: every text color reaches 4.5:1', (_scheme, colors) => {
    const list = pairs.map(([fg, bg]) => [`${fg} on ${bg}`, colors[fg], colors[bg]] as const);
    expect(tooFaint(4.5, list)).toEqual([]);
  });

  it.each(schemes)('%s: every text color reaches 4.5:1 under a tint', (_scheme, colors) => {
    const list = (['hover', 'pressed'] as const).flatMap((tint) =>
      tinted.map(
        ([fg, bg]) =>
          [`${fg} on ${bg} under ${tint}`, colors[fg], over(colors[tint], colors[bg])] as const,
      ),
    );
    expect(tooFaint(4.5, list)).toEqual([]);
  });

  it.each(schemes)('%s: the season box is not the score band’s color', (_scheme, colors) => {
    expect(colors.season).not.toBe(colors.plate);
  });

  it('lays a half-transparent tint halfway over its background', () => {
    expect(over('#00000080', '#FFFFFF')).toBe('#7f7f7f');
  });

  // A control, not text: WCAG 1.4.11 asks 3:1.
  it.each(schemes)('%s: the on-state switch thumb stands out on its track', (_scheme, colors) => {
    expect(contrast(colors.thumb, colors.switchOn)).toBeGreaterThanOrEqual(3);
  });

  it.each(schemes)('%s: the on-state switch track stands out on its box', (_scheme, colors) => {
    expect(contrast(colors.switchOn, colors.surface)).toBeGreaterThanOrEqual(3);
  });

  it.each(schemes)('%s: the off-state switch thumb stands out on its track', (_scheme, colors) => {
    expect(contrast(colors.textMuted, colors.fill)).toBeGreaterThanOrEqual(3);
  });

  // Hairlines only separate rows the text already tells apart, so like border they aren't held to 3:1;
  // a rule on the page still shows at least as much as border does on a card.
  it.each(schemes)('%s: a rule on the page shows as much as a border on a card', (_s, colors) => {
    expect(contrast(colors.rule, colors.background)).toBeGreaterThanOrEqual(
      contrast(colors.border, colors.surface),
    );
  });
});

// A team's stripe marks a side beside its abbreviation, so it is meaningful non-text: 3:1
// against every ground it sits on (WCAG 1.4.11), in its scheme's own lightness.
const teamSchemes: [string, Colors, Teams][] = [
  ['light', light, lightTeams],
  ['dark', dark, darkTeams],
];

describe('team colors', () => {
  it.each(teamSchemes)('%s: every team color reaches 3:1', (_scheme, colors, teams) => {
    const list = Object.entries(teams).flatMap(([league, table]) =>
      Object.entries(table).flatMap(([abbrev, hex]) =>
        // Other games prints its tiles on the page.
        (['surface', 'plate', 'background'] as const).map(
          (bg) => [`${league} ${abbrev} on ${bg}`, hex, colors[bg]] as const,
        ),
      ),
    );
    expect(list.length).toBeGreaterThan(0);
    expect(tooFaint(3, list)).toEqual([]);
  });

  it.each(['NHL', 'NBA'] as const)('both schemes color the same %s teams', (league) => {
    expect(Object.keys(darkTeams[league]).sort()).toEqual(Object.keys(lightTeams[league]).sort());
  });
});
