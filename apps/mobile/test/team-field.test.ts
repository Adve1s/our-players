import { describe, expect, it } from 'vitest';
import { teamField } from '../src/lib/team-field';
import { dark, darkTeamFields, darkTeams, light, lightTeamFields } from '../src/tokens';

describe('teamField', () => {
  it('gives a light-scheme team its field, white ink and the bright stripe for its edge', () => {
    expect(teamField('NHL', 'CBJ', 'light')).toEqual({
      field: lightTeamFields.NHL.CBJ,
      ink: light.onField,
      muted: light.onFieldMuted,
      edge: darkTeams.NHL.CBJ,
    });
  });

  it('gives a dark-scheme team its own field and ink', () => {
    expect(teamField('NBA', 'DAL', 'dark')).toEqual({
      field: darkTeamFields.NBA.DAL,
      ink: dark.onField,
      muted: dark.onFieldMuted,
      edge: darkTeams.NBA.DAL,
    });
  });

  it('keys the field by league, so NHL and NBA teams with one abbreviation differ', () => {
    expect(teamField('NHL', 'DAL', 'light')?.field).not.toBe(
      teamField('NBA', 'DAL', 'light')?.field,
    );
  });

  it.each([
    ['an unknown abbreviation', 'XYZ'],
    ['no team', null],
  ])('has no field for %s', (_, abbrev) => {
    expect(teamField('NHL', abbrev, 'light')).toBeNull();
  });
});
