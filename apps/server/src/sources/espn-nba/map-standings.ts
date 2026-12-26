import type { Conference, Standing } from '@our-players/shared';
import type * as z from 'zod';
import { lookup, parsePayload, seasonFromYear, winLoss } from './common';
import { standingsSchema } from './schemas';

type RawTable = z.output<typeof standingsSchema>['children'][number];
type RawEntry = RawTable['standings']['entries'][number];

const REGULAR_SEASON = 2;
const CONFERENCES: Readonly<Record<string, Conference>> = { East: 'EAST', West: 'WEST' };

function toStanding(entry: RawEntry, conference: Conference, season: string): Standing {
  const { team } = entry;
  const where = `espn-nba standings: team ${team.abbreviation}`;
  const find = (type: string) => entry.stats.find((s) => s.type === type);
  const read = <K extends 'value' | 'displayValue' | 'summary'>(type: string, key: K) => {
    const found = find(type)?.[key];
    if (found === undefined) throw new Error(`${where}: no ${key} for stat "${type}"`);
    return found;
  };
  const whole = (type: string, min: number): number => {
    const n = read(type, 'value');
    if (!Number.isInteger(n) || n < min) throw new Error(`${where}: malformed "${type}" ${n}`);
    return n;
  };
  const wins = whole('wins', 0);
  const losses = whole('losses', 0);
  const streak = read('streak', 'displayValue');
  const scoredPerGame = read('avgpointsfor', 'value');
  const allowedPerGame = read('avgpointsagainst', 'value');
  const played = wins + losses > 0;
  return {
    season,
    teamExternalId: team.id,
    teamAbbrev: team.abbreviation,
    fullName: team.displayName,
    conference,
    division: null,
    conferenceRank: whole('playoffseed', 1),
    divisionRank: null,
    wildcardRank: null,
    gamesPlayed: wins + losses,
    wins,
    losses,
    otLosses: null,
    points: null,
    winPct: read('winpercent', 'value'),
    gamesBehind: read('gamesbehind', 'value'),
    scoredPerGame: played ? scoredPerGame : null,
    allowedPerGame: played ? allowedPerGame : null,
    lastTen: find('lasttengames') ? winLoss(read('lasttengames', 'summary'), where) : null,
    streak: played ? streak : null,
    home: winLoss(read('home', 'summary'), where),
    away: winLoss(read('road', 'summary'), where),
  };
}

function toStandings({ abbreviation, standings }: RawTable): Standing[] {
  const conference = lookup(CONFERENCES, abbreviation);
  if (!conference) throw new Error(`espn-nba standings: unknown conference "${abbreviation}"`);
  const season = seasonFromYear(standings.season);
  return standings.entries.map((entry) => toStanding(entry, conference, season));
}

// No table is normal out of season, so it is a warning (jobs must log it), not an error.
export function mapStandings(raw: unknown): { standings: Standing[]; warnings: string[] } {
  const { children } = parsePayload(standingsSchema, 'standings', raw);
  const other = children.find((c) => c.standings.seasonType !== REGULAR_SEASON);
  if (other) {
    return {
      standings: [],
      warnings: [
        `espn-nba standings: seasonType ${other.standings.seasonType} is not the regular season, skipped`,
      ],
    };
  }
  const standings = children.flatMap(toStandings);
  return { standings, warnings: standings.length ? [] : ['espn-nba standings: empty list'] };
}
