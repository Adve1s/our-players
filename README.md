# Our Players

A nationality-first sports tracker: it shows how athletes from the countries you follow (default: Latvia) did in NHL and NBA games last night — a morning recap. A hobby project; Claude writes most of the code.

- **Web app:** https://ourplayers.adveis.dev (works as a home-screen app on iPhone too)
- **Android:** https://play.google.com/store/apps/details?id=dev.adveis.ourplayers
- **Privacy policy:** https://ourplayers.adveis.dev/privacy

Data comes from the public NHL and ESPN web APIs. Not affiliated with or endorsed by the NHL, the NBA, their teams or ESPN.

## How it works

```
NHL / ESPN APIs ──(scheduled jobs, ≤1 request/s)──▶ Postgres ◀── Hono API (/v1) ◀── Expo app (Android + web)
```

- **Jobs** fetch schedules, results, standings, rosters and season stats on a timer. Users never trigger an upstream call: the API only reads our database.
- **The API** is Hono on Node, behind Caddy on one small Linode in Frankfurt (`docs/DEPLOY.md`).
- **The app** is one Expo (React Native) codebase for Android and the web. Preferences stay on the device; there are no accounts or ads, and no analytics or tracking services, only a server request log with no IP addresses or query strings (`docs/store/data-safety.md`).

## Repo layout

| Path | What |
| --- | --- |
| `apps/server` | API, ingestion jobs, CLI scripts, Drizzle schema and migrations, one adapter per upstream source |
| `apps/mobile` | Expo Router app (Android + web), its web build and the store graphics scripts |
| `packages/shared` | Domain types, the API contract (zod) and pure logic, such as the player selection rule |
| `deploy/` | Docker Compose stack, Caddy site file and `deploy.sh` |
| `docs/` | Product, progress, decisions, prompts, upstream API notes, deploy and security runbooks, Play Store documents |

## Quick start

```sh
mise install        # Node from .tool-versions
corepack enable     # pnpm from package.json's packageManager
pnpm install
pnpm dev:server     # API on :3001 with a local PGlite database
pnpm dev:mobile     # Expo: w = web, QR = Android via Expo Go
pnpm verify         # typecheck + lint + tests
```

If `pnpm` then fails with "No version is set for shim: pnpm", run `corepack enable && mise reshim`. The local database starts empty: fill a day with `pnpm job backfill --league nhl --from <date> --to <date>`, with the dev server stopped.

## More commands

Run from the repo root. The dev database takes one process at a time: stop the dev server before `job`, `recap`, `latency` and `db:*`.

- `pnpm job <name> [--league nhl|nba] [--date YYYY-MM-DD] [--from --to]` — run one ingestion job now: `schedule`, `results`, `standings`, `roster`, `season-stats` or `backfill`. `standings`, `season-stats` and the NBA `roster` always take today's data, so they refuse `--date`
- `pnpm recap --date YYYY-MM-DD [--countries LVA]` — terminal morning recap from the DB
- `pnpm latency --date YYYY-MM-DD [--countries LVA]` — the in-process p95 of 100 day requests on the dev DB
- `pnpm inspect <source> <endpoint> <fixture-id>` — print the normalized result of a fixture
- `pnpm fixtures:record <source> <endpoint> <id-or-date> [--as <name>]` — record a raw upstream response; `--as` saves it under another file name
- `pnpm probe` — check from the current machine that both upstream APIs answer (`docs/DEPLOY.md`)
- `pnpm db:generate` (new migration after schema change) · `pnpm db:migrate` · `pnpm db:reset` (local only)
- `pnpm build:web` — static web export to `apps/mobile/dist/`; API URL from `EXPO_PUBLIC_API_URL` (env or `apps/mobile/.env`; `http://localhost:3001` when neither sets it)
- `pnpm serve:web` — serve that export on :8090 over the LAN with the SPA fallback
- `pnpm screenshots` — see Screenshots below
- `pnpm --filter @our-players/mobile icons` — render every app icon from `assets/icon.svg`; `… store-graphics` writes the Play listing's icon and feature graphic
- `deploy/deploy.sh <ssh-target> [--ship-only]` — build the API image locally, ship it over ssh to the host and restart the stack; clean tree only (`docs/DEPLOY.md`)

## Run the app

Start the API first (`pnpm dev:server`), then `pnpm dev:mobile`.

- **Web** (`w` in Expo): works as is. The app calls `http://localhost:3001`, and the API allows the Expo web origin `http://localhost:8081` by default. Serving the web app from another origin needs `CORS_ORIGINS` on the server (e.g. `CORS_ORIGINS=http://localhost:8091`).
- **Phone** (Expo Go, same Wi-Fi): the phone can't reach `localhost` on your computer. Find the computer's LAN address with `ip -4 -brief addr show scope global`, copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL=http://<LAN-IP>:3001`, then restart `pnpm dev:mobile`.
- **Phone against production** (no server of your own): `EXPO_PUBLIC_API_URL=https://api.ourplayers.adveis.dev pnpm dev:mobile --clear`; add `--tunnel` when the phone is on another network. If the app says "Couldn't refresh", close Expo Go fully and scan again. The web dev build can't use production (CORS).

## Screenshots

`pnpm screenshots` builds the web app, runs it against a seeded in-memory API (recorded fixtures, never your dev database) and captures the key screens into `apps/mobile/.screenshots/` (git-ignored): the looks in light and dark, the narrow widths and the click-through checks in light only. `--only <name>,<name>` takes only the shots with one of these in their name. It uses ports :3101 to :3103 and :8091, so it runs next to the dev servers, and refuses to start if one is taken. CI doesn't run it.

`pnpm screenshots --serve` then keeps the seeded build on http://localhost:8091 until Ctrl-C, for clicking through screens the season can't show today. Its clock stands at 2026-03-24; good places to look are `/?date=2026-03-23`, `/?date=2026-01-17` and `/player/nhl-8475810`.

`pnpm screenshots --store` writes the Play listing's phone screenshots instead, to `docs/store/graphics/screenshots/`: it empties that tracked folder first, so `git diff` shows what changed and `git checkout` undoes a failed run.

It needs a Chromium: either `pnpm --filter @our-players/mobile exec playwright install chromium` once (without `--with-deps`, which fails on Arch), or a system one via `PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium pnpm screenshots`.

## Shipping

- **API:** `deploy/deploy.sh root@<server-ip>` from a clean `main` (`docs/DEPLOY.md`).
- **Web app:** a push to `main` that touches the app or its shared code deploys it to Cloudflare (`.github/workflows/deploy-web.yml`).
- **Android:** EAS builds, uploaded to Google Play by hand (`docs/store/release.md`).
- **Security:** a weekly dependency audit in CI, and a manual checklist before each store milestone (`docs/SECURITY-CHECKS.md`).

## New machine

On top of Quick start (Omarchy/Arch):

- `sudo pacman -S github-cli typescript-language-server`, then `gh auth login`.
- Security scanners (`docs/SECURITY-CHECKS.md` section 2): `sudo pacman -S gitleaks nmap` and `mise use -g trivy zizmor`.
- Phone testing through the firewall: `sudo ufw allow proto tcp from 192.168.0.0/16 to any port 8081,3001,8090` (adjust the range to your network).
- Claude Code: accept the trust prompt in the repo; it then offers the plugins from `.claude/settings.json`. Install `typescript-lsp@claude-plugins-official` at user scope yourself. Personal settings go in `.claude/settings.local.json` and `CLAUDE.local.md` (both git-ignored).
- For an Expo SDK upgrade, install the `expo@claude-plugins-official` plugin at local scope for its upgrade skill, and remove it afterwards.
- Optional environment variables: `CONTEXT7_API_KEY` (higher limits), `SUPERPOWERS_DISABLE_TELEMETRY=1`, `CLAUDE_SECURITY_SCAN_TIP=off` (no scan suggestion after a push).

## Docs

- [Vision](docs/VISION.md): the product
- [Sessions](docs/SESSIONS.md): how a Claude Code session runs, the planned session left, and prompts to paste
- [Progress](docs/PROGRESS.md): where things stand
- [Decisions](docs/DECISIONS.md): why things are the way they are
- [App notes](docs/app-notes.md) and [sources](docs/sources/): how the app is built, and what the NHL and ESPN APIs return
- [Deploy](docs/DEPLOY.md) and [Security checks](docs/SECURITY-CHECKS.md): running the backend
- [Store](docs/store/): the Play listing, forms, testers and release guide
