import type { BoxScoreRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { gameRanks, ordinal } from '../src/lib/game-ranks';

const player = (id: string, firstName: string, lastName: string) => ({
  id,
  firstName,
  lastName,
  nationality: null,
});

// GS 137–131 OT @ DAL from the seed: points, rebounds, assists, minutes of everyone with a line.
const ball = (
  id: string,
  side: 'away' | 'home',
  first: string,
  last: string,
  [points, rebounds, assists, minutes]: [number, number, number, number],
): BoxScoreRow => ({
  type: 'line',
  side,
  shown: false,
  player: player(id, first, last),
  line: {
    kind: 'basketball_player',
    stats: {
      minutes,
      points,
      rebounds,
      assists,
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
      defRebounds: 0,
      fouls: 0,
      plusMinus: 0,
    },
  },
});

const porzingis = ball('nba-3102531', 'away', 'Kristaps', 'Porzingis', [22, 7, 5, 29]);
const gsDal: BoxScoreRow[] = [
  porzingis,
  ball('nba-1', 'away', 'Moses', 'Moody', [23, 3, 3, 34]),
  ball('nba-2', 'away', 'Brandin', 'Podziemski', [20, 10, 6, 40]),
  ball('nba-3', 'away', 'Gary', 'Payton II', [17, 4, 3, 21]),
  ball('nba-4', 'away', 'Gui', 'Santos', [16, 6, 5, 35]),
  ball('nba-5', 'away', 'LJ', 'Cryer', [14, 4, 1, 19]),
  ball('nba-6', 'away', 'Will', 'Richard', [12, 0, 1, 12]),
  ball('nba-7', 'away', 'Draymond', 'Green', [11, 7, 6, 38]),
  ball('nba-8', 'away', 'Pat', 'Spencer', [2, 2, 4, 12]),
  ball('nba-9', 'away', "De'Anthony", 'Melton', [0, 6, 5, 23]),
  {
    type: 'dnp',
    side: 'away',
    shown: false,
    player: player('nba-10', 'Omer', 'Yurtseven'),
    reason: null,
  },
  ball('nba-11', 'home', 'Cooper', 'Flagg', [32, 4, 9, 42]),
  ball('nba-12', 'home', 'Daniel', 'Gafford', [20, 7, 5, 32]),
  ball('nba-13', 'home', 'Naji', 'Marshall', [16, 6, 7, 35]),
  ball('nba-14', 'home', 'Max', 'Christie', [15, 2, 1, 33]),
  ball('nba-15', 'home', 'Klay', 'Thompson', [15, 1, 1, 28]),
  ball('nba-16', 'home', 'Marvin', 'Bagley III', [9, 0, 3, 15]),
  ball('nba-17', 'home', 'P.J.', 'Washington', [9, 3, 2, 34]),
  ball('nba-18', 'home', 'John', 'Poulakidas', [9, 0, 1, 12]),
  ball('nba-19', 'home', 'Ryan', 'Nembhard', [4, 1, 5, 17]),
  ball('nba-20', 'home', 'Khris', 'Middleton', [2, 2, 3, 12]),
  ball('nba-21', 'home', 'Tyler', 'Smith', [0, 0, 0, 6]),
];

const goalie = (
  id: string,
  side: 'away' | 'home',
  first: string,
  last: string,
  saves: number,
  shotsAgainst: number,
  savePct: number | null,
): BoxScoreRow => ({
  type: 'line',
  side,
  shown: false,
  player: player(id, first, last),
  line: {
    kind: 'hockey_goalie',
    stats: {
      saves,
      shotsAgainst,
      goalsAgainst: shotsAgainst - saves,
      savePct,
      toiSeconds: 3900,
      decision: null,
    },
  },
});

const skater = (
  id: string,
  first: string,
  last: string,
  [goals, assists, shots, toiSeconds]: [number, number, number, number],
): BoxScoreRow => ({
  type: 'line',
  side: 'home',
  shown: false,
  player: player(id, first, last),
  line: {
    kind: 'hockey_skater',
    stats: { goals, assists, points: goals + assists, plusMinus: 0, shots, toiSeconds },
  },
});

// CBJ 4–3 SO @ PIT: the two goalies, and three of the skaters.
const merzlikins = goalie('nhl-8478007', 'away', 'Elvis', 'Merzlikins', 30, 33, 0.909091);
const silovs = goalie('nhl-8481668', 'home', 'Arturs', 'Silovs', 23, 26, 0.884615);
const cbjPit: BoxScoreRow[] = [
  merzlikins,
  {
    type: 'not-in-lineup',
    side: 'away',
    shown: false,
    player: player('nhl-1', 'Zemgus', 'Girgensons'),
  },
  skater('nhl-2', 'Sidney', 'Crosby', [1, 1, 3, 1317]),
  skater('nhl-3', 'Rickard', 'Rakell', [1, 0, 7, 1315]),
  skater('nhl-4', 'Bryan', 'Rust', [0, 0, 4, 1315]),
  silovs,
];

describe('ordinal', () => {
  it.each([
    [1, '1st'],
    [2, '2nd'],
    [3, '3rd'],
    [4, '4th'],
    [10, '10th'],
    [11, '11th'],
    [12, '12th'],
    [13, '13th'],
    [21, '21st'],
    [22, '22nd'],
    [23, '23rd'],
  ])('%i is %s', (n, text) => {
    expect(ordinal(n)).toBe(text);
  });
});

describe('gameRanks', () => {
  it('ranks a basketball line against everyone with a line in the game', () => {
    const r = gameRanks(porzingis, gsDal);
    expect(r?.heading).toBe('of 21 players in this game');
    expect(r?.rows.map((row) => [row.stat, row.value, row.rank, row.top])).toEqual([
      ['PTS', '22', '3rd', true],
      ['REB', '7', 'T-2nd', true],
      ['AST', '5', 'T-5th', false],
      ['MIN', '29', '10th', false],
    ]);
  });

  it('fills the bar by the share of the game high', () => {
    const shares = gameRanks(porzingis, gsDal)?.rows.map((row) => row.share);
    expect(shares?.[0]).toBeCloseTo(0.69, 2);
    expect(shares?.[1]).toBeCloseTo(0.7, 5);
    expect(shares?.[2]).toBeCloseTo(5 / 9, 5);
    expect(shares?.[3]).toBeCloseTo(29 / 42, 5);
  });

  it('speaks each row as one sentence with the game high', () => {
    const labels = gameRanks(porzingis, gsDal)?.rows.map((row) => row.label);
    expect(labels?.[0]).toBe('Points 22, 3rd of 21 players in this game, game high 32');
    expect(labels?.[1]).toBe('Rebounds 7, tied for 2nd of 21 players in this game, game high 10');
  });

  it('names the game highs other players hold', () => {
    expect(gameRanks(porzingis, gsDal)?.highs).toEqual({
      text: 'Game highs: Flagg 32 PTS · Podziemski 10 REB · Flagg 9 AST · Flagg 42 MIN',
      label:
        'Game highs: Flagg 32 points, Podziemski 10 rebounds, Flagg 9 assists, Flagg 42 minutes',
    });
  });

  it('gives the game high no "game high" of its own', () => {
    const flagg = gsDal.find((row) => row.player.lastName === 'Flagg');
    if (!flagg) throw new Error('no Flagg');
    const r = gameRanks(flagg, gsDal);
    expect(r?.rows[0]).toMatchObject({ rank: '1st', share: 1, top: true });
    expect(r?.rows[0]?.label).toBe('Points 32, 1st of 21 players in this game');
    expect(r?.highs?.text).toBe('Game highs: Podziemski 10 REB');
  });

  it('ranks goalies against the goalies who played, fewest goals against first', () => {
    const r = gameRanks(merzlikins, cbjPit);
    expect(r?.heading).toBe('of 2 goalies in this game');
    expect(r?.rows.map((row) => [row.stat, row.value, row.rank, row.share])).toEqual([
      ['SV', '30', '1st', 1],
      ['SV%', '.909', '1st', null],
      ['GA', '3', 'T-1st', null],
    ]);
    expect(r?.highs).toBeNull();
  });

  it('names the other goalie’s highs, but not a tie he shares', () => {
    const r = gameRanks(silovs, cbjPit);
    expect(r?.rows.map((row) => row.rank)).toEqual(['2nd', '2nd', 'T-1st']);
    expect(r?.rows[0]?.share).toBeCloseTo(23 / 30, 5);
    expect(r?.highs?.text).toBe('Game highs: Merzlikins 30 SV · Merzlikins .909 SV%');
    expect(r?.rows[2]?.label).toBe('Goals against 3, tied for 1st of 2 goalies in this game');
  });

  it('speaks the fewest goals against when another goalie had fewer', () => {
    const better = goalie('nhl-5', 'home', 'Tristan', 'Jarry', 25, 26, 0.961538);
    const r = gameRanks(merzlikins, [merzlikins, better]);
    expect(r?.rows[2]).toMatchObject({
      rank: '2nd',
      label: 'Goals against 3, 2nd of 2 goalies in this game, fewest 1',
    });
    // Goals against is no "high": his 30 saves lead, so the line names only the save percentage.
    expect(r?.highs?.text).toBe('Game highs: Jarry .962 SV%');
  });

  it('leaves out the save percentage of a goalie who faced no shots, and ranks it among those who did', () => {
    const none = goalie('nhl-6', 'home', 'Joel', 'Blomqvist', 0, 0, null);
    expect(gameRanks(none, [merzlikins, none])?.rows.map((row) => row.stat)).toEqual(['SV', 'GA']);
    expect(gameRanks(merzlikins, [merzlikins, none, silovs])?.rows[1]?.rank).toBe('1st');
  });

  it('ranks a skater against every skater, time on ice spoken', () => {
    const rust = cbjPit.find((row) => row.player.lastName === 'Rust');
    if (!rust) throw new Error('no Rust');
    const r = gameRanks(rust, cbjPit);
    expect(r?.heading).toBe('of 3 skaters in this game');
    expect(r?.rows.map((row) => [row.stat, row.value, row.rank])).toEqual([
      ['G', '0', '3rd'],
      ['A', '0', 'T-2nd'],
      ['SOG', '4', '2nd'],
      ['TOI', '21:55', 'T-2nd'],
    ]);
    expect(r?.rows[3]?.label).toBe(
      'Time on ice 21 minutes 55 seconds, tied for 2nd of 3 skaters in this game, game high 21 minutes 57 seconds',
    );
    expect(r?.highs?.text).toBe(
      'Game highs: 1 G (2 tied) · Crosby 1 A · Rakell 7 SOG · Crosby 21:57 TOI',
    );
    expect(r?.highs?.label).toBe(
      'Game highs: 2 players with 1 goal, Crosby 1 assist, Rakell 7 shots on goal, Crosby 21 minutes 57 seconds time on ice',
    );
  });

  it('leaves a bar empty when nobody reached a stat', () => {
    const a = skater('nhl-7', 'A', 'One', [0, 0, 0, 600]);
    const b = skater('nhl-8', 'B', 'Two', [0, 0, 0, 500]);
    const r = gameRanks(a, [a, b]);
    expect(r?.rows[0]).toMatchObject({ rank: 'T-1st', share: 0, top: true });
    expect(r?.highs?.text).toBeUndefined();
  });

  it('names a shared surname with its initial', () => {
    const a = skater('nhl-9', 'Hampus', 'Lindholm', [0, 0, 1, 600]);
    const b = skater('nhl-10', 'Elias', 'Lindholm', [1, 0, 0, 500]);
    expect(gameRanks(a, [a, b])?.highs?.text).toBe('Game highs: E. Lindholm 1 G');
  });

  it('has no ranks without a line, or with nobody to compare', () => {
    const dnp = gsDal[10];
    if (!dnp) throw new Error('no DNP');
    expect(gameRanks(dnp, gsDal)).toBeNull();
    expect(gameRanks(merzlikins, [merzlikins])).toBeNull();
  });
});
