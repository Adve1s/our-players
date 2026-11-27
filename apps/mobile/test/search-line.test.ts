import type { GameLogEntry, PlayerResponse } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  LAST_GAMES_MAX,
  lastGameIds,
  lastTeam,
  lineAge,
  logDay,
  logSeasons,
} from '../src/lib/search-line';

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

// Search fills a row's meta from this when the player has no current team ("CBJ, Goalie").
describe('lastTeam', () => {
  it.each<[string, GameLogEntry[], string | null]>([
    ['a goalie on the away side', [goalieLine], 'CBJ'],
    ['a skater on the home side', [skaterLine], 'PIT'],
    ['a DNP still names his side', [dnp], 'DAL'],
    ['the newest entry leads', [basketballLine, dnp], 'GS'],
    ['no logged game: none', [], null],
  ])('%s', (_, gameLog, team) => {
    expect(lastTeam({ ...base, gameLog })).toBe(team);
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

// The player page's dates: a game from an earlier season or over half a year back also says its year.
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
