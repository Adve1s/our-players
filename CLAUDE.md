# Our Players

Nationality-first sports tracker: how athletes from the countries a user follows (default: Latvia) did in NHL and NBA games, as a morning recap. Hobby project: I'm the product owner and reviewer; you write most of the code.

The "Current state" of `docs/PROGRESS.md` loads by itself; read its Known issues too. Then only what the task needs: `docs/VISION.md` (product spec), `docs/DECISIONS.md` (why; search it by topic or D-number), `docs/app-notes.md` (how the app is built, what bit us), `docs/sources/` (NHL/ESPN APIs), `docs/DEPLOY.md`, `docs/SECURITY-CHECKS.md`, `docs/store/` (Google Play), `README.md` (all commands).

## Commands
- `pnpm verify`: typecheck, lint and all tests. CI runs it on every PR. On my laptop (7.5 GB RAM) it swaps and times out; run `pnpm typecheck && pnpm lint && pnpm test --maxWorkers=2` there, with nothing heavy beside it.
- `pnpm test <path-or-name>`: one area. `pnpm screenshots`: the web build's key screens, into `apps/mobile/.screenshots/`.
- The dev database takes one process at a time: stop `pnpm dev:server` before `pnpm job`, `recap`, `latency` or `db:*`.

## Architecture rules
1. Users never trigger upstream calls. Jobs fetch by league/game/team on a schedule; the API reads only our DB.
2. Raw upstream JSON never leaves an adapter. Adapters parse with zod (lenient on unknown fields, strict on fields we use) and return the normalized model from `packages/shared`. A parse failure is a loud error naming source + endpoint — never a silent default.
3. All upstream HTTP goes through `apps/server/src/http/polite-client.ts`: ≤ 1 request/s per host, honest User-Agent, timeout, retries with backoff.
4. Jobs are idempotent: re-running a job for the same input changes nothing. Upsert by natural keys.
5. Season stats come from the source, never computed from game logs. Game logs come from stored box scores.
6. Nationality means sporting nationality — the national team a player represents. One ISO 3166-1 alpha-3 code per player (or null): the override if one exists, else the birth country.
7. The selection rule exists once: `packages/shared/src/selection.ts`. Everything that filters players calls it.
8. Timestamps are stored in UTC. A game's `gameDate` is the league's schedule date (US calendar day), not the viewer's local date.
9. Public IDs are derived deterministically from source IDs (`nhl-8478402`, `nba-3102531`) so favorites stored on devices survive DB rebuilds.
10. The app talks only to our `/v1` API, typed by the zod contract in `packages/shared`. `apps/mobile` never imports from `apps/server`.

## Conventions
- No `any` (use `unknown` + zod). Named exports. Files in kebab-case, DB names in snake_case. Pure functions for logic, side effects at the edges. Comments say why, not what.
- Inject the clock and the HTTP layer so tests are deterministic; bookkeeping timestamps (`updated_at`, `fetched_at`, `job_runs` times) use the database's `now()` (D-033).
- Jobs fail loudly (log + `job_runs` row). API errors are `{ "error": { "code", "message" } }`.
- Before adding a runtime dependency, say why and wait for my approval.
- Look up framework APIs (Expo, Drizzle, Hono, zod, TanStack Query, Vitest) with context7, or in `node_modules` where it's unreachable.
- Code must run on Node 22 and 24, scripts on Arch and on CI's Ubuntu.

## Testing
- New logic is red/green: watch the test fail for the right reason, then implement. These rules override ponytail's minimal-test guidance.
- Never weaken, skip or delete a test to reach green, and never edit a fixture by hand. If a test or fixture looks wrong, stop and tell me.
- Run the affected tests while you work and the full checks before each commit (a plan's red-phase `test:` commit is the exception). Repeat a green full run only if files changed since, or a skill step asks for it.

## Workflow
- A planned session (one with its own section in `docs/SESSIONS.md`): read that file's "Rules for a planned session" before the first superpowers skill and again after a compaction; they override the skills. Its templates skip the design doc and plan.
- One branch and one PR per session, from the latest `main` (cloud sessions too, instead of `claude/…`). No worktrees. Never merge, rebase, force-push or push to `main`, and don't use `superpowers:finishing-a-development-branch`: I run `/handoff`, then merge.
- When compacting, keep: the session ID, the plan file path, the SDD ledger path and its `Ruling:` lines, files changed so far, and any failing test names.
- Superpowers helper agents run with `model: opus`.
- Small Conventional Commits.
- Stay in scope; out-of-scope ideas go in the PROGRESS.md parking lot. If the same approach fails twice, stop and explain (while a plan runs, its fix loop applies instead).
- Show the command and its output when you say something works. When the work is done and the checks are green, say so.
