import {
  addDays,
  type PastRecord,
  type SeasonStats,
  type SeasonType,
  seasonLabel,
  type Team,
} from '@our-players/shared';
import type { PoliteClient } from '../../http/polite-client';
import { getJson as getSourceJson } from '../common';
import { mapBoxscore } from './boxscore';
import { mapSchedule, mapScore } from './games';
import { mapStandings } from './map-standings';
import { mapPlayerLanding, mapRoster } from './players';
import { mapGoalieSummary, mapSkaterSummary } from './season-stats';
import { mapScheduleCalendar } from './teams';

const WEB = 'https://api-web.nhle.com/v1';
const STATS = 'https://api.nhle.com/stats/rest/en';
const e = encodeURIComponent;

type GameTypeId = 1 | 2 | 3;

export const nhlUrls = {
  score: (date: string) => `${WEB}/score/${e(date)}`,
  schedule: (date: string) => `${WEB}/schedule/${e(date)}`,
  scheduleCalendar: (date: string) => `${WEB}/schedule-calendar/${e(date)}`,
  boxscore: (gameId: string) => `${WEB}/gamecenter/${e(gameId)}/boxscore`,
  // 'now' redirects to today's date.
  standings: (date: string) => `${WEB}/standings/${e(date)}`,
  roster: (teamAbbrev: string) => `${WEB}/roster/${e(teamAbbrev)}/current`,
  playerLanding: (playerId: string) => `${WEB}/player/${e(playerId)}/landing`,
  summary: (kind: 'skater' | 'goalie', seasonId: string, gameTypeId: GameTypeId) =>
    `${STATS}/${kind}/summary?limit=-1&cayenneExp=${e(`seasonId=${seasonId} and gameTypeId=${gameTypeId}`)}`,
};

type Client = Pick<PoliteClient, 'get'>;

const getJson = (client: Client, endpoint: string, url: string) =>
  getSourceJson('nhl', client, endpoint, url);

export const fetchScore = async (client: Client, date: string) =>
  mapScore(await getJson(client, 'score', nhlUrls.score(date)));

export const fetchSchedule = async (client: Client, date: string) =>
  mapSchedule(await getJson(client, 'schedule', nhlUrls.schedule(date)));

export const fetchScheduleCalendar = async (client: Client, date: string) =>
  mapScheduleCalendar(await getJson(client, 'schedule-calendar', nhlUrls.scheduleCalendar(date)));

export const fetchBoxscore = async (client: Client, gameId: string) =>
  mapBoxscore(await getJson(client, 'boxscore', nhlUrls.boxscore(gameId)));

export const fetchStandings = async (client: Client, date = 'now') =>
  mapStandings(await getJson(client, 'standings', nhlUrls.standings(date)));

// Each team's record going into the games of `date`: the table as it stood the day before.
export async function fetchRecordsBefore(
  client: Client,
  date: string,
): Promise<{ records: PastRecord[]; warnings: string[] }> {
  const { standings, warnings } = await fetchStandings(client, addDays(date, -1));
  const records = standings.map((s) => ({
    season: s.season,
    teamExternalId: s.teamExternalId,
    teamAbbrev: s.teamAbbrev,
    standing: {
      wins: s.wins,
      losses: s.losses,
      otLosses: s.otLosses,
      // Before a team's first game its rank says nothing.
      place: s.gamesPlayed > 0 ? { conference: s.conference, rank: s.conferenceRank } : null,
    },
  }));
  return { records, warnings };
}

// One team, not an abbrev and an ID apart: the roster names no team, so a mismatched pair would
// silently move every player to the wrong team.
export const fetchRoster = async (client: Client, team: Pick<Team, 'abbrev' | 'externalId'>) =>
  mapRoster(await getJson(client, 'roster', nhlUrls.roster(team.abbrev)), team.externalId);

export const fetchPlayerLanding = async (client: Client, playerId: string) =>
  mapPlayerLanding(await getJson(client, 'player-landing', nhlUrls.playerLanding(playerId)));

const GAME_TYPE_IDS: Readonly<Record<SeasonType, GameTypeId>> = { PRE: 1, REG: 2, POST: 3 };

// "2025-26" → "20252026"; the round trip through seasonLabel rejects "2025-27" and other typos.
function toSeasonId(season: string, endpoint: string): string {
  const start = Number(season.slice(0, 4));
  if (seasonLabel(start) !== season) {
    throw new Error(`nhl ${endpoint}: unknown season "${season}"`);
  }
  return `${start}${start + 1}`;
}

async function fetchSummary(
  client: Client,
  kind: 'skater' | 'goalie',
  season: string,
  seasonType: SeasonType,
): Promise<SeasonStats[]> {
  const endpoint = `${kind}-summary`;
  const url = nhlUrls.summary(kind, toSeasonId(season, endpoint), GAME_TYPE_IDS[seasonType]);
  const map = kind === 'skater' ? mapSkaterSummary : mapGoalieSummary;
  const { seasonStats, total } = map(await getJson(client, endpoint, url), seasonType);
  // limit=-1 returned every row in live probes; a short page means it silently stopped doing so.
  if (seasonStats.length < total) {
    throw new Error(`nhl ${endpoint}: truncated, ${seasonStats.length} of ${total} rows`);
  }
  return seasonStats;
}

export const fetchSkaterSummary = (client: Client, season: string, seasonType: SeasonType) =>
  fetchSummary(client, 'skater', season, seasonType);

export const fetchGoalieSummary = (client: Client, season: string, seasonType: SeasonType) =>
  fetchSummary(client, 'goalie', season, seasonType);
