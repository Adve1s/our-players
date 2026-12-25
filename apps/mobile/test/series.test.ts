import type { BracketResponse, BracketSeries, GameSummary } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { bracketQuery } from '../src/api/queries';
import { findSeries, scoresBeside, seriesHref, seriesParams, seriesRows } from '../src/lib/series';

const PIT = { id: 'nhl-5' as const, abbrev: 'PIT' };
const PHI = { id: 'nhl-4' as const, abbrev: 'PHI' };

const game = (n: number, over: Partial<GameSummary> = {}): GameSummary => ({
  id: `nhl-202503014${n}`,
  league: 'NHL',
  seasonType: 'POST',
  gameDate: '2026-04-18',
  startTimeUtc: '2026-04-18T23:00:00.000Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { ...PHI, score: 3 },
  home: { ...PIT, score: 2 },
  playoff: { round: 1, game: n, awayWins: 1, homeWins: 0 },
  ...over,
});
const upcoming = (n: number, over: Partial<GameSummary> = {}): GameSummary =>
  game(n, {
    status: 'SCHEDULED',
    endedIn: null,
    gameDate: '2026-04-27',
    startTimeUtc: '2026-04-27T23:00:00.000Z',
    away: { ...PHI, score: null },
    home: { ...PIT, score: null },
    playoff: { round: 1, game: n, awayWins: 3, homeWins: 1 },
    ...over,
  });
const series = (over: Partial<BracketSeries> = {}): BracketSeries => ({
  conference: 'EAST',
  top: { seed: 'M2', team: PIT, wins: 1 },
  bottom: { seed: 'M3', team: PHI, wins: 3 },
  winner: null,
  gameId: 'nhl-2025030145',
  games: [game(1)],
  ...over,
});
const bracket = (round: number, ...list: BracketSeries[]): BracketResponse => ({
  league: 'NHL',
  season: '2025-26',
  state: 'started',
  rounds: [{ round, series: list }],
});

describe('what a bracket’s box opens', () => {
  it.each([
    ['its series', 1, series(), '/series?league=NHL&round=1&team=nhl-5'],
    ['the game of a play-in pair', 0, series(), '/game/nhl-2025030145'],
    [
      'the game, from an API that sends no games',
      1,
      series({ games: undefined }),
      '/game/nhl-2025030145',
    ],
    ['nothing before a game is known', 1, series({ games: [], gameId: null }), null],
  ])('%s', (_, round, s, href) => {
    expect(seriesHref('NHL', round, s)).toBe(href);
  });
});

describe('seriesParams', () => {
  it('reads the address', () => {
    expect(seriesParams({ league: 'NHL', round: '1', team: 'nhl-5' })).toEqual({
      league: 'NHL',
      round: 1,
      team: 'nhl-5',
    });
  });

  it.each([
    ['nothing', {}],
    ['an unknown league', { league: 'KHL', round: '1', team: 'nhl-5' }],
    ['a round that is no number', { league: 'NHL', round: 'x', team: 'nhl-5' }],
    ['a round left empty', { league: 'NHL', round: '', team: 'nhl-5' }],
    ['the play-in, which has no series', { league: 'NBA', round: '0', team: 'nba-9' }],
    ['a malformed team', { league: 'NHL', round: '1', team: 'x' }],
    ['a value given twice', { league: 'NHL', round: ['1', '2'], team: 'nhl-5' }],
  ])('is null for %s', (_, params) => {
    expect(seriesParams(params)).toBeNull();
  });
});

describe('findSeries', () => {
  it('finds a team’s series of a round, from either side', () => {
    const s = series();
    expect(findSeries(bracket(1, s), { round: 1, team: 'nhl-5' })?.series).toBe(s);
    expect(findSeries(bracket(1, s), { round: 1, team: 'nhl-4' })).toEqual({
      series: s,
      top: { ...PIT, wins: 1 },
      bottom: { ...PHI, wins: 3 },
      games: s.games,
    });
  });

  it.each([
    ['another round', bracket(2, series()), 'nhl-5'],
    ['another team', bracket(1, series()), 'nhl-6'],
    ['a series without games yet', bracket(1, series({ games: [] })), 'nhl-5'],
    ['an API that sends no games', bracket(1, series({ games: undefined })), 'nhl-5'],
  ] as const)('is null for %s', (_, b, team) => {
    expect(findSeries(b, { round: 1, team })).toBeNull();
  });
});

describe('seriesRows', () => {
  const now = new Date('2026-04-26T12:00:00Z');
  const rows = (...games: GameSummary[]) => seriesRows(games, PIT, now, 'en-GB', 'Europe/Riga');

  it('a game played: its scores in the plate’s order, whoever was at home', () => {
    expect(
      rows(
        game(1, { endedIn: 'OT' }),
        game(2, { away: { ...PIT, score: 5 }, home: { ...PHI, score: 0 } }),
      ),
    ).toEqual([
      {
        id: 'nhl-2025030141',
        title: 'Game 1',
        line: 'Sat, Apr 18 · at PIT · OT',
        scores: [2, 3],
        status: null,
        label:
          'Game 1, Sat, Apr 18, Philadelphia Flyers 3–2 Pittsburgh Penguins, Final/OT, open game',
      },
      {
        id: 'nhl-2025030142',
        title: 'Game 2',
        line: 'Sat, Apr 18 · at PHI',
        scores: [5, 0],
        status: null,
        label: 'Game 2, Sat, Apr 18, Pittsburgh Penguins 5–0 Philadelphia Flyers, Final, open game',
      },
    ]);
  });

  it('a game to come: its start, and whether it may not be needed', () => {
    const later = { gameDate: '2026-04-29', startTimeUtc: '2026-04-29T23:00:00.000Z' };
    expect(rows(upcoming(5), upcoming(6, later))).toMatchObject([
      { title: 'Game 5', line: 'Mon, Apr 27 · at PIT', scores: null, status: 'Tue 02:00' },
      { title: 'Game 6 if needed', scores: null, status: 'Thu 02:00' },
    ]);
  });

  it('says what else a game is', () => {
    const live = game(1, { status: 'LIVE', endedIn: null });
    expect(rows(live)).toMatchObject([
      { line: 'Sat, Apr 18 · at PIT · Live', scores: [2, 3], status: null },
    ]);
    expect(rows(upcoming(5, { status: 'POSTPONED' }))).toMatchObject([
      { scores: null, status: 'Postponed' },
    ]);
    expect(
      rows(upcoming(5, { playoff: { round: 1, game: null, awayWins: 0, homeWins: 0 } })),
    ).toMatchObject([{ title: 'Game' }]);
  });
});

describe('scoresBeside', () => {
  it.each([
    ['a 412 dp phone', 412, 1, true],
    ['a 320 dp phone', 320, 1, true],
    ['200% zoom', 206, 1, false],
    ['a 360 dp phone at twice the font', 360, 2, false],
  ])('%s', (_, width, scale, beside) => {
    expect(scoresBeside(width, scale)).toBe(beside);
  });
});

it('an address that names no series asks the API for nothing', () => {
  expect(bracketQuery(null).enabled).toBe(false);
  expect(bracketQuery('NHL').enabled).toBe(true);
});
