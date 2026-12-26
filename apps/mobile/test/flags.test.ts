import { COUNTRY_CODES } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { flag } from '../src/lib/flags';

describe('flag', () => {
  it.each([
    ['LVA', '🇱🇻'],
    ['USA', '🇺🇸'],
    // England, Scotland and Wales map to GBR (.claude/rules/adapters.md), so one flag covers them.
    ['GBR', '🇬🇧'],
    ['CHE', '🇨🇭'],
  ] as const)('%s shows %s', (code, emoji) => {
    expect(flag(code)).toBe(emoji);
  });

  it('every ISO 3166-1 code gets two regional indicator letters', () => {
    const indicator = /^[\u{1F1E6}-\u{1F1FF}]{2}$/u;
    expect(COUNTRY_CODES.filter((code) => !indicator.test(flag(code)))).toEqual([]);
  });
});
