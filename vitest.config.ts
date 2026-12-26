import { configDefaults, defineConfig } from 'vitest/config';

// Fakes setTimeout, which an idle PGlite uses too: in a shared worker the fake clock would run the database's timer.
const FAKE_CLOCK = 'apps/server/test/polite-client.test.ts';

export default defineConfig({
  test: {
    setupFiles: ['./vitest.setup.ts'],
    // The first test database of a worker boots a PGlite, which passes the defaults on a busy machine.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    projects: [
      {
        // Files share their worker's modules, so they also share its test databases (apps/server/test/db.ts).
        test: {
          name: 'server',
          include: ['{apps/server,packages/shared}/{src,test}/**/*.test.ts'],
          exclude: [...configDefaults.exclude, FAKE_CLOCK],
          isolate: false,
        },
      },
      { test: { name: 'server-clock', include: [FAKE_CLOCK] } },
      {
        // Files share their worker's modules here too: loading them again for each file took most of the run.
        test: {
          name: 'mobile',
          include: ['apps/mobile/{src,test}/**/*.test.{ts,tsx}'],
          isolate: false,
        },
      },
    ],
  },
});
