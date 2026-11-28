import { type DayGameResponse, finalLabel } from '@our-players/shared';
import { statusLabel } from './format';
import { type LogResult, logResultLabel, settled, sideResult } from './player-page';

type Side = 'away' | 'home';

// Your players grouped by the team they played for, away first, so each side of a game gets its own
// header; a side without your players has no group.
export function bySide<R extends { side: Side }>(rows: readonly R[]): { side: Side; rows: R[] }[] {
  return (['away', 'home'] as const)
    .map((side) => ({ side, rows: rows.filter((r) => r.side === side) }))
    .filter((g) => g.rows.length > 0);
}

export type SideHeader = {
  mark: LogResult['mark'];
  team: string;
  line: string;
  status: string;
  label: string;
};

type Game = Pick<
  DayGameResponse,
  'league' | 'status' | 'endedIn' | 'startTimeUtc' | 'gameDate' | 'away' | 'home'
>;

// A Today card's header written from your side: "W PIT 7–2 @ COL", status and league after it. A final's
// line already names OT or SO, so its status is just "Final".
export function sideHeader(game: Game, side: Side, locale?: string, timeZone?: string): SideHeader {
  const { mark, text } = sideResult({ game, side });
  const team = game[side].abbrev;
  const status = settled(game) ? finalLabel(null) : statusLabel(game, locale, timeZone);
  return {
    mark,
    team,
    line: text,
    status,
    label: `${logResultLabel({ mark, text: `${team} ${text}` })}, ${status}, ${game.league}`,
  };
}

// The band's two rows: whether they carry scores, the period mark beside them, and each row's tag.
export type SideTile = {
  scored: boolean;
  extra: 'OT' | 'SO' | null;
  tags: Record<Side, LogResult['mark']>;
};

// A Today card's band as Other games' tile, away over home: scores while the game has them (never for a
// postponed or cancelled one), OT/SO as the grid writes it, and your side's W/L tag on its own row.
export function sideTile(game: Game, side: Side): SideTile {
  const { mark } = sideResult({ game, side });
  const off = game.status === 'POSTPONED' || game.status === 'CANCELLED';
  return {
    scored: !off && game.away.score !== null && game.home.score !== null,
    extra:
      game.status === 'FINAL' && (game.endedIn === 'OT' || game.endedIn === 'SO')
        ? game.endedIn
        : null,
    tags: { away: side === 'away' ? mark : null, home: side === 'home' ? mark : null },
  };
}
