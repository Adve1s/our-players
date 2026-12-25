import {
  type CountryCode,
  createApiClient,
  errorResponseSchema,
  type Game,
  type League,
  type Player,
  type Prefs,
  type PublicId,
  type SeasonStats,
} from '@our-players/shared';
import { eq, sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/api/app';
import type { DbHandle } from '../src/db/client';
import { upsertGames } from '../src/db/games';
import { upsertPlayers } from '../src/db/players';
import { players } from '../src/db/schema';
import { upsertSeasonStats } from '../src/db/season-stats';
import { upsertStandings } from '../src/db/standings';
import { upsertTeams } from '../src/db/teams';
import { createLogger } from '../src/jobs/runner';
import { RUST, SILOVS, seedApiDb, seedStandings } from './api-seed';
import { createTestDb } from './db';
import {
  cbj,
  celtics,
  girgensons,
  merzlikins,
  NO_OVERRIDES,
  nbaGame,
  nhlGame,
  nyi,
  porzingis,
  sixers,
} from './db-data';

const NOW = '2026-10-18T12:00:00Z';

function setup(db: DbHandle['db'], now = NOW) {
  const app = createApp({ db, now: () => new Date(now), log: createLogger(() => {}) });
  // async: Hono's app.request may return the Response unwrapped.
  return { app, client: createApiClient('http://api.test', async (url) => app.request(url)) };
}

const prefs = (
  p: { leagues?: League[]; countries?: CountryCode[]; hidden?: PublicId[] } = {},
): Prefs => ({
  leagues: new Set(p.leagues ?? ['NHL', 'NBA']),
  countries: new Set(p.countries ?? []),
  favorites: new Set(),
  hidden: new Set(p.hidden ?? []),
});

const LVA = prefs({ countries: ['LVA'] });

describe('GET /v1/teams/:teamId on the recorded data', () => {
  let handle: DbHandle;

  beforeAll(async () => {
    handle = await seedApiDb();
    await seedStandings(handle);
  }, 60_000);

  afterAll(() => handle.close());

  const pit = (p: Prefs) => setup(handle.db).client.team('nhl-5', p);

  it('gives the team, its row in the table and its last games', async () => {
    const body = await pit(LVA);

    expect(body.team).toEqual({ id: 'nhl-5', league: 'NHL', abbrev: 'PIT', name: 'Penguins' });
    expect(body.standing).toMatchObject({
      team: { id: 'nhl-5', abbrev: 'PIT', name: 'Penguins', fullName: 'Pittsburgh Penguins' },
      conferenceRank: 6,
      points: 86,
    });
    expect(body.lastGames.map((g) => g.id)).toEqual([
      'nhl-2025021173',
      'nhl-2025021156',
      'nhl-2025021138',
      'nhl-2025021126',
      'nhl-2025020760',
    ]);
    expect(body.lastGames[4]?.home).toMatchObject({ id: 'nhl-5', standing: { wins: 22 } });
  });

  it('puts the shown Silovs first, then the skaters by points, then the other goalie', async () => {
    const { roster } = await pit(LVA);

    expect(roster).toHaveLength(25);
    expect(roster[0]).toMatchObject({
      id: SILOVS,
      lastName: 'Silovs',
      nationality: 'LVA',
      position: 'G',
      positionGroup: 'goalie',
      jersey: '37',
      shown: true,
      seasonStats: { kind: 'hockey_goalie', seasonType: 'REG', stats: { gamesPlayed: 39 } },
    });
    expect(roster.slice(1, 4).map((p) => p.lastName)).toEqual(['Crosby', 'Karlsson', 'Rust']);
    expect(roster.slice(-2).map((p) => p.lastName)).toEqual(['Johnson', 'Murashov']);
  });

  it('does not mark a player of another country, but gives his season stats', async () => {
    const { roster } = await pit(LVA);

    expect(roster.find((p) => p.id === RUST)).toMatchObject({
      shown: false,
      seasonStats: { kind: 'hockey_skater', season: '2025-26', stats: { points: 65 } },
    });
  });

  it('breaks a tie on points by last name', async () => {
    const { roster } = await pit(LVA);

    const tied = roster.filter(
      (p) => p.seasonStats?.kind === 'hockey_skater' && p.seasonStats.stats.points === 42,
    );
    expect(tied.map((p) => p.lastName)).toEqual(['Chinakhov', 'Novak']);
  });

  it('a hidden player is not marked, and the goalies go by games played', async () => {
    const { roster } = await pit(prefs({ countries: ['LVA'], hidden: [SILOVS] }));

    expect(roster.some((p) => p.shown)).toBe(false);
    expect(roster.slice(-2).map((p) => p.lastName)).toEqual(['Silovs', 'Murashov']);
  });

  it('with the league deselected nobody is marked', async () => {
    const { roster } = await pit(prefs({ countries: ['LVA'], leagues: ['NBA'] }));

    expect(roster).toHaveLength(25);
    expect(roster.some((p) => p.shown)).toBe(false);
  });

  it('answers with the cache header', async () => {
    const res = await setup(handle.db).app.request('/v1/teams/nhl-5');

    expect(res.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=60');
  });

  it.each([
    ['/v1/teams/nhl-999', 404, 'NOT_FOUND'],
    // A real NHL team's number in the other league.
    ['/v1/teams/nba-55', 404, 'NOT_FOUND'],
    ['/v1/teams/5', 400, 'BAD_REQUEST'],
    ['/v1/teams/nhl-5?countries=latvia', 400, 'BAD_REQUEST'],
  ])('%s answers %i %s', async (path, status, code) => {
    const res = await setup(handle.db).app.request(path);

    expect(res.status).toBe(status);
    const { error } = errorResponseSchema.parse(await res.json());
    expect(error.code).toBe(code);
    expect(error.message).not.toContain('no route');
  });
});

describe('GET /v1/teams/:teamId on hand-made data', () => {
  let handle: DbHandle;

  beforeEach(async () => {
    handle = await createTestDb();
    await upsertTeams(handle.db, [cbj, nyi, celtics, sixers]);
  }, 30_000);

  afterEach(() => handle.close());

  const game = (id: string, startTimeUtc: string, over: Partial<Game> = {}): Game => ({
    ...nhlGame,
    publicId: `nhl-${id}`,
    externalId: id,
    startTimeUtc,
    ...over,
  });
  const upcoming = (id: string, startTimeUtc: string, status: Game['status'] = 'SCHEDULED') =>
    game(id, startTimeUtc, {
      status,
      homeScore: null,
      awayScore: null,
      periodScores: null,
      endedIn: null,
    });

  const team = (id = 'nhl-29', now = NOW) => setup(handle.db, now).client.team(id, LVA);

  it('a team without a row in the table, games or players has a null standing', async () => {
    expect(await team()).toEqual({
      team: { id: 'nhl-29', league: 'NHL', abbrev: 'CBJ', name: 'Columbus Blue Jackets' },
      standing: null,
      nextGames: [],
      lastGames: [],
      roster: [],
    });
  });

  it('a standings row still from last season says so', async () => {
    await upsertGames(handle.db, [pre('1', '2026-09-20T23:00:00.000Z')]);
    await upsertStandings(handle.db, 'NHL', [
      {
        season: '2025-26',
        teamExternalId: null,
        teamAbbrev: 'CBJ',
        fullName: 'Columbus Blue Jackets',
        conference: 'EAST',
        division: 'Metropolitan',
        conferenceRank: 9,
        divisionRank: 5,
        wildcardRank: 3,
        gamesPlayed: 82,
        wins: 40,
        losses: 30,
        otLosses: 12,
        points: 92,
        winPct: 0.561,
        gamesBehind: null,
        scoredPerGame: 3.1,
        allowedPerGame: 3,
        lastTen: null,
        streak: null,
        home: null,
        away: null,
      },
    ]);

    const { standing, lastGames } = await team('nhl-29', '2026-09-21T12:00:00Z');

    expect(lastGames.map((g) => g.id)).toEqual(['nhl-1']); // the new season has begun
    expect(standing?.season).toBe('2025-26');
  });

  it('next games: LIVE first, then by start, at most 3', async () => {
    await upsertGames(handle.db, [
      upcoming('4', '2026-10-25T23:00:00.000Z'),
      upcoming('3', '2026-10-22T23:00:00.000Z'),
      // Late to start: earlier than the live game, still after it in the list.
      upcoming('2', '2026-10-18T10:00:00.000Z'),
      upcoming('1', '2026-10-18T11:00:00.000Z', 'LIVE'),
    ]);

    expect((await team()).nextGames.map((g) => g.id)).toEqual(['nhl-1', 'nhl-2', 'nhl-3']);
  });

  it('next games: none postponed, none started over 24 h ago, none of other teams', async () => {
    await upsertTeams(handle.db, [{ ...cbj, externalId: '6', abbrev: 'BOS', name: 'Bruins' }]);
    await upsertGames(handle.db, [
      upcoming('1', '2026-10-17T11:00:00.000Z', 'LIVE'),
      upcoming('2', '2026-10-17T11:00:00.000Z'),
      upcoming('3', '2026-10-19T23:00:00.000Z', 'POSTPONED'),
      { ...upcoming('4', '2026-10-19T23:00:00.000Z'), homeTeamExternalId: '6' },
      upcoming('5', '2026-10-17T12:00:00.000Z', 'LIVE'),
    ]);

    expect((await team()).nextGames.map((g) => g.id)).toEqual(['nhl-5']);
  });

  const pre = (id: string, start: string) => game(id, start, { seasonType: 'PRE' });

  it('last games: preseason games only fill the places left, newest first', async () => {
    await upsertGames(handle.db, [
      game('90', '2026-04-15T23:00:00.000Z', { season: '2025-26' }),
      pre('1', '2026-09-20T23:00:00.000Z'),
      pre('2', '2026-09-22T23:00:00.000Z'),
      // Newer than a regular-season game, so the picked games need sorting again.
      pre('3', '2026-10-08T23:00:00.000Z'),
      game('11', '2026-10-07T23:00:00.000Z'),
      game('12', '2026-10-09T23:00:00.000Z'),
      game('13', '2026-10-11T23:00:00.000Z'),
      game('14', '2026-10-13T23:00:00.000Z'),
    ]);

    expect((await team()).lastGames.map((g) => g.id)).toEqual([
      'nhl-14',
      'nhl-13',
      'nhl-12',
      'nhl-3',
      'nhl-11',
    ]);
  });

  it('last games: with 6 regular-season games there is no preseason one', async () => {
    await upsertGames(handle.db, [
      pre('1', '2026-10-16T23:00:00.000Z'),
      ...['06', '07', '08', '09', '10', '11'].map((day) =>
        game(`1${day}`, `2026-10-${day}T23:00:00.000Z`),
      ),
    ]);

    expect((await team()).lastGames.map((g) => g.id)).toEqual([
      'nhl-111',
      'nhl-110',
      'nhl-109',
      'nhl-108',
      'nhl-107',
    ]);
  });

  const skaterSeason = (
    playerPublicId: PublicId,
    over: Partial<SeasonStats> = {},
  ): SeasonStats => ({
    playerPublicId,
    season: '2026-27',
    seasonType: 'REG',
    kind: 'hockey_skater',
    basis: 'totals',
    stats: {
      gamesPlayed: 5,
      goals: 0,
      assists: 0,
      points: 0,
      plusMinus: 0,
      shots: 3,
      pim: 0,
      powerPlayGoals: 0,
      toiPerGameSeconds: 700,
    },
    ...over,
  });

  const mate = (base: Player, id: string, lastName: string): Player => ({
    ...base,
    publicId: `${base.league.toLowerCase()}-${id}`,
    externalId: id,
    lastName,
    birthCountry: 'USA',
  });

  it('a player without season stats has null and follows those with stats, before the goalies', async () => {
    const skater = { ...girgensons, currentTeamExternalId: '29' };
    await upsertGames(handle.db, [nhlGame]);
    await upsertPlayers(
      handle.db,
      [
        mate(skater, '1', 'Adams'),
        mate(skater, '2', 'Zane'),
        mate(merzlikins, '3', 'Aaron'),
        mate(skater, '4', 'Former'),
      ],
      NO_OVERRIDES,
    );
    await handle.db.update(players).set({ active: false }).where(eq(players.publicId, 'nhl-4'));
    await upsertSeasonStats(handle.db, [
      skaterSeason('nhl-2'),
      // Neither the preseason nor another season counts.
      skaterSeason('nhl-1', { seasonType: 'PRE' }),
      skaterSeason('nhl-1', { season: '2025-26' }),
    ]);

    const { roster } = await team();

    expect(roster.map((p) => [p.lastName, p.seasonStats?.season ?? null])).toEqual([
      ['Zane', '2026-27'],
      ['Adams', null],
      ['Aaron', null],
    ]);
  });

  it('a player comes once, with his regular season and his playoffs apart', async () => {
    const skater = { ...girgensons, currentTeamExternalId: '29' };
    await upsertGames(handle.db, [nhlGame]);
    await upsertPlayers(handle.db, [skater, mate(skater, '1', 'Adams')], NO_OVERRIDES);
    const inPlayoffs = skaterSeason(skater.publicId, { seasonType: 'POST' });
    await upsertSeasonStats(handle.db, [
      skaterSeason(skater.publicId),
      { ...inPlayoffs, stats: { ...inPlayoffs.stats, gamesPlayed: 2 } },
      skaterSeason('nhl-1'),
    ]);

    const { roster } = await team();

    const gamesOf = (stats: { stats: { gamesPlayed: number } } | null | undefined) =>
      stats?.stats.gamesPlayed ?? null;
    expect(
      roster.map((p) => [p.lastName, gamesOf(p.seasonStats), gamesOf(p.playoffStats)]),
    ).toEqual([
      ['Girgensons', 5, 2],
      ['Adams', 5, null],
    ]);
  });

  it('in the preseason the roster keeps last season’s stats', async () => {
    const skater = { ...girgensons, currentTeamExternalId: '29' };
    await upsertGames(handle.db, [
      game('90', '2026-04-15T23:00:00.000Z', { season: '2025-26' }),
      pre('1', '2026-09-20T23:00:00.000Z'),
    ]);
    await upsertPlayers(handle.db, [skater], NO_OVERRIDES);
    await upsertSeasonStats(handle.db, [skaterSeason(skater.publicId, { season: '2025-26' })]);

    const body = await team('nhl-29', '2026-09-21T12:00:00Z');

    expect(body.roster[0]?.seasonStats?.season).toBe('2025-26');
    expect(body.lastGames.map((g) => g.id)).toEqual(['nhl-1']);
  });

  it('NBA players go by points per game, 0 without a game', async () => {
    await upsertGames(handle.db, [nbaGame]);
    await upsertPlayers(
      handle.db,
      [
        mate(porzingis, '1', 'Benched'),
        mate(porzingis, '2', 'Many'),
        mate(porzingis, '3', 'Few'),
        mate(porzingis, '4', 'Average'),
      ],
      NO_OVERRIDES,
    );
    const season = (id: string, basis: SeasonStats['basis'], gamesPlayed: number, points: number) =>
      ({
        playerPublicId: `nba-${id}`,
        season: '2026-27',
        seasonType: 'REG',
        kind: 'basketball_player',
        basis,
        stats: {
          gamesPlayed,
          minutes: 0,
          points,
          rebounds: 0,
          assists: 0,
          turnovers: 0,
          steals: 0,
          blocks: 0,
          fouls: 0,
          fgMade: 0,
          fgAttempted: 0,
          threeMade: 0,
          threeAttempted: 0,
          ftMade: 0,
          ftAttempted: 0,
          fgPct: 0,
          threePct: 0,
          ftPct: 0,
        },
      }) satisfies SeasonStats;
    await upsertSeasonStats(handle.db, [
      season('1', 'totals', 0, 0),
      season('2', 'totals', 10, 100),
      season('3', 'totals', 2, 50),
      season('4', 'per_game', 10, 20),
    ]);

    const { roster } = await team('nba-2', '2026-10-22T12:00:00Z');

    expect(roster.map((p) => p.lastName)).toEqual(['Few', 'Average', 'Many', 'Benched']);
  });

  it('a stored record the contract rejects answers 500', async () => {
    await upsertGames(handle.db, [nhlGame]);
    await handle.db.execute(sql`update games set home_standing = '{"wins": "21"}'`);

    const res = await setup(handle.db).app.request('/v1/teams/nhl-29');

    expect(res.status).toBe(500);
    expect(errorResponseSchema.parse(await res.json()).error.code).toBe('INTERNAL');
  });
});
