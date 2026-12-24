import type { Standing } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { ADAPTERS } from '../src/jobs/adapters';
import {
  espnUrls,
  fetchRecordsBefore,
  fetchStandings,
  mapRecordsBefore,
  mapStandings,
} from '../src/sources/espn-nba/index';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';
import { list, obj, only } from './json';

const standings = () => loadFixture('espn-nba', 'standings', '2026');
const scoreboard = (date: string) => loadFixture('espn-nba', 'scoreboard', date);

const team = (rows: Standing[], abbrev: string) =>
  only(rows, (s) => s.teamAbbrev === abbrev, abbrev);

// One team's raw entry inside a standings response, for mutating a copy.
function rawEntry(raw: unknown, abbrev: string) {
  const entries = [0, 1].flatMap((i) => list(raw, 'children', i, 'standings', 'entries'));
  return only(entries, (e) => obj(e, 'team').abbreviation === abbrev, `raw ${abbrev}`);
}

function rawStat(raw: unknown, abbrev: string, type: string) {
  return only(list(rawEntry(raw, abbrev), 'stats'), (s) => s.type === type, type);
}

function dropStat(raw: unknown, abbrev: string, type: string) {
  const entry = rawEntry(raw, abbrev);
  entry.stats = list(entry, 'stats').filter((s) => s.type !== type);
}

function rawEvent(raw: unknown, id: string) {
  return only(list(raw, 'events'), (e) => e.id === id, `raw event ${id}`);
}

function rawCompetitor(raw: unknown, eventId: string, abbrev: string) {
  return only(
    list(rawEvent(raw, eventId), 'competitions', 0, 'competitors'),
    (c) => obj(c, 'team').abbreviation === abbrev,
    `raw competitor ${abbrev}`,
  );
}

const recordOf = (raw: unknown, abbrev: string) =>
  only(mapRecordsBefore(raw).records, (r) => r.teamAbbrev === abbrev, abbrev);

describe('mapStandings', () => {
  it('maps the 30 teams of 2025-26 without warnings', () => {
    const result = mapStandings(standings());
    expect(result.standings).toHaveLength(30);
    expect(result.warnings).toEqual([]);
  });

  it('maps every field of Golden State', () => {
    const { winPct, scoredPerGame, allowedPerGame, ...rest } = team(
      mapStandings(standings()).standings,
      'GS',
    );
    expect(rest).toEqual({
      season: '2025-26',
      teamExternalId: '9',
      teamAbbrev: 'GS',
      fullName: 'Golden State Warriors',
      conference: 'WEST',
      division: null,
      conferenceRank: 10,
      divisionRank: null,
      wildcardRank: null,
      gamesPlayed: 82,
      wins: 37,
      losses: 45,
      otLosses: null,
      points: null,
      gamesBehind: 27,
      streak: 'L3',
      lastTen: { wins: 3, losses: 7, otLosses: null },
      home: { wins: 22, losses: 19, otLosses: null },
      away: { wins: 15, losses: 26, otLosses: null },
    });
    expect(winPct).toBeCloseTo(0.451, 3);
    expect(scoredPerGame).toBeCloseTo(114.61, 2);
    expect(allowedPerGame).toBeCloseTo(115.17, 2);
  });

  it('gives the conference leader 0 games behind (DET)', () => {
    expect(team(mapStandings(standings()).standings, 'DET')).toMatchObject({
      conference: 'EAST',
      conferenceRank: 1,
      gamesBehind: 0,
      streak: 'W3',
    });
  });

  it('gives a team with no games played no streak and no averages', () => {
    const raw = standings();
    rawStat(raw, 'GS', 'wins').value = 0;
    rawStat(raw, 'GS', 'losses').value = 0;
    expect(team(mapStandings(raw).standings, 'GS')).toMatchObject({
      gamesPlayed: 0,
      streak: null,
      scoredPerGame: null,
      allowedPerGame: null,
    });
  });

  it('gives lastTen null when the source leaves it out', () => {
    const raw = standings();
    dropStat(raw, 'GS', 'lasttengames');
    expect(team(mapStandings(raw).standings, 'GS').lastTen).toBeNull();
  });

  it.each([
    'wins',
    'losses',
    'winpercent',
    'gamesbehind',
    'playoffseed',
    'streak',
    'avgpointsfor',
    'avgpointsagainst',
    'home',
    'road',
  ])('throws when a team lacks the %s stat', (type) => {
    const raw = standings();
    dropStat(raw, 'GS', type);
    expect(() => mapStandings(raw)).toThrow(new RegExp(`^espn-nba standings: team GS.*"${type}"`));
  });

  it('throws on a malformed home record', () => {
    const raw = standings();
    rawStat(raw, 'GS', 'home').summary = '22-19-1';
    expect(() => mapStandings(raw)).toThrow(/^espn-nba standings: team GS.*"22-19-1"/);
  });

  it('throws on an unknown conference', () => {
    const raw = standings();
    obj(raw, 'children', 0).abbreviation = 'North';
    expect(() => mapStandings(raw)).toThrow(/^espn-nba standings: .*"North"/);
  });

  it('returns no standings and one warning when the table is not the regular season', () => {
    const raw = standings();
    for (const c of list(raw, 'children')) obj(c, 'standings').seasonType = 1;
    const result = mapStandings(raw);
    expect(result.standings).toEqual([]);
    expect(result.warnings).toEqual([expect.stringMatching(/^espn-nba standings.*seasonType 1/)]);
  });

  it.each([
    ['conferences', (raw: unknown) => list(raw, 'children').splice(0)],
    [
      'teams',
      (raw: unknown) => {
        for (const c of list(raw, 'children')) obj(c, 'standings').entries = [];
      },
    ],
  ])('returns no standings and one warning for an answer without %s', (_, empty) => {
    const raw = standings();
    empty(raw);
    expect(mapStandings(raw)).toEqual({
      standings: [],
      warnings: ['espn-nba standings: empty list'],
    });
  });
});

describe('mapRecordsBefore', () => {
  it.each([
    ['ATL', '1', 'a win (37-31 after)', 36, 31],
    ['ORL', '19', 'a loss (38-29 after)', 38, 28],
    ['GS', '9', 'a win (33-35 after)', 32, 35],
  ])('takes the result off a regular-season record: %s (%s), %s', (abbrev, id, _, wins, losses) => {
    expect(recordOf(scoreboard('2026-03-16'), abbrev)).toEqual({
      season: '2025-26',
      teamExternalId: id,
      teamAbbrev: abbrev,
      standing: { wins, losses, otLosses: null, place: null },
    });
  });

  it('gives both teams of all 8 games of 2026-03-16 a record, without warnings', () => {
    const { records, warnings } = mapRecordsBefore(scoreboard('2026-03-16'));
    expect(records).toHaveLength(16);
    expect(warnings).toEqual([]);
  });

  it.each([
    ['OKC', 64, 18],
    ['PHX', 45, 37],
  ])('keeps the regular-season record of a playoff team (%s)', (abbrev, wins, losses) => {
    expect(recordOf(scoreboard('2026-04-25'), abbrev).standing).toMatchObject({ wins, losses });
  });

  it.each([
    ['preseason games', '2026-10-10'],
    ['the Cup final, which carries no records', '2025-12-16'],
  ])('gives nothing for %s', (_, date) => {
    expect(mapRecordsBefore(scoreboard(date))).toEqual({ records: [], warnings: [] });
  });

  it('warns about a final that lacks records without being the Cup final', () => {
    const raw = scoreboard('2026-03-16');
    delete rawCompetitor(raw, '401810838', 'ATL').records;
    const { records, warnings } = mapRecordsBefore(raw);
    expect(records).toHaveLength(15);
    expect(warnings).toEqual(['espn-nba scoreboard: game 401810838: team ATL: no records']);
  });

  it.each([
    [
      'is not final',
      (e: Record<string, unknown>) => (obj(e, 'status', 'type').name = 'STATUS_IN_PROGRESS'),
    ],
    ['has an unknown season type', (e: Record<string, unknown>) => (obj(e, 'season').type = 5)],
  ])('skips a game that %s, without a warning', (_, change) => {
    const raw = scoreboard('2026-03-16');
    change(rawEvent(raw, '401810838'));
    const { records, warnings } = mapRecordsBefore(raw);
    expect(records).toHaveLength(14);
    expect(warnings).toEqual([]);
  });

  it.each([
    ['ATL', 'win', '0-31'],
    ['ORL', 'loss', '38-0'],
  ])('throws when the record of %s cannot contain its %s', (abbrev, _, summary) => {
    const raw = scoreboard('2026-03-16');
    const records = list(rawCompetitor(raw, '401810838', abbrev), 'records');
    only(records, (r) => r.type === 'total', 'total').summary = summary;
    expect(() => mapRecordsBefore(raw)).toThrow(
      new RegExp(`^espn-nba scoreboard: game 401810838.*${abbrev}.*"${summary}"`),
    );
  });

  it.each(['2026-03-16', '2026-04-25'])('throws when records hold no "total" (%s)', (date) => {
    const raw = scoreboard(date);
    const event = obj(raw, 'events', 0);
    const competitor = obj(event, 'competitions', 0, 'competitors', 0);
    competitor.records = list(competitor, 'records').filter((r) => r.type !== 'total');
    expect(() => mapRecordsBefore(raw)).toThrow(
      new RegExp(`^espn-nba scoreboard: game ${event.id}.*"total"`),
    );
  });

  it('throws when a regular-season final does not say who won', () => {
    const raw = scoreboard('2026-03-16');
    delete rawCompetitor(raw, '401810838', 'ATL').winner;
    expect(() => mapRecordsBefore(raw)).toThrow(
      /^espn-nba scoreboard: game 401810838.*ATL.*winner/,
    );
  });
});

describe('fetching', () => {
  it('requests the current standings by conference', async () => {
    const client = fakeClient({ [espnUrls.standings()]: standings() });
    expect((await fetchStandings(client)).standings).toHaveLength(30);
    expect(client.requests).toEqual([
      'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?level=2',
    ]);
  });

  it('asks for a past season by its end year', () => {
    expect(espnUrls.standings('2026')).toBe(
      'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?level=2&season=2026',
    );
  });

  it("reads past records from the day's own scoreboard", async () => {
    const client = fakeClient({ [espnUrls.scoreboard('2026-03-16')]: scoreboard('2026-03-16') });
    expect((await fetchRecordsBefore(client, '2026-03-16')).records).toHaveLength(16);
    expect(client.requests).toEqual([espnUrls.scoreboard('2026-03-16')]);
  });
});

describe('ADAPTERS', () => {
  it('serves NBA standings and past records', async () => {
    const client = fakeClient({
      [espnUrls.standings()]: standings(),
      [espnUrls.scoreboard('2026-03-16')]: scoreboard('2026-03-16'),
    });
    expect((await ADAPTERS.NBA.standings(client)).standings).toHaveLength(30);
    expect((await ADAPTERS.NBA.recordsBefore(client, '2026-03-16')).records).toHaveLength(16);
  });

  it('serves NHL standings and past records', async () => {
    const table = loadFixture('nhl', 'standings', '2026-01-16');
    const client = fakeClient({
      'https://api-web.nhle.com/v1/standings/now': table,
      'https://api-web.nhle.com/v1/standings/2026-01-16': table,
    });
    expect((await ADAPTERS.NHL.standings(client)).standings).toHaveLength(32);
    expect((await ADAPTERS.NHL.recordsBefore(client, '2026-01-17')).records).toHaveLength(32);
  });
});
