import type {
  DayGameResponse,
  DayResponse,
  GameResponse,
  PlayerRow,
  Prefs,
  PublicId,
} from '@our-players/shared';
import { and, inArray, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { isUnneeded, notUnneeded } from '../db/playoffs';
import { games } from '../db/schema';
import { boxScoreRows, byStartTime, type Day, type DayRow, gameDayRows } from '../game-day-rows';
import { loadBoxScore, loadRecap } from '../recap';

function playerRow(row: DayRow): PlayerRow {
  const { side } = row;
  const { publicId: id, firstName, lastName, nationality } = row.player;
  const player = { id, firstName, lastName, nationality };
  switch (row.kind) {
    case 'line':
      return { type: 'line', side, player, line: row.line };
    case 'dnp':
      return { type: 'dnp', side, player, reason: row.reason };
    default:
      return { type: row.kind, side, player };
  }
}

// Games with shown rows first, then the rest by start time, so the app splits one list on rows.length.
function dayGames(data: Day, prefs: Prefs): DayGameResponse[] {
  const shown = gameDayRows(data, prefs);
  const withRows = new Set(shown.map((s) => s.game));
  const rest = data.games
    .filter((g) => !withRows.has(g))
    .sort(byStartTime)
    .map((game) => ({ game, rows: [] }));
  return [...shown, ...rest].map(({ game, rows }) => ({
    ...game.summary,
    rows: rows.map(playerRow),
  }));
}

export async function loadDay(db: Db, date: string, prefs: Prefs): Promise<DayResponse> {
  const data = await loadRecap(db, date, prefs);
  const ofLeagues = {
    ...data,
    games: data.games.filter(
      ({ summary }) => prefs.leagues.has(summary.league) && !isUnneeded(summary),
    ),
  };
  const [nav] = await db
    .select({
      prev: sql`max(${games.gameDate}) filter (where ${games.gameDate} < ${date})`.mapWith(
        games.gameDate,
      ),
      next: sql`min(${games.gameDate}) filter (where ${games.gameDate} > ${date})`.mapWith(
        games.gameDate,
      ),
    })
    .from(games)
    .where(and(inArray(games.league, [...prefs.leagues]), notUnneeded));
  return {
    gameDate: date,
    prevGameDate: nav?.prev ?? null,
    nextGameDate: nav?.next ?? null,
    games: dayGames(ofLeagues, prefs),
  };
}

// null: no game with that ID.
export async function loadGame(
  db: Db,
  gameId: PublicId,
  prefs: Prefs,
): Promise<GameResponse | null> {
  const box = await loadBoxScore(db, gameId, prefs);
  if (!box) return null;
  return {
    ...box.game.summary,
    rows: boxScoreRows(box, prefs).map((r) => ({
      ...playerRow(r),
      shown: r.shown,
      positionGroup: r.player.positionGroup,
    })),
    periodScores: box.game.periodScores,
  };
}
