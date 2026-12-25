import type {
  BracketSeries,
  BracketStanding,
  GameLogEntry,
  GameSummary,
  SeasonStatsEntry,
  TeamResponse,
} from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  bracketMarks,
  bracketNote,
  bracketRounds,
  bracketTree,
  logGroups,
  playoffRoster,
  seriesBrief,
  seriesLabel,
  spokenSeries,
  spotNumber,
  spotText,
  standingsView,
  standingText,
  treeWidths,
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

describe('bracketTree', () => {
  const west = { conference: 'WEST' as const };
  const round = (n: number, count: number) => ({
    round: n,
    series: [...Array(count).fill(open), ...Array(count).fill({ ...open, ...west })],
  });
  const final = { round: 4, series: [{ ...open, conference: null }] };
  const rounds = [round(1, 4), round(2, 2), round(3, 1), final];

  it('a conference’s rounds from the first, undecided pairs too, and the final apart', () => {
    const tree = bracketTree({ state: 'started', rounds });
    expect(tree?.east.map((r) => r.length)).toEqual([4, 2, 1]);
    expect(tree?.west.map((r) => r.length)).toEqual([4, 2, 1]);
    expect(tree?.west.flat().every((s) => s.conference === 'WEST')).toBe(true);
    expect(tree?.final).toEqual(final.series[0]);
  });

  it('leaves the play-in out', () => {
    const tree = bracketTree({ state: 'started', rounds: [round(0, 3), ...rounds] });
    expect(tree?.east.map((r) => r.length)).toEqual([4, 2, 1]);
  });

  it('none before the playoffs, or when a round isn’t whole', () => {
    expect(bracketTree({ state: 'projected', rounds: [round(1, 4)] })).toBeNull();
    expect(bracketTree({ state: 'started', rounds: rounds.slice(0, 3) })).toBeNull();
    expect(bracketTree({ state: 'started', rounds: [round(1, 3), ...rounds.slice(1)] })).toBeNull();
  });
});

// The API's games of a play-in pair: the 7th at home, so the box's order is not the game's.
const playInGame = (over: Partial<GameSummary> = {}): GameSummary => ({
  id: 'nba-1',
  league: 'NBA',
  seasonType: 'POST',
  gameDate: '2026-04-15',
  startTimeUtc: '2026-04-15T23:30:00.000Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { id: 'nba-19', abbrev: 'ORL', score: 97 },
  home: { id: 'nba-20', abbrev: 'PHI', score: 109 },
  playoff: { round: 0, game: 1, awayWins: 0, homeWins: 1 },
  ...over,
});
const playIn = (over: Partial<BracketSeries> = {}) =>
  series({
    top: { seed: '7', wins: 1, team: { id: 'nba-20', abbrev: 'PHI' } },
    bottom: { seed: '8', wins: 0, team: { id: 'nba-19', abbrev: 'ORL' } },
    winner: 'top',
    games: [playInGame()],
    ...over,
  });
const unplayed = playInGame({
  status: 'SCHEDULED',
  endedIn: null,
  away: { id: 'nba-19', abbrev: 'ORL', score: null },
  home: { id: 'nba-20', abbrev: 'PHI', score: null },
});

describe('the number beside a bracket’s team', () => {
  it.each([
    ['a series’ wins', 1, series(), [2, 3]],
    ['nothing before a series has a game', 2, open, [null, null]],
    ['a play-in game’s points', 0, playIn(), [109, 97]],
    [
      'nothing while a play-in game has no score',
      0,
      playIn({ winner: null, games: [unplayed] }),
      [null, null],
    ],
    ['a play-in win from an API that sends no games', 0, playIn({ games: undefined }), [1, 0]],
    [
      'nothing there before it is over',
      0,
      playIn({ games: undefined, winner: null }),
      [null, null],
    ],
  ] as const)('%s', (_, round, s, numbers) => {
    expect([spotNumber(round, s, 'top'), spotNumber(round, s, 'bottom')]).toEqual(numbers);
  });
});

it('an empty spot says what it waits for', () => {
  expect(spotText('NBA', 1, side(null, 0, '8'))).toBe('Play-In');
  expect(spotText('NHL', 2, side(null))).toBe('TBD');
  expect(spotText('NHL', 1, side('PIT'))).toBe('PIT');
});

describe('seriesLabel', () => {
  it.each([
    ['under way', series(), 'M2 Pittsburgh Penguins 2, M3 Philadelphia Flyers 3, open game'],
    [
      'decided',
      series({ bottom: side('PHI', 4), winner: 'bottom' }),
      'M2 Pittsburgh Penguins 2, Philadelphia Flyers 4, Philadelphia Flyers won the series, open game',
    ],
    [
      'not started, without a game',
      series({ top: side('PIT'), bottom: side(null), gameId: null }),
      'Pittsburgh Penguins against a team to be decided',
    ],
    [
      'waiting for the play-in',
      series({ top: side('PIT', 0, '1'), bottom: side(null, 0, '8'), gameId: null }),
      '1 Pittsburgh Penguins against a team to be decided',
    ],
  ])('%s', (_, s, label) => {
    expect(seriesLabel('NHL', 1, s)).toBe(label);
  });

  it('the last play-in game says what it is for; the final has no seeds, on screen or aloud', () => {
    const last = series({ top: side('PHI'), bottom: side('ORL'), gameId: null });
    expect(seriesLabel('NBA', 0, last)).toBe(
      'For the 8th seed, Philadelphia 76ers against Orlando Magic',
    );
    expect(seriesLabel('NHL', 4, series({ conference: null }))).toBe(
      'Pittsburgh Penguins 2, Philadelphia Flyers 3, open game',
    );
  });

  it('says the play-in game’s points, and that a series opens once its games are known', () => {
    expect(seriesLabel('NBA', 0, playIn())).toBe(
      '7 Philadelphia 76ers 109, 8 Orlando Magic 97, Philadelphia 76ers won, open game',
    );
    expect(seriesLabel('NHL', 1, series({ games: [playInGame()] }))).toBe(
      'M2 Pittsburgh Penguins 2, M3 Philadelphia Flyers 3, open series',
    );
  });

  it('a play-in game has a winner, not a series', () => {
    const s = series({ top: side('PHI', 1, '7'), bottom: side('ORL', 0, '8'), winner: 'top' });
    expect(seriesLabel('NBA', 0, s)).toBe(
      '7 Philadelphia 76ers against 8 Orlando Magic, Philadelphia 76ers won, open game',
    );
  });
});

describe('before the playoffs', () => {
  const standing = (over: Partial<BracketStanding> = {}): BracketStanding => ({
    wins: 50,
    losses: 23,
    points: 109,
    secured: null,
    ...over,
  });
  const pair = (top: BracketStanding, bottom: BracketStanding) =>
    series({
      top: { ...side('PIT', 0, 'M2'), standing: top },
      bottom: { ...side('PHI', 0, 'M3'), standing: bottom },
      gameId: null,
    });
  const bracket = (...list: BracketSeries[]) => ({
    league: 'NHL' as const,
    season: '2026-27',
    state: 'projected' as const,
    rounds: [{ round: 1, series: list }],
  });

  it('a team shows its points, in the NBA its record', () => {
    expect(standingText(standing())).toBe('109');
    expect(standingText(standing({ points: null }))).toBe('50–23');
  });

  it('says aloud where each team stands and what is locked', () => {
    const s = pair(standing({ secured: 'seed' }), standing({ points: 98, secured: 'spot' }));
    expect(seriesLabel('NHL', 1, s)).toBe(
      'M2 Pittsburgh Penguins, 109 points, seed locked, against M3 Philadelphia Flyers, 98 points, sure of a playoff spot',
    );
    const nba = pair(standing({ points: null }), standing({ points: null, wins: 1, losses: 1 }));
    expect(seriesLabel('NHL', 1, nba)).toBe(
      'M2 Pittsburgh Penguins, 50 wins, 23 losses, against M3 Philadelphia Flyers, 1 win, 1 loss',
    );
  });

  it('explains only the marks in sight', () => {
    expect(bracketMarks(bracket(pair(standing(), standing())))).toEqual([]);
    expect(bracketMarks(bracket(pair(standing({ secured: 'spot' }), standing())))).toEqual([
      'spot',
    ]);
    expect(
      bracketMarks(bracket(pair(standing({ secured: 'spot' }), standing({ secured: 'seed' })))),
    ).toEqual(['spot', 'seed']);
  });

  it('with every seed locked says so once, without a mark on each team', () => {
    const done = bracket(pair(standing({ secured: 'seed' }), standing({ secured: 'seed' })));
    expect(bracketMarks(done)).toEqual([]);
    expect(bracketNote(done)).toBe('The regular season is decided: every seed is locked.');
    // The NBA's 7th and 8th seeds are still open then.
    expect(bracketNote({ ...done, league: 'NBA' })).toBe(
      'The regular season is decided. The play-in settles the 7th and 8th seeds.',
    );
  });
});

describe('bracketNote', () => {
  const rounds = [{ round: 4, series: [series({ conference: null, winner: 'bottom' })] }];
  it.each([
    [
      'projected',
      'If the playoffs started today, with each team’s points so far. Teams can still move.',
    ],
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

describe('treeWidths', () => {
  // A window less the page's gutters.
  const room = (width: number) => width - 32;

  it.each([
    ['a 360 dp phone', 'NHL', 360, 1, true],
    ['a 360 dp phone', 'NBA', 360, 1, true],
    ['a 412 dp phone', 'NHL', 412, 1, true],
    ['a 320 dp phone', 'NHL', 320, 1, false],
    ['a 320 dp phone', 'NBA', 320, 1, false],
    ['a large font', 'NHL', 412, 1.5, false],
    ['a small font, which gives no room back', 'NHL', 320, 0.85, false],
  ] as const)('%s, %s: drawn or a list', (_, league, width, scale, drawn) => {
    expect(treeWidths(league, room(width), scale) !== null).toBe(drawn);
  });

  it('fills the room, round 1 wider by its seeds', () => {
    const widths = treeWidths('NHL', room(412), 1);
    if (!widths) throw new Error('no tree');
    expect(widths.first + 2 * widths.later + 2 * 14).toBeCloseTo(room(412));
    expect(widths.first - widths.later).toBeCloseTo(38);
  });
});
