import {
  type GameSummary,
  isShown,
  type LineStats,
  type PeriodScore,
  type PositionGroup,
  type Prefs,
  type PublicId,
  type SelectablePlayer,
} from '@our-players/shared';

type Side = 'away' | 'home';
export type DayGame = {
  summary: GameSummary;
  awayTeamId: number;
  homeTeamId: number;
  periodScores: PeriodScore[] | null;
  // A FINAL game can be stored before its box score; until then its shown players are upcoming, not out of the lineup (D-049).
  boxScoreStored: boolean;
};
export type DayPlayer = SelectablePlayer & {
  firstName: string;
  lastName: string;
  positionGroup: PositionGroup | null;
  currentTeamId: number | null;
};
export type DayLine = {
  gamePublicId: PublicId;
  playerPublicId: PublicId;
  teamId: number;
  dnpReason: string | null;
  line: LineStats | null; // null: he did not play
};
export type DayRow = { player: DayPlayer; side: Side } & (
  | { kind: 'line'; line: LineStats }
  | { kind: 'dnp'; reason: string | null }
  | { kind: 'not-in-lineup' }
  | { kind: 'upcoming' }
);

// Within a team: played skaters and basketball players by points, then goalies, then DNP, then not in lineup, then upcoming.
function rank(row: DayRow): [number, number] {
  if (row.kind === 'dnp') return [2, 0];
  if (row.kind === 'not-in-lineup') return [3, 0];
  if (row.kind === 'upcoming') return [4, 0];
  return row.line.kind === 'hockey_goalie' ? [1, 0] : [0, -row.line.stats.points];
}

// Ties broken by public ID so the order is the same on every run.
export const byStartTime = (a: DayGame, b: DayGame): number =>
  a.summary.startTimeUtc.localeCompare(b.summary.startTimeUtc) ||
  a.summary.id.localeCompare(b.summary.id);

export type Day = { games: DayGame[]; lines: DayLine[]; players: DayPlayer[] };
// `lines` also has the day's other lines of a shown player who has none in this game.
export type BoxScore = { game: DayGame; lines: DayLine[]; players: DayPlayer[] };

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
  const { id, status } = game.summary;
  const sideOf = (teamId: number | null): Side | undefined =>
    teamId === game.awayTeamId ? 'away' : teamId === game.homeTeamId ? 'home' : undefined;
  const own = lines?.find((l) => l.gamePublicId === id);
  if (own) {
    const side = sideOf(own.teamId);
    if (!side)
      throw new Error(`stat line ${id}/${player.publicId}: team ${own.teamId} not in the game`);
    return own.line
      ? [{ player, side, kind: 'line', line: own.line }]
      : [{ player, side, kind: 'dnp', reason: own.dnpReason }];
  }
  if (!shown) return [];
  // shortcut: the current team, not the team on that date, so older dates can be wrong after a trade (VISION §4.1); upgrade if rosters are kept per date
  const side = sideOf(player.currentTeamId);
  // A line elsewhere that day means he played for another team (traded since), not that he sat out.
  if (!side || lines) return [];
  // D-049: absence from a stored FINAL box score means not in lineup; with no box score yet he's upcoming.
  if (game.boxScoreStored) {
    return status === 'FINAL' ? [{ player, side, kind: 'not-in-lineup' }] : [];
  }
  return status === 'SCHEDULED' || status === 'LIVE' || status === 'FINAL'
    ? [{ player, side, kind: 'upcoming' }]
    : [];
}

// Away team first, then `before` (if any), then rank(), ties by public ID.
function rowOrder<R extends DayRow>(before: (a: R, b: R) => number = () => 0) {
  return (a: R, b: R): number => {
    const [ka, pa] = rank(a);
    const [kb, pb] = rank(b);
    return (
      a.side.localeCompare(b.side) ||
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
      rows: shown.flatMap((p) => playerRows(lines.get(p.publicId), game, p, true)).sort(rowOrder()),
    }))
    .filter((g) => g.rows.length > 0);
}

// /v1/games' rows: every line of the game, shown or not, plus the shown players' absence rows; shown first per team.
export function boxScoreRows(box: BoxScore, prefs: Prefs): (DayRow & { shown: boolean })[] {
  const lines = linesByPlayer(box.lines);
  return box.players
    .flatMap((player) => {
      const shown = isShown(player, prefs);
      return playerRows(lines.get(player.publicId), box.game, player, shown).map((row) => ({
        ...row,
        shown,
      }));
    })
    .sort(rowOrder((a, b) => Number(b.shown) - Number(a.shown)));
}
