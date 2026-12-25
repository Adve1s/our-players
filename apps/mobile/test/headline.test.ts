import type { DayGameResponse, LineStats, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { headline } from '../src/lib/headline';
import type { Hung } from '../src/lib/rail';

const game = (patch: Partial<DayGameResponse> = {}): DayGameResponse => ({
  id: 'nhl-1',
  league: 'NHL',
  seasonType: 'REG',
  gameDate: '2026-03-23',
  startTimeUtc: '2026-03-23T23:00:00Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { abbrev: 'CBJ', score: 4 },
  home: { abbrev: 'PIT', score: 3 },
  rows: [],
  ...patch,
});
const ids: string[] = [];
const player = (lastName: string, firstName = 'Janis') => {
  const name = `${firstName} ${lastName}`;
  if (!ids.includes(name)) ids.push(name);
  return { id: `nhl-${ids.indexOf(name) + 1}` as const, firstName, lastName, nationality: 'LVA' };
};
const skater = (goals: number, assists: number): LineStats => ({
  kind: 'hockey_skater',
  stats: { goals, assists, points: goals + assists, plusMinus: 0, shots: 2, toiSeconds: 900 },
});
const on = (name: string, line: LineStats | null, g = game(), first?: string): Hung => ({
  game: g,
  date: g.gameDate,
  row: (line
    ? { type: 'line', side: 'away', player: player(name, first), line }
    : { type: 'upcoming', side: 'away', player: player(name, first) }) as PlayerRow,
});
const out = (name: string): Hung => ({
  game: game(),
  date: '2026-03-23',
  row: { type: 'not-in-lineup', side: 'home', player: player(name) } as PlayerRow,
});
const say = (a: Hung[], b: Hung[] = []) => headline(a, b, 'en-GB', 'Europe/Riga');

describe('headline', () => {
  it('says who did what, how it ended, and who sat', () => {
    expect(say([on('Balinskis', skater(1, 2))], [out('Silovs')])).toBe(
      'Balinskis scored 1 goal and set up 2 in a win. Silovs sat out.',
    );
  });
  it('knows overtime and a shootout', () => {
    expect(say([on('A', skater(0, 0), game({ endedIn: 'SO' }))])).toBe(
      'A had no points in a shootout win.',
    );
    const lost = game({ endedIn: 'OT', away: { abbrev: 'CBJ', score: 2 } });
    expect(say([on('A', skater(0, 1), lost)])).toBe('A had 1 assist in an overtime loss.');
  });
  it('speaks of two and counts the rest', () => {
    const crowd = ['A', 'B', 'C', 'D'].map((n) => on(n, skater(0, 1)));
    expect(say(crowd)).toMatch(/A had .* B had .* 2 more played\.$/);
    expect(say(crowd.slice(0, 3))).toMatch(/C played too\.$/);
  });
  it('tells two of a name apart', () => {
    expect(say([on('Berzins', skater(1, 0)), on('Berzins', skater(0, 0), game(), 'Karlis')])).toBe(
      'J. Berzins scored 1 goal in a win. K. Berzins had no points in a win.',
    );
  });
  it('looks ahead when the night is still to come', () => {
    const next = game({
      status: 'SCHEDULED',
      away: { abbrev: 'CBJ', score: null },
      home: { abbrev: 'PIT', score: null },
    });
    expect(say([on('A', null, next), on('B', null, next)])).toBe('A and B play at 01:00.');
  });
  it('leaves an empty night to its caller', () => {
    expect(say([], [out('A')])).toBeNull();
  });
});
