import type {
  BracketSeries,
  GameLogEntry,
  SeasonStatsEntry,
  TeamResponse,
} from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  bracketNote,
  bracketRounds,
  logGroups,
  playoffRoster,
  seriesBrief,
  seriesLabel,
  spokenSeries,
  spotText,
  standingsView,
} from '../src/lib/playoffs';

const side = (abbrev: string | null, wins = 0, seed: string | null = null) => ({
  seed,
  wins,
  team: abbrev === null ? null : { id: 'nhl-1' as const, abbrev },
});
const series = (over: Partial<BracketSeries> = {}): BracketSeries => ({
  conference: 'EAST',
  top: side('PIT', 2, 'M2'),
  bottom: side('PHI', 3, 'M3'),
  winner: null,
  gameId: 'nhl-2025030146',
  ...over,
});
const open = series({ top: side(null), bottom: side(null), gameId: null });

describe('a playoff game’s series, in a tight place and aloud', () => {
  const game = {
    league: 'NHL' as const,
    seasonType: 'POST' as const,
    status: 'FINAL' as const,
    away: { abbrev: 'PIT' },
    home: { abbrev: 'PHI' },
    playoff: { round: 1, game: 4, awayWins: 1, homeWins: 3 },
  };

  it('leaves the round out where the day says it', () => {
    expect(seriesBrief(game)).toBe('Game 4 · PHI leads 3–1');
  });

  it.each([
    [
      'a play-in game keeps its name',
      { round: 0, game: 2, awayWins: 0, homeWins: 1 },
      'Play-In · 9th vs 10th',
    ],
    ['a round with nothing else', { round: 2, game: null, awayWins: 0, homeWins: 0 }, 'Round 2'],
    ['no series known', null, 'Playoffs'],
  ])('%s', (_, playoff, text) => {
    expect(seriesBrief({ ...game, playoff })).toBe(text);
  });

  it('names the teams aloud', () => {
    expect(spokenSeries(game)).toBe('Round 1, Game 4, Philadelphia Flyers leads 3–1');
    expect(spokenSeries({ ...game, seasonType: 'REG' })).toBeNull();
  });
});

describe('bracketRounds', () => {
  const rounds = [
    { round: 1, series: [series()] },
    { round: 2, series: [series(), open] },
    { round: 3, series: [series({ bottom: side(null), gameId: null }), open] },
  ];

  it('the newest round first, a next one only once a pair of it is known', () => {
    expect(bracketRounds(rounds).map((r) => r.round)).toEqual([2, 1]);
  });

  it('splits a round by conference, the final apart', () => {
    const west = series({ conference: 'WEST' });
    const final = series({ conference: null });
    const [last, first] = bracketRounds([
      { round: 1, series: [series(), west] },
      { round: 4, series: [final] },
    ]);
    expect(first).toMatchObject({ east: [series()], west: [west], final: null });
    expect(last).toMatchObject({ east: [], west: [], final });
  });
});

it('an empty spot says what it waits for', () => {
  expect(spotText('NBA', 1, side(null, 0, '8'))).toBe('Play-In');
  expect(spotText('NHL', 2, side(null))).toBe('TBD');
  expect(spotText('NHL', 1, side('PIT'))).toBe('PIT');
});

describe('seriesLabel', () => {
  it.each([
    ['under way', series(), 'Pittsburgh Penguins 2, Philadelphia Flyers 3, open game'],
    [
      'decided',
      series({ bottom: side('PHI', 4), winner: 'bottom' }),
      'Pittsburgh Penguins 2, Philadelphia Flyers 4, Philadelphia Flyers won the series, open game',
    ],
    [
      'not started, without a game',
      series({ top: side('PIT'), bottom: side(null), gameId: null }),
      'Pittsburgh Penguins against a team to be decided',
    ],
  ])('%s', (_, s, label) => {
    expect(seriesLabel('NHL', 1, s)).toBe(label);
  });

  it('a play-in game has a winner, not a series', () => {
    const s = series({ top: side('PHI', 1), bottom: side('ORL'), winner: 'top' });
    expect(seriesLabel('NBA', 0, s)).toBe(
      'Philadelphia 76ers against Orlando Magic, Philadelphia 76ers won, open game',
    );
  });
});

describe('bracketNote', () => {
  const rounds = [{ round: 4, series: [series({ conference: null, winner: 'bottom' })] }];
  it.each([
    ['projected', 'If the playoffs started today. Teams can still move.'],
    ['started', null],
    ['finished', 'The Philadelphia Flyers won the Stanley Cup.'],
  ] as const)('%s', (state, note) => {
    expect(bracketNote({ league: 'NHL', season: '2025-26', state, rounds })).toBe(note);
  });
});

describe('standingsView', () => {
  it.each([
    ['the table in the regular season', {}, 'projected', 'table'],
    ['the bracket in the playoffs', {}, 'started', 'bracket'],
    ['the bracket in the summer', {}, 'finished', 'bracket'],
    ['the table without a bracket (an API rolled back)', {}, undefined, 'table'],
    ['the choice made', { view: 'table' }, 'started', 'table'],
    ['the choice made early', { view: 'bracket' }, 'projected', 'bracket'],
    ['a team’s row in the table', { team: 'nhl-5' }, 'started', 'table'],
    ['nothing for a view it does not know', { view: 'x' }, 'started', 'bracket'],
  ] as const)('%s', (_, params, state, view) => {
    const bracket = state && { state, rounds: [{ round: 1, series: [series()] }] };
    expect(standingsView(params, bracket)).toBe(view);
  });

  it('the table while there is no bracket to show, even when asked for it', () => {
    expect(standingsView({ view: 'bracket' }, { state: 'projected', rounds: [] })).toBe('table');
  });
});

const stats = (gamesPlayed: number, points: number, seasonType: 'REG' | 'POST') =>
  ({
    kind: 'hockey_skater',
    season: '2025-26',
    seasonType,
    basis: 'totals',
    stats: {
      gamesPlayed,
      goals: 0,
      assists: points,
      points,
      plusMinus: 0,
      shots: 0,
      pim: 0,
      powerPlayGoals: 0,
      toiPerGameSeconds: 0,
    },
  }) satisfies SeasonStatsEntry;

describe('playoffRoster', () => {
  const player = (
    lastName: string,
    points: number,
    playoffs: number | null,
  ): TeamResponse['roster'][number] => ({
    id: `nhl-${points}`,
    firstName: 'A',
    lastName,
    nationality: null,
    position: 'C',
    positionGroup: 'forward',
    jersey: null,
    shown: false,
    seasonStats: stats(82, points, 'REG'),
    playoffStats: playoffs === null ? null : stats(4, playoffs, 'POST'),
  });

  it('has everyone’s playoff numbers, in their order', () => {
    const roster = playoffRoster([
      player('Star', 90, 1),
      player('Scratch', 50, null),
      player('Hero', 20, 6),
    ]);
    expect(roster?.map((p) => [p.lastName, p.seasonStats?.stats.gamesPlayed ?? null])).toEqual([
      ['Hero', 4],
      ['Star', 4],
      ['Scratch', null],
    ]);
  });

  it.each([
    ['nobody has played in the playoffs', [player('Star', 90, null)]],
    ['the API is an old one', [{ ...player('Star', 90, null), playoffStats: undefined }]],
  ])('is null when %s', (_, roster) => {
    expect(playoffRoster(roster)).toBeNull();
  });
});

describe('logGroups', () => {
  const entry = (seasonType: 'PRE' | 'REG' | 'POST', round = 1): GameLogEntry => ({
    type: 'dnp',
    side: 'home',
    reason: null,
    game: {
      id: 'nhl-1',
      league: 'NHL',
      seasonType,
      gameDate: '2026-04-25',
      startTimeUtc: '2026-04-25T23:00:00Z',
      status: 'FINAL',
      endedIn: 'REG',
      away: { abbrev: 'PIT', score: 1 },
      home: { abbrev: 'PHI', score: 2 },
      ...(seasonType === 'POST' ? { playoff: { round, game: 1, awayWins: 0, homeWins: 1 } } : {}),
    },
  });
  const titles = (log: GameLogEntry[]) => logGroups(log).map((g) => [g.title, g.log.length]);

  it('a log of regular-season games needs no title', () => {
    expect(titles([entry('REG'), entry('REG')])).toEqual([[null, 2]]);
  });

  it('names each stretch once the playoffs or the preseason are in it', () => {
    expect(titles([entry('POST'), entry('POST'), entry('POST', 0), entry('REG')])).toEqual([
      ['Playoffs', 2],
      ['Play-In', 1],
      ['Regular season', 1],
    ]);
    expect(titles([entry('POST')])).toEqual([['Playoffs', 1]]);
  });
});
