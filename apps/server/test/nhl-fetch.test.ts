import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { HttpError, type PoliteResponse } from '../src/http/polite-client';
import {
  fetchBoxscore,
  fetchRoster,
  fetchScheduleCalendar,
  fetchScore,
  fetchSeasonStats,
  nhlUrls,
} from '../src/sources/nhl/client';
import { fakeClient } from './fake-client';
import { loadFixture } from './fixtures';
import { list, only } from './json';

const fixtureText = (endpoint: string, id: string) =>
  readFileSync(new URL(`./fixtures/nhl/${endpoint}/${id}.json`, import.meta.url), 'utf8');

// A fake polite client that serves one body for any URL and records what was asked for.
function serving(text: string) {
  return {
    get: vi.fn(
      async (url: string): Promise<PoliteResponse> => ({
        url,
        status: 200,
        text,
        bytes: Buffer.byteLength(text, 'utf8'),
      }),
    ),
  };
}

describe('NHL fetchers', () => {
  it('fetchBoxscore requests the gamecenter boxscore and maps Merzlikins (30 saves)', async () => {
    const client = serving(fixtureText('boxscore', '2025020760'));
    const { lines } = await fetchBoxscore(client, '2025020760');
    expect(client.get).toHaveBeenCalledWith(
      'https://api-web.nhle.com/v1/gamecenter/2025020760/boxscore',
    );
    const l = only(lines, (x) => x.playerPublicId === 'nhl-8478007', 'Merzlikins line');
    expect(l.kind === 'hockey_goalie' && l.played && l.stats.saves).toBe(30);
  });

  it('fetchScore requests the score of the date', async () => {
    const client = serving(fixtureText('score', '2026-01-17'));
    const { games } = await fetchScore(client, '2026-01-17');
    expect(client.get).toHaveBeenCalledWith('https://api-web.nhle.com/v1/score/2026-01-17');
    expect(games.some((g) => g.publicId === 'nhl-2025020760')).toBe(true);
  });

  it('fetchScheduleCalendar requests the schedule calendar of the date', async () => {
    const client = serving(fixtureText('schedule-calendar', '2026-10-18'));
    const { teams } = await fetchScheduleCalendar(client, '2026-10-18');
    expect(client.get).toHaveBeenCalledWith(nhlUrls.scheduleCalendar('2026-10-18'));
    expect(teams).toHaveLength(32);
  });

  it("fetchRoster requests the team's current roster by abbrev and sets its id", async () => {
    const client = serving(fixtureText('roster', 'FLA'));
    const { players } = await fetchRoster(client, { abbrev: 'FLA', externalId: '13' });
    expect(client.get).toHaveBeenCalledWith('https://api-web.nhle.com/v1/roster/FLA/current');
    const vilmanis = only(players, (p) => p.externalId === '8483771', 'Vilmanis');
    expect(vilmanis.currentTeamExternalId).toBe('13');
  });

  describe('fetchSeasonStats', () => {
    const calendar = {
      teams: list(loadFixture('nhl', 'schedule-calendar', '2025-12-01'), 'teams').filter((t) =>
        ['EDM', 'PIT'].includes(String(t.abbrev)),
      ),
    };
    const club = (id: string) => loadFixture('nhl', 'club-stats', id);

    it("asks every club of that season's calendar and merges a traded player", async () => {
      const client = fakeClient({
        [nhlUrls.scheduleCalendar('2025-12-01')]: calendar,
        [nhlUrls.clubStats('EDM', '20252026', 2)]: club('EDM-20252026-2'),
        [nhlUrls.clubStats('PIT', '20252026', 2)]: club('PIT-20252026-2'),
      });
      const rows = await fetchSeasonStats(client, '2025-26', 'REG');
      expect(client.requests).toHaveLength(3);
      expect(client.requests).toContain('https://api-web.nhle.com/v1/club-stats/EDM/20252026/2');
      const skinner = only(rows, (r) => r.playerPublicId === 'nhl-8479973', 'Skinner');
      expect(skinner.stats.gamesPlayed).toBe(50);
    });

    it('fails whole when one club fails, so no traded player gets half a total', async () => {
      const client = fakeClient({
        [nhlUrls.scheduleCalendar('2025-12-01')]: calendar,
        [nhlUrls.clubStats('EDM', '20252026', 2)]: club('EDM-20252026-2'),
      });
      await expect(fetchSeasonStats(client, '2025-26', 'REG')).rejects.toThrow('club-stats/PIT');
    });

    it('throws when the source answers with another season', async () => {
      const client = fakeClient({
        [nhlUrls.scheduleCalendar('2026-12-01')]: calendar,
        [nhlUrls.clubStats('EDM', '20262027', 2)]: club('EDM-20252026-2'),
        [nhlUrls.clubStats('PIT', '20262027', 2)]: club('PIT-20252026-2'),
      });
      await expect(fetchSeasonStats(client, '2026-27', 'REG')).rejects.toThrow(
        /asked for \w+ 2026-27 REG, got 2025-26 REG/,
      );
    });

    it('throws when no club lists a player', async () => {
      const client = fakeClient({
        [nhlUrls.scheduleCalendar('2025-12-01')]: calendar,
        [nhlUrls.clubStats('EDM', '20252026', 3)]: club('CHI-20252026-3'),
        [nhlUrls.clubStats('PIT', '20252026', 3)]: club('CHI-20252026-3'),
      });
      await expect(fetchSeasonStats(client, '2025-26', 'POST')).rejects.toThrow(
        'nhl club-stats: no player in any club, 2025-26 POST',
      );
    });

    it('asks nothing for the preseason, which the source does not keep', async () => {
      const client = fakeClient({});
      expect(await fetchSeasonStats(client, '2025-26', 'PRE')).toEqual([]);
      expect(client.requests).toEqual([]);
    });

    it('rejects a malformed season before any request', async () => {
      const client = fakeClient({});
      await expect(fetchSeasonStats(client, '2025-27', 'REG')).rejects.toThrow(
        /^nhl club-stats: unknown season "2025-27"/,
      );
      expect(client.requests).toEqual([]);
    });
  });

  it('throws naming source and endpoint when the body is not JSON', async () => {
    await expect(fetchBoxscore(serving('<html>'), '2025020760')).rejects.toThrow(
      /^nhl boxscore: response is not JSON/,
    );
  });

  it('lets the client HttpError through unchanged', async () => {
    const err = new HttpError('u', 404, 'GET u → 404');
    const client = {
      get: vi.fn(async (): Promise<PoliteResponse> => {
        throw err;
      }),
    };
    await expect(fetchBoxscore(client, '2025020760')).rejects.toBe(err);
  });
});
