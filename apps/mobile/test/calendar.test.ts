import { describe, expect, it } from 'vitest';
import { addMonths, monthTitle, monthWeeks } from '../src/lib/calendar';

describe('month calendar', () => {
  it('starts weeks on Monday and pads both ends', () => {
    const weeks = monthWeeks('2026-03');
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-03-01']);
    expect(weeks.at(-1)).toEqual(['2026-03-30', '2026-03-31', null, null, null, null, null]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  it('pads nothing when a month fills its weeks', () => {
    // February 2027 starts on a Monday and has 28 days.
    expect(monthWeeks('2027-02')).toHaveLength(4);
    expect(monthWeeks('2027-02').flat()).not.toContain(null);
  });

  it('steps over a year', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(monthTitle('2026-01')).toBe('January 2026');
  });
});
