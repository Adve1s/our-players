import { describe, expect, it } from 'vitest';
import {
  mapRoster as mapNbaRoster,
  mapStandings as mapNbaStandings,
  mapScoreboard,
  mapSummary,
  mapTeams,
} from '../src/sources/espn-nba';
import {
  mapBoxscore,
  mapRoster,
  mapSchedule,
  mapScheduleCalendar,
  mapScore,
  mapStandings,
} from '../src/sources/nhl';
import { loadFixture } from './fixtures';
import { list, obj } from './json';

// Values no fixture holds (mutated copies): each would break stored data, the API or the app, so the parse refuses it.
type Change = (raw: unknown) => void;
const set =
  (value: unknown, ...path: (string | number)[]): Change =>
  (raw) => {
    obj(raw, ...path.slice(0, -1))[String(path.at(-1))] = value;
  };
// Repeats the list's items until it has `length`.
const grow =
  (length: number, ...path: (string | number)[]): Change =>
  (raw) => {
    const items = list(raw, ...path);
    const [first] = items;
    if (!first) throw new Error(`test setup: ${path.join('.')} is empty`);
    while (items.length < length) items.push(first);
  };

const cases: [string, () => unknown, (raw: unknown) => unknown, [string, Change][]][] = [
  [
    'nhl score',
    () => loadFixture('nhl', 'score', '2026-01-17'),
    mapScore,
    [
      ['game ID 0', set(0, 'games', 0, 'id')],
      ['a negative team ID', set(-1, 'games', 0, 'homeTeam', 'id')],
      ['a negative score', set(-1, 'games', 0, 'homeTeam', 'score')],
      ['hundreds of periods', set(500, 'games', 0, 'periodDescriptor', 'number')],
      ['a date that is not one', set('infinity', 'games', 0, 'gameDate')],
      ['a date far from the start', set('9999-12-31', 'games', 0, 'gameDate')],
      ['a start that is not a time', set('soon', 'games', 0, 'startTimeUTC')],
      ['a season years ahead', set(20992100, 'games', 0, 'season')],
      ["next season's label in January", set(20262027, 'games', 0, 'season')],
      ['hundreds of games', grow(300, 'games')],
    ],
  ],
  [
    'nhl schedule',
    () => loadFixture('nhl', 'schedule', '2026-03-24'),
    mapSchedule,
    [['a date that is not one', set('infinity', 'gameWeek', 0, 'date')]],
  ],
  [
    'nhl schedule-calendar',
    () => loadFixture('nhl', 'schedule-calendar', '2026-10-18'),
    mapScheduleCalendar,
    [
      ['team ID 0', set(0, 'teams', 0, 'id')],
      ['hundreds of teams', grow(300, 'teams')],
    ],
  ],
  [
    'nhl standings',
    () => loadFixture('nhl', 'standings', '2026-01-16'),
    mapStandings,
    [
      ['negative losses', set(-1, 'standings', 0, 'losses')],
      ['a negative wildcard rank', set(-1, 'standings', 0, 'wildcardSequence')],
    ],
  ],
  [
    'nhl boxscore',
    () => loadFixture('nhl', 'boxscore', '2025020760'),
    mapBoxscore,
    [
      ['player ID 0', set(0, 'playerByGameStats', 'homeTeam', 'forwards', 0, 'playerId')],
      ['hundreds of players', grow(300, 'playerByGameStats', 'homeTeam', 'forwards')],
    ],
  ],
  [
    'nhl roster',
    () => loadFixture('nhl', 'roster', 'PIT'),
    (raw) => mapRoster(raw, '5'),
    [
      ['a negative player ID', set(-5, 'forwards', 0, 'id')],
      ['thousands of players', grow(3000, 'forwards')],
    ],
  ],
  [
    'espn scoreboard',
    () => loadFixture('espn-nba', 'scoreboard', '2026-03-14'),
    (raw) => mapScoreboard(raw, '2026-03-14'),
    [
      ['a season years ahead', set(2100, 'events', 0, 'season', 'year')],
      ['a malformed event ID', set('0401', 'events', 0, 'id')],
      ['hundreds of events', grow(300, 'events')],
    ],
  ],
  [
    'espn summary',
    () => loadFixture('espn-nba', 'summary', '401810899'),
    mapSummary,
    [
      [
        'an empty athlete ID',
        set('', 'boxscore', 'players', 0, 'statistics', 0, 'athletes', 0, 'athlete', 'id'),
      ],
      ['hundreds of athletes', grow(300, 'boxscore', 'players', 0, 'statistics', 0, 'athletes')],
      ['a third team', grow(3, 'boxscore', 'players')],
    ],
  ],
  [
    'espn teams',
    () => loadFixture('espn-nba', 'teams', '2026-10-18'),
    mapTeams,
    [
      ['a malformed team ID', set('x', 'sports', 0, 'leagues', 0, 'teams', 0, 'team', 'id')],
      ['hundreds of teams', grow(300, 'sports', 0, 'leagues', 0, 'teams')],
    ],
  ],
  [
    'espn roster',
    () => loadFixture('espn-nba', 'roster', '9'),
    mapNbaRoster,
    [
      ['a malformed athlete ID', set('12a', 'athletes', 0, 'id')],
      ['thousands of athletes', grow(3000, 'athletes')],
    ],
  ],
  [
    'espn standings',
    () => loadFixture('espn-nba', 'standings', '2026'),
    mapNbaStandings,
    [
      ['a table with only one conference', (raw) => list(raw, 'children').splice(1)],
      ['a malformed team ID', set('07', 'children', 0, 'standings', 'entries', 0, 'team', 'id')],
      [
        'a record too long to be one',
        (raw) => {
          const stats = list(raw, 'children', 0, 'standings', 'entries', 0, 'stats');
          const home = stats.find((s) => s.type === 'home');
          if (!home) throw new Error('test setup: no home record');
          home.summary = `${'9'.repeat(30)}-1`;
        },
      ],
    ],
  ],
];

describe.each(cases)('%s', (_source, load, map, changes) => {
  it('takes the recorded answer', () => {
    expect(() => map(load())).not.toThrow();
  });

  it.each(changes)('refuses %s', (_name, change) => {
    const raw = load();
    change(raw);
    expect(() => map(raw)).toThrow(/invalid payload|malformed|does not fit its start/);
  });
});

// A postponed game may keep its old date or start for weeks.
it.each(['PPD', 'CNCL'])('takes a game marked %s whose date no longer fits its start', (state) => {
  const raw = loadFixture('nhl', 'score', '2026-01-17');
  set('2026-04-10', 'games', 0, 'gameDate')(raw);
  expect(() => mapScore(raw)).toThrow('does not fit its start');
  set(state, 'games', 0, 'gameScheduleState')(raw);
  expect(() => mapScore(raw)).not.toThrow();
});
