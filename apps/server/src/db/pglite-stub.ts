// The production bundle gets this instead of PGlite (`build` in package.json): Postgres serves it, and PGlite would
// cost the API some 6 MB of memory for code it never runs.
export const types = {};

export class PGlite {
  constructor() {
    throw new Error('this build has no PGlite: set DATABASE_URL');
  }
}
