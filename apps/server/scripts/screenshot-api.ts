import { serve } from '@hono/node-server';
import { createApp } from '../src/api/app';
import type { DbHandle } from '../src/db/client';
import { createLogger } from '../src/log';
import {
  seedApiDb,
  seedMixedNight,
  seedNbaRoster,
  seedStandings,
  seedUpcoming,
} from '../test/api-seed';
import { createTestDb } from '../test/db';
import { seedPlayoffNight, seedPostseason } from '../test/postseason-seed';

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

// Last spring, for the playoff shots: a morning in round 1, and the summer after both finals.
const playoffs = await seedApiDb();
await seedPlayoffNight(playoffs);
const summer = await createTestDb();
await seedPostseason(summer, 'NHL');
await seedPostseason(summer, 'NBA');

// A fixed clock each, so /v1/meta stays on the seeded season and the latest day is the seed's (2026-03-23 for the
// first). apps/mobile/scripts/screenshots.ts has the same ports and clocks.
const listen = ({ db }: DbHandle, port: number, clock: string) =>
  new Promise<void>((ok) => {
    const { fetch } = createApp({
      db,
      now: () => new Date(clock),
      log: createLogger(),
      corsOrigins: ['http://localhost:8091'],
    });
    // Loopback, as the web build beside it: without a hostname Node listens on every interface.
    serve({ fetch, port, hostname: '127.0.0.1' }, () => ok());
  });
await listen(handle, 3101, '2026-03-24T12:00:00Z');
await listen(playoffs, 3102, '2026-04-26T12:00:00Z');
await listen(summer, 3103, '2026-07-15T12:00:00Z');
console.log('ready');
