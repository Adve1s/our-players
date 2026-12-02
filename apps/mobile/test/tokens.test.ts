/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  type ColorRole,
  type Colors,
  dark,
  darkTeams,
  layout,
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

const pairs: [ColorRole, ColorRole][] = [
  ['text', 'background'],
  ['textMuted', 'background'],
  ['accent', 'background'],
  ['danger', 'background'],
  ['text', 'surface'],
  ['textMuted', 'surface'],
  ['accent', 'surface'],
  ['danger', 'surface'],
  // The day dock and the tab bar: day numbers, weekdays, Latest and its chevron, the selected day,
  // idle tab icons and labels, the active tab's label (and the selected day's bar, so 3:1 holds too).
  ['text', 'chrome'],
  ['textMuted', 'chrome'],
  ['accent', 'chrome'],
  ['onPlate', 'plate'],
  ['onPlateMuted', 'plate'],
  ['onAccent', 'accentFill'],
  ['onInverse', 'inverse'],
  ['accent', 'accentWash'],
  ['text', 'accentWash'],
  ['text', 'fill'],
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
  ['text', 'fill'],
  ['onInverse', 'inverse'],
];

const schemes: [string, Colors][] = [
  ['light', light],
  ['dark', dark],
];

const cases = schemes.flatMap(([scheme, colors]) =>
  pairs.map(([fg, bg]) => [scheme, fg, bg, colors[fg], colors[bg]] as const),
);

const tintCases = schemes.flatMap(([scheme, colors]) =>
  (['hover', 'pressed'] as const).flatMap((tint) =>
    tinted.map(
      ([fg, bg]) => [scheme, fg, bg, tint, colors[fg], over(colors[tint], colors[bg])] as const,
    ),
  ),
);

describe('color tokens', () => {
  it('contrast of black on white is 21', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });

  it.each(cases)('%s: %s on %s reaches 4.5:1', (_scheme, _fg, _bg, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(tintCases)('%s: %s on %s under %s reaches 4.5:1', (_s, _fg, _bg, _tint, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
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

  // A dock day's dot says the night has your players: meaningful non-text, so 3:1 on the dock.
  it.each(schemes)("%s: a dock day's dot stands out on the dock", (_scheme, colors) => {
    expect(contrast(colors.accent, colors.chrome)).toBeGreaterThanOrEqual(3);
  });

  // Hairlines only separate rows the text already tells apart, so like border they aren't held to 3:1;
  // a rule on the page still shows at least as much as border does on a card.
  it.each(schemes)('%s: a rule on the page shows as much as a border on a card', (_s, colors) => {
    expect(contrast(colors.rule, colors.background)).toBeGreaterThanOrEqual(
      contrast(colors.border, colors.surface),
    );
  });
});

// The W/L tag (components/result-tag): W is the ground's color on an ink fill, L muted text in a muted
// outline, on a card's plate band and on a box's surface. A muted tag (Search's older or hidden rows)
// draws W in L's outline, so L's surface pairs cover it.
const tagCases = schemes.flatMap(
  ([scheme, c]) =>
    [
      [scheme, 'W on the plate', 4.5, c.plate, c.onPlate],
      [scheme, 'L on the plate', 4.5, c.onPlateMuted, c.plate],
      [scheme, "L's outline on the plate", 3, c.onPlateMuted, c.plate],
      [scheme, 'W on a surface', 4.5, c.surface, c.text],
      [scheme, 'L, or a muted W, on a surface', 4.5, c.textMuted, c.surface],
      [scheme, "L's outline, or a muted W's, on a surface", 3, c.textMuted, c.surface],
    ] as const,
);

describe('result tag', () => {
  it.each(tagCases)('%s: %s reaches %s:1', (_s, _what, min, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});

// The Last game's rows against his season: an ink bar at or above his average and a muted one under
// it, both on the neutral track, the ink tick at his average on the card, and the card-coloured gaps.
const normalCases = schemes.flatMap(
  ([scheme, c]) =>
    [
      [scheme, 'a bar at or above average on its track', c.text, c.fill],
      [scheme, 'a bar under average on its track', c.textMuted, c.fill],
      [scheme, 'the tick at his average on the card', c.text, c.surface],
      // Where a bar crosses his average, and at an off-scale bar's broken end, a card-coloured gap.
      [scheme, 'the card-coloured gap in an ink bar', c.surface, c.text],
      [scheme, 'the card-coloured gap in a muted bar', c.surface, c.textMuted],
    ] as const,
);

describe('normal rows', () => {
  it.each(normalCases)('%s: %s reaches 3:1', (_s, _what, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});

// A team's stripe marks a side beside its abbreviation, so it is meaningful non-text: 3:1
// against every ground it sits on (WCAG 1.4.11), in its scheme's own lightness.
const teamSchemes: [string, Colors, Teams][] = [
  ['light', light, lightTeams],
  ['dark', dark, darkTeams],
];
const teamCases = teamSchemes.flatMap(([scheme, colors, teams]) =>
  Object.entries(teams).flatMap(([league, table]) =>
    Object.entries(table).flatMap(([abbrev, hex]) =>
      // Other games prints its tiles on the page.
      (['surface', 'plate', 'background'] as const).map(
        (bg) => [scheme, league, abbrev, bg, hex, colors[bg]] as const,
      ),
    ),
  ),
);

describe('team colors', () => {
  it.each(teamCases)('%s: %s %s on %s reaches 3:1', (_s, _l, _a, _bg, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });

  it.each(['NHL', 'NBA'] as const)('both schemes color the same %s teams', (league) => {
    expect(Object.keys(darkTeams[league]).sort()).toEqual(Object.keys(lightTeams[league]).sort());
  });
});

describe('tab bar geometry', () => {
  // The tab bar's height copies these two private values; an upgrade that changes them clips the label.
  const views = '../../../node_modules/expo-router/build/react-navigation/bottom-tabs/views/';
  const source = (file: string) => readFileSync(new URL(views + file, import.meta.url), 'utf8');

  it('matches the item padding of the installed expo-router', () => {
    expect(source('BottomTabItem.js')).toMatch(
      new RegExp(`tabVerticalUiKit: \\{[^}]*padding: ${layout.tabItemPadding}\\b`),
    );
  });

  it('matches the icon slot of the installed expo-router', () => {
    expect(source('TabBarIcon.js')).toContain(`ICON_SIZE_TALL = ${layout.tabIconSlot};`);
  });
});
