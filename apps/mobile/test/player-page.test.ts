import type { GameLogEntry, PlayerResponse, SeasonStatsEntry } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  age,
  type Fact,
  factCells,
  logLead,
  logResult,
  logResultLabel,
  playerRole,
  seasonCells,
  seasonHeading,
} from '../src/lib/player-page';

const skater: SeasonStatsEntry = {
  kind: 'hockey_skater',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: {
    gamesPlayed: 82,
    goals: 30,
    assists: 45,
    points: 75,
    plusMinus: -3,
    shots: 210,
    pim: 20,
    powerPlayGoals: 9,
    toiPerGameSeconds: 1112.4,
  },
};
const goalieStats = {
  gamesPlayed: 50,
  gamesStarted: 49,
  wins: 25,
  losses: 18,
  otLosses: 6,
  saves: 1300,
  shotsAgainst: 1420,
  goalsAgainst: 120,
  goalsAgainstAverage: 2.456,
  shutouts: 3,
  toiSeconds: 175000,
};
const goalie: SeasonStatsEntry = {
  kind: 'hockey_goalie',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: { ...goalieStats, savePct: 0.9154 },
};
const goalieNoShots: SeasonStatsEntry = {
  kind: 'hockey_goalie',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: goalieStats,
};
const basketballStats = {
  gamesPlayed: 50,
  minutes: 1600,
  points: 1003,
  rebounds: 360,
  assists: 140,
  turnovers: 80,
  steals: 30,
  blocks: 90,
  fouls: 120,
  fgMade: 350,
  fgAttempted: 772,
  threeMade: 110,
  threeAttempted: 300,
  ftMade: 190,
  ftAttempted: 230,
  fgPct: 0.4531,
  threePct: 0.3667,
  ftPct: 0.826,
};
const basketball: SeasonStatsEntry = {
  kind: 'basketball_player',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: basketballStats,
};

describe('seasonCells', () => {
  it.each<[string, SeasonStatsEntry, [string, string][]]>([
    [
      'a skater shows signed +/- and TOI per game as m:ss',
      skater,
      [
        ['GP', '82'],
        ['G', '30'],
        ['A', '45'],
        ['PTS', '75'],
        ['+/\u2212', '\u22123'],
        ['SOG', '210'],
        ['TOI/GP', '18:32'],
      ],
    ],
    [
      'a goalie shows GAA to two decimals and SV% as .915',
      goalie,
      [
        ['GP', '50'],
        ['W', '25'],
        ['L', '18'],
        ['OTL', '6'],
        ['GAA', '2.46'],
        ['SV%', '.915'],
        ['SO', '3'],
      ],
    ],
    [
      'a goalie without a save percentage shows a dash',
      goalieNoShots,
      [
        ['GP', '50'],
        ['W', '25'],
        ['L', '18'],
        ['OTL', '6'],
        ['GAA', '2.46'],
        ['SV%', '–'],
        ['SO', '3'],
      ],
    ],
    [
      'basketball totals become per-game averages and percentages lose the sign',
      basketball,
      [
        ['GP', '50'],
        ['MIN', '32.0'],
        ['PTS', '20.1'],
        ['REB', '7.2'],
        ['AST', '2.8'],
        ['FG%', '45.3'],
        ['3P%', '36.7'],
        ['FT%', '82.6'],
      ],
    ],
    [
      'basketball per-game values are shown as they are',
      {
        ...basketball,
        basis: 'per_game',
        stats: { ...basketballStats, minutes: 31.96, points: 20.06, rebounds: 7.2, assists: 2.8 },
      },
      [
        ['GP', '50'],
        ['MIN', '32.0'],
        ['PTS', '20.1'],
        ['REB', '7.2'],
        ['AST', '2.8'],
        ['FG%', '45.3'],
        ['3P%', '36.7'],
        ['FT%', '82.6'],
      ],
    ],
    [
      'basketball with no games played shows dashes for the averages',
      {
        ...basketball,
        stats: {
          ...basketballStats,
          gamesPlayed: 0,
          minutes: 0,
          points: 0,
          rebounds: 0,
          assists: 0,
          fgPct: 0,
          threePct: 0,
          ftPct: 0,
        },
      },
      [
        ['GP', '0'],
        ['MIN', '–'],
        ['PTS', '–'],
        ['REB', '–'],
        ['AST', '–'],
        ['FG%', '–'],
        ['3P%', '–'],
        ['FT%', '–'],
      ],
    ],
  ])('%s', (_, entry, cells) => {
    expect(seasonCells(entry)).toEqual(cells.map(([label, value]) => ({ label, value })));
  });
});

describe('seasonHeading', () => {
  it.each<[SeasonStatsEntry['seasonType'], string]>([
    ['REG', 'Regular season 2025–26'],
    ['POST', 'Playoffs 2025–26'],
  ])('%s is headed %s', (seasonType, heading) => {
    expect(seasonHeading({ ...skater, seasonType })).toBe(heading);
  });
});

describe('age', () => {
  it.each<[string, string, number]>([
    ['the day before the birthday', '2026-06-12', 32],
    ['on the birthday', '2026-06-13', 33],
    ['the day after the birthday', '2026-06-14', 33],
  ])('%s', (_, today, years) => {
    expect(age('1993-06-13', today)).toBe(years);
  });
});

const player: PlayerResponse = {
  id: 'nhl-8478007',
  league: 'NHL',
  firstName: 'Elvis',
  lastName: 'Merzlikins',
  position: 'G',
  team: { abbrev: 'CBJ', name: 'Columbus Blue Jackets' },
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

describe('factCells', () => {
  const today = '2026-10-22';
  it.each<[string, PlayerResponse, Fact[]]>([
    [
      'a player who plays for his birth country shows age and birthplace, the country by name',
      player,
      [
        { label: 'Age', value: '32' },
        { label: 'Born', value: 'Riga, Latvia' },
      ],
    ],
    [
      'an override nationality gets its own National team cell, untagged',
      { ...player, birthCountry: 'USA', nationalitySource: 'override' },
      [
        { label: 'Age', value: '32' },
        { label: 'Born', value: 'Riga, United States' },
        { label: 'National team', value: 'Latvia' },
      ],
    ],
    [
      'no nationality leaves the nationality cell out',
      { ...player, nationality: null, nationalitySource: null },
      [
        { label: 'Age', value: '32' },
        { label: 'Born', value: 'Riga, Latvia' },
      ],
    ],
    [
      'no birth data shows the national team, since nothing else says it',
      { ...player, birthDate: null, birthCity: null, birthCountry: null },
      [{ label: 'National team', value: 'Latvia' }],
    ],
    [
      'only a birth country shows Born with its name alone',
      { ...player, birthDate: null, birthCity: null },
      [{ label: 'Born', value: 'Latvia' }],
    ],
  ])('%s', (_, p, cells) => {
    expect(factCells(p, today)).toEqual(cells);
  });
});

describe('playerRole', () => {
  it.each<[string, PlayerResponse, string]>([
    ['number, spelled-out position, team', player, '#90 Goalie, Columbus Blue Jackets'],
    [
      'an NBA position',
      { ...player, league: 'NBA', position: 'PF' },
      '#90 Power forward, Columbus Blue Jackets',
    ],
    [
      'a free agent without a jersey shows only the position',
      { ...player, team: null, jersey: null },
      'Goalie',
    ],
    [
      'no position (ESPN "NA") keeps the number',
      { ...player, position: null, positionGroup: null },
      '#90, Columbus Blue Jackets',
    ],
  ])('%s', (_, p, role) => {
    expect(playerRole(p)).toBe(role);
  });
});

const game: GameLogEntry['game'] = {
  id: 'nba-401810000',
  league: 'NBA',
  seasonType: 'REG',
  gameDate: '2026-03-23',
  startTimeUtc: '2026-03-23T23:30:00.000Z',
  status: 'FINAL',
  endedIn: 'OT',
  away: { abbrev: 'GS', score: 137 },
  home: { abbrev: 'DAL', score: 131 },
};

describe('logResult', () => {
  const entry = (patch: Partial<GameLogEntry['game']>, side: 'away' | 'home'): GameLogEntry => ({
    type: 'dnp',
    game: { ...game, ...patch },
    side,
    reason: null,
  });

  // From the player's side: his team's score first, then where it was played and against whom.
  it.each<[string, GameLogEntry, 'W' | 'L' | null, string]>([
    ['an away overtime win', entry({}, 'away'), 'W', '137–131 OT @ DAL'],
    ['a home overtime loss', entry({}, 'home'), 'L', '131–137 OT vs GS'],
    [
      'a shootout win',
      entry(
        {
          league: 'NHL',
          endedIn: 'SO',
          away: { abbrev: 'PIT', score: 3 },
          home: { abbrev: 'CBJ', score: 4 },
        },
        'home',
      ),
      'W',
      '4–3 SO vs PIT',
    ],
    [
      'a regulation loss names no period',
      entry(
        { endedIn: 'REG', away: { abbrev: 'GS', score: 99 }, home: { abbrev: 'DAL', score: 101 } },
        'away',
      ),
      'L',
      '99–101 @ DAL',
    ],
    [
      'a live game keeps its status, no result yet',
      entry({ status: 'LIVE', endedIn: null }, 'away'),
      null,
      '137–131 @ DAL, Live',
    ],
    [
      'a postponed game has no score',
      entry(
        {
          status: 'POSTPONED',
          endedIn: null,
          away: { abbrev: 'GS', score: null },
          home: { abbrev: 'DAL', score: null },
        },
        'home',
      ),
      null,
      'vs GS, Postponed',
    ],
  ])('%s', (_, e, mark, text) => {
    expect(logResult(e, 'en-GB', 'Europe/Riga')).toEqual({ mark, text });
  });

  it('a screen reader hears the result in words', () => {
    expect(logResultLabel(logResult(entry({}, 'away'), 'en-GB', 'Europe/Riga'))).toBe(
      'Win, 137–131 OT at DAL',
    );
  });

  it('a game without a result reads as its line', () => {
    expect(
      logResultLabel(
        logResult(entry({ status: 'LIVE', endedIn: null }, 'home'), 'en-GB', 'Europe/Riga'),
      ),
    ).toBe('131–137 vs GS, Live');
  });
});

describe('logLead', () => {
  const entry = (patch: Partial<GameLogEntry['game']>, side: 'away' | 'home'): GameLogEntry => ({
    type: 'dnp',
    game: { ...game, ...patch },
    side,
    reason: null,
  });

  // A log row's two lines: the day and the opponent, then the result, so it is two lines in every sport.
  it.each<[string, GameLogEntry, string, string, 'W' | 'L' | null, string]>([
    ['an away overtime win', entry({}, 'away'), 'Mar 23', '@ DAL', 'W', '137–131 OT'],
    ['a home overtime loss', entry({}, 'home'), 'Mar 23', 'vs GS', 'L', '131–137 OT'],
    [
      'a shootout loss on another day',
      entry(
        {
          league: 'NHL',
          gameDate: '2026-01-17',
          endedIn: 'SO',
          away: { abbrev: 'PIT', score: 3 },
          home: { abbrev: 'CBJ', score: 4 },
        },
        'away',
      ),
      'Jan 17',
      '@ CBJ',
      'L',
      '3–4 SO',
    ],
    [
      'a regulation win names no period',
      entry(
        { endedIn: 'REG', away: { abbrev: 'GS', score: 99 }, home: { abbrev: 'DAL', score: 101 } },
        'home',
      ),
      'Mar 23',
      'vs GS',
      'W',
      '101–99',
    ],
    [
      'a live game keeps its status, no result yet',
      entry({ status: 'LIVE', endedIn: null }, 'away'),
      'Mar 23',
      '@ DAL',
      null,
      '137–131, Live',
    ],
    [
      'a postponed game has only its status',
      entry(
        {
          status: 'POSTPONED',
          endedIn: null,
          away: { abbrev: 'GS', score: null },
          home: { abbrev: 'DAL', score: null },
        },
        'home',
      ),
      'Mar 23',
      'vs GS',
      null,
      'Postponed',
    ],
  ])('%s', (_, e, day, where, mark, text) => {
    expect(logLead(e, 'en-GB', 'Europe/Riga')).toEqual({ day, where, mark, text });
  });
});
