import { PGlite } from '@electric-sql/pglite';
import { sql } from 'drizzle-orm';
import { type DbHandle, openPostgres, pgliteHandle } from '../src/db/client';

// Booting a PGlite takes seconds and ~250 MB that closing doesn't give back; emptying one takes ~20 ms. So a closed
// test database waits here for the next test, of its file or (isolate: false in vitest.config.ts) of a later one.
const idle: DbHandle[] = [];

// Every table but the leagues, which migrate() seeds.
const EMPTY = sql`do $$ begin
  execute (select 'truncate ' || string_agg(quote_ident(tablename), ', ') || ' restart identity'
    from pg_tables where schemaname = 'public' and tablename <> 'leagues');
end $$`;

// In-memory PGlite with the real migrations, so every DB test starts from the shipped schema.
export async function createTestDb(): Promise<DbHandle> {
  let handle = idle.pop();
  if (handle) await handle.db.execute(EMPTY);
  else {
    handle = pgliteHandle(new PGlite());
    await handle.migrate();
  }
  const kept = handle;
  let open = true;
  return {
    ...kept,
    close: async () => {
      if (open) idle.push(kept);
      open = false;
    },
  };
}

// Nothing listens on port 1, so every query fails as it does while Postgres is down.
export const unreachableDb = () => openPostgres('postgres://127.0.0.1:1/none').db;
