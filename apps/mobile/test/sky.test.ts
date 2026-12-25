import { describe, expect, it } from 'vitest';
import { byHour, lanes, localHour, sinceNoon, span, toneAt } from '../src/lib/sky';

describe('the hour of a game', () => {
  it('is the fan’s own', () => {
    expect(localHour('2026-03-23T23:30:00Z', 'Europe/Riga')).toBe(1.5);
    expect(localHour('2026-03-23T23:30:00Z', 'America/New_York')).toBe(19.5);
  });
  it('hangs in the dark from six to seven', () => {
    expect([17.9, 18, 1.5, 6.9, 7, 12].map(toneAt)).toEqual([
      'day',
      'night',
      'night',
      'night',
      'day',
      'day',
    ]);
  });
  it('puts an evening before the small hours', () => {
    expect(sinceNoon(19)).toBeLessThan(sinceNoon(1));
  });
});

describe('byHour', () => {
  it('goes back in time and keeps what began together, together', () => {
    const at = (t: string) => `2026-03-23T${t}:00Z`;
    const hours = byHour([at('17:00'), at('23:00'), at('23:00')], (s) => s, 'Europe/Riga');
    expect(hours.map((h) => [h.hour, h.items.length])).toEqual([
      [1, 2],
      [19, 1],
    ]);
  });
});

describe('span', () => {
  it('is seven to seven, wider for an afternoon game', () => {
    expect(span([1, 3])).toEqual({ from: 7, to: 19 });
    expect(span([15])).toEqual({ from: 2, to: 19 });
  });
});

describe('lanes', () => {
  const at = (...xs: number[]) => xs.map((x, i) => ({ item: i, x }));
  it('shares a lane while the labels keep apart', () => {
    expect(lanes(at(50, 400), 200, 1000, 3)?.map((p) => p.lane)).toEqual([0, 0]);
    expect(lanes(at(50, 100), 200, 1000, 3)?.map((p) => p.lane)).toEqual([0, 1]);
  });
  it('turns a label that would leave the window', () => {
    expect(lanes(at(900), 200, 1000, 3)?.[0]?.left).toBe(true);
  });
  it('gives up on a crowd', () => {
    expect(lanes(at(1, 2, 3, 4), 200, 1000, 3)).toBeNull();
  });
});
