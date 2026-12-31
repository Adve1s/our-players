import {
  type CountryCode,
  dnpText,
  finalLabel,
  type GameSummary,
  isShown,
  type LineStats,
  leagueSchema,
  lineText,
  type Prefs,
  type PublicId,
  parseStatPayload,
  upcomingText,
} from '@our-players/shared';
import { and, eq, inArray, ne, or, type SQL } from 'drizzle-orm';
import { gameSummaryFields, toGameSummary } from './api/game-summary';
import type { Db } from './db/client';
import { notUnneeded } from './db/playoffs';
import { games, players, statLines } from './db/schema';
import { awayTeam, homeTeam } from './db/teams';
import type {
  BoxScore,
  Day,
  DayGame,
  DayLine,
  DayPlayer,
  DayRow,
  gameDayRows,
} from './game-day-rows';
import { printable } from './log';

// 42P01 undefined_table; drizzle wraps the driver's error in `cause`.
const neverMigrated = (e: unknown) =>
  e instanceof Error && (e.cause as { code?: unknown } | undefined)?.code === '42P01';

type StoredGame = DayGame & { id: number };

// The games a list of days may show: of the leagues the user follows, without a decided series' leftovers.
export const listed = (prefs: Prefs) => and(inArray(games.league, [...prefs.leagues]), notUnneeded);

async function loadGames(db: Db, where: SQL | undefined): Promise<StoredGame[]> {
  const rows = await db
    .select({
      ...gameSummaryFields,
      id: games.id,
      awayTeamId: games.awayTeamId,
      homeTeamId: games.homeTeamId,
      periodScores: games.periodScores,
      boxscoreFetchedAt: games.boxscoreFetchedAt,
    })
    .from(games)
    .innerJoin(homeTeam, eq(homeTeam.id, games.homeTeamId))
    .innerJoin(awayTeam, eq(awayTeam.id, games.awayTeamId))
    .where(where);
  return rows.map((g) => ({
    summary: toGameSummary(g),
    id: g.id,
    awayTeamId: g.awayTeamId,
    homeTeamId: g.homeTeamId,
    periodScores: g.periodScores,
    boxScoreStored: g.boxscoreFetchedAt !== null,
  }));
}

async function loadLines(
  db: Db,
  where: SQL | undefined,
): Promise<(DayLine & { playerId: number })[]> {
  const rows = await db
    .select({
      gamePublicId: games.publicId,
      playerId: players.id,
      playerPublicId: players.publicId,
      teamId: statLines.teamId,
      dnpReason: statLines.dnpReason,
      kind: statLines.kind,
      played: statLines.played,
      stats: statLines.stats,
    })
    .from(statLines)
    .innerJoin(games, eq(games.id, statLines.gameId))
    .innerJoin(players, eq(players.id, statLines.playerId))
    .where(where);
  return rows.map(({ kind, played, stats, ...l }) => ({
    ...l,
    // TS can't tie a row's kind to its parsed stats, so the union is asserted.
    line: played ? ({ kind, stats: parseStatPayload(kind, stats) } as LineStats) : null,
  }));
}

const loadPlayers = (db: Db, where: SQL | undefined): Promise<(DayPlayer & { id: number })[]> =>
  db
    .select({
      id: players.id,
      publicId: players.publicId,
      league: players.league,
      nationality: players.nationality,
      firstName: players.firstName,
      lastName: players.lastName,
      positionGroup: players.positionGroup,
      currentTeamId: players.currentTeamId,
    })
    .from(players)
    .where(where);

// The day's listed games, and of the players involved (those with a line plus those whose current team plays) the
// shown ones with their lines.
export async function loadRecap(db: Db, date: string, prefs: Prefs): Promise<Day> {
  const dayGames = await loadGames(db, and(listed(prefs), eq(games.gameDate, date))).catch(
    (e: unknown) => {
      throw neverMigrated(e)
        ? new Error('the database has no tables yet: run `pnpm job` (any job migrates it) first', {
            cause: e,
          })
        : e;
    },
  );
  if (dayGames.length === 0) return { games: [], lines: [], players: [] };
  const inDay = inArray(
    statLines.gameId,
    dayGames.map((g) => g.id),
  );
  // Only what isShown reads: of some 1,000 players a user follows a few, and the rest's names cost more than the search.
  const involved = await db
    .select({
      id: players.id,
      publicId: players.publicId,
      league: players.league,
      nationality: players.nationality,
    })
    .from(players)
    .where(
      or(
        inArray(
          players.currentTeamId,
          dayGames.flatMap((g) => [g.awayTeamId, g.homeTeamId]),
        ),
        inArray(players.id, db.select({ id: statLines.playerId }).from(statLines).where(inDay)),
      ),
    );
  const shown = involved.filter((p) => isShown(p, prefs)).map((p) => p.id);
  if (shown.length === 0) return { games: dayGames, lines: [], players: [] };
  return {
    games: dayGames,
    lines: await loadLines(db, and(inDay, inArray(statLines.playerId, shown))),
    players: await loadPlayers(db, inArray(players.id, shown)),
  };
}

// One game's lines, its players and both teams' current ones. null: no game with that ID.
export async function loadBoxScore(
  db: Db,
  gameId: PublicId,
  prefs: Prefs,
): Promise<BoxScore | null> {
  const [game] = await loadGames(db, eq(games.publicId, gameId));
  if (!game) return null;
  // Read before the players, or a box score stored in between brings a line without its player.
  const lines = await loadLines(db, eq(statLines.gameId, game.id));
  const played = new Set(lines.map((l) => l.playerId));
  const involved = await loadPlayers(
    db,
    or(
      inArray(players.currentTeamId, [game.awayTeamId, game.homeTeamId]),
      inArray(players.id, [...played]),
    ),
  );
  // A shown player missing here may have played for another team that day.
  const missing = involved.filter((p) => !played.has(p.id) && isShown(p, prefs)).map((p) => p.id);
  const elsewhere =
    missing.length === 0
      ? []
      : await loadLines(
          db,
          and(
            eq(games.gameDate, game.summary.gameDate),
            // This game's lines were read above; one stored since then would bring half a box score.
            ne(games.id, game.id),
            inArray(statLines.playerId, missing),
          ),
        );
  return { game, lines: [...lines, ...elsewhere], players: involved };
}

// Card text per VISION §4.1, shared with the app; the terminal joins basketball's two lines into one.
function rowText(row: DayRow, game: DayGame): string {
  switch (row.kind) {
    case 'line':
      return lineText(row.line).join(' · ');
    case 'dnp':
      return dnpText(row.reason);
    case 'not-in-lineup':
      return 'Not in lineup';
    case 'upcoming':
      return upcomingText(game.summary.status);
  }
}

function statusLabel(game: GameSummary): string {
  switch (game.status) {
    case 'FINAL':
      return finalLabel(game.endedIn);
    case 'LIVE':
      return 'Live';
    // The terminal has no viewer time zone to honor, so a start time reads in UTC.
    case 'SCHEDULED':
      return `${new Date(game.startTimeUtc).toISOString().slice(11, 16)} UTC`;
    case 'POSTPONED':
      return 'Postponed';
    case 'CANCELLED':
      return 'Cancelled';
  }
}

function header(game: GameSummary): string {
  const { away, home } = game;
  const teamsText =
    away.score === null || home.score === null
      ? `${away.abbrev} @ ${home.abbrev}`
      : `${away.abbrev} ${away.score} – ${home.score} ${home.abbrev}`;
  return `${teamsText}  ${statusLabel(game)}`;
}

// Names, abbreviations and reasons are the source's text.
const oneLine = (text: string): string => printable(text.replaceAll('\n', ' '));

export function formatRecap(
  date: string,
  countries: readonly CountryCode[],
  groups: ReturnType<typeof gameDayRows>,
): string {
  if (groups.length === 0) return `No players from ${countries.join(', ')} on ${date}.`;
  const name = (row: DayRow) => oneLine(`${row.player.firstName} ${row.player.lastName}`);
  const width = Math.max(...groups.flatMap((g) => g.rows.map((r) => name(r).length)));
  return leagueSchema.options
    .flatMap((league) => {
      const ofLeague = groups.filter((g) => g.game.summary.league === league);
      if (ofLeague.length === 0) return [];
      return [
        `${league} ${date}`,
        ...ofLeague.flatMap((g) => [
          oneLine(header(g.game.summary)),
          ...g.rows.map(
            (r) =>
              `  ${name(r).padEnd(width)}  ${oneLine(`${g.game.summary[r.side].abbrev}  ${rowText(r, g.game)}`)}`,
          ),
        ]),
      ];
    })
    .join('\n');
}
