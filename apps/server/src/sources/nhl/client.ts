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
import { type ClubStats, mapClubStats, mergeClubStats } from './season-stats';
import { mapScheduleCalendar } from './teams';

const WEB = 'https://api-web.nhle.com/v1';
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
  clubStats: (teamAbbrev: string, seasonId: string, gameTypeId: GameTypeId | string) =>
    `${WEB}/club-stats/${e(teamAbbrev)}/${e(seasonId)}/${e(gameTypeId)}`,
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

// One request per club: the stats REST API's league-wide summary refuses every season since
// 2026-11-19 (D-086). The calendar of a day in mid-season lists that season's clubs.
export async function fetchSeasonStats(
  client: Client,
  season: string,
  seasonType: SeasonType,
): Promise<SeasonStats[]> {
  const seasonId = toSeasonId(season, 'club-stats');
  // The source keeps no preseason player stats: it answers with empty lists.
  if (seasonType === 'PRE') return [];
  const { teams } = await fetchScheduleCalendar(client, `${season.slice(0, 4)}-12-01`);
  const clubs: ClubStats[] = [];
  // A failed club fails them all: without it a traded player's total would be too low.
  for (const { abbrev } of teams) {
    const url = nhlUrls.clubStats(abbrev, seasonId, GAME_TYPE_IDS[seasonType]);
    const club = mapClubStats(await getJson(client, 'club-stats', url));
    if (club.season !== season || club.seasonType !== seasonType) {
      throw new Error(
        `nhl club-stats: asked for ${abbrev} ${season} ${seasonType}, got ${club.season} ${club.seasonType}`,
      );
    }
    clubs.push(club);
  }
  const seasonStats = mergeClubStats(clubs);
  if (seasonStats.length === 0) {
    throw new Error(`nhl club-stats: no player in any club, ${season} ${seasonType}`);
  }
  return seasonStats;
}
