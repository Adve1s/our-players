import {
  type EndedIn,
  type GameStanding,
  type GameStatus,
  isShown,
  type League,
  type PeriodScore,
  type PlayoffGame,
  type PositionGroup,
  type Prefs,
  type PublicId,
  type SeasonType,
  type SelectablePlayer,
  type StatLine,
} from '@our-players/shared';

export type DayTeam = {
  id: number;
  abbrev: string;
  publicId?: PublicId;
  standing?: GameStanding | null; // its record from before the game
};
export type DayGame = {
  publicId: PublicId;
  league: League;
  status: GameStatus;
  seasonType: SeasonType;
  gameDate: string;
  startTimeUtc: string;
  away: DayTeam;
  home: DayTeam;
  awayScore: number | null;
  homeScore: number | null;
  endedIn: EndedIn | null;
  periodScores: PeriodScore[] | null;
  // A FINAL game can be stored before its box score; until then its shown players are upcoming, not out of the lineup (D-049).
  boxScoreStored: boolean;
  playoff?: PlayoffGame | null;
};
export type DayPlayer = SelectablePlayer & {
  firstName: string;
  lastName: string;
  positionGroup: PositionGroup | null;
  currentTeamId: number | null;
};
export type DayLine = StatLine & { teamId: number };
export type DayRow = { player: DayPlayer; team: DayTeam } & (
  | { kind: 'line'; line: DayLine }
  | { kind: 'dnp'; reason: string | null }
  | { kind: 'not-in-lineup' }
  | { kind: 'upcoming' }
);

// Within a team: played skaters and basketball players by points, then goalies, then DNP, then not in lineup, then upcoming.
function rank(row: DayRow): [number, number] {
  if (row.kind === 'dnp') return [2, 0];
  if (row.kind === 'not-in-lineup') return [3, 0];
  if (row.kind === 'upcoming') return [4, 0];
  const { line } = row;
  if (line.kind === 'hockey_goalie') return [1, 0];
  return [0, line.played ? -line.stats.points : 0];
}

// Ties broken by public ID so the order is the same on every run.
export const byStartTime = (a: DayGame, b: DayGame): number =>
  a.startTimeUtc.localeCompare(b.startTimeUtc) || a.publicId.localeCompare(b.publicId);

type Day = { games: DayGame[]; lines: DayLine[]; players: DayPlayer[] };

// Grouped once per request: searching the day's lines for every player of every game took most of a busy day's time.
function linesByPlayer(lines: readonly DayLine[]): ReadonlyMap<PublicId, DayLine[]> {
  const byPlayer = new Map<PublicId, DayLine[]>();
  for (const line of lines) {
    const own = byPlayer.get(line.playerPublicId);
    if (own) own.push(line);
    else byPlayer.set(line.playerPublicId, [line]);
  }
  return byPlayer;
}

// One player's row in one game: his line there if any; otherwise, for a shown player only, the absence rows.
// `lines`: all of his lines that day, undefined if none.
function playerRows(
  lines: readonly DayLine[] | undefined,
  game: DayGame,
  player: DayPlayer,
  shown: boolean,
): DayRow[] {
  const teams = [game.away, game.home];
  const team = (id: number) => teams.find((t) => t.id === id);
  const line = lines?.find((l) => l.gamePublicId === game.publicId);
  if (line) {
    const t = team(line.teamId);
    if (!t)
      throw new Error(
        `stat line ${game.publicId}/${player.publicId}: team ${line.teamId} not in the game`,
      );
    return line.played
      ? [{ player, team: t, kind: 'line', line }]
      : [{ player, team: t, kind: 'dnp', reason: line.dnpReason }];
  }
  if (!shown) return [];
  // shortcut: the current team, not the team on that date, so older dates can be wrong after a trade (VISION §4.1); upgrade if rosters are kept per date
  const t = player.currentTeamId === null ? undefined : team(player.currentTeamId);
  // A line elsewhere that day means he played for another team (traded since), not that he sat out.
  if (!t || lines) return [];
  // D-049: absence from a stored FINAL box score means not in lineup; with no box score yet he's upcoming.
  if (game.boxScoreStored) {
    return game.status === 'FINAL' ? [{ player, team: t, kind: 'not-in-lineup' }] : [];
  }
  return game.status === 'SCHEDULED' || game.status === 'LIVE' || game.status === 'FINAL'
    ? [{ player, team: t, kind: 'upcoming' }]
    : [];
}

// Away team first, then `before` (if any), then rank(), ties by public ID.
function rowOrder<R extends DayRow>(game: DayGame, before: (a: R, b: R) => number = () => 0) {
  const teams = [game.away, game.home];
  return (a: R, b: R): number => {
    const [ka, pa] = rank(a);
    const [kb, pb] = rank(b);
    return (
      teams.indexOf(a.team) - teams.indexOf(b.team) ||
      before(a, b) ||
      ka - kb ||
      pa - pb ||
      a.player.publicId.localeCompare(b.player.publicId)
    );
  };
}

// VISION §4.1's rows for one game day; S06's /v1/days reuses this so the recap and the app can't drift.
export function gameDayRows(day: Day, prefs: Prefs): { game: DayGame; rows: DayRow[] }[] {
  const shown = day.players.filter((p) => isShown(p, prefs));
  const lines = linesByPlayer(day.lines);
  return [...day.games]
    .sort(byStartTime)
    .map((game) => ({
      game,
      rows: shown
        .flatMap((p) => playerRows(lines.get(p.publicId), game, p, true))
        .sort(rowOrder(game)),
    }))
    .filter((g) => g.rows.length > 0);
}

// /v1/games' rows: every line of the game, shown or not, plus the shown players' absence rows; shown first per team.
export function boxScoreRows(
  day: Day,
  game: DayGame,
  prefs: Prefs,
): (DayRow & { shown: boolean })[] {
  const lines = linesByPlayer(day.lines);
  // Only this game's players and shown players can have a row; the rest of the day's ~1,000 are skipped.
  const inGame = new Set(
    day.lines.filter((l) => l.gamePublicId === game.publicId).map((l) => l.playerPublicId),
  );
  return day.players
    .filter((player) => inGame.has(player.publicId) || isShown(player, prefs))
    .flatMap((player) => {
      const shown = isShown(player, prefs);
      return playerRows(lines.get(player.publicId), game, player, shown).map((row) => ({
        ...row,
        shown,
      }));
    })
    .sort(rowOrder(game, (a, b) => Number(b.shown) - Number(a.shown)));
}
