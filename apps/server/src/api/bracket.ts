import {
  type BracketResponse,
  type BracketSeries,
  type Conference,
  conferenceSchema,
  type GameSummary,
  type League,
  PLAY_IN,
  type PublicId,
  SERIES_WINS,
  teamPublicId,
} from '@our-players/shared';
import { and, asc, eq, isNotNull, ne } from 'drizzle-orm';
import type { Db } from '../db/client';
import { games, standings, teams } from '../db/schema';
import { awayTeam, homeTeam } from '../db/teams';
import { gameSummaryFields, toGameSummary } from './game-summary';
import { secured } from './secured';

type Row = typeof standings.$inferSelect;
type GameRow = typeof games.$inferSelect & { summary: GameSummary };
// One spot of a series: the place that earned it, and its team once known.
type Spot = { seed: string | null; teamId: number | null };
type Slot = { conference: Conference | null; top: Spot; bottom: Spot };
// Two teams' games of one round, by start.
type Played = { teamIds: [number, number]; games: GameRow[] };

// From early March, when the race is on: every team with about three quarters of its games played. Before that who
// would meet says little, and the app offers no bracket.
const PROJECTED_FROM = 60;

const OPEN: Spot = { seed: null, teamId: null };

// The first round as each league pairs it, in bracket order: neighbours meet in the next round.
const FIRST_ROUND: Record<League, (rows: Row[]) => [Spot, Spot][]> = {
  // By division: its winner against a wild card (the better winner gets the second one), its 2nd against its 3rd.
  NHL: (rows) => {
    const winners = rows.filter((r) => r.divisionRank === 1);
    return winners
      .toSorted((a, b) => (a.division ?? '').localeCompare(b.division ?? ''))
      .flatMap((winner): [Spot, Spot][] => {
        const spot = (rank: number): Spot => ({
          seed: `${winner.division?.[0]}${rank}`,
          teamId:
            rows.find((r) => r.division === winner.division && r.divisionRank === rank)?.teamId ??
            null,
        });
        const best = winners.every((w) => w.conferenceRank >= winner.conferenceRank);
        const wildcard = best ? 2 : 1;
        return [
          [
            spot(1),
            {
              seed: `WC${wildcard}`,
              teamId: rows.find((r) => r.wildcardRank === wildcard)?.teamId ?? null,
            },
          ],
          [spot(2), spot(3)],
        ];
      });
  },
  // The play-in decides the 7th and 8th seed, so until round 1 is set they are open.
  NBA: (rows) =>
    [
      [1, 8],
      [4, 5],
      [3, 6],
      [2, 7],
    ].map((pair) => pair.map((rank) => nbaSpot(rows, rank, rank <= 6)) as [Spot, Spot]),
};

const nbaSpot = (rows: Row[], rank: number, known: boolean): Spot => ({
  seed: String(rank),
  teamId: (known && rows.find((r) => r.conferenceRank === rank)?.teamId) || null,
});

function bySeries(list: GameRow[]): Played[] {
  const series = new Map<string, Played>();
  for (const g of list) {
    const teamIds = [g.homeTeamId, g.awayTeamId].sort((a, b) => a - b) as [number, number];
    const key = teamIds.join();
    const found = series.get(key);
    if (found) found.games.push(g);
    else series.set(key, { teamIds, games: [g] });
  }
  return [...series.values()];
}

// The game to open: under way, else the next one, else the last played.
const openGame = (list: GameRow[]): PublicId | null =>
  (
    list.find((g) => g.status === 'LIVE') ??
    list.find((g) => g.status === 'SCHEDULED') ??
    list.findLast((g) => g.status === 'FINAL')
  )?.publicId ?? null;

const winnerId = (g: GameRow): number =>
  (g.homeScore ?? 0) > (g.awayScore ?? 0) ? g.homeTeamId : g.awayTeamId;

// Built from our own table and games, one way for both leagues: ESPN publishes no NBA bracket. The table only draws
// round 1; the games played say who really met, so a table a day behind can't put a wrong pair in.
export function buildBracket(
  league: League,
  rows: Row[],
  playoffGames: GameRow[],
  team: (id: number) => { id: PublicId; abbrev: string },
): Pick<BracketResponse, 'state' | 'rounds'> {
  if (rows.length === 0 || rows.some((r) => r.gamesPlayed < PROJECTED_FROM))
    return { state: 'projected', rounds: [] };

  // Rounds are listed days ahead, some maybe before the regular season ends: only a game played starts the playoffs.
  const begun = playoffGames.some((g) => g.status === 'LIVE' || g.status === 'FINAL');
  // Seeds still move before the playoffs, so each team shows where it stands; after that only the series counts.
  const standing = (teamId: number | null) => {
    const row = !begun && rows.find((r) => r.teamId === teamId);
    if (!row) return {};
    const { wins, losses, points } = row;
    return { standing: { wins, losses, points, secured: secured(league, rows, row) } };
  };
  const toSeries = ({ conference, top, bottom }: Slot, list: GameRow[], needed: number) => {
    const finals = list.filter((g) => g.status === 'FINAL');
    const side = ({ seed, teamId }: Spot) => ({
      seed,
      team: teamId === null ? null : team(teamId),
      wins: finals.filter((g) => winnerId(g) === teamId).length,
      ...standing(teamId),
    });
    const sides = { top: side(top), bottom: side(bottom) };
    const winner = (['top', 'bottom'] as const).find((s) => sides[s].wins >= needed) ?? null;
    return {
      conference,
      ...sides,
      winner,
      gameId: openGame(list),
      games: list.map((g) => g.summary),
    } satisfies BracketSeries;
  };
  const conferenceRows = (conference: Conference) =>
    rows.filter((r) => r.conference === conference);
  const ofRound = (round: number) => bySeries(playoffGames.filter((g) => g.playoffRound === round));

  const rounds: BracketResponse['rounds'] = [];

  if (league === 'NBA') {
    const playIn = playoffGames.filter((g) => g.playoffRound === PLAY_IN);
    const series = conferenceSchema.options.flatMap((conference) => {
      const own = conferenceRows(conference);
      return [1, 2, 3].flatMap((n) => {
        const game = playIn.find(
          (g) => g.playoffGame === n && own.some((r) => r.teamId === g.homeTeamId),
        );
        // Its home team is the better placed one; the last game's sides come from the other two.
        const ranks = n === 1 ? [7, 8] : n === 2 ? [9, 10] : null;
        const spot = (i: 0 | 1, teamId: number | undefined): Spot =>
          teamId === undefined
            ? ranks
              ? nbaSpot(own, ranks[i] as number, true)
              : OPEN
            : { seed: ranks ? String(ranks[i]) : null, teamId };
        if (!game && !ranks && !begun) return [];
        const slot = {
          conference,
          top: spot(0, game?.homeTeamId),
          bottom: spot(1, game?.awayTeamId),
        };
        return [toSeries(slot, game ? [game] : [], 1)];
      });
    });
    rounds.push({ round: PLAY_IN, series });
  }

  // Round 1: each series played goes to the slot drawn for its teams, else for its better seed, and only then for the
  // other: a table a day behind may have the wild cards the wrong way round.
  let slots: Slot[] = conferenceSchema.options.flatMap((conference) =>
    FIRST_ROUND[league](conferenceRows(conference)).map(([top, bottom]) => ({
      conference,
      top,
      bottom,
    })),
  );
  const open = ofRound(1);
  const played = new Map<Slot, Played>();
  for (const drawn of [['top', 'bottom'], ['top'], ['bottom']] as const)
    for (const slot of slots) {
      if (played.has(slot)) continue;
      const i = open.findIndex(({ teamIds }) =>
        drawn.every((side) => teamIds.some((id) => id === slot[side].teamId)),
      );
      if (i >= 0) played.set(slot, open.splice(i, 1)[0] as Played);
    }

  for (let round = 1; slots.length > 0; round++) {
    const series = slots.map((slot) => {
      const found = played.get(slot);
      if (found) {
        const [a, b] = found.teamIds;
        // A team the table drew keeps its side; the other side gets the other team.
        const topId =
          slot.top.teamId === a || slot.bottom.teamId === b
            ? a
            : slot.top.teamId === b || slot.bottom.teamId === a
              ? b
              : a;
        slot.top = { ...slot.top, teamId: topId };
        slot.bottom = { ...slot.bottom, teamId: topId === a ? b : a };
      }
      return toSeries(slot, found?.games ?? [], SERIES_WINS);
    });
    rounds.push({ round, series });
    if (!begun || series.length === 1) break;

    // The next round: two neighbours' winners. Its own games name them too, should a win be missing here.
    const next = ofRound(round + 1);
    const feeders = slots;
    slots = [];
    for (let i = 0; i + 1 < feeders.length; i += 2) {
      const pair = [feeders[i], feeders[i + 1]] as [Slot, Slot];
      const spotsOf = ({ top, bottom }: Slot) => [top, bottom];
      const found = next.find(({ teamIds }) =>
        pair.every((f) => spotsOf(f).some((s) => s.teamId !== null && teamIds.includes(s.teamId))),
      );
      const through = (feeder: Slot, s: BracketSeries | undefined): Spot =>
        spotsOf(feeder).find(
          (spot) => spot.teamId !== null && found?.teamIds.includes(spot.teamId),
        ) ?? (s?.winner ? feeder[s.winner] : OPEN);
      const slot: Slot = {
        conference: pair[0].conference === pair[1].conference ? pair[0].conference : null,
        top: { ...through(pair[0], series[i]) },
        bottom: { ...through(pair[1], series[i + 1]) },
      };
      if (found) played.set(slot, found);
      slots.push(slot);
    }
  }

  const final = rounds.at(-1);
  const finished = final?.series.length === 1 && final.series[0]?.winner !== null;
  return {
    state: !begun ? 'projected' : finished ? 'finished' : 'started',
    rounds,
  };
}

// The season is the stored table's, so the summer keeps the finished bracket until a new table comes.
export async function loadBracket(db: Db, league: League): Promise<BracketResponse> {
  const rows = await db
    .select({ standing: standings, team: teams })
    .from(standings)
    .innerJoin(teams, eq(teams.id, standings.teamId))
    .where(eq(teams.league, league));
  const season = rows[0]?.standing.season ?? null;
  if (season === null) return { league, season, state: 'projected', rounds: [] };
  const played = await db
    .select({ game: games, summary: gameSummaryFields })
    .from(games)
    .innerJoin(homeTeam, eq(homeTeam.id, games.homeTeamId))
    .innerJoin(awayTeam, eq(awayTeam.id, games.awayTeamId))
    .where(
      and(
        eq(games.league, league),
        eq(games.season, season),
        isNotNull(games.playoffRound),
        ne(games.status, 'CANCELLED'),
      ),
    )
    .orderBy(asc(games.startTimeUtc), asc(games.publicId));
  const byId = new Map(rows.map((r) => [r.team.id, r.team]));
  const team = (id: number) => {
    const found = byId.get(id);
    if (!found) throw new Error(`bracket ${league}: team ${id} is not in the table`);
    return { id: teamPublicId(league, found.externalId), abbrev: found.abbrev };
  };
  return {
    league,
    season,
    ...buildBracket(
      league,
      rows.map((r) => r.standing),
      played.map(({ game, summary }) => ({ ...game, summary: toGameSummary(summary) })),
      team,
    ),
  };
}
