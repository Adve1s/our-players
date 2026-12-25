import { describe, expect, it } from 'vitest';
import { gameSummarySchema, playoffText } from '../src/index';

const game = (over: object = {}) => ({
  league: 'NHL' as const,
  seasonType: 'POST' as const,
  status: 'SCHEDULED' as const,
  away: { abbrev: 'PIT' },
  home: { abbrev: 'PHI' },
  playoff: { round: 1, game: 1, awayWins: 0, homeWins: 0 },
  ...over,
});
const playoff = (round: number, n: number | null, awayWins: number, homeWins: number) => ({
  round,
  game: n,
  awayWins,
  homeWins,
});

describe('playoffText', () => {
  it.each([
    ['a first game says no series score', playoff(1, 1, 0, 0), 'Round 1 · Game 1'],
    ['the away team leads', playoff(1, 4, 2, 1), 'Round 1 · Game 4 · PIT leads 2–1'],
    ['the home team leads', playoff(2, 4, 1, 2), 'Round 2 · Game 4 · PHI leads 2–1'],
    ['a tie', playoff(3, 3, 1, 1), 'Conference Final · Game 3 · Series tied 1–1'],
    ['the last round', playoff(4, 7, 3, 3), 'Stanley Cup Final · Game 7 · Series tied 3–3'],
    ['a game number the source left out', playoff(1, null, 1, 0), 'Round 1 · PIT leads 1–0'],
    // Game 4 is still to play, so game 5 is sure to come at 2–1 and not at 3–0.
    ['a sure game', playoff(1, 5, 2, 1), 'Round 1 · Game 5 · PIT leads 2–1'],
    ['an unsure game', playoff(1, 5, 3, 0), 'Round 1 · Game 5 if needed · PIT leads 3–0'],
    ['a sure game 5 after four', playoff(1, 5, 3, 1), 'Round 1 · Game 5 · PIT leads 3–1'],
    ['a far game 7', playoff(1, 7, 0, 0), 'Round 1 · Game 7 if needed'],
  ])('%s', (_name, p, text) => {
    expect(playoffText(game({ playoff: p }))).toBe(text);
  });

  it('a final that ends the series says who won it', () => {
    expect(playoffText(game({ status: 'FINAL', playoff: playoff(1, 6, 2, 4) }))).toBe(
      'Round 1 · Game 6 · PHI wins series 4–2',
    );
  });

  it('the NBA names its last rounds its own way', () => {
    const nba = (round: number) =>
      playoffText(game({ league: 'NBA', playoff: playoff(round, 1, 0, 0) }));
    expect([nba(3), nba(4)]).toEqual(['Conference Finals · Game 1', 'NBA Finals · Game 1']);
  });

  it.each([
    [1, 'Play-In · 7th vs 8th'],
    [2, 'Play-In · 9th vs 10th'],
    [3, 'Play-In · For the 8th seed'],
    [null, 'Play-In'],
  ])('play-in game %s reads %s', (n, text) => {
    expect(playoffText(game({ league: 'NBA', playoff: playoff(0, n, 0, 0) }))).toBe(text);
  });

  it('a playoff game without series info still says it is one', () => {
    expect(playoffText(game({ playoff: undefined }))).toBe('Playoffs');
  });

  it('is null for a regular-season game', () => {
    expect(playoffText(game({ seasonType: 'REG', playoff: null }))).toBeNull();
  });
});

it('a game from an API without playoff info still parses', () => {
  const side = { abbrev: 'PIT', score: null };
  const old = {
    id: 'nhl-1',
    league: 'NHL',
    seasonType: 'POST',
    gameDate: '2027-04-20',
    startTimeUtc: '2027-04-20T23:00:00.000Z',
    status: 'SCHEDULED',
    endedIn: null,
    away: side,
    home: side,
  };
  expect(gameSummarySchema.parse(old).playoff).toBeUndefined();
});
