import { addDays, type League } from '@our-players/shared';
import type { DbHandle } from '../src/db/client';
import { upsertStandings } from '../src/db/standings';
import { upsertTeams } from '../src/db/teams';
import { createLogger, type JobContext } from '../src/jobs/runner';
import { scheduleJob } from '../src/jobs/schedule';
import { espnUrls, mapStandings as mapEspnStandings, mapTeams } from '../src/sources/espn-nba';
import { mapStandings as mapNhlStandings, mapScheduleCalendar, nhlUrls } from '../src/sources/nhl';
import { runSeedJob } from './api-seed';
import { NO_OVERRIDES } from './db-data';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';

// Last spring as the sources told it, day by day: the NHL from round 1, the NBA from the play-in, both to the final.
const FIRST: Record<League, string> = { NHL: '2026-04-18', NBA: '2026-04-14' };
const LAST = '2026-06-14';

const recorded = (day: string): unknown => {
  try {
    return loadFixture('espn-nba', 'scoreboard', day);
  } catch {
    return { events: [] }; // a day off
  }
};

type RawNhlWeek = { gameWeek: { date: string; games: object[] }[] };

// Stores the league's table as it ended, then its playoffs. `to`: the last day whose results are in; the days after
// it are not listed yet, as a source lists a round only once it knows who plays.
export async function seedPostseason(
  { db }: DbHandle,
  league: League,
  { to = LAST } = {},
): Promise<void> {
  const routes: Record<string, unknown> = {};
  const weeks: string[] = [];
  for (let week = FIRST[league]; week <= to; week = addDays(week, 7)) {
    weeks.push(week);
    if (league === 'NHL') {
      const raw = loadFixture('nhl', 'schedule', week) as RawNhlWeek;
      raw.gameWeek = raw.gameWeek.filter((d) => d.date <= to);
      routes[nhlUrls.schedule(week)] = raw;
    } else
      for (let i = 0; i < 7; i++) {
        const day = addDays(week, i);
        routes[espnUrls.scoreboard(day)] = day <= to ? recorded(day) : { events: [] };
      }
  }
  const { teams } =
    league === 'NHL'
      ? mapScheduleCalendar(loadFixture('nhl', 'schedule-calendar', '2025-12-01'))
      : mapTeams(loadFixture('espn-nba', 'teams', '2026-10-18'));
  const { standings } =
    league === 'NHL'
      ? mapNhlStandings(loadFixture('nhl', 'standings', '2026-04-17'))
      : mapEspnStandings(loadFixture('espn-nba', 'standings', '2026'));
  const ctx: JobContext = {
    db,
    client: fakeClient(routes),
    now: () => new Date(`${addDays(to, 1)}T12:00:00Z`),
    log: createLogger(() => {}),
    overrides: NO_OVERRIDES,
  };
  await upsertTeams(db, teams);
  await upsertStandings(db, league, standings);
  for (const date of weeks) await runSeedJob(ctx, 'schedule', scheduleJob, { league, date });
}
