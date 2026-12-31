import type { PGlite } from '@electric-sql/pglite';
import type { GameSummary, LineStats, Prefs } from '@our-players/shared';
import { eq, sql } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DbHandle } from '../src/db/client';
import { upsertGames, upsertStatLines } from '../src/db/games';
import { upsertPlayers } from '../src/db/players';
import { players, statLines } from '../src/db/schema';
import { upsertTeams } from '../src/db/teams';
import {
  boxScoreRows,
  type DayGame,
  type DayPlayer,
  type DayRow,
  gameDayRows,
} from '../src/game-day-rows';
import { resultsJob } from '../src/jobs/results';
import { rosterJob } from '../src/jobs/roster';
import { type JobContext, runJob } from '../src/jobs/runner';
import { createLogger } from '../src/log';
import { formatRecap, loadBoxScore, loadRecap } from '../src/recap';
import { espnUrls } from '../src/sources/espn-nba';
import { nhlUrls } from '../src/sources/nhl';
import { createTestDb } from './db';
import { girgensons, girgensonsLine, merzlikinsLine, NO_OVERRIDES, nhlGame, nyi } from './db-data';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';

const DATE = '2026-01-17';

type Over = Partial<Pick<GameSummary, 'status' | 'endedIn'>> & { noScore?: true };
const game = ({ noScore, ...over }: Over = {}): DayGame => ({
  summary: {
    id: 'nhl-2025020760',
    league: 'NHL',
    seasonType: 'REG',
    gameDate: '2026-01-17',
    startTimeUtc: '2026-01-17T23:00:00.000Z',
    status: 'FINAL',
    endedIn: 'SO',
    away: { abbrev: 'CBJ', score: noScore ? null : 4 },
    home: { abbrev: 'PIT', score: noScore ? null : 3 },
    ...over,
  },
  awayTeamId: 1,
  homeTeamId: 2,
  periodScores: null,
  boxScoreStored: true,
});

const player: DayPlayer = {
  publicId: 'nhl-10',
  league: 'NHL',
  nationality: 'LVA',
  firstName: 'Elvis',
  lastName: 'Merzlikins',
  positionGroup: 'goalie',
  currentTeamId: 1,
};

const skater: LineStats = {
  kind: 'hockey_skater',
  stats: { goals: 1, assists: 1, points: 2, plusMinus: 2, shots: 4, toiSeconds: 1112 },
};
const goalie: LineStats = {
  kind: 'hockey_goalie',
  stats: {
    saves: 28,
    shotsAgainst: 30,
    goalsAgainst: 2,
    savePct: 0.9333,
    toiSeconds: 3600,
    decision: 'W',
  },
};

const lineRow = (line: LineStats): DayRow => ({ player, side: 'away', kind: 'line', line });
const recapOf = (rows: DayRow[], g: DayGame = game()) =>
  formatRecap(DATE, ['LVA'], [{ game: g, rows }]);

describe('formatRecap', () => {
  it('a skater line reads goals, assists, plus-minus, shots and time on ice', () => {
    expect(recapOf([lineRow(skater)])).toContain('CBJ  1 G · 1 A · +2 · 4 SOG · 18:32');
  });

  it('control characters in a name are shown escaped, never sent to the terminal', () => {
    const odd = { ...player, lastName: 'X\u001b]52;c;AAAA\u0007\u009b2J\nY' };
    const text = recapOf([{ player: odd, side: 'away', kind: 'line', line: skater }]);
    expect(text.replaceAll('\n', '')).not.toMatch(/\p{Cc}/u);
    expect(text.split('\n')).toHaveLength(3);
  });

  it('a goalie line reads saves/shots, save percentage, goals against and decision', () => {
    expect(recapOf([lineRow(goalie)])).toContain('CBJ  28/30 · .933 · 2 GA · W');
  });

  it('a basketball line reads points, rebounds, assists, minutes, then shooting', () => {
    const line: LineStats = {
      kind: 'basketball_player',
      stats: {
        minutes: 31,
        points: 22,
        rebounds: 8,
        assists: 3,
        fgMade: 8,
        fgAttempted: 15,
        threeMade: 3,
        threeAttempted: 7,
        ftMade: 3,
        ftAttempted: 3,
        turnovers: 0,
        steals: 0,
        blocks: 0,
        offRebounds: 0,
        defRebounds: 0,
        fouls: 0,
        plusMinus: 0,
      },
    };
    expect(recapOf([lineRow(line)])).toContain(
      'CBJ  22 PTS · 8 REB · 3 AST · 31 MIN · FG 8-15 · 3PT 3-7 · FT 3-3',
    );
  });

  it.each([
    ["COACH'S DECISION", "DNP — Coach's decision"],
    [null, 'DNP'],
  ])('a dnp row with reason %s reads %s', (reason, text) => {
    expect(recapOf([{ player, side: 'away', kind: 'dnp', reason }])).toMatch(
      new RegExp(`CBJ {2}${text}$`, 'm'),
    );
  });

  it('a not-in-lineup row reads Not in lineup', () => {
    expect(recapOf([{ player, side: 'away', kind: 'not-in-lineup' }])).toContain(
      'Elvis Merzlikins  CBJ  Not in lineup',
    );
  });

  it.each<[Over, string]>([
    [{ status: 'LIVE', endedIn: null }, 'In progress'],
    [{ status: 'FINAL' }, 'Waiting for stats'],
  ])('an upcoming row in a game %o reads %s', (over, text) => {
    expect(recapOf([{ player, side: 'away', kind: 'upcoming' }], game(over))).toContain(
      `Elvis Merzlikins  CBJ  ${text}`,
    );
  });

  it.each<[Over, string]>([
    [{}, 'CBJ 4 – 3 PIT  Final/SO'],
    [{ endedIn: 'REG' }, 'CBJ 4 – 3 PIT  Final'],
    [{ status: 'LIVE', endedIn: null }, 'CBJ 4 – 3 PIT  Live'],
    [{ status: 'SCHEDULED', noScore: true, endedIn: null }, 'CBJ @ PIT  23:00 UTC'],
    [{ status: 'POSTPONED', noScore: true, endedIn: null }, 'CBJ @ PIT  Postponed'],
    [{ status: 'CANCELLED', noScore: true, endedIn: null }, 'CBJ @ PIT  Cancelled'],
  ])('game header for %o reads %s', (over, header) => {
    const text = recapOf([lineRow(skater)], game(over));
    expect(text.split('\n')).toContain(header);
  });

  it("a league heading precedes that league's games", () => {
    const lines = recapOf([lineRow(skater)]).split('\n');
    expect(lines[0]).toBe('NHL 2026-01-17');
    expect(lines[1]).toBe('CBJ 4 – 3 PIT  Final/SO');
  });

  it('no groups reads no players from the countries on that date', () => {
    expect(formatRecap(DATE, ['LVA'], [])).toBe('No players from LVA on 2026-01-17.');
    expect(formatRecap(DATE, ['LVA', 'EST'], [])).toBe('No players from LVA, EST on 2026-01-17.');
  });
});

// --- loadRecap over the real ingestion code ---

const GAME = '2025020760';
const ROSTER_DAY = '2026-10-18';
const TEAMS = ['CBJ', 'FLA', 'PIT'];

function calendar(): unknown {
  const raw = loadFixture('nhl', 'schedule-calendar', ROSTER_DAY) as {
    teams: { abbrev: string }[];
  };
  raw.teams = raw.teams.filter((t) => TEAMS.includes(t.abbrev));
  return raw;
}

function score(): unknown {
  const raw = loadFixture('nhl', 'score', DATE) as { games: { id: number }[] };
  raw.games = raw.games.filter((g) => String(g.id) === GAME);
  return raw;
}

const routes = (): Record<string, unknown> => ({
  [nhlUrls.scheduleCalendar(ROSTER_DAY)]: calendar(),
  ...Object.fromEntries(TEAMS.map((t) => [nhlUrls.roster(t), loadFixture('nhl', 'roster', t)])),
  [nhlUrls.score(DATE)]: score(),
  [nhlUrls.boxscore(GAME)]: loadFixture('nhl', 'boxscore', GAME),
  [nhlUrls.playerLanding('8476878')]: loadFixture('nhl', 'player-landing', '8476878'),
  [nhlUrls.playerLanding('8478007')]: loadFixture('nhl', 'player-landing', '8478007'),
});

const lva: Prefs = {
  leagues: new Set(['NHL', 'NBA']),
  countries: new Set(['LVA']),
  favorites: new Set(),
  hidden: new Set(),
};

let handle: DbHandle;

describe('loadRecap', () => {
  beforeEach(async () => {
    handle = await createTestDb();
    const ctx: JobContext = {
      db: handle.db,
      client: fakeClient(routes()),
      now: () => new Date(`${ROSTER_DAY}T12:00:00Z`),
      log: createLogger(() => {}),
      overrides: NO_OVERRIDES,
    };
    await runJob(ctx, 'roster', rosterJob, { league: 'NHL' });
    await runJob(ctx, 'results', resultsJob, { league: 'NHL', date: DATE });
    // A healthy scratch: on CBJ's roster, not in the box score.
    await upsertPlayers(handle.db, [{ ...girgensons, currentTeamExternalId: '29' }], NO_OVERRIDES);
  });

  afterEach(() => handle.close());

  it("the day's recap shows the game, both LVA goalies' lines and Girgensons not in lineup", async () => {
    const text = formatRecap(
      DATE,
      ['LVA'],
      gameDayRows(await loadRecap(handle.db, DATE, lva), lva),
    );

    expect(text).toBe(
      [
        'NHL 2026-01-17',
        'CBJ 4 – 3 PIT  Final/SO',
        '  Elvis Merzlikins   CBJ  30/33 · .909 · 3 GA · W',
        '  Zemgus Girgensons  CBJ  Not in lineup',
        '  Arturs Silovs      PIT  23/26 · .885 · 3 GA · OTL',
      ].join('\n'),
    );
  });

  it('loads only the shown players and their lines', async () => {
    const day = await loadRecap(handle.db, DATE, lva);

    expect(day.players.map((p) => p.lastName).sort()).toEqual([
      'Girgensons',
      'Merzlikins',
      'Silovs',
    ]);
    expect(day.lines.map((l) => l.playerPublicId).sort()).toEqual(['nhl-8478007', 'nhl-8481668']);
  });

  it("a game page has no absence row for a player who played another team's game that day", async () => {
    await upsertTeams(handle.db, [nyi]);
    await upsertGames(handle.db, [{ ...nhlGame, gameDate: DATE }]);
    const rows = async () => {
      const box = await loadBoxScore(handle.db, `nhl-${GAME}`, lva);
      return box && boxScoreRows(box, lva).filter((r) => r.player.publicId === girgensons.publicId);
    };
    expect((await rows())?.map((r) => r.kind)).toEqual(['not-in-lineup']);

    await upsertStatLines(handle.db, nhlGame.publicId, [girgensonsLine]);
    expect(await rows()).toEqual([]);
  });

  it('a box score stored while the game page loads brings no line without its player', async () => {
    const { db } = handle;
    const silovs = eq(players.publicId, 'nhl-8481668');
    const [player] = await db.select({ id: players.id }).from(players).where(silovs);
    if (!player) throw new Error('Silovs is not stored');
    const lines = await db.delete(statLines).where(eq(statLines.playerId, player.id)).returning();
    expect(lines).toHaveLength(1);
    // Now only the line ties him to the day.
    await db.update(players).set({ currentTeamId: null }).where(silovs);

    const { $client: client } = db as unknown as { $client: PGlite };
    const query = client.query.bind(client);
    let reads = 0;
    const spy = vi.spyOn(client, 'query').mockImplementation(async (...args) => {
      const result = await query(...args);
      // The game is the first read; this lands between the two that follow.
      if (++reads === 2) await db.insert(statLines).values(lines);
      return result as never;
    });
    // Restored even on a failure: a later test reuses this client (test/db.ts).
    const box = await loadBoxScore(db, `nhl-${GAME}`, lva).finally(() => spy.mockRestore());

    expect(reads).toBeGreaterThan(2);
    const ids = box?.players.map((p) => p.publicId) ?? [];
    expect(ids.length).toBeGreaterThan(40);
    expect(box?.lines.filter((l) => !ids.includes(l.playerPublicId))).toEqual([]);
  });

  it('a day with NHL and NBA games shows a block per league, with Porziņģis in the NBA one', async () => {
    const DAY = '2026-03-16';
    // An NHL game on the NBA fixtures' date: Merzlikins (CBJ, stored by the roster run) in net.
    await upsertTeams(handle.db, [nyi]);
    await upsertGames(handle.db, [
      { ...nhlGame, gameDate: DAY, startTimeUtc: '2026-03-16T23:00:00.000Z' },
    ]);
    await upsertStatLines(handle.db, nhlGame.publicId, [merzlikinsLine]);
    const ctx: JobContext = {
      db: handle.db,
      client: fakeClient({
        [espnUrls.scoreboard(DAY)]: loadFixture('espn-nba', 'scoreboard', DAY),
        [espnUrls.summary('401810839')]: loadFixture('espn-nba', 'summary', '401810839'),
        [espnUrls.athlete('3102531')]: loadFixture('espn-nba', 'athlete', '3102531'),
      }),
      now: () => new Date(`${ROSTER_DAY}T12:00:00Z`),
      log: createLogger(() => {}),
      overrides: NO_OVERRIDES,
    };
    await runJob(ctx, 'results', resultsJob, { league: 'NBA', date: DAY });

    const text = formatRecap(DAY, ['LVA'], gameDayRows(await loadRecap(handle.db, DAY, lva), lva));

    const lines = text.split('\n');
    expect(lines).toContain('NHL 2026-03-16');
    expect(lines).toContain('NBA 2026-03-16');
    expect(text).toContain(
      'Kristaps Porzingis  GS  30 PTS · 5 REB · 4 AST · 26 MIN · FG 8-13 · 3PT 1-5 · FT 13-14',
    );
  });

  it('a database that was never migrated says to run a job first', async () => {
    const { db } = handle;
    await db.execute(sql`alter table games rename to gone`);
    try {
      await expect(loadRecap(db, DATE, lva)).rejects.toThrow(
        'the database has no tables yet: run `pnpm job` (any job migrates it) first',
      );
    } finally {
      await db.execute(sql`alter table gone rename to games`);
    }
  });
});
