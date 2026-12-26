import type { Conference, Standing } from '@our-players/shared';
import type * as z from 'zod';
import { lookup, parsePayload, seasonFromId } from './common';
import { standingsSchema } from './schemas';

type RawTeam = z.output<typeof standingsSchema>['standings'][number];

const REGULAR_SEASON = 2;
const CONFERENCES: Readonly<Record<string, Conference>> = { Eastern: 'EAST', Western: 'WEST' };

function toStanding(t: RawTeam): Standing {
  const where = `nhl standings: team ${t.teamAbbrev.default}`;
  const conference = lookup(CONFERENCES, t.conferenceName);
  if (!conference) throw new Error(`${where}: unknown conferenceName "${t.conferenceName}"`);
  const played = t.gamesPlayed > 0;
  // The source leaves these three out until a team has played; after that a gap is a changed payload.
  const oncePlayed = <T>(field: string, value: T | undefined, before: T): T => {
    if (!played) return before;
    if (value === undefined) throw new Error(`${where}: ${field} missing`);
    return value;
  };
  const streakCode = oncePlayed('streakCode', t.streakCode, '');
  const streakCount = oncePlayed('streakCount', t.streakCount, 0);
  return {
    season: seasonFromId(t.seasonId, where),
    teamExternalId: null,
    teamAbbrev: t.teamAbbrev.default,
    fullName: t.teamName.default,
    conference,
    division: t.divisionName,
    conferenceRank: t.conferenceSequence,
    divisionRank: t.divisionSequence,
    // 0 marks a division's top three, who need no wildcard.
    wildcardRank: t.wildcardSequence === 0 ? null : t.wildcardSequence,
    gamesPlayed: t.gamesPlayed,
    wins: t.wins,
    losses: t.losses,
    otLosses: t.otLosses,
    points: t.points,
    winPct: oncePlayed('winPctg', t.winPctg, 0),
    gamesBehind: null,
    scoredPerGame: played ? t.goalFor / t.gamesPlayed : null,
    allowedPerGame: played ? t.goalAgainst / t.gamesPlayed : null,
    lastTen: { wins: t.l10Wins, losses: t.l10Losses, otLosses: t.l10OtLosses },
    streak: played ? `${streakCode}${streakCount}` : null,
    home: { wins: t.homeWins, losses: t.homeLosses, otLosses: t.homeOtLosses },
    away: { wins: t.roadWins, losses: t.roadLosses, otLosses: t.roadOtLosses },
  };
}

// No table is normal out of season, so it is a warning (jobs must log it), not an error.
export function mapStandings(raw: unknown): { standings: Standing[]; warnings: string[] } {
  const { standings } = parsePayload(standingsSchema, 'standings', raw);
  if (standings.length === 0) return { standings: [], warnings: ['nhl standings: empty list'] };
  const other = standings.find((t) => t.gameTypeId !== REGULAR_SEASON);
  if (other) {
    return {
      standings: [],
      warnings: [
        `nhl standings: gameTypeId ${other.gameTypeId} is not the regular season, skipped`,
      ],
    };
  }
  return { standings: standings.map(toStanding), warnings: [] };
}
