// TS 6 loads no @types by default, and this Node script needs them.
/// <reference types="node" />
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import {
  bracketResponseSchema,
  type DayGameResponse,
  dayResponseSchema,
  gameResponseSchema,
  type League,
  standingsResponseSchema,
  type TeamResponse,
  teamResponseSchema,
} from '@our-players/shared';
import { type Browser, chromium, type Page } from 'playwright';
import { DEFAULT_PREFS, type StoredPrefs } from '../src/state/prefs';
import { layout } from '../src/tokens';
import { serveWeb } from './web-server';

// Own ports, so this runs next to `pnpm dev:server` (:3001) and `pnpm dev:mobile` (:8081).
const API_PORT = 3101;
const WEB_PORT = 8091;
const API = `http://localhost:${API_PORT}`;
const WEB = `http://localhost:${WEB_PORT}`;
const OUT = resolve('.screenshots');
// apps/server/scripts/screenshot-api.ts serves these seeds with these clocks; the web build asks the first.
const SEEDS = {
  march: { port: API_PORT, now: new Date('2026-03-24T12:00:00Z') },
  playoffs: { port: 3102, now: new Date('2026-04-26T12:00:00Z') },
  summer: { port: 3103, now: new Date('2026-07-15T12:00:00Z') },
} as const;
const WEB_DIR = join(OUT, 'web');
// Twice react-native-web's 100 ms scroll-end delay.
const SCROLL_QUIET_MS = 200;

const children: ChildProcess[] = [];
let server: Server | undefined;
let browser: Browser | undefined;

async function step<T>(name: string, fn: () => Promise<T>): Promise<T> {
  console.log(`> ${name}`);
  try {
    return await fn();
  } catch (e) {
    throw new Error(`step "${name}" failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}

async function answers(url: string): Promise<boolean> {
  try {
    await fetch(url, { signal: AbortSignal.timeout(1000) });
    return true;
  } catch {
    return false;
  }
}

// Detached = its own process group (Ctrl-C doesn't reach it), so killing -pid also takes tsx's node child.
function spawnGroup(cmd: string, args: string[], cwd: string): ChildProcess {
  const child = spawn(cmd, args, { cwd, detached: true, stdio: ['ignore', 'pipe', 'inherit'] });
  children.push(child);
  return child;
}

function waitForReady(child: ChildProcess): Promise<void> {
  return new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(new Error('no "ready" within 60 s')), 60_000);
    child.once('error', fail);
    child.once('exit', (code) => fail(new Error(`exited with ${code} before "ready"`)));
    if (!child.stdout) return fail(new Error('no stdout'));
    // Keeps reading after "ready" (the request log), so a full pipe never blocks the API.
    createInterface({ input: child.stdout }).on('line', (line) => {
      if (line.trim() === 'ready') {
        clearTimeout(timer);
        ok();
      }
    });
  });
}

function run(cmd: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((ok, fail) => {
    const child = spawn(cmd, args, { stdio: 'inherit', env });
    child.once('error', fail);
    child.once('exit', (code) => (code === 0 ? ok() : fail(new Error(`exited with ${code}`))));
  });
}

// Stored prefs other than the defaults, written before the first load as the app's persist layer does.
// `after` runs once the image is taken: checks that belong to the shot but not to its picture.
type Shot = {
  name: string;
  prefs?: Partial<StoredPrefs>;
  seed?: keyof typeof SEEDS; // march when left out
  take: (page: Page) => Promise<void>;
  after?: (page: Page) => Promise<void>;
};

const RUST = 'nhl-8475810';
const LEONS = 'nba-4897449';
const PORZINGIS = 'nba-3102531';
const MERZLIKINS = 'nhl-8478007';
const GIRGENSONS = 'nhl-8476878';
const BALINSKIS = 'nhl-8484304';
const EMBIID = 'nba-3059318';
// The seed loads only page 1 of ESPN's season stats, which has Flagg but not Porziņģis.
const FLAGG = 'nba-5041939';
const CBJ_PIT = 'nhl-2025020760';
// The stack header's back arrow (headerBackTitle 'Back' in the root layout); a link on web.
const BACK = 'Go back';

// Stack screens stay mounted on web: Today sits under Search or Settings, aria-hidden, so text
// only counts outside an aria-hidden subtree.
const shown = (page: Page, text: string, exact = false) =>
  page
    .getByText(text, { exact })
    .and(page.locator('xpath=//*[not(ancestor-or-self::*[@aria-hidden="true"])]'));

// .first(): a wait only needs the text on screen, not that it's the only match.
async function seen(page: Page, ...texts: string[]): Promise<void> {
  for (const text of texts) await shown(page, text).first().waitFor();
}

// A period column ('SO', 'OT'): exact, since a card or log caption has "Final/SO" too.
async function column(page: Page, label: string): Promise<void> {
  await shown(page, label, true).first().waitFor();
}

// A row's tiles lay out after their first measure (one frame stacked one per row): wait until its
// height holds over two frames.
async function steady(page: Page, name: RegExp): Promise<void> {
  const row = page
    .getByRole('button', { name })
    .and(page.locator('xpath=//*[not(ancestor-or-self::*[@aria-hidden="true"])]'))
    .first();
  await row.waitFor();
  // No named function inside: tsx's keepNames would call a __name the page doesn't have.
  await row.evaluate(async (el) => {
    let last = -1;
    for (let same = 0; same < 2; ) {
      await new Promise((frame) => requestAnimationFrame(frame));
      const h = el.getBoundingClientRect().height;
      same = h === last ? same + 1 : 0;
      last = h;
    }
  });
}

// Today's dock loads the days in view for their dots after the day itself; each says aria-busy
// until its first answer (or its failure) is in. A strip scroll (the dock centring itself too) picks
// its days once react-native-web calls it settled, 100 ms after its last scroll event, so the wait
// also needs a quiet strip. Then two frames, so the dots have painted.
async function daysSettled(page: Page): Promise<void> {
  await page.waitForFunction(
    (quiet) =>
      performance.now() - ((window as unknown as { lastScroll?: number }).lastScroll ?? 0) >
        quiet && !document.querySelector('[role="radio"][aria-busy="true"]'),
    SCROLL_QUIET_MS,
  );
  await page.evaluate(
    () => new Promise((frame) => requestAnimationFrame(() => requestAnimationFrame(frame))),
  );
}

async function gone(page: Page, text: string, exact = false): Promise<void> {
  await shown(page, text, exact).first().waitFor({ state: 'hidden' });
}

// The web tab's name, which the pages set through expo-router/head.
async function titled(page: Page, title: RegExp): Promise<void> {
  await page.waitForFunction((source) => new RegExp(source).test(document.title), title.source);
}

async function day(page: Page, date?: string): Promise<void> {
  await page.goto(date ? `${WEB}/?date=${date}` : WEB);
}

async function player(page: Page, id: string): Promise<void> {
  await page.goto(`${WEB}/player/${id}`);
}

async function game(page: Page, id: string): Promise<void> {
  await page.goto(`${WEB}/game/${id}`);
}

async function standings(page: Page, query = ''): Promise<void> {
  await page.goto(`${WEB}/standings${query}`);
}

async function series(page: Page, query: string): Promise<void> {
  await page.goto(`${WEB}/series${query}`);
}

async function team(page: Page, id: string): Promise<void> {
  await page.goto(`${WEB}/team/${id}`);
}

// A team's real answer with some of it changed; the shared schema parses the result.
async function teamWith(
  page: Page,
  id: string,
  change: (real: TeamResponse) => Partial<TeamResponse>,
): Promise<void> {
  await page.context().route(
    (url) => url.pathname === `/v1/teams/${id}`,
    async (route) => {
      const response = await route.fetch();
      const real = teamResponseSchema.parse(await response.json());
      await route.fulfill({
        response,
        json: teamResponseSchema.parse({ ...real, ...change(real) }),
      });
    },
  );
}

// A team's row, by the start of its label ("Colorado Avalanche, 1st in Central, …").
const teamRow = (page: Page, team: string) =>
  page.getByRole('button', { name: new RegExp(`^${team}, \\d+\\w\\w in `) });

// The teams top to bottom, as the rows' labels name them.
const rowTeams = (page: Page): Promise<string[]> =>
  page
    .getByRole('button', { name: /, \d+\w\w in / })
    .evaluateAll((rows) => rows.map((r) => r.getAttribute('aria-label')?.split(',')[0] ?? ''));

// A file missing from the export comes back as index.html with 200, so the type is the check.
async function checkManifest(): Promise<void> {
  const get = async (path: string, type: string): Promise<Response> => {
    const res = await fetch(`${WEB}${path}`);
    const got = res.headers.get('content-type') ?? '';
    console.log(`  ${path} ${res.status} ${got}`);
    if (res.status !== 200 || !got.startsWith(type))
      throw new Error(`${path}: ${res.status} ${got}`);
    return res;
  };
  const html = await (await get('/', 'text/html')).text();
  for (const rel of ['rel="manifest"', 'rel="apple-touch-icon"']) {
    if (!html.includes(rel)) throw new Error(`/: no ${rel}`);
  }
  const manifest = (await (await get('/manifest.json', 'application/json')).json()) as {
    display?: unknown;
    icons?: { src: string }[];
  };
  if (manifest.display !== 'standalone')
    throw new Error('/manifest.json: display is not standalone');
  if (!manifest.icons?.length) throw new Error('/manifest.json: no icons');
  for (const icon of manifest.icons) await get(icon.src, 'image/png');
  await get('/apple-touch-icon.png', 'image/png');
}

// Today's header buttons push Search, Standings and Settings; Back returns to Today under them.
const OPENS = {
  Search: 'Search players',
  Standings: 'Standings',
  Settings: 'Settings',
} as const;

async function tab(page: Page, label: keyof typeof OPENS): Promise<void> {
  await page.goto(WEB);
  await switchTo(page, label);
}

// The header and Back, not a reload: the init script would write the shot's prefs over what the flow stored.
async function switchTo(page: Page, label: keyof typeof OPENS | 'Today'): Promise<void> {
  if (label === 'Today') await back(page);
  else await page.getByRole('button', { name: OPENS[label], exact: true }).click();
}

// The top screen's Back: the ones under it are still in the page.
async function back(page: Page): Promise<void> {
  await page.getByLabel(BACK, { exact: true }).last().click();
}

// The field, not Today's "Search players" button under the page.
async function search(page: Page, term: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Search players' }).fill(term);
}

async function lists(page: Page): Promise<void> {
  await tab(page, 'Settings');
  await page.getByText('Canada').waitFor();
  await shown(page, 'Favorites', true).evaluate((el) => el.scrollIntoView({ block: 'start' }));
}

// The seed has no day with several games still to play, so scheduled-night swaps the games of a real
// Mar 25 response for these; the shared schema parses the result, so the mock can't drift from the contract.
// Riga is UTC+2 that week: 17:00Z is "19:00" the same day, the rest start after midnight ("Thu 01:00").
const SCHEDULED_DATE = '2026-03-25';
const scheduled = (
  id: string,
  away: string,
  home: string,
  startTimeUtc: string,
  patch: Partial<DayGameResponse> = {},
): DayGameResponse => ({
  id,
  league: id.startsWith('nhl') ? 'NHL' : 'NBA',
  seasonType: 'REG',
  gameDate: SCHEDULED_DATE,
  startTimeUtc,
  status: 'SCHEDULED',
  endedIn: null,
  away: { abbrev: away, score: null },
  home: { abbrev: home, score: null },
  rows: [],
  ...patch,
});
const SCHEDULED_GAMES: DayGameResponse[] = [
  scheduled('nba-9900001', 'GS', 'SAC', '2026-03-26T02:00:00Z', {
    rows: [
      {
        type: 'upcoming',
        side: 'away',
        player: { id: PORZINGIS, firstName: 'Kristaps', lastName: 'Porzingis', nationality: 'LVA' },
      },
    ],
  }),
  scheduled('nba-9900002', 'ORL', 'ATL', '2026-03-25T23:00:00Z'),
  scheduled('nba-9900003', 'MIL', 'NY', '2026-03-25T23:30:00Z'),
  scheduled('nba-9900004', 'DEN', 'UTAH', '2026-03-26T01:00:00Z'),
  scheduled('nba-9900005', 'MIA', 'CHI', '2026-03-26T00:00:00Z', { status: 'POSTPONED' }),
  scheduled('nhl-9900001', 'NJD', 'NYR', '2026-03-25T17:00:00Z'),
  scheduled('nhl-9900002', 'BOS', 'BUF', '2026-03-25T23:00:00Z'),
  scheduled('nhl-9900003', 'CBJ', 'PIT', '2026-03-25T23:00:00Z'),
  scheduled('nhl-9900004', 'EDM', 'VGK', '2026-03-26T02:00:00Z'),
  scheduled('nhl-9900005', 'SEA', 'LAK', '2026-03-26T02:30:00Z'),
];

// The seed stores Mar 24 as final, though at its clock (12:00Z) the night's games are still to start:
// the morning shots get them as scheduled, so Today's Tonight section has them as it would that morning.
// Stored as final they have no records either: theirs are the seeded table's.
const TONIGHT_DATE = '2026-03-24';
async function tonightScheduled(page: Page): Promise<void> {
  await page.context().route(
    (url) => url.pathname === `/v1/days/${TONIGHT_DATE}`,
    async (route) => {
      const response = await route.fetch();
      const real = dayResponseSchema.parse(await response.json());
      const table = standingsResponseSchema.parse(
        await (await fetch(`${API}/v1/standings/NHL`)).json(),
      );
      const standing = (league: League, abbrev: string) => {
        const row = table.teams.find((r) => league === 'NHL' && r.team.abbrev === abbrev);
        if (!row) return null;
        const { wins, losses, otLosses, conference, conferenceRank: rank } = row;
        return { wins, losses, otLosses, place: { conference, rank } };
      };
      const games = real.games.map((g) => ({
        ...g,
        status: 'SCHEDULED' as const,
        endedIn: null,
        away: { ...g.away, score: null, standing: standing(g.league, g.away.abbrev) },
        home: { ...g.home, score: null, standing: standing(g.league, g.home.abbrev) },
        rows: g.rows.map(({ side, player }) => ({ type: 'upcoming' as const, side, player })),
      }));
      await route.fulfill({ response, json: dayResponseSchema.parse({ ...real, games }) });
    },
  );
}

// No seeded night has all your players sitting out, so a real one's rows are made so.
async function everyoneOut(page: Page, seed: keyof typeof SEEDS = 'march'): Promise<void> {
  await page.context().route(
    (url) => url.pathname.startsWith('/v1/days/'),
    async (route) => {
      // This mock wins over the seed's own redirect, so it fetches from that seed itself.
      const url = route.request().url().replace(API, `http://localhost:${SEEDS[seed].port}`);
      const response = await route.fetch({ url });
      const real = dayResponseSchema.parse(await response.json());
      const games = real.games.map((g) => ({
        ...g,
        rows: g.rows.map(({ side, player }) => ({ type: 'not-in-lineup' as const, side, player })),
      }));
      await route.fulfill({ response, json: dayResponseSchema.parse({ ...real, games }) });
    },
  );
}

// No name in the sat-out card breaks inside a word, which `nothingCut` can't see.
async function wordsWhole(page: Page, ...words: string[]): Promise<void> {
  for (const word of words) {
    const lines = await shown(page, word)
      .first()
      .evaluate((el, w) => {
        const text = [...el.childNodes].find((n) => n.textContent?.includes(w));
        if (!text) throw new Error(`no text node with ${w}`);
        const range = document.createRange();
        const at = text.textContent?.indexOf(w) ?? 0;
        range.setStart(text, at);
        range.setEnd(text, at + w.length);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      }, word);
    if (lines !== 1) throw new Error(`"${word}" breaks over ${lines} lines`);
  }
}

async function tonightShown(page: Page): Promise<void> {
  await page.getByRole('heading', { name: 'Tonight', exact: true }).waitFor();
}

// The Warriors have nothing ahead of them in the seed and no season stats: a game under way, one after midnight in
// Riga and one without a record, and made-up averages for all but the last few players.
const warriorsGame = (
  id: string,
  opponent: TeamResponse['nextGames'][number]['away'],
  patch: Partial<TeamResponse['nextGames'][number]>,
): TeamResponse['nextGames'][number] => ({
  id,
  league: 'NBA',
  seasonType: 'REG',
  gameDate: '2026-03-25',
  startTimeUtc: '2026-03-26T02:00:00Z',
  status: 'SCHEDULED',
  endedIn: null,
  away: { abbrev: 'GS', score: null, id: 'nba-9' },
  home: opponent,
  ...patch,
});
const warriors = ({ roster }: TeamResponse): Partial<TeamResponse> => ({
  nextGames: [
    warriorsGame(
      'nba-9900011',
      {
        abbrev: 'LAL',
        score: 61,
        id: 'nba-13',
        standing: { wins: 46, losses: 26, otLosses: null, place: null },
      },
      {
        gameDate: '2026-03-23',
        startTimeUtc: '2026-03-24T11:00:00Z',
        status: 'LIVE',
        away: { abbrev: 'GS', score: 58, id: 'nba-9' },
      },
    ),
    warriorsGame(
      'nba-9900012',
      {
        abbrev: 'MIN',
        score: null,
        id: 'nba-16',
        standing: { wins: 44, losses: 28, otLosses: null, place: null },
      },
      {},
    ),
    warriorsGame(
      'nba-9900013',
      { abbrev: 'POR', score: null, id: 'nba-22' },
      { gameDate: '2026-03-27', startTimeUtc: '2026-03-27T19:00:00Z' },
    ),
  ],
  roster: roster.map((p, i) =>
    i > roster.length - 4
      ? p
      : {
          ...p,
          seasonStats: {
            season: '2025-26',
            seasonType: 'REG',
            kind: 'basketball_player',
            basis: 'per_game',
            stats: {
              gamesPlayed: 70 - i,
              minutes: 30 - i,
              points: 27.4 - i,
              rebounds: 10.1 - i / 3,
              assists: 6.2 - i / 4,
              turnovers: 1,
              steals: 1,
              blocks: 1,
              fouls: 2,
              fgMade: 5,
              fgAttempted: 10,
              threeMade: 2,
              threeAttempted: 5,
              ftMade: 2,
              ftAttempted: 2,
              fgPct: 0.5,
              threePct: 0.4,
              ftPct: 1,
            },
          },
        },
  ),
});

// The longest team names on both sides, over a real game's scores; without its rows, so no player reads as theirs.
const LONG_NAMES = 'nba-401810899';
async function longNames(page: Page): Promise<void> {
  await page.context().route(
    (url) => url.pathname === `/v1/games/${LONG_NAMES}`,
    async (route) => {
      const response = await route.fetch();
      const real = gameResponseSchema.parse(await response.json());
      const standing = (wins: number, losses: number, rank: number) => ({
        wins,
        losses,
        otLosses: null,
        place: { conference: 'WEST' as const, rank },
      });
      const json = gameResponseSchema.parse({
        ...real,
        // Still on: a final shows no place.
        status: 'LIVE',
        endedIn: null,
        away: { ...real.away, id: 'nba-16', abbrev: 'MIN', standing: standing(44, 28, 6) },
        home: { ...real.home, id: 'nba-22', abbrev: 'POR', standing: standing(35, 37, 10) },
        rows: [],
      });
      await route.fulfill({ response, json });
    },
  );
}

// Clicks where each team's name, ›, record and place start and end on the plate; each must open that team. By place,
// not by link: the links are laid over the plate, so only a click shows which one is there.
// `lines`: the name, and its record and place if the game has them.
async function plateOpens(page: Page, teams: string[], lines = 3): Promise<void> {
  const gameTitle = await page.title();
  for (const link of await page.getByRole('link', { name: /, open team$/ }).all()) {
    const { width = 0, height = 0 } = (await link.boundingBox()) ?? {};
    if (width < layout.target || height < layout.target)
      throw new Error(`a team link of ${width} by ${height} dp, under ${layout.target}`);
  }
  for (const name of teams) {
    const label = page.getByRole('heading').first().getByText(name, { exact: true });
    const points = await label.evaluate((el) => {
      const block = el.parentElement?.parentElement;
      return [...(block?.querySelectorAll('*') ?? [])]
        .filter((leaf) => leaf.childElementCount === 0)
        .flatMap((leaf) => {
          const { left, right, top, height } = leaf.getBoundingClientRect();
          const text = leaf.textContent ?? '';
          const y = top + height / 2;
          return [
            { text, x: left + 2, y },
            { text, x: right - 2, y },
          ];
        });
    });
    // Two ends of each line and of the ›.
    const ends = 2 * (lines + 1);
    if (points.length !== ends)
      throw new Error(`${name}: ${points.length} places to click, not ${ends}`);
    for (const { text, x, y } of points) {
      await page.mouse.click(x, y);
      // A page still loading is titled "Our Players" alone.
      await page.waitForFunction(
        (title) => document.title !== title && document.title !== 'Our Players',
        gameTitle,
      );
      const opened = await page.title();
      if (opened !== `${name} · Our Players`) {
        const what = /^\p{Co}$/u.test(text) ? '›' : text;
        throw new Error(`${name}: a click on "${what}" at ${Math.round(x)} opened ${opened}`);
      }
      await back(page);
      await page.waitForFunction((title) => document.title === title, gameTitle);
    }
  }
}

const PENGUINS_HEADING = { name: 'Pittsburgh Penguins', exact: true } as const;
const placeLink = (page: Page) => page.getByRole('link', { name: /, open standings$/ });

const SHOTS: Shot[] = [
  {
    name: 'today',
    take: async (page) => {
      await tonightScheduled(page);
      await day(page);
      await seen(page, 'Other games (9)', 'Porzingis', '34-38', '23-49');
      await tonightShown(page);
      await seen(page, 'PIT 35-19-16', 'COL 46-13-10');
    },
  },
  {
    // Silovs played for PIT that night (25 of 27, W), so Rust is the only favorite needed.
    name: 'night-mixed',
    prefs: { favorites: [RUST] },
    take: async (page) => {
      await day(page, '2026-03-16');
      // The NHL card's game has no records, so only the NBA card shows them.
      await seen(page, 'Other games (8)', 'Silovs', 'Rust', 'Porzingis', '33-35', '16-51');
      await page
        .getByRole('button', {
          name: 'Win, Pittsburgh Penguins 7–2 at Colorado Avalanche, Final, NHL, open game',
          exact: true,
        })
        .waitFor();
    },
    // The Latest cell answers to the words it shows, for voice control.
    after: async (page) => {
      await page.getByRole('button', { name: 'Latest: Mon, Mar 23' }).click({ timeout: 5000 });
      await page.getByRole('heading', { name: 'Monday, March 23' }).waitFor();
    },
  },
  {
    name: 'night-busy',
    prefs: { favorites: [RUST] },
    take: async (page) => {
      await day(page, '2026-03-16');
      // Other games starts open; a row's score is split into team parts, so its label finds it.
      await page.getByRole('button', { name: /Orlando Magic 112–124 Atlanta Hawks/ }).waitFor();
      await page
        .getByText('Other games (8)')
        .evaluate((el) => el.scrollIntoView({ block: 'start' }));
    },
  },
  {
    name: 'dnp',
    prefs: { favorites: [LEONS] },
    take: async (page) => {
      await tonightScheduled(page);
      await day(page, '2026-03-23');
      await seen(page, "DNP — Coach's decision");
      await tonightShown(page);
    },
  },
  {
    name: 'not-in-lineup',
    take: async (page) => {
      await day(page, '2026-01-17');
      await seen(page, 'Not in lineup', 'Merzlikins', 'Silovs', '22-19-7', '22-14-11');
    },
  },
  {
    name: 'sat-out',
    take: async (page) => {
      await everyoneOut(page);
      await day(page, '2026-01-17');
      await seen(page, 'CBJ', 'PIT', 'Merzlikins', 'Girgensons', 'Silovs');
    },
  },
  {
    name: 'upcoming',
    prefs: { favorites: [RUST] },
    take: async (page) => {
      await day(page, '2026-10-16');
      // No "Not started" under the name: the plate's start time says it.
      await seen(page, 'Rust', 'Sat 04:00', '0-0-0');
      // With their seasons loaded (in each row's label; the season line inside the button isn't read).
      // October: the numbers are last season's, and each label says so.
      for (const name of ['Bryan Rust', 'Arturs Silovs'])
        await page.getByRole('button', { name: new RegExp(`^${name}, .*Last season`) }).waitFor();
    },
  },
  {
    // A night of games still to play: start times in the scores' place, Postponed in its own.
    name: 'scheduled-night',
    take: async (page) => {
      await page.context().route(
        (url) => url.pathname === `/v1/days/${SCHEDULED_DATE}`,
        async (route) => {
          const response = await route.fetch();
          const real = dayResponseSchema.parse(await response.json());
          const json = dayResponseSchema.parse({ ...real, games: SCHEDULED_GAMES });
          await route.fulfill({ response, json });
        },
      );
      await day(page, SCHEDULED_DATE);
      await seen(page, 'Porzingis', 'Other games (9)', '19:00', 'Postponed');
    },
  },
  {
    name: 'waiting',
    take: async (page) => {
      await day(page, '2026-03-24');
      await seen(page, 'Waiting for stats', 'Girgensons');
    },
  },
  {
    name: 'empty-past',
    prefs: { countries: ['SWE'] },
    take: async (page) => {
      await tonightScheduled(page);
      await day(page, '2026-03-23');
      await seen(page, 'None of the 6 players from Sweden played.', 'Other games (10)');
      await tonightShown(page);
    },
  },
  {
    name: 'empty-future',
    take: async (page) => {
      await day(page, '2026-03-25');
      // The seed has finals on this day after its latest, so the sentence reads "played" (every game is
      // over) while the line under Your players still offers Next game day (after the latest, once meta is in).
      await seen(page, 'None of the 7 players from Latvia played. No NBA games.', 'Next game day');
    },
  },
  {
    name: 'nothing-followed',
    prefs: { countries: [] },
    take: async (page) => {
      await day(page);
      await seen(page, 'Pick a country or star a player to see their lines here each morning.');
    },
  },
  {
    name: 'api-down',
    take: async (page) => {
      await page.context().route(`${API}/**`, (r) => r.abort());
      await day(page);
      await seen(page, 'Can’t reach the server');
    },
  },
  {
    name: 'offline-banner',
    take: async (page) => {
      await day(page);
      await seen(page, 'Other games (9)');
      await page.context().route(`${API}/**`, (r) => r.abort());
      // Past the 5-minute staleTime, then the focus event TanStack Query listens for on web.
      await page.clock.fastForward('06:00');
      await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
      await seen(page, 'Couldn’t refresh — showing saved data.');
    },
  },
  {
    // Mar 23's previous game day in the seed is Mar 16: the step fails, Mar 23 stays on screen.
    name: 'today-step-failed',
    take: async (page) => {
      await day(page, '2026-03-23');
      await seen(page, 'Other games (9)', 'Porzingis');
      await page.context().route(`${API}/v1/days/**`, (r) => r.abort());
      await page.getByRole('radio', { name: 'Mon, Mar 16' }).click();
      await seen(page, 'Couldn’t load Mon, Mar 16.', 'Try again');
      await page.getByRole('heading', { name: 'Monday, March 23' }).waitFor();
      // Not `aria-disabled="false"`: react-native-web leaves the attribute out when it's false.
      await page.getByRole('radio', { name: 'Mon, Mar 16', disabled: false }).waitFor();
      // The pointer's hover tint on Mon 16 would read as a half-selection.
      await page.mouse.move(0, 0);
    },
    // Tapping the day that failed again tries it again.
    after: async (page) => {
      // One line of text keeps the box at one touch target, its button reaching into the padding.
      const line = await page.getByRole('alert').first().boundingBox();
      if (line?.height !== layout.target)
        throw new Error(`one-line banner is ${line?.height} px, not ${layout.target}`);
      // Narrow like a large font: the wrapped text still keeps air inside its box.
      await page.setViewportSize({ width: 200, height: 915 });
      // The header above wraps too, and moves the list once it is measured: both boxes from after that.
      await daysSettled(page);
      const box = await page.getByRole('alert').first().boundingBox();
      const text = await shown(page, 'Couldn’t load Mon, Mar 16.').first().boundingBox();
      if (!box || !text || text.y - box.y < 4 || box.y + box.height - text.y - text.height < 4)
        throw new Error(`banner text touches its box: ${JSON.stringify({ box, text })}`);
      await page.setViewportSize({ width: 412, height: 915 });
      await page.context().unroute(`${API}/v1/days/**`);
      await page.getByRole('radio', { name: 'Mon, Mar 16' }).click();
      await page.getByRole('heading', { name: 'Monday, March 16' }).waitFor();
      await gone(page, 'Couldn’t load Mon, Mar 16.');
    },
  },
  {
    name: 'today-step-offline',
    take: async (page) => {
      await day(page, '2026-03-23');
      await seen(page, 'Other games (9)', 'Porzingis');
      await page.context().setOffline(true);
      await page.getByRole('radio', { name: 'Mon, Mar 16' }).click();
      await seen(page, 'You’re offline — couldn’t open Mon, Mar 16.');
      await page.mouse.move(0, 0);
    },
  },
  {
    name: 'search-empty',
    take: async (page) => {
      await tab(page, 'Search');
      await seen(page, 'Type at least 2 letters of a player’s name.');
    },
  },
  {
    // Before a search, your favorites under the hint; typing replaces them.
    name: 'search-favorites',
    prefs: { favorites: [PORZINGIS, RUST] },
    take: async (page) => {
      await tab(page, 'Search');
      await page
        .getByRole('button', {
          name: 'Open Kristaps Porzingis, Golden State Warriors, Center',
          exact: true,
        })
        .waitFor();
      await page
        .getByRole('button', {
          name: 'Open Bryan Rust, Pittsburgh Penguins, Right wing',
          exact: true,
        })
        .waitFor();
    },
    after: async (page) => {
      await search(page, 'ins');
      await seen(page, 'Jamir Watkins');
      await gone(page, 'Bryan Rust');
    },
  },
  {
    // "ins": both leagues, two Latvians (one starred, one hidden) and two others.
    name: 'search-results',
    prefs: { favorites: [MERZLIKINS], hidden: [BALINSKIS] },
    take: async (page) => {
      await tab(page, 'Search');
      await search(page, 'ins');
      await seen(page, 'Jamir Watkins', 'Uvis Balinskis', 'Elvis Merzlikins');
      await page
        .getByRole('checkbox', { name: 'Favorite Elvis Merzlikins', checked: true })
        .waitFor();
      // Hide lives on the player page; a hidden player's row shows the tag.
      await seen(page, 'Hidden');
      // The three with no current team take the side of their last game, which loads after the results
      // (one player request each), so the shot waits for all three fills.
      await seen(
        page,
        'Columbus Blue Jackets, Goalie',
        'Colorado Avalanche, ',
        'Washington Wizards, ',
      );
    },
  },
  {
    name: 'search-no-match',
    take: async (page) => {
      await tab(page, 'Search');
      await search(page, 'zzzz');
      await seen(page, 'No player matches “zzzz”.');
    },
  },
  {
    // A misspelt name: no exact match, so the rows for its first four letters.
    name: 'search-fallback',
    take: async (page) => {
      await tab(page, 'Search');
      await search(page, 'merzlikens');
      await seen(page, 'No exact match for “merzlikens”. Players matching “merz”:');
      await seen(page, 'Columbus Blue Jackets, Goalie');
    },
  },
  {
    name: 'search-api-down',
    take: async (page) => {
      await tab(page, 'Search');
      // After the first load: the tab is reached with the API up, then a search finds it down.
      await page.context().route(`${API}/**`, (r) => r.abort());
      await search(page, 'silovs');
      await seen(page, 'Can’t reach the server');
    },
  },
  {
    name: 'settings',
    take: async (page) => {
      await tab(page, 'Settings');
      // Show all comes only with /v1/countries (Latvia shows before it loads, being selected).
      await page.getByText(/^Show all \d+ countries$/).waitFor();
    },
  },
  {
    name: 'settings-one-league',
    take: async (page) => {
      await tab(page, 'Settings');
      await page.getByText('Canada').waitFor();
      // NBA off leaves NHL as the last league, so its switch is the disabled one.
      await page.getByRole('switch', { name: 'NBA' }).click();
      await page.getByText('At least one league stays on.').waitFor();
      // The whole row is the switch now: move off it, or the shot shows its hover tint.
      await page.mouse.move(0, 0);
    },
  },
  {
    name: 'settings-search',
    take: async (page) => {
      await tab(page, 'Settings');
      await page.getByText('Canada').waitFor();
      await page.getByLabel('Search countries').fill('sw');
      await page.getByText('Canada').waitFor({ state: 'hidden' });
      await page.getByText('Switzerland').waitFor();
    },
  },
  {
    // Show all opens the full list in place and becomes Show fewer at its end.
    name: 'settings-show-fewer',
    take: async (page) => {
      await tab(page, 'Settings');
      await page.getByText('Canada').waitFor();
      await page.getByRole('button', { name: /^Show all \d+ countries$/ }).click();
      await page.getByRole('button', { name: 'Show fewer countries' }).scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
    },
  },
  {
    name: 'settings-about',
    take: async (page) => {
      await tab(page, 'Settings');
      await page.getByText('Canada').waitFor();
      await page.getByRole('link', { name: 'Privacy policy' }).waitFor();
      await page.getByRole('link', { name: 'Add to Home Screen' }).scrollIntoViewIfNeeded();
    },
  },
  {
    name: 'settings-lists',
    prefs: { favorites: [PORZINGIS, RUST], hidden: [GIRGENSONS] },
    take: async (page) => {
      await lists(page);
      await seen(page, 'Kristaps Porzingis', 'Bryan Rust', 'Zemgus Girgensons');
    },
  },
  {
    name: 'settings-undo',
    prefs: { favorites: [PORZINGIS, RUST] },
    take: async (page) => {
      await lists(page);
      await page.getByRole('button', { name: 'Remove Kristaps Porzingis' }).click();
      await page.getByRole('button', { name: 'Undo removing Kristaps Porzingis' }).waitFor();
      await seen(page, 'Undo');
      // The pointer stays on the removed row: move off it, or its hover tint reads as a "removed" panel.
      await page.mouse.move(0, 0);
    },
    // Leaving Settings makes the removal final: back there, no Undo and no Porziņģis.
    after: async (page) => {
      await switchTo(page, 'Today');
      await seen(page, 'Other games');
      await switchTo(page, 'Settings');
      await page.getByRole('button', { name: 'Remove Bryan Rust' }).waitFor();
      await gone(page, 'Undo', true);
      await gone(page, 'Kristaps Porzingis');
    },
  },
  {
    name: 'settings-lists-empty',
    take: async (page) => {
      await lists(page);
      await seen(page, 'No favorites yet. Star players in Search.');
      await seen(page, 'Nobody hidden. Hidden players never show on Today.');
    },
  },
  {
    // Criterion 2 on web: no countries, so only the star puts Porziņģis on Today.
    name: 'flow-favorite',
    prefs: { countries: [] },
    take: async (page) => {
      await day(page, '2026-03-16');
      await seen(page, 'Pick a country or star a player to see their lines here each morning.');
      await switchTo(page, 'Search');
      await search(page, 'porzingis');
      await seen(page, 'Kristaps Porzingis');
      await page.getByRole('checkbox', { name: 'Favorite Kristaps Porzingis' }).click();
      await page
        .getByRole('checkbox', { name: 'Favorite Kristaps Porzingis', checked: true })
        .waitFor();
      await switchTo(page, 'Today');
      // The card's own line comes with the day's rows, its heading and plate: not just the name.
      await seen(page, 'Monday, March 16', 'Your players', 'Porzingis', '125–117');
    },
  },
  {
    // Criterion 3 on web: Hide takes Silovs off Today, un-hiding brings him back (the image).
    name: 'flow-hidden',
    take: async (page) => {
      await day(page, '2026-03-16');
      await seen(page, 'Monday, March 16', 'Silovs', 'Porzingis');
      await switchTo(page, 'Search');
      await search(page, 'silovs');
      // Hide is on the player page, not the search row.
      await page.getByRole('button', { name: 'Open Arturs Silovs' }).click();
      await page.getByRole('checkbox', { name: 'Hide Arturs Silovs' }).click();
      await page.getByRole('checkbox', { name: 'Hide Arturs Silovs', checked: true }).waitFor();
      await back(page);
      await switchTo(page, 'Today');
      // The date first: while Today is still aria-hidden, "gone" would pass on no match at all.
      // Once it's on screen, keepPreviousData holds the old day until the refetch lands.
      await seen(page, 'Monday, March 16');
      await gone(page, 'Silovs');
      await seen(page, 'Porzingis');
      // Leaving Search cleared the term.
      await switchTo(page, 'Search');
      await search(page, 'silovs');
      await page.getByRole('button', { name: 'Open Arturs Silovs' }).click();
      await page.getByRole('checkbox', { name: 'Hide Arturs Silovs' }).click();
      await page.getByRole('checkbox', { name: 'Hide Arturs Silovs', checked: false }).waitFor();
      await back(page);
      await switchTo(page, 'Today');
      await seen(page, 'Monday, March 16', 'Silovs', 'Porzingis');
      await steady(page, /Arturs Silovs/);
    },
  },
  {
    name: 'player-skater',
    take: async (page) => {
      await player(page, RUST);
      await seen(page, 'Regular season 2025–26', 'TOI/GP', 'Mon, Mar 16', '7–2 @ COL');
    },
  },
  {
    name: 'player-goalie',
    take: async (page) => {
      await player(page, MERZLIKINS);
      // GAA 3.40 and SV% .883 from the seeded 2025-26 row.
      await seen(page, '3.40', '.883', 'Sat, Jan 17');
    },
  },
  {
    name: 'player-basketball',
    take: async (page) => {
      await player(page, FLAGG);
      // 1473 points in 70 games: the per-game value, not the total.
      await seen(page, '3P%', '21.0', '131–137 OT vs GS');
    },
  },
  {
    name: 'player-override',
    take: async (page) => {
      await player(page, EMBIID);
      await shown(page, 'Plays for United States', true).first().waitFor();
      await seen(page, 'No season stats yet.', 'No games yet.');
    },
  },
  {
    name: 'player-not-found',
    take: async (page) => {
      await player(page, 'nhl-1');
      await seen(page, 'No such player');
    },
    // A malformed ID never reaches the API.
    after: async (page) => {
      await player(page, 'abc');
      await seen(page, 'No such player');
    },
  },
  {
    name: 'player-api-down',
    take: async (page) => {
      await page.context().route(`${API}/v1/players/**`, (r) => r.abort());
      await player(page, RUST);
      await seen(page, 'Can’t reach the server');
    },
  },
  {
    name: 'flow-search-to-player',
    take: async (page) => {
      await tab(page, 'Search');
      await search(page, 'porzingis');
      await page.getByRole('button', { name: 'Open Kristaps Porzingis' }).click();
      await seen(page, 'Liepaja, Latvia', 'Mon, Mar 23', '137–131 OT @ DAL');
    },
    // Back from the player keeps the search; leaving Search clears it.
    after: async (page) => {
      const query = (value: string) =>
        page.waitForFunction(
          (v) =>
            document.querySelector<HTMLInputElement>('input[aria-label="Search players"]')
              ?.value === v,
          value,
        );
      await back(page);
      await query('porzingis');
      await switchTo(page, 'Today');
      await switchTo(page, 'Search');
      await query('');
    },
  },
  {
    // AC5: a deep link renders, and Today sits under it (anchor), so back goes somewhere.
    name: 'flow-deep-link',
    take: async (page) => {
      await player(page, MERZLIKINS);
      await seen(page, '3.40');
      await titled(page, /^Elvis Merz.ikins · Our Players$/);
      await page.getByLabel(BACK, { exact: true }).waitFor();
    },
    after: async (page) => {
      await page.getByLabel(BACK, { exact: true }).click();
      await seen(page, 'Other games');
      await titled(page, /^Our Players$/);
    },
  },
  {
    // AC3/AC4: the shootout table, and the CBJ section opens with Merzļikins, marked.
    name: 'game-hockey',
    take: async (page) => {
      await game(page, CBJ_PIT);
      await column(page, 'SO');
      await seen(page, 'Not in lineup', '22-19-7');
      await page
        .getByRole('button', { name: /^Elvis Merzlikins, Columbus Blue Jackets, .*, your player$/ })
        .waitFor();
      // The box's stats draw once it is measured (Gudbranson's TOI; stat cells are aria-hidden).
      await page.getByText('19:50', { exact: true }).first().waitFor();
    },
    // On a narrower phone your player's name in the box still takes one line.
    after: async (page) => {
      await page.setViewportSize({ width: 340, height: 915 });
      await page.reload();
      const name = page.getByText('E. Merzlikins', { exact: true });
      await name.first().waitFor();
      await daysSettled(page);
      const { height = 0 } = (await name.first().boundingBox()) ?? {};
      if (height === 0 || height > 25) throw new Error(`your player's name is ${height} dp tall`);
      // And no table's stats step aside for it: every group has the same name column.
      const tables = await page.evaluate(() =>
        ['Forwards', 'Defense', 'Goalies', 'Did not play'].flatMap((title) =>
          [...document.querySelectorAll('div')]
            .filter((el) => el.childElementCount === 0 && el.textContent === title)
            .map((el) => Math.round(el.parentElement?.getBoundingClientRect().width ?? 0)),
        ),
      );
      if (tables.length < 6 || new Set(tables).size > 1)
        throw new Error(`the box's name columns differ: ${tables}`);
    },
  },
  {
    name: 'game-basketball',
    take: async (page) => {
      await game(page, 'nba-401810899');
      await seen(page, 'Q4', 'Final/OT', '34-38');
      await page.getByRole('button', { name: /^Kristaps Porzingis, .*, your player$/ }).waitFor();
      // The box's stats draw once it is measured (Porzingis's FG, aria-hidden; the card says "FG 7–17").
      await page.getByText('7–17', { exact: true }).first().waitFor();
    },
  },
  {
    name: 'game-long-names',
    take: async (page) => {
      await longNames(page);
      await game(page, LONG_NAMES);
      await seen(
        page,
        'Minnesota Timberwolves',
        'Portland Trail Blazers',
        '10th in West',
        'No box score yet.',
      );
    },
  },
  {
    name: 'game-regulation',
    take: async (page) => {
      await game(page, 'nhl-2025021067');
      // The score is the plate's heading now; the bar above it has no title.
      await page
        .getByRole('heading', { name: /Pittsburgh Penguins 7–2 Colorado Avalanche/ })
        .waitFor();
      await seen(page, 'Silovs');
    },
  },
  {
    name: 'game-ot',
    take: async (page) => {
      await game(page, 'nhl-2025021064');
      await seen(page, 'Final/OT', 'NJD');
      await column(page, 'OT');
    },
    // The game without records: its links name the teams alone.
    after: async (page) => {
      for (const name of ['Boston Bruins, open team', 'New Jersey Devils, open team'])
        await page.getByRole('link', { name, exact: true }).waitFor();
    },
  },
  {
    name: 'game-upcoming',
    take: async (page) => {
      await game(page, 'nhl-2026020119');
      await seen(page, 'Your players', 'Silovs', 'No box score yet.', '0-0-0');
      await page.getByRole('button', { name: /^Arturs Silovs, .*Last season/ }).waitFor();
    },
    // No period scores yet, so no table.
    after: async (page) => {
      if ((await page.getByLabel(/total/).count()) > 0) throw new Error('a period table');
    },
  },
  {
    name: 'game-not-found',
    take: async (page) => {
      await game(page, 'nhl-1');
      await seen(page, 'No such game');
    },
    after: async (page) => {
      await game(page, 'abc');
      await seen(page, 'No such game');
    },
  },
  {
    // AC2's other half: a card on Today opens its game.
    name: 'flow-today-to-game',
    take: async (page) => {
      await day(page, '2026-01-17');
      await page
        .getByRole('button', { name: /Columbus Blue Jackets .* Pittsburgh Penguins, .*open game$/ })
        .click();
      await column(page, 'SO');
      // The click leaves the pointer over Merzlikins's row on the game: move off it, or the shot shows its hover tint.
      await page.mouse.move(0, 0);
    },
  },
  {
    // Each half of the plate opens its own team.
    name: 'flow-game-to-team',
    take: async (page) => {
      await game(page, CBJ_PIT);
      const half = (team: string) =>
        page.getByRole('link', {
          name: new RegExp(`^${team}, \\d+ wins[^A-Z]*, open team$`),
        });
      await half('Pittsburgh Penguins').click();
      await titled(page, /^Pittsburgh Penguins · Our Players$/);
      await back(page);
      await titled(page, /^(CBJ|PIT) \d+–\d+ (CBJ|PIT) · Our Players$/);
      await half('Columbus Blue Jackets').click();
      await titled(page, /^Columbus Blue Jackets · Our Players$/);
      await seen(page, 'Last games');
      await page.mouse.move(0, 0);
    },
    after: async (page) => {
      await back(page);
      await column(page, 'SO');
    },
  },
  {
    name: 'flow-game-to-player',
    take: async (page) => {
      await game(page, CBJ_PIT);
      // .first(): Your players, above the box score's marked row for him.
      await page
        .getByRole('button', { name: /^Elvis Merzlikins, / })
        .first()
        .click();
      await seen(page, '3.40');
      // The pointer lands on the player page's Last game header: move off it, or the shot shows its hover tint.
      await page.mouse.move(0, 0);
    },
    // Back on the game, the box score is still there: no skeleton while it refetches.
    after: async (page) => {
      await page.getByLabel(BACK, { exact: true }).last().click();
      await column(page, 'SO');
      await titled(page, /^CBJ \d+–\d+ PIT · Our Players$/);
      if ((await page.getByRole('progressbar', { name: 'Loading' }).count()) > 0) {
        throw new Error('a skeleton after going back');
      }
    },
  },
  {
    // Four pages deep, Home closes them all and Today is still on its day.
    name: 'flow-home',
    take: async (page) => {
      await day(page, '2026-01-17');
      await page
        .getByRole('button', { name: /Columbus Blue Jackets .* Pittsburgh Penguins, .*open game$/ })
        .click();
      await column(page, 'SO');
      await shown(page, 'Elvis Merzlikins', true).first().click();
      await seen(page, '3.40');
      await page
        .getByRole('link', { name: /Columbus Blue Jackets, open team$/ })
        .last()
        .click();
      await titled(page, /^Columbus Blue Jackets · Our Players$/);
      await page.getByRole('link', { name: /open standings$/ }).click();
      await page.getByRole('heading', { name: 'Standings', exact: true }).waitFor();
      await page.getByRole('button', { name: 'Go to Today', exact: true }).last().click();
      await page.getByRole('heading', { name: 'Saturday, January 17' }).waitFor();
      if (new URL(page.url()).search !== '?date=2026-01-17') throw new Error(`at ${page.url()}`);
      await page.mouse.move(0, 0);
    },
    after: async (page) => {
      const left = await page.getByLabel(BACK, { exact: true }).count();
      if (left > 0) throw new Error(`${left} pages still under Today`);
    },
  },
  {
    // No current team in the seed, so the role line and its link take the team of his last game.
    name: 'flow-player-to-team',
    take: async (page) => {
      await player(page, MERZLIKINS);
      await page
        .getByRole('link', {
          name: 'Goalie, last played for the Columbus Blue Jackets, open team',
          exact: true,
        })
        .click();
      await titled(page, /^Columbus Blue Jackets · Our Players$/);
      await seen(page, 'Last games');
      await page.mouse.move(0, 0);
    },
    after: async (page) => {
      await back(page);
      await seen(page, '3.40');
    },
  },
  {
    // AC2: a log row opens its game.
    name: 'flow-log-to-game',
    take: async (page) => {
      await player(page, PORZINGIS);
      // A Recent games row, not the Last game card above it.
      await page
        .getByRole('button', { name: /^Mon, Mar 16, .* at Washington Wizards, .*open game$/ })
        .click();
      await seen(page, 'Mon, Mar 16');
      await titled(page, /WSH · Our Players$/);
      // The click leaves the pointer over a "Your players" row: move off it, or the shot shows its hover tint.
      await page.mouse.move(0, 0);
    },
  },
  {
    name: 'standings-nhl',
    take: async (page) => {
      await standings(page);
      await seen(page, 'Eastern Conference', 'Atlantic', 'Metropolitan', 'Wild card', '2025–26');
      await seen(page, 'The top 3 in each division and two wild cards make the playoffs.');
      await titled(page, /^Standings · Our Players$/);
    },
    after: async (page) => {
      const teams = await rowTeams(page);
      if (teams.length !== 32) throw new Error(`${teams.length} teams, not 32`);
    },
  },
  {
    // The rest of the page: the line after the 2nd wild card, and the note under the table.
    name: 'standings-nhl-end',
    take: async (page) => {
      await standings(page);
      await shown(page, 'The top 3 in each division')
        .first()
        .evaluate((el) => el.scrollIntoView({ block: 'end' }));
    },
  },
  {
    name: 'standings-nba',
    take: async (page) => {
      await standings(page, '?league=NBA');
      await seen(page, '2025–26');
      await teamRow(page, 'Oklahoma City Thunder').waitFor();
    },
    // At 360 dp every column still fits: the table takes no sideways scroller of its own.
    after: async (page) => {
      await page.setViewportSize({ width: 360, height: 915 });
      await page.reload();
      await teamRow(page, 'Oklahoma City Thunder').waitFor();
      await daysSettled(page);
      const scrollers = await page.evaluate(
        () =>
          [...document.querySelectorAll('*')].filter(
            (el) => el.checkVisibility() && getComputedStyle(el).overflowX === 'auto',
          ).length,
      );
      if (scrollers > 0) throw new Error('the NBA table scrolls sideways at 360 dp');
    },
  },
  {
    name: 'standings-highlight',
    take: async (page) => {
      await standings(page, '?league=NBA&team=nba-9');
      // The mark in words too, on that row alone.
      const marked = page.getByRole('button', { name: /, the team you came from$/ });
      await marked.waitFor();
      const label = (await marked.getAttribute('aria-label')) ?? '';
      if (!label.startsWith('Golden State Warriors, '))
        throw new Error(`the marked row is ${label}`);
    },
    after: async (page) => {
      // On a short screen the row starts below the fold, so this one has to scroll to it.
      await page.setViewportSize({ width: 412, height: 600 });
      await page.reload();
      await page.waitForFunction(() => {
        const row = document
          .querySelector('[aria-label^="Golden State Warriors, "]')
          ?.getBoundingClientRect();
        return row !== undefined && row.top >= 0 && row.bottom <= window.innerHeight;
      });
    },
  },
  {
    // Before the new season's first table: the stored one is last season's.
    name: 'standings-last-season',
    take: async (page) => {
      await page.context().route(
        (url) => url.pathname === '/v1/standings/NHL',
        async (route) => {
          const response = await route.fetch();
          const real = standingsResponseSchema.parse(await response.json());
          const json = standingsResponseSchema.parse({
            ...real,
            season: '2024-25',
            teams: real.teams.map((row) => ({ ...row, season: '2024-25' })),
          });
          await route.fulfill({ response, json });
        },
      );
      await standings(page);
      await seen(page, 'Last season’s final table.', '2024–25');
    },
  },
  {
    name: 'standings-loading',
    take: async (page) => {
      // Never answered, so the skeleton stays.
      await page.context().route(`${API}/v1/standings/**`, () => {});
      await standings(page);
      await page.getByRole('progressbar', { name: 'Loading' }).last().waitFor();
    },
  },
  {
    name: 'standings-api-down',
    take: async (page) => {
      await page.context().route(`${API}/v1/standings/**`, (r) => r.abort());
      await standings(page);
      await seen(page, 'Can’t reach the server', 'Try again');
    },
  },
  {
    // Opened online: the web build loads a page's code on its first visit.
    name: 'standings-offline',
    take: async (page) => {
      await standings(page);
      await teamRow(page, 'Pittsburgh Penguins').waitFor();
      await page.context().setOffline(true);
      await page.getByRole('radio', { name: 'NBA', exact: true }).click();
      await seen(page, 'Can’t reach the server', 'Try again');
      await page.mouse.move(0, 0);
    },
  },
  {
    name: 'flow-today-to-standings',
    take: async (page) => {
      await tab(page, 'Standings');
      await teamRow(page, 'Pittsburgh Penguins').waitFor();
      await page.getByRole('radio', { name: 'NBA', exact: true }).click();
      await teamRow(page, 'Boston Celtics').waitFor();
      await teamRow(page, 'Golden State Warriors').waitFor();
      await page.mouse.move(0, 0);
    },
    // Back leaves the page in one step, whatever was switched; then a league that fails to load shows the
    // error and nothing of the league before it.
    after: async (page) => {
      await back(page);
      await seen(page, 'Other games');
      await page.reload();
      await page.context().route(`${API}/v1/standings/NBA`, (r) => r.abort());
      await switchTo(page, 'Standings');
      await teamRow(page, 'Pittsburgh Penguins').waitFor();
      await page.getByRole('radio', { name: 'NBA', exact: true }).click();
      await seen(page, 'Can’t reach the server');
      const left = await rowTeams(page);
      if (left.length > 0) throw new Error(`rows of the other league: ${left.join(', ')}`);
    },
  },
  {
    // Most of the season the API sends no rounds: only the table, whatever the address asks for.
    name: 'standings-no-bracket',
    take: async (page) => {
      await page.context().route('**/v1/bracket/*', async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, json: { ...(await response.json()), rounds: [] } });
      });
      await standings(page, '?league=NHL&view=bracket');
      await seen(page, 'Eastern Conference');
      if ((await page.getByRole('radio', { name: 'Bracket' }).count()) > 0)
        throw new Error('a bracket is offered without rounds');
    },
  },
  {
    name: 'standings-bracket-projected',
    take: async (page) => {
      await standings(page, '?league=NHL&view=bracket');
      await seen(page, 'If the playoffs started today', 'Round 1', 'Sure of a playoff spot');
    },
  },
  {
    // The last week, when some seeds are locked: the March table with a few teams' marks set.
    name: 'standings-bracket-locked',
    take: async (page) => {
      await page.context().route('**/v1/bracket/NHL', async (route) => {
        const response = await route.fetch();
        const json = bracketResponseSchema.parse(await response.json());
        for (const { top, bottom } of json.rounds.flatMap((r) => r.series)) {
          if (top.standing) top.standing.secured = 'seed';
          if (bottom.standing) bottom.standing.secured = bottom.seed === 'WC2' ? null : 'spot';
        }
        await route.fulfill({ response, json });
      });
      await standings(page, '?league=NHL&view=bracket');
      await seen(page, 'Sure of a playoff spot', 'Seed locked');
    },
  },
  {
    // The widest line: a four-letter code, its record and a mark.
    name: 'standings-bracket-locked-nba',
    take: async (page) => {
      await page.context().route('**/v1/bracket/NBA', async (route) => {
        const response = await route.fetch();
        const json = bracketResponseSchema.parse(await response.json());
        for (const { top, bottom } of json.rounds.flatMap((r) => r.series)) {
          if (top.standing) top.standing.secured = 'seed';
          if (bottom.standing) bottom.standing.secured = null;
          if (top.team?.abbrev === 'OKC') top.team.abbrev = 'UTAH';
        }
        await route.fulfill({ response, json });
      });
      await standings(page, '?league=NBA&view=bracket');
      await seen(page, 'UTAH', 'Seed locked');
    },
  },
  {
    name: 'standings-bracket-projected-nba',
    take: async (page) => {
      await standings(page, '?league=NBA&view=bracket');
      await seen(page, 'Round 1', 'Play-In');
    },
  },
  {
    name: 'playoffs-sat-out',
    prefs: { favorites: [RUST] },
    seed: 'playoffs',
    take: async (page) => {
      await everyoneOut(page, 'playoffs');
      await day(page);
      await seen(page, 'Rust', 'Silovs', 'Game 4 · PHI leads 3–1');
    },
  },
  {
    name: 'playoffs-today',
    seed: 'playoffs',
    prefs: { favorites: [RUST] },
    take: async (page) => {
      await day(page);
      await seen(page, 'Silovs', 'Rust', 'Round 1', 'Tonight', 'Girgensons', 'PHI leads 3–1');
    },
  },
  {
    name: 'playoffs-play-in',
    seed: 'playoffs',
    take: async (page) => {
      await day(page, '2026-04-15');
      await seen(page, 'Porzingis', 'Play-In', '9th vs 10th', '7th vs 8th');
    },
  },
  {
    // The day's games to come, with the season going in.
    name: 'playoffs-upcoming',
    seed: 'playoffs',
    take: async (page) => {
      await day(page, '2026-04-26');
      await seen(page, 'Girgensons', 'Round 1');
    },
  },
  {
    name: 'playoffs-game',
    seed: 'playoffs',
    prefs: { favorites: [RUST] },
    take: async (page) => {
      await game(page, 'nhl-2025030144');
      await seen(page, 'Your players', 'Round 1', 'Game 4', 'PHI leads 3–1');
    },
  },
  {
    name: 'playoffs-player',
    seed: 'playoffs',
    take: async (page) => {
      await player(page, RUST);
      await seen(page, 'Playoffs 2025–26', 'Regular season 2025–26');
      // Hidden from screen readers: each row's label says it.
      await page.getByText('vs Playoffs avg').waitFor();
    },
  },
  {
    // One play-in game is no form: against his regular season.
    name: 'playoffs-player-play-in',
    seed: 'playoffs',
    take: async (page) => {
      await player(page, PORZINGIS);
      await seen(page, 'Play-In', 'Recent games');
    },
  },
  {
    name: 'playoffs-team',
    seed: 'playoffs',
    take: async (page) => {
      await team(page, 'nhl-5');
      await seen(page, 'Last games', 'Roster');
    },
  },
  {
    name: 'playoffs-team-roster',
    seed: 'playoffs',
    take: async (page) => {
      await team(page, 'nhl-5');
      await page.getByRole('radio', { name: 'Playoffs', exact: true, checked: true }).waitFor();
      await shown(page, 'Roster', true).evaluate((el) => el.scrollIntoView({ block: 'start' }));
    },
    after: async (page) => {
      await page.getByRole('radio', { name: 'Regular season', exact: true }).click();
      await page.getByRole('button', { name: /^Sidney Crosby, 68 GP, / }).waitFor();
    },
  },
  {
    // The bracket opens by itself once the playoffs are on, and the table stays one tap away.
    name: 'standings-bracket-nhl',
    seed: 'playoffs',
    take: async (page) => {
      await standings(page, '?league=NHL');
      await seen(page, 'East', 'West');
    },
    after: async (page) => {
      // Drawn whole: 7 series a conference and the final, undecided ones too.
      await seen(page, 'Stanley Cup Final', 'TBD');
      const tiles = await page.getByLabel(/^(Round \d|Conference Final), /).count();
      if (tiles !== 14) throw new Error(`${tiles} series in the bracket’s two halves, not 14`);
      await page.getByRole('radio', { name: 'Table', exact: true }).click();
      await seen(page, 'The final regular-season table.');
      await page.getByRole('radio', { name: 'Bracket', exact: true }).click();
      await page
        .getByRole('button', {
          name: 'Round 1, M2 Pittsburgh Penguins 1, M3 Philadelphia Flyers 3, open series',
        })
        .click();
      await titled(page, /^Pittsburgh Penguins vs Philadelphia Flyers · Our Players$/);
      await page.getByRole('button', { name: /^Game 4, .*, open game$/ }).click();
      await seen(page, 'Your players', 'Game 4');
    },
  },
  {
    name: 'standings-bracket-nba',
    seed: 'playoffs',
    take: async (page) => {
      await standings(page, '?league=NBA');
      await seen(page, 'East', 'For the 8th seed');
    },
    // An API without the series' games: every box opens its game, as before.
    after: async (page) => {
      const old = { name: /^Round 1, .*, open game$/ };
      if ((await page.getByRole('button', old).count()) > 0) throw new Error('no series page');
      await page.context().route('**/v1/bracket/NBA', async (route) => {
        const response = await route.fetch({
          url: route.request().url().replace(API, `http://localhost:${SEEDS.playoffs.port}`),
        });
        const json = bracketResponseSchema.parse(await response.json());
        for (const round of json.rounds) for (const series of round.series) delete series.games;
        await route.fulfill({ response, json });
      });
      await page.reload();
      await page.getByRole('button', old).first().waitFor();
    },
  },
  {
    // The play-in's boxes have their games' scores.
    name: 'standings-bracket-play-in',
    seed: 'playoffs',
    take: async (page) => {
      await standings(page, '?league=NBA');
      await seen(page, 'For the 8th seed');
      await page
        .getByRole('button', {
          name: /Golden State Warriors 126.* LA Clippers 121|LA Clippers 121.* Golden State Warriors 126/,
        })
        .first()
        .scrollIntoViewIfNeeded();
      await shown(page, 'Play-In', true).evaluate((el) => el.scrollIntoView({ block: 'start' }));
    },
  },
  {
    // Four games played, the fifth not listed yet.
    name: 'series-nhl',
    seed: 'playoffs',
    take: async (page) => {
      await series(page, '?league=NHL&round=1&team=nhl-5');
      await seen(page, 'Round 1', 'PHI leads 3–1', 'Game 1', 'Game 4');
    },
  },
  {
    // Tonight's game under the ones played.
    name: 'series-upcoming',
    seed: 'playoffs',
    take: async (page) => {
      await series(page, '?league=NHL&round=1&team=nhl-14');
      await seen(page, 'Tampa Bay Lightning', 'Game 4', 'Mon 02:00');
    },
  },
  {
    // Three digits, a whole series.
    name: 'series-nba',
    seed: 'summer',
    take: async (page) => {
      await series(page, '?league=NBA&round=4&team=nba-18');
      await seen(page, 'NBA Finals', 'NY wins series 4–1', 'Game 5');
    },
  },
  {
    name: 'series-not-found',
    seed: 'playoffs',
    take: async (page) => {
      await series(page, '?league=NHL&round=3&team=nhl-5');
      await seen(page, 'No such series', 'Go to Today');
    },
    after: async (page) => {
      await series(page, '');
      await seen(page, 'No such series');
    },
  },
  {
    name: 'series-loading',
    seed: 'playoffs',
    take: async (page) => {
      await page.context().route('**/v1/bracket/*', () => {});
      await series(page, '?league=NHL&round=1&team=nhl-5');
      await page.getByRole('progressbar', { name: 'Loading' }).last().waitFor();
    },
  },
  {
    name: 'series-api-down',
    seed: 'playoffs',
    take: async (page) => {
      await page.context().route('**/v1/bracket/*', (r) => r.abort());
      await series(page, '?league=NHL&round=1&team=nhl-5');
      await seen(page, 'Can’t reach the server', 'Try again');
    },
  },
  {
    name: 'standings-bracket-final',
    seed: 'summer',
    take: async (page) => {
      await standings(page, '?league=NHL');
      await seen(page, 'won the Stanley Cup', 'Stanley Cup Final');
    },
  },
  {
    name: 'standings-table-final',
    seed: 'playoffs',
    take: async (page) => {
      await standings(page, '?league=NHL&view=table');
      await seen(page, 'The final regular-season table.');
    },
  },
  {
    name: 'standings-bracket-api-down',
    take: async (page) => {
      await page.context().route('**/v1/bracket/*', (route) => route.abort());
      await standings(page, '?view=bracket');
      await page.getByRole('button', { name: 'Try again' }).waitFor();
    },
    // Unasked, the table opens as if there were no bracket.
    after: async (page) => {
      await standings(page);
      await teamRow(page, 'Pittsburgh Penguins').waitFor();
    },
  },
  {
    name: 'team-nhl',
    take: async (page) => {
      await team(page, 'nhl-5');
      await page.getByRole('heading', PENGUINS_HEADING).waitFor();
      await seen(page, 'Regular season 2025–26', '4–3', 'SO', 'Sat 04:00');
      await titled(page, /^Pittsburgh Penguins · Our Players$/);
    },
  },
  {
    name: 'team-nba',
    take: async (page) => {
      await teamWith(page, 'nba-9', warriors);
      await team(page, 'nba-9');
      await seen(page, 'Golden State Warriors', '137–131', 'OT', '58–61', 'Live', 'Thu 04:00');
      await page.getByRole('button', { name: /^Kristaps Porzingis, .*, your player$/ }).waitFor();
    },
  },
  {
    // The end of the roster: Silovs first among the goalies, marked.
    name: 'team-nhl-roster',
    take: async (page) => {
      await team(page, 'nhl-5');
      const marked = page.getByRole('button', { name: /, your player$/ });
      await marked.waitFor();
      const label = (await marked.getAttribute('aria-label')) ?? '';
      if (!label.startsWith('Arturs Silovs, ')) throw new Error(`the marked row is ${label}`);
      await shown(page, 'Goalies', true).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    },
    after: async (page) => {
      await page.getByRole('button', { name: /^Arturs Silovs, / }).click();
      await titled(page, /^Arturs Silovs · Our Players$/);
    },
  },
  {
    name: 'team-no-standing',
    take: async (page) => {
      await teamWith(page, 'nhl-5', () => ({
        standing: null,
        nextGames: [],
        lastGames: [],
        roster: [],
      }));
      await team(page, 'nhl-5');
      await page.getByRole('heading', { name: 'Pittsburgh Penguins', exact: true }).waitFor();
      await seen(page, 'No standings yet.', 'No games in the next week.');
      await seen(page, 'No games yet.', 'No players yet.');
    },
    after: async (page) => {
      if ((await placeLink(page).count()) > 0) throw new Error('a place without a standing');
    },
  },
  {
    // Before the new season's first table: the stored row is last season's.
    name: 'team-last-season',
    take: async (page) => {
      await teamWith(page, 'nhl-5', ({ standing }) => ({
        standing: standing && { ...standing, season: '2024-25' },
      }));
      await team(page, 'nhl-5');
      await seen(page, 'Last season: 2nd in Metropolitan', 'Regular season 2024–25');
    },
  },
  {
    name: 'team-loading',
    take: async (page) => {
      // Never answered, so the skeleton stays.
      await page.context().route(`${API}/v1/teams/**`, () => {});
      await team(page, 'nhl-5');
      await page.getByRole('progressbar', { name: 'Loading' }).last().waitFor();
    },
  },
  {
    name: 'team-not-found',
    take: async (page) => {
      await team(page, 'nhl-9999');
      await seen(page, 'No such team', 'Go to Today');
    },
    // A malformed ID never reaches the API.
    after: async (page) => {
      await team(page, 'abc');
      await seen(page, 'No such team');
    },
  },
  {
    name: 'team-api-down',
    take: async (page) => {
      await page.context().route(`${API}/v1/teams/**`, (r) => r.abort());
      await team(page, 'nhl-5');
      await seen(page, 'Can’t reach the server', 'Try again');
    },
  },
  {
    // Another team opened online first: the web build loads a page's code on its first visit.
    name: 'team-offline',
    take: async (page) => {
      await team(page, 'nhl-5');
      await placeLink(page).click();
      await teamRow(page, 'Carolina Hurricanes').waitFor();
      await page.context().setOffline(true);
      await teamRow(page, 'Carolina Hurricanes').click();
      await seen(page, 'Can’t reach the server', 'Try again');
      await page.mouse.move(0, 0);
    },
  },
  {
    // The place opens the standings with the team's row marked and in view.
    name: 'flow-team-to-standings',
    take: async (page) => {
      await team(page, 'nhl-5');
      await placeLink(page).click();
      await page
        .getByRole('button', { name: /^Pittsburgh Penguins, .*, the team you came from$/ })
        .waitFor();
      await page.waitForFunction(() => {
        const row = document
          .querySelector('[aria-label^="Pittsburgh Penguins, "]')
          ?.getBoundingClientRect();
        return row !== undefined && row.top >= 0 && row.bottom <= window.innerHeight;
      });
      await page.mouse.move(0, 0);
    },
    // A row opens its team; Back twice returns to the first one.
    after: async (page) => {
      await teamRow(page, 'Carolina Hurricanes').click();
      await titled(page, /^Carolina Hurricanes · Our Players$/);
      await back(page);
      await titled(page, /^Standings · Our Players$/);
      await back(page);
      await titled(page, /^Pittsburgh Penguins · Our Players$/);
      await page.getByRole('heading', PENGUINS_HEADING).waitFor();
    },
  },
  {
    name: 'flow-team-deep-link',
    take: async (page) => {
      await team(page, 'nhl-29');
      await titled(page, /^Columbus Blue Jackets · Our Players$/);
      await seen(page, 'Last games');
    },
    after: async (page) => {
      await back(page);
      await seen(page, 'Other games');
      await titled(page, /^Our Players$/);
    },
  },
  {
    name: 'install',
    take: async (page) => {
      await page.goto(`${WEB}/install`);
      await seen(page, 'Add to Home Screen', 'iPhone or iPad');
    },
  },
  {
    name: 'settings-install-link',
    take: async (page) => {
      await tab(page, 'Settings');
      await page.getByText('Canada').waitFor();
      await page.getByRole('link', { name: 'Add to Home Screen' }).click();
      await seen(page, 'iPhone or iPad');
    },
  },
  {
    name: 'settings-api-down',
    take: async (page) => {
      await page.context().route(`${API}/**`, (r) => r.abort());
      await tab(page, 'Settings');
      // shown(): Today stays mounted (aria-hidden) under Settings and shows the same error first, so only
      // Settings' own copy counts: Countries' error with its Try again, the spinner gone.
      await seen(page, 'Can’t reach the server', 'Try again');
    },
  },
];

// The Play listing's phone screenshots. 360x720 @3x is 1080x2160, exactly at Play's 2:1 limit.
// `scroll` ends the image on a row's edge instead of mid-row.
const STORE_SHOTS: {
  name: string;
  setup?: (page: Page) => Promise<void>;
  scroll?: (page: Page) => Promise<void>;
}[] = [
  { name: 'night-mixed' },
  // Not game-hockey: at this width its table cuts TOI mid-digit and shows no player of ours.
  {
    name: 'game-basketball',
    scroll: (page) =>
      page
        .getByRole('button', { name: /^Draymond Green, / })
        .evaluate((el) => el.scrollIntoView({ block: 'end' })),
  },
  { name: 'player-skater' },
  // No search-results: the seed lacks most rosters, so its teamless rows would misrepresent real players.
  // Unscrolled, so Latvia shows ticked. The seed has 10 countries, so its A–Z short list (Canada second)
  // isn't the app's: the country list comes from production.
  { name: 'settings', setup: liveCountries },
];

// Production's /v1/countries for the page's query. Node fetches it (production's CORS only allows the
// web app's origin) and the reply is let through to the local page.
const PRODUCTION_API = 'https://api.ourplayers.adveis.dev';
async function liveCountries(page: Page): Promise<void> {
  await page.route('**/v1/countries?*', async (route) => {
    const { pathname, search } = new URL(route.request().url());
    const res = await fetch(`${PRODUCTION_API}${pathname}${search}`);
    // A throw here only shows later as a wait timeout, so say why first.
    if (!res.ok) {
      console.error(`production ${pathname} answered ${res.status}`);
      await route.abort();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: await res.text(),
    });
  });
}
const STORE_VIEWPORT = { width: 360, height: 720 };

// These again on a 320 dp phone and at 206 dp, a 412 dp phone's page at 200% zoom; as tall as the others, to show
// more of the page.
const NARROW_WIDTHS = [320, 206];
const NARROW = [
  'standings-nhl',
  'standings-nba',
  'team-nhl',
  'team-nba',
  'game-hockey',
  'game-long-names',
  'today',
  'upcoming',
  'not-in-lineup',
  'dnp',
  'sat-out',
  'playoffs-sat-out',
  'player-skater',
  'playoffs-today',
  'playoffs-game',
  'playoffs-player',
  'playoffs-team',
  'standings-bracket-locked',
  'standings-bracket-locked-nba',
  'standings-bracket-projected-nba',
  'playoffs-team-roster',
  'standings-bracket-nhl',
  'standings-bracket-nba',
  'standings-bracket-final',
  'standings-bracket-play-in',
  'series-upcoming',
  'series-nba',
];

// What else must hold at these widths, where the plate's two names may take a line each.
const NARROW_CHECKS: Record<string, (page: Page) => Promise<void>> = {
  'sat-out': (page) => wordsWhole(page, 'Merzlikins', 'Girgensons', 'Silovs'),
  'playoffs-sat-out': (page) => wordsWhole(page, 'Rust', 'Silovs'),
  'game-hockey': async (page) => {
    const teams = ['Columbus Blue Jackets', 'Pittsburgh Penguins'];
    // An NHL game shows no place.
    await plateOpens(page, teams, 2);
    // Without records a stacked name is one line high, and its link still a full target.
    await page.context().route(
      (url) => url.pathname === `/v1/games/${CBJ_PIT}`,
      async (route) => {
        const response = await route.fetch();
        const real = gameResponseSchema.parse(await response.json());
        const json = gameResponseSchema.parse({
          ...real,
          away: { ...real.away, standing: null },
          home: { ...real.home, standing: null },
        });
        await route.fulfill({ response, json });
      },
    );
    await page.reload();
    await page.getByRole('link', { name: 'Pittsburgh Penguins, open team', exact: true }).waitFor();
    await daysSettled(page);
    await plateOpens(page, teams, 1);
  },
  'game-long-names': (page) =>
    plateOpens(page, ['Minnesota Timberwolves', 'Portland Trail Blazers']),
};

// A line of type stands a little taller than its line height.
const SLACK = 3;

type Cut = { text: string; how: 'ellipsis' | 'edge' | 'page' };
const allowedCut = (name: string, width: number, { text, how }: Cut): boolean =>
  // The box score's names end in "…" by design (D-078).
  ((name === 'game-hockey' || name === 'playoffs-game') &&
    how === 'ellipsis' &&
    /^\p{Lu}\. /u.test(text)) ||
  // A team page's roster names keep to one line (D-083).
  (/^(playoffs-)?team/.test(name) && how === 'ellipsis' && /^\p{Lu}\. /u.test(text)) ||
  // The bar's one-line score of an NBA game, too long beside Back; the plate and the tab's name have it whole.
  (name === 'game-long-names' &&
    width === 206 &&
    how === 'ellipsis' &&
    /^(MIN 137|–|131 POR)$/.test(text)) ||
  // The last game's time on ice pushes its difference 5 dp into the card's padding: whole, just not in line.
  (width === 206 &&
    how === 'edge' &&
    ((name === 'player-skater' && text === '−2:52') ||
      (name === 'playoffs-player' && text === '−1:25'))) ||
  // A stretch's name over the narrow name column: "Regular sea…".
  (name === 'playoffs-player' && width === 206 && how === 'ellipsis' && text === 'Regular season');

// Fails on text that can't be read whole: cut by an ellipsis or a line limit, outside the sides of a box it stands
// in (the window included), or above or below a box that hides its overflow. And on a page that scrolls sideways.
// Only what a sideways scroller of its own holds (a table, Today's dock) may stand past that scroller's sides, and
// what scrolls down may stand past its end.
// shortcut: blind to a cut of up to SLACK dp off a line's top or bottom, and to text that runs out over or under a
// box that doesn't hide it (onto its neighbour); look at the images for those.
async function nothingCut(page: Page, name: string, width: number): Promise<void> {
  // No named function inside (see steady).
  const cuts = await page.evaluate((slack) => {
    const found: Cut[] = [];
    const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
      const text = node.textContent?.trim();
      // An icon is one private-use character; the plate's and the role line's › hang past their text on purpose.
      if (!text || /^\p{Co}$/u.test(text) || !node.parentElement?.checkVisibility()) continue;
      // Word by word: the space a line breaks at may hang past its box.
      let words: { left: number; right: number; top: number; bottom: number }[] = [];
      for (const word of (node.textContent ?? '').matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        words.push(...range.getClientRects());
      }
      let sideways = false;
      let down = false;
      const cut: Cut[] = [];
      for (let box: Element | null = node.parentElement; box; box = box.parentElement) {
        const { overflowX, overflowY, textOverflow } = getComputedStyle(box);
        const { left, right, top, bottom } = box.getBoundingClientRect();
        const hides = overflowY === 'hidden' || overflowY === 'clip';
        // Measure's copy, which nobody sees or hears.
        if (hides && top === bottom && box.getAttribute('aria-hidden') === 'true') {
          cut.length = 0;
          break;
        }
        sideways ||= overflowX === 'auto' || overflowX === 'scroll';
        down ||= overflowY === 'auto' || overflowY === 'scroll';
        const wide = box.scrollWidth > box.clientWidth;
        // A screen's own ScrollView hides what is past its sides, yet a finger or Tab can still shift it.
        if (wide && (box === document.documentElement || overflowY === 'auto'))
          cut.push({ text: 'the page scrolls sideways', how: 'page' });
        const past = words.some((w) => w.left < left - 1 || w.right > right + 1);
        const over = words.some((w) => w.top < top - slack || w.bottom > bottom + slack);
        if (textOverflow === 'ellipsis') {
          if (wide || past || over) cut.push({ text, how: 'ellipsis' });
          // What it cut is gone: the boxes around it only hold what is left.
          words = words
            .map((w) => ({
              left: Math.max(w.left, left),
              right: Math.min(w.right, right),
              top: Math.max(w.top, top),
              bottom: Math.min(w.bottom, bottom),
            }))
            .filter((w) => w.left < w.right && w.top < w.bottom);
        } else if ((!sideways && past) || (!down && hides && over)) cut.push({ text, how: 'edge' });
      }
      found.push(...cut);
    }
    return found;
  }, SLACK);
  const bad = cuts.filter((c) => !allowedCut(name, width, c)).map((c) => `${c.text} (${c.how})`);
  if (bad.length > 0) throw new Error(`cut at this width: ${[...new Set(bad)].join(' | ')}`);
}

type Capture = {
  colorScheme: 'light' | 'dark';
  viewport: { width: number; height: number };
  deviceScaleFactor: number;
  file: string;
};

async function capture(
  b: Browser,
  shot: Shot,
  { colorScheme, viewport, deviceScaleFactor, file }: Capture,
): Promise<void> {
  // A fresh context per shot = a fresh install (no stored preferences unless the shot has some).
  const context = await b.newContext({
    viewport,
    deviceScaleFactor,
    colorScheme,
    // The app's fades and the skeleton pulse show their end state, so a shot never lands mid-animation.
    reducedMotion: 'reduce',
    timezoneId: 'Europe/Riga',
    locale: 'en-GB',
  });
  // The API's fixed clock, so date-relative text ("Last night") matches the seed; time still runs.
  const { port, now } = SEEDS[shot.seed ?? 'march'];
  await context.clock.install({ time: now });
  try {
    // First, so a shot's own mocks win over it.
    if (port !== API_PORT)
      await context.route(`${API}/**`, async (route) => {
        const url = route.request().url().replace(API, `http://localhost:${port}`);
        await route.continue({ url });
      });
    if (shot.prefs) {
      const state = { ...DEFAULT_PREFS, ...shot.prefs };
      await context.addInitScript(
        (value) => localStorage.setItem('prefs', value),
        JSON.stringify({ state, version: 1 }),
      );
    }
    // Scroll events don't bubble: listen in the capture phase, for any scroller (daysSettled).
    await context.addInitScript(() =>
      document.addEventListener(
        'scroll',
        () => {
          (window as unknown as { lastScroll: number }).lastScroll = performance.now();
        },
        true,
      ),
    );
    const page = await context.newPage();
    await shot.take(page);
    await daysSettled(page);
    // Finishes CSS transitions (a switch just toggled would be caught mid-slide).
    await page.screenshot({ path: file, animations: 'disabled' });
    await shot.after?.(page);
  } finally {
    await context.close();
  }
}

async function cleanup(): Promise<void> {
  for (const child of children) {
    try {
      if (child.pid && child.exitCode === null) process.kill(-child.pid, 'SIGTERM');
    } catch {
      // Already gone.
    }
  }
  server?.close();
  await browser?.close();
}

// `--only playoffs,bracket`: the shots whose name has one of these.
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt < 0 ? null : (process.argv[onlyAt + 1] ?? '').split(',');
const wanted = (name: string) => only === null || only.some((part) => name.includes(part));

async function main(): Promise<void> {
  await step('check ports', async () => {
    const apis = Object.values(SEEDS).map(({ port }) => `http://localhost:${port}`);
    for (const url of [...apis, WEB])
      if (await answers(url)) throw new Error(`${url} already answers`);
  });
  await step('start API', () =>
    waitForReady(
      // tsx straight from the server package, not via `pnpm exec`, which reports our kill as a failure.
      spawnGroup('tsx', ['scripts/screenshot-api.ts'], resolve('../server')),
    ),
  );
  // Expo doesn't let apps/mobile/.env override a variable already in the environment.
  await step('export web', () =>
    run('pnpm', ['exec', 'expo', 'export', '-p', 'web', '--output-dir', WEB_DIR], {
      ...process.env,
      EXPO_PUBLIC_API_URL: API,
    }),
  );
  server = await step('serve web', () =>
    serveWeb({ dir: WEB_DIR, port: WEB_PORT, host: '127.0.0.1' }),
  );
  await step('check manifest', checkManifest);
  const b = await step('launch browser', () =>
    chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined }),
  );
  browser = b;
  const written: string[] = [];
  if (process.argv.includes('--store')) {
    const storeDir = resolve('../../docs/store/graphics/screenshots');
    // Every file here gets uploaded, so a renamed or dropped shot must not leave its old image behind.
    rmSync(storeDir, { recursive: true, force: true });
    mkdirSync(storeDir, { recursive: true });
    for (const [i, { name, setup, scroll }] of STORE_SHOTS.entries()) {
      const shot = SHOTS.find((s) => s.name === name);
      if (!shot) throw new Error(`no shot named ${name}`);
      const take = async (page: Page) => {
        await setup?.(page);
        await shot.take(page);
        await scroll?.(page);
      };
      const file = resolve(storeDir, `${String(i + 1).padStart(2, '0')}-${name}.png`);
      await step(`store-${name}`, () =>
        capture(
          b,
          // The listing shows the screen only; the checks in `after` belong to the regular run.
          { ...shot, take, after: undefined },
          {
            colorScheme: 'dark',
            viewport: STORE_VIEWPORT,
            deviceScaleFactor: 3,
            file,
          },
        ),
      );
      written.push(file);
    }
  } else {
    for (const colorScheme of ['light', 'dark'] as const) {
      for (const shot of SHOTS.filter(({ name }) => wanted(name))) {
        const file = join(OUT, `${colorScheme}-${shot.name}.png`);
        await step(`${colorScheme}-${shot.name}`, () =>
          capture(b, shot, {
            colorScheme,
            viewport: { width: 412, height: 915 },
            deviceScaleFactor: 2,
            file,
          }),
        );
        written.push(file);
      }
      for (const name of NARROW.filter(wanted)) {
        const shot = SHOTS.find((s) => s.name === name);
        if (!shot) throw new Error(`no shot named ${name}`);
        for (const width of NARROW_WIDTHS) {
          const file = join(OUT, `${colorScheme}-${name}-${width}.png`);
          await step(`${colorScheme}-${name}-${width}`, () =>
            // Its own `after` belongs to the regular run.
            capture(
              b,
              {
                ...shot,
                after: async (page) => {
                  await nothingCut(page, name, width);
                  await NARROW_CHECKS[name]?.(page);
                },
              },
              { colorScheme, viewport: { width, height: 915 }, deviceScaleFactor: 2, file },
            ),
          );
          written.push(file);
        }
      }
    }
  }
  console.log(`wrote ${written.length} screenshots:\n${written.join('\n')}`);
  // S18's critics drive this seeded build through the Playwright MCP; Ctrl-C (SIGINT) stops it.
  if (process.argv.includes('--serve')) {
    await browser?.close();
    browser = undefined;
    console.log(`serving ${WEB} (API ${API}) until Ctrl-C`);
    await new Promise(() => {});
  }
}

// SIGTERM too: a backgrounded `--serve` is stopped with kill, and the API child is in its own group.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void cleanup().finally(() => process.exit(signal === 'SIGTERM' ? 143 : 130));
  });
}

// No top-level await: apps/mobile isn't "type": "module", so tsx runs this as CommonJS.
void main()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  })
  .finally(cleanup);
