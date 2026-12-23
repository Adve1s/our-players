import { z } from 'zod';

const count = z.int().min(0);
const rank = z.int().min(1);

export const conferenceSchema = z.enum(['EAST', 'WEST']);
export type Conference = z.infer<typeof conferenceSchema>;

export const teamRecordSchema = z.object({
  wins: count,
  losses: count,
  otLosses: count.nullable(), // null for the NBA
});
export type TeamRecord = z.infer<typeof teamRecordSchema>;

export const gameStandingSchema = teamRecordSchema.extend({
  place: z.object({ conference: conferenceSchema, rank }).nullable(),
});
export type GameStanding = z.infer<typeof gameStandingSchema>;

// What adapters return: one team's row in the league table.
export const standingSchema = teamRecordSchema.extend({
  season: z.string(),
  teamExternalId: z.string().nullable(), // the NHL standings give no team ID
  teamAbbrev: z.string(),
  fullName: z.string(),
  conference: conferenceSchema,
  division: z.string().nullable(),
  conferenceRank: rank,
  divisionRank: rank.nullable(),
  wildcardRank: rank.nullable(),
  gamesPlayed: count,
  points: count.nullable(),
  winPct: z.number(),
  gamesBehind: z.number().nullable(),
  scoredPerGame: z.number().nullable(),
  allowedPerGame: z.number().nullable(),
  lastTen: teamRecordSchema.nullable(),
  streak: z.string().nullable(),
  home: teamRecordSchema.nullable(),
  away: teamRecordSchema.nullable(),
});
export type Standing = z.infer<typeof standingSchema>;

// A team's record from before a past game.
export type PastRecord = {
  season: string;
  teamExternalId: string | null;
  teamAbbrev: string;
  standing: GameStanding;
};
