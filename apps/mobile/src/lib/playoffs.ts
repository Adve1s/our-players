import {
  type BracketResponse,
  type BracketSeries,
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

// The NBA's 7th and 8th seeds come out of the play-in.
export const spotText = (league: League, round: number, { team }: Spot): string =>
  team?.abbrev ?? (league === 'NBA' && round === 1 ? 'Play-In' : 'TBD');

export function seriesLabel(league: League, round: number, s: BracketSeries): string {
  const name = ({ team }: Spot) => (team ? teamName(league, team.abbrev) : 'a team to be decided');
  const scored = round !== PLAY_IN && s.top.wins + s.bottom.wins > 0;
  const sides = scored
    ? `${name(s.top)} ${s.top.wins}, ${name(s.bottom)} ${s.bottom.wins}`
    : `${name(s.top)} against ${name(s.bottom)}`;
  return [
    sides,
    s.winner ? `${name(s[s.winner])} won${round === PLAY_IN ? '' : ' the series'}` : null,
    s.gameId ? 'open game' : null,
  ]
    .filter((part) => part !== null)
    .join(', ');
}

const TROPHY: Record<League, string> = { NHL: 'the Stanley Cup', NBA: 'the NBA championship' };

export function bracketNote({ league, state, rounds }: BracketResponse): string | null {
  if (state === 'projected') return 'If the playoffs started today. Teams can still move.';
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
