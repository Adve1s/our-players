import type { GameLogEntry, PlayerResponse, SeasonStatsEntry } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  LAST_GAMES_MAX,
  lastGameIds,
  lastGameState,
  lineAge,
  logDay,
  logSeasons,
  type SearchLine,
  searchLine,
} from '../src/lib/search-line';

const TODAY = '2026-03-24';

const base: PlayerResponse = {
  id: 'nhl-8478007',
  league: 'NHL',
  firstName: 'Elvis',
  lastName: 'Merzlikins',
  position: 'G',
  team: null,
  nationality: 'LVA',
  active: true,
  positionGroup: 'goalie',
  jersey: '90',
  birthDate: '1994-04-13',
  birthCity: 'Riga',
  birthCountry: 'LVA',
  nationalitySource: 'birth',
  seasonStats: [],
  gameLog: [],
};

const hockeyGame: GameLogEntry['game'] = {
  id: 'nhl-2025020700',
  league: 'NHL',
  seasonType: 'REG',
  gameDate: '2026-01-17',
  startTimeUtc: '2026-01-18T00:00:00.000Z',
  status: 'FINAL',
  endedIn: 'SO',
  away: { abbrev: 'CBJ', score: 4 },
  home: { abbrev: 'PIT', score: 3 },
};

const basketballGame: GameLogEntry['game'] = {
  id: 'nba-401810899',
  league: 'NBA',
  seasonType: 'REG',
  gameDate: '2026-03-23',
  startTimeUtc: '2026-03-23T23:30:00.000Z',
  status: 'FINAL',
  endedIn: 'OT',
  away: { abbrev: 'GS', score: 137 },
  home: { abbrev: 'DAL', score: 131 },
};

const goalieLine: GameLogEntry = {
  type: 'line',
  game: hockeyGame,
  side: 'away',
  line: {
    kind: 'hockey_goalie',
    stats: {
      saves: 30,
      shotsAgainst: 33,
      goalsAgainst: 3,
      savePct: 30 / 33,
      toiSeconds: 3900,
      decision: 'W',
    },
  },
};

const skaterLine: GameLogEntry = {
  type: 'line',
  game: hockeyGame,
  side: 'home',
  line: {
    kind: 'hockey_skater',
    stats: { goals: 1, assists: 0, points: 1, plusMinus: -1, shots: 4, toiSeconds: 1100 },
  },
};

const basketballLine: GameLogEntry = {
  type: 'line',
  game: basketballGame,
  side: 'away',
  line: {
    kind: 'basketball_player',
    stats: {
      minutes: 29,
      points: 22,
      rebounds: 7,
      assists: 5,
      fgMade: 8,
      fgAttempted: 15,
      threeMade: 3,
      threeAttempted: 7,
      ftMade: 3,
      ftAttempted: 4,
      turnovers: 2,
      steals: 1,
      blocks: 2,
      offRebounds: 1,
      defRebounds: 6,
      fouls: 3,
      plusMinus: 6,
    },
  },
};

const dnp: GameLogEntry = {
  type: 'dnp',
  game: basketballGame,
  side: 'home',
  reason: 'Coach decision',
};

const skaterSeason: SeasonStatsEntry = {
  kind: 'hockey_skater',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: {
    gamesPlayed: 60,
    goals: 10,
    assists: 20,
    points: 30,
    plusMinus: 2,
    shots: 120,
    pim: 10,
    powerPlayGoals: 3,
    toiPerGameSeconds: 1000,
  },
};

const basketballSeason = (
  seasonType: 'REG' | 'POST',
  gamesPlayed: number,
  points: number,
): SeasonStatsEntry => ({
  kind: 'basketball_player',
  season: '2025-26',
  seasonType,
  basis: 'totals',
  stats: {
    gamesPlayed,
    minutes: 0,
    points,
    rebounds: 0,
    assists: 0,
    turnovers: 0,
    steals: 0,
    blocks: 0,
    fouls: 0,
    fgMade: 0,
    fgAttempted: 0,
    threeMade: 0,
    threeAttempted: 0,
    ftMade: 0,
    ftAttempted: 0,
    fgPct: 0,
    threePct: 0,
    ftPct: 0,
  },
});

const goalieSeason: SeasonStatsEntry = {
  kind: 'hockey_goalie',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: {
    gamesPlayed: 40,
    gamesStarted: 39,
    wins: 20,
    losses: 15,
    otLosses: 4,
    saves: 1000,
    shotsAgainst: 1093,
    goalsAgainst: 93,
    savePct: 0.9149,
    goalsAgainstAverage: 2.4,
    shutouts: 2,
    toiSeconds: 140000,
  },
};

describe('searchLine', () => {
  it.each<[string, PlayerResponse, SearchLine | null]>([
    [
      // The newest entry leads; "Last night" when the game day is the device's yesterday.
      'basketball: points, with his side’s result',
      {
        ...base,
        league: 'NBA',
        position: 'C',
        gameLog: [basketballLine, dnp],
      },
      {
        kind: 'game',
        mark: 'W',
        value: '22',
        caption: 'PTS · Last night',
        muted: false,
        label: 'last game: win, 22 points, last night',
        team: 'GS',
      },
    ],
    [
      // Over a week old: the value muted, so it doesn't read as news.
      'a skater: points, an older game by its date and muted, one point said singular',
      { ...base, position: 'C', gameLog: [skaterLine] },
      {
        kind: 'game',
        mark: 'L',
        value: '1',
        caption: 'PTS · Jan 17',
        muted: true,
        label: 'last game: loss, 1 point, Jan 17',
        team: 'PIT',
      },
    ],
    [
      'a goalie: saves',
      { ...base, gameLog: [goalieLine], seasonStats: [goalieSeason] },
      {
        kind: 'game',
        mark: 'W',
        value: '30',
        caption: 'SV · Jan 17',
        muted: true,
        label: 'last game: win, 30 saves, Jan 17',
        team: 'CBJ',
      },
    ],
    [
      'a DNP: muted, no result, the date under it',
      { ...base, league: 'NBA', gameLog: [dnp] },
      {
        kind: 'dnp',
        mark: null,
        value: 'DNP',
        caption: 'Last night',
        muted: true,
        label: 'last game: did not play, last night',
        team: 'DAL',
      },
    ],
    [
      // A season figure isn't a game: one caption line, "this season" when it is the current one.
      'no logged game: the season figure (basketball points per game)',
      {
        ...base,
        league: 'NBA',
        seasonStats: [basketballSeason('POST', 0, 0), basketballSeason('REG', 50, 1003)],
      },
      {
        kind: 'season',
        mark: null,
        value: '20.1',
        caption: 'PPG this season',
        muted: true,
        label: '2025–26 season: 20.1 points per game',
        team: null,
      },
    ],
    [
      'no logged game: a skater’s season points',
      { ...base, seasonStats: [skaterSeason] },
      {
        kind: 'season',
        mark: null,
        value: '30',
        caption: 'PTS this season',
        muted: true,
        label: '2025–26 season: 30 points',
        team: null,
      },
    ],
    [
      // His season saves total says little; the save percentage is the goalie's season figure.
      'no logged game: a goalie’s season save percentage',
      { ...base, seasonStats: [goalieSeason] },
      {
        kind: 'season',
        mark: null,
        value: '.915',
        caption: 'SV% this season',
        muted: true,
        label: '2025–26 season: save percentage .915',
        team: null,
      },
    ],
    [
      'no game and no season with games: nothing',
      { ...base, league: 'NBA', seasonStats: [basketballSeason('REG', 0, 0)] },
      null,
    ],
    ['nothing at all: nothing', base, null],
  ])('%s', (_, player, line) => {
    expect(searchLine(player, TODAY)).toEqual(line);
  });

  it('a game from an earlier season says its year, also in the label', () => {
    expect(searchLine({ ...base, gameLog: [goalieLine] }, '2026-11-27')).toMatchObject({
      caption: 'SV · Jan 17, 2026',
      muted: true,
      label: 'last game: win, 30 saves, Jan 17, 2026',
    });
  });

  it('a DNP from an earlier season says its year', () => {
    expect(searchLine({ ...base, league: 'NBA', gameLog: [dnp] }, '2026-11-27')).toMatchObject({
      caption: 'Mar 23, 2026',
      label: 'last game: did not play, Mar 23, 2026',
    });
  });

  it('an earlier season’s figure names that season', () => {
    expect(searchLine({ ...base, seasonStats: [skaterSeason] }, '2026-11-27')).toMatchObject({
      kind: 'season',
      caption: 'PTS in 2025–26',
      label: '2025–26 season: 30 points',
    });
  });

  it('a game not yet final has no result', () => {
    const live: GameLogEntry = {
      ...basketballLine,
      game: { ...basketballGame, status: 'LIVE', endedIn: null },
    };
    expect(searchLine({ ...base, league: 'NBA', gameLog: [live] }, TODAY)).toMatchObject({
      mark: null,
      value: '22',
      label: 'last game: 22 points, last night',
    });
  });
});

describe('lineAge', () => {
  it.each([
    ['the same day', '2026-03-24', '2026-03-24', 'recent'],
    ['last night', '2026-03-23', '2026-03-24', 'recent'],
    ['a week ago', '2026-03-17', '2026-03-24', 'recent'],
    ['eight days ago', '2026-03-16', '2026-03-24', 'older'],
    ['two months ago, this season', '2026-01-17', '2026-03-24', 'older'],
    // A season runs October to June, so one game can be half a year old and still this season's.
    ['180 days ago, this season', '2025-10-30', '2026-04-28', 'older'],
    ['181 days ago, this season', '2025-10-29', '2026-04-28', 'dated'],
    ['last season’s finals, four months ago', '2025-06-17', '2025-10-20', 'dated'],
    ['a June game seen in June: the same season', '2026-06-10', '2026-06-20', 'older'],
  ] as const)('%s', (_, gameDate, today, age) => {
    expect(lineAge(gameDate, today)).toBe(age);
  });
});

// The player page's dates: a game from an earlier season or over half a year back also says its year,
// as Search's column does.
describe('logDay', () => {
  it.each([
    ['last night', '2026-03-23', '2026-03-24', 'Mon, Mar 23'],
    ['two months ago, this season', '2026-01-17', '2026-03-24', 'Sat, Jan 17'],
    ['last season', '2025-06-17', '2025-10-20', 'Tue, Jun 17, 2025'],
  ] as const)('%s', (_, gameDate, today, day) => {
    expect(logDay(gameDate, today)).toBe(day);
  });
});

describe('logSeasons', () => {
  it.each([
    ['no row is dated', ['2026-03-23', '2026-01-17'], '2026-03-24', undefined],
    ['one earlier season', ['2025-04-12', '2025-03-30'], '2025-10-20', '2024–25'],
    ['this season, over half a year back', ['2025-10-08'], '2026-04-20', '2025–26'],
    [
      'across a season split, newest first',
      ['2025-10-14', '2025-04-12'],
      '2025-10-20',
      '2025–26, 2024–25',
    ],
  ] as const)('%s', (_, dates, today, seasons) => {
    expect(logSeasons(dates, today)).toBe(seasons);
  });
});

describe('lastGameIds', () => {
  const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `nhl-${i}` as const }));

  it(`asks for up to ${LAST_GAMES_MAX} players`, () => {
    expect(lastGameIds(ids(LAST_GAMES_MAX))).toEqual(ids(LAST_GAMES_MAX).map((p) => p.id));
  });

  it('asks for none past that: a short term would fire a request per hit', () => {
    expect(lastGameIds(ids(LAST_GAMES_MAX + 1))).toEqual([]);
  });
});

describe('lastGameState', () => {
  it.each([
    ['loading while the first fetch runs', 'fetching', 'loading'],
    ['nothing while offline (paused)', 'paused', null],
    ['nothing after an error or when not asked for', 'idle', null],
  ] as const)('%s', (_, fetchStatus, state) => {
    expect(lastGameState({ data: undefined, fetchStatus }, TODAY)).toBe(state);
  });

  it('the line once loaded, also while a refetch runs', () => {
    expect(
      lastGameState({ data: { ...base, gameLog: [goalieLine] }, fetchStatus: 'fetching' }, TODAY),
    ).toMatchObject({ value: '30' });
  });
});
