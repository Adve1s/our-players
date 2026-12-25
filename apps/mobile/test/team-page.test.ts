import type {
  GameStanding,
  GameSummary,
  SeasonStatsEntry,
  StandingRow,
  TeamResponse,
} from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  rosterGroups,
  rosterLabel,
  rosterSeason,
  rosterShortNames,
  seasonTiles,
  teamGame,
} from '../src/lib/team-page';

const record = (wins: number, losses: number, otLosses: number | null = null) => ({
  wins,
  losses,
  otLosses,
});

const row = (over: Partial<StandingRow> = {}): StandingRow => ({
  team: { id: 'nhl-5', abbrev: 'PIT', name: 'Penguins', fullName: 'Pittsburgh Penguins' },
  season: '2025-26',
  conference: 'EAST',
  division: 'Metropolitan',
  conferenceRank: 2,
  divisionRank: 2,
  wildcardRank: null,
  gamesPlayed: 44,
  ...record(23, 12, 9),
  points: 55,
  winPct: 0.523,
  gamesBehind: null,
  scoredPerGame: 3.2045,
  allowedPerGame: 2.9,
  lastTen: record(7, 2, 1),
  streak: 'W3',
  home: record(12, 6, 4),
  away: record(11, 6, 5),
  ...over,
});
const nbaRow = (over: Partial<StandingRow> = {}): StandingRow =>
  row({
    ...record(32, 35),
    points: null,
    scoredPerGame: 114.62,
    allowedPerGame: 115,
    lastTen: record(4, 6),
    streak: 'L2',
    home: record(20, 13),
    away: record(12, 22),
    ...over,
  });

const shown = (cells: { label: string; value: string }[]) =>
  cells.map((c) => `${c.label} ${c.value}`);

describe('seasonTiles', () => {
  it('NHL: points and two-decimal goals per game', () => {
    expect(shown(seasonTiles('NHL', row()))).toEqual([
      'PTS 55',
      'GF/GP 3.20',
      'GA/GP 2.90',
      'L10 7-2-1',
      'STREAK W3',
      'HOME 12-6-4',
      'AWAY 11-6-5',
    ]);
  });

  it('NBA: wins, losses and one-decimal points per game', () => {
    expect(shown(seasonTiles('NBA', nbaRow()))).toEqual([
      'W 32',
      'L 35',
      'PPG 114.6',
      'OPP PPG 115.0',
      'L10 4-6',
      'STREAK L2',
      'HOME 20-13',
      'AWAY 12-22',
    ]);
  });

  it('leaves out what is not known', () => {
    const unknown = {
      points: null,
      scoredPerGame: null,
      allowedPerGame: null,
      lastTen: null,
      streak: null,
      home: null,
      away: null,
    };
    expect(seasonTiles('NHL', row(unknown))).toEqual([]);
    expect(shown(seasonTiles('NBA', nbaRow(unknown)))).toEqual(['W 32', 'L 35']);
  });

  // "17-14-10" is wider than a fifth of a phone.
  it('only the NHL’s home and away records are wide', () => {
    const wide = (cells: ReturnType<typeof seasonTiles>) =>
      cells.filter((c) => c.wide).map((c) => c.label);
    expect(wide(seasonTiles('NHL', row()))).toEqual(['HOME', 'AWAY']);
    expect(wide(seasonTiles('NBA', nbaRow()))).toEqual([]);
  });

  it.each([
    ['L10', 'last 10: 7 wins, 2 losses, 1 overtime loss'],
    ['HOME', 'home: 12 wins, 6 losses, 4 overtime losses'],
    ['AWAY', 'away: 11 wins, 6 losses, 5 overtime losses'],
  ])('%s is spoken as a record, not as a sum', (label, spoken) => {
    expect(seasonTiles('NHL', row()).find((c) => c.label === label)?.spoken).toBe(spoken);
  });
});

type Player = TeamResponse['roster'][number];
const player = (lastName: string, over: Partial<Player> = {}): Player => ({
  id: `nhl-${lastName}`,
  firstName: 'Jo',
  lastName,
  nationality: null,
  position: 'C',
  positionGroup: 'center',
  jersey: null,
  shown: false,
  seasonStats: null,
  ...over,
});
const skaterStats: SeasonStatsEntry = {
  season: '2025-26',
  seasonType: 'REG',
  kind: 'hockey_skater',
  basis: 'totals',
  stats: {
    gamesPlayed: 40,
    goals: 21,
    assists: 30,
    points: 51,
    plusMinus: 4,
    shots: 120,
    pim: 10,
    powerPlayGoals: 5,
    toiPerGameSeconds: 1200,
  },
};
const goalieStats: SeasonStatsEntry = {
  season: '2025-26',
  seasonType: 'REG',
  kind: 'hockey_goalie',
  basis: 'totals',
  stats: {
    gamesPlayed: 25,
    gamesStarted: 24,
    wins: 13,
    losses: 8,
    otLosses: 3,
    saves: 600,
    shotsAgainst: 660,
    goalsAgainst: 60,
    savePct: 0.909,
    goalsAgainstAverage: 2.5,
    shutouts: 1,
    toiSeconds: 86_400,
  },
};
const ballStats: SeasonStatsEntry = {
  season: '2025-26',
  seasonType: 'REG',
  kind: 'basketball_player',
  basis: 'totals',
  stats: {
    gamesPlayed: 50,
    minutes: 1500,
    points: 1010,
    rebounds: 250,
    assists: 125,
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
    fgPct: 0.5,
    threePct: 0.4,
    ftPct: 0.9,
  },
};
const goalie = (lastName: string, seasonStats: SeasonStatsEntry | null = null) =>
  player(lastName, { position: 'G', positionGroup: 'goalie', seasonStats });

const table = (groups: ReturnType<typeof rosterGroups>) =>
  groups.map((g) => ({
    title: g.title,
    columns: g.columns.map((c) => c.label).join(' '),
    rows: g.rows.map((r) => `${r.player.lastName} ${r.values.join(' ')}`),
  }));

describe('rosterGroups', () => {
  it('NHL: forwards, defense, then goalies, each in the API’s order', () => {
    const roster = [
      goalie('Silovs', goalieStats),
      player('Letang', { position: 'D', positionGroup: 'defense', seasonStats: skaterStats }),
      player('Crosby', { positionGroup: 'forward', seasonStats: skaterStats }),
      player('Rookie', { positionGroup: 'forward' }),
      goalie('Backup'),
    ];
    expect(table(rosterGroups('NHL', roster))).toEqual([
      { title: 'Forwards', columns: 'GP G A PTS', rows: ['Crosby 40 21 30 51', 'Rookie – – – –'] },
      { title: 'Defense', columns: 'GP G A PTS', rows: ['Letang 40 21 30 51'] },
      {
        title: 'Goalies',
        columns: 'GP W GAA SV%',
        rows: ['Silovs 25 13 2.50 .909', 'Backup – – – –'],
      },
    ]);
  });

  it('NBA: one group, per game', () => {
    const roster = [player('Curry', { seasonStats: ballStats }), player('Rookie')];
    expect(table(rosterGroups('NBA', roster))).toEqual([
      {
        title: 'Players',
        columns: 'GP PTS REB AST',
        rows: ['Curry 50 20.2 5.0 2.5', 'Rookie – – – –'],
      },
    ]);
  });

  it('leaves out an empty group', () => {
    expect(table(rosterGroups('NHL', [goalie('Silovs')])).map((g) => g.title)).toEqual(['Goalies']);
    expect(rosterGroups('NBA', [])).toEqual([]);
  });
});

describe('rosterSeason', () => {
  it('is the season of the first player with stats', () => {
    const roster = [player('Rookie'), player('Crosby', { seasonStats: skaterStats })];
    expect(rosterSeason(roster)).toBe('2025–26');
  });

  it('is left out when nobody has stats', () => {
    expect(rosterSeason([player('Rookie')])).toBeUndefined();
  });
});

describe('rosterShortNames', () => {
  const named = (firstName: string, lastName: string) => ({ firstName, lastName });

  it('gives initials, and full names to players who would read the same', () => {
    expect(
      rosterShortNames([
        named('Jalen', 'Williams'),
        named('Victor', 'Wembanyama'),
        named('Jaylin', 'Williams'),
      ]),
    ).toEqual(['Jalen Williams', 'V. Wembanyama', 'Jaylin Williams']);
  });
});

describe('rosterLabel', () => {
  const label = (p: Player) => {
    const group = rosterGroups('NHL', [p])[0];
    if (!group?.rows[0]) throw new Error('no row');
    return rosterLabel(group, group.rows[0]);
  };

  it('says the season and that he is yours', () => {
    expect(label(player('Crosby', { seasonStats: skaterStats, shown: true }))).toBe(
      'Jo Crosby, 40 GP, 21 G, 30 A, 51 PTS, your player',
    );
  });

  it('says a missing season in words', () => {
    expect(label(player('Rookie'))).toBe('Jo Rookie, no season stats yet');
  });
});

const NOW = new Date('2026-12-24T12:00:00Z');
const standing = (wins: number, losses: number, otLosses: number): GameStanding => ({
  ...record(wins, losses, otLosses),
  place: null,
});
// Penguins at Hurricanes, 02:00 on the 27th in Riga.
const game = (over: Partial<GameSummary> = {}): GameSummary => ({
  id: 'nhl-1',
  league: 'NHL',
  seasonType: 'REG',
  gameDate: '2026-12-26',
  startTimeUtc: '2026-12-27T00:00:00Z',
  status: 'SCHEDULED',
  endedIn: null,
  away: { abbrev: 'PIT', score: null, id: 'nhl-5', standing: standing(23, 12, 9) },
  home: { abbrev: 'CAR', score: null, id: 'nhl-12', standing: standing(27, 6, 3) },
  ...over,
});
const scored = (away: number, home: number, over: Partial<GameSummary> = {}) => {
  const g = game({ status: 'FINAL', ...over });
  return { ...g, away: { ...g.away, score: away }, home: { ...g.home, score: home } };
};
const seen = (g: GameSummary, team = 'PIT') => teamGame(g, team, NOW, 'en-GB', 'Europe/Riga');

describe('teamGame', () => {
  it('away, still to play: the opponent’s record and a start with its local weekday', () => {
    expect(seen(game())).toEqual({
      day: 'Sat, Dec 26',
      where: '@ Carolina Hurricanes',
      record: '27-6-3',
      mark: null,
      status: 'Sun 02:00',
      note: null,
      label:
        'Sat, Dec 26, at Carolina Hurricanes, 27 wins, 6 losses, 3 overtime losses, Sunday 02:00, open game',
    });
  });

  it('a playoff game: the series where the record would stand', () => {
    const playoff = { round: 1, game: 5, awayWins: 1, homeWins: 3 };
    expect(seen(game({ seasonType: 'POST', playoff }))).toMatchObject({
      record: 'Game 5 · CAR leads 3–1',
      label:
        'Sat, Dec 26, at Carolina Hurricanes, Round 1, Game 5, Carolina Hurricanes leads 3–1, Sunday 02:00, open game',
    });
  });

  it('home: the other side', () => {
    expect(seen(game(), 'CAR')).toMatchObject({
      where: 'vs Pittsburgh Penguins',
      record: '23-12-9',
    });
  });

  it('a start on the game day itself has no weekday', () => {
    expect(seen(game({ startTimeUtc: '2026-12-26T18:00:00Z' })).status).toBe('20:00');
  });

  it('a final from its side: the mark and its own score first', () => {
    expect(seen(scored(3, 4, { endedIn: 'SO' }))).toMatchObject({
      mark: 'L',
      record: '28-6-3',
      status: '3–4',
      note: 'SO',
      label:
        'Sat, Dec 26, Loss, 3–4 SO at Carolina Hurricanes, 28 wins, 6 losses, 3 overtime losses, open game',
    });
    expect(seen(scored(3, 4, { endedIn: 'SO' }), 'CAR')).toMatchObject({
      mark: 'W',
      status: '4–3',
      note: 'SO',
    });
  });

  it('a live game, with its score once there is one', () => {
    expect(seen(game({ status: 'LIVE' }))).toMatchObject({ mark: null, status: 'Live' });
    expect(seen(scored(2, 1, { status: 'LIVE' }))).toMatchObject({
      mark: null,
      status: '2–1',
      note: 'Live',
    });
  });

  it('an older season’s day says the year', () => {
    expect(seen(scored(2, 1, { gameDate: '2026-04-14' })).day).toBe('Tue, Apr 14, 2026');
  });

  it.each([
    ['unknown', null],
    ['absent', undefined],
  ])('an %s record is left out', (_, none) => {
    const g = game({ home: { abbrev: 'CAR', score: null, id: 'nhl-12', standing: none } });
    expect(seen(g)).toMatchObject({
      record: null,
      label: 'Sat, Dec 26, at Carolina Hurricanes, Sunday 02:00, open game',
    });
  });

  it('a game without team IDs still reads', () => {
    const g = game({ away: { abbrev: 'PIT', score: null }, home: { abbrev: 'CAR', score: null } });
    expect(seen(g).where).toBe('@ Carolina Hurricanes');
  });

  // An API that was rolled back sends no team IDs.
  describe('without team IDs', () => {
    const bare = (over: Partial<GameSummary>, away: number | null, home: number | null) =>
      game({
        ...over,
        away: { abbrev: 'CAR', score: away },
        home: { abbrev: 'PIT', score: home },
      });

    it('a home win is still a home win', () => {
      expect(seen(bare({ status: 'FINAL', endedIn: 'REG' }, 1, 4))).toMatchObject({
        where: 'vs Carolina Hurricanes',
        mark: 'W',
        status: '4–1',
        note: null,
      });
    });

    it('a home game still to play names the opponent', () => {
      expect(seen(bare({}, null, null)).where).toBe('vs Carolina Hurricanes');
    });
  });
});
