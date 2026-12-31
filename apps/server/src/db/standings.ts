import { isDeepStrictEqual } from 'node:util';
import {
  type GameStanding,
  type League,
  type PastRecord,
  type Standing,
  standingSchema,
  type TeamRecord,
} from '@our-players/shared';
import { and, eq, gt, gte, inArray, lt, min, ne, notInArray, type SQL, sql } from 'drizzle-orm';
import * as z from 'zod';
import type { Db } from './client';
import { playedOrPlaying } from './games';
import { games, standings, teams } from './schema';
import { conflictUpdate, lastByKey } from './upsert';

// A replaced team leaves one row behind; more than two missing means the source cut its table short.
const MAX_REMOVED = 2;

type TeamRef = Pick<Standing, 'teamExternalId' | 'teamAbbrev'>;

const leagueTeams = (db: Db, league: League) =>
  db
    .select({ id: teams.id, externalId: teams.externalId, abbrev: teams.abbrev })
    .from(teams)
    .where(eq(teams.league, league));

// The NHL standings give no team ID, so only there the abbreviation decides.
const isTeam = (team: { externalId: string; abbrev: string }, ref: TeamRef): boolean =>
  ref.teamExternalId === null
    ? team.abbrev === ref.teamAbbrev
    : team.externalId === ref.teamExternalId;

export async function upsertStandings(
  db: Db,
  league: League,
  rows: readonly Standing[],
): Promise<number> {
  if (rows.length === 0) return 0;
  const stored = await leagueTeams(db, league);
  // Every row is checked before anything is written: one unknown team rejects the batch.
  const values = rows.map((r) => {
    const { teamExternalId, teamAbbrev, ...row } = r;
    // The API parses what it reads, so a value out of range must not get in.
    const checked = standingSchema.safeParse(r);
    if (!checked.success) {
      throw new Error(`standings ${league}/${teamAbbrev}: ${z.prettifyError(checked.error)}`);
    }
    const [team, other] = stored.filter((t) => isTeam(t, { teamExternalId, teamAbbrev }));
    if (!team) throw new Error(`unknown team ${league}/${teamAbbrev}`);
    if (other) throw new Error(`ambiguous team ${league}/${teamAbbrev}`);
    return { ...row, teamId: team.id };
  });
  // A row the new table no longer has would stay in the public table for good. Last season's rows stay: a new
  // season's table can start with only some of the teams.
  const seasons = values.map((v) => v.season).sort();
  const stale = and(
    inArray(
      standings.teamId,
      stored.map((t) => t.id),
    ),
    notInArray(
      standings.teamId,
      values.map((v) => v.teamId),
    ),
    gte(standings.season, seasons[0] as string),
  );
  return db.transaction(async (tx) => {
    const removed = await tx.delete(standings).where(stale).returning({ teamId: standings.teamId });
    if (removed.length > MAX_REMOVED) {
      throw new Error(`standings ${league}: the new table leaves out ${removed.length} teams`);
    }
    const written = await tx
      .insert(standings)
      .values(lastByKey(values, (v) => String(v.teamId)))
      .onConflictDoUpdate({
        target: standings.teamId,
        ...conflictUpdate(
          standings,
          [
            'season',
            'fullName',
            'conference',
            'division',
            'conferenceRank',
            'divisionRank',
            'wildcardRank',
            'gamesPlayed',
            'wins',
            'losses',
            'otLosses',
            'points',
            'winPct',
            'gamesBehind',
            'scoredPerGame',
            'allowedPerGame',
            'lastTen',
            'streak',
            'home',
            'away',
          ],
          'updatedAt',
        ),
      })
      .returning({ teamId: standings.teamId });
    return removed.length + written.length;
  });
}

type GameRow = typeof games.$inferSelect;

const beforeFirstGame = (league: League): GameStanding => ({
  wins: 0,
  losses: 0,
  otLosses: league === 'NHL' ? 0 : null,
  place: null,
});

const sameRecord = (a: TeamRecord, b: TeamRecord): boolean =>
  a.wins === b.wins && a.losses === b.losses && a.otLosses === b.otLosses;

// When each team's first regular-season game of a season starts, among the games stored.
async function firstStarts(
  db: Db,
  league: League,
  list: readonly GameRow[],
): Promise<(teamId: number, season: string) => Date | undefined> {
  const seasons = [...new Set(list.map((g) => g.season))];
  const starts = new Map<string, Date>();
  for (const teamId of [games.homeTeamId, games.awayTeamId]) {
    const rows = await db
      .select({ teamId, season: games.season, start: min(games.startTimeUtc) })
      .from(games)
      .where(
        and(
          eq(games.league, league),
          eq(games.seasonType, 'REG'),
          inArray(games.season, seasons),
          playedOrPlaying,
        ),
      )
      .groupBy(teamId, games.season);
    for (const { teamId, season, start } of rows) {
      const key = `${season}/${teamId}`;
      const other = starts.get(key);
      if (start && (!other || start < other)) starts.set(key, start);
    }
  }
  return (teamId, season) => starts.get(`${season}/${teamId}`);
}

// Sets both sides of each game to what `standingFor` gives: null clears, `stored` leaves it as it is.
async function writeGameStandings(
  db: Db,
  list: readonly GameRow[],
  standingFor: (game: GameRow, teamId: number, stored: GameStanding | null) => GameStanding | null,
): Promise<number> {
  // Every game is worked out before anything is written: one that throws rejects the batch.
  const changed = list.flatMap((game) => {
    const { homeStanding, awayStanding } = game;
    const next = {
      homeStanding: standingFor(game, game.homeTeamId, homeStanding),
      awayStanding: standingFor(game, game.awayTeamId, awayStanding),
    };
    // Ignores key order, which jsonb does not keep.
    return isDeepStrictEqual(next, { homeStanding, awayStanding }) ? [] : [{ id: game.id, next }];
  });
  for (const { id, next } of changed) {
    await db
      .update(games)
      .set({ ...next, updatedAt: sql`now()` })
      .where(eq(games.id, id));
  }
  return changed.length;
}

const selectGames = (db: Db, league: League, where: SQL | undefined) =>
  db
    .select()
    .from(games)
    .where(and(eq(games.league, league), ne(games.seasonType, 'PRE'), where));

const DAY_MS = 24 * 60 * 60 * 1000;

// Regular-season games on both sides of now. A day's grace lets a source put up its first table;
// a week back is enough, since only a break without games is longer.
export async function isMidSeason(db: Db, league: League, now: Date): Promise<boolean> {
  const regular = and(eq(games.league, league), eq(games.seasonType, 'REG'));
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS);
  const played = await db.$count(
    games,
    and(
      regular,
      playedOrPlaying,
      gt(games.startTimeUtc, daysAgo(7)),
      lt(games.startTimeUtc, daysAgo(1)),
    ),
  );
  const ahead = await db.$count(
    games,
    and(regular, eq(games.status, 'SCHEDULED'), gt(games.startTimeUtc, now)),
  );
  return played > 0 && ahead > 0;
}

// Gives every game still to come the current table's records. A game past its start is never
// touched again, so it keeps the records its teams took into it.
// sourceRead: whether this run got the source's answer, an empty one included.
export async function freezeUpcoming(
  db: Db,
  league: League,
  now: Date,
  { sourceRead = true } = {},
): Promise<number> {
  const upcoming = await selectGames(
    db,
    league,
    and(eq(games.status, 'SCHEDULED'), gt(games.startTimeUtc, now)),
  );
  const table = new Map((await db.select().from(standings)).map((row) => [row.teamId, row]));
  const firstStart = await firstStarts(db, league, upcoming);
  return writeGameStandings(db, upcoming, (game, teamId) => {
    const row = table.get(teamId);
    if (row?.season === game.season) {
      if (row.gamesPlayed === 0) return beforeFirstGame(league);
      const { wins, losses, otLosses, conference, conferenceRank } = row;
      return { wins, losses, otLosses, place: { conference, rank: conferenceRank } };
    }
    // No table and no answer either: the season may be on without its games stored here.
    if (!row && !sourceRead) return null;
    // The table is still last season's, or missing: only a team yet to play has a known
    // record. Null also clears a 0-0 frozen before the team's first game started.
    const first = firstStart(teamId, game.season);
    const started = first !== undefined && first <= now;
    return game.seasonType === 'REG' && !started ? beforeFirstGame(league) : null;
  });
}

// Gives the day's finished games the source's own records from before them.
export async function fillPast(
  db: Db,
  league: League,
  date: string,
  records: readonly PastRecord[],
): Promise<number> {
  const finals = await selectGames(
    db,
    league,
    and(eq(games.status, 'FINAL'), eq(games.gameDate, date)),
  );
  const teamById = new Map((await leagueTeams(db, league)).map((t) => [t.id, t]));
  const firstStart = await firstStarts(db, league, finals);
  return writeGameStandings(db, finals, (game, teamId, stored) => {
    const team = teamById.get(teamId);
    const record = records.find((r) => r.season === game.season && team && isTeam(team, r));
    if (record) {
      const { standing } = record;
      // The NBA's past records carry no place; a frozen one is still right if the record is.
      return standing.place === null && stored && sameRecord(stored, standing) ? stored : standing;
    }
    // Not every NBA game carries records: the Cup final has none.
    if (league === 'NBA') return stored;
    // An NHL table lists every team, so a gap means a changed abbreviation or the wrong season.
    if (records.length > 0) throw new Error(`no past record for NHL/${team?.abbrev}`);
    const first = firstStart(teamId, game.season);
    const playedBefore = first !== undefined && first < game.startTimeUtc;
    return game.seasonType === 'REG' && !playedBefore ? beforeFirstGame(league) : stored;
  });
}
