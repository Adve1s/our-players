import {
  type BoxScoreRow,
  type DayGameResponse,
  dayResponseSchema,
  errorResponseSchema,
  gameResponseSchema,
  type PlayerRow,
} from '@our-players/shared';
import { asc, DrizzleQueryError, eq, sql } from 'drizzle-orm';
import { HTTPException } from 'hono/http-exception';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { createApp } from '../src/api/app';
import { loadGameSummaries } from '../src/api/game-summary';
import type { DbHandle } from '../src/db/client';
import { upsertGames } from '../src/db/games';
import { games, players, statLines } from '../src/db/schema';
import { upsertTeams } from '../src/db/teams';
import { createLogger } from '../src/jobs/runner';
import {
  FREE_AGENT,
  GIRGENSONS,
  LEONS,
  MERZLIKINS,
  PORZINGIS,
  RUST,
  SILOVS,
  seedApiDb,
  seedMixedNight,
  seedStandings,
} from './api-seed';
import { createTestDb } from './db';
import { cbj, nhlGame, nyi } from './db-data';

const CACHE = 'public, max-age=0, s-maxage=60';

let handle: DbHandle;

beforeAll(async () => {
  handle = await seedApiDb();
}, 60_000);

afterAll(() => handle.close());

function setup(db = handle.db) {
  const lines: string[] = [];
  const app = createApp({
    db,
    now: () => new Date('2026-10-18T12:00:00Z'),
    log: createLogger((_, line) => lines.push(line)),
  });
  // AC1: every response is checked against the shared contract.
  async function get<S extends z.ZodType>(path: string, status: number, schema: S) {
    const res = await app.request(path);
    expect(res.status).toBe(status);
    return { body: schema.parse(await res.json()) as z.output<S>, res };
  }
  return { app, get, lines };
}

const day = async (query: string) =>
  (await setup().get(`/v1/days/${query}`, 200, dayResponseSchema)).body;

const game = (games: DayGameResponse[], id: string) => {
  const g = games.find((x) => x.id === id);
  if (!g) throw new Error(`no game ${id}`);
  return g;
};

const row = (rows: PlayerRow[], playerId: string) => rows.find((r) => r.player.id === playerId);

describe('shirt numbers', () => {
  it('sends each row’s jersey on a day and in a game', async () => {
    const { get } = setup();
    const { body: day } = await get('/v1/days/2026-01-17?countries=LVA', 200, dayResponseSchema);
    const rows = day.games.flatMap((g) => g.rows.map((r) => r.player));
    expect(rows.find((p) => p.id === MERZLIKINS)?.jersey).toBe('90');
    const game = day.games.find((g) => g.rows.some((r) => r.player.id === MERZLIKINS));
    const { body } = await get(`/v1/games/${game?.id}`, 200, gameResponseSchema);
    expect(body.rows.find((r) => r.player.id === MERZLIKINS)?.player.jersey).toBe('90');
  });
});

describe('GET /v1/days/:gameDate', () => {
  describe('2026-01-17 (one NHL game)', () => {
    it('countries=LVA shows the CBJ–PIT game with its score and the Latvian rows, away team first', async () => {
      const { games } = await day('2026-01-17?countries=LVA');

      expect(games.map((g) => g.id)).toEqual(['nhl-2025020760']);
      const g = game(games, 'nhl-2025020760');
      expect(g.away).toEqual({ abbrev: 'CBJ', score: 4, id: 'nhl-29', standing: null });
      expect(g.home).toEqual({ abbrev: 'PIT', score: 3, id: 'nhl-5', standing: null });
      expect(g.rows.map((r) => r.player.id)).toEqual([MERZLIKINS, GIRGENSONS, SILOVS]);
    });

    it('Merzlikins has an away goalie line: 30 saves on 33 shots, a win', async () => {
      const { games } = await day('2026-01-17?countries=LVA');

      const r = row(game(games, 'nhl-2025020760').rows, MERZLIKINS);
      expect(r?.type).toBe('line');
      expect(r?.side).toBe('away');
      if (r?.type !== 'line' || r.line.kind !== 'hockey_goalie')
        throw new Error('not a goalie line');
      expect(r.line.stats.saves).toBe(30);
      expect(r.line.stats.shotsAgainst).toBe(33);
      expect(r.line.stats.decision).toBe('W');
    });

    it('Silovs has a home goalie line: 23 saves, an overtime loss', async () => {
      const { games } = await day('2026-01-17?countries=LVA');

      const r = row(game(games, 'nhl-2025020760').rows, SILOVS);
      expect(r?.type).toBe('line');
      expect(r?.side).toBe('home');
      if (r?.type !== 'line' || r.line.kind !== 'hockey_goalie')
        throw new Error('not a goalie line');
      expect(r.line.stats.saves).toBe(23);
      expect(r.line.stats.decision).toBe('OTL');
    });

    it('hide removes a player of a followed country', async () => {
      const { games } = await day('2026-01-17?countries=LVA&hide=nhl-8478007');

      expect(row(game(games, 'nhl-2025020760').rows, MERZLIKINS)).toBeUndefined();
    });

    it('fav adds a player of another country', async () => {
      const { games } = await day('2026-01-17?countries=LVA&fav=nhl-8475810');

      const r = row(game(games, 'nhl-2025020760').rows, RUST);
      expect(r?.side).toBe('home');
      expect(r?.player.nationality).toBe('USA');
      if (r?.type !== 'line') throw new Error('not a line');
      expect(r.line.kind).toBe('hockey_skater');
    });

    it('an unknown but well-formed favorite ID is ignored', async () => {
      const { games } = await day('2026-01-17?fav=nhl-1');

      expect(game(games, 'nhl-2025020760').rows).toEqual([]);
    });

    it('a player not in the lineup gets a not-in-lineup row, and a player without a team gets none', async () => {
      const { games } = await day('2026-01-17?countries=LVA');

      const r = row(game(games, 'nhl-2025020760').rows, GIRGENSONS);
      expect(r?.type).toBe('not-in-lineup');
      expect(r?.side).toBe('away');
      expect(games.flatMap((g) => g.rows).some((x) => x.player.id === FREE_AGENT)).toBe(false);
    });

    it('a deselected league leaves no games, and prev/next skip its dates', async () => {
      const body = await day('2026-01-17?leagues=NBA&fav=nhl-8475810');

      expect(body.games).toEqual([]);
      expect(body.prevGameDate).toBeNull();
      expect(body.nextGameDate).toBe('2026-03-16');
    });
  });

  describe('2026-03-16 (eight NBA games)', () => {
    it('leagues=NBA keeps only NBA games and still shows Porziņģis', async () => {
      const { games } = await day('2026-03-16?leagues=NBA&countries=LVA&fav=nhl-8475810');

      expect(games.every((g) => g.league === 'NBA')).toBe(true);
      expect(games.flatMap((g) => g.rows).some((r) => r.player.id === PORZINGIS)).toBe(true);
    });

    it('the game with a shown player comes first, then the others by start time and ID', async () => {
      const { games } = await day('2026-03-16?countries=LVA');

      expect(games.map((g) => g.id)).toEqual([
        'nba-401810839',
        'nba-401810838',
        'nba-401810840',
        'nba-401810841',
        'nba-401810842',
        'nba-401810843',
        'nba-401810844',
        'nba-401810845',
      ]);
    });

    it('Porziņģis has an away line: 30 points, 5 rebounds, 4 assists in 26 minutes', async () => {
      const { games } = await day('2026-03-16?countries=LVA');

      const r = row(game(games, 'nba-401810839').rows, PORZINGIS);
      expect(r?.type).toBe('line');
      expect(r?.side).toBe('away');
      if (r?.type !== 'line' || r.line.kind !== 'basketball_player') throw new Error('not a line');
      expect(r.line.stats.points).toBe(30);
      expect(r.line.stats.rebounds).toBe(5);
      expect(r.line.stats.assists).toBe(4);
      expect(r.line.stats.minutes).toBe(26);
    });

    it('every other game has no rows', async () => {
      const { games } = await day('2026-03-16?countries=LVA');

      for (const g of games.slice(1)) expect(g.rows).toEqual([]);
    });
  });

  it("a player who did not play gets a dnp row with the coach's reason", async () => {
    const { games } = await day('2026-03-23?fav=nba-4897449');

    const r = row(game(games, 'nba-401810899').rows, LEONS);
    expect(r).toEqual(
      expect.objectContaining({ type: 'dnp', side: 'away', reason: "COACH'S DECISION" }),
    );
  });

  it.each([
    ['2026-03-16', '2026-01-17', '2026-03-23'],
    ['2026-03-16?leagues=NBA', null, '2026-03-23'],
    ['2026-03-17', '2026-03-16', '2026-03-23'],
  ])('prev/next of %s are %s / %s', async (query, prev, next) => {
    const body = await day(query);

    expect(body.prevGameDate).toBe(prev);
    expect(body.nextGameDate).toBe(next);
  });

  it('a date without games answers 200 with no games', async () => {
    expect((await day('2026-03-17')).games).toEqual([]);
  });

  it('the next game date after 2026-03-23 is the NHL schedule day 2026-03-24', async () => {
    expect((await day('2026-03-23')).nextGameDate).toBe('2026-03-24');
  });
});

describe('GET /v1/games/:gameId', () => {
  // Its own DB: the 2026-03-16 NHL games would change the /v1/days tests' night.
  let mixed: DbHandle;

  beforeAll(async () => {
    mixed = await seedApiDb();
    await seedMixedNight(mixed);
  }, 60_000);

  afterAll(() => mixed.close());

  const gameAt = async (path: string) =>
    (await setup(mixed.db).get(`/v1/games/${path}`, 200, gameResponseSchema)).body;

  const CBJ_PIT = 'nhl-2025020760';
  const GS_DAL = 'nba-401810899';

  const storedLines = async (gameId: string) =>
    (
      await mixed.db
        .select({ player: players.publicId })
        .from(statLines)
        .innerJoin(games, eq(games.id, statLines.gameId))
        .innerJoin(players, eq(players.id, statLines.playerId))
        .where(eq(games.publicId, gameId))
    ).map((r) => r.player);

  // rank()'s order, restated: played skaters and basketball players by points, goalies, DNP, not in lineup, upcoming.
  const rankKey = (r: BoxScoreRow): [number, number] => {
    if (r.type === 'dnp') return [2, 0];
    if (r.type === 'not-in-lineup') return [3, 0];
    if (r.type === 'upcoming') return [4, 0];
    return r.line.kind === 'hockey_goalie' ? [1, 0] : [0, -r.line.stats.points];
  };

  it("CBJ@PIT (nhl-2025020760) returns every stored line of both teams plus Girgensons' not-in-lineup row", async () => {
    const g = await gameAt(`${CBJ_PIT}?countries=LVA`);

    const played = g.rows.filter((r) => r.type === 'line' || r.type === 'dnp');
    const stored = await storedLines(CBJ_PIT);
    expect(stored.length).toBeGreaterThan(30);
    expect(played.map((r) => r.player.id).sort()).toEqual(stored.sort());
    const other = g.rows.filter((r) => r.type !== 'line' && r.type !== 'dnp');
    expect(other.map((r) => ({ type: r.type, id: r.player.id, side: r.side }))).toEqual([
      { type: 'not-in-lineup', id: GIRGENSONS, side: 'away' },
    ]);
  });

  it('shown players come first in their team and are the only ones marked', async () => {
    const g = await gameAt(`${CBJ_PIT}?countries=LVA`);

    const away = g.rows.filter((r) => r.side === 'away');
    const home = g.rows.filter((r) => r.side === 'home');
    expect(g.rows).toEqual([...away, ...home]);
    expect(away.slice(0, 3).map((r) => [r.player.id, r.shown])).toEqual([
      [MERZLIKINS, true],
      [GIRGENSONS, true],
      [expect.any(String), false],
    ]);
    expect(home.slice(0, 2).map((r) => [r.player.id, r.shown])).toEqual([
      [SILOVS, true],
      [expect.any(String), false],
    ]);
    expect(g.rows.filter((r) => r.shown).map((r) => r.player.id)).toEqual([
      MERZLIKINS,
      GIRGENSONS,
      SILOVS,
    ]);
  });

  it.each([CBJ_PIT, GS_DAL])('%s: each group keeps rank() order', async (id) => {
    const g = await gameAt(`${id}?countries=LVA`);

    const groups = (['away', 'home'] as const).flatMap((side) =>
      [true, false].map((shown) => g.rows.filter((r) => r.side === side && r.shown === shown)),
    );
    const ranked = groups.flatMap((rows) =>
      [...rows].sort((a, b) => {
        const [ka, pa] = rankKey(a);
        const [kb, pb] = rankKey(b);
        return ka - kb || pa - pb || a.player.id.localeCompare(b.player.id);
      }),
    );
    expect(g.rows.map((r) => r.player.id)).toEqual(ranked.map((r) => r.player.id));
    expect(new Set(g.rows.map((r) => rankKey(r)[0])).size).toBeGreaterThan(1);
  });

  it('says each row’s position group, so the app can split a hockey box as nhl.com does', async () => {
    const { rows } = await gameAt(`${CBJ_PIT}?countries=LVA`);

    expect(rows.find((r) => r.player.id === MERZLIKINS)?.positionGroup).toBe('goalie');
    // A row without a line has it too.
    expect(rows.find((r) => r.player.id === GIRGENSONS)?.positionGroup).toBe('forward');
    // A side dresses six defensemen and twelve forwards.
    const skaters = rows.filter(
      (r) => r.side === 'away' && r.type === 'line' && r.line.kind === 'hockey_skater',
    );
    const count = (group: string) => skaters.filter((r) => r.positionGroup === group).length;
    expect([count('forward'), count('defense')]).toEqual([12, 6]);
  });

  it('a hidden player who played is listed, unmarked', async () => {
    const g = await gameAt(`${CBJ_PIT}?countries=LVA&hide=nhl-8478007`);

    const r = g.rows.find((x) => x.player.id === MERZLIKINS);
    expect(r?.type).toBe('line');
    expect(r?.shown).toBe(false);
    expect(g.rows.filter((x) => x.side === 'away')[0]?.player.id).toBe(GIRGENSONS);
  });

  it('GS@DAL (nba-401810899) includes DNP lines and marks Porziņģis first in GS', async () => {
    const g = await gameAt(`${GS_DAL}?countries=LVA`);

    expect(g.rows.find((r) => r.player.id === LEONS)).toEqual(
      expect.objectContaining({ type: 'dnp', reason: "COACH'S DECISION" }),
    );
    const [first] = g.rows.filter((r) => r.side === 'away');
    expect(first?.player.id).toBe(PORZINGIS);
    expect(first?.shown).toBe(true);
  });

  it('a game in a deselected league returns the full box score with nobody marked', async () => {
    const g = await gameAt('nba-401810839?countries=LVA&leagues=NHL');

    expect(g.rows).toHaveLength((await storedLines('nba-401810839')).length);
    expect(g.rows.length).toBeGreaterThan(0);
    expect(g.rows.every((r) => !r.shown)).toBe(true);
  });

  it.each([
    ['nhl-2025021067', ['1', '2', '3']],
    ['nhl-2025021064', ['1', '2', '3', 'OT']],
    ['nhl-2025020760', ['1', '2', '3', 'OT', 'SO']],
    ['nba-401810899', ['Q1', 'Q2', 'Q3', 'Q4', 'OT']],
  ])('%s has period labels %j', async (id, periods) => {
    const g = await gameAt(id);

    expect(g.periodScores?.map((p) => p.period)).toEqual(periods);
  });

  it('a schedule-only game has no period scores and no rows', async () => {
    const g = await gameAt('nhl-2025021120');

    expect(g.periodScores).toBeNull();
    expect(g.rows).toEqual([]);
  });

  it('an unknown game answers 404 NOT_FOUND', async () => {
    const { body } = await setup().get('/v1/games/nba-999', 404, errorResponseSchema);

    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.message).not.toContain('no route');
  });
});

describe('team IDs and records from before the game', () => {
  let recorded: DbHandle;

  beforeAll(async () => {
    recorded = await seedApiDb();
    await seedStandings(recorded);
  }, 60_000);

  afterAll(() => recorded.close());

  const CBJ = {
    abbrev: 'CBJ',
    score: 4,
    id: 'nhl-29',
    standing: { wins: 21, losses: 19, otLosses: 7, place: { conference: 'EAST', rank: 15 } },
  };
  const PIT = {
    abbrev: 'PIT',
    score: 3,
    id: 'nhl-5',
    standing: { wins: 22, losses: 14, otLosses: 10, place: { conference: 'EAST', rank: 8 } },
  };

  it('/v1/days gives both teams of a game their ID and record', async () => {
    const { get } = setup(recorded.db);
    const { body } = await get('/v1/days/2026-01-17', 200, dayResponseSchema);

    const g = game(body.games, 'nhl-2025020760');
    expect(g.away).toEqual(CBJ);
    expect(g.home).toEqual(PIT);
  });

  it('/v1/games gives the same', async () => {
    const { get } = setup(recorded.db);
    const { body } = await get('/v1/games/nhl-2025020760', 200, gameResponseSchema);

    expect(body.away).toEqual(CBJ);
    expect(body.home).toEqual(PIT);
  });

  it('an NBA record has no overtime losses and no place', async () => {
    const { get } = setup(recorded.db);
    const { body } = await get('/v1/games/nba-401810839', 200, gameResponseSchema);

    expect(body.away).toMatchObject({
      abbrev: 'GS',
      id: 'nba-9',
      standing: { wins: 32, losses: 35, otLosses: null, place: null },
    });
  });

  it('an unknown record is null, not missing', async () => {
    const { body } = await setup().get('/v1/games/nhl-2025020760', 200, gameResponseSchema);

    expect([body.away.id, body.away.standing]).toEqual(['nhl-29', null]);
    expect([body.home.id, body.home.standing]).toEqual(['nhl-5', null]);
  });

  it('loadGameSummaries filters, orders and limits', async () => {
    const summaries = await loadGameSummaries(recorded.db, {
      where: eq(games.league, 'NHL'),
      orderBy: [asc(games.startTimeUtc), asc(games.publicId)],
      limit: 1,
    });

    expect(summaries.map((s) => [s.id, s.away, s.home])).toEqual([['nhl-2025020760', CBJ, PIT]]);
  });

  it('a stored record the contract rejects answers 500', async () => {
    const drifted = await createTestDb();
    try {
      await upsertTeams(drifted.db, [cbj, nyi]);
      await upsertGames(drifted.db, [nhlGame]);
      await drifted.db.execute(sql`update games set home_standing = '{"wins": "21"}'`);

      const path = `/v1/days/${nhlGame.gameDate}`;
      await setup(drifted.db).get(path, 500, errorResponseSchema);
    } finally {
      await drifted.close();
    }
  });
});

describe('cache header', () => {
  it.each([
    ['/v1/days/2026-03-16', dayResponseSchema],
    ['/v1/games/nba-401810839', gameResponseSchema],
  ])('%s answers with the cache header', async (path, schema) => {
    const { res } = await setup().get(path, 200, schema);

    expect(res.headers.get('cache-control')).toBe(CACHE);
  });

  it('a 400 has no cache header', async () => {
    const { res } = await setup().get('/v1/days/2026-02-30', 400, errorResponseSchema);

    expect(res.headers.get('cache-control')).toBeNull();
  });
});

describe('bad requests', () => {
  const tooMany = Array.from({ length: 201 }, (_, i) => `nhl-${i + 1}`).join(',');

  it.each([
    { label: 'an impossible date', path: '/v1/days/2026-02-30', param: 'gameDate' },
    { label: 'a date without dashes', path: '/v1/days/20260316', param: 'gameDate' },
    { label: 'an unknown country', path: '/v1/days/2026-03-16?countries=XX', param: 'countries' },
    { label: 'no league', path: '/v1/days/2026-03-16?leagues=', param: 'leagues' },
    { label: 'a malformed favorite', path: '/v1/days/2026-03-16?fav=abc', param: 'fav' },
    { label: '201 hidden IDs', path: `/v1/days/2026-03-16?hide=${tooMany}`, param: 'hide' },
    {
      label: 'a repeated parameter',
      path: '/v1/days/2026-03-16?countries=LVA&countries=EST',
      param: 'countries',
    },
    { label: 'a malformed game ID', path: '/v1/games/abc', param: 'gameId' },
  ])('$label answers 400 BAD_REQUEST naming $param', async ({ path, param }) => {
    const { body } = await setup().get(path, 400, errorResponseSchema);

    expect(body.error.code).toBe('BAD_REQUEST');
    expect(body.error.message).toContain(param);
  });

  it('a repeated unknown parameter (a cache-buster) is ignored', async () => {
    await setup().get('/v1/days/2026-01-17?countries=LVA&_=1&_=2', 200, dayResponseSchema);
  });
});

describe('logs', () => {
  it('request logs carry the path but never the preferences', async () => {
    const { get, lines } = setup();
    await get('/v1/days/2026-01-17?countries=LVA&fav=nhl-8475810', 200, dayResponseSchema);
    await get(
      '/v1/days/2026-01-17?countries=LVA&fav=nhl-8475810&leagues=',
      400,
      errorResponseSchema,
    );

    const logged = lines.map((l) => JSON.parse(l) as Record<string, unknown>);
    const requests = logged.filter((l) => l.msg === 'request');
    expect(requests).toHaveLength(2);
    for (const r of requests) expect(r.path).toBe('/v1/days/2026-01-17');
    for (const line of lines) {
      expect(line).not.toContain('?');
      expect(line).not.toContain('LVA');
      expect(line).not.toContain('8475810');
    }
  });

  it('a database failure answers 500 INTERNAL and logs the path without the query', async () => {
    const closed = await createTestDb();
    await closed.close();
    const { get, lines } = setup(closed.db);

    const { body } = await get('/v1/days/2026-01-17?countries=LVA', 500, errorResponseSchema);

    expect(body.error.code).toBe('INTERNAL');
    const failed = lines.filter((l) => l.includes('request failed'));
    expect(failed).toHaveLength(1);
    expect(failed[0]).not.toContain('?');
  });

  describe('a failed query', () => {
    // One database whose players table is gone fails every route below the same way.
    let broken: DbHandle;
    beforeAll(async () => {
      broken = await createTestDb();
      await broken.db.execute(sql`drop table players cascade`);
    });
    afterAll(() => broken.close());

    it.each([
      {
        route: 'search',
        path: '/v1/players/search?q=porzingis&leagues=NBA',
        values: ['porzingis', 'NBA'],
      },
      { route: 'players by ID', path: `/v1/players?ids=${RUST}`, values: [RUST] },
      { route: 'countries', path: '/v1/countries?leagues=NBA', values: ['NBA'] },
    ])('for $route logs its code and SQL but none of its params', async ({ path, values }) => {
      const { get, lines } = setup(broken.db);

      await get(path, 500, errorResponseSchema);

      const logged = lines.map((l) => JSON.parse(l) as Record<string, unknown>);
      expect(logged.find((l) => l.msg === 'request failed')).toMatchObject({
        error: 'DrizzleQueryError',
        code: '42P01',
        query: expect.stringContaining('"players"'),
      });
      for (const line of lines) {
        for (const value of values) expect(line).not.toContain(value);
      }
    });
  });

  it('a driver message quoting a value stays out of the log', async () => {
    const { app, get, lines } = setup();
    app.get('/boom', () => {
      const cause = Object.assign(new Error('invalid input syntax: "LVA"'), { code: '22P02' });
      throw new DrizzleQueryError('select $1', ['LVA'], cause);
    });

    await get('/boom', 500, errorResponseSchema);

    const failed = lines.find((l) => l.includes('request failed'));
    expect(failed).toContain('22P02');
    expect(failed).not.toContain('LVA');
  });

  it('any other error keeps its message in the log', async () => {
    const { app, get, lines } = setup();
    app.get('/boom', () => {
      throw new Error('game nhl-1: not in its own day');
    });

    await get('/boom', 500, errorResponseSchema);

    expect(lines.find((l) => l.includes('request failed'))).toContain(
      'game nhl-1: not in its own day',
    );
  });

  it('an HTTPException other than 400 answers the generic 500 and is logged', async () => {
    const { app, get, lines } = setup();
    app.get('/boom', () => {
      throw new HTTPException(404, { message: 'internal detail' });
    });

    const { body } = await get('/boom', 500, errorResponseSchema);

    expect(body.error).toEqual({ code: 'INTERNAL', message: 'internal error' });
    expect(lines.filter((l) => l.includes('request failed'))).toHaveLength(1);
  });
});
