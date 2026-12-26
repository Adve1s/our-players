import * as z from 'zod';
import type { League } from './enums';

// D-010: derived from source IDs so favorites stored on devices survive DB rebuilds.
export const publicIdSchema = z
  .string()
  .regex(/^(nhl|nba)-[1-9]\d*$/, 'expected a public ID like nhl-8478402');
export type PublicId = string;

export const teamPublicId = (league: League, externalId: string): PublicId =>
  `${league.toLowerCase()}-${externalId}`;
