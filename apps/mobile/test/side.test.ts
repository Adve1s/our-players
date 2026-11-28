import type { DayGameResponse, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { bySide, type SideHeader, type SideTile, sideHeader, sideTile } from '../src/lib/side';

// CBJ 4–3 PIT in a shootout, 2026-01-17: your players on both sides.
const game: DayGameResponse = {
  id: 'nhl-2025020750',
  league: 'NHL',
  seasonType: 'REG',
  gameDate: '2026-01-17',
  startTimeUtc: '2026-01-18T00:00:00.000Z',
  status: 'FINAL',
  endedIn: 'SO',
  away: { abbrev: 'CBJ', score: 4 },
  home: { abbrev: 'PIT', score: 3 },
  rows: [],
};

const row = (id: string, side: 'away' | 'home') => ({ id, side });

describe('bySide', () => {
  it('splits a two-sided game into the away side, then the home side', () => {
    const rows = [row('a', 'home'), row('b', 'away'), row('c', 'home')];
    expect(bySide(rows)).toEqual([
      { side: 'away', rows: [row('b', 'away')] },
      { side: 'home', rows: [row('a', 'home'), row('c', 'home')] },
    ]);
  });

  it('gives a one-sided game one group', () => {
    expect(bySide([row('a', 'home')])).toEqual([{ side: 'home', rows: [row('a', 'home')] }]);
  });

  it('gives no rows no groups', () => {
    expect(bySide([])).toEqual([]);
  });
});

describe('sideHeader', () => {
  const at = (patch: Partial<DayGameResponse>, side: 'away' | 'home') =>
    sideHeader({ ...game, ...patch }, side, 'en-GB', 'Europe/Riga');

  // The same game from each side: a win for one, a loss for the other, the period in the line.
  it.each<[string, Partial<DayGameResponse>, 'away' | 'home', SideHeader]>([
    [
      'the away winner of a shootout',
      {},
      'away',
      {
        mark: 'W',
        team: 'CBJ',
        line: '4–3 SO @ PIT',
        status: 'Final',
        label: 'Win, CBJ 4–3 SO at PIT, Final, NHL',
      },
    ],
    [
      'the home loser of a shootout',
      {},
      'home',
      {
        mark: 'L',
        team: 'PIT',
        line: '3–4 SO vs CBJ',
        status: 'Final',
        label: 'Loss, PIT 3–4 SO vs CBJ, Final, NHL',
      },
    ],
    [
      'a regulation win names no period',
      { endedIn: 'REG', away: { abbrev: 'PIT', score: 7 }, home: { abbrev: 'COL', score: 2 } },
      'away',
      {
        mark: 'W',
        team: 'PIT',
        line: '7–2 @ COL',
        status: 'Final',
        label: 'Win, PIT 7–2 at COL, Final, NHL',
      },
    ],
    [
      'a scheduled game has no result, only its local start',
      {
        status: 'SCHEDULED',
        endedIn: null,
        gameDate: '2026-10-16',
        startTimeUtc: '2026-10-17T01:00:00.000Z',
        away: { abbrev: 'PIT', score: null },
        home: { abbrev: 'COL', score: null },
      },
      'away',
      {
        mark: null,
        team: 'PIT',
        line: '@ COL',
        status: 'Sat 04:00',
        label: 'PIT at COL, Sat 04:00, NHL',
      },
    ],
    [
      'a live game shows the score so far without a result',
      { status: 'LIVE', endedIn: null, away: { abbrev: 'CBJ', score: 2 } },
      'home',
      {
        mark: null,
        team: 'PIT',
        line: '3–2 vs CBJ',
        status: 'Live',
        label: 'PIT 3–2 vs CBJ, Live, NHL',
      },
    ],
    [
      'a postponed game has no score',
      {
        status: 'POSTPONED',
        endedIn: null,
        away: { abbrev: 'CBJ', score: null },
        home: { abbrev: 'PIT', score: null },
      },
      'home',
      {
        mark: null,
        team: 'PIT',
        line: 'vs CBJ',
        status: 'Postponed',
        label: 'PIT vs CBJ, Postponed, NHL',
      },
    ],
  ])('%s', (_, patch, side, header) => {
    expect(at(patch, side)).toEqual(header);
  });

  // A final whose players still wait for stats has its result all the same.
  it('a final still waiting for stats has its result', () => {
    expect(at({ rows: [{ type: 'upcoming', side: 'home', player: PLAYER }] }, 'home').mark).toBe(
      'L',
    );
  });
});

// The band's tile, away over home as in Other games: scores when the game has them, OT/SO as the grid
// writes it, and the W/L tag on your side's row only, finals only.
describe('sideTile', () => {
  const at = (patch: Partial<DayGameResponse>, side: 'away' | 'home') =>
    sideTile({ ...game, ...patch }, side);

  it.each<[string, Partial<DayGameResponse>, 'away' | 'home', SideTile]>([
    [
      'the home loser of a shootout: the tag on the bottom row',
      {},
      'home',
      { scored: true, extra: 'SO', tags: { away: null, home: 'L' } },
    ],
    [
      'the away winner of a shootout: the tag on the top row',
      {},
      'away',
      { scored: true, extra: 'SO', tags: { away: 'W', home: null } },
    ],
    [
      'a regulation away win: no period mark',
      { endedIn: 'REG', away: { abbrev: 'PIT', score: 7 }, home: { abbrev: 'COL', score: 2 } },
      'away',
      { scored: true, extra: null, tags: { away: 'W', home: null } },
    ],
    [
      'an overtime away win',
      {
        league: 'NBA',
        endedIn: 'OT',
        away: { abbrev: 'GS', score: 137 },
        home: { abbrev: 'DAL', score: 131 },
      },
      'away',
      { scored: true, extra: 'OT', tags: { away: 'W', home: null } },
    ],
    [
      'a live game: scores so far, no tag',
      { status: 'LIVE', endedIn: null, away: { abbrev: 'CBJ', score: 2 } },
      'home',
      { scored: true, extra: null, tags: { away: null, home: null } },
    ],
    [
      'a scheduled game: no scores, no tag',
      {
        status: 'SCHEDULED',
        endedIn: null,
        away: { abbrev: 'PIT', score: null },
        home: { abbrev: 'COL', score: null },
      },
      'away',
      { scored: false, extra: null, tags: { away: null, home: null } },
    ],
    [
      'a postponed game: no scores, no tag',
      {
        status: 'POSTPONED',
        endedIn: null,
        away: { abbrev: 'CBJ', score: null },
        home: { abbrev: 'PIT', score: null },
      },
      'home',
      { scored: false, extra: null, tags: { away: null, home: null } },
    ],
    [
      'a cancelled game shows no scores even if some came with it',
      { status: 'CANCELLED', endedIn: null },
      'away',
      { scored: false, extra: null, tags: { away: null, home: null } },
    ],
  ])('%s', (_, patch, side, tile) => {
    expect(at(patch, side)).toEqual(tile);
  });

  it('a final still waiting for stats keeps its scores and tag', () => {
    expect(at({ rows: [{ type: 'upcoming', side: 'home', player: PLAYER }] }, 'home')).toEqual({
      scored: true,
      extra: 'SO',
      tags: { away: null, home: 'L' },
    });
  });
});

const PLAYER: PlayerRow['player'] = {
  id: 'nhl-8480420',
  firstName: 'Arturs',
  lastName: 'Silovs',
  nationality: 'LVA',
};
