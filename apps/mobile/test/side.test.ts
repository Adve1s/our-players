import type { DayGameResponse, PlayerRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { bySide, cardBand, gameHeader, type SideHeader, satOut, sideHeader } from '../src/lib/side';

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

it('a playoff game’s label says its series, not the teams’ records', () => {
  const standing = { wins: 41, losses: 25, otLosses: 16, place: null };
  const playoff = { round: 1, game: 4, awayWins: 1, homeWins: 3 };
  const g: DayGameResponse = {
    ...game,
    seasonType: 'POST',
    endedIn: 'REG',
    away: { ...game.away, standing },
    home: { ...game.home, standing },
    playoff,
  };
  expect(sideHeader(g, 'home').label).toBe(
    'Loss, Pittsburgh Penguins 3–4 vs Columbus Blue Jackets, Final, NHL, Round 1, Game 4, Pittsburgh Penguins leads 3–1',
  );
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
        status: 'Final',
        label: 'Win, Columbus Blue Jackets 4–3 SO at Pittsburgh Penguins, Final, NHL',
      },
    ],
    [
      'the home loser of a shootout',
      {},
      'home',
      {
        mark: 'L',
        team: 'PIT',
        status: 'Final',
        label: 'Loss, Pittsburgh Penguins 3–4 SO vs Columbus Blue Jackets, Final, NHL',
      },
    ],
    [
      'a regulation win names no period',
      { endedIn: 'REG', away: { abbrev: 'PIT', score: 7 }, home: { abbrev: 'COL', score: 2 } },
      'away',
      {
        mark: 'W',
        team: 'PIT',
        status: 'Final',
        label: 'Win, Pittsburgh Penguins 7–2 at Colorado Avalanche, Final, NHL',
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
        status: 'Sat 04:00',
        label: 'Pittsburgh Penguins at Colorado Avalanche, Sat 04:00, NHL',
      },
    ],
    [
      'a live game shows the score so far without a result',
      { status: 'LIVE', endedIn: null, away: { abbrev: 'CBJ', score: 2 } },
      'home',
      {
        mark: null,
        team: 'PIT',
        status: 'Live',
        label: 'Pittsburgh Penguins 3–2 vs Columbus Blue Jackets, Live, NHL',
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
        status: 'Postponed',
        label: 'Pittsburgh Penguins vs Columbus Blue Jackets, Postponed, NHL',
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
    expect(header.label).toBe('Columbus Blue Jackets at Pittsburgh Penguins, Sun 02:00, NHL');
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
      status: 'Final',
      label: 'Columbus Blue Jackets 4–3 SO at Pittsburgh Penguins, Final, NHL',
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

// The card's line of records is read with its header, in the order it is written, this result counted.
describe('a header’s label with records', () => {
  const recorded: DayGameResponse = {
    ...game,
    away: { ...game.away, standing: { wins: 18, losses: 21, otLosses: 7, place: null } },
    home: { ...game.home, standing: { wins: 23, losses: 14, otLosses: 10, place: null } },
  };
  const CBJ = 'Columbus Blue Jackets 19 wins, 21 losses, 7 overtime losses';
  const PIT = 'Pittsburgh Penguins 23 wins, 14 losses, 11 overtime losses';

  it('says your team’s first', () => {
    expect(sideHeader(recorded, 'home').label).toBe(
      `Loss, Pittsburgh Penguins 3–4 SO vs Columbus Blue Jackets, Final, NHL, ${PIT}, ${CBJ}`,
    );
  });

  it('says the away team’s first on a two-sided card', () => {
    expect(gameHeader(recorded).label).toBe(
      `Columbus Blue Jackets 4–3 SO at Pittsburgh Penguins, Final, NHL, ${CBJ}, ${PIT}`,
    );
  });

  it('leaves out a side whose record is not known', () => {
    expect(sideHeader({ ...recorded, home: game.home }, 'home').label).toBe(
      `Loss, Pittsburgh Penguins 3–4 SO vs Columbus Blue Jackets, Final, NHL, ${CBJ}`,
    );
  });
});

describe('cardBand', () => {
  const at = (patch: Partial<DayGameResponse>, side: 'away' | 'home') => {
    const g = { ...game, ...patch };
    return cardBand(g, side, sideHeader(g, side, 'en-GB', 'Europe/Riga'));
  };

  it('writes the score alone, your side’s first', () => {
    expect(at({}, 'away').score).toEqual([4, 3]);
    expect(at({}, 'home').score).toEqual([3, 4]);
  });

  it('says whether the side it’s written from won, with your players on one side or both', () => {
    expect(at({}, 'away').mark).toBe('W');
    expect(at({}, 'home').mark).toBe('L');
    expect(cardBand(game, 'away', gameHeader(game)).mark).toBe('W');
  });

  it('says every final', () => {
    expect(at({}, 'away').status).toBe('Final/SO');
    expect(at({ endedIn: 'REG' }, 'away').status).toBe('Final');
    expect(cardBand(game, 'away', gameHeader(game)).status).toBe('Final/SO');
  });

  it('keeps a live score’s status with no winner, and has no score before the start', () => {
    expect(at({ status: 'LIVE', endedIn: null }, 'away')).toEqual({
      score: [4, 3],
      mark: null,
      status: 'Live',
    });
    expect(
      at(
        {
          status: 'SCHEDULED',
          endedIn: null,
          away: { abbrev: 'CBJ', score: null },
          home: { abbrev: 'PIT', score: null },
        },
        'away',
      ),
    ).toEqual({ score: null, mark: null, status: 'Sun 02:00' });
  });
});

describe('satOut', () => {
  it.each([
    ['one not in the lineup', ['not-in-lineup'], true],
    ['a DNP beside one not in the lineup', ['dnp', 'not-in-lineup'], true],
    ['one who played beside a DNP', ['line', 'dnp'], false],
    ['a game to come', ['upcoming'], false],
    ['nobody', [], false],
  ])('%s', (_, types, out) => {
    expect(satOut(types.map((type) => ({ type })))).toBe(out);
  });
});
