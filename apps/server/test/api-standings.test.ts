import { createApiClient, errorResponseSchema } from '@our-players/shared';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/api/app';
import type { DbHandle } from '../src/db/client';
import { standings, teams } from '../src/db/schema';
import { createLogger } from '../src/jobs/runner';
import { seedApiDb, seedStandings } from './api-seed';
import { createTestDb } from './db';

let handle: DbHandle;

beforeAll(async () => {
  handle = await seedApiDb();
  await seedStandings(handle);
}, 60_000);

afterAll(() => handle.close());

function setup(db = handle.db) {
  const app = createApp({
    db,
    now: () => new Date('2026-03-24T12:00:00Z'),
    log: createLogger(() => {}),
  });
  // async: Hono's app.request may return the Response unwrapped.
  return { app, client: createApiClient('http://api.test', async (url) => app.request(url)) };
}

describe('GET /v1/standings/:league', () => {
  it('NHL: every team, EAST then WEST, each by conference rank', async () => {
    const table = await setup().client.standings('NHL');

    expect(table).toMatchObject({ league: 'NHL', season: '2025-26' });
    expect(table.teams).toHaveLength(32);
    const ranks = (conference: string) =>
      Array.from({ length: 16 }, (_, i) => `${conference} ${i + 1}`);
    expect(table.teams.map((t) => `${t.conference} ${t.conferenceRank}`)).toEqual([
      ...ranks('EAST'),
      ...ranks('WEST'),
    ]);
  });

  it('gives a team its names, public ID and numbers', async () => {
    const table = await setup().client.standings('NHL');

    expect(table.teams.find((t) => t.team.abbrev === 'PIT')).toMatchObject({
      team: { id: 'nhl-5', abbrev: 'PIT', name: 'Penguins', fullName: 'Pittsburgh Penguins' },
      conferenceRank: 6,
      points: 86,
      lastTen: { wins: 4, losses: 3, otLosses: 3 },
    });
  });

  it('NBA: 30 teams, Detroit first', async () => {
    const table = await setup().client.standings('NBA');

    expect(table.teams).toHaveLength(30);
    expect(table.teams[0]?.team).toEqual({
      id: 'nba-8',
      abbrev: 'DET',
      name: 'Pistons',
      fullName: 'Detroit Pistons',
    });
  });

  it('answers with the cache header', async () => {
    const res = await setup().app.request('/v1/standings/NHL');

    expect(res.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=60');
  });

  it('an unknown league answers 400', async () => {
    const res = await setup().app.request('/v1/standings/KHL');

    expect(res.status).toBe(400);
    expect(errorResponseSchema.parse(await res.json()).error.code).toBe('BAD_REQUEST');
  });

  it('before any standings the table is empty', async () => {
    const empty = await createTestDb();
    try {
      expect(await setup(empty.db).client.standings('NHL')).toEqual({
        league: 'NHL',
        season: null,
        updatedAt: null,
        teams: [],
      });
    } finally {
      await empty.close();
    }
  });

  it('updatedAt is the newest row of that league', async () => {
    const seeded = await seedApiDb();
    try {
      await seedStandings(seeded);
      const { db } = seeded;
      const touch = async (abbrev: string, league: 'NHL' | 'NBA', at: string) => {
        const [team] = await db
          .select({ id: teams.id })
          .from(teams)
          .where(sql`${teams.abbrev} = ${abbrev} and ${teams.league} = ${league}`);
        if (!team) throw new Error(`no team ${abbrev}`);
        await db
          .update(standings)
          .set({ updatedAt: new Date(at) })
          .where(eq(standings.teamId, team.id));
      };
      await db.update(standings).set({ updatedAt: new Date('2026-03-20T10:00:00Z') });
      await touch('PIT', 'NHL', '2026-03-22T10:00:00Z');
      await touch('DET', 'NBA', '2026-03-23T10:00:00Z');

      const table = await setup(db).client.standings('NHL');

      expect(table.updatedAt).toBe('2026-03-22T10:00:00.000Z');
    } finally {
      await seeded.close();
    }
  }, 60_000);
});
