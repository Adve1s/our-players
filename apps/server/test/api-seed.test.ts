import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DbHandle } from '../src/db/client';
import { players, teams } from '../src/db/schema';
import { EMBIID, LEONS, PORZINGIS, seedApiDb, seedNbaRoster } from './api-seed';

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
