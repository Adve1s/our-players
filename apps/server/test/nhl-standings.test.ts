import type { Standing } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  fetchRecordsBefore,
  fetchStandings,
  mapStandings,
  nhlUrls,
} from '../src/sources/nhl/index';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';
import { list, only } from './json';

const standings = (date: string) => loadFixture('nhl', 'standings', date);
const team = (rows: Standing[], abbrev: string) =>
  only(rows, (s) => s.teamAbbrev === abbrev, abbrev);

describe('mapStandings', () => {
  it('maps the 32 teams of 2026-03-23 without warnings', () => {
    const result = mapStandings(standings('2026-03-23'));
    expect(result.standings).toHaveLength(32);
    expect(result.warnings).toEqual([]);
  });

  it('maps every field of Pittsburgh on 2026-03-23', () => {
    const pit = team(mapStandings(standings('2026-03-23')).standings, 'PIT');
    const { scoredPerGame, allowedPerGame, ...rest } = pit;
    expect(rest).toEqual({
      season: '2025-26',
      teamExternalId: null,
      teamAbbrev: 'PIT',
      fullName: 'Pittsburgh Penguins',
      conference: 'EAST',
      division: 'Metropolitan',
      conferenceRank: 6,
      divisionRank: 2,
      wildcardRank: null,
      gamesPlayed: 70,
      wins: 35,
      losses: 19,
      otLosses: 16,
      points: 86,
      winPct: 0.5,
      gamesBehind: null,
      streak: 'L1',
      lastTen: { wins: 4, losses: 3, otLosses: 3 },
      home: { wins: 17, losses: 10, otLosses: 8 },
      away: { wins: 18, losses: 9, otLosses: 8 },
    });
    expect(scoredPerGame).toBeCloseTo(241 / 70, 3);
    expect(allowedPerGame).toBeCloseTo(219 / 70, 3);
  });

  it('gives a team outside its division top three its wildcard rank (CBJ, 2026-01-16)', () => {
    expect(team(mapStandings(standings('2026-01-16')).standings, 'CBJ')).toMatchObject({
      wins: 21,
      losses: 19,
      otLosses: 7,
      conferenceRank: 15,
      divisionRank: 7,
      wildcardRank: 9,
    });
  });

  it('maps a team with no games played, whose win percentage and streak are left out', () => {
    expect(team(mapStandings(standings('2026-09-30')).standings, 'ANA')).toMatchObject({
      season: '2026-27',
      conference: 'WEST',
      gamesPlayed: 0,
      winPct: 0,
      streak: null,
      scoredPerGame: null,
      allowedPerGame: null,
    });
  });

  it.each(['winPctg', 'streakCode', 'streakCount'])(
    'throws when a team that has played lacks %s',
    (field) => {
      const raw = standings('2026-03-23');
      const pit = only(
        list(raw, 'standings'),
        (t) => (t.teamAbbrev as { default: string }).default === 'PIT',
        'raw PIT',
      );
      delete pit[field];
      expect(() => mapStandings(raw)).toThrow(new RegExp(`^nhl standings: team PIT.*${field}`));
    },
  );

  it('returns no standings and one warning for an empty list (2026-09-28)', () => {
    const result = mapStandings(standings('2026-09-28'));
    expect(result.standings).toEqual([]);
    expect(result.warnings).toEqual([expect.stringMatching(/^nhl standings/)]);
  });

  it('returns no standings and one warning when the table is not the regular season', () => {
    const raw = standings('2026-03-23');
    for (const t of list(raw, 'standings')) t.gameTypeId = 3;
    const result = mapStandings(raw);
    expect(result.standings).toEqual([]);
    expect(result.warnings).toEqual([expect.stringMatching(/^nhl standings.*gameTypeId 3/)]);
  });

  it.each(['conferenceSequence', 'divisionSequence'])('throws on a %s of 0', (field) => {
    const raw = standings('2026-03-23');
    (list(raw, 'standings')[0] as Record<string, unknown>)[field] = 0;
    expect(() => mapStandings(raw)).toThrow(new RegExp(`^nhl standings: [^]*${field}`));
  });

  it('throws on an unknown conference', () => {
    const raw = standings('2026-03-23');
    for (const t of list(raw, 'standings')) t.conferenceName = 'Northern';
    expect(() => mapStandings(raw)).toThrow(/^nhl standings: .*"Northern"/);
  });
});

describe('fetchStandings', () => {
  it('requests the current standings by default', async () => {
    const client = fakeClient({ [nhlUrls.standings('now')]: standings('2026-03-23') });
    expect((await fetchStandings(client)).standings).toHaveLength(32);
    expect(client.requests).toEqual(['https://api-web.nhle.com/v1/standings/now']);
  });
});

describe('fetchRecordsBefore', () => {
  it('reads the standings of the day before (CBJ before 2026-01-17)', async () => {
    const client = fakeClient({ [nhlUrls.standings('2026-01-16')]: standings('2026-01-16') });
    const { records } = await fetchRecordsBefore(client, '2026-01-17');
    expect(client.requests).toEqual(['https://api-web.nhle.com/v1/standings/2026-01-16']);
    expect(only(records, (r) => r.teamAbbrev === 'CBJ', 'CBJ')).toEqual({
      season: '2025-26',
      teamExternalId: null,
      teamAbbrev: 'CBJ',
      standing: { wins: 21, losses: 19, otLosses: 7, place: { conference: 'EAST', rank: 15 } },
    });
  });

  it('gives no place to a team with no games played', async () => {
    const client = fakeClient({ [nhlUrls.standings('2026-09-30')]: standings('2026-09-30') });
    const { records } = await fetchRecordsBefore(client, '2026-10-01');
    expect(only(records, (r) => r.teamAbbrev === 'ANA', 'ANA').standing).toEqual({
      wins: 0,
      losses: 0,
      otLosses: 0,
      place: null,
    });
  });

  it('passes on the warning about an empty table', async () => {
    const client = fakeClient({ [nhlUrls.standings('2026-09-28')]: standings('2026-09-28') });
    expect(await fetchRecordsBefore(client, '2026-09-29')).toEqual({
      records: [],
      warnings: ['nhl standings: empty list'],
    });
  });
});
