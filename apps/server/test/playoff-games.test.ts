import { describe, expect, it } from 'vitest';
import { mapScoreboard } from '../src/sources/espn-nba/games';
import { mapSchedule, mapScore } from '../src/sources/nhl/games';
import { loadFixture } from './fixtures';
import { list, obj, only } from './json';

const espn = (day: string) => loadFixture('espn-nba', 'scoreboard', day);
const nba = (day: string) => mapScoreboard(espn(day), day);
const slots = (games: { externalId: string; playoff?: unknown }[]) =>
  Object.fromEntries(games.map((g) => [g.externalId, g.playoff]));

describe('NBA play-in games (ESPN season type 5, spring 2026)', () => {
  it.each([
    ['2026-04-14', { '401866755': 2, '401866754': 1 }],
    ['2026-04-15', { '401866757': 1, '401866756': 2 }],
    ['2026-04-17', { '401866758': 3, '401866759': 3 }],
  ])('%s: playoff games of round 0, numbered by what they decide', (day, expected) => {
    const { games, warnings } = nba(day);
    expect(warnings).toEqual([]);
    expect(games.map((g) => [g.seasonType, g.status])).toEqual([
      ['POST', 'FINAL'],
      ['POST', 'FINAL'],
    ]);
    expect(slots(games)).toEqual(
      Object.fromEntries(Object.entries(expected).map(([id, game]) => [id, { round: 0, game }])),
    );
  });
});

describe('NBA playoff games (spring 2026)', () => {
  it.each([
    ['2026-04-18', { round: 1, game: 1 }],
    ['2026-05-10', { round: 2, game: 4 }],
    ['2026-05-30', { round: 3, game: 7 }],
    ['2026-06-13', { round: 4, game: 5 }],
  ])('%s: the round and the game number', (day, playoff) => {
    const { games, warnings } = nba(day);
    expect(warnings).toEqual([]);
    expect(games[0]?.playoff).toEqual(playoff);
  });

  it('a regular-season game carries none', () => {
    expect(nba('2026-03-23').games.every((g) => g.playoff === undefined)).toBe(true);
  });

  it('keeps a game whose round and number it cannot read, with a warning', () => {
    const raw = espn('2026-06-10');
    const competition = list(raw, 'events', 0, 'competitions')[0];
    obj(competition, 'type').abbreviation = 'CUP';
    obj(competition).notes = [];
    const { games, warnings } = mapScoreboard(raw, '2026-06-10');
    expect(games).toHaveLength(1);
    expect(games[0]?.playoff).toBeNull();
    expect(warnings).toEqual(['espn-nba scoreboard: game 401859966: unknown playoff round "CUP"']);
  });
});

// No unplayed playoff game could be recorded, so these are finished games turned back into upcoming ones, with the
// placeholders ESPN's NFL playoffs use (team "-1", timeValid false).
describe('NBA games ESPN has not settled yet (built input)', () => {
  const upcoming = (change: (event: Record<string, unknown>) => void) => {
    const raw = espn('2026-04-18');
    const event = only(list(raw, 'events'), (e) => e.id === '401869187', 'event');
    obj(event, 'status', 'type').name = 'STATUS_SCHEDULED';
    change(event);
    return mapScoreboard(raw, '2026-04-18');
  };
  const team = (event: unknown) => obj(event, 'competitions', 0, 'competitors', 0, 'team');

  it.each([
    ['a negative team ID', '-1'],
    ['an ID outside the league', '132374'],
  ])('skips a game with an undecided team: %s', (_name, id) => {
    const { games, teams, warnings } = upcoming((e) => {
      Object.assign(team(e), { id, abbreviation: 'TBD', name: 'TBD' });
    });
    expect(games).toHaveLength(3);
    expect(teams.map((t) => t.abbrev)).not.toContain('TBD');
    expect(warnings).toEqual([
      'espn-nba scoreboard: game 401869187: team TBD undecided, game skipped',
    ]);
  });

  it('skips a game without a start time yet', () => {
    const { games, warnings } = upcoming((e) => {
      obj(e, 'competitions', 0).timeValid = false;
    });
    expect(games).toHaveLength(3);
    expect(warnings).toEqual([
      'espn-nba scoreboard: game 401869187: no start time yet, game skipped',
    ]);
  });

  it('keeps a postponed game without a start time, so the stored one is updated', () => {
    const { games } = upcoming((e) => {
      obj(e, 'status', 'type').name = 'STATUS_POSTPONED';
      obj(e, 'competitions', 0).timeValid = false;
    });
    expect(games).toHaveLength(4);
  });
});

describe('NHL playoff games (spring 2026)', () => {
  it('score and schedule give the round and the game number', () => {
    expect(mapScore(loadFixture('nhl', 'score', '2026-06-06')).games[0]?.playoff).toEqual({
      round: 4,
      game: 3,
    });
    const { games, warnings } = mapSchedule(loadFixture('nhl', 'schedule', '2026-04-18'));
    expect(warnings).toEqual([]);
    expect(slots(games)).toMatchObject({
      '2025030131': { round: 1, game: 1 },
      '2025030112': { round: 1, game: 2 },
    });
  });

  it('a regular-season game carries none', () => {
    const { games } = mapSchedule(loadFixture('nhl', 'schedule', '2026-03-24'));
    expect(games.every((g) => g.playoff === undefined)).toBe(true);
  });

  it('keeps a game without series info, with a warning', () => {
    const raw = loadFixture('nhl', 'score', '2026-06-06');
    delete list(raw, 'games')[0]?.seriesStatus;
    const { games, warnings } = mapScore(raw);
    expect(games[0]?.playoff).toBeNull();
    expect(warnings).toEqual([expect.stringMatching(/^nhl score: game \d+: no seriesStatus$/)]);
  });

  // Not seen at the source either: built from a finished game.
  it.each([
    ['without an ID', { abbrev: 'TBD' }],
    ['with a placeholder ID', { id: -1, abbrev: 'TBD', commonName: { default: 'TBD' } }],
  ])('skips an upcoming game with an undecided team %s and keeps the week', (_name, tbd) => {
    const raw = loadFixture('nhl', 'schedule', '2026-04-18');
    const total = mapSchedule(raw).games.length;
    const game = only(
      list(raw, 'gameWeek').flatMap((d) => list(d, 'games')),
      (g) => g.id === 2025030112,
      'game',
    );
    game.gameState = 'FUT';
    game.awayTeam = tbd;
    const { games, warnings } = mapSchedule(raw);
    expect(games).toHaveLength(total - 1);
    expect(warnings).toEqual(['nhl schedule: game 2025030112: team undecided, game skipped']);
  });

  it('still throws on a played game whose team lost its ID', () => {
    const raw = loadFixture('nhl', 'score', '2026-06-06');
    delete obj(raw, 'games', 0, 'awayTeam').id;
    expect(() => mapScore(raw)).toThrow('nhl score');
  });
});
