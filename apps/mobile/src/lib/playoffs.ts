import {
  type BracketResponse,
  type BracketSeries,
  type BracketStanding,
  byRosterOrder,
  type GameLogEntry,
  type GameSummary,
  type League,
  PLAY_IN,
  playoffText,
  roundName,
  type SeasonStatsEntry,
  type TeamResponse,
} from '@our-players/shared';
import { layout, space } from '../tokens';
import { teamName, withTeamNames } from './team-names';

// The one stats rule (D-088): a player's numbers are his playoff numbers from his second playoff game on, and his
// regular season's until then, always named. One game is no form: its average is the game itself.
const PLAYOFF_GAMES = 2;
export const countsAsPlayoffs = (entry: Pick<SeasonStatsEntry, 'seasonType' | 'stats'>): boolean =>
  entry.seasonType === 'POST' && entry.stats.gamesPlayed >= PLAYOFF_GAMES;

type Game = Pick<GameSummary, 'league' | 'seasonType' | 'status' | 'playoff'> & {
  away: { abbrev: string };
  home: { abbrev: string };
};

// "Game 4 · PHI leads 3–1", for a line with no room for the round; null outside the playoffs.
export function seriesBrief(game: Game): string | null {
  const text = playoffText(game);
  if (text === null || game.playoff?.round === PLAY_IN) return text;
  return text.split(' · ').slice(1).join(' · ') || text;
}

export const spokenSeries = (game: Game): string | null =>
  playoffText(withTeamNames(game))?.replaceAll(' · ', ', ') ?? null;

type Rounds = BracketResponse['rounds'];
type Spot = BracketSeries['top'];
export type BracketRound = {
  round: number;
  east: BracketSeries[];
  west: BracketSeries[];
  final: BracketSeries | null;
};

// The newest round first, so what is played now is on top; a round without a known pair is left out:
// boxes of TBD would stand over the round being played, whose winners are bold already.
export const bracketRounds = (rounds: Rounds): BracketRound[] =>
  rounds
    .filter(({ series }) => series.some((s) => s.top.team && s.bottom.team))
    .map(({ round, series }) => ({
      round,
      east: series.filter((s) => s.conference === 'EAST'),
      west: series.filter((s) => s.conference === 'WEST'),
      final: series.find((s) => s.conference === null) ?? null,
    }))
    .reverse();

type Tree = { east: BracketSeries[][]; west: BracketSeries[][]; final: BracketSeries };
const TREE_ROUNDS = [1, 2, 3];

// The whole way to the final, each conference's rounds from the first (4, 2 and 1 series), undecided pairs too: they
// show who meets whom next. null before the playoffs, when only round 1 is known.
export function bracketTree({
  state,
  rounds,
}: Pick<BracketResponse, 'state' | 'rounds'>): Tree | null {
  if (state === 'projected') return null;
  const of = (conference: 'EAST' | 'WEST' | null, round: number) =>
    rounds.find((r) => r.round === round)?.series.filter((s) => s.conference === conference) ?? [];
  const east = TREE_ROUNDS.map((n) => of('EAST', n));
  const west = TREE_ROUNDS.map((n) => of('WEST', n));
  const final = of(null, 4)[0];
  const whole = [east, west].every((side) => side.map((r) => r.length).join() === '4,2,1');
  return whole && final ? { east, west, final } : null;
}

// The widths of a tree's tiles in `room`, round 1's (with its seeds) and a later round's; null when they don't fit.
export function treeWidths(league: League, room: number, fontScale: number) {
  const scale = Math.max(1, fontScale);
  const seed = (league === 'NHL' ? layout.seedSlot : layout.statRank) * scale + space.xs;
  // Padding, stripe and gaps, then the code and the wins.
  const later =
    2 * space.sm + layout.stripe + 3 * space.xs + (layout.abbrevSlot + layout.statGap) * scale;
  const spare = (room - 2 * layout.bracketLine - 3 * later - seed) / 3;
  return spare < 0 ? null : { first: later + seed + spare, later: later + spare };
}

// What stands beside a team: a series' wins from its first known game on; in the play-in, one game, its points, or
// from an API that sends no games its 1 or 0 once it is over. null: nothing yet.
export function spotNumber(
  round: number,
  s: BracketSeries,
  which: 'top' | 'bottom',
): number | null {
  const { team, wins } = s[which];
  if (round !== PLAY_IN) return s.gameId === null ? null : wins;
  const game = s.games?.[0];
  if (!game) return s.winner === null ? null : wins;
  return (game.home.id === team?.id ? game.home : game.away).score;
}

// A series opens as a page listing its games; the play-in's single games, and any series from an API that doesn't
// send its games, open the game itself.
export const opensSeries = (round: number, { games }: BracketSeries): boolean =>
  round !== PLAY_IN && games !== undefined && games.length > 0;

// The NBA's 7th and 8th seeds come out of the play-in.
export const spotText = (league: League, round: number, { team }: Spot): string =>
  team?.abbrev ?? (league === 'NBA' && round === 1 ? 'Play-In' : 'TBD');

// A team's season so far in the projected bracket.
export const standingText = ({ wins, losses, points }: BracketStanding): string =>
  points === null ? `${wins}–${losses}` : String(points);

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const MARKS = { spot: 'Sure of a playoff spot', seed: 'Seed locked' } as const;
export type Mark = keyof typeof MARKS;

const spokenStanding = ({ wins, losses, points, secured }: BracketStanding): string =>
  [
    points === null
      ? `${plural(wins, 'win', 'wins')}, ${plural(losses, 'loss', 'losses')}`
      : plural(points, 'point', 'points'),
    secured && MARKS[secured].toLowerCase(),
  ]
    .filter(Boolean)
    .join(', ');

const standingsOf = (rounds: Rounds) =>
  rounds.flatMap(({ series }) =>
    series.flatMap((s) => [s.top, s.bottom].flatMap((side) => side.standing ?? [])),
  );
const allLocked = (rounds: Rounds): boolean => {
  const list = standingsOf(rounds);
  return list.length > 0 && list.every((s) => s.secured === 'seed');
};

// The marks to draw and explain; none once every seed is locked, which the note says for all.
export const bracketMarks = ({ rounds }: Pick<BracketResponse, 'rounds'>): Mark[] =>
  allLocked(rounds)
    ? []
    : (['spot', 'seed'] as const).filter((m) => standingsOf(rounds).some((s) => s.secured === m));

// The play-in's last game: its sides come out of the other two, so no seed says what it decides.
export const FOR_EIGHTH = 'For the 8th seed';
export const forEighth = (round: number, s: BracketSeries): boolean =>
  round === PLAY_IN && s.top.seed === null;

export function seriesLabel(league: League, round: number, s: BracketSeries): string {
  const name = ({ team }: Spot) => (team ? teamName(league, team.abbrev) : 'a team to be decided');
  // The final's sides have no seed on screen either.
  const seeded = (spot: Spot) =>
    s.conference && spot.seed && spot.team ? `${spot.seed} ${name(spot)}` : name(spot);
  const placed = (spot: Spot) =>
    [seeded(spot), spot.standing && spokenStanding(spot.standing)].filter(Boolean).join(', ');
  const [top, bottom] = [spotNumber(round, s, 'top'), spotNumber(round, s, 'bottom')];
  // A play-in game's 1 and 0 aren't said: "won" follows.
  const scored = round === PLAY_IN ? s.games?.length : s.top.wins + s.bottom.wins > 0;
  const sides =
    scored && top !== null && bottom !== null
      ? `${seeded(s.top)} ${top}, ${seeded(s.bottom)} ${bottom}`
      : s.top.standing || s.bottom.standing
        ? `${placed(s.top)}, against ${placed(s.bottom)}`
        : `${seeded(s.top)} against ${seeded(s.bottom)}`;
  return [
    forEighth(round, s) ? FOR_EIGHTH : null,
    sides,
    s.winner ? `${name(s[s.winner])} won${round === PLAY_IN ? '' : ' the series'}` : null,
    opensSeries(round, s) ? 'open series' : s.gameId ? 'open game' : null,
  ]
    .filter((part) => part !== null)
    .join(', ');
}

const TROPHY: Record<League, string> = { NHL: 'the Stanley Cup', NBA: 'the NBA championship' };

export function bracketNote({ league, state, rounds }: BracketResponse): string | null {
  if (state === 'projected')
    return allLocked(rounds)
      ? league === 'NBA'
        ? 'The regular season is decided. The play-in settles the 7th and 8th seeds.'
        : 'The regular season is decided: every seed is locked.'
      : `If the playoffs started today, with each team’s ${league === 'NHL' ? 'points' : 'wins and losses'} so far. Teams can still move.`;
  const final = rounds.at(-1)?.series[0];
  const champion = state === 'finished' && final?.winner ? final[final.winner].team : null;
  return champion ? `The ${teamName(league, champion.abbrev)} won ${TROPHY[league]}.` : null;
}

export type StandingsView = 'table' | 'bracket';

// What the standings open on: the table, and from the first playoff game to the next season the bracket, unless the
// viewer chose or came for a team's row.
export function standingsView(
  params: { view?: unknown; team?: unknown },
  bracket: Pick<BracketResponse, 'state' | 'rounds'> | undefined,
): StandingsView {
  if (bracket?.rounds.length === 0) return 'table';
  if (params.view === 'table' || params.view === 'bracket') return params.view;
  if (params.team) return 'table';
  return bracket && bracket.state !== 'projected' ? 'bracket' : 'table';
}

type Roster = TeamResponse['roster'];

// The roster with its playoff numbers in place of the regular season's; null when nobody has any.
export function playoffRoster(roster: Roster): Roster | null {
  if (!roster.some((p) => p.playoffStats)) return null;
  return roster.map((p) => ({ ...p, seasonStats: p.playoffStats ?? null })).sort(byRosterOrder);
}

const TITLES = { PRE: 'Preseason', REG: 'Regular season', POST: 'Playoffs' } as const;

// Recent games in stretches of one season type, named once any but the regular season is in the list.
export function logGroups(
  log: readonly GameLogEntry[],
): { title: string | null; log: GameLogEntry[] }[] {
  const groups: { title: string; log: GameLogEntry[] }[] = [];
  for (const entry of log) {
    const { league, seasonType, playoff } = entry.game;
    const title = playoff?.round === PLAY_IN ? roundName(league, PLAY_IN) : TITLES[seasonType];
    const last = groups.at(-1);
    if (last?.title === title) last.log.push(entry);
    else groups.push({ title, log: [entry] });
  }
  return groups.every((g) => g.title === TITLES.REG)
    ? groups.map((g) => ({ ...g, title: null }))
    : groups;
}
