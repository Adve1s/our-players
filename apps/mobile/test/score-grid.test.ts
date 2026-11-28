import type { DayGameResponse } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { leagueGroups } from '../src/lib/format';
import { gridTile, scoreGrid } from '../src/lib/score-grid';

let next = 0;
const game = (patch: Partial<DayGameResponse> = {}): DayGameResponse => ({
  id: `nba-${next++}`,
  league: 'NBA',
  seasonType: 'REG',
  gameDate: '2026-03-16',
  startTimeUtc: '2026-03-16T23:00:00.000Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { abbrev: 'ORL', score: 112 },
  home: { abbrev: 'ATL', score: 124 },
  rows: [],
  ...patch,
});
const ids = (rows: ({ game: DayGameResponse } | null)[][]) =>
  rows.map((row) => row.map((tile) => tile?.game.id ?? null));

describe('scoreGrid layout', () => {
  it('fills rows left to right, top to bottom, so reading order is row by row', () => {
    const games = [game(), game(), game(), game()];
    const [group] = scoreGrid(leagueGroups(games), 2);
    expect(ids(group?.rows ?? [])).toEqual([
      [games[0]?.id, games[1]?.id],
      [games[2]?.id, games[3]?.id],
    ]);
  });

  it('leaves the last cell of an odd group empty', () => {
    const games = [game(), game(), game()];
    const [group] = scoreGrid(leagueGroups(games), 2);
    expect(ids(group?.rows ?? [])).toEqual([
      [games[0]?.id, games[1]?.id],
      [games[2]?.id, null],
    ]);
  });

  it('gives a lone game an ordinary tile beside an empty cell, so its score lines up with the others', () => {
    const only = game({ league: 'NHL', away: { abbrev: 'BOS', score: 3 } });
    const groups = scoreGrid(leagueGroups([game(), game(), only]), 2);
    expect(ids(groups[1]?.rows ?? [])).toEqual([[only.id, null]]);
  });

  it('stacks every tile in one column when two do not fit', () => {
    const games = [game(), game(), game()];
    const [group] = scoreGrid(leagueGroups(games), 1);
    expect(ids(group?.rows ?? [])).toEqual(games.map((g) => [g.id]));
  });
});

describe('scoreGrid status', () => {
  it('says Final once in the league caption when every game ended plainly', () => {
    const groups = scoreGrid(leagueGroups([game(), game(), game({ league: 'NHL' })]), 2);
    expect(groups.map((g) => g.caption)).toEqual(['NBA · Final', 'NHL · Final']);
    // Two NBA tiles, then the lone NHL game and its empty cell.
    expect(groups.flatMap((g) => g.rows.flat().map((t) => t?.status))).toEqual([
      null,
      null,
      null,
      undefined,
    ]);
  });

  it('captions a one-league night of finals just "Final"', () => {
    const [group] = scoreGrid(leagueGroups([game(), game()]), 2);
    expect(group?.caption).toBe('Final');
  });

  it.each(['OT', 'SO'] as const)(
    'marks a game that ended in %s with just that, under a Final caption',
    (endedIn) => {
      const extra = game({ endedIn });
      const [group] = scoreGrid(leagueGroups([game(), extra]), 2);
      expect(group?.caption).toBe('Final');
      expect(group?.rows[0]?.map((t) => t?.status)).toEqual([null, endedIn]);
    },
  );

  it('says Final in the caption when every game in the group went past regulation', () => {
    const groups = scoreGrid(leagueGroups([game(), game({ league: 'NHL', endedIn: 'OT' })]), 2);
    expect(groups.map((g) => g.caption)).toEqual(['NBA · Final', 'NHL · Final']);
    expect(groups[1]?.rows[0]?.[0]?.status).toBe('OT');
  });

  it('marks an OT final in a group that is not all finals with just OT', () => {
    const live = game({ status: 'LIVE', endedIn: null });
    const [group] = scoreGrid(leagueGroups([game({ endedIn: 'OT' }), live]), 2);
    expect(group?.caption).toBeNull();
    expect(group?.rows[0]?.map((t) => t?.status)).toEqual(['OT', 'Live']);
  });

  it('gives every tile its own status when the group is not all finals', () => {
    const later = game({
      status: 'SCHEDULED',
      endedIn: null,
      away: { abbrev: 'BOS', score: null },
    });
    const live = game({ status: 'LIVE', endedIn: null });
    const [group] = scoreGrid(leagueGroups([game(), live, later]), 2, 'en-GB', 'Europe/Riga');
    expect(group?.caption).toBeNull();
    expect(group?.rows.flat().map((t) => t?.status)).toEqual([
      'Final',
      'Live',
      // 23:00 UTC is past midnight in Riga, so the start carries its local weekday.
      'Tue 01:00',
      undefined,
    ]);
  });

  it('keeps the league caption on a two-league night that is not all finals', () => {
    const later = game({ league: 'NHL', status: 'POSTPONED', endedIn: null });
    const groups = scoreGrid(leagueGroups([game(), later]), 2);
    expect(groups.map((g) => g.caption)).toEqual(['NBA · Final', 'NHL']);
    expect(groups[1]?.rows[0]?.[0]?.status).toBe('Postponed');
  });
});

// The grid's tile as Today's card bands reuse it: two columns while a tile holds its padding, stripe,
// "UTAH", "143" and space.lg at the font scale, and the content width of a left-column tile, so a band's
// abbreviation and score edges line up with the grid's left column.
describe('gridTile', () => {
  it.each<[string, number, number, { columns: number; tile: number }]>([
    ['a 412 dp phone', 412, 1, { columns: 2, tile: 169.5 }],
    ['a 320 dp phone', 320, 1, { columns: 2, tile: 123.5 }],
    ['320 dp at zoom 1.3 on web', 246, 1, { columns: 1, tile: 189 }],
    ['a wide window, capped by the column', 1280, 1, { columns: 2, tile: 263.5 }],
    ['a 360 dp phone at font scale 1.3', 360, 1.3, { columns: 2, tile: 143.5 }],
    ['a 360 dp phone at font scale 2', 360, 2, { columns: 1, tile: 303 }],
  ])('%s', (_, width, scale, expected) => {
    expect(gridTile(width, scale)).toEqual(expected);
  });
});
