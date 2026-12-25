import { describe, expect, it } from 'vitest';
import { KITS, kitOf, outlines, wearsWhite } from '../src/lib/kits';
import { TEAM_NAMES } from '../src/lib/team-names';
import { contrast } from './contrast';

const all = (['NHL', 'NBA'] as const).flatMap((league) =>
  Object.entries(KITS[league]).map(([abbrev, kit]) => [league, abbrev, kit] as const),
);

describe('kits', () => {
  it.each(['NHL', 'NBA'] as const)('dress every %s team the app names', (league) => {
    expect(Object.keys(KITS[league]).sort()).toEqual(Object.keys(TEAM_NAMES[league]).sort());
  });

  // Large bold lettering: WCAG asks 3:1.
  it.each(all)('%s %s: the name and number read on both shirts', (_l, _a, kit) => {
    expect(contrast(kit.ink, kit.base)).toBeGreaterThanOrEqual(3);
    expect(contrast(kit.dark, '#FFFFFF')).toBeGreaterThanOrEqual(3);
  });

  it('gives an unknown team a shirt with its code', () => {
    expect(kitOf('NHL', 'QUE').nick).toBe('QUE');
    // Not a team, though every object has it.
    expect(kitOf('NBA', 'constructor').nick).toBe('constructor');
  });

  it('dresses NHL visitors and NBA home teams in white', () => {
    expect(wearsWhite('NHL', 'away')).toBe(true);
    expect(wearsWhite('NHL', 'home')).toBe(false);
    expect(wearsWhite('NBA', 'home')).toBe(true);
    expect(wearsWhite('NBA', 'away')).toBe(false);
  });
});

describe('outlines', () => {
  it('drops an outline that would vanish on white or blur the number', () => {
    expect(outlines('#FFFFFF', '#002B5E')).toBe(false);
    expect(outlines('#002B5E', '#00538C')).toBe(false);
    expect(outlines('#FFB81C', '#121212')).toBe(true);
  });
});
