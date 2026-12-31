import type { Game } from '@our-players/shared';
import * as z from 'zod';
import type { PoliteClient } from '../http/polite-client';

// Helpers every adapter shares; `source` is the message prefix ("nhl", "espn-nba").

export function parsePayload<T>(
  source: string,
  schema: z.ZodType<T>,
  endpoint: string,
  raw: unknown,
): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new Error(`${source} ${endpoint}: invalid payload\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

// hasOwn, so inherited keys like 'constructor' are not table rows.
export function lookup<V>(table: Readonly<Record<string, V>>, key: string | number): V | undefined {
  return Object.hasOwn(table, key) ? table[key] : undefined;
}

export async function getJson(
  source: string,
  client: Pick<PoliteClient, 'get'>,
  endpoint: string,
  url: string,
): Promise<unknown> {
  const { text } = await client.get(url);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${source} ${endpoint}: response is not JSON (${url})`);
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

// The last game to start names the current season, and the NHL's latest date is the day the app opens on, so one game
// with a wrong label would move every user (D-098). A postponed or cancelled game does neither.
export function checkGameTime(
  g: Pick<Game, 'season' | 'gameDate' | 'startTimeUtc' | 'status'>,
  where: string,
): void {
  if (g.status === 'POSTPONED' || g.status === 'CANCELLED') return;
  const start = Date.parse(g.startTimeUtc);
  // The schedule date is the US day, a day off the UTC start at most. Negated, so NaN fails too.
  if (!(Math.abs(start - Date.parse(g.gameDate)) <= 2 * DAY_MS)) {
    throw new Error(`${where}: date ${g.gameDate} does not fit its start ${g.startTimeUtc}`);
  }
  // "2026-27" runs from August 2026 to November 2027: room enough for seasons as late as those of 2020.
  const year = Number(g.season.slice(0, 4));
  if (!(start >= Date.UTC(year, 7) && start < Date.UTC(year + 1, 11))) {
    throw new Error(`${where}: season ${g.season} does not fit its start ${g.startTimeUtc}`);
  }
}
