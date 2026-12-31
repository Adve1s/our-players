import type { SeasonStats } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { mapClubStats, mergeClubStats } from '../src/sources/nhl/season-stats';
import { loadFixture } from './fixtures';
import { list, only } from './json';

const raw = (club: string, gameType: 2 | 3 = 2) =>
  loadFixture('nhl', 'club-stats', `${club}-20252026-${gameType}`);
const merged = (...raws: unknown[]) => mergeClubStats(raws.map(mapClubStats));

function row(seasonStats: SeasonStats[], playerId: number): SeasonStats {
  return only(seasonStats, (s) => s.playerPublicId === `nhl-${playerId}`, `row of ${playerId}`);
}

const rawRow = (payload: unknown, group: 'skaters' | 'goalies', playerId: number) =>
  only(list(payload, group), (r) => r.playerId === playerId, `raw row ${playerId}`);

const KULAK = 8476967;
const CARLSON = 8474590;
const SKINNER = 8479973;

describe('a player with one club', () => {
  it('keeps the skater totals as the source gives them', () => {
    // Crosby, PIT 2025-26.
    const crosby = row(merged(raw('PIT')), 8471675);
    const source = rawRow(raw('PIT'), 'skaters', 8471675);
    expect(crosby).toMatchObject({
      season: '2025-26',
      seasonType: 'REG',
      kind: 'hockey_skater',
      basis: 'totals',
    });
    expect(crosby.stats).toEqual({
      gamesPlayed: source.gamesPlayed,
      goals: source.goals,
      assists: source.assists,
      points: source.points,
      plusMinus: source.plusMinus,
      shots: source.shots,
      pim: source.penaltyMinutes,
      powerPlayGoals: source.powerPlayGoals,
      toiPerGameSeconds: source.avgTimeOnIcePerGame,
    });
  });

  it("keeps the goalie's rates as the source gives them, unrounded", () => {
    expect(row(merged(raw('EDM')), SKINNER).stats).toEqual({
      gamesPlayed: 23,
      gamesStarted: 23,
      wins: 11,
      losses: 8,
      otLosses: 4,
      saves: 508,
      shotsAgainst: 570,
      goalsAgainst: 62,
      savePct: 0.891228,
      goalsAgainstAverage: 2.825352,
      shutouts: 2,
      toiSeconds: 78999,
    });
  });
});

describe('a traded player', () => {
  it('gets one row with the totals of both clubs (Carlson, WSH 55 GP and ANA 16)', () => {
    const { stats } = row(merged(raw('WSH'), raw('ANA')), CARLSON);
    expect(stats).toMatchObject({
      gamesPlayed: 71,
      goals: 14,
      assists: 46,
      points: 60,
      plusMinus: 9,
      shots: 153,
      pim: 32,
      powerPlayGoals: 2,
    });
  });

  it('gets one row for three clubs (Kulak, EDM, PIT and COL)', () => {
    const { stats } = row(merged(raw('EDM'), raw('PIT'), raw('COL')), KULAK);
    expect(stats).toMatchObject({ gamesPlayed: 83, goals: 1, assists: 11, plusMinus: -4 });
  });

  it('has goalie rates over both clubs, not one of them (Skinner, EDM and PIT)', () => {
    const { stats } = row(merged(raw('EDM'), raw('PIT')), SKINNER);
    expect(stats).toMatchObject({ gamesPlayed: 50, wins: 23, losses: 17, otLosses: 9 });
    expect(stats.savePct).toBeCloseTo(0.88792, 5);
    expect(stats.goalsAgainstAverage).toBeCloseTo(2.91586, 5);
  });
});

// The league-wide summary, recorded before the source closed it, is what the clubs must add up to.
describe('all 32 clubs of 2025-26 against the league summary of the same season', () => {
  const clubs = list(loadFixture('nhl', 'schedule-calendar', '2025-12-01'), 'teams').map((t) =>
    raw(String(t.abbrev)),
  );
  const all = merged(...clubs);
  const summary = (kind: 'skater' | 'goalie') =>
    list(loadFixture('nhl', `${kind}-summary-reg-all`, '20252026'), 'data');

  it('lists the same 940 skaters with the same totals', () => {
    const skaters = all.filter((s) => s.kind === 'hockey_skater');
    expect(skaters).toHaveLength(940);
    for (const r of summary('skater')) {
      const { toiPerGameSeconds, ...counts } = row(skaters, Number(r.playerId)).stats;
      expect(counts, String(r.skaterFullName)).toEqual({
        gamesPlayed: r.gamesPlayed,
        goals: r.goals,
        assists: r.assists,
        points: r.points,
        plusMinus: r.plusMinus,
        shots: r.shots,
        pim: r.penaltyMinutes,
        powerPlayGoals: r.ppGoals,
      });
      expect(toiPerGameSeconds, String(r.skaterFullName)).toBeCloseTo(
        Number(r.timeOnIcePerGame),
        3,
      );
    }
  });

  it('lists the same 98 goalies with the same totals', () => {
    const goalies = all.filter((s) => s.kind === 'hockey_goalie');
    expect(goalies).toHaveLength(98);
    for (const r of summary('goalie')) {
      const { savePct, goalsAgainstAverage, ...counts } = row(goalies, Number(r.playerId)).stats;
      expect(counts, String(r.goalieFullName)).toEqual({
        gamesPlayed: r.gamesPlayed,
        gamesStarted: r.gamesStarted,
        wins: r.wins,
        losses: r.losses,
        otLosses: r.otLosses,
        saves: r.saves,
        shotsAgainst: r.shotsAgainst,
        goalsAgainst: r.goalsAgainst,
        shutouts: r.shutouts,
        toiSeconds: r.timeOnIce,
      });
      expect(savePct, String(r.goalieFullName)).toBeCloseTo(Number(r.savePct), 4);
      expect(goalsAgainstAverage).toBeCloseTo(Number(r.goalsAgainstAverage), 4);
    }
  });
});

it('reads the playoffs from gameType 3 (Skinner, PIT: 3 GP, 0 wins)', () => {
  const skinner = row(merged(raw('PIT', 3)), SKINNER);
  expect(skinner.seasonType).toBe('POST');
  expect(skinner.stats).toMatchObject({ gamesPlayed: 3, wins: 0, losses: 3 });
});

it('gives no rows for a club that missed the playoffs', () => {
  expect(merged(raw('CHI', 3))).toEqual([]);
});

describe('inputs no fixture contains (mutated copies)', () => {
  it.each([null, undefined])('leaves savePct out when the source gives %s', (value) => {
    const payload = raw('EDM');
    rawRow(payload, 'goalies', SKINNER).savePercentage = value;
    expect(row(merged(payload), SKINNER).stats).not.toHaveProperty('savePct');
  });

  it('leaves savePct out for a traded goalie who faced no shot anywhere', () => {
    const payloads = [raw('EDM'), raw('PIT')];
    for (const p of payloads) {
      Object.assign(rawRow(p, 'goalies', SKINNER), { shotsAgainst: 0, saves: 0 });
    }
    expect(row(merged(...payloads), SKINNER).stats).not.toHaveProperty('savePct');
  });

  it('gives a skater listed at two clubs without a game 0 time on ice, not NaN', () => {
    const payloads = [raw('EDM'), raw('PIT')];
    for (const p of payloads) rawRow(p, 'skaters', KULAK).gamesPlayed = 0;
    expect(row(merged(...payloads), KULAK).stats.toiPerGameSeconds).toBe(0);
  });

  it.each([
    ['skaters', KULAK, 'goals', '6'],
    ['skaters', KULAK, 'avgTimeOnIcePerGame', undefined],
    ['goalies', SKINNER, 'saves', undefined],
  ] as const)('throws on a %s row of %i with %s %s', (group, id, field, value) => {
    const payload = raw('EDM');
    rawRow(payload, group, id)[field] = value;
    expect(() => mapClubStats(payload)).toThrow(/^nhl club-stats: invalid payload/);
  });

  it('throws on a game type it does not know', () => {
    expect(() => mapClubStats({ ...(raw('CHI', 3) as object), gameType: 4 })).toThrow(
      'nhl club-stats: unknown gameType 4',
    );
  });
});
