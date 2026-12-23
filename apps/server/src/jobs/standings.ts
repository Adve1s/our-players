import { freezeUpcoming, upsertStandings } from '../db/standings';
import { ADAPTERS } from './adapters';
import type { Job } from './runner';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Freezes even without a new table: games starting before the next run still get the stored records.
export const standingsJob: Job = async (ctx, run, args) => {
  try {
    const { standings, warnings } = await ADAPTERS[args.league].standings(ctx.client);
    for (const w of warnings) run.log.warn(w);
    run.add('standings', await upsertStandings(ctx.db, args.league, standings));
  } catch (e) {
    run.fail(message(e));
  }
  run.add('gamesFrozen', await freezeUpcoming(ctx.db, args.league, ctx.now()));
};
