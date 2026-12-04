import type {
  CountriesResponse,
  CountryCode,
  DayGameResponse,
  PlayerRow,
} from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { loadingSummary, nightSummary, otherPrefs } from '../src/lib/night-summary';
import { tenseDay } from '../src/lib/tonight';
import type { StoredPrefs } from '../src/state/prefs';

const TODAY = '2026-03-24';
const PAST = '2026-03-23';

const player = (id: string, nationality: CountryCode | null) => ({
  id,
  firstName: 'A',
  lastName: id,
  nationality,
});
const line = (id: string, nationality: CountryCode | null): PlayerRow => ({
  type: 'line',
  side: 'home',
  player: player(id, nationality),
  line: {
    kind: 'basketball_player',
    stats: {
      minutes: 30,
      points: 10,
      rebounds: 5,
      assists: 2,
      fgMade: 4,
      fgAttempted: 9,
      threeMade: 1,
      threeAttempted: 3,
      ftMade: 1,
      ftAttempted: 2,
      turnovers: 1,
      steals: 1,
      blocks: 0,
      offRebounds: 1,
      defRebounds: 4,
      fouls: 2,
      plusMinus: 3,
    },
  },
});
const dnp = (id: string, nationality: CountryCode | null): PlayerRow => ({
  type: 'dnp',
  side: 'home',
  player: player(id, nationality),
  reason: null,
});
const upcoming = (id: string, nationality: CountryCode | null): PlayerRow => ({
  type: 'upcoming',
  side: 'home',
  player: player(id, nationality),
});

const game = (rows: PlayerRow[], over: Partial<DayGameResponse> = {}): DayGameResponse => ({
  id: 'nba-401810001',
  league: 'NBA',
  seasonType: 'REG',
  gameDate: PAST,
  startTimeUtc: '2026-03-23T23:00:00.000Z',
  status: 'FINAL',
  endedIn: 'REG',
  away: { abbrev: 'DAL', score: 100 },
  home: { abbrev: 'GS', score: 110 },
  rows,
  ...over,
});
const nhlGame = (rows: PlayerRow[] = [], over: Partial<DayGameResponse> = {}) =>
  game(rows, { id: 'nhl-2025021126', league: 'NHL', ...over });

const prefs = (over: Partial<StoredPrefs> = {}): StoredPrefs => ({
  leagues: ['NBA', 'NHL'],
  countries: ['LVA'],
  favorites: [],
  hidden: [],
  ...over,
});

const COUNTS: CountriesResponse['countries'] = [
  { code: 'LVA', counts: { NHL: 6, NBA: 1 } },
  { code: 'SWE', counts: { NHL: 6 } },
  { code: 'FIN', counts: { NHL: 3 } },
  { code: 'DEU', counts: { NBA: 2, NHL: 1 } },
];

// The wording, read with plain spaces; the no-break spaces are pinned by their own test below.
const text = (s: ReturnType<typeof nightSummary>) =>
  s ? (s.lead + s.rest).replaceAll('\u00a0', ' ') : null;

describe('nightSummary', () => {
  it('counts who played out of the followed country, and names a league on with no games', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [game([line('nba-1', 'LVA')])] },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(s).toEqual({
      lead: '1\u00a0of\u00a07',
      rest: ' players from Latvia played. No\u00a0NHL\u00a0games.',
    });
  });

  it('counts only the leagues that are on', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [game([line('nba-1', 'LVA')])] },
      COUNTS,
      prefs({ leagues: ['NBA'] }),
      TODAY,
    );
    // One NBA Latvian, and he played; with NHL off there is no "No NHL games".
    expect(text(s)).toBe('1 player from Latvia played.');
  });

  it('says all when every followed player played', () => {
    const s = nightSummary(
      {
        gameDate: PAST,
        games: [nhlGame([line('nhl-1', 'FIN'), line('nhl-2', 'FIN'), line('nhl-3', 'FIN')])],
      },
      COUNTS,
      prefs({ countries: ['FIN'], leagues: ['NHL'] }),
      TODAY,
    );
    expect(s).toEqual({ lead: 'All\u00a03', rest: ' players from Finland played.' });
  });

  it('names a country by its everyday name', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'RUS')])] },
      undefined,
      prefs({ countries: ['RUS'], leagues: ['NHL'] }),
      TODAY,
    );
    expect(s?.rest).toContain('from Russia played.');
  });

  it('says none of them played on a day without their rows', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [game([])] },
      COUNTS,
      prefs({ countries: ['SWE'] }),
      TODAY,
    );
    expect(s).toEqual({
      lead: 'None',
      rest: ' of the 6 players from Sweden played. No\u00a0NHL\u00a0games.',
    });
  });

  it('without the country counts drops "of N"', () => {
    const one = { gameDate: PAST, games: [game([line('nba-1', 'LVA')]), nhlGame()] };
    expect(text(nightSummary(one, undefined, prefs(), TODAY))).toBe('1 player from Latvia played.');
    const none = { gameDate: PAST, games: [game([]), nhlGame()] };
    expect(text(nightSummary(none, undefined, prefs(), TODAY))).toBe(
      'None of your players from Latvia played.',
    );
  });

  it('drops "of N" when the counts are fewer than the players on screen', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'FIN'), line('nhl-2', 'FIN')])] },
      [{ code: 'FIN', counts: { NHL: 1 } }],
      prefs({ countries: ['FIN'] }),
      TODAY,
    );
    expect(text(s)).toBe('2 players from Finland played. No NBA games.');
  });

  it.each<[string, string]>([
    [TODAY, '2 of 7 players from Latvia play tonight.'],
    // No "on Fri, Oct 16": the title names the day, and its starts can fall on the next local day.
    ['2026-10-16', '2 of 7 players from Latvia will play.'],
  ])('a game day still to play (%s) says who plays, naming only tonight', (gameDate, expected) => {
    const rows = [upcoming('nhl-1', 'LVA'), upcoming('nhl-2', 'LVA')];
    const s = nightSummary(
      {
        gameDate,
        games: [
          nhlGame(rows, { gameDate, status: 'SCHEDULED' }),
          game([], { gameDate, status: 'SCHEDULED' }),
        ],
      },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(text(s)).toBe(expected);
  });

  it('one player to come tonight reads "plays"', () => {
    const s = nightSummary(
      {
        gameDate: TODAY,
        games: [
          nhlGame([upcoming('nhl-1', 'LVA')], { gameDate: TODAY, status: 'SCHEDULED' }),
          game([], { gameDate: TODAY, status: 'SCHEDULED' }),
        ],
      },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(text(s)).toBe('1 of 7 players from Latvia plays tonight.');
  });

  // A postponed game isn't played, so a later day with nothing else isn't in the past.
  it('a later day with every game postponed says who will play', () => {
    const gameDate = '2026-10-16';
    const s = nightSummary(
      {
        gameDate,
        games: [
          nhlGame([upcoming('nhl-1', 'LVA')], { gameDate, status: 'POSTPONED' }),
          game([], { gameDate, status: 'CANCELLED' }),
        ],
      },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(text(s)).toBe('None of the 7 players from Latvia will play.');
  });

  it('a later day reads "will play", for one player too', () => {
    const gameDate = '2026-10-16';
    const s = nightSummary(
      {
        gameDate,
        games: [
          nhlGame([upcoming('nhl-1', 'LVA')], { gameDate, status: 'SCHEDULED' }),
          game([], { gameDate, status: 'SCHEDULED' }),
        ],
      },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(text(s)).toBe('1 of 7 players from Latvia will play.');
  });

  it('today with every game over reads as played, counting the rows still waiting for stats', () => {
    const s = nightSummary(
      {
        gameDate: TODAY,
        games: [
          nhlGame([upcoming('nhl-1', 'LVA')], { gameDate: TODAY }),
          game([], { gameDate: TODAY }),
        ],
      },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(text(s)).toBe('1 of 7 players from Latvia played.');
  });

  it('a DNP is not counted as played', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'LVA'), dnp('nhl-2', 'LVA')]), game([])] },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(text(s)).toBe('1 of 7 players from Latvia played.');
  });

  it("a postponed game's rows are not counted", () => {
    const s = nightSummary(
      {
        gameDate: PAST,
        games: [nhlGame([upcoming('nhl-1', 'LVA')], { status: 'POSTPONED' }), game([])],
      },
      COUNTS,
      prefs(),
      TODAY,
    );
    expect(text(s)).toBe('None of the 7 players from Latvia played.');
  });

  const hiddenPlayer = (
    id: string,
    league: 'NBA' | 'NHL',
    nationality: CountryCode | null,
    active = true,
  ) => ({ id, league, nationality, active });

  it('hidden players are left out, of the count and of N', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'LVA'), line('nhl-2', 'LVA')]), game([])] },
      COUNTS,
      prefs({ hidden: ['nhl-2'] }),
      TODAY,
      [hiddenPlayer('nhl-2', 'NHL', 'LVA')],
    );
    expect(text(s)).toBe('1 of 6 players from Latvia played.');
  });

  it('hiding the one who played says none of the rest did', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame(), game([line('nba-1', 'LVA')])] },
      COUNTS,
      prefs({ hidden: ['nba-1'] }),
      TODAY,
      [hiddenPlayer('nba-1', 'NBA', 'LVA')],
    );
    expect(text(s)).toBe('None of the 6 players from Latvia played.');
  });

  it('a hidden player from elsewhere, in a league off, retired or no longer hidden keeps N', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'LVA')])] },
      COUNTS,
      prefs({ leagues: ['NHL'], hidden: ['nba-5', 'nhl-3', 'nhl-4'] }),
      TODAY,
      [
        hiddenPlayer('nba-5', 'NBA', 'LVA'),
        hiddenPlayer('nhl-3', 'NHL', 'SWE'),
        hiddenPlayer('nhl-4', 'NHL', 'LVA', false),
        hiddenPlayer('nhl-5', 'NHL', 'LVA'),
        hiddenPlayer('nhl-6', 'NHL', null),
      ],
    );
    // nhl-5 is a stale entry from before he was unhidden.
    expect(text(s)).toBe('1 of 6 players from Latvia played.');
  });

  it('drops "of N" while the hidden players are not loaded', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'LVA')]), game([])] },
      COUNTS,
      prefs({ hidden: ['nhl-2'] }),
      TODAY,
      undefined,
    );
    expect(text(s)).toBe('1 player from Latvia played.');
  });

  it.each<[CountryCode[], string]>([
    [['FIN', 'LVA'], '1 of 10 players from Finland and Latvia played.'],
    [['DEU', 'FIN', 'LVA'], '1 of 13 players from 3 countries played.'],
  ])('names two countries and counts three or more (%j)', (countries, expected) => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'LVA')]), game([])] },
      COUNTS,
      prefs({ countries }),
      TODAY,
    );
    expect(text(s)).toBe(expected);
  });

  it('adds the favorites from outside the followed countries', () => {
    const s = nightSummary(
      {
        gameDate: PAST,
        games: [
          nhlGame([line('nhl-1', 'LVA'), line('nhl-9', 'USA')]),
          game([line('nba-9', 'USA')]),
        ],
      },
      COUNTS,
      prefs({ favorites: ['nba-9', 'nhl-1', 'nhl-9'] }),
      TODAY,
    );
    // nhl-1 is a favorite from Latvia: counted once, with Latvia.
    expect(text(s)).toBe('1 of 7 players from Latvia played. Plus 2 favorites.');
  });

  it('a favorite from outside who played when none of the country did', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-9', 'USA')]), game([])] },
      COUNTS,
      prefs({ favorites: ['nhl-9'] }),
      TODAY,
    );
    expect(text(s)).toBe('None of the 7 players from Latvia played. 1 favorite did.');
  });

  it('a favorite with no nationality counts as from outside', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'LVA'), line('nhl-9', null)]), game([])] },
      COUNTS,
      prefs({ favorites: ['nhl-9'] }),
      TODAY,
    );
    expect(text(s)).toBe('1 of 7 players from Latvia played. Plus 1 favorite.');
  });

  it('favorites alone say how many of them played', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame([line('nhl-1', 'USA'), line('nhl-2', 'CAN')]), game([])] },
      COUNTS,
      prefs({ countries: [], favorites: ['nhl-1', 'nhl-2', 'nhl-3'] }),
      TODAY,
    );
    expect(s).toEqual({ lead: '2', rest: ' of your favorites played.' });
  });

  it('favorites alone, none of them on the day', () => {
    const s = nightSummary(
      { gameDate: PAST, games: [nhlGame(), game([])] },
      COUNTS,
      prefs({ countries: [], favorites: ['nhl-1'] }),
      TODAY,
    );
    expect(text(s)).toBe('None of your favorites played.');
  });

  it('keeps the count, "Plus 1 favorite" and "No NHL games." each on one line', () => {
    const s = nightSummary(
      {
        gameDate: PAST,
        games: [game([line('nba-1', 'LVA'), line('nba-9', 'USA')])],
      },
      COUNTS,
      prefs({ favorites: ['nba-9'] }),
      TODAY,
    );
    expect(s).toEqual({
      lead: '1\u00a0of\u00a07',
      rest: ' players from Latvia played. Plus\u00a01\u00a0favorite. No\u00a0NHL\u00a0games.',
    });
  });

  it('a later day without any of the country says no one will, and the favorites will', () => {
    const gameDate = '2026-10-16';
    const s = nightSummary(
      {
        gameDate,
        games: [
          nhlGame([upcoming('nhl-9', 'USA')], { gameDate, status: 'SCHEDULED' }),
          game([], { gameDate, status: 'SCHEDULED' }),
        ],
      },
      COUNTS,
      prefs({ favorites: ['nhl-9'] }),
      TODAY,
    );
    expect(text(s)).toBe('None of the 7 players from Latvia will play. 1 favorite will.');
  });

  it('just past midnight in Riga, last night played and the US night ahead plays tonight', () => {
    // 00:30 in Riga on Mar 25: Mar 23 is the latest game day, Mar 24's games are still to start.
    const day = tenseDay('2026-03-23', '2026-03-25', '2026-03-24');
    const last = nightSummary(
      { gameDate: '2026-03-23', games: [game([line('nba-1', 'LVA')])] },
      COUNTS,
      prefs({ leagues: ['NBA'] }),
      day,
    );
    expect(text(last)).toBe('1 player from Latvia played.');
    const tonight = nightSummary(
      {
        gameDate: '2026-03-24',
        games: [
          nhlGame([upcoming('nhl-1', 'LVA'), upcoming('nhl-2', 'LVA')], {
            gameDate: '2026-03-24',
            status: 'SCHEDULED',
          }),
        ],
      },
      COUNTS,
      prefs({ leagues: ['NHL'] }),
      day,
    );
    expect(text(tonight)).toBe('2 of 6 players from Latvia play tonight.');
  });

  it('at 02:30 in Riga, a night still in play plays tonight, its finished game counting', () => {
    const games = [
      nhlGame([line('nhl-1', 'LVA')], { gameDate: PAST, status: 'LIVE' }),
      game([upcoming('nba-1', 'LVA')], { gameDate: PAST, status: 'SCHEDULED' }),
      nhlGame([line('nhl-2', 'LVA')], { id: 'nhl-2025021127', gameDate: PAST }),
    ];
    const day = tenseDay(PAST, '2026-03-25', TODAY, games);
    const s = nightSummary({ gameDate: PAST, games }, COUNTS, prefs(), day);
    expect(text(s)).toBe('3 of 7 players from Latvia play tonight.');
  });

  it('on a US evening the night under way plays tonight', () => {
    const day = tenseDay('2026-03-24', '2026-03-24', '2026-03-25');
    const s = nightSummary(
      {
        gameDate: '2026-03-24',
        games: [nhlGame([upcoming('nhl-1', 'LVA')], { gameDate: '2026-03-24', status: 'LIVE' })],
      },
      COUNTS,
      prefs({ leagues: ['NHL'] }),
      day,
    );
    expect(text(s)).toBe('1 of 6 players from Latvia plays tonight.');
  });

  it('following nobody has no summary', () => {
    expect(
      nightSummary({ gameDate: PAST, games: [game([])] }, COUNTS, prefs({ countries: [] }), TODAY),
    ).toBeNull();
  });
});

describe('loadingSummary', () => {
  // While a day fetched for the old prefs stands in for the new one, its rows aren't these prefs':
  // the line names whose players are coming, with no count.
  it.each<[CountryCode[], string]>([
    [['LVA'], 'Loading players from Latvia…'],
    [['LVA', 'SWE'], 'Loading players from Latvia and Sweden…'],
    [['DEU', 'FIN', 'LVA'], 'Loading players from 3 countries…'],
  ])('following %j reads "%s"', (countries, expected) => {
    expect(text(loadingSummary(prefs({ countries })))).toBe(expected);
  });

  it('has no count in bold', () => {
    expect(loadingSummary(prefs())?.lead).toBe('');
  });

  it('names your favorites when no country is followed', () => {
    expect(text(loadingSummary(prefs({ countries: [], favorites: ['nhl-9'] })))).toBe(
      'Loading your favorites…',
    );
  });

  it('following nobody has no line', () => {
    expect(loadingSummary(prefs({ countries: [] }))).toBeNull();
  });
});

describe('otherPrefs', () => {
  it('is false for a day of its own (not a placeholder)', () => {
    expect(otherPrefs(false, prefs(), prefs({ countries: ['LVA', 'SWE'] }))).toBe(false);
  });

  it('is false for a date step: the placeholder has the same prefs', () => {
    expect(otherPrefs(true, prefs(), prefs())).toBe(false);
  });

  it('is false before any day has settled (the cold start)', () => {
    expect(otherPrefs(true, null, prefs())).toBe(false);
  });

  it.each<[string, Partial<StoredPrefs>]>([
    ['a country', { countries: ['LVA', 'SWE'] }],
    ['a league', { leagues: ['NBA'] }],
    ['a favorite', { favorites: ['nhl-9'] }],
    ['a hidden player', { hidden: ['nba-1'] }],
  ])('is true while the placeholder was fetched before %s changed', (_what, over) => {
    expect(otherPrefs(true, prefs(), prefs(over))).toBe(true);
  });
});
