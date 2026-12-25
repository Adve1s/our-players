import type { GameLogEntry, SeasonStatsEntry } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { glow, glowWords } from '../src/lib/glow';

const entry = (goals: number, assists: number) =>
  ({
    type: 'line',
    side: 'away',
    game: {
      id: 'nhl-1',
      league: 'NHL',
      seasonType: 'REG',
      gameDate: '2026-03-16',
      startTimeUtc: '2026-03-16T23:00:00Z',
      status: 'FINAL',
      endedIn: 'REG',
      away: { abbrev: 'CBJ', score: 1 },
      home: { abbrev: 'PIT', score: 0 },
    },
    line: {
      kind: 'hockey_skater',
      stats: { goals, assists, points: goals + assists, plusMinus: 0, shots: 2, toiSeconds: 900 },
    },
  }) as Extract<GameLogEntry, { type: 'line' }>;
const season = {
  season: '2025-26',
  seasonType: 'REG',
  kind: 'hockey_skater',
  basis: 'totals',
  stats: {
    gamesPlayed: 50,
    goals: 25,
    assists: 25,
    points: 50,
    plusMinus: 0,
    shots: 100,
    toiSeconds: 45000,
    toiPerGameSeconds: 900,
  },
} as unknown as SeasonStatsEntry;

describe('glow', () => {
  it('is brighter the better the night, against his own season', () => {
    const [none, some, many] = [entry(0, 0), entry(1, 0), entry(2, 2)].map((e) =>
      glow(e, [season]),
    );
    expect(none).toBeLessThan(0.3);
    expect(some).toBeGreaterThan(none ?? 1);
    expect(many).toBeGreaterThan(0.8);
  });
  it('goes by the line alone without a season', () => {
    expect(glow(entry(0, 0), undefined)).toBeLessThan(glow(entry(1, 1), undefined));
    expect(glow(entry(5, 5), [])).toBeLessThanOrEqual(1);
  });
  it('has words for a screen reader', () => {
    expect(glowWords(0.9)).toBe('far above his usual');
    expect(glowWords(0.5)).toBe('about his usual');
    expect(glowWords(0.1)).toBe('below his usual');
  });
});
