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

// Rows with only what the rule reads; `left` games to play.
const team = (
  league: 'NHL' | 'NBA',
  name: string,
  value: number,
  left: number,
  over: Partial<Standing> = {},
): Standing => {
  const [base] = league === 'NHL' ? nhl('2026-04-17') : nbaEast;
  return {
    ...(base as Standing),
    teamAbbrev: name,
    gamesPlayed: 82 - left,
    ...(league === 'NHL' ? { points: value } : { wins: value }),
    ...over,
  };
};

describe('the line between in and out', () => {
  // Six or five others who can still end above A (45 wins, none left).
  it.each([
    [5, 'spot'],
    [6, null],
  ])('NBA: with %i teams that can pass it: %s', (threats, expected) => {
    const a = team('NBA', 'A', 45, 0);
    const rows = [a, ...Array.from({ length: threats }, (_, i) => team('NBA', `T${i}`, 44, 2))];
    expect(secured('NBA', rows, a)).toBe(expected);
  });

  it('NBA: level with a finished team it is not above it while a third can join the tie', () => {
    const a = team('NBA', 'A', 45, 0, { conferenceRank: 5 });
    const rows = (left: number) => [
      a,
      ...[60, 57, 54, 50].map((wins, i) =>
        team('NBA', `T${i}`, wins, 0, { conferenceRank: i + 1 }),
      ),
      team('NBA', 'B', 45, 0, { conferenceRank: 6 }),
      team('NBA', 'C', 44, left, { conferenceRank: 7 }),
    ];
    expect(secured('NBA', rows(1), a)).toBeNull();
    expect(secured('NBA', rows(0), a)).toBe('seed');
  });

  const own = { division: 'Central', divisionRank: 1 };
  const other = { division: 'Pacific' };
  const many = (n: number, over: Partial<Standing>) =>
    Array.from({ length: n }, (_, i) => team('NHL', `T${i}`, 90, 5, over));
  it.each([
    ['two of its division can pass it, whatever the other does', 2, 8, 'spot'],
    ['three of its division and four of the other', 3, 4, 'spot'],
    ['three of its division and five of the other', 3, 5, null],
    ['five of its division', 5, 0, null],
  ])('NHL: %s', (_, inOwn, inOther, expected) => {
    const a = team('NHL', 'A', 91, 0, own);
    const rows = [a, ...many(inOwn, own), ...many(inOther, other)];
    expect(secured('NHL', rows, a)).toBe(expected);
  });

  it('NHL: a wild card another division can still pass has a spot, not a seed', () => {
    const a = team('NHL', 'A', 91, 0, { division: 'Central', divisionRank: 4 });
    const rows = [a, team('NHL', 'B', 90, 1, { ...other, divisionRank: 4 })];
    expect(secured('NHL', rows, a)).toBe('spot');
  });

  it('the other conference never counts', () => {
    const a = team('NBA', 'A', 45, 0, { conferenceRank: 1 });
    const west = Array.from({ length: 6 }, (_, i) =>
      team('NBA', `W${i}`, 44, 2, { conference: 'WEST' }),
    );
    expect(secured('NBA', [a, ...west], a)).toBe('seed');
  });
});
