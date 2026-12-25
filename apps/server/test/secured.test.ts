import type { Standing } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { secured } from '../src/api/secured';
import { mapStandings as mapEspnStandings } from '../src/sources/espn-nba';
import { mapStandings as mapNhlStandings } from '../src/sources/nhl';
import { loadFixture } from './fixtures';

const nhl = (date: string) =>
  mapNhlStandings(loadFixture('nhl', 'standings', date)).standings.filter(
    (r) => r.conference === 'WEST',
  );
const nbaEast = mapEspnStandings(loadFixture('espn-nba', 'standings', '2026')).standings.filter(
  (r) => r.conference === 'EAST',
);
const of = (league: 'NHL' | 'NBA', rows: Standing[], abbrev: string) => {
  const row = rows.find((r) => r.teamAbbrev === abbrev);
  if (!row) throw new Error(`no ${abbrev}`);
  return secured(league, rows, row);
};
const change = (rows: Standing[], abbrev: string, over: Partial<Standing>) =>
  rows.map((r) => (r.teamAbbrev === abbrev ? { ...r, ...over } : r));

describe('what a team can no longer lose', () => {
  it('NHL in March: Colorado is in, its seed is open; nobody else is safe', () => {
    const rows = nhl('2026-03-23');
    expect(of('NHL', rows, 'COL')).toBe('spot');
    expect(rows.filter((r) => secured('NHL', rows, r) !== null)).toHaveLength(1);
  });

  it('NHL at the end: the eight that got in have their seeds, the rest nothing', () => {
    const rows = nhl('2026-04-17');
    for (const r of rows) {
      const isIn = (r.divisionRank ?? 9) <= 3 || (r.wildcardRank ?? 9) <= 2;
      expect([r.teamAbbrev, secured('NHL', rows, r)]).toEqual([r.teamAbbrev, isIn ? 'seed' : null]);
    }
  });

  it('a division’s first two that can still trade places have a spot, not a seed', () => {
    const rows = nhl('2026-04-17');
    const [first, second] = [1, 2].map((rank) =>
      rows.find((r) => r.division === 'Pacific' && r.divisionRank === rank),
    ) as [Standing, Standing];
    // One game left for the second, who could then draw level: a tie counts as open.
    const open = change(rows, second.teamAbbrev, {
      gamesPlayed: 81,
      points: (first.points ?? 0) - 2,
    });
    expect(of('NHL', open, first.teamAbbrev)).toBe('spot');
    expect(of('NHL', open, 'COL')).toBe('seed');
  });

  it('from 2026-27 the NHL plays 84 games, so 82 leave two', () => {
    const rows = nhl('2026-04-17').map((r) => ({ ...r, season: '2026-27' }));
    expect(rows.every((r) => secured('NHL', rows, r) === 'seed')).toBe(false);
    expect(rows.some((r) => (r.wildcardRank ?? 0) === 2 && secured('NHL', rows, r))).toBe(false);
  });

  it('NBA: the play-in’s teams have their place, and no spot before it', () => {
    expect(of('NBA', nbaEast, 'DET')).toBe('seed');
    const seventh = nbaEast.find((r) => r.conferenceRank === 7) as Standing;
    expect(secured('NBA', nbaEast, seventh)).toBe('seed');
    // The 8th could still pass the 7th, who is then only sure of the play-in.
    const eighth = nbaEast.find((r) => r.conferenceRank === 8) as Standing;
    const open = change(nbaEast, eighth.teamAbbrev, { gamesPlayed: 81, wins: seventh.wins - 1 });
    expect(of('NBA', open, seventh.teamAbbrev)).toBeNull();
    expect(of('NBA', open, 'DET')).toBe('seed');
  });
});
