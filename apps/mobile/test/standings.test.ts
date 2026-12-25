import type { GameStanding, GameSummary, League, StandingRow } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  gamePlace,
  isLastSeason,
  placeText,
  playoffNote,
  recordText,
  revealOffset,
  rowPlace,
  shownStanding,
  spokenRecord,
  spokenRecords,
  standingLabel,
  standingsColumns,
  standingsFit,
  standingsGroups,
  standingsParams,
  standingValues,
  teamLinkLabel,
} from '../src/lib/standings';

const record = (wins: number, losses: number, otLosses: number | null = null) => ({
  wins,
  losses,
  otLosses,
});

function row(abbrev: string, over: Partial<StandingRow> = {}): StandingRow {
  return {
    team: { id: 'nhl-1', abbrev, name: abbrev, fullName: abbrev },
    season: '2025-26',
    conference: 'EAST',
    division: null,
    conferenceRank: 1,
    divisionRank: null,
    wildcardRank: null,
    gamesPlayed: 0,
    ...record(0, 0),
    points: null,
    winPct: 0,
    gamesBehind: null,
    scoredPerGame: null,
    allowedPerGame: null,
    lastTen: null,
    streak: null,
    home: null,
    away: null,
    ...over,
  };
}

// [team, division, conference rank, division rank, wild-card rank], in the source's own order.
type NhlRanks = [string, string, number, number, number | null];
const nhl = (conference: 'EAST' | 'WEST', ranks: NhlRanks[]) =>
  ranks.map(([abbrev, division, conferenceRank, divisionRank, wildcardRank]) =>
    row(abbrev, { conference, division, conferenceRank, divisionRank, wildcardRank }),
  );

// The NHL table of 2026-03-23.
const NHL_EAST = nhl('EAST', [
  ['CAR', 'Metropolitan', 1, 1, null],
  ['BUF', 'Atlantic', 2, 1, null],
  ['TBL', 'Atlantic', 3, 2, null],
  ['MTL', 'Atlantic', 4, 3, null],
  ['BOS', 'Atlantic', 5, 4, 1],
  ['PIT', 'Metropolitan', 6, 2, null],
  ['CBJ', 'Metropolitan', 7, 3, null],
  ['NYI', 'Metropolitan', 8, 4, 2],
  ['DET', 'Atlantic', 9, 5, 3],
  ['OTT', 'Atlantic', 10, 6, 4],
  ['PHI', 'Metropolitan', 11, 5, 5],
  ['WSH', 'Metropolitan', 12, 6, 6],
  ['NJD', 'Metropolitan', 13, 7, 7],
  ['FLA', 'Atlantic', 14, 7, 8],
  ['TOR', 'Atlantic', 15, 8, 9],
  ['NYR', 'Metropolitan', 16, 8, 10],
]);
const NHL_WEST = nhl('WEST', [
  ['COL', 'Central', 1, 1, null],
  ['DAL', 'Central', 2, 2, null],
  ['MIN', 'Central', 3, 3, null],
  ['ANA', 'Pacific', 4, 1, null],
  ['UTA', 'Central', 5, 4, 1],
  ['VGK', 'Pacific', 6, 2, null],
  ['EDM', 'Pacific', 7, 3, null],
  ['NSH', 'Central', 8, 5, 2],
  ['LAK', 'Pacific', 9, 4, 3],
  ['SEA', 'Pacific', 10, 5, 4],
  ['SJS', 'Pacific', 11, 6, 5],
  ['WPG', 'Central', 12, 6, 6],
  ['STL', 'Central', 13, 7, 7],
  ['CGY', 'Pacific', 14, 7, 8],
  ['CHI', 'Central', 15, 8, 9],
  ['VAN', 'Pacific', 16, 8, 10],
]);
const NHL = [...NHL_EAST, ...NHL_WEST];

// The NBA's final 2025-26 East, in the source's own order.
const NBA_EAST = (
  [
    ['DET', 1],
    ['ATL', 6],
    ['BOS', 2],
    ['PHI', 7],
    ['ORL', 8],
    ['TOR', 5],
    ['CLE', 4],
    ['NY', 3],
    ['MIA', 10],
    ['CHA', 9],
    ['WSH', 15],
    ['IND', 14],
    ['BKN', 13],
    ['CHI', 12],
    ['MIL', 11],
  ] as const
).map(([abbrev, conferenceRank]) => row(abbrev, { conferenceRank }));
const NBA = [...NBA_EAST, row('OKC', { conference: 'WEST' })];

const shape = (league: League, conference: 'EAST' | 'WEST', teams: StandingRow[]) =>
  standingsGroups(league, conference, teams).map(({ title, rows, cuts }) => ({
    title,
    teams: rows.map((r) => r.team.abbrev).join(' '),
    cuts,
  }));

const standing = (wins: number, losses: number, otLosses: number | null = null): GameStanding => ({
  ...record(wins, losses, otLosses),
  place: null,
});

// Warriors at Mavericks; a side's standing may be null or absent.
const game = (away?: GameStanding | null, home?: GameStanding | null): GameSummary => ({
  id: 'nba-1',
  league: 'NBA',
  seasonType: 'REG',
  gameDate: '2026-03-23',
  startTimeUtc: '2026-03-24T00:00:00Z',
  status: 'SCHEDULED',
  endedIn: null,
  away: { abbrev: 'GS', score: null, standing: away },
  home: { abbrev: 'DAL', score: null, standing: home },
});

describe('recordText', () => {
  it.each([
    [record(23, 12, 9), '23-12-9'],
    [record(32, 35), '32-35'],
    [record(0, 0, 0), '0-0-0'],
    [record(0, 0), '0-0'],
  ])('%o is %s', (r, text) => {
    expect(recordText(r)).toBe(text);
  });
});

describe('spokenRecord', () => {
  it.each([
    [record(23, 12, 9), '23 wins, 12 losses, 9 overtime losses'],
    [record(1, 1, 1), '1 win, 1 loss, 1 overtime loss'],
    [record(32, 35), '32 wins, 35 losses'],
    [record(0, 0, 0), '0 wins, 0 losses, 0 overtime losses'],
  ])('%o is %s', (r, text) => {
    expect(spokenRecord(r)).toBe(text);
  });
});

describe('placeText', () => {
  it.each([
    ['EAST', 1, '1st in East'],
    ['EAST', 2, '2nd in East'],
    ['EAST', 3, '3rd in East'],
    ['EAST', 4, '4th in East'],
    ['EAST', 11, '11th in East'],
    ['EAST', 12, '12th in East'],
    ['EAST', 13, '13th in East'],
    ['WEST', 15, '15th in West'],
  ] as const)('%s %i is %s', (conference, rank, text) => {
    expect(placeText({ conference, rank })).toBe(text);
  });
});

describe('rowPlace', () => {
  const at = (over: Partial<StandingRow>) => row('PIT', { conferenceRank: 6, ...over });

  it('counts the NHL by division, the NBA by conference', () => {
    expect(rowPlace('NHL', at({ division: 'Metropolitan', divisionRank: 2 }))).toBe(
      '2nd in Metropolitan',
    );
    expect(rowPlace('NBA', at({ conference: 'WEST' }))).toBe('6th in West');
  });

  it('falls back to the conference for an NHL team without a division place', () => {
    expect(rowPlace('NHL', at({ division: 'Metropolitan' }))).toBe('6th in East');
  });
});

describe('gamePlace', () => {
  const placed: GameStanding = {
    ...record(32, 35),
    place: { conference: 'WEST', rank: 10 },
  };

  it('shows the conference place in the NBA alone', () => {
    expect(gamePlace('NBA', placed)).toBe('10th in West');
    expect(gamePlace('NHL', placed)).toBeNull();
  });

  it.each([[null], [undefined], [standing(1, 0)]])('is null without a place: %o', (s) => {
    expect(gamePlace('NBA', s)).toBeNull();
  });
});

describe('teamLinkLabel', () => {
  const pit = (standing?: GameStanding | null) => ({ abbrev: 'PIT', score: 3, standing });

  it('says an NBA team’s place too', () => {
    const s: GameStanding = { ...record(32, 35), place: { conference: 'WEST', rank: 10 } };
    expect(teamLinkLabel('NBA', { abbrev: 'GS', score: 1, standing: s })).toBe(
      'Golden State Warriors, 32 wins, 35 losses, 10th in West, open team',
    );
  });

  it.each<[string, GameStanding | null | undefined, string]>([
    [
      'the record, without the NHL’s conference place',
      { ...record(23, 12, 9), place: { conference: 'EAST', rank: 2 } },
      'Pittsburgh Penguins, 23 wins, 12 losses, 9 overtime losses, open team',
    ],
    [
      'a record alone',
      standing(0, 0, 0),
      'Pittsburgh Penguins, 0 wins, 0 losses, 0 overtime losses, open team',
    ],
    ['no known record', null, 'Pittsburgh Penguins, open team'],
    ['an answer without records', undefined, 'Pittsburgh Penguins, open team'],
  ])('%s', (_, s, label) => {
    expect(teamLinkLabel('NHL', pit(s))).toBe(label);
  });
});

describe('shownStanding', () => {
  const place = { conference: 'WEST', rank: 10 } as const;
  const ended = (
    over: Partial<GameSummary>,
    [away, home]: [number, number],
    records: [GameStanding | null, GameStanding | null] = [
      { ...record(32, 35), place },
      { ...record(23, 47), place },
    ],
  ): GameSummary => ({
    ...game(),
    status: 'FINAL',
    endedIn: 'REG',
    ...over,
    away: { abbrev: 'GS', score: away, standing: records[0] },
    home: { abbrev: 'DAL', score: home, standing: records[1] },
  });

  it('counts a final, and drops the place from before it', () => {
    const g = ended({}, [137, 131]);
    expect(shownStanding(g, 'away')).toEqual({ ...record(33, 35), place: null });
    expect(shownStanding(g, 'home')).toEqual({ ...record(23, 48), place: null });
  });

  it.each([
    ['REG', record(18, 22, 7)],
    ['OT', record(18, 21, 8)],
    ['SO', record(18, 21, 8)],
  ] as const)('counts an NHL loss in %s', (endedIn, after) => {
    const g = ended({ league: 'NHL', endedIn }, [2, 3], [standing(18, 21, 7), standing(23, 14, 9)]);
    expect(shownStanding(g, 'away')).toEqual({ ...after, place: null });
    expect(shownStanding(g, 'home')).toEqual({ ...record(24, 14, 9), place: null });
  });

  it('counts an NBA overtime loss as a loss', () => {
    expect(shownStanding(ended({ endedIn: 'OT' }, [137, 131]), 'home')).toMatchObject(
      record(23, 48),
    );
  });

  it('is null for a playoff game, whose line is its series', () => {
    expect(shownStanding(ended({ seasonType: 'POST' }, [137, 131]), 'away')).toBeNull();
  });

  it.each<[string, Partial<GameSummary>]>([['a live game', { status: 'LIVE', endedIn: null }]])(
    'leaves %s as it was',
    (_, over) => {
      expect(shownStanding(ended(over, [137, 131]), 'away')).toEqual({ ...record(32, 35), place });
    },
  );

  it('is null when the record isn’t known', () => {
    expect(shownStanding(ended({}, [137, 131], [null, null]), 'away')).toBeNull();
  });
});

describe('spokenRecords', () => {
  const both = game(standing(32, 35), standing(23, 47));

  it('names the teams and spells the records out, in the order asked', () => {
    expect(spokenRecords(both)).toBe(
      'Golden State Warriors 32 wins, 35 losses, Dallas Mavericks 23 wins, 47 losses',
    );
    expect(spokenRecords(both, 'home')).toBe(
      'Dallas Mavericks 23 wins, 47 losses, Golden State Warriors 32 wins, 35 losses',
    );
  });

  it('is null when no record is known', () => {
    expect(spokenRecords(game(null))).toBeNull();
  });
});

describe('standingsGroups', () => {
  it('NHL East: each division’s top three, then the wild cards cut after the 2nd', () => {
    expect(shape('NHL', 'EAST', NHL)).toEqual([
      { title: 'Atlantic', teams: 'BUF TBL MTL', cuts: [] },
      { title: 'Metropolitan', teams: 'CAR PIT CBJ', cuts: [] },
      { title: 'Wild card', teams: 'BOS NYI DET OTT PHI WSH NJD FLA TOR NYR', cuts: [2] },
    ]);
  });

  it('NHL West', () => {
    expect(shape('NHL', 'WEST', NHL)).toEqual([
      { title: 'Central', teams: 'COL DAL MIN', cuts: [] },
      { title: 'Pacific', teams: 'ANA VGK EDM', cuts: [] },
      { title: 'Wild card', teams: 'UTA NSH LAK SEA SJS WPG STL CGY CHI VAN', cuts: [2] },
    ]);
  });

  it('NBA East: one list cut after the 6th and the 10th', () => {
    expect(shape('NBA', 'EAST', NBA)).toEqual([
      {
        title: null,
        teams: 'DET BOS NY CLE TOR ATL PHI ORL CHA MIA MIL CHI BKN IND WSH',
        cuts: [6, 10],
      },
    ]);
  });

  it('teams outside the top three without a wild-card rank close that list by conference rank', () => {
    const teams = NHL_EAST.map((r) =>
      ['BOS', 'NYI'].includes(r.team.abbrev) ? { ...r, wildcardRank: null } : r,
    ).reverse();
    const groups = shape('NHL', 'EAST', teams);
    expect(groups[2]?.teams).toBe('DET OTT PHI WSH NJD FLA TOR NYR BOS NYI');
    const listed = groups.flatMap((g) => g.teams.split(' '));
    expect(listed.sort()).toEqual(NHL_EAST.map((r) => r.team.abbrev).sort());
  });

  it('draws no cut at or past the end of a short list', () => {
    const short = NHL_EAST.filter((r) => (r.wildcardRank ?? 0) <= 2);
    expect(shape('NHL', 'EAST', short)[2]).toEqual({
      title: 'Wild card',
      teams: 'BOS NYI',
      cuts: [],
    });
  });

  it.each(['NHL', 'NBA'] as const)('an empty %s table has no groups', (league) => {
    expect(standingsGroups(league, 'EAST', [])).toEqual([]);
  });
});

describe('playoffNote', () => {
  it.each([
    ['NHL', 'The top 3 in each division and two wild cards make the playoffs.'],
    ['NBA', 'The top 6 make the playoffs, 7th to 10th the play-in.'],
  ] as const)('%s', (league, note) => {
    expect(playoffNote(league)).toBe(note);
  });
});

const BUF = row('BUF', {
  division: 'Atlantic',
  conferenceRank: 2,
  divisionRank: 1,
  gamesPlayed: 71,
  ...record(44, 20, 7),
  points: 95,
  winPct: 0.619718,
  lastTen: record(8, 1, 1),
});
const DET = row('DET', {
  gamesPlayed: 82,
  ...record(60, 22),
  winPct: 0.73170733,
  gamesBehind: 0,
  lastTen: record(8, 2),
});
const ATL = row('ATL', {
  conferenceRank: 6,
  gamesPlayed: 82,
  ...record(46, 36),
  winPct: 0.5609756,
  gamesBehind: 14,
  lastTen: record(6, 4),
});

describe('standingsColumns', () => {
  // Wins and losses each in a column of their own, so two teams' stand one over the other.
  it.each([
    ['NHL', ['GP', 'W', 'L', 'OTL', 'PTS', 'L10'], 'PTS'],
    ['NBA', ['W', 'L', 'PCT', 'GB', 'L10'], 'W'],
  ] as const)('%s has its columns, the headline one strong', (league, labels, headline) => {
    const cols = standingsColumns(league);
    expect(cols.map((c) => c.label)).toEqual(labels);
    expect(cols.filter((c) => c.strong).map((c) => c.label)).toEqual([headline]);
  });

  it('keeps the NHL’s counts narrow and gives its three-part last ten a wide column', () => {
    expect(standingsColumns('NHL').map((c) => c.wide)).toEqual([
      'two',
      'two',
      'two',
      'three',
      'three',
      true,
    ]);
  });

  it('gives the NBA percentage and its two-part last ten a mid width', () => {
    expect(standingsColumns('NBA').map((c) => c.wide)).toEqual([
      'three',
      'three',
      'mid',
      false,
      'mid',
    ]);
  });
});

describe('standingValues', () => {
  it('NHL', () => {
    expect(standingValues('NHL', BUF)).toEqual(['71', '44', '20', '7', '95', '8-1-1']);
  });

  it('NBA, with a dash for the leader’s games behind', () => {
    expect(standingValues('NBA', DET)).toEqual(['60', '22', '.732', '–', '8-2']);
  });

  it.each([
    [14, '14'],
    [3.5, '3.5'],
    [null, '–'],
  ])('%s games behind is %s', (gamesBehind, text) => {
    expect(standingValues('NBA', { ...ATL, gamesBehind })[3]).toBe(text);
  });

  it('a missing last ten is a dash', () => {
    expect(standingValues('NHL', { ...BUF, lastTen: null })[5]).toBe('–');
    expect(standingValues('NBA', { ...DET, lastTen: null })[4]).toBe('–');
  });

  it('a dash for overtime losses the source leaves out', () => {
    expect(standingValues('NHL', { ...BUF, otLosses: null })[3]).toBe('–');
  });

  it('a perfect win percentage keeps its 1', () => {
    expect(standingValues('NBA', { ...DET, winPct: 1 })[2]).toBe('1.000');
  });
});

describe('standingLabel', () => {
  it('NHL: team, place, games, record, points and last ten', () => {
    expect(standingLabel('NHL', BUF)).toBe(
      'Buffalo Sabres, 1st in Atlantic, 71 games played, 44 wins, 20 losses, 7 overtime losses, 95 points, last 10: 8 wins, 1 loss, 1 overtime loss',
    );
  });

  it.each([
    [2, '4th in Metropolitan, 2nd wild card, '],
    [3, '4th in Metropolitan, 3rd in the wild-card race, '],
  ])('NHL: says where a team stands for the wild cards: %i', (wildcardRank, text) => {
    const r = { ...BUF, division: 'Metropolitan', divisionRank: 4, wildcardRank };
    expect(standingLabel('NHL', r)).toContain(text);
  });

  it('NBA: team, place, record, win percentage, games behind and last ten', () => {
    expect(standingLabel('NBA', ATL)).toBe(
      'Atlanta Hawks, 6th in East, 46 wins, 36 losses, win percentage .561, 14 games behind, last 10: 6 wins, 4 losses',
    );
  });

  it('leaves out what is a dash on screen', () => {
    expect(standingLabel('NBA', { ...DET, lastTen: null })).toBe(
      'Detroit Pistons, 1st in East, 60 wins, 22 losses, win percentage .732',
    );
  });
});

describe('isLastSeason', () => {
  it.each([
    ['2026-10-01', true],
    ['2026-06-20', false],
  ])('2025-26 seen on %s: %s', (today, last) => {
    expect(isLastSeason('2025-26', today)).toBe(last);
  });
});

describe('standingsParams', () => {
  it('opens on the first league that is on, with no team', () => {
    expect(standingsParams({}, ['NBA', 'NHL'])).toEqual({
      league: 'NHL',
      team: null,
    });
    expect(standingsParams({}, ['NBA']).league).toBe('NBA');
  });

  it('keeps valid parameters, even for a league that is off', () => {
    const raw = { league: 'NBA', team: 'nba-9' };
    expect(standingsParams(raw, ['NHL'])).toEqual(raw);
  });

  it.each([[{ league: 'xyz', team: 'abc' }], [{ league: ['NBA'], team: ['nba-9'] }]])(
    'falls back from %o',
    (raw) => {
      expect(standingsParams(raw, ['NBA', 'NHL'])).toEqual({
        league: 'NHL',
        team: null,
      });
    },
  );
});

describe('standingsFit', () => {
  // Window width in dp, font scale. Short of room, the last ten goes before the names do.
  it.each<[League, number, number, ReturnType<typeof standingsFit>]>([
    ['NHL', 412, 1, 'all'],
    ['NBA', 412, 1, 'all'],
    ['NHL', 393, 1, 'all'],
    ['NBA', 393, 1, 'all'],
    ['NHL', 384, 1, 'names'],
    ['NHL', 360, 1, 'names'],
    ['NBA', 360, 1, 'names'],
    ['NHL', 412, 1.3, 'names'],
    ['NBA', 412, 1.15, 'names'],
    ['NBA', 412, 1.3, 'codes'],
    ['NHL', 320, 1, 'codes'],
    ['NBA', 320, 1, 'codes'],
    ['NHL', 360, 1.3, 'codes'],
    ['NBA', 1280, 1.3, 'all'],
    // The content column stops at 600 dp, however wide the window.
    ['NBA', 1280, 2.2, 'codes'],
    // A small font leaves the columns as wide as at 1.
    ['NBA', 330, 0.85, 'codes'],
  ])('%s in a %s dp window at font scale %s: %s', (league, width, scale, fit) => {
    expect(standingsFit(league, width, scale)).toBe(fit);
  });

  it('without the last ten, columns and values both end one sooner', () => {
    expect(standingsColumns('NHL', false).at(-1)?.label).toBe('PTS');
    expect(standingValues('NHL', BUF, false)).toEqual(['71', '44', '20', '7', '95']);
  });
});

describe('revealOffset', () => {
  it.each<[string, number, number, number, number | null]>([
    ['on screen as it opens', 200, 0, 800, null],
    ['ending on the bottom edge', 752, 0, 800, null],
    ['on screen after a scroll', 900, 200, 800, null],
    ['past the bottom edge', 900, 0, 800, 524],
    ['cut by the bottom edge', 753, 0, 800, 377],
    ['above the top edge', 100, 400, 800, 0],
  ])('a row %s', (_, y, scrolled, height, expected) => {
    expect(revealOffset({ y, height: 48 }, { y: scrolled, height })).toBe(expected);
  });
});
