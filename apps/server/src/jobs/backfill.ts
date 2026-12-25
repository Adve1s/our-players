import { addDays } from '@our-players/shared';
import { fillPast } from '../db/standings';
import { errorMessage } from '../log';
import { ADAPTERS } from './adapters';
import { ingestDay } from './results';
import type { Job } from './runner';

// The score of a day lists every game, future ones included, so no schedule call is needed.
export const backfillJob: Job = async (ctx, run, args) => {
  const { from, to } = args;
  if (!from || !to) throw new Error('backfill needs from and to'); // the CLI checks the dates
  for (let day = from; day <= to; day = addDays(day, 1)) {
    await ingestDay(ctx, run, args.league, day);
    try {
      const { records, warnings } = await ADAPTERS[args.league].recordsBefore(ctx.client, day);
      for (const w of warnings) run.log.warn(w);
      run.add('recordsFilled', await fillPast(ctx.db, args.league, day, records));
    } catch (e) {
      run.fail(`records ${day}: ${errorMessage(e)}`);
    }
  }
};
