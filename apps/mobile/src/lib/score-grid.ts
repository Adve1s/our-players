import type { DayGameResponse, League } from '@our-players/shared';
import { layout, space } from '../tokens';
import { statusLabel } from './format';

type Game = Pick<DayGameResponse, 'status' | 'endedIn' | 'startTimeUtc' | 'gameDate'>;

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
// Postponed. A lone game is an ordinary tile, so its score lines up with the tiles above.
export function scoreGrid<G extends Game>(
  groups: readonly { league: League | null; games: readonly G[] }[],
  columns: number,
  locale?: string,
  timeZone?: string,
): GridGroup<G>[] {
  return groups.map(({ league, games }) => {
    const final = games.every((g) => g.status === 'FINAL');
    const caption = [league, final ? 'Final' : null].filter((part) => part !== null).join(' · ');
    const tiles = games.map((game) => ({
      game,
      status:
        game.status === 'FINAL' && extra(game)
          ? game.endedIn
          : final
            ? null
            : statusLabel(game, locale, timeZone),
    }));
    const rows: (GridTile<G> | null)[][] = [];
    for (let i = 0; i < tiles.length; i += columns) {
      const row: (GridTile<G> | null)[] = tiles.slice(i, i + columns);
      while (row.length < columns) row.push(null);
      rows.push(row);
    }
    return { league, caption: caption === '' ? null : caption, rows };
  });
}

// Other games' columns in a window this wide: two tiles a row while each still holds its padding, the
// stripe, the widest abbreviation and score ("UTAH", "143") and space.lg between them at the font scale;
// otherwise one. `tile` is a left-column tile's content width, which Today's card bands take too, so
// their abbreviation and score edges line up with the grid's.
export function gridTile(width: number, scale: number): { columns: number; tile: number } {
  const inner =
    Math.min(width, layout.maxWidth) - 2 * layout.gutter - 2 * space.sm - layout.hairline;
  const need =
    2 * space.sm +
    layout.stripe +
    2 * space.xs +
    (layout.abbrevSlot + layout.scoreSlot) * scale +
    space.lg;
  const columns = inner / 2 >= need ? 2 : 1;
  return { columns, tile: inner / columns - 2 * space.sm };
}
