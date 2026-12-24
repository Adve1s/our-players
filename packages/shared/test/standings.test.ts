import { describe, expect, it } from 'vitest';
import { gameStandingSchema, teamPublicId } from '../src/index';

describe('teamPublicId', () => {
  it('is the league and the source ID', () => {
    expect(teamPublicId('NBA', '17')).toBe('nba-17');
  });
});

describe('gameStandingSchema', () => {
  const standing = {
    wins: 21,
    losses: 19,
    otLosses: 7,
    place: { conference: 'EAST', rank: 15 },
  };

  it.each([
    ['a place', standing],
    ['no place', { ...standing, place: null }],
  ])('accepts a record with %s', (_, value) => {
    expect(gameStandingSchema.parse(value)).toEqual(value);
  });

  it.each([
    ['negative wins', { ...standing, wins: -1 }],
    ['rank 0', { ...standing, place: { conference: 'EAST', rank: 0 } }],
  ])('rejects %s', (_, value) => {
    expect(gameStandingSchema.safeParse(value).success).toBe(false);
  });
});
