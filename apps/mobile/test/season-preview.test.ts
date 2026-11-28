import type { PlayerResponse, SeasonStatsEntry } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { LAST_GAMES_MAX } from '../src/lib/search-line';
import {
  cardPreviews,
  type Preview,
  previewIds,
  previewState,
  seasonPreview,
} from '../src/lib/season-preview';

const skater: SeasonStatsEntry = {
  kind: 'hockey_skater',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: {
    gamesPlayed: 72,
    goals: 29,
    assists: 36,
    points: 65,
    plusMinus: -3,
    shots: 210,
    pim: 20,
    powerPlayGoals: 9,
    toiPerGameSeconds: 1112.4,
  },
};
const goalie: SeasonStatsEntry = {
  kind: 'hockey_goalie',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: {
    gamesPlayed: 40,
    gamesStarted: 38,
    wins: 19,
    losses: 15,
    otLosses: 4,
    saves: 1000,
    shotsAgainst: 1126,
    goalsAgainst: 126,
    goalsAgainstAverage: 3.068,
    shutouts: 2,
    toiSeconds: 140000,
    savePct: 0.8881,
  },
};
const basketball: SeasonStatsEntry = {
  kind: 'basketball_player',
  season: '2025-26',
  seasonType: 'REG',
  basis: 'totals',
  stats: {
    gamesPlayed: 50,
    minutes: 1600,
    points: 1003,
    rebounds: 360,
    assists: 140,
    turnovers: 80,
    steals: 30,
    blocks: 90,
    fouls: 120,
    fgMade: 350,
    fgAttempted: 772,
    threeMade: 110,
    threeAttempted: 300,
    ftMade: 190,
    ftAttempted: 230,
    fgPct: 0.4531,
    threePct: 0.3667,
    ftPct: 0.826,
  },
};

const pairs = (p: ReturnType<typeof seasonPreview>) => p?.cells.map((c) => [c.label, c.value]);

describe('seasonPreview', () => {
  it("a skater: G, A, PTS and signed +/- under the season's games", () => {
    const p = seasonPreview([skater]);
    expect(p?.caption).toBe('Regular season 2025–26 · 72 games');
    expect(p?.kind).toBe('hockey_skater');
    expect(pairs(p)).toEqual([
      ['G', '29'],
      ['A', '36'],
      ['PTS', '65'],
      ['+/−', '−3'],
    ]);
  });

  it('a goalie: W, GAA, SV% and SO as the season grid writes them', () => {
    const p = seasonPreview([goalie]);
    expect(p?.caption).toBe('Regular season 2025–26 · 40 games');
    expect(pairs(p)).toEqual([
      ['W', '19'],
      ['GAA', '3.07'],
      ['SV%', '.888'],
      ['SO', '2'],
    ]);
  });

  it('basketball: points, rebounds, assists and minutes per game', () => {
    expect(pairs(seasonPreview([basketball]))).toEqual([
      ['PTS', '20.1'],
      ['REB', '7.2'],
      ['AST', '2.8'],
      ['MIN', '32.0'],
    ]);
  });

  // Words where you read: the caption counts games, as the season grid's tiles do.
  it('one game is one game', () => {
    const p = seasonPreview([{ ...goalie, stats: { ...goalie.stats, gamesPlayed: 1 } }]);
    expect(p?.caption).toBe('Regular season 2025–26 · 1 game');
  });

  it("the label says the season grid's tiles, after its heading", () => {
    expect(seasonPreview([skater])?.label).toBe(
      'Regular season 2025–26, 72 GP, 29 G, 36 A, 65 PTS, −3 +/−',
    );
  });

  it('the newest regular season, whatever order the entries come in', () => {
    const older = { ...skater, season: '2024-25', stats: { ...skater.stats, goals: 11 } };
    const playoffs = { ...skater, season: '2026-27', seasonType: 'POST' } as const;
    const p = seasonPreview([older, playoffs, skater]);
    expect(p?.caption).toBe('Regular season 2025–26 · 72 games');
    expect(pairs(p)?.[0]).toEqual(['G', '29']);
  });

  it.each<[string, SeasonStatsEntry[]]>([
    ['no season entry', []],
    ['only playoffs', [{ ...skater, seasonType: 'POST' }]],
    ['a regular season without games', [{ ...skater, stats: { ...skater.stats, gamesPlayed: 0 } }]],
  ])('nothing for %s: the row keeps only the name', (_, seasons) => {
    expect(seasonPreview(seasons)).toBeNull();
  });
});

describe('previewIds', () => {
  const row = (id: number, type = 'upcoming') => ({ type, player: { id: `nhl-${id}` as const } });
  const rows = (n: number) => Array.from({ length: n }, (_, i) => row(i));

  it("asks for the upcoming rows of scheduled games, not other rows or a postponed game's", () => {
    expect(
      previewIds([
        { status: 'SCHEDULED', rows: [row(1), row(2, 'dnp')] },
        { status: 'POSTPONED', rows: [row(5)] },
        { status: 'FINAL', rows: [row(6, 'line')] },
      ]),
    ).toEqual(['nhl-1']);
  });

  it("not a live game's: under its score a season's numbers would read as tonight's", () => {
    expect(
      previewIds([
        { status: 'SCHEDULED', rows: [row(1)] },
        { status: 'LIVE', rows: [row(3), row(4, 'line')] },
      ]),
    ).toEqual(['nhl-1']);
  });

  it(`asks for up to ${LAST_GAMES_MAX} players`, () => {
    expect(previewIds([{ status: 'SCHEDULED', rows: rows(LAST_GAMES_MAX) }])).toHaveLength(
      LAST_GAMES_MAX,
    );
  });

  it('asks for none past that, counted over the whole day', () => {
    expect(
      previewIds([
        { status: 'SCHEDULED', rows: rows(LAST_GAMES_MAX) },
        { status: 'SCHEDULED', rows: [row(99)] },
      ]),
    ).toEqual([]);
  });
});

describe('previewState', () => {
  const player = { seasonStats: [goalie] } as PlayerResponse;

  it.each([
    ['placeholders while the first fetch runs', 'fetching', 'loading'],
    ['nothing while offline (paused)', 'paused', null],
    ['nothing after an error or when not asked for', 'idle', null],
  ] as const)('%s', (_, fetchStatus, state) => {
    expect(previewState({ data: undefined, fetchStatus })).toBe(state);
  });

  it.each(['idle', 'fetching'] as const)(
    "loaded without a season (%s): 'none', so the row says so instead of showing nothing",
    (fetchStatus) => {
      expect(previewState({ data: { seasonStats: [] }, fetchStatus })).toBe('none');
    },
  );

  it('the season once loaded, also while a refetch runs', () => {
    expect(previewState({ data: player, fetchStatus: 'fetching' })).toMatchObject({
      caption: 'Regular season 2025–26 · 40 games',
    });
  });
});

describe('cardPreviews', () => {
  const rust = seasonPreview([skater]);
  const silovs = seasonPreview([goalie]);
  const captions = (ps: Preview[]) => ps.map((p) => (typeof p === 'object' && p ? p.caption : p));

  it("in October, last season's numbers say so, and a second row of that season only its games", () => {
    const ps = cardPreviews('2026-10-16', [rust, silovs]);
    expect(captions(ps)).toEqual(['Last season · 72 games', '40 games']);
  });

  it("each row's label still names the season, as the screen reader reads one row at a time", () => {
    const ps = cardPreviews('2026-10-16', [rust, silovs]);
    expect(ps.map((p) => (typeof p === 'object' && p ? p.label : p))).toEqual([
      'Last season, 72 GP, 29 G, 36 A, 65 PTS, −3 +/−',
      'Last season, 40 GP, 19 W, 3.07 GAA, .888 SV%, 2 SO',
    ]);
  });

  it.each([
    ['the season the game is in', '2026-03-16'],
    ['a game in June, still that season', '2026-06-10'],
    ['a season two back, not last season', '2027-10-10'],
  ])('%s: the heading in full', (_, gameDate) => {
    expect(captions(cardPreviews(gameDate, [rust]))).toEqual(['Regular season 2025–26 · 72 games']);
  });

  it('a row of another season gets its own heading', () => {
    const current = seasonPreview([{ ...skater, season: '2026-27' }]);
    expect(captions(cardPreviews('2026-10-16', [rust, current, silovs]))).toEqual([
      'Last season · 72 games',
      'Regular season 2026–27 · 72 games',
      '40 games',
    ]);
  });

  it("loading, seasonless and missing previews stay as they are and don't take the heading", () => {
    expect(captions(cardPreviews('2026-10-16', ['loading', 'none', null, silovs]))).toEqual([
      'loading',
      'none',
      null,
      'Last season · 40 games',
    ]);
  });
});
