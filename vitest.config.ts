import { defineConfig } from 'vitest/config';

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
          isolate: false,
        },
      },
      { test: { name: 'mobile', include: ['apps/mobile/{src,test}/**/*.test.{ts,tsx}'] } },
    ],
  },
});
