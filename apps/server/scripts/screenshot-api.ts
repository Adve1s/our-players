import { serve } from '@hono/node-server';
import { createApp } from '../src/api/app';
import { createLogger } from '../src/jobs/runner';
import {
  seedApiDb,
  seedMixedNight,
  seedNbaRoster,
  seedStandings,
  seedUpcoming,
} from '../test/api-seed';

// Fixed, so /v1/meta stays on the seeded season and the latest day is 2026-03-23.
const now = () => new Date('2026-03-24T12:00:00Z');

// The API for `pnpm screenshots` (apps/mobile can't import the server, so it runs this as a child):
// the API tests' seed in memory, so the shots are deterministic and the dev DB is never touched.
const handle = await seedApiDb();
// Twice: first while the 2026-03-24 games are still scheduled, as only those get a frozen record; then again for the
// 2026-10-16 games seedUpcoming adds, which get their 0-0-0. Both jobs are idempotent.
await seedStandings(handle);
await seedUpcoming(handle);
await seedMixedNight(handle);
await seedStandings(handle);
await seedNbaRoster(handle);

serve(
  {
    fetch: createApp({
      db: handle.db,
      now,
      log: createLogger(),
      corsOrigins: ['http://localhost:8091'],
    }).fetch,
    port: 3101,
  },
  () => console.log('ready'),
);
