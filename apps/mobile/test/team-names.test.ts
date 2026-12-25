import { describe, expect, it } from 'vitest';
import { currentTeam, nameLines, TEAM_NAMES, teamName, withTeamNames } from '../src/lib/team-names';
import { lightTeams } from '../src/tokens';

describe('TEAM_NAMES', () => {
  // Every team with a stripe colour has a name, and no name lacks a stripe.
  it.each(['NHL', 'NBA'] as const)('names the same %s teams as the stripe colours', (league) => {
    expect(Object.keys(TEAM_NAMES[league]).sort()).toEqual(Object.keys(lightTeams[league]).sort());
  });
});

describe('nameLines', () => {
  it.each([
    ['Columbus Blue Jackets', 'Blue Jackets', ['Columbus', 'Blue Jackets']],
    ['Oklahoma City Thunder', 'Thunder', ['Oklahoma City', 'Thunder']],
    // Names that don't fit together stand whole, on one line.
    ['Utah Hockey Club', 'Utah', [null, 'Utah Hockey Club']],
    ['Thunder', 'Thunder', [null, 'Thunder']],
  ])('%s breaks before its nickname', (fullName, name, lines) => {
    expect(nameLines({ fullName, name })).toEqual(lines);
  });
});

describe('teamName', () => {
  it.each([
    ['NHL', 'CBJ', 'Columbus Blue Jackets'],
    ['NHL', 'PIT', 'Pittsburgh Penguins'],
    ['NHL', 'UTA', 'Utah Mammoth'],
    ['NBA', 'GS', 'Golden State Warriors'],
    ['NBA', 'DAL', 'Dallas Mavericks'],
    ['NBA', 'UTAH', 'Utah Jazz'],
    ['NBA', 'POR', 'Portland Trail Blazers'],
  ] as const)('%s %s is the %s', (league, abbrev, name) => {
    expect(teamName(league, abbrev)).toBe(name);
  });

  // The same code means another team in the other league.
  it('reads the code in its own league', () => {
    expect(teamName('NHL', 'DAL')).toBe('Dallas Stars');
    expect(teamName('NBA', 'BOS')).toBe('Boston Celtics');
  });

  // A team the table doesn't know yet (an expansion, a rename) still shows, as its code.
  it('falls back to the code for an unknown team', () => {
    expect(teamName('NHL', 'XYZ')).toBe('XYZ');
    expect(teamName('NBA', 'toString')).toBe('toString');
  });
});

describe('currentTeam', () => {
  const on = (abbrev: string, name: string) => ({
    league: 'NHL' as const,
    team: { abbrev, name },
  });

  it('gives the full name, not the nickname the API sends', () => {
    expect(currentTeam(on('PIT', 'Penguins'))).toBe('Pittsburgh Penguins');
  });

  it('keeps the API’s name for a team the table does not know', () => {
    expect(currentTeam(on('XYZ', 'Comets'))).toBe('Comets');
  });

  it('is null without a team', () => {
    expect(currentTeam({ league: 'NHL', team: null })).toBeNull();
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
      away: { abbrev: 'Columbus Blue Jackets', score: 4 },
      home: { abbrev: 'Pittsburgh Penguins', score: 3 },
    });
  });
});
