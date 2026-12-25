import type { GameLogEntry, LineStats, SeasonStatsEntry } from '@our-players/shared';
import { type NormalRow, normalRows } from './player-page';
import { shine } from './rail';

// What counts for each kind of player, and how much. The labels are normalRows' own.
const WEIGHTS: Record<LineStats['kind'], Record<string, number>> = {
  hockey_skater: { G: 1, A: 0.8, SOG: 0.3 },
  hockey_goalie: { 'SV%': 1 },
  basketball_player: { PTS: 1, REB: 0.4, AST: 0.4 },
};

// How bright his star is, 0 to 1. Against his own season a usual night is 0.5; without a season to compare with, by
// the line alone. Only ever drawn, and always beside the figures themselves.
export function glow(
  entry: Extract<GameLogEntry, { type: 'line' }>,
  seasons: SeasonStatsEntry[] | undefined,
): number {
  const rows = seasons ? normalRows(entry, seasons)?.rows : undefined;
  const weights = WEIGHTS[entry.line.kind];
  const counted = (rows ?? []).filter((r: NormalRow) => weights[r.stat] !== undefined);
  if (counted.length === 0) return Math.min(1, 0.15 + shine(entry.line) * 0.45);
  const total = counted.reduce((sum, r) => sum + (weights[r.stat] ?? 0), 0);
  return counted.reduce((sum, r) => sum + r.share * (weights[r.stat] ?? 0), 0) / total;
}

export const glowWords = (g: number): string =>
  g >= 0.66
    ? 'far above his usual'
    : g >= 0.54
      ? 'above his usual'
      : g > 0.44
        ? 'about his usual'
        : 'below his usual';
