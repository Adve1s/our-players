// TS 6 loads no @types by default, and this Node script needs them.
/// <reference types="node" />
// Every key page and state of the web build, over the server's recorded seeds, in `.screenshots/`.
//   pnpm screenshots                       build, then every shot at every size, light and dark
//   pnpm screenshots --only game,player    the shots whose name has one of these
//   pnpm screenshots --sizes phone,desk    some of the sizes; --schemes light likewise
//   pnpm screenshots --no-build            the build that is there; --web <dir> another one; --out <dir>
//   pnpm screenshots --serve               keep the seeded web app on http://localhost:8091 until Ctrl-C
// A second run beside a `--serve` one uses its API and its page, so a look at one screen takes seconds.
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import type { Server } from 'node:http';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { type DayGameResponse, dayResponseSchema } from '@our-players/shared';
import { type Browser, type BrowserContext, chromium, type Page } from 'playwright';
import { DEFAULT_PREFS, type StoredPrefs } from '../src/state/prefs';
import { serveWeb } from './web-server';

const arg = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? undefined : process.argv[at + 1];
};
const flagged = (name: string) => process.argv.includes(`--${name}`);
const listed = (name: string) => arg(name)?.split(',') ?? null;

// Own ports, so this runs next to `pnpm dev:server` (:3001) and `pnpm dev:mobile` (:8081).
const API = 'http://localhost:3101';
const WEB_PORT = Number(arg('port') ?? 8091);
const WEB = `http://localhost:${WEB_PORT}`;
const OUT = resolve(arg('out') ?? '.screenshots');
const WEB_DIR = resolve(arg('web') ?? '.screenshots/web');
// apps/server/scripts/screenshot-api.ts serves these seeds with these clocks; the web build asks the first.
const SEEDS = {
  march: { port: 3101, now: new Date('2026-03-24T12:00:00Z') },
  playoffs: { port: 3102, now: new Date('2026-04-26T12:00:00Z') },
  summer: { port: 3103, now: new Date('2026-07-15T12:00:00Z') },
} as const;
// `tiny` is a phone's page at twice the text size: 412 dp at 200% zoom.
const SIZES = { phone: 412, desk: 1440, narrow: 320, tiny: 206 } as const;
type Size = keyof typeof SIZES;

const RUST = 'nhl-8475810';
const LEONS = 'nba-4897449';
const PORZINGIS = 'nba-3102531';
const MERZLIKINS = 'nhl-8478007';
const GIRGENSONS = 'nhl-8476878';
const FLAGG = 'nba-5041939';

type Shot = {
  name: string;
  path: string;
  seed?: keyof typeof SEEDS;
  prefs?: Partial<StoredPrefs>;
  mock?: (context: BrowserContext) => Promise<void>;
  // After the page has settled.
  act?: (page: Page) => Promise<void>;
};

const apiPath = (path: string) => (url: URL) => url.pathname === path;

// The seed stores Mar 24 as final, though at its clock (12:00Z) the night is still to come.
async function tonight(context: BrowserContext): Promise<void> {
  await context.route(apiPath('/v1/days/2026-03-24'), async (route) => {
    const response = await route.fetch();
    const real = dayResponseSchema.parse(await response.json());
    const games = real.games.map((g) => ({
      ...g,
      status: 'SCHEDULED' as const,
      endedIn: null,
      away: { ...g.away, score: null },
      home: { ...g.home, score: null },
      rows: g.rows.map(({ side, player }) => ({ type: 'upcoming' as const, side, player })),
    }));
    await route.fulfill({ response, json: dayResponseSchema.parse({ ...real, games }) });
  });
}

// No seeded day has a game under way, one put off and several to come: these stand in for a real answer's games,
// and the shared schema parses the result, so the mock can't drift from the contract.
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
  gameDate: '2026-03-25',
  startTimeUtc,
  status: 'SCHEDULED',
  endedIn: null,
  away: { abbrev: away, score: null },
  home: { abbrev: home, score: null },
  rows: [],
  ...patch,
});
const NEXT_NIGHT: DayGameResponse[] = [
  scheduled('nba-9900001', 'GS', 'SAC', '2026-03-26T02:00:00Z', {
    rows: [
      {
        type: 'upcoming',
        side: 'away',
        player: { id: PORZINGIS, firstName: 'Kristaps', lastName: 'Porzingis', nationality: 'LVA' },
      },
    ],
  }),
  scheduled('nba-9900002', 'ORL', 'ATL', '2026-03-25T23:00:00Z', {
    status: 'LIVE',
    away: { abbrev: 'ORL', score: 58 },
    home: { abbrev: 'ATL', score: 61 },
  }),
  scheduled('nba-9900005', 'MIA', 'CHI', '2026-03-26T00:00:00Z', { status: 'POSTPONED' }),
  scheduled('nhl-9900001', 'NJD', 'NYR', '2026-03-25T17:00:00Z'),
  scheduled('nhl-9900004', 'EDM', 'VGK', '2026-03-26T02:00:00Z'),
];
async function nextNight(context: BrowserContext): Promise<void> {
  await context.route(apiPath('/v1/days/2026-03-25'), async (route) => {
    const response = await route.fetch();
    const real = dayResponseSchema.parse(await response.json());
    await route.fulfill({
      response,
      json: dayResponseSchema.parse({ ...real, games: NEXT_NIGHT }),
    });
  });
}

const never = async (context: BrowserContext) => {
  await context.route(`${API}/**`, () => new Promise(() => {}));
};
const refused = async (context: BrowserContext) => {
  await context.route(`${API}/**`, (route) => route.abort());
};
const type = (label: string, text: string) => async (page: Page) => {
  await page.getByRole('textbox', { name: label }).fill(text);
  await page.waitForTimeout(400);
};

export const SHOTS: Shot[] = [
  { name: 'night', path: '/', mock: tonight },
  { name: 'night-busy', path: '/?date=2026-03-16', prefs: { favorites: [GIRGENSONS] } },
  {
    name: 'night-crowd',
    path: '/?date=2026-03-24',
    prefs: { countries: ['LVA', 'FIN', 'SWE'], favorites: [LEONS] },
  },
  { name: 'night-sides', path: '/?date=2026-01-17' },
  { name: 'night-next', path: '/?date=2026-03-25', mock: nextNight },
  { name: 'night-upcoming', path: '/?date=2026-10-16' },
  { name: 'night-nobody', path: '/', prefs: { countries: ['ISL'] }, mock: tonight },
  { name: 'night-unset', path: '/', prefs: { countries: [], favorites: [] }, mock: tonight },
  { name: 'night-playoffs', path: '/', seed: 'playoffs' },
  { name: 'night-summer', path: '/', seed: 'summer' },
  {
    name: 'night-calendar',
    path: '/',
    act: async (page) => {
      await page.getByRole('button', { name: /choose another night/ }).click();
      await page.waitForTimeout(600);
    },
  },
  { name: 'night-loading', path: '/', mock: never },
  { name: 'night-error', path: '/', mock: refused },
  {
    name: 'night-offline',
    path: '/',
    act: async (page) => {
      await page.context().setOffline(true);
      await page.waitForTimeout(300);
    },
  },
  { name: 'game-nhl', path: '/game/nhl-2025020760' },
  { name: 'game-nba', path: '/game/nba-401810899' },
  { name: 'game-playoffs', path: '/', seed: 'playoffs', act: openGame },
  { name: 'game-loading', path: '/game/nhl-2025020760', mock: never },
  { name: 'game-error', path: '/game/nhl-2025020760', mock: refused },
  { name: 'game-none', path: '/game/nhl-1' },
  { name: 'player-goalie', path: `/player/${MERZLIKINS}` },
  { name: 'player-skater', path: `/player/${RUST}`, prefs: { favorites: [RUST] } },
  { name: 'player-nba', path: `/player/${FLAGG}` },
  { name: 'player-sparse', path: `/player/${PORZINGIS}` },
  { name: 'player-hidden', path: `/player/${GIRGENSONS}`, prefs: { hidden: [GIRGENSONS] } },
  { name: 'player-playoffs', path: `/player/${RUST}`, seed: 'playoffs' },
  { name: 'player-loading', path: `/player/${RUST}`, mock: never },
  { name: 'player-error', path: `/player/${RUST}`, mock: refused },
  { name: 'team-nhl', path: '/team/nhl-29' },
  { name: 'team-nba', path: '/team/nba-9' },
  { name: 'team-playoffs', path: '/team/nhl-5', seed: 'playoffs' },
  { name: 'tables-nhl', path: '/standings?league=NHL&view=table' },
  { name: 'tables-nba', path: '/standings?league=NBA&view=table&team=nba-9' },
  { name: 'tables-error', path: '/standings', mock: refused },
  { name: 'bracket-early', path: '/standings?league=NHL&view=bracket' },
  { name: 'bracket-nhl', path: '/standings?league=NHL', seed: 'playoffs' },
  { name: 'bracket-nba', path: '/standings?league=NBA', seed: 'playoffs' },
  { name: 'bracket-final', path: '/standings?league=NHL&view=bracket', seed: 'summer' },
  { name: 'search', path: '/search', prefs: { favorites: [RUST, PORZINGIS, MERZLIKINS] } },
  { name: 'search-found', path: '/search', act: type('A player, team or day', 'gir') },
  { name: 'search-close', path: '/search', act: type('A player, team or day', 'merzlikens') },
  { name: 'search-none', path: '/search', act: type('A player, team or day', 'qqqq') },
  {
    name: 'settings',
    path: '/settings',
    prefs: { favorites: [RUST, LEONS], hidden: [GIRGENSONS] },
  },
  { name: 'settings-one', path: '/settings', prefs: { leagues: ['NHL'], countries: [] } },
  { name: 'install', path: '/install' },
];

// The first of your games on the night opens its page.
async function openGame(page: Page): Promise<void> {
  const link = page.getByRole('link', { name: /open game/ }).first();
  await link.click();
  await page.waitForURL(/\/game\//);
}

const children: ChildProcess[] = [];
let server: Server | undefined;
let browser: Browser | undefined;

async function answers(url: string): Promise<boolean> {
  try {
    await fetch(url, { signal: AbortSignal.timeout(1000) });
    return true;
  } catch {
    return false;
  }
}

// Detached = its own process group (Ctrl-C doesn't reach it), so killing -pid also takes tsx's node child.
function startApi(): Promise<void> {
  const child = spawn('tsx', ['scripts/screenshot-api.ts'], {
    cwd: resolve('../server'),
    detached: true,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  children.push(child);
  return new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(new Error('no "ready" within 60 s')), 60_000);
    child.once('error', fail);
    child.once('exit', (code) => fail(new Error(`the API exited with ${code}`)));
    // Keeps reading after "ready" (the request log), so a full pipe never blocks the API.
    createInterface({ input: child.stdout }).on('line', (line) => {
      if (line.trim() !== 'ready') return;
      clearTimeout(timer);
      ok();
    });
  });
}

function build(): Promise<void> {
  return new Promise((ok, fail) => {
    const child = spawn('pnpm', ['exec', 'expo', 'export', '-p', 'web', '--output-dir', WEB_DIR], {
      stdio: 'inherit',
      // Expo doesn't let apps/mobile/.env override a variable already in the environment.
      env: { ...process.env, EXPO_PUBLIC_API_URL: API },
    });
    child.once('error', fail);
    child.once('exit', (code) => (code === 0 ? ok() : fail(new Error(`expo exited with ${code}`))));
  });
}

// Text that can't be read whole: cut by an ellipsis, or past the window's sides outside a sideways scroller.
// No named function inside: tsx's keepNames would call a __name the page doesn't have.
const cutText = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const cut: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('[dir="auto"], svg text')) {
      const text = el.textContent?.trim();
      if (!text || /^\p{Co}$/u.test(text) || !el.checkVisibility()) continue;
      const box = el.getBoundingClientRect();
      if (box.width === 0) continue;
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow === 'ellipsis')
        cut.push(text);
      let sideways = false;
      for (let up: Element | null = el; up; up = up.parentElement)
        sideways ||=
          ['auto', 'scroll'].includes(getComputedStyle(up).overflowX) &&
          up.scrollWidth > up.clientWidth;
      if (!sideways && (box.right > innerWidth + 1 || box.left < -1))
        cut.push(`${text} (off the page)`);
    }
    return [...new Set(cut)];
  });

async function take(
  b: Browser,
  shot: Shot,
  size: Size,
  colorScheme: 'light' | 'dark',
): Promise<void> {
  const width = SIZES[size];
  const height = size === 'desk' ? 900 : 915;
  // A fresh context per shot = a fresh install (no stored preferences unless the shot has some).
  const context = await b.newContext({
    viewport: { width, height },
    deviceScaleFactor: size === 'desk' ? 1 : 2,
    colorScheme,
    // Motion shows its end state, so a shot never lands mid-swing.
    reducedMotion: 'reduce',
    timezoneId: 'Europe/Riga',
    locale: 'en-GB',
  });
  try {
    // The API's fixed clock, so "last night" matches the seed; time still runs.
    const { port, now } = SEEDS[shot.seed ?? 'march'];
    await context.clock.install({ time: now });
    // First, so a shot's own mocks win over it.
    if (shot.seed && shot.seed !== 'march')
      await context.route(`${API}/**`, (route) =>
        route.continue({ url: route.request().url().replace(API, `http://localhost:${port}`) }),
      );
    if (shot.prefs)
      await context.addInitScript(
        (value) => localStorage.setItem('prefs', value),
        JSON.stringify({ state: { ...DEFAULT_PREFS, ...shot.prefs }, version: 1 }),
      );
    await shot.mock?.(context);
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error(`${shot.name}: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text()))
        console.error(`${shot.name}: ${m.text().slice(0, 300)}`);
    });
    await page.goto(WEB + shot.path);
    // Nothing answers a loading or failing page, so there is no quiet to wait for.
    const settled = async () => {
      if (shot.mock === never) await page.waitForTimeout(500);
      else if (shot.mock === refused)
        await page.getByText('Try again').filter({ visible: true }).first().waitFor();
      else await page.waitForLoadState('networkidle');
      await page.waitForTimeout(150);
    };
    await settled();
    await shot.act?.(page);
    await settled();
    // The app scrolls inside the window: grow the window to what the page holds, to show all of it.
    if (!flagged('fold')) {
      const more = await page.evaluate(() => {
        const past = [...document.querySelectorAll('*')].map((el) =>
          ['auto', 'scroll'].includes(getComputedStyle(el).overflowY) && el.checkVisibility()
            ? el.scrollHeight - el.clientHeight
            : 0,
        );
        return Math.max(0, ...past);
      });
      if (more > 0) await page.setViewportSize({ width, height: Math.min(6000, height + more) });
      await page.waitForTimeout(150);
    }
    const cut = await cutText(page);
    if (cut.length > 0) console.log(`  ${shot.name}-${size} cuts: ${cut.join(' | ')}`);
    await page.screenshot({
      path: join(OUT, `${shot.name}-${size}-${colorScheme}.png`),
      animations: 'disabled',
    });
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

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  await Promise.all([
    answers(API).then((up) => (up ? undefined : startApi())),
    flagged('no-build') || arg('web') ? undefined : build(),
  ]);
  if (!(await answers(WEB)))
    server = await serveWeb({ dir: WEB_DIR, port: WEB_PORT, host: '127.0.0.1' });
  if (flagged('serve')) {
    console.log(`serving ${WEB} (API ${API}) until Ctrl-C`);
    await new Promise(() => {});
  }
  const b = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
  });
  browser = b;
  const only = listed('only');
  const shots = SHOTS.filter((s) => only === null || only.some((part) => s.name.includes(part)));
  const jobs = (listed('schemes') ?? ['light', 'dark']).flatMap((scheme) =>
    (listed('sizes') ?? Object.keys(SIZES)).flatMap((size) =>
      shots.map((shot) => ({ shot, size: size as Size, scheme: scheme as 'light' | 'dark' })),
    ),
  );
  let failed = 0;
  const total = jobs.length;
  // Three pages at a time: more and a small laptop swaps.
  await Promise.all(
    [0, 1, 2].map(async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { shot, size, scheme } = job;
        try {
          await take(b, shot, size, scheme);
        } catch (e) {
          failed++;
          console.error(
            `${shot.name}-${size}-${scheme} failed: ${e instanceof Error ? e.message : e}`,
          );
        }
      }
    }),
  );
  console.log(`${total - failed} of ${total} screenshots in ${OUT}`);
  if (failed > 0) process.exitCode = 1;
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
