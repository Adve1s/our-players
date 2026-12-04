import type { DayGameResponse, League } from '@our-players/shared';
import { statusLabel } from './format';

type Game = Pick<DayGameResponse, 'league' | 'status' | 'endedIn' | 'startTimeUtc' | 'gameDate'>;

export type GridTile<G> = { game: G; status: string | null };
export type GridGroup<G> = {
  league: League | null;
  // "NBA · Final", "NBA", "Final" (a one-league night) or nothing.
  caption: string | null;
  // Row by row; a null is an empty cell after a group's last tile.
  rows: (GridTile<G> | null)[][];
};

const extra = (g: Game) => g.endedIn === 'OT' || g.endedIn === 'SO';

// Other games as a scoreboard grid. A group of finals says "Final" once in its caption, so a tile keeps a
// status only where it adds something: OT or SO (as the app writes "137–131 OT"), a start time, Live,
// Postponed. A lone game sits under its league's caption (on a one-league night too) in the left column,
// so its score ends under the tiles above; it takes the whole row only when `fits` says its status would
// wrap in a column (a 12-hour start at a large font).
export function scoreGrid<G extends Game>(
  groups: readonly { league: League | null; games: readonly G[] }[],
  columns: number,
  locale?: string,
  timeZone?: string,
  fits: (status: string) => boolean = () => true,
  now?: number,
): GridGroup<G>[] {
  return groups.map(({ league: shared, games }) => {
    const lone = games.length === 1 ? games[0] : undefined;
    const league = shared ?? lone?.league ?? null;
    const final = games.every((g) => g.status === 'FINAL');
    const caption = [league, final ? 'Final' : null].filter((part) => part !== null).join(' · ');
    const tiles = games.map((game) => ({
      game,
      status:
        game.status === 'FINAL' && extra(game)
          ? game.endedIn
          : final
            ? null
            : statusLabel(game, locale, timeZone, now),
    }));
    const rows: (GridTile<G> | null)[][] = [];
    const status = lone ? tiles[0]?.status : null;
    const width = status != null && !fits(status) ? 1 : columns;
    for (let i = 0; i < tiles.length; i += width) {
      const row: (GridTile<G> | null)[] = tiles.slice(i, i + width);
      while (row.length < width) row.push(null);
      rows.push(row);
    }
    return { league, caption: caption === '' ? null : caption, rows };
  });
}
