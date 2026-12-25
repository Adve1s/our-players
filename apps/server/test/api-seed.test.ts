import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DbHandle } from '../src/db/client';
import { games, players, seasonStats, standings, teams } from '../src/db/schema';
import {
  EMBIID,
  GIRGENSONS,
  GUSTAVSEN,
  LEONS,
  MERZLIKINS,
  PORZINGIS,
  seedApiDb,
  seedNbaRoster,
  seedStandings,
  TOWNS,
} from './api-seed';

const CURRY = 'nba-3975';

let handle: DbHandle;

beforeAll(async () => {
  handle = await seedApiDb();
}, 60_000);

afterAll(() => handle.close());

async function playerRow(publicId: string) {
  const [row] = await handle.db.select().from(players).where(eq(players.publicId, publicId));
  if (!row) throw new Error(`player ${publicId} not stored`);
  return row;
}

async function regKinds(publicId: string) {
  const rows = await handle.db
    .select({ kind: seasonStats.kind })
    .from(seasonStats)
    .innerJoin(players, eq(players.id, seasonStats.playerId))
    .where(
      and(
        eq(players.publicId, publicId),
        eq(seasonStats.season, '2025-26'),
        eq(seasonStats.seasonType, 'REG'),
      ),
    );
  return rows.map((r) => r.kind);
}

describe('seedApiDb', () => {
  it.each([
    ['2026-01-17', 'NHL', 1],
    ['2026-03-16', 'NBA', 8],
    ['2026-03-24', 'NHL', 15],
  ] as const)('stores the games of %s: %s, %i of them', async (gameDate, league, n) => {
    const stored = await handle.db
      .select({ league: games.league })
      .from(games)
      .where(eq(games.gameDate, gameDate));

    expect(stored).toEqual(Array(n).fill({ league }));
  });

  it('stores the former player inactive, deactivated by the roster run', async () => {
    expect((await playerRow(GUSTAVSEN)).active).toBe(false);
  });

  it('gives Embiid the committed override USA over his birth country CMR', async () => {
    const row = await playerRow(EMBIID);
    expect(row.nationality).toBe('USA');
    expect(row.nationalitySource).toBe('override');
    expect(row.birthCountry).toBe('CMR');
    expect(row.active).toBe(true);
  });

  it('gives Towns the committed override DOM over his birth country USA', async () => {
    const row = await playerRow(TOWNS);
    expect(row.nationality).toBe('DOM');
    expect(row.nationalitySource).toBe('override');
    expect(row.birthCountry).toBe('USA');
  });

  it.each([
    [GIRGENSONS, 'hockey_skater'],
    [MERZLIKINS, 'hockey_goalie'],
    [TOWNS, 'basketball_player'],
  ])('stores a 2025-26 regular-season row for %s of kind %s', async (publicId, kind) => {
    expect(await regKinds(publicId)).toEqual([kind]);
  });
});

// The two below come last in the file: they add to the database the tests above read.
describe('seedStandings', () => {
  it('stores both league tables: 32 NHL and 30 NBA teams', async () => {
    await seedStandings(handle);

    expect(await handle.db.select().from(standings)).toHaveLength(62);
  }, 60_000);
});

describe('seedNbaRoster', () => {
  it('puts the recorded Warriors on their team, and deactivates nobody for the missing rosters', async () => {
    const active = () =>
      handle.db
        .select({ id: players.publicId })
        .from(players)
        .where(and(eq(players.league, 'NBA'), eq(players.active, true)));
    const before = (await active()).map((p) => p.id);

    await seedNbaRoster(handle);

    const after = (await active()).map((p) => p.id);
    expect(after).toEqual(expect.arrayContaining(before));
    const warriors = await handle.db
      .select({ id: players.publicId })
      .from(players)
      .innerJoin(teams, eq(teams.id, players.currentTeamId))
      .where(and(eq(teams.league, 'NBA'), eq(teams.externalId, '9')));
    const ids = warriors.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining([CURRY, PORZINGIS, LEONS]));
    expect(ids).toHaveLength(21);
    expect((await playerRow(EMBIID)).nationality).toBe('USA');
  });
});
