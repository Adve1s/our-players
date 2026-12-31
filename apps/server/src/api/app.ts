import {
  type DataHealthResponse,
  type ErrorResponse,
  gameDateSchema,
  idsQuerySchema,
  leagueSchema,
  type Prefs,
  prefsQuerySchema,
  publicIdSchema,
  searchQuerySchema,
} from '@our-players/shared';
import { DrizzleQueryError } from 'drizzle-orm';
import { type Context, Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import * as z from 'zod';
import type { Db } from '../db/client';
import { searchName } from '../db/players';
import type { Logger } from '../log';
import { errorMessage } from '../log';
import { loadBracket } from './bracket';
import { loadCountries } from './countries';
import { loadDataHealth } from './data-health';
import { loadDay, loadGame } from './day';
import { loadHealth, loadMeta } from './meta';
import { loadPlayer, playersByIds, searchPlayers } from './players';
import { rateLimit } from './rate-limit';
import { loadStandings } from './standings';
import { loadTeam } from './teams';

// corsOrigins absent: no browser origin may read /v1. rateLimitPerMinute absent: no limit.
type ApiDeps = {
  db: Db;
  now: () => Date;
  log: Logger;
  corsOrigins?: readonly string[];
  rateLimitPerMinute?: number;
};

export function badRequest(message: string): HTTPException {
  return new HTTPException(400, { message });
}

function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw badRequest(z.prettifyError(result.error));
  return result.data;
}

// A repeated parameter we read is a client bug; taking one of the values would silently drop the other.
// Other parameters are ignored, repeated or not, so cache-busters still work.
function rejectRepeated(c: Context, names: readonly string[]): void {
  for (const name of names) {
    if ((c.req.queries(name)?.length ?? 0) > 1) throw badRequest(`${name}: given more than once`);
  }
}

function parseQuery(c: Context): Prefs {
  rejectRepeated(c, Object.keys(prefsQuerySchema.in.shape));
  return parse(prefsQuerySchema, c.req.query());
}

const dateParam = z.object({ gameDate: gameDateSchema });
const gameParam = z.object({ gameId: publicIdSchema });
const playerParam = z.object({ playerId: publicIdSchema });
const leagueParam = z.object({ league: leagueSchema });
const teamParam = z.object({ teamId: publicIdSchema });
// Browsers and the app's OkHttp keep nothing (they'd hand the app a stale day); a shared cache (CDN) may keep 60 s (D-051).
const CACHE_CONTROL = 'public, max-age=0, s-maxage=60';

const errorBody = (c: Context, status: ContentfulStatusCode, code: string, message: string) =>
  c.json({ error: { code, message } } satisfies ErrorResponse, status);

// Long enough for every real path. The log keeps 50 MB, so 16 KB paths would push it all out in 3,300 requests.
const LOGGED_PATH_MAX = 200;
const loggedPath = (c: Context): string => c.req.path.slice(0, LOGGED_PATH_MAX);

// Callers that come while an answer is being worked out share it, so any number of them cost one set of queries.
function shareInFlight<T>(load: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | undefined;
  return () => {
    running ??= load().finally(() => {
      running = undefined;
    });
    return running;
  };
}

export function createApp({ db, now, log, corsOrigins = [], rateLimitPerMinute }: ApiDeps): Hono {
  const app = new Hono();

  // Caddy adds no security headers, so the API sends them itself on every response.
  app.use(secureHeaders());

  // c.req.path has no query string, so preferences (countries, favorites) never reach the logs.
  app.use(async (c, next) => {
    const start = performance.now();
    await next();
    log.info('request', {
      method: c.req.method,
      path: loggedPath(c),
      status: c.res.status,
      ms: Math.round(performance.now() - start),
    });
  });

  app.use('/v1/*', cors({ origin: [...corsOrigins], allowMethods: ['GET'] }));
  // After CORS, so a browser can read the 429.
  if (rateLimitPerMinute !== undefined) {
    // Every path: the health checks query the database and an unknown path writes a log line (D-098).
    app.use(rateLimit({ limit: rateLimitPerMinute, windowMs: 60_000, now }));
  }

  app.onError((err, c) => {
    // Only our own 400s echo their message; any other status takes the generic, logged 500.
    if (err instanceof HTTPException && err.status === 400) {
      return errorBody(c, 400, 'BAD_REQUEST', err.message);
    }
    // A query error's message carries its params (search text, preferences), and the driver's message can quote one.
    // Its SQL is safe to log: values are $n placeholders (the only sql.raw is column names in db/upsert.ts).
    const detail =
      err instanceof DrizzleQueryError
        ? {
            error: 'DrizzleQueryError',
            code: (err.cause as { code?: unknown } | undefined)?.code,
            query: err.query,
          }
        : { error: err.message };
    log.error('request failed', { method: c.req.method, path: loggedPath(c), ...detail });
    return errorBody(c, 500, 'INTERNAL', 'internal error');
  });

  app.notFound((c) => errorBody(c, 404, 'NOT_FOUND', `no route ${c.req.method} ${c.req.path}`));

  const health = shareInFlight(() => loadHealth(db));
  app.get('/health', async (c) => {
    try {
      return c.json(await health());
    } catch (e) {
      log.error('health check failed', { error: errorMessage(e) });
      return errorBody(c, 503, 'UNAVAILABLE', 'database unavailable');
    }
  });

  // For an external uptime monitor: 503 while ingestion has stalled, naming what is stale.
  const dataHealth = shareInFlight(() => loadDataHealth(db, now()));
  app.get('/health/data', async (c) => {
    let reasons: string[];
    try {
      reasons = await dataHealth();
    } catch (e) {
      log.error('data health check failed', { error: errorMessage(e) });
      return errorBody(c, 503, 'UNAVAILABLE', 'database unavailable');
    }
    if (reasons.length > 0) return errorBody(c, 503, 'STALE', reasons.join('; '));
    return c.json({ ok: true } satisfies DataHealthResponse);
  });

  app.get('/v1/meta', async (c) => c.json(await loadMeta(db, now())));

  app.get('/v1/days/:gameDate', async (c) => {
    const { gameDate } = parse(dateParam, c.req.param());
    const body = await loadDay(db, gameDate, parseQuery(c));
    c.header('Cache-Control', CACHE_CONTROL);
    return c.json(body);
  });

  app.get('/v1/games/:gameId', async (c) => {
    const { gameId } = parse(gameParam, c.req.param());
    const body = await loadGame(db, gameId, parseQuery(c));
    if (!body) return errorBody(c, 404, 'NOT_FOUND', `no game ${gameId}`);
    c.header('Cache-Control', CACHE_CONTROL);
    return c.json(body);
  });

  // Before /v1/players/:playerId, so "search" is never read as a player ID.
  app.get('/v1/players/search', async (c) => {
    rejectRepeated(c, ['q']);
    const term = searchName(parse(searchQuerySchema, c.req.query()).q);
    // Only combining marks: an empty term would match everyone.
    if (term === '') throw badRequest('q: nothing to search for');
    return c.json(await searchPlayers(db, term, parseQuery(c).leagues));
  });

  app.get('/v1/players', async (c) => {
    rejectRepeated(c, ['ids']);
    const { ids } = parse(idsQuerySchema, c.req.query());
    return c.json(await playersByIds(db, ids));
  });

  app.get('/v1/players/:playerId', async (c) => {
    const { playerId } = parse(playerParam, c.req.param());
    const body = await loadPlayer(db, playerId, now());
    if (!body) return errorBody(c, 404, 'NOT_FOUND', `no player ${playerId}`);
    return c.json(body);
  });

  app.get('/v1/standings/:league', async (c) => {
    const { league } = parse(leagueParam, c.req.param());
    const body = await loadStandings(db, league);
    c.header('Cache-Control', CACHE_CONTROL);
    return c.json(body);
  });

  app.get('/v1/bracket/:league', async (c) => {
    const { league } = parse(leagueParam, c.req.param());
    const body = await loadBracket(db, league);
    c.header('Cache-Control', CACHE_CONTROL);
    return c.json(body);
  });

  app.get('/v1/teams/:teamId', async (c) => {
    const { teamId } = parse(teamParam, c.req.param());
    const body = await loadTeam(db, teamId, parseQuery(c), now());
    if (!body) return errorBody(c, 404, 'NOT_FOUND', `no team ${teamId}`);
    c.header('Cache-Control', CACHE_CONTROL);
    return c.json(body);
  });

  app.get('/v1/countries', async (c) => c.json(await loadCountries(db, parseQuery(c).leagues)));

  return app;
}
