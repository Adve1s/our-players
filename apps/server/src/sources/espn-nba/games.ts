import {
  type EndedIn,
  type Game,
  type GameStatus,
  type PeriodScore,
  PLAY_IN,
  type PlayoffSlot,
  type Team,
} from '@our-players/shared';
import type * as z from 'zod';
import { checkGameTime } from '../common';
import { lookup, parsePayload, SEASON_TYPES, seasonFromYear, toTeam } from './common';
import { type scoreboardEventSchema, scoreboardSchema } from './schemas';

type RawEvent = z.output<typeof scoreboardEventSchema>;
type RawCompetitor = RawEvent['competitions'][0]['competitors'][number];
// warnings name skipped games; jobs must log them.
type EspnGames = { games: Game[]; teams: Team[]; warnings: string[] };

// VISION §8.
const STATUS: Readonly<Record<string, GameStatus>> = {
  STATUS_SCHEDULED: 'SCHEDULED',
  STATUS_IN_PROGRESS: 'LIVE',
  STATUS_HALFTIME: 'LIVE',
  STATUS_END_PERIOD: 'LIVE',
  STATUS_FINAL: 'FINAL',
  STATUS_POSTPONED: 'POSTPONED',
  STATUS_CANCELED: 'CANCELLED',
};
const REGULATION_PERIODS = 4;
const PLAY_IN_SEASON = 5;
const ROUNDS: Readonly<Record<string, number>> = { RD16: 1, QTR: 2, SEMI: 3, FINAL: 4 };
// "NBA Play-In - East - 7th Place vs 8th Place": which of a conference's three play-in games it is.
const PLAY_IN_GAMES = [/7th Place vs 8th/, /9th Place vs 10th/, /8th Seed/];

function side(e: RawEvent, homeAway: 'home' | 'away', where: string): RawCompetitor {
  const c = e.competitions[0].competitors.find((x) => x.homeAway === homeAway);
  if (!c) throw new Error(`${where}: no ${homeAway} competitor`);
  return c;
}

function score(c: RawCompetitor, where: string): number {
  if (c.score === undefined || !/^\d+$/.test(c.score)) {
    throw new Error(`${where}: malformed ${c.homeAway} score "${c.score}"`);
  }
  return Number(c.score);
}

// Q1…Q4, then OT, 2OT…
function periodLabel(n: number): string {
  if (n <= REGULATION_PERIODS) return `Q${n}`;
  return n === REGULATION_PERIODS + 1 ? 'OT' : `${n - REGULATION_PERIODS}OT`;
}

function periodScores(home: RawCompetitor, away: RawCompetitor, where: string): PeriodScore[] {
  const h = home.linescores?.map((l) => l.value) ?? [];
  const a = away.linescores?.map((l) => l.value) ?? [];
  if (h.length !== a.length) {
    throw new Error(`${where}: ${h.length} home and ${a.length} away period scores`);
  }
  return h.map((homeScore, i) => ({
    period: periodLabel(i + 1),
    away: a[i] as number,
    home: homeScore,
  }));
}

// The round and the game's number in it ("East Semifinals - Game 4").
function playoffSlot(e: RawEvent, where: string, warnings: string[]): PlayoffSlot | null {
  const [competition] = e.competitions;
  const headline = competition.notes?.map((n) => n.headline).join(' ') ?? '';
  if (e.season.type === PLAY_IN_SEASON) {
    const game = PLAY_IN_GAMES.findIndex((g) => g.test(headline)) + 1;
    if (game === 0) warnings.push(`${where}: unknown play-in game "${headline}"`);
    return { round: PLAY_IN, game: game || null };
  }
  const code = competition.type?.abbreviation;
  const round = code === undefined ? undefined : lookup(ROUNDS, code);
  if (round === undefined) {
    warnings.push(`${where}: unknown playoff round "${code}"`);
    return null;
  }
  const game = Number(/Game (\d+)/.exec(headline)?.[1] ?? 0);
  if (game === 0) warnings.push(`${where}: no game number in "${headline}"`);
  return { round, game: game || null };
}

// A bracket spot nobody has won yet comes as a made-up team. ESPN numbers the NBA's 30 teams 1 to 30; preseason
// guests have IDs of their own, so only the postseason can ask for one of the 30.
const undecided = (id: string, postseason: boolean): boolean =>
  !/^[1-9]\d*$/.test(id) || (postseason && Number(id) > 30);

// null for a game we skip, with a warning: an unknown season type (All-Star) or status (D-035), an undecided team
// or a start time still open.
function toGame(e: RawEvent, gameDate: string, warnings: string[]): Game | null {
  const where = `espn-nba scoreboard: game ${e.id}`;
  const seasonType =
    e.season.type === PLAY_IN_SEASON ? 'POST' : lookup(SEASON_TYPES, e.season.type);
  if (!seasonType) {
    warnings.push(`${where}: unknown season type ${e.season.type}, game skipped`);
    return null;
  }
  const status = lookup(STATUS, e.status.type.name);
  if (!status) {
    warnings.push(`${where}: unknown status "${e.status.type.name}", game skipped`);
    return null;
  }
  const home = side(e, 'home', where);
  const away = side(e, 'away', where);
  const tbd = [away, home].find((c) => undecided(c.team.id, seasonType === 'POST'));
  if (tbd) {
    warnings.push(`${where}: team ${tbd.team.abbreviation} undecided, game skipped`);
    return null;
  }
  if (status === 'SCHEDULED' && e.competitions[0].timeValid === false) {
    warnings.push(`${where}: no start time yet, game skipped`);
    return null;
  }
  const started = status === 'LIVE' || status === 'FINAL';
  const periods = started ? periodScores(home, away, where) : null;
  let endedIn: EndedIn | null = null;
  if (status === 'FINAL') {
    if (!periods?.length) throw new Error(`${where}: FINAL without linescores`);
    // The NBA has no shootout: any period past regulation is overtime.
    endedIn = periods.length > REGULATION_PERIODS ? 'OT' : 'REG';
  }
  const season = seasonFromYear(e.season.year);
  checkGameTime({ season, gameDate, startTimeUtc: e.date, status }, where);
  return {
    publicId: `nba-${e.id}`,
    league: 'NBA',
    source: 'espn',
    externalId: e.id,
    season,
    seasonType,
    gameDate,
    startTimeUtc: e.date,
    status,
    homeTeamExternalId: home.team.id,
    awayTeamExternalId: away.team.id,
    homeScore: started ? score(home, where) : null,
    awayScore: started ? score(away, where) : null,
    periodScores: periods,
    endedIn,
    ...(seasonType === 'POST' ? { playoff: playoffSlot(e, where, warnings) } : {}),
  };
}

// No event field carries the schedule day, so the caller passes the `dates=` day it requested.
export function mapScoreboard(raw: unknown, gameDate: string): EspnGames {
  const { events } = parsePayload(scoreboardSchema, 'scoreboard', raw);
  const games: Game[] = [];
  const teams = new Map<string, Team>();
  const warnings: string[] = [];
  for (const e of events) {
    const game = toGame(e, gameDate, warnings);
    if (!game) continue;
    games.push(game);
    for (const c of e.competitions[0].competitors) teams.set(c.team.id, toTeam(c.team));
  }
  return { games, teams: [...teams.values()], warnings };
}
