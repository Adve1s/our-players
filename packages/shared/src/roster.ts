import type { SeasonStatsEntry } from './contract';
import type { PositionGroup } from './enums';

// What a player is ordered by: a goalie's games, anyone else's points as the league ranks them.
function rankValue(entry: SeasonStatsEntry | null): number {
  if (!entry) return 0;
  if (entry.kind === 'hockey_goalie') return entry.stats.gamesPlayed;
  const { points, gamesPlayed } = entry.stats;
  if (entry.kind === 'hockey_skater' || entry.basis === 'per_game') return points;
  return gamesPlayed === 0 ? 0 : points / gamesPlayed;
}

type Ranked = {
  shown: boolean;
  positionGroup: PositionGroup | null;
  seasonStats: SeasonStatsEntry | null;
};

// A roster's order: yours first, goalies last, then the best by the stats shown.
export const byRosterOrder = (a: Ranked, b: Ranked): number =>
  Number(b.shown) - Number(a.shown) ||
  Number(a.positionGroup === 'goalie') - Number(b.positionGroup === 'goalie') ||
  Number(b.seasonStats !== null) - Number(a.seasonStats !== null) ||
  rankValue(b.seasonStats) - rankValue(a.seasonStats);
