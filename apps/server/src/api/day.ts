import {
  type DayGameResponse,
  type DayResponse,
  type GameResponse,
  isShown,
  type PlayerRow,
  type Prefs,
} from '@our-players/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { isUnneeded, notUnneeded } from '../db/playoffs';
import { games } from '../db/schema';
import {
  boxScoreRows,
  byStartTime,
  type DayGame,
  type DayLine,
  type DayRow,
  type DayTeam,
  gameDayRows,
} from '../game-day-rows';
import { loadRecap } from '../recap';

type Recap = Awaited<ReturnType<typeof loadRecap>>;
type Line = Extract<PlayerRow, { type: 'line' }>['line'];

// gameDayRows and boxScoreRows only make a line row from a played line; the switch lets TS pair each kind with its stats.
function contractLine(line: DayLine): Line {
  if (!line.played) throw new Error(`line ${line.gamePublicId}/${line.playerPublicId}: not played`);
  switch (line.kind) {
    case 'hockey_skater':
      return { kind: line.kind, stats: line.stats };
    case 'hockey_goalie':
      return { kind: line.kind, stats: line.stats };
    case 'basketball_player':
      return { kind: line.kind, stats: line.stats };
  }
}

function playerRow(game: DayGame, row: DayRow): PlayerRow {
  const side = row.team.id === game.away.id ? 'away' : 'home';
  const { publicId: id, firstName, lastName, nationality } = row.player;
  const player = { id, firstName, lastName, nationality };
  switch (row.kind) {
    case 'line':
      return { type: 'line', side, player, line: contractLine(row.line) };
    case 'dnp':
      return { type: 'dnp', side, player, reason: row.reason };
    case 'not-in-lineup':
      return { type: 'not-in-lineup', side, player };
    case 'upcoming':
      return { type: 'upcoming', side, player };
  }
}

// Games with shown rows first, then the rest by start time, so the app splits one list on rows.length.
export function dayGames(data: Recap, prefs: Prefs): DayGameResponse[] {
  const shown = gameDayRows(data, prefs);
  const shownIds = new Set(shown.map((s) => s.game.publicId));
  const rest = data.games
    .filter((g) => !shownIds.has(g.publicId))
    .sort(byStartTime)
    .map((game) => ({ game, rows: [] }));
  return [...shown, ...rest].map(({ game, rows }) => ({
    ...summary(game),
    rows: rows.map((r) => playerRow(game, r)),
  }));
}

const teamScore = ({ publicId, abbrev, standing }: DayTeam, score: number | null) => ({
  id: publicId,
  abbrev,
  score,
  standing: standing ?? null,
});

function summary(game: DayGame) {
  return {
    id: game.publicId,
    league: game.league,
    seasonType: game.seasonType,
    gameDate: game.gameDate,
    startTimeUtc: game.startTimeUtc,
    status: game.status,
    endedIn: game.endedIn,
    away: teamScore(game.away, game.awayScore),
    home: teamScore(game.home, game.homeScore),
    playoff: game.playoff ?? null,
  };
}

export async function loadDay(db: Db, date: string, prefs: Prefs): Promise<DayResponse> {
  const data = await loadRecap(db, date, (player) => isShown(player, prefs));
  const ofLeagues = {
    ...data,
    games: data.games.filter((g) => prefs.leagues.has(g.league) && !isUnneeded(g)),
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
export async function loadGame(db: Db, gameId: string, prefs: Prefs): Promise<GameResponse | null> {
  const [found] = await db
    .select({ gameDate: games.gameDate })
    .from(games)
    .where(eq(games.publicId, gameId));
  if (!found) return null;
  // The whole day, not one game: "played for another team that day" needs every line of the date.
  const data = await loadRecap(db, found.gameDate);
  const stored = data.games.find((g) => g.publicId === gameId);
  if (!stored) throw new Error(`game ${gameId}: not in its own day ${found.gameDate}`);
  return {
    ...summary(stored),
    rows: boxScoreRows(data, stored, prefs).map((r) => ({
      ...playerRow(stored, r),
      shown: r.shown,
      positionGroup: r.player.positionGroup,
    })),
    periodScores: stored.periodScores,
  };
}
