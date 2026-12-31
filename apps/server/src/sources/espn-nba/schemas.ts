import * as z from 'zod';

// Raw ESPN NBA payloads, the fields we use only: z.object strips unknown keys, the ones listed are strict.
// ESPN IDs are strings everywhere ("9", "3102531"). Ranges and list lengths are checked here for the same reasons as in
// the NHL's schemas (D-098).
const id = z.string().regex(/^[1-9]\d*$/);
const MAX_TEAMS = 40; // 30 clubs
const MAX_GAMES = 50; // a day; 15 at most with 30 clubs
const MAX_PLAYERS = 60; // a team

// At least one item, typed so `[0]` needs no check (zod's nonempty() keeps the type T[]).
const nonEmpty = <T extends z.ZodType>(item: T) => z.tuple([item], item);

const team = z.object({ id, abbreviation: z.string(), name: z.string() });

// Statuses and season types stay raw: the mapper's tables skip unknown values by name (D-035).
const competitor = z.object({
  homeAway: z.enum(['home', 'away']),
  // Any ID: an undecided team has a made-up one, and the mapper skips its game.
  team: team.extend({ id: z.string() }),
  // Read only for LIVE/FINAL games; a scheduled game shows "0".
  score: z.string().optional(),
  linescores: z
    .array(z.object({ value: z.int().min(0) }))
    .max(20)
    .optional(),
  winner: z.boolean().optional(),
  // Loose, so an odd record can't fail the games job; mapRecordsBefore checks what it needs.
  records: z
    .array(z.object({ type: z.string().optional(), summary: z.string().optional() }))
    .optional(),
});
export const scoreboardEventSchema = z.object({
  id,
  date: z.string(),
  season: z.object({ year: z.int(), type: z.int() }),
  status: z.object({ type: z.object({ name: z.string() }) }),
  competitions: nonEmpty(
    z.object({
      competitors: z.array(competitor),
      type: z.object({ abbreviation: z.string() }).optional(),
      // "East Semifinals - Game 4": the only place that numbers a playoff game.
      notes: z.array(z.object({ headline: z.string().optional() })).optional(),
      // false: the start is a placeholder.
      timeValid: z.boolean().optional(),
    }),
  ),
});
export const scoreboardSchema = z.object({ events: z.array(scoreboardEventSchema).max(MAX_GAMES) });

export const standingsSchema = z.object({
  // One per conference. With one missing, its 15 teams would be deleted as no longer in the table.
  children: z
    .array(
      z.object({
        abbreviation: z.string(),
        standings: z.object({
          season: z.int(),
          seasonType: z.int(),
          entries: z.array(
            z.object({
              team: z.object({ id, abbreviation: z.string(), displayName: z.string() }),
              // Numbers come as `value`, records as `summary`; the mapper requires the ones it reads.
              stats: z.array(
                z.object({
                  type: z.string(),
                  value: z.number().optional(),
                  displayValue: z.string().optional(),
                  summary: z.string().optional(),
                }),
              ),
            }),
          ),
        }),
      }),
    )
    .refine((c) => c.length !== 1, 'only one conference'),
});

const rowFields = {
  starter: z.boolean(),
  reason: z.string().optional(),
  stats: z.array(z.string()),
};
const boxscoreRow = z.union([
  z.object({
    athlete: z.object({
      id,
      displayName: z.string(),
      jersey: z.string().nullish(),
      position: z.object({ abbreviation: z.string() }),
    }),
    didNotPlay: z.boolean(),
    ...rowFields,
  }),
  // Some DNP rows carry an athlete with only a short name (2025-26, game 401810126): no ID to
  // tie a line to and no stats to lose, so the mapper skips them. A played row must have an ID.
  z.object({
    athlete: z.object({ id: z.undefined().optional(), shortName: z.string().optional() }),
    didNotPlay: z.literal(true),
    ...rowFields,
  }),
]);
export const summarySchema = z.object({
  header: z.object({ id: z.string() }),
  boxscore: z.object({
    // Absent or empty before tip-off; the mapper says so instead of a generic parse error.
    players: z
      .array(
        z.object({
          team,
          statistics: nonEmpty(
            z.object({
              labels: z.array(z.string()),
              athletes: z.array(boxscoreRow).max(MAX_PLAYERS),
            }),
          ),
        }),
      )
      .optional(),
  }),
});

// roster/9 has `"jersey": null` for some athletes; others may omit it.
const bio = {
  id,
  firstName: z.string(),
  lastName: z.string(),
  jersey: z.string().nullish(),
  position: z.object({ abbreviation: z.string() }),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T/)
    .optional(),
  birthPlace: z.object({ city: z.string().optional(), country: z.string().optional() }).optional(),
};
export const rosterSchema = z.object({
  team: z.object({ id }),
  athletes: z.array(z.object(bio)).max(MAX_PLAYERS),
});
export const athleteSchema = z.object({ ...bio, team: z.object({ $ref: z.string() }).optional() });

export const byAthleteSchema = z.object({
  pagination: z.object({ count: z.int(), page: z.int(), pages: z.int() }),
  requestedSeason: z.object({ year: z.int(), type: z.object({ type: z.int() }) }),
  // Stat names per category; an athlete's values line up with them by index.
  categories: z.array(z.object({ name: z.string(), names: z.array(z.string()) })),
  athletes: z.array(
    z.object({
      athlete: z.object({ id }),
      categories: z.array(z.object({ name: z.string(), values: z.array(z.number()) })),
    }),
  ),
});

export const teamsSchema = z.object({
  sports: nonEmpty(
    z.object({
      leagues: nonEmpty(z.object({ teams: z.array(z.object({ team })).max(MAX_TEAMS) })),
    }),
  ),
});
