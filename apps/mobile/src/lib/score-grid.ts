import type { DayGameResponse, League } from '@our-players/shared';
import { statusLabel } from './format';

type Game = Pick<DayGameResponse, 'status' | 'endedIn' | 'startTimeUtc' | 'gameDate'>;

export type GridTile<G> = { game: G; status: string | null };
export type GridGroup<G> = {
  league: League | null;
  // "NBA · Final", "NBA", "Final" (a one-league night) or nothing.
  caption: string | null;
  // A lone game in a two-column grid spans the row, its status beside it.
  wide: boolean;
  // Row by row; a null is the empty cell after an odd group's last tile.
  rows: (GridTile<G> | null)[][];
};

const plain = (g: Game) => g.status === 'FINAL' && g.endedIn !== 'OT' && g.endedIn !== 'SO';

// Other games as a scoreboard grid. A group of finals says "Final" once in its caption, so a tile keeps a
// status line only where it adds something: OT or SO, a start time, Live, Postponed.
export function scoreGrid<G extends Game>(
  groups: readonly { league: League | null; games: readonly G[] }[],
  columns: number,
  locale?: string,
  timeZone?: string,
): GridGroup<G>[] {
  return groups.map(({ league, games }) => {
    const final = games.every((g) => g.status === 'FINAL') && games.some(plain);
    const caption = [league, final ? 'Final' : null].filter((part) => part !== null).join(' · ');
    const tiles = games.map((game) => ({
      game,
      status: final && plain(game) ? null : statusLabel(game, locale, timeZone),
    }));
    const wide = columns > 1 && games.length === 1;
    const rows: (GridTile<G> | null)[][] = [];
    for (let i = 0; i < tiles.length; i += columns) {
      const row: (GridTile<G> | null)[] = tiles.slice(i, i + columns);
      while (!wide && row.length < columns) row.push(null);
      rows.push(row);
    }
    return { league, caption: caption === '' ? null : caption, wide, rows };
  });
}
