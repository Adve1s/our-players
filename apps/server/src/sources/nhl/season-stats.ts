import type { SeasonStats, SeasonType } from '@our-players/shared';
import type * as z from 'zod';
import { lookup, parsePayload, seasonFromId } from './common';
import { SEASON_TYPES } from './games';
import { clubStatsSchema } from './schemas';

type RawClub = z.output<typeof clubStatsSchema>;
type RawSkater = RawClub['skaters'][number];
type RawGoalie = RawClub['goalies'][number];
export type ClubStats = Pick<RawClub, 'skaters' | 'goalies'> & {
  season: string;
  seasonType: SeasonType;
};

export function mapClubStats(raw: unknown): ClubStats {
  const { season, gameType, skaters, goalies } = parsePayload(clubStatsSchema, 'club-stats', raw);
  const seasonType = lookup(SEASON_TYPES, gameType);
  if (!seasonType) throw new Error(`nhl club-stats: unknown gameType ${gameType}`);
  return { season: seasonFromId(Number(season), 'nhl club-stats'), seasonType, skaters, goalies };
}

// Values as the source gives them (rule 5). A traded player has a season total at each club, so
// those are added up and his rates weighted: the whole of 2025-26 comes out as the league's own
// summary had it (D-086).
export function mergeClubStats(clubs: readonly ClubStats[]): SeasonStats[] {
  const [first] = clubs;
  if (!first) return [];
  const { season, seasonType } = first;
  const row = (playerId: number) => ({
    playerPublicId: `nhl-${playerId}` as const,
    season,
    seasonType,
  });
  return [
    ...byPlayer(clubs.flatMap((c) => c.skaters)).map(([playerId, stints]) => ({
      ...row(playerId),
      kind: 'hockey_skater' as const,
      basis: 'totals' as const,
      stats: skaterStats(stints),
    })),
    ...byPlayer(clubs.flatMap((c) => c.goalies)).map(([playerId, stints]) => ({
      ...row(playerId),
      kind: 'hockey_goalie' as const,
      basis: 'totals' as const,
      stats: goalieStats(stints),
    })),
  ];
}

function byPlayer<T extends { playerId: number }>(rows: T[]): [number, T[]][] {
  const players = new Map<number, T[]>();
  for (const r of rows) players.set(r.playerId, [...(players.get(r.playerId) ?? []), r]);
  return [...players];
}

const total = <T>(stints: T[], value: (stint: T) => number) =>
  stints.reduce((sum, s) => sum + value(s), 0);

function skaterStats(stints: RawSkater[]) {
  const [only, other] = stints;
  const gamesPlayed = total(stints, (s) => s.gamesPlayed);
  return {
    gamesPlayed,
    goals: total(stints, (s) => s.goals),
    assists: total(stints, (s) => s.assists),
    points: total(stints, (s) => s.points),
    plusMinus: total(stints, (s) => s.plusMinus),
    shots: total(stints, (s) => s.shots),
    pim: total(stints, (s) => s.penaltyMinutes),
    powerPlayGoals: total(stints, (s) => s.powerPlayGoals),
    toiPerGameSeconds:
      only && !other
        ? only.avgTimeOnIcePerGame
        : gamesPlayed === 0
          ? 0
          : total(stints, (s) => s.avgTimeOnIcePerGame * s.gamesPlayed) / gamesPlayed,
  };
}

function goalieStats(stints: RawGoalie[]) {
  const [only, other] = stints;
  const saves = total(stints, (s) => s.saves);
  const shotsAgainst = total(stints, (s) => s.shotsAgainst);
  const goalsAgainst = total(stints, (s) => s.goalsAgainst);
  const toiSeconds = total(stints, (s) => s.timeOnIce);
  const rates =
    only && !other
      ? { savePct: only.savePercentage, goalsAgainstAverage: only.goalsAgainstAverage }
      : {
          savePct: shotsAgainst === 0 ? null : saves / shotsAgainst,
          goalsAgainstAverage: toiSeconds === 0 ? 0 : (goalsAgainst * 3600) / toiSeconds,
        };
  return {
    gamesPlayed: total(stints, (s) => s.gamesPlayed),
    gamesStarted: total(stints, (s) => s.gamesStarted),
    wins: total(stints, (s) => s.wins),
    losses: total(stints, (s) => s.losses),
    otLosses: total(stints, (s) => s.overtimeLosses),
    saves,
    shotsAgainst,
    goalsAgainst,
    // Stats hold numbers only, so without a rate (no shot faced) the key is left out.
    ...(rates.savePct == null ? {} : { savePct: rates.savePct }),
    goalsAgainstAverage: rates.goalsAgainstAverage,
    shutouts: total(stints, (s) => s.shutouts),
    toiSeconds,
  };
}
