import type { DayGameResponse, LineStats, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { feat, hung, opponent, restOfSquad, resultWords, satOut, whyNot } from '../src/lib/rail';

const goalie = (saves: number, shots: number, decision: 'W' | 'L' | null): LineStats => ({
  kind: 'hockey_goalie',
  stats: {
    saves,
    shotsAgainst: shots,
    goalsAgainst: shots - saves,
    savePct: shots === 0 ? null : saves / shots,
    toiSeconds: 3600,
    decision,
  },
});
const skater = (goals: number, assists: number): LineStats => ({
  kind: 'hockey_skater',
  stats: { goals, assists, points: goals + assists, plusMinus: -1, shots: 3, toiSeconds: 860 },
});
const ball = (points: number): LineStats => ({
  kind: 'basketball_player',
  stats: {
    minutes: 29,
    points,
    rebounds: 4,
    assists: 2,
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
});

const player = (n: number) => ({
  id: `nhl-${n}` as const,
  firstName: 'A',
  lastName: `P${n}`,
  nationality: 'LVA' as const,
});
const line = (n: number, stats: LineStats): PlayerRow => ({
  type: 'line',
  side: 'away',
  player: player(n),
  line: stats,
});
const game = (rows: PlayerRow[], patch: Partial<DayGameResponse> = {}): DayGameResponse => ({
  id: 'nhl-1',
  league: 'NHL',
  seasonType: 'REG',
  gameDate: '2026-03-23',
  startTimeUtc: '2026-03-23T23:00:00Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { abbrev: 'CBJ', score: 1 },
  home: { abbrev: 'PIT', score: 2 },
  rows,
  ...patch,
});
const day = (gameDate: string, ...rows: PlayerRow[]) => ({ gameDate, games: [game(rows)] });
const ids = (list: { row: PlayerRow }[]) => list.map((h) => h.row.player.id);

describe('feat', () => {
  it('leads with goals, then assists, then says there were none', () => {
    expect(feat(skater(1, 2))).toEqual({
      big: '1 goal',
      rest: '2 assists, −1, 3 shots, 14:20 on ice',
    });
    expect(feat(skater(0, 1)).big).toBe('1 assist');
    expect(feat(skater(0, 0)).big).toBe('No points');
  });
  it('says a goalie without a decision had none', () => {
    expect(feat(goalie(31, 33, 'W'))).toEqual({ big: '31 saves', rest: '.939, 2 let in' });
    expect(feat(goalie(0, 0, null)).rest).toBe('0 let in, no decision');
  });
  it('gives a basketball line per count', () => {
    expect(feat(ball(1))).toEqual({ big: '1 point', rest: '4 reb, 2 ast, 29 min' });
  });
});

describe('the rail', () => {
  it('hangs favorites first, then the biggest night; those yet to play last', () => {
    const upcoming: PlayerRow = { type: 'upcoming', side: 'home', player: player(4) };
    const d = day(
      '2026-03-23',
      upcoming,
      line(1, skater(0, 0)),
      line(2, skater(2, 1)),
      line(3, skater(0, 1)),
    );
    expect(ids(hung(d, []))).toEqual(['nhl-2', 'nhl-3', 'nhl-1', 'nhl-4']);
    expect(ids(hung(d, ['nhl-1']))[0]).toBe('nhl-1');
  });

  it('folds those who did not play', () => {
    const d = day(
      '2026-03-23',
      line(1, skater(0, 0)),
      { type: 'dnp', side: 'home', player: player(2), reason: "COACH'S DECISION" },
      { type: 'not-in-lineup', side: 'home', player: player(3) },
    );
    expect(ids(hung(d, []))).toEqual(['nhl-1']);
    expect(satOut(d).map((h) => whyNot(h.row))).toEqual([
      "Did not play: coach's decision",
      'Not in the lineup',
    ]);
    expect(whyNot({ type: 'dnp', side: 'home', player: player(2), reason: null })).toBe(
      'Dressed, did not play',
    );
  });
});

describe('the rest of the squad', () => {
  const tonight = day('2026-03-23', line(1, skater(0, 0)));
  it('is everyone seen before, once, with his newest game', () => {
    const rest = restOfSquad(tonight, [
      day('2026-03-20', line(2, skater(0, 1)), line(3, skater(0, 0))),
      day('2026-03-22', line(2, skater(1, 0)), line(1, skater(0, 0))),
    ]);
    expect(rest.map((h) => [h.row.player.id, h.date])).toEqual([
      ['nhl-2', '2026-03-22'],
      ['nhl-3', '2026-03-20'],
    ]);
  });
  it('never looks ahead of the night shown, and skips games he sat out', () => {
    const out: PlayerRow = { type: 'not-in-lineup', side: 'away', player: player(5) };
    expect(
      restOfSquad(tonight, [day('2026-03-24', line(4, skater(1, 0))), day('2026-03-22', out)]),
    ).toEqual([]);
  });
});

describe('results in words', () => {
  it('reads from his side', () => {
    const g = game([]);
    expect(resultWords(g, 'away')).toBe('Lost 1–2');
    expect(resultWords({ ...g, endedIn: 'OT' }, 'home')).toBe('Won 2–1 in OT');
    expect(resultWords({ ...g, endedIn: 'SO' }, 'home')).toBe('Won 2–1 in a shootout');
    expect(opponent(g, 'away')).toBe('at PIT');
    expect(opponent(g, 'home', true)).toBe('vs Columbus Blue Jackets');
  });
  it('gives a live score without a result, and nothing without a score', () => {
    expect(resultWords(game([], { status: 'LIVE' }), 'home')).toBe('2–1');
    expect(
      resultWords(game([], { status: 'SCHEDULED', away: { abbrev: 'CBJ', score: null } }), 'home'),
    ).toBeNull();
  });
});
