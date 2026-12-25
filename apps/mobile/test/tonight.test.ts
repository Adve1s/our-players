import {
  type DayGameResponse,
  type DayResponse,
  localDate,
  type PlayerRow,
} from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { dayEyebrow } from '../src/lib/format';
import {
  latestNight,
  leadFits,
  namesShown,
  tenseDay,
  tonightCap,
  tonightDate,
  tonightRows,
  trustedRoom,
} from '../src/lib/tonight';

const LATEST = '2026-03-23';
const TODAY = '2026-03-24';

const up = (id: string, side: 'away' | 'home', first: string, last: string): PlayerRow => ({
  type: 'upcoming',
  side,
  player: { id: `nhl-${id}`, firstName: first, lastName: last, nationality: 'LVA' },
});

const game = (
  id: string,
  away: string,
  home: string,
  startTimeUtc: string,
  rows: PlayerRow[],
  patch: Partial<DayGameResponse> = {},
): DayGameResponse => ({
  id,
  league: 'NHL',
  seasonType: 'REG',
  gameDate: TODAY,
  startTimeUtc,
  status: 'SCHEDULED',
  endedIn: null,
  away: { abbrev: away, score: null },
  home: { abbrev: home, score: null },
  rows,
  ...patch,
});

const dayOf = (games: DayGameResponse[]): DayResponse => ({
  gameDate: TODAY,
  prevGameDate: LATEST,
  nextGameDate: null,
  games,
});

const SILOVS = up('1', 'away', 'Arturs', 'Silovs');
const pitCol = game('nhl-1', 'PIT', 'COL', '2026-03-24T23:00:00Z', [SILOVS]);
const rows = (day: DayResponse, selected = LATEST, today = TODAY) =>
  tonightRows(day, today, LATEST, selected, 'en-GB', 'Europe/Riga');

describe('tonightRows', () => {
  it('a playoff game: who is at home, the game and the series, no records', () => {
    const standing = { wins: 41, losses: 25, otLosses: 16, place: null };
    const [row] = rows(
      dayOf([
        {
          ...pitCol,
          seasonType: 'POST',
          away: { abbrev: 'PIT', score: null, standing },
          home: { abbrev: 'COL', score: null, standing },
          playoff: { round: 4, game: 3, awayWins: 1, homeWins: 1 },
        },
      ]),
    );
    expect(row?.line).toBe('PIT @ COL · Game 3 · Series tied 1–1');
    expect(row?.label).toBe(
      'Tonight: Arturs Silovs. Pittsburgh Penguins at Colorado Avalanche, Wednesday 01:00, NHL, Stanley Cup Final, Game 3, Series tied 1–1, open game',
    );
  });

  it('writes a row from your side, its label in words', () => {
    expect(rows(dayOf([pitCol]))).toEqual([
      {
        gameId: 'nhl-1',
        side: 'away',
        team: 'PIT',
        names: ['Arturs Silovs'],
        starred: 0,
        short: 'A. Silovs',
        line: 'PIT · COL',
        status: 'Wed 01:00',
        league: 'NHL',
        label:
          'Tonight: Arturs Silovs. Pittsburgh Penguins at Colorado Avalanche, Wednesday 01:00, NHL, open game',
      },
    ]);
  });

  it('is empty unless the latest game day is shown', () => {
    expect(rows(dayOf([pitCol]), '2026-03-16')).toEqual([]);
  });

  it('is empty unless today is later than the latest game day', () => {
    expect(rows(dayOf([pitCol]), LATEST, LATEST)).toEqual([]);
  });

  it('is empty without a day or a latest game day', () => {
    expect(tonightRows(undefined, TODAY, LATEST, LATEST)).toEqual([]);
    expect(tonightRows(dayOf([pitCol]), TODAY, null, LATEST)).toEqual([]);
  });

  it('drops games without your players and games already over or off', () => {
    const day = dayOf([
      game('nhl-2', 'BOS', 'BUF', '2026-03-24T22:00:00Z', []),
      game('nhl-3', 'CBJ', 'NYR', '2026-03-24T22:00:00Z', [up('3', 'home', 'A', 'Final')], {
        status: 'FINAL',
        away: { abbrev: 'CBJ', score: 2 },
        home: { abbrev: 'NYR', score: 3 },
      }),
      game('nhl-4', 'SEA', 'LAK', '2026-03-24T22:00:00Z', [up('4', 'home', 'B', 'Off')], {
        status: 'POSTPONED',
      }),
      game('nhl-5', 'EDM', 'VGK', '2026-03-24T22:00:00Z', [up('5', 'home', 'C', 'Off')], {
        status: 'CANCELLED',
      }),
      pitCol,
    ]);
    expect(rows(day).map((r) => r.gameId)).toEqual(['nhl-1']);
  });

  it('keeps a live game, its status Live', () => {
    const live = { ...pitCol, status: 'LIVE' as const };
    const [row] = rows(dayOf([live]));
    expect(row?.status).toBe('Live');
    expect(row?.label).toBe(
      'Tonight: Arturs Silovs. Pittsburgh Penguins at Colorado Avalanche, Live, NHL, open game',
    );
  });

  it('gives a two-sided game two rows, away first, each with its own names', () => {
    const both = game('nhl-6', 'CBJ', 'PIT', '2026-03-24T23:00:00Z', [
      up('7', 'home', 'Arturs', 'Silovs'),
      up('8', 'away', 'Elvis', 'Merzlikins'),
      up('9', 'home', 'Bryan', 'Rust'),
    ]);
    expect(rows(dayOf([both])).map((r) => [r.side, r.team, r.names, r.line])).toEqual([
      ['away', 'CBJ', ['Elvis Merzlikins'], 'CBJ · PIT'],
      ['home', 'PIT', ['Arturs Silovs', 'Bryan Rust'], 'PIT · CBJ'],
    ]);
    expect(rows(dayOf([both]))[1]?.label).toBe(
      'Tonight: Arturs Silovs, Bryan Rust. Pittsburgh Penguins versus Columbus Blue Jackets, Wednesday 01:00, NHL, open game',
    );
  });

  it('says at for an away side, as the card headers do', () => {
    const cbjPhi = game('nhl-11', 'CBJ', 'PHI', '2026-03-24T23:00:00Z', [
      up('13', 'away', 'Elvis', 'Merzlikins'),
    ]);
    expect(rows(dayOf([cbjPhi]))[0]?.label).toBe(
      'Tonight: Elvis Merzlikins. Columbus Blue Jackets at Philadelphia Flyers, Wednesday 01:00, NHL, open game',
    );
  });

  it('orders rows by start time, ties in the day’s order', () => {
    const late = game('nhl-7', 'SEA', 'LAK', '2026-03-25T02:30:00Z', [
      up('10', 'away', 'X', 'Late'),
    ]);
    const early = game('nhl-8', 'NJD', 'NYR', '2026-03-24T17:00:00Z', [
      up('11', 'home', 'Y', 'Early'),
    ]);
    const tie = game('nhl-9', 'BOS', 'BUF', '2026-03-24T23:00:00Z', [up('12', 'away', 'Z', 'Tie')]);
    expect(rows(dayOf([late, pitCol, early, tie])).map((r) => r.gameId)).toEqual([
      'nhl-8',
      'nhl-1',
      'nhl-9',
      'nhl-7',
    ]);
  });

  it('says a start on the game day itself with its weekday when spoken', () => {
    const evening = { ...pitCol, startTimeUtc: '2026-03-24T17:00:00Z' };
    const [row] = rows(dayOf([evening]));
    expect(row?.status).toBe('19:00');
    expect(row?.label).toContain('Tuesday 19:00');
  });
});

// Both records are from before the game: Pittsburgh's and Colorado's of 2026-03-24.
describe('tonightRows with records', () => {
  const PIT = { wins: 35, losses: 18, otLosses: 15, place: null };
  const COL = { wins: 44, losses: 13, otLosses: 9, place: null };
  const withRecords = (
    away: typeof PIT | null,
    home: typeof PIT | null,
    patch: Partial<DayGameResponse> = {},
  ) =>
    rows(
      dayOf([
        {
          ...pitCol,
          rows: [SILOVS, up('2', 'home', 'Nathan', 'MacKinnon')],
          away: { abbrev: 'PIT', score: null, standing: away },
          home: { abbrev: 'COL', score: null, standing: home },
          ...patch,
        },
      ]),
    );

  it('writes each team’s record after its code, from your side', () => {
    expect(withRecords(PIT, COL).map((r) => r.line)).toEqual([
      'PIT 35-18-15 · COL 44-13-9',
      'COL 44-13-9 · PIT 35-18-15',
    ]);
  });

  it.each([
    ['yours', null, COL, 'PIT · COL 44-13-9'],
    ['the other', PIT, null, 'PIT 35-18-15 · COL'],
    ['either', null, null, 'PIT · COL'],
  ])('leaves out %s when it is not known', (_, away, home, line) => {
    expect(withRecords(away, home)[0]?.line).toBe(line);
  });

  it('says the records in words, your team first', () => {
    expect(withRecords(PIT, COL).map((r) => r.label)).toEqual([
      'Tonight: Arturs Silovs. Pittsburgh Penguins at Colorado Avalanche, Wednesday 01:00, NHL, Pittsburgh Penguins 35 wins, 18 losses, 15 overtime losses, Colorado Avalanche 44 wins, 13 losses, 9 overtime losses, open game',
      'Tonight: Nathan MacKinnon. Colorado Avalanche versus Pittsburgh Penguins, Wednesday 01:00, NHL, Colorado Avalanche 44 wins, 13 losses, 9 overtime losses, Pittsburgh Penguins 35 wins, 18 losses, 15 overtime losses, open game',
    ]);
  });

  it('keeps a live game’s score line and label without records', () => {
    const [row] = withRecords(PIT, COL, {
      status: 'LIVE',
      away: { abbrev: 'PIT', score: 2, standing: PIT },
      home: { abbrev: 'COL', score: 1, standing: COL },
    });
    expect(row?.line).toBe('PIT 2–1 COL');
    expect(row?.label).toBe(
      'Tonight: Arturs Silovs. Pittsburgh Penguins at Colorado Avalanche, Live, NHL, open game',
    );
  });
});

describe('tonightRows with favorites', () => {
  const pit = game('nhl-10', 'PIT', 'COL', '2026-03-24T23:00:00Z', [
    up('20', 'away', 'Sidney', 'Crosby'),
    up('21', 'away', 'Kris', 'Letang'),
    up('22', 'away', 'Arturs', 'Silovs'),
    up('23', 'home', 'Nathan', 'MacKinnon'),
    up('24', 'away', 'Erik', 'Karlsson'),
    up('25', 'home', 'Cale', 'Makar'),
  ]);
  const withFavs = (favorites: string[]) =>
    tonightRows(dayOf([pit]), TODAY, LATEST, LATEST, 'en-GB', 'Europe/Riga', undefined, favorites);

  it('puts favorites first within each side, the rest in the day’s order', () => {
    const [away, home] = withFavs(['nhl-22', 'nhl-24', 'nhl-25']);
    expect([away?.names, away?.starred]).toEqual([
      ['Arturs Silovs', 'Erik Karlsson', 'Sidney Crosby', 'Kris Letang'],
      2,
    ]);
    expect([home?.names, home?.starred]).toEqual([['Cale Makar', 'Nathan MacKinnon'], 1]);
  });

  it('keeps the day’s order and stars nobody without favorites', () => {
    const [away] = withFavs([]);
    expect([away?.names, away?.starred]).toEqual([
      ['Sidney Crosby', 'Kris Letang', 'Arturs Silovs', 'Erik Karlsson'],
      0,
    ]);
  });

  it('says favorites first, each as the cards do', () => {
    const [away] = withFavs(['nhl-22']);
    expect(away?.label).toBe(
      'Tonight: Arturs Silovs, favorite, Sidney Crosby, Kris Letang, Erik Karlsson. Pittsburgh Penguins at Colorado Avalanche, Wednesday 01:00, NHL, open game',
    );
  });

  it('gives the first name’s short form', () => {
    expect(withFavs(['nhl-24']).map((r) => r.short)).toEqual(['E. Karlsson', 'N. MacKinnon']);
  });
});

// Tonight is the league's next game day (a US date), never the device's own date.
describe('tonightDate', () => {
  it('is the next US game day just past midnight in Riga', () => {
    const today = localDate(new Date('2026-03-24T22:30:00Z'), 'Europe/Riga');
    expect(today).toBe('2026-03-25');
    expect(tonightDate('2026-03-23', '2026-03-23', today, '2026-03-24')).toBe('2026-03-24');
  });

  it('is the next US game day on a Sydney morning, a day behind the device', () => {
    const today = localDate(new Date('2026-03-23T21:00:00Z'), 'Australia/Sydney');
    expect(today).toBe('2026-03-24');
    expect(tonightDate('2026-03-22', '2026-03-22', today, '2026-03-23')).toBe('2026-03-23');
  });

  it("is today's date on a US morning when today is the next game day", () => {
    const today = localDate(new Date('2026-03-24T13:00:00Z'), 'America/New_York');
    expect(tonightDate('2026-03-23', '2026-03-23', today, '2026-03-24')).toBe('2026-03-24');
  });

  it.each([
    ['another day is shown', '2026-03-16', '2026-03-23', '2026-03-24', '2026-03-24'],
    ['today is still the latest game day', '2026-03-23', '2026-03-23', '2026-03-23', '2026-03-24'],
    ['there is no latest game day', '2026-03-23', null, '2026-03-24', '2026-03-24'],
    ['there is no next game day', '2026-03-23', '2026-03-23', '2026-03-24', null],
    [
      'the next game day is after today (a break)',
      '2026-03-23',
      '2026-03-23',
      '2026-03-24',
      '2026-03-27',
    ],
  ])('is null when %s', (_, selected, latest, today, next) => {
    expect(tonightDate(selected, latest, today, next)).toBeNull();
  });
});

// Meta's latest game day is a day once its first game starts: while any of its games is still to start
// or under way, that night is still tonight, so neither Tonight nor the tense moves on to the next day.
describe('a latest night still in play', () => {
  type Statuses = Pick<DayGameResponse, 'status'>[];
  const inPlay: Statuses = [{ status: 'LIVE' }, { status: 'SCHEDULED' }];
  const over: Statuses = [{ status: 'FINAL' }, { status: 'FINAL' }];

  it('at 02:30 in Riga, with a game live and one to start, is still tonight', () => {
    const today = localDate(new Date('2026-12-04T00:30:00Z'), 'Europe/Riga');
    expect(today).toBe('2026-12-04');
    expect(tonightDate('2026-12-03', '2026-12-03', today, '2026-12-04', inPlay)).toBeNull();
    const day = tenseDay('2026-12-03', today, '2026-12-04', inPlay);
    expect(day).toBe('2026-12-03');
    expect(dayEyebrow('2026-12-03', day)).toBe('Tonight');
  });

  it('at 07:00 in Riga, with every game final, moves on to the next night', () => {
    const today = localDate(new Date('2026-12-04T05:00:00Z'), 'Europe/Riga');
    expect(tonightDate('2026-12-03', '2026-12-03', today, '2026-12-04', over)).toBe('2026-12-04');
    const day = tenseDay('2026-12-03', today, '2026-12-04', over);
    expect(day).toBe('2026-12-04');
    expect(dayEyebrow('2026-12-03', day)).toBe('Last night');
  });

  // While the latest day refetches under new prefs (no cache for its key yet), the shown day or the last
  // known latest day still answers for its statuses, so the tense holds.
  it('keeps the latest night from another source while its own query refetches', () => {
    const today = localDate(new Date('2026-12-04T00:30:00Z'), 'Europe/Riga');
    const night = (gameDate: string) => ({ gameDate, nextGameDate: '2026-12-04', games: inPlay });
    const earlier = { ...night('2026-12-02'), nextGameDate: '2026-12-03' };
    const kept = night('2026-12-03');
    const found = latestNight('2026-12-03', undefined, earlier, kept);
    expect(found).toBe(kept);
    expect(tenseDay('2026-12-03', today, found?.nextGameDate ?? null, found?.games)).toBe(
      '2026-12-03',
    );
  });

  it('takes the first source that is the latest day', () => {
    const own = { gameDate: '2026-12-03', nextGameDate: '2026-12-04', games: over };
    const shown = { gameDate: '2026-12-03', nextGameDate: '2026-12-04', games: inPlay };
    expect(latestNight('2026-12-03', own, shown)).toBe(own);
    expect(latestNight('2026-12-03', undefined, shown)).toBe(shown);
    expect(latestNight(null, own)).toBeUndefined();
  });

  it('keeps the screenshot clock (Riga, midday) on the device date', () => {
    const today = localDate(new Date('2026-03-24T12:00:00Z'), 'Europe/Riga');
    expect(tenseDay('2026-03-23', today, '2026-03-24', over)).toBe('2026-03-24');
  });
});

describe('tonightRows near now', () => {
  it('shows a start within the day bare and still says its weekday', () => {
    const [row] = tonightRows(
      dayOf([pitCol]),
      TODAY,
      LATEST,
      LATEST,
      'en-GB',
      'Europe/Riga',
      Date.parse('2026-03-24T12:00:00Z'),
    );
    expect(row?.status).toBe('01:00');
    expect(row?.label).toContain('Wednesday 01:00');
  });
});

// Widths: each name 50, " · " 10, so k names take 60k − 10; "+n" 20, after a gap of 4.
describe('namesShown', () => {
  const lead = (k: number) => 60 * k - 10;
  const tail = () => 20;
  it('shows every name when all fit', () => {
    expect(namesShown(3, 170, lead, tail, 4)).toBe(3);
  });

  it('shows the most whole names that fit with the "+N" after them', () => {
    // 3 names need 170 > 169; 2 names and "+1" need 110 + 4 + 20 = 134.
    expect(namesShown(3, 169, lead, tail, 4)).toBe(2);
    // 4 names and "+9": 230 + 24 = 254 ≤ 300; 5 and "+8": 290 + 24 > 300.
    expect(namesShown(13, 300, lead, tail, 4)).toBe(4);
  });

  it('cuts a name list that fills the laid-out room exactly', () => {
    expect(namesShown(3, trustedRoom(170), lead, tail, 4)).toBe(2);
  });

  it('keeps one name even when it alone does not fit', () => {
    expect(namesShown(3, 30, lead, tail, 4)).toBe(1);
  });

  it('shows every name until the room and widths are measured', () => {
    expect(namesShown(3, null, lead, tail, 4)).toBe(3);
    expect(namesShown(3, 100, () => undefined, tail, 4)).toBe(3);
  });
});

// Widths: the first name 50, "+n" 20, after a gap of 4.
describe('leadFits', () => {
  it('fits a lone name, or the first name and "+N", within the room', () => {
    expect(leadFits(1, 50, 50, () => 20, 4)).toBe(true);
    expect(leadFits(3, 74, 50, () => 20, 4)).toBe(true);
  });

  it('does not fit past the room', () => {
    expect(leadFits(1, 49, 50, () => 20, 4)).toBe(false);
    expect(leadFits(3, 73, 50, () => 20, 4)).toBe(false);
  });

  it('fits until the room and widths are measured', () => {
    expect(leadFits(3, null, 50, () => 20, 4)).toBe(true);
    expect(leadFits(3, 10, undefined, () => 20, 4)).toBe(true);
    expect(leadFits(3, 10, 50, () => undefined, 4)).toBe(true);
  });

  // Measured on web at 320 zoom 1.3 less a scrollbar: "Sandis Vilmanis" 112, "+1" 18, gap 4, row 134 — all
  // whole px, the row really 133.62, so the line overflowed by 0.38 and read "Sandis Vilman… +1".
  it('shortens a first name and "+1" that fill the laid-out room exactly', () => {
    expect(leadFits(2, trustedRoom(134), 112, () => 18, 4)).toBe(false);
    expect(leadFits(2, trustedRoom(136), 112, () => 18, 4)).toBe(true);
  });
});

describe('trustedRoom', () => {
  it('keeps 2 px of a laid-out room spare for whole-px widths', () => {
    expect(trustedRoom(134)).toBe(132);
  });

  it('is unknown until laid out', () => {
    expect(trustedRoom(undefined)).toBeNull();
  });
});

describe('tonightCap', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ gameId: `g${i}` }));

  it('shows up to five rows whole', () => {
    expect(tonightCap(many(5))).toEqual({ shown: many(5), more: 0 });
  });

  it('shows four and counts the games left over', () => {
    expect(tonightCap(many(7))).toEqual({ shown: many(4), more: 3 });
  });

  it('counts a game once when both its sides are left over', () => {
    const list = [...many(4), { gameId: 'x' }, { gameId: 'x' }];
    expect(tonightCap(list)).toEqual({ shown: many(4), more: 1 });
  });

  it('leaves out a game whose other side is already shown', () => {
    // g3's away side is the fourth row (shown), its home side the fifth (cut): only g4 is more.
    const list = [...many(4), { gameId: 'g3' }, { gameId: 'g4' }];
    expect(tonightCap(list)).toEqual({ shown: many(4), more: 1 });
  });
});

// The day Today's words ("Tonight", "Last night") count from is the US night ahead, as Tonight's, not the device's date.
describe('tenseDay', () => {
  it('just past midnight in Riga, before the next US night starts, is that night', () => {
    const today = localDate(new Date('2026-03-24T22:30:00Z'), 'Europe/Riga');
    expect(today).toBe('2026-03-25');
    const day = tenseDay('2026-03-23', today, '2026-03-24');
    expect(day).toBe('2026-03-24');
    expect(dayEyebrow('2026-03-23', day)).toBe('Last night');
    expect(dayEyebrow('2026-03-24', day)).toBe('Tonight');
    expect(dayEyebrow('2026-03-25', day)).toBe('Tomorrow');
  });

  it('on a US evening with the night under way is the device date', () => {
    const today = localDate(new Date('2026-03-25T02:00:00Z'), 'America/New_York');
    expect(today).toBe('2026-03-24');
    const day = tenseDay('2026-03-24', today, '2026-03-25');
    expect(day).toBe('2026-03-24');
    expect(dayEyebrow('2026-03-24', day)).toBe('Tonight');
    expect(dayEyebrow('2026-03-23', day)).toBe('Last night');
  });

  it('at the screenshot clock (Riga, midday) is the device date', () => {
    const today = localDate(new Date('2026-03-24T12:00:00Z'), 'Europe/Riga');
    expect(tenseDay('2026-03-23', today, '2026-03-24')).toBe('2026-03-24');
  });

  it.each([
    ['there is no latest game day', null, '2026-03-25', null],
    ['the next game day is not known', '2026-03-23', '2026-03-25', null],
    ['the next game day is after today (a break)', '2026-03-23', '2026-03-25', '2026-03-27'],
    ['today is still the latest game day', '2026-03-25', '2026-03-25', '2026-03-26'],
  ])('is the device date when %s', (_, latest, today, next) => {
    expect(tenseDay(latest, today, next)).toBe(today);
  });
});
