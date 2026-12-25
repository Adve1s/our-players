import { nhlUrls } from '../src/sources/nhl';
import { loadFixture } from './fixtures';
import { list } from './json';

const MID_SEASON = '2025-12-01';

// Everything fetchSeasonStats asks for in 2025-26: the calendar and all 32 clubs, by game type.
export function clubStatsRoutes(...gameTypes: (2 | 3)[]): Record<string, unknown> {
  const calendar = loadFixture('nhl', 'schedule-calendar', MID_SEASON);
  const clubs = list(calendar, 'teams').map((t) => String(t.abbrev));
  return {
    [nhlUrls.scheduleCalendar(MID_SEASON)]: calendar,
    ...Object.fromEntries(
      gameTypes.flatMap((type) =>
        clubs.map((club) => [
          nhlUrls.clubStats(club, '20252026', type),
          loadFixture('nhl', 'club-stats', `${club}-20252026-${type}`),
        ]),
      ),
    ),
  };
}
