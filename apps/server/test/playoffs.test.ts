import {
  createApiClient,
  type Game,
  type GameSummary,
  type League,
  type PublicId,
} from '@our-players/shared';
import { eq } from 'drizzle-orm';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/api/app';
import { loadBracket } from '../src/api/bracket';
import { loadDataHealth } from '../src/api/data-health';
import { loadDay, loadGame } from '../src/api/day';
import { loadTeam } from '../src/api/teams';
import type { DbHandle } from '../src/db/client';
import { upsertGames } from '../src/db/games';
import { cancelUnneeded } from '../src/db/playoffs';
import { games, standings, teams } from '../src/db/schema';
import { resultsJob } from '../src/jobs/results';
import { createLogger, type JobClient, type JobContext, runJob } from '../src/jobs/runner';
import { seasonStatsJob } from '../src/jobs/season-stats';
import { nhlUrls } from '../src/sources/nhl';
import { createTestDb } from './db';
import { NO_OVERRIDES } from './db-data';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';
import { list, obj } from './json';
import { seedPostseason } from './postseason-seed';

let handle: DbHandle;
beforeAll(async () => (await createTestDb()).close(), 30_000);
beforeEach(async () => {
  handle = await createTestDb();
});
afterEach(() => handle.close());

const prefs = {
  leagues: new Set<League>(['NHL', 'NBA']),
  countries: new Set(['LVA'] as const),
  favorites: new Set<PublicId>(),
  hidden: new Set<PublicId>(),
};

const context = (client: JobClient, now: Date): JobContext => ({
  db: handle.db,
  client,
  now: () => now,
  log: createLogger(() => {}),
  overrides: NO_OVERRIDES,
});

// A game of a series still to come, as the source lists it.
const upcoming = (
  id: string,
  date: string,
  [away, home]: [string, string],
  playoff: Game['playoff'],
): Game => ({
  publicId: `nhl-${id}`,
  league: 'NHL',
  source: 'nhl',
  externalId: id,
  season: '2025-26',
  seasonType: 'POST',
  gameDate: date,
  startTimeUtc: `${date}T23:00:00Z`,
  status: 'SCHEDULED',
  homeTeamExternalId: home,
  awayTeamExternalId: away,
  homeScore: null,
  awayScore: null,
  periodScores: null,
  endedIn: null,
  playoff,
});
const PIT = '5';
const PHI = '4';

type Series = Awaited<ReturnType<typeof loadBracket>>['rounds'][number]['series'][number];
const side = ({ seed, team, wins }: Series['top']) =>
  `${seed ?? '-'} ${team?.abbrev ?? 'TBD'} ${wins}`;
const shape = (b: Awaited<ReturnType<typeof loadBracket>>) =>
  b.rounds.map((r) => r.series.map((s) => `${side(s.top)}, ${side(s.bottom)}`));

describe('last spring in the NHL', () => {
  it('the bracket ends as the league published it (playoff-bracket/2026)', async () => {
    await seedPostseason(handle, 'NHL');
    const bracket = await loadBracket(handle.db, 'NHL');
    expect(bracket).toMatchObject({ league: 'NHL', season: '2025-26', state: 'finished' });
    expect(shape(bracket)).toEqual([
      [
        'A1 BUF 4, WC1 BOS 2',
        'A2 TBL 3, A3 MTL 4',
        'M1 CAR 4, WC2 OTT 0',
        'M2 PIT 2, M3 PHI 4',
        'C1 COL 4, WC2 LAK 0',
        'C2 DAL 2, C3 MIN 4',
        'P1 VGK 4, WC1 UTA 2',
        'P2 EDM 2, P3 ANA 4',
      ],
      ['A1 BUF 3, A3 MTL 4', 'M1 CAR 4, M3 PHI 0', 'C1 COL 4, C3 MIN 1', 'P1 VGK 4, P3 ANA 2'],
      ['A3 MTL 1, M1 CAR 4', 'C1 COL 0, P1 VGK 4'],
      ['M1 CAR 4, P1 VGK 2'],
    ]);
    expect(bracket.rounds.at(-1)?.series[0]).toMatchObject({ conference: null, winner: 'top' });
  });

  it('GET /v1/bracket answers the app’s client, and 400 for an unknown league', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-25' });
    const app = createApp({
      db: handle.db,
      now: () => new Date('2026-04-26T12:00:00Z'),
      log: createLogger(() => {}),
    });
    const client = createApiClient('http://api.test', async (url) => app.request(url));
    expect(await client.bracket('NHL')).toEqual(await loadBracket(handle.db, 'NHL'));
    expect((await app.request('/v1/bracket/KHL')).status).toBe(400);
  });

  it('every game carries the series score its source gives', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-30' });
    for (const week of ['2026-04-18', '2026-04-25']) {
      const raw = list(loadFixture('nhl', 'schedule', week), 'gameWeek');
      for (const { date, games: listed } of raw as { date: string; games: object[] }[]) {
        if (date > '2026-04-30') continue;
        const day = await loadDay(handle.db, date, prefs);
        expect(day.games).toHaveLength(listed.length);
        for (const source of listed) {
          const s = obj(source, 'seriesStatus');
          const game = day.games.find((g) => g.id === `nhl-${obj(source).id}`);
          const wins = (abbrev: unknown) =>
            game?.away.abbrev === abbrev ? game?.playoff?.awayWins : game?.playoff?.homeWins;
          expect(game?.playoff).toMatchObject({ round: 1, game: s.gameNumberOfSeries });
          expect(wins(s.topSeedTeamAbbrev)).toBe(s.topSeedWins);
          expect(wins(s.bottomSeedTeamAbbrev)).toBe(s.bottomSeedWins);
        }
      }
    }
  });

  it('a game to come carries the score going into it, on every list', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-25' });
    await upsertGames(handle.db, [
      upcoming('2025030145', '2026-04-27', [PHI, PIT], { round: 1, game: 5 }),
    ]);
    const expected = { round: 1, game: 5, awayWins: 3, homeWins: 1 };
    const playoff = (g: GameSummary | null | undefined) => g?.playoff;
    const now = new Date('2026-04-26T12:00:00Z');
    expect(playoff((await loadDay(handle.db, '2026-04-27', prefs)).games[0])).toEqual(expected);
    expect(playoff(await loadGame(handle.db, 'nhl-2025030145', prefs))).toEqual(expected);
    expect(playoff((await loadTeam(handle.db, 'nhl-5', prefs, now))?.nextGames[0])).toEqual(
      expected,
    );
    const bracket = await loadBracket(handle.db, 'NHL');
    expect(bracket.state).toBe('started');
    expect(shape(bracket)[0]?.[3]).toBe('M2 PIT 1, M3 PHI 3');
    expect(bracket.rounds[0]?.series[3]).toMatchObject({ winner: null, gameId: 'nhl-2025030145' });
    // Only Carolina was through that morning.
    expect(shape(bracket)[1]?.slice(0, 2)).toEqual(['- TBD 0, - TBD 0', 'M1 CAR 0, - TBD 0']);
  });

  it('a series lists its games by start, played and to come, as every other list sends them', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-25' });
    await upsertGames(handle.db, [
      upcoming('2025030145', '2026-04-27', [PHI, PIT], { round: 1, game: 5 }),
    ]);
    const [first, second] = (await loadBracket(handle.db, 'NHL')).rounds;
    const games = first?.series[3]?.games ?? [];
    expect(games.map((g) => [g.id, g.playoff?.game, g.status])).toEqual([
      ['nhl-2025030141', 1, 'FINAL'],
      ['nhl-2025030142', 2, 'FINAL'],
      ['nhl-2025030143', 3, 'FINAL'],
      ['nhl-2025030144', 4, 'FINAL'],
      ['nhl-2025030145', 5, 'SCHEDULED'],
    ]);
    const day = await loadDay(handle.db, '2026-04-25', prefs);
    const { rows: _, ...listed } = day.games.find((g) => g.id === 'nhl-2025030144') ?? {};
    expect(games[3]).toEqual(listed);
    expect(second?.series[0]?.games).toEqual([]);
  });

  it('a stored table whose wild cards are the wrong way round keeps each series with its winner', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-29' });
    const teamId = async (abbrev: string) => {
      const [row] = await handle.db.select().from(teams).where(eq(teams.abbrev, abbrev));
      if (!row) throw new Error(`no ${abbrev}`);
      return row.id;
    };
    for (const [abbrev, wildcardRank] of [
      ['BOS', 2],
      ['OTT', 1],
    ] as const)
      await handle.db
        .update(standings)
        .set({ wildcardRank })
        .where(eq(standings.teamId, await teamId(abbrev)));
    const [first, second] = shape(await loadBracket(handle.db, 'NHL'));
    expect(first?.[0]).toMatch(/^A1 BUF \d, WC\d BOS \d$/);
    expect(first?.[2]).toMatch(/^M1 CAR 4, WC\d OTT 0$/);
    expect(second?.[1]).toBe('M1 CAR 0, M3 PHI 0');
  });

  it('a response without the round keeps the one stored, and writes nothing again', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-26' });
    const game = upcoming('2025030145', '2026-04-27', [PHI, PIT], { round: 1, game: 5 });
    await upsertGames(handle.db, [game]);
    expect(await upsertGames(handle.db, [{ ...game, playoff: null }])).toBe(0);
    const [row] = await handle.db.select().from(games).where(eq(games.publicId, 'nhl-2025030145'));
    expect(row).toMatchObject({ playoffRound: 1, playoffGame: 5 });
  });

  it('a round that has not started shows who is through', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-29' });
    const [, second] = shape(await loadBracket(handle.db, 'NHL'));
    // Carolina and Philadelphia had won; the East's other half was still playing.
    expect(second?.[0]).toBe('- TBD 0, - TBD 0');
    expect(second?.[1]).toBe('M1 CAR 0, M3 PHI 0');
  });
});

describe('last spring in the NBA', () => {
  it('the bracket runs from the play-in to the final', async () => {
    await seedPostseason(handle, 'NBA');
    const bracket = await loadBracket(handle.db, 'NBA');
    expect(bracket).toMatchObject({ league: 'NBA', season: '2025-26', state: 'finished' });
    expect(bracket.rounds.map((r) => r.round)).toEqual([0, 1, 2, 3, 4]);
    expect(shape(bracket)).toEqual([
      [
        '7 PHI 1, 8 ORL 0',
        '9 CHA 1, 10 MIA 0',
        '- ORL 1, - CHA 0',
        '7 PHX 0, 8 POR 1',
        '9 LAC 0, 10 GS 1',
        '- PHX 1, - GS 0',
      ],
      [
        '1 DET 4, 8 ORL 3',
        '4 CLE 4, 5 TOR 3',
        '3 NY 4, 6 ATL 2',
        '2 BOS 3, 7 PHI 4',
        '1 OKC 4, 8 PHX 0',
        '4 LAL 4, 5 HOU 2',
        '3 DEN 2, 6 MIN 4',
        '2 SA 4, 7 POR 1',
      ],
      ['1 DET 3, 4 CLE 4', '3 NY 4, 7 PHI 0', '1 OKC 4, 4 LAL 0', '6 MIN 2, 2 SA 4'],
      ['4 CLE 0, 3 NY 4', '1 OKC 3, 2 SA 4'],
      ['3 NY 4, 2 SA 1'],
    ]);
  });

  it('during the play-in the top seeds wait for the 7th and 8th seed', async () => {
    await seedPostseason(handle, 'NBA', { to: '2026-04-15' });
    const bracket = await loadBracket(handle.db, 'NBA');
    expect(bracket.state).toBe('started');
    expect(shape(bracket)[0]?.slice(0, 3)).toEqual([
      '7 PHI 1, 8 ORL 0',
      '9 CHA 1, 10 MIA 0',
      '- TBD 0, - TBD 0',
    ]);
    expect(shape(bracket)[1]?.[0]).toBe('1 DET 0, 8 TBD 0');
    expect(shape(bracket)[1]?.[3]).toBe('2 BOS 0, 7 TBD 0');
  });

  it('a play-in pair carries its game, so its score can stand there', async () => {
    await seedPostseason(handle, 'NBA', { to: '2026-04-15' });
    const [playIn] = (await loadBracket(handle.db, 'NBA')).rounds;
    const [first, , last] = playIn?.series ?? [];
    expect(first?.games).toHaveLength(1);
    expect(first?.games?.[0]).toMatchObject({
      status: 'FINAL',
      away: { score: expect.any(Number) },
      home: { score: expect.any(Number) },
    });
    expect(last?.games).toEqual([]);
  });

  it('play-in games are on their day', async () => {
    await seedPostseason(handle, 'NBA', { to: '2026-04-15' });
    const day = await loadDay(handle.db, '2026-04-14', prefs);
    expect(day.nextGameDate).toBe('2026-04-15');
    expect(day.games.map((g) => [g.away.abbrev, g.home.abbrev, g.playoff?.game])).toEqual([
      ['MIA', 'CHA', 2],
      ['POR', 'PHX', 1],
    ]);
  });
});

describe('before the playoffs', () => {
  it.each([
    ['NHL', 8, 'A1 BUF 0, WC1 BOS 0'],
    ['NBA', 12, '7 PHI 0, 8 ORL 0'],
  ] as const)(
    'the %s bracket shows the first round if they started today',
    async (league, series, first) => {
      await seedPostseason(handle, league, { to: '2026-04-13' });
      const bracket = await loadBracket(handle.db, league);
      expect(bracket.state).toBe('projected');
      expect(shape(bracket).flat()).toHaveLength(series);
      expect(shape(bracket)[0]?.[0]).toBe(first);
      expect(bracket.rounds.flatMap((r) => r.series).every((s) => s.gameId === null)).toBe(true);
    },
  );

  it('each team shows its season so far and what is locked, until the first playoff game', async () => {
    const buffalo = async (to: string) => {
      await seedPostseason(handle, 'NHL', { to });
      return (await loadBracket(handle.db, 'NHL')).rounds[0]?.series[0]?.top;
    };
    expect((await buffalo('2026-04-13'))?.standing).toEqual({
      wins: 50,
      losses: 23,
      points: 109,
      secured: 'seed',
    });
    expect((await buffalo('2026-04-18'))?.standing).toBeUndefined();
  });

  it.each([
    [59, 0],
    [60, 1],
  ])('with a team at %i games the bracket has %i rounds', async (gamesPlayed, rounds) => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-13' });
    const [row] = await handle.db.select().from(standings).limit(1);
    if (!row) throw new Error('no table');
    await handle.db.update(standings).set({ gamesPlayed }).where(eq(standings.teamId, row.teamId));
    expect((await loadBracket(handle.db, 'NHL')).rounds).toHaveLength(rounds);
  });

  it('a first game that is only scheduled ends nothing: the marks stay until it is played', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-13' });
    const first = upcoming('2025030141', '2026-04-18', [PHI, PIT], { round: 1, game: 1 });
    await upsertGames(handle.db, [first]);
    const before = await loadBracket(handle.db, 'NHL');
    expect(before.state).toBe('projected');
    expect(before.rounds).toHaveLength(1);
    expect(before.rounds[0]?.series[3]).toMatchObject({
      top: { team: { abbrev: 'PIT' }, standing: { secured: 'seed' } },
      gameId: 'nhl-2025030141',
    });
    await upsertGames(handle.db, [{ ...first, status: 'LIVE', homeScore: 0, awayScore: 0 }]);
    expect((await loadBracket(handle.db, 'NHL')).state).toBe('started');
  });

  it('is empty with no table', async () => {
    expect(await loadBracket(handle.db, 'NHL')).toEqual({
      league: 'NHL',
      season: null,
      state: 'projected',
      rounds: [],
    });
  });
});

describe('games a decided series no longer needs', () => {
  const statusOf = async (id: string) =>
    (await handle.db.select().from(games).where(eq(games.publicId, id)))[0]?.status;
  const now = new Date('2026-05-04T12:00:00Z');

  it('are cancelled once a side has four wins, and leave every list', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-29' });
    await upsertGames(handle.db, [
      upcoming('2025030147', '2026-05-03', [PHI, PIT], { round: 1, game: 7 }),
    ]);
    expect(await cancelUnneeded(handle.db, 'NHL')).toBe(1);
    expect(await cancelUnneeded(handle.db, 'NHL')).toBe(0);
    expect(await statusOf('nhl-2025030147')).toBe('CANCELLED');
    expect((await loadDay(handle.db, '2026-05-03', prefs)).games).toEqual([]);
    expect((await loadDay(handle.db, '2026-04-29', prefs)).nextGameDate).toBeNull();
    expect((await loadTeam(handle.db, 'nhl-5', prefs, now))?.nextGames).toEqual([]);
    expect((await loadDataHealth(handle.db, now)).join()).not.toContain('2025030147');
  });

  it('are cancelled by the results job, though the day no longer lists them', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-29' });
    await upsertGames(handle.db, [
      upcoming('2025030147', '2026-05-03', [PHI, PIT], { round: 1, game: 7 }),
    ]);
    const client = fakeClient({ [nhlUrls.score('2026-05-03')]: { games: [] } });
    await runJob(context(client, now), 'results', resultsJob, {
      league: 'NHL',
      date: '2026-05-03',
    });
    expect(await statusOf('nhl-2025030147')).toBe('CANCELLED');
  });

  it('stay while the series is open, whatever a response leaves out', async () => {
    await seedPostseason(handle, 'NHL', { to: '2026-04-27' });
    await upsertGames(handle.db, [
      upcoming('2025030147', '2026-05-03', [PHI, PIT], { round: 1, game: 7 }),
    ]);
    expect(await cancelUnneeded(handle.db, 'NHL')).toBe(0);
    expect(await statusOf('nhl-2025030147')).toBe('SCHEDULED');
  });
});

it('the playoffs start for the season stats with round 1, not with the play-in', async () => {
  await seedPostseason(handle, 'NBA', { to: '2026-04-17' });
  // The play-in is over for more than 54 h, and the first playoff games have not been stored.
  const reasons = await loadDataHealth(handle.db, new Date('2026-04-21T12:00:00Z'));
  expect(reasons.join()).not.toContain('season stats');
  const client = fakeClient({});
  await runJob(context(client, new Date('2026-04-18T11:00:00Z')), 'season-stats', seasonStatsJob, {
    league: 'NBA',
  });
  // Only play-in games are stored here, so there are no stats to ask for.
  expect(client.requests).toEqual([]);
});
