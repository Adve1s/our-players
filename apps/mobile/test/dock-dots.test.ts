import type { DayGameResponse, DayResponse, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { hasOurPlayers, nearestFirst, ourPlayersSuffix, visibleDays } from '../src/lib/dock-dots';
import { stripCell, stripDays, stripOffset } from '../src/lib/format';

const player = { id: 'nhl-8478402', firstName: 'Bryan', lastName: 'Rust', nationality: null };
const ROWS: Record<PlayerRow['type'], PlayerRow> = {
  line: {
    type: 'line',
    side: 'away',
    player,
    line: {
      kind: 'hockey_skater',
      stats: { goals: 1, assists: 1, points: 2, plusMinus: 2, shots: 4, toiSeconds: 1112 },
    },
  },
  dnp: { type: 'dnp', side: 'home', player, reason: null },
  'not-in-lineup': { type: 'not-in-lineup', side: 'home', player },
  upcoming: { type: 'upcoming', side: 'away', player },
};

const game = (rows: PlayerRow[]): DayGameResponse => ({
  id: 'nhl-2025020760',
  league: 'NHL',
  seasonType: 'REG',
  gameDate: '2026-03-24',
  startTimeUtc: '2026-03-24T23:00:00Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { abbrev: 'CBJ', score: 2 },
  home: { abbrev: 'PIT', score: 3 },
  rows,
});

const dayWith = (...games: DayGameResponse[]): DayResponse => ({
  gameDate: '2026-03-24',
  prevGameDate: null,
  nextGameDate: null,
  games,
});

describe('hasOurPlayers', () => {
  it('is false before the day is in', () => {
    expect(hasOurPlayers(undefined)).toBe(false);
  });

  it('is false on a day without games or with only other games', () => {
    expect(hasOurPlayers(dayWith())).toBe(false);
    expect(hasOurPlayers(dayWith(game([]), game([])))).toBe(false);
  });

  it.each(Object.keys(ROWS) as PlayerRow['type'][])('is true with a %s row', (type) => {
    expect(hasOurPlayers(dayWith(game([]), game([ROWS[type]])))).toBe(true);
  });
});

describe('ourPlayersSuffix', () => {
  it('says nothing without our players', () => {
    expect(ourPlayersSuffix(undefined)).toBe('');
    expect(ourPlayersSuffix(dayWith(game([])))).toBe('');
  });

  it('says they play when every row is still to come', () => {
    expect(ourPlayersSuffix(dayWith(game([ROWS.upcoming])))).toBe(', your players play');
  });

  it.each(['line', 'dnp', 'not-in-lineup'] as const)('says they played with a %s row', (type) => {
    expect(ourPlayersSuffix(dayWith(game([ROWS.upcoming]), game([ROWS[type]])))).toBe(
      ', your players played',
    );
  });
});

describe('visibleDays', () => {
  const days = stripDays('2026-03-23');
  const rest = (view: number) => {
    const cell = stripCell(view, 48);
    return visibleDays(days, stripOffset(view, cell, days.length), cell, view);
  };

  it('is the seven days around the shown one at rest at 412', () => {
    expect(rest(412)).toEqual(days.slice(11, 18));
    expect(rest(412)[3]).toBe('2026-03-23');
  });

  it('is five days at 320', () => {
    expect(rest(320)).toEqual(days.slice(12, 17));
  });

  it('follows a manual scroll, counting a day once its middle is in view', () => {
    // 320 dp: 5 cells of 64; scrolled to the start, then past half a cell.
    expect(visibleDays(days, 0, 64, 320)).toEqual(days.slice(0, 5));
    expect(visibleDays(days, 33, 64, 320)).toEqual(days.slice(1, 6));
    expect(visibleDays(days, 64 * 24, 64, 320)).toEqual(days.slice(24, 29));
  });
});

describe('nearestFirst', () => {
  it('asks for the days in view, then the rest outward from them', () => {
    const days = stripDays('2026-03-23', 4);
    const order = nearestFirst(days, days.slice(1, 4));
    expect(order.map((d) => Number(d.slice(8)))).toEqual([20, 21, 22, 19, 23, 24, 25, 26, 27]);
  });
});
