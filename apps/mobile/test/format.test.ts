import type {
  DayGameResponse,
  GameStatus,
  League,
  MetaResponse,
  PlayerRow,
} from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  boxName,
  boxNote,
  dateParam,
  dateParamFor,
  dayEyebrow,
  dayLabel,
  dayTitle,
  latestDate,
  leagueGroups,
  pageId,
  pillLabel,
  plusMinus,
  rowLabel,
  rowNote,
  rowText,
  scoreText,
  sharedSurnames,
  shortName,
  spokenToi,
  startTime,
  statusLabel,
  statWord,
  stripCell,
  stripDays,
  stripOffset,
  stripStep,
  stripTopLabel,
  swipePeek,
} from '../src/lib/format';

const player: PlayerRow['player'] = {
  id: 'nhl-8478007',
  firstName: 'Elvis',
  lastName: 'Merzlikins',
  nationality: 'LVA',
};

const skaterRow: PlayerRow = {
  type: 'line',
  side: 'away',
  player,
  line: {
    kind: 'hockey_skater',
    stats: { goals: 1, assists: 1, points: 2, plusMinus: 2, shots: 4, toiSeconds: 1112 },
  },
};
const goalieRow: PlayerRow = {
  type: 'line',
  side: 'away',
  player,
  line: {
    kind: 'hockey_goalie',
    stats: {
      saves: 28,
      shotsAgainst: 30,
      goalsAgainst: 2,
      savePct: 0.9333,
      toiSeconds: 3600,
      decision: 'W',
    },
  },
};
// Porziņģis, 2026-03-23; the fields the card doesn't show are zero.
const basketballRow: PlayerRow = {
  type: 'line',
  side: 'away',
  player,
  line: {
    kind: 'basketball_player',
    stats: {
      points: 22,
      rebounds: 7,
      assists: 5,
      minutes: 29,
      fgMade: 7,
      fgAttempted: 17,
      threeMade: 2,
      threeAttempted: 6,
      ftMade: 6,
      ftAttempted: 7,
      turnovers: 0,
      steals: 0,
      blocks: 0,
      offRebounds: 0,
      defRebounds: 0,
      fouls: 0,
      plusMinus: 0,
    },
  },
};
const dnpRow = (reason: string | null): PlayerRow => ({
  type: 'dnp',
  side: 'away',
  player,
  reason,
});
const notInLineupRow: PlayerRow = { type: 'not-in-lineup', side: 'away', player };
const upcomingRow: PlayerRow = { type: 'upcoming', side: 'away', player };

describe('startTime', () => {
  it('reads 24-hour time in the given locale and time zone', () => {
    expect(startTime('2026-10-17T01:00:00Z', '2026-10-17', 'en-GB', 'Europe/Riga')).toBe('04:00');
  });

  // The game stays on its US game day; the weekday says the local clock is already past midnight.
  it('adds the local weekday when the local date is after the game day', () => {
    expect(startTime('2026-10-17T01:00:00Z', '2026-10-16', 'en-GB', 'Europe/Riga')).toBe(
      'Sat 04:00',
    );
  });

  it('the weekday is English whatever the locale (v1 is English-only)', () => {
    expect(startTime('2026-10-17T01:00:00Z', '2026-10-16', 'lv', 'Europe/Riga')).toBe('Sat 04:00');
  });

  it('adds the local weekday when the local date is before the game day', () => {
    const text = startTime('2026-10-17T01:00:00Z', '2026-10-17', 'en-US', 'America/New_York');
    expect(text.replace(/[\u202f\u00a0]/g, ' ')).toBe('Fri 9:00 PM');
  });

  it('reads 12-hour time for en-US in New York', () => {
    // ICU may put a narrow or no-break space before AM/PM.
    const text = startTime('2026-10-17T01:00:00Z', '2026-10-16', 'en-US', 'America/New_York');
    expect(text.replace(/[  ]/g, ' ')).toBe('9:00 PM');
  });

  // A tile too narrow for one line breaks after the weekday ("Fri" / "9:00 PM"), never before "PM".
  it('only the space after the weekday can break', () => {
    const text = startTime('2026-10-17T01:00:00Z', '2026-10-17', 'en-US', 'America/New_York');
    expect(text.replace(/[  ]/g, '_')).toBe('Fri 9:00_PM');
  });
});

describe('dayLabel', () => {
  it.each([
    ['2026-03-16', 'Mon, Mar 16'],
    ['2026-10-11', 'Sun, Oct 11'],
    ['2027-01-01', 'Fri, Jan 1'],
  ])('%s reads %s', (date, text) => {
    expect(dayLabel(date)).toBe(text);
  });
});

describe('dayTitle', () => {
  it('spells out the weekday and month, the day number tied to its month by a no-break space', () => {
    expect(dayTitle('2026-03-16')).toBe('Monday, March\u00a016');
  });
});

describe('stripDays', () => {
  it('runs 14 days either side of the date across a year boundary', () => {
    const days = stripDays('2026-01-02');
    expect(days).toHaveLength(29);
    expect(days[0]).toBe('2025-12-19');
    expect(days[14]).toBe('2026-01-02');
    expect(days[28]).toBe('2026-01-16');
  });

  it('repeats no day around a DST change', () => {
    expect(new Set(stripDays('2026-03-29')).size).toBe(29);
  });
});

describe('stripOffset', () => {
  it('centres the middle day of 29 equal items in the view', () => {
    // The middle item's centre is 14.5 items in: 812; half a 412 view back is 606.
    expect(stripOffset(412, 56, 29)).toBe(606);
  });

  it('never scrolls before the start', () => {
    expect(stripOffset(2000, 56, 29)).toBe(0);
  });
});

describe('stripCell', () => {
  // The selected day sits in the middle, so whole days fill the view only in odd numbers.
  it.each([
    [412, 48, 412 / 7],
    [356, 48, 356 / 7],
    [320, 48, 64],
    [264, 48, 264 / 5],
  ])('splits a %i dp view into an odd number of days at least %i dp wide', (view, min, cell) => {
    expect(stripCell(view, min)).toBeCloseTo(cell);
  });

  it('gives a view narrower than one day a single day of its full width', () => {
    expect(stripCell(40, 48)).toBe(40);
  });
});

describe('stripTopLabel', () => {
  // The dock is the only date on a scrolled page, so the 1st names its month where the weekday goes.
  it.each([
    ['2026-03-30', 'Mon'],
    ['2026-04-01', 'Apr'],
    ['2026-04-02', 'Thu'],
    ['2027-01-01', 'Jan'],
  ])('%s reads %s', (date, text) => {
    expect(stripTopLabel(date)).toBe(text);
  });
});

describe('stripStep', () => {
  it.each([
    ['ArrowRight', '2026-03-24'],
    ['increment', '2026-03-24'],
    ['ArrowLeft', '2026-03-22'],
    ['decrement', '2026-03-22'],
  ])('steps %s to the neighbouring calendar day', (key, day) => {
    expect(stripStep('2026-03-23', key)).toBe(day);
  });

  it('crosses a year boundary', () => {
    expect(stripStep('2025-12-31', 'ArrowRight')).toBe('2026-01-01');
  });

  it.each(['Enter', 'Tab', 'activate'])('ignores %s', (key) => {
    expect(stripStep('2026-03-23', key)).toBeNull();
  });
});

describe('statusLabel', () => {
  const START = '2026-10-17T01:00:00Z';
  const GAME_DATE = '2026-10-16';
  it.each<[Pick<DayGameResponse, 'status' | 'endedIn'>, string]>([
    [{ status: 'FINAL', endedIn: 'OT' }, 'Final/OT'],
    [{ status: 'FINAL', endedIn: 'SO' }, 'Final/SO'],
    [{ status: 'FINAL', endedIn: 'REG' }, 'Final'],
    [{ status: 'LIVE', endedIn: null }, 'Live'],
    [{ status: 'POSTPONED', endedIn: null }, 'Postponed'],
    [{ status: 'CANCELLED', endedIn: null }, 'Cancelled'],
  ])('%o reads %s', (game, text) => {
    expect(statusLabel({ ...game, startTimeUtc: START, gameDate: GAME_DATE })).toBe(text);
  });

  it('a SCHEDULED game reads its start time in the given locale and time zone', () => {
    const game = { status: 'SCHEDULED', endedIn: null, startTimeUtc: START } as const;
    expect(statusLabel({ ...game, gameDate: '2026-10-17' }, 'en-GB', 'Europe/Riga')).toBe('04:00');
  });

  it('a SCHEDULED game past local midnight reads the local weekday and time', () => {
    const game = { status: 'SCHEDULED', endedIn: null, startTimeUtc: START } as const;
    expect(statusLabel({ ...game, gameDate: GAME_DATE }, 'en-GB', 'Europe/Riga')).toBe('Sat 04:00');
  });
});

describe('scoreText', () => {
  it('with both scores reads away score–home score, the in-app dash', () => {
    const game = { away: { abbrev: 'CBJ', score: 3 }, home: { abbrev: 'PIT', score: 2 } };
    expect(scoreText(game)).toBe('CBJ 3–2 PIT');
  });

  it('without scores reads away @ home', () => {
    const game = { away: { abbrev: 'CBJ', score: null }, home: { abbrev: 'PIT', score: null } };
    expect(scoreText(game)).toBe('CBJ @ PIT');
  });

  it('with one score missing reads away @ home', () => {
    const game = { away: { abbrev: 'CBJ', score: 3 }, home: { abbrev: 'PIT', score: null } };
    expect(scoreText(game)).toBe('CBJ @ PIT');
  });
});

describe('rowText', () => {
  it.each<[string, PlayerRow, GameStatus, string[]]>([
    ['a skater line', skaterRow, 'FINAL', ['1 G · 1 A · +2 · 4 SOG · 18:32']],
    [
      'a basketball line',
      basketballRow,
      'FINAL',
      ['22 PTS · 7 REB · 5 AST · 29 MIN', 'FG 7-17 · 3PT 2-6 · FT 6-7'],
    ],
    ["a coach's decision DNP", dnpRow("COACH'S DECISION"), 'FINAL', ["DNP — Coach's decision"]],
    ['an injury DNP', dnpRow('INJURY/ILLNESS'), 'FINAL', ['DNP — Injury/illness']],
    ['a DNP without a reason', dnpRow(null), 'FINAL', ['DNP']],
    ['not in lineup', notInLineupRow, 'FINAL', ['Not in lineup']],
    ['upcoming in a SCHEDULED game', upcomingRow, 'SCHEDULED', ['Not started']],
    ['upcoming in a LIVE game', upcomingRow, 'LIVE', ['In progress']],
    ['upcoming in a FINAL game', upcomingRow, 'FINAL', ['Waiting for stats']],
  ])('%s reads its text', (_label, row, status, text) => {
    expect(rowText(row, status)).toEqual(text);
  });
});

describe('rowLabel', () => {
  it('a skater line spells out goals, assists, plus-minus, shots and time on ice', () => {
    expect(rowLabel(skaterRow, 'FINAL', 'CBJ')).toBe(
      'Elvis Merzlikins, CBJ, 1 goal, 1 assist, plus 2, 4 shots on goal, 18 minutes 32 seconds',
    );
  });

  it('a goalie line spells out saves, save percentage, goals against and the decision', () => {
    expect(rowLabel(goalieRow, 'FINAL', 'CBJ')).toBe(
      'Elvis Merzlikins, CBJ, 28 saves on 30 shots, save percentage .933, 2 goals against, win',
    );
  });

  it('a basketball line spells out the counting stats and the shooting', () => {
    expect(rowLabel(basketballRow, 'FINAL', 'CBJ')).toBe(
      'Elvis Merzlikins, CBJ, 22 points, 7 rebounds, 5 assists, 29 minutes, field goals 7 of 17, three-pointers 2 of 6, free throws 6 of 7',
    );
  });

  it('a DNP reads did not play with the reason in sentence case', () => {
    expect(rowLabel(dnpRow("COACH'S DECISION"), 'FINAL', 'CBJ')).toBe(
      "Elvis Merzlikins, CBJ, did not play, Coach's decision",
    );
  });

  it('an upcoming row in a SCHEDULED game reads not started', () => {
    expect(rowLabel(upcomingRow, 'SCHEDULED', 'CBJ')).toBe('Elvis Merzlikins, CBJ, not started');
  });

  it('a favorite says so after the name, as the row shows its star there', () => {
    expect(rowLabel(upcomingRow, 'SCHEDULED', 'CBJ', true)).toBe(
      'Elvis Merzlikins, favorite, CBJ, not started',
    );
  });
});

describe('spokenToi', () => {
  it.each<[number, string]>([
    [1025, '17 minutes 5 seconds'],
    [61, '1 minute 1 second'],
    // A whole minute stops there: "65 minutes 0 seconds" is noise.
    [3900, '65 minutes'],
  ])('says %s seconds as %s', (seconds, spoken) => {
    expect(spokenToi(seconds)).toBe(spoken);
  });
});

describe('latestDate', () => {
  const meta = (nhl: string | null, nba: string | null): MetaResponse => ({
    leagues: [
      { league: 'NHL', currentSeason: '2025-26', latestGameDate: nhl },
      { league: 'NBA', currentSeason: '2025-26', latestGameDate: nba },
    ],
    dataUpdatedAt: null,
  });

  it.each<[string, MetaResponse, League[], string | null]>([
    [
      'both leagues: the later date',
      meta('2026-01-17', '2026-03-23'),
      ['NBA', 'NHL'],
      '2026-03-23',
    ],
    ['NHL only: the NHL date', meta('2026-01-17', '2026-03-23'), ['NHL'], '2026-01-17'],
    ['no league has a date: null', meta(null, null), ['NBA', 'NHL'], null],
    ['the selected league has no date: null', meta('2026-01-17', null), ['NBA'], null],
  ])('%s', (_label, m, leagues, date) => {
    expect(latestDate(m, leagues)).toBe(date);
  });
});

describe('dateParamFor', () => {
  it('stepping onto the latest game day drops the param, so Today follows the latest again', () => {
    expect(dateParamFor('2026-03-23', '2026-03-23')).toBeUndefined();
  });

  it('any other day is kept in the URL', () => {
    expect(dateParamFor('2026-03-22', '2026-03-23')).toBe('2026-03-22');
  });

  it('without a latest day (meta failed) the day is kept', () => {
    expect(dateParamFor('2026-03-22', null)).toBe('2026-03-22');
  });
});

describe('pageId', () => {
  it('a public ID is the page ID', () => {
    expect(pageId('nhl-8478007')).toBe('nhl-8478007');
  });

  it.each<[string, string | string[] | undefined]>([
    ['not a public ID', 'abc'],
    ['a repeated param', ['nhl-1', 'nhl-2']],
    ['no param', undefined],
  ])('%s is no page ID', (_, raw) => {
    expect(pageId(raw)).toBeNull();
  });
});

describe('dateParam', () => {
  it('a YYYY-MM-DD date is kept', () => {
    expect(dateParam('2026-03-16')).toBe('2026-03-16');
  });

  it.each<[string, string | string[] | undefined]>([
    ['missing', undefined],
    ['empty', ''],
    ['not a date', 'foo'],
    ['an impossible date', '2026-02-30'],
    ['an unpadded month', '2026-3-16'],
    ['repeated', ['2026-03-16', '2026-03-17']],
  ])('%s → null', (_label, raw) => {
    expect(dateParam(raw)).toBeNull();
  });
});

describe('rowNote', () => {
  it.each<[string, PlayerRow, GameStatus, string | null]>([
    // A line shows its numbers as tiles, so it has no note.
    ['a line', skaterRow, 'FINAL', null],
    ["a coach's decision DNP", dnpRow("COACH'S DECISION"), 'FINAL', "DNP — Coach's decision"],
    ['not in lineup', notInLineupRow, 'FINAL', 'Not in lineup'],
    // The plate above already says the game hasn't started.
    ['upcoming in a SCHEDULED game', upcomingRow, 'SCHEDULED', null],
    ['upcoming in a LIVE game', upcomingRow, 'LIVE', 'In progress'],
    ['upcoming in a FINAL game', upcomingRow, 'FINAL', 'Waiting for stats'],
  ])('%s', (_label, row, status, note) => {
    expect(rowNote(row, status)).toBe(note);
  });
});

describe('boxNote', () => {
  it.each<[string, PlayerRow, string | undefined]>([
    // The box's "Did not play" heading already says DNP, so the row gives only why.
    ["a coach's decision DNP", dnpRow("COACH'S DECISION"), "Coach's decision"],
    // A dressed backup goalie has no reason; "No reason given" read as missing data.
    ['a DNP without a reason', dnpRow(null), undefined],
    ['not in lineup', notInLineupRow, 'Not in lineup'],
  ])('%s', (_label, row, note) => {
    expect(boxNote(row, 'FINAL')).toBe(note);
  });
});

describe('dayEyebrow', () => {
  it.each<[string, string, string, string | null]>([
    ['the day before today', '2026-03-23', '2026-03-24', 'Last night'],
    ['today', '2026-03-24', '2026-03-24', 'Tonight'],
    ['the day after today', '2026-03-25', '2026-03-24', 'Tomorrow'],
    ['two days back', '2026-03-22', '2026-03-24', null],
    ['months ahead', '2026-10-16', '2026-03-24', null],
    ['across a month end', '2026-02-28', '2026-03-01', 'Last night'],
    ['across a DST change', '2026-03-28', '2026-03-29', 'Last night'],
  ])('%s', (_label, gameDate, today, eyebrow) => {
    expect(dayEyebrow(gameDate, today)).toBe(eyebrow);
  });
});

describe('shortName', () => {
  it.each([
    ['Erik', 'Gudbranson', 'E. Gudbranson'],
    // NHL box scores already send some first names as an initial.
    ['B.', 'Gaunce', 'B. Gaunce'],
    ['Zach', 'Aston-Reese', 'Z. Aston-Reese'],
    ['Ēriks', 'Ozoliņš', 'Ē. Ozoliņš'],
    ['', 'Nene', 'Nene'],
  ])('%s %s reads %s', (first, last, short) => {
    expect(shortName(first, last)).toBe(short);
  });
});

// The box score measures "E. Gudbranson" and its room; the name it shows follows.
describe('boxName', () => {
  it('keeps the initial before anything is measured', () => {
    expect(boxName('Erik', 'Gudbranson', null, null)).toBe('E. Gudbranson');
  });

  it('keeps the initial when the name fits', () => {
    expect(boxName('Erik', 'Gudbranson', 80, 83)).toBe('E. Gudbranson');
  });

  it('drops the initial when the name would be cut', () => {
    expect(boxName('Erik', 'Gudbranson', 96, 83)).toBe('Gudbranson');
  });

  it('keeps the initial when a teammate in the table shares the surname', () => {
    expect(boxName('Elias', 'Lindholm', 96, 83, true)).toBe('E. Lindholm');
  });
});

// Two Lindholms in one box: each keeps its initial.
describe('sharedSurnames', () => {
  it('names the surnames more than one player in the table has', () => {
    const rows = [{ lastName: 'Lindholm' }, { lastName: 'Pastrnak' }, { lastName: 'Lindholm' }];
    expect([...sharedSurnames(rows)]).toEqual(['Lindholm']);
  });

  it('is empty when every surname is unique', () => {
    expect(sharedSurnames([{ lastName: 'Lindholm' }, { lastName: 'Pastrnak' }]).size).toBe(0);
  });
});

describe('pillLabel', () => {
  // Round 37: the Latest cell shows "Latest" over the date, so its name starts with those words in
  // both directions (voice control); the old "Back to last night" lacked the visible "Latest".
  it('names the latest day when pointing back from a later day', () => {
    expect(pillLabel('2026-03-24', '2026-03-23')).toEqual({
      text: 'Latest: Mon, Mar 23',
      back: true,
    });
  });

  it('points back from a day months ahead', () => {
    expect(pillLabel('2026-10-16', '2026-03-23')).toEqual({
      text: 'Latest: Mon, Mar 23',
      back: true,
    });
  });

  it('points forward to the latest from an earlier day', () => {
    expect(pillLabel('2026-03-16', '2026-03-23')).toEqual({
      text: 'Latest: Mon, Mar 23',
      back: false,
    });
  });
});

describe('leagueGroups', () => {
  const g = (id: string, league: League) => ({ id, league });

  it('a one-league list is one group without a header', () => {
    expect(leagueGroups([g('a', 'NBA'), g('b', 'NBA')])).toEqual([
      { league: null, games: [g('a', 'NBA'), g('b', 'NBA')] },
    ]);
  });

  it('a mixed list groups by league in order of first appearance, keeping game order', () => {
    expect(leagueGroups([g('a', 'NBA'), g('b', 'NHL'), g('c', 'NBA')])).toEqual([
      { league: 'NBA', games: [g('a', 'NBA'), g('c', 'NBA')] },
      { league: 'NHL', games: [g('b', 'NHL')] },
    ]);
  });

  it('an empty list has no groups', () => {
    expect(leagueGroups([])).toEqual([]);
  });
});

describe('plusMinus', () => {
  it.each([
    [3, '+3'],
    [0, '0'],
    [-7, '\u22127'],
  ])('%i shows as %s, a negative with the minus sign so it lines up under "+"', (n, text) => {
    expect(plusMinus(n)).toBe(text);
  });
});

describe('statWord', () => {
  // Words where you read: the headline tiles, previews and the player page name each number.
  it.each([
    ['PTS', '30', 'points'],
    ['PTS', '1', 'point'],
    ['REB', '5', 'rebounds'],
    ['REB', '1', 'rebound'],
    ['AST', '0', 'assists'],
    ['MIN', '29', 'minutes'],
    ['G', '1', 'goal'],
    ['G', '2', 'goals'],
    ['A', '1', 'assist'],
    ['SOG', '3', 'shots'],
    ['SOG', '1', 'shot'],
    ['TOI', '17:05', 'ice time'],
    ['SV/SA', '25/27', 'saves'],
    ['SV', '1', 'save'],
    ['SV', '24', 'saves'],
    ['SV%', '.926', 'save %'],
    ['GA', '2', 'allowed'],
    ['DEC', 'W', 'decision'],
    ['GP', '72', 'games'],
    ['GP', '1', 'game'],
    ['W', '19', 'wins'],
    ['L', '1', 'loss'],
    ['L', '12', 'losses'],
    ['OTL', '1', 'OT loss'],
    ['OTL', '4', 'OT losses'],
    ['GAA', '3.07', 'avg allowed'],
    ['SO', '1', 'shutout'],
    ['SO', '2', 'shutouts'],
    ['TOI/GP', '19:57', 'avg ice time'],
  ])('%s %s reads "%s"', (key, value, word) => {
    expect(statWord(key, value)).toBe(word);
  });

  it('counts a number as well as its text', () => {
    expect(statWord('G', 1)).toBe('goal');
    expect(statWord('G', 0)).toBe('goals');
  });

  // "1.0 points": an average is plural even at one, as is a dash.
  it('keeps an average or a dash plural', () => {
    expect(statWord('PTS', '1.0')).toBe('points');
    expect(statWord('PTS', '–')).toBe('points');
  });

  it('keeps the codes fans read as words: +/− and the shooting percentages', () => {
    for (const key of ['+/\u2212', 'FG%', '3P%', 'FT%']) expect(statWord(key, '1')).toBe(key);
  });

  // The screen reader's words are the same ones: "1 goal, 1 assist".
  it('agrees with the row label', () => {
    const label = rowLabel(skaterRow, 'FINAL', 'CBJ');
    expect(label).toContain(`1 ${statWord('G', 1)}, 1 ${statWord('A', 1)}`);
    expect(label).toContain(`4 ${statWord('SOG', 4)} on goal`);
  });
});

describe('swipePeek', () => {
  it('names the next day on the right and the previous on the left, pointing out', () => {
    expect(swipePeek('2026-03-16', 'increment')).toBe('Tue 17 \u203a');
    expect(swipePeek('2026-03-16', 'decrement')).toBe('\u2039 Sun 15');
  });

  it('says the month on a 1st, as the strip does', () => {
    expect(swipePeek('2026-03-31', 'increment')).toBe('Apr 1 \u203a');
  });
});
