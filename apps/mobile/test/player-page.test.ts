import type {
  GameLogEntry,
  HockeyGoalieStats,
  PlayerResponse,
  SeasonStatsEntry,
} from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  age,
  baseline,
  capHeight,
  type Fact,
  factCells,
  jerseyFits,
  logLead,
  logResult,
  logResultLabel,
  type NormalRow,
  normalNote,
  normalRows,
  normalTrack,
  playerRole,
  roleTeamId,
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
        ['PTS', '20.1'],
        ['REB', '7.2'],
        ['AST', '2.8'],
        ['MIN', '32.0'],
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
        ['PTS', '20.1'],
        ['REB', '7.2'],
        ['AST', '2.8'],
        ['MIN', '32.0'],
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
        ['PTS', '–'],
        ['REB', '–'],
        ['AST', '–'],
        ['MIN', '–'],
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
      'an override nationality gets its own Plays for cell, untagged',
      { ...player, birthCountry: 'USA', nationalitySource: 'override' },
      [
        { label: 'Age', value: '32' },
        { label: 'Born', value: 'Riga, United\u00a0States' },
        { label: 'Plays for', value: 'Latvia' },
      ],
    ],
    [
      'multi-word city and country names hold together, so a wrap falls only after the comma',
      {
        ...player,
        birthCity: 'San Pedro de Macorís',
        birthCountry: 'DOM',
        nationality: 'USA',
        nationalitySource: 'override',
      },
      [
        { label: 'Age', value: '32' },
        { label: 'Born', value: 'San\u00a0Pedro\u00a0de\u00a0Macorís, Dominican\u00a0Republic' },
        { label: 'Plays for', value: 'United\u00a0States' },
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
      [{ label: 'Plays for', value: 'Latvia' }],
    ],
    [
      'only a birth country shows Born with its name alone',
      { ...player, birthDate: null, birthCity: null },
      [{ label: 'Born', value: 'Latvia' }],
    ],
    [
      'Born uses the everyday country name',
      {
        ...player,
        birthCity: 'Moscow',
        birthCountry: 'RUS',
        nationality: 'RUS',
        nationalitySource: 'birth',
      },
      [
        { label: 'Age', value: '32' },
        { label: 'Born', value: 'Moscow, Russia' },
      ],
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
      'no current team names the side of his last game',
      {
        ...player,
        team: null,
        gameLog: [
          {
            type: 'dnp',
            game: {
              id: 'nhl-2025020700',
              league: 'NHL',
              seasonType: 'REG',
              gameDate: '2026-01-17',
              startTimeUtc: '2026-01-18T00:00:00.000Z',
              status: 'FINAL',
              endedIn: 'SO',
              away: { abbrev: 'PIT', score: 3 },
              home: { abbrev: 'CBJ', score: 4 },
            },
            side: 'home',
            reason: null,
          },
        ],
      },
      '#90 Goalie, last played for the\u00a0Columbus Blue Jackets',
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

// Beside the hero's big number the role line leaves the "#90" to it; nothing else changes.
describe('playerRole without the number', () => {
  const lastGame: GameLogEntry = {
    type: 'dnp',
    game: {
      id: 'nhl-2025020700',
      league: 'NHL',
      seasonType: 'REG',
      gameDate: '2026-01-17',
      startTimeUtc: '2026-01-18T00:00:00.000Z',
      status: 'FINAL',
      endedIn: 'SO',
      away: { abbrev: 'PIT', score: 3 },
      home: { abbrev: 'CBJ', score: 4 },
    },
    side: 'home',
    reason: null,
  };
  it.each<[string, PlayerResponse, string]>([
    ['position and team', player, 'Goalie, Columbus Blue Jackets'],
    [
      'no current team keeps "last played for"',
      { ...player, team: null, gameLog: [lastGame] },
      'Goalie, last played for the\u00a0Columbus Blue Jackets',
    ],
    ['no position leaves the team', { ...player, position: null }, 'Columbus Blue Jackets'],
    ['nothing but the number leaves nothing', { ...player, position: null, team: null }, ''],
  ])('%s', (_, p, role) => {
    expect(playerRole(p, false)).toBe(role);
  });
});

// The number column beside the name only while the name's longest word still fits beside it, so a
// name never breaks inside a word ("Porzingi/s"), and while it reaches at most 8 below the hero (it takes
// no height of its own, so the Last game stays put); unmeasured, the column shows.
describe('jerseyFits', () => {
  const column = { width: 59, height: 64 };
  const hero = { width: 372, height: 110 };
  it.each<
    [
      string,
      (number | undefined)[],
      { width: number; height: number } | undefined,
      { width: number; height: number } | null,
      boolean,
    ]
  >([
    ['the longest word and the column fit', [80, 112], column, hero, true],
    ['exactly fits', [80, 112], column, { ...hero, width: 112 + 12 + 59 }, true],
    ['the longest word would break', [80, 112], column, { ...hero, width: 112 + 12 + 58 }, false],
    [
      'a fractional width rounds up',
      [80, 112.2],
      { ...column, width: 59.1 },
      { ...hero, width: 183 },
      false,
    ],
    ['a short hero the number overhangs by 8', [80, 112], column, { ...hero, height: 56 }, true],
    [
      'a short hero the number overhangs by more',
      [80, 112],
      column,
      { ...hero, height: 55 },
      false,
    ],
    ['the hero not measured yet', [80, 112], column, null, true],
    ['the column not measured yet', [80, 112], undefined, { ...hero, width: 100 }, true],
    ['a word not measured yet', [80, undefined], column, { ...hero, width: 100 }, true],
  ])('%s', (_, words, col, h, fits) => {
    expect(jerseyFits(words, col, h, 12, 8)).toBe(fits);
  });
});

// Instrument Sans centres its 0.72 em caps in a line box, so a line's caps start lineHeight / 2 − 0.36 em
// down and its baseline sits lineHeight / 2 + 0.36 em down; the system font scale grows both.
describe('capHeight and baseline', () => {
  it.each<[string, { fontSize: number; lineHeight: number }, number, number, number]>([
    ['the jersey at 64/64', { fontSize: 64, lineHeight: 64 }, 1, 46.08, 55.04],
    ['the title at 26/32', { fontSize: 26, lineHeight: 32 }, 1, 18.72, 25.36],
    ['the body at 15/20', { fontSize: 15, lineHeight: 20 }, 1, 10.8, 15.4],
    ['the jersey at font scale 1.3', { fontSize: 64, lineHeight: 64 }, 1.3, 59.904, 71.552],
  ])('%s', (_, style, scale, cap, base) => {
    expect(capHeight(style, scale)).toBeCloseTo(cap, 5);
    expect(baseline(style, scale)).toBeCloseTo(base, 5);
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

describe('normalRows', () => {
  const line = (l: Extract<GameLogEntry, { type: 'line' }>['line']): GameLogEntry => ({
    type: 'line',
    game,
    side: 'home',
    line: l,
  });
  // Flagg's 2025-26: 1473 points, 469 rebounds, 315 assists, 2345 minutes in 70 games.
  const flaggSeason: SeasonStatsEntry = {
    ...basketball,
    stats: {
      ...basketballStats,
      gamesPlayed: 70,
      points: 1473,
      rebounds: 469,
      assists: 315,
      minutes: 2345,
    },
  };
  const flaggStats = {
    minutes: 42,
    points: 32,
    rebounds: 4,
    assists: 9,
    fgMade: 12,
    fgAttempted: 19,
    threeMade: 2,
    threeAttempted: 4,
    ftMade: 6,
    ftAttempted: 6,
    turnovers: 2,
    steals: 1,
    blocks: 1,
    offRebounds: 1,
    defRebounds: 3,
    fouls: 2,
    plusMinus: -4,
  };
  const flagg = line({ kind: 'basketball_player', stats: flaggStats });
  // Rust's 2025-26: 29 G, 36 A, 183 SOG in 72 games, 19:57 a game.
  const rustSeason: SeasonStatsEntry = {
    ...skater,
    stats: {
      ...skater.stats,
      gamesPlayed: 72,
      goals: 29,
      assists: 36,
      points: 65,
      shots: 183,
      toiPerGameSeconds: 1197,
    },
  };
  const rust = line({
    kind: 'hockey_skater',
    stats: { goals: 1, assists: 1, points: 2, plusMinus: 1, shots: 3, toiSeconds: 1025 },
  });
  const merzStats: HockeyGoalieStats = {
    saves: 30,
    shotsAgainst: 32,
    goalsAgainst: 2,
    savePct: 0.9375,
    toiSeconds: 3900,
    decision: 'W',
  };
  const keeper = (patch: Partial<HockeyGoalieStats>) =>
    line({ kind: 'hockey_goalie', stats: { ...merzStats, ...patch } });
  const merzlikins = keeper({});
  const pick = (rows: NormalRow[] | undefined, stat: string) => rows?.find((r) => r.stat === stat);

  it('compares a basketball line with his per-game season averages, in tile order', () => {
    const card = normalRows(flagg, [flaggSeason]);
    expect(card?.rows.map((r) => [r.stat, r.value, r.delta])).toEqual([
      ['PTS', '32', '+11.0'],
      ['REB', '4', '\u22122.7'],
      ['AST', '9', '+4.5'],
      ['MIN', '42', '+8.5'],
    ]);
  });

  it('shows no sign when the game matches his shown average', () => {
    const even = line({ kind: 'basketball_player', stats: { ...flaggStats, points: 21 } });
    expect(pick(normalRows(even, [flaggSeason])?.rows, 'PTS')?.delta).toBe('0.0');
  });

  // Past 2 × his average the bar can't grow, so the row says how far past it went.
  it('gives the multiple of his average once a game is past twice it', () => {
    const row = pick(normalRows(rust, [rustSeason])?.rows, 'G');
    expect(row?.multiple).toBe('2.5\u00D7');
    expect(row?.label).toBe('Goals 1, season average 0.40, above average, 2.5 times his average');
  });

  it.each<[string, string]>([
    ['A', 'exactly twice his average'],
    ['SOG', 'under twice his average'],
  ])('gives no multiple for %s, %s', (stat) => {
    expect(pick(normalRows(rust, [rustSeason])?.rows, stat)?.multiple).toBeNull();
  });

  it('rounds the multiple before calling it past twice, so 2.0× is never shown', () => {
    // 43 ÷ 21.0 is 2.05, shown as 2.0.
    const near = line({ kind: 'basketball_player', stats: { ...flaggStats, points: 43 } });
    const row = pick(normalRows(near, [flaggSeason])?.rows, 'PTS');
    expect(row?.share).toBe(1);
    expect(row?.multiple).toBeNull();
  });

  // GA's bar runs mirrored, so "2.4×" would sit on an empty track; neither row is proportional.
  it('gives no multiple for goals against or a save percentage', () => {
    const card = normalRows(keeper({ goalsAgainst: 6, saves: 26, savePct: 0.8125 }), [goalie]);
    expect(pick(card?.rows, 'GA')?.multiple).toBeNull();
    expect(pick(card?.rows, 'SV%')?.multiple).toBeNull();
  });

  // Fewer goals against is better, so the bar grows as GA falls: his GAA at the middle, a shutout full.
  it.each<[string, number, number]>([
    ['a shutout', 0, 1],
    ['2 against a 2.46 GAA', 2, 1 - 2 / 4.92],
    ['twice his GAA or more', 6, 0],
  ])('fills the GA track mirrored for %s', (_, goalsAgainst, share) => {
    const row = pick(normalRows(keeper({ goalsAgainst }), [goalie])?.rows, 'GA');
    expect(row?.share).toBeCloseTo(share, 3);
  });

  it.each<[number, string]>([
    [2, 'Goals against 2, season average 2.46, fewer goals than his average'],
    [5, 'Goals against 5, season average 2.46, more goals than his average'],
  ])('says %s goals against as fewer or more goals than his average', (goalsAgainst, label) => {
    expect(pick(normalRows(keeper({ goalsAgainst }), [goalie])?.rows, 'GA')?.label).toBe(label);
  });

  it('gives no multiple over a zero average', () => {
    const noGoals: SeasonStatsEntry = { ...rustSeason, stats: { ...rustSeason.stats, goals: 0 } };
    expect(pick(normalRows(rust, [noGoals])?.rows, 'G')?.multiple).toBeNull();
  });

  // The bar is value ÷ (2 × average), so his average sits at the middle of every track.
  it.each<[string, number, boolean]>([
    ['PTS', 0.76, true],
    ['REB', 0.3, false],
    ['AST', 1, true],
    ['MIN', 0.63, true],
  ])('Flagg %s fills %s of the track, better: %s', (stat, share, better) => {
    const row = pick(normalRows(flagg, [flaggSeason])?.rows, stat);
    expect(row?.share).toBeCloseTo(share, 2);
    expect(row?.better).toBe(better);
  });

  it('caps the bar at a full track', () => {
    const row = pick(normalRows(rust, [rustSeason])?.rows, 'G');
    expect(row?.share).toBe(1);
  });

  it('compares a skater on goals, assists, shots and time on ice', () => {
    const card = normalRows(rust, [rustSeason]);
    expect(card?.rows.map((r) => [r.stat, r.value, r.delta, r.better])).toEqual([
      ['G', '1', '+0.60', true],
      ['A', '1', '+0.50', true],
      ['SOG', '3', '+0.5', true],
      ['TOI', '17:05', '\u22122:52', false],
    ]);
    expect(pick(card?.rows, 'TOI')?.share).toBeCloseTo(1025 / 2394, 3);
  });

  // In the order of his Today tiles and box score: saves, save percentage, then goals against.
  it('compares a goalie with saves a game, season save percentage and his GAA', () => {
    const card = normalRows(merzlikins, [goalie]);
    expect(card?.rows.map((r) => [r.stat, r.value, r.delta, r.better])).toEqual([
      ['SV', '30', '+4.0', true],
      ['SV%', '.938', '+.023', true],
      ['GA', '2', '\u22120.46', true],
    ]);
  });

  it('counts fewer goals against than his GAA as better, more as worse', () => {
    const bad = keeper({ goalsAgainst: 5, saves: 27, savePct: 0.84375 });
    const card = normalRows(bad, [goalie]);
    expect(pick(card?.rows, 'GA')?.better).toBe(false);
    expect(pick(card?.rows, 'SV%')?.better).toBe(false);
  });

  // Save percentages sit close together, so the track spans his average to a perfect 1.000.
  it('puts a perfect save percentage at a full track and his average at the middle', () => {
    const perfect = keeper({ goalsAgainst: 0, saves: 32, savePct: 1 });
    expect(pick(normalRows(perfect, [goalie])?.rows, 'SV%')?.share).toBe(1);
    const even = keeper({ savePct: 0.915 });
    expect(pick(normalRows(even, [goalie])?.rows, 'SV%')?.share).toBeCloseTo(0.5, 3);
  });

  // The API sends only the current season: early in a new one, last spring's game isn't part of it.
  it('gives the plain tiles when his last game is from another season than the entry', () => {
    const next: SeasonStatsEntry = { ...rustSeason, season: '2026-27' };
    expect(normalRows(rust, [next])).toBeNull();
  });

  it('leaves out SV% when the game or the season has none', () => {
    const noShots = keeper({ savePct: null });
    expect(normalRows(noShots, [goalie])?.rows.map((r) => r.stat)).toEqual(['SV', 'GA']);
    expect(normalRows(merzlikins, [goalieNoShots])?.rows.map((r) => r.stat)).toEqual(['SV', 'GA']);
  });

  it('reads per-game season rows as they are', () => {
    const perGame: SeasonStatsEntry = {
      ...flaggSeason,
      basis: 'per_game',
      stats: { ...flaggSeason.stats, points: 21.04, rebounds: 6.7, assists: 4.5, minutes: 33.5 },
    };
    expect(pick(normalRows(flagg, [perGame])?.rows, 'PTS')?.label).toBe(
      'Points 32, season average 21.0, above average',
    );
  });

  // Compared with the average as shown, so "21" against "21.0" is never "below".
  it('treats a value equal to the shown average as at average and better', () => {
    const even = line({ kind: 'basketball_player', stats: { ...flaggStats, points: 21 } });
    const row = pick(normalRows(even, [flaggSeason])?.rows, 'PTS');
    expect(row?.share).toBe(0.5);
    expect(row?.better).toBe(true);
    expect(row?.label).toBe('Points 21, season average 21.0, at average');
  });

  it('puts any value over a zero average at a full track, and zero at the middle', () => {
    const noGoals: SeasonStatsEntry = { ...rustSeason, stats: { ...rustSeason.stats, goals: 0 } };
    expect(pick(normalRows(rust, [noGoals])?.rows, 'G')?.share).toBe(1);
    const scoreless = line({
      kind: 'hockey_skater',
      stats: { goals: 0, assists: 1, points: 1, plusMinus: 1, shots: 3, toiSeconds: 1025 },
    });
    const row = pick(normalRows(scoreless, [noGoals])?.rows, 'G');
    expect(row?.share).toBe(0.5);
    expect(row?.better).toBe(true);
  });

  it('spells each row out for the screen reader', () => {
    const card = normalRows(flagg, [flaggSeason]);
    expect(card?.rows.map((r) => r.label)).toEqual([
      'Points 32, season average 21.0, above average',
      'Rebounds 4, season average 6.7, below average',
      'Assists 9, season average 4.5, above average',
      'Minutes 42, season average 33.5, above average',
    ]);
    expect(pick(normalRows(rust, [rustSeason])?.rows, 'TOI')?.label).toBe(
      'Time on ice 17 minutes 5 seconds, season average 19 minutes 57 seconds, below average',
    );
  });

  it.each<[string, SeasonStatsEntry['seasonType'], string]>([
    ['the regular season by its years', 'REG', 'vs 2025–26 avg'],
    ['the playoffs by name', 'POST', 'vs Playoffs avg'],
  ])('heads the averages with %s', (_, seasonType, heading) => {
    const entry: GameLogEntry = { ...flagg, game: { ...game, seasonType } };
    expect(normalRows(entry, [{ ...flaggSeason, seasonType }])?.heading).toBe(heading);
  });

  it('takes the season entry of the game’s season type', () => {
    const playoffs: SeasonStatsEntry = {
      ...flaggSeason,
      seasonType: 'POST',
      stats: { ...flaggSeason.stats, gamesPlayed: 10, points: 300 },
    };
    const entry: GameLogEntry = { ...flagg, game: { ...game, seasonType: 'POST' } };
    expect(pick(normalRows(entry, [flaggSeason, playoffs])?.rows, 'PTS')?.delta).toBe('+2.0');
  });

  it('compares his first playoff game with his regular season, and says so', () => {
    const playoffs: SeasonStatsEntry = {
      ...flaggSeason,
      seasonType: 'POST',
      stats: { ...flaggSeason.stats, gamesPlayed: 1, points: 32 },
    };
    const entry: GameLogEntry = { ...flagg, game: { ...game, seasonType: 'POST' } };
    const card = normalRows(entry, [playoffs, flaggSeason]);
    expect(card?.heading).toBe('vs Regular season avg');
    expect(pick(card?.rows, 'PTS')?.label).toBe(
      'Points 32, regular-season average 21.0, above average',
    );
  });

  it('says a playoff average is one', () => {
    const entry: GameLogEntry = { ...flagg, game: { ...game, seasonType: 'POST' } };
    const card = normalRows(entry, [{ ...flaggSeason, seasonType: 'POST' }]);
    expect(pick(card?.rows, 'PTS')?.label).toBe('Points 32, playoff average 21.0, above average');
  });

  it.each<[string, GameLogEntry, SeasonStatsEntry[]]>([
    ['a DNP', { type: 'dnp', game, side: 'home', reason: null }, [flaggSeason]],
    ['no season stats', flagg, []],
    ['a regular-season game with only playoffs', flagg, [{ ...flaggSeason, seasonType: 'POST' }]],
    ['an entry of another kind', flagg, [rustSeason]],
    [
      'no games played',
      flagg,
      [{ ...flaggSeason, stats: { ...flaggSeason.stats, gamesPlayed: 0 } }],
    ],
  ])('gives nothing to compare for %s', (_, entry, seasons) => {
    expect(normalRows(entry, seasons)).toBeNull();
  });
});

describe('normalNote', () => {
  it.each<[string, Extract<GameLogEntry, { type: 'line' }>['line'], string, string]>([
    [
      'a skater’s +/−',
      {
        kind: 'hockey_skater',
        stats: { goals: 1, assists: 1, points: 2, plusMinus: -2, shots: 3, toiSeconds: 1025 },
      },
      '−2 +/−',
      'Plus/minus −2',
    ],
    [
      'a goalie’s decision first, then shots against and time on ice',
      {
        kind: 'hockey_goalie',
        stats: {
          saves: 30,
          shotsAgainst: 32,
          goalsAgainst: 2,
          savePct: 0.9375,
          toiSeconds: 3900,
          decision: 'W',
        },
      },
      'DEC W · SA 32 · TOI 65:00',
      'Decision win, shots against 32, time on ice 65 minutes',
    ],
    [
      'a goalie without a decision saying so, as a won game’s tag would read as his win',
      {
        kind: 'hockey_goalie',
        stats: {
          saves: 3,
          shotsAgainst: 3,
          goalsAgainst: 0,
          savePct: 1,
          toiSeconds: 600,
          decision: null,
        },
      },
      'No decision · SA 3 · TOI 10:00',
      'No decision, shots against 3, time on ice 10 minutes',
    ],
    [
      'an overtime loss spelled out',
      {
        kind: 'hockey_goalie',
        stats: {
          saves: 25,
          shotsAgainst: 28,
          goalsAgainst: 3,
          savePct: 0.893,
          toiSeconds: 3725,
          decision: 'OTL',
        },
      },
      'DEC OTL · SA 28 · TOI 62:05',
      'Decision overtime loss, shots against 28, time on ice 62 minutes 5 seconds',
    ],
    [
      'a basketball player’s shooting',
      {
        kind: 'basketball_player',
        stats: {
          minutes: 42,
          points: 32,
          rebounds: 4,
          assists: 9,
          fgMade: 12,
          fgAttempted: 19,
          threeMade: 2,
          threeAttempted: 4,
          ftMade: 6,
          ftAttempted: 6,
          turnovers: 2,
          steals: 1,
          blocks: 1,
          offRebounds: 1,
          defRebounds: 3,
          fouls: 2,
          plusMinus: -4,
        },
      },
      'FG 12–19 · 3PT 2–4 · FT 6–6',
      'Field goals 12 of 19, three-pointers 2 of 4, free throws 6 of 6',
    ],
  ])('words %s', (_, l, text, label) => {
    const note = normalNote(l);
    expect(note?.text).toBe(text);
    expect(note?.label).toBe(label);
  });

  it('has nothing to add for a basketball player who took no shots', () => {
    const l = {
      kind: 'basketball_player',
      stats: {
        minutes: 3,
        points: 0,
        rebounds: 1,
        assists: 0,
        fgMade: 0,
        fgAttempted: 0,
        threeMade: 0,
        threeAttempted: 0,
        ftMade: 0,
        ftAttempted: 0,
        turnovers: 0,
        steals: 0,
        blocks: 0,
        offRebounds: 0,
        defRebounds: 1,
        fouls: 1,
        plusMinus: 2,
      },
    } as const;
    expect(normalNote(l)).toBeNull();
  });
});

describe('normalTrack', () => {
  // The card's inner width: the window less two gutters and the card's padding.
  const inner = (window: number) => window - 2 * 12 - 2 * 16;

  it.each<[number, number, number]>([
    [412, 1, 170],
    [320, 1, 78],
    [320, 1.3, 29],
  ])('leaves a %s dp window at font scale %s a %s dp track', (window, scale, track) => {
    expect(normalTrack(inner(window), scale)).toBe(track);
  });

  it('never goes below zero', () => {
    expect(normalTrack(inner(320), 3)).toBe(0);
  });
});

describe('roleTeamId', () => {
  const lastGame = (homeId?: string): GameLogEntry => ({
    type: 'dnp',
    game: {
      id: 'nhl-2025020700',
      league: 'NHL',
      seasonType: 'REG',
      gameDate: '2026-01-17',
      startTimeUtc: '2026-01-18T00:00:00.000Z',
      status: 'FINAL',
      endedIn: 'SO',
      away: { abbrev: 'PIT', score: 3, id: 'nhl-5' },
      home: { abbrev: 'CBJ', score: 4, id: homeId },
    },
    side: 'home',
    reason: null,
  });
  const team = { abbrev: 'COL', name: 'Avalanche' };

  it.each<[string, PlayerResponse, string | null]>([
    [
      'his team, not the one he last played for',
      { ...player, team: { ...team, id: 'nhl-21' }, gameLog: [lastGame('nhl-29')] },
      'nhl-21',
    ],
    [
      'without a current team, his side of the last game',
      { ...player, team: null, gameLog: [lastGame('nhl-29')] },
      'nhl-29',
    ],
    [
      'a team sent without an ID never links to the last game’s',
      { ...player, team, gameLog: [lastGame('nhl-29')] },
      null,
    ],
    ['a last game sent without IDs', { ...player, team: null, gameLog: [lastGame()] }, null],
    ['no team and no games', { ...player, team: null, gameLog: [] }, null],
  ])('%s', (_, p, id) => {
    expect(roleTeamId(p)).toBe(id);
  });
});
