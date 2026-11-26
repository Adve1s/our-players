import type { League } from '@our-players/shared';
import { dark, darkTeamFields, darkTeams, light, lightTeamFields } from '../tokens';

export type TeamField = { field: string; ink: string; muted: string; edge: string };

// A team's field with the ink that reads on it; its edge bar is the bright (dark-scheme) stripe,
// since every field is dark. null for a team without one: the caller stays neutral.
export function teamField(
  league: League,
  abbrev: string | null,
  scheme: 'light' | 'dark',
): TeamField | null {
  const [colors, fields] = scheme === 'dark' ? [dark, darkTeamFields] : [light, lightTeamFields];
  const field = abbrev === null ? undefined : fields[league][abbrev];
  const edge = abbrev === null ? undefined : darkTeams[league][abbrev];
  if (field === undefined || edge === undefined) return null;
  return { field, ink: colors.onField, muted: colors.onFieldMuted, edge };
}
