import type { DayGameResponse, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { bySide, gameHeader, matchupBreaks, type SideHeader, sideHeader } from '../src/lib/side';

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
        label: 'Win, Blue Jackets 4–3 SO at Penguins, Final, NHL',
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
        label: 'Loss, Penguins 3–4 SO vs Blue Jackets, Final, NHL',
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
        label: 'Win, Penguins 7–2 at Avalanche, Final, NHL',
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
        label: 'Penguins at Avalanche, Sat 04:00, NHL',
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
        label: 'Penguins 3–2 vs Blue Jackets, Live, NHL',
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
        label: 'Penguins vs Blue Jackets, Postponed, NHL',
      },
    ],
  ])('%s', (_, patch, side, header) => {
    expect(at(patch, side)).toEqual(header);
  });

  // Under a "Tonight" eyebrow the plate's start drops its weekday; the label still says it.
  it('a start within a day of now shows bare, its label keeping the weekday', () => {
    const header = sideHeader(
      {
        ...game,
        status: 'SCHEDULED',
        endedIn: null,
        away: { abbrev: 'CBJ', score: null },
        home: { abbrev: 'PIT', score: null },
      },
      'away',
      'en-GB',
      'Europe/Riga',
      Date.parse('2026-01-17T12:00:00Z'),
    );
    expect(header.status).toBe('02:00');
    expect(header.label).toBe('Blue Jackets at Penguins, Sun 02:00, NHL');
  });

  // A final whose players still wait for stats has its result all the same.
  it('a final still waiting for stats has its result', () => {
    expect(at({ rows: [{ type: 'upcoming', side: 'home', player: PLAYER }] }, 'home').mark).toBe(
      'L',
    );
  });
});

const PLAYER: PlayerRow['player'] = {
  id: 'nhl-8480420',
  firstName: 'Arturs',
  lastName: 'Silovs',
  nationality: 'LVA',
};

// Your players on both sides: one card, the game written once, away first, like Other games; each side's
// label inside the card carries its own W or L, so the header has none.
describe('gameHeader', () => {
  it('writes a two-sided final away first, with no result', () => {
    expect(gameHeader(game, 'en-GB', 'Europe/Riga')).toEqual({
      mark: null,
      team: 'CBJ',
      line: '4–3 SO @ PIT',
      status: 'Final',
      label: 'Blue Jackets 4–3 SO at Penguins, Final, NHL',
    });
  });

  it('keeps a game still to come as it was', () => {
    const later = {
      ...game,
      status: 'SCHEDULED' as const,
      endedIn: null,
      away: { abbrev: 'CBJ', score: null },
      home: { abbrev: 'PIT', score: null },
    };
    expect(gameHeader(later, 'en-GB', 'Europe/Riga')).toEqual(
      sideHeader(later, 'away', 'en-GB', 'Europe/Riga'),
    );
  });
});

// The card's line of records is read with its header, in the order it is written.
describe('a header’s label with records', () => {
  const recorded: DayGameResponse = {
    ...game,
    away: { ...game.away, standing: { wins: 18, losses: 21, otLosses: 7, place: null } },
    home: { ...game.home, standing: { wins: 23, losses: 14, otLosses: 10, place: null } },
  };
  const CBJ = 'Blue Jackets 18 wins, 21 losses, 7 overtime losses';
  const PIT = 'Penguins 23 wins, 14 losses, 10 overtime losses';

  it('says your team’s first', () => {
    expect(sideHeader(recorded, 'home').label).toBe(
      `Loss, Penguins 3–4 SO vs Blue Jackets, Final, NHL, ${PIT}, ${CBJ}`,
    );
  });

  it('says the away team’s first on a two-sided card', () => {
    expect(gameHeader(recorded).label).toBe(
      `Blue Jackets 4–3 SO at Penguins, Final, NHL, ${CBJ}, ${PIT}`,
    );
  });

  it('leaves out a side whose record is not known', () => {
    expect(sideHeader({ ...recorded, home: game.home }, 'home').label).toBe(
      `Loss, Penguins 3–4 SO vs Blue Jackets, Final, NHL, ${CBJ}`,
    );
  });
});

describe('matchupBreaks', () => {
  it.each([
    ['PIT 35-18-15 vs COL 44-13-9', ['PIT\u00A035-18-15', 'vs\u00A0COL\u00A044-13-9']],
    ['GS 137–131 OT @ DAL', ['GS\u00A0137–131\u00A0OT', '@\u00A0DAL']],
    ['PIT @ COL', ['PIT', '@\u00A0COL']],
  ])('lets "%s" break only before the opponent', (text, parts) => {
    expect(matchupBreaks(text).split(' ')).toEqual(parts);
  });
});
