import type { GameLogEntry, PlayerResponse, SeasonStatsEntry } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  LAST_GAMES_MAX,
  lastGameIds,
  lastGameState,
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
        mark: 'W',
        value: '22',
        caption: 'PTS · Last night',
        muted: false,
        label: 'last game: win, 22 points, last night',
        team: 'GS',
      },
    ],
    [
      'a skater: points, an older game by its date, one point said singular',
      { ...base, position: 'C', gameLog: [skaterLine] },
      {
        mark: 'L',
        value: '1',
        caption: 'PTS · Jan 17',
        muted: false,
        label: 'last game: loss, 1 point, Jan 17',
        team: 'PIT',
      },
    ],
    [
      'a goalie: saves',
      { ...base, gameLog: [goalieLine], seasonStats: [goalieSeason] },
      {
        mark: 'W',
        value: '30',
        caption: 'SV · Jan 17',
        muted: false,
        label: 'last game: win, 30 saves, Jan 17',
        team: 'CBJ',
      },
    ],
    [
      'a DNP: muted, no result, the date under it',
      { ...base, league: 'NBA', gameLog: [dnp] },
      {
        mark: null,
        value: 'DNP',
        caption: 'Last night',
        muted: true,
        label: 'last game: did not play, last night',
        team: 'DAL',
      },
    ],
    [
      'no logged game: the season figure, muted (basketball per game)',
      {
        ...base,
        league: 'NBA',
        seasonStats: [basketballSeason('POST', 0, 0), basketballSeason('REG', 50, 1003)],
      },
      {
        mark: null,
        value: '20.1',
        caption: 'PTS · 2025–26',
        muted: true,
        label: '2025–26 season: 20.1 points per game',
        team: null,
      },
    ],
    [
      'no logged game: a skater’s season points',
      { ...base, seasonStats: [skaterSeason] },
      {
        mark: null,
        value: '30',
        caption: 'PTS · 2025–26',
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
        mark: null,
        value: '.915',
        caption: 'SV% · 2025–26',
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
