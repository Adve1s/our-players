import { describe, expect, it } from 'vitest';
import { TEAM_NAMES, teamName, withTeamNames } from '../src/lib/team-names';
import { lightTeams } from '../src/tokens';

describe('TEAM_NAMES', () => {
  // Every team with a stripe colour has a name, and no name lacks a stripe.
  it.each(['NHL', 'NBA'] as const)('names the same %s teams as the stripe colours', (league) => {
    expect(Object.keys(TEAM_NAMES[league]).sort()).toEqual(Object.keys(lightTeams[league]).sort());
  });
});

describe('teamName', () => {
  it.each([
    ['NHL', 'CBJ', 'Blue Jackets'],
    ['NHL', 'PIT', 'Penguins'],
    ['NHL', 'UTA', 'Mammoth'],
    ['NBA', 'GS', 'Warriors'],
    ['NBA', 'DAL', 'Mavericks'],
    ['NBA', 'UTAH', 'Jazz'],
    ['NBA', 'POR', 'Trail Blazers'],
  ] as const)('%s %s is the %s', (league, abbrev, name) => {
    expect(teamName(league, abbrev)).toBe(name);
  });

  // The same code means another team in the other league.
  it('reads the code in its own league', () => {
    expect(teamName('NHL', 'DAL')).toBe('Stars');
    expect(teamName('NBA', 'BOS')).toBe('Celtics');
  });

  // A team the table doesn't know yet (an expansion, a rename) still shows, as its code.
  it('falls back to the code for an unknown team', () => {
    expect(teamName('NHL', 'XYZ')).toBe('XYZ');
    expect(teamName('NBA', 'toString')).toBe('toString');
  });
});

describe('withTeamNames', () => {
  it('names both sides and keeps the rest', () => {
    const game = {
      league: 'NHL' as const,
      status: 'FINAL',
      away: { abbrev: 'CBJ', score: 4 },
      home: { abbrev: 'PIT', score: 3 },
    };
    expect(withTeamNames(game)).toEqual({
      league: 'NHL',
      status: 'FINAL',
      away: { abbrev: 'Blue Jackets', score: 4 },
      home: { abbrev: 'Penguins', score: 3 },
    });
  });
});
