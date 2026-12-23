# Session plan

The build, sliced into Claude Code sessions. Each session has a contract (scope, out of scope, acceptance criteria) and a **ready-to-paste prompt**. The prompts are short on purpose: they point Claude at this file and `VISION.md`, so the detail lives in one place and you can edit it here.

How the agents fit in, and why: `docs/WORKFLOW.md`.

## How to run a session

1. Start `claude` in the repo root on an up-to-date `main` (`git switch main && git pull --ff-only`). Sessions start in default mode (set in `.claude/settings.json`).
2. Set the effort the Overview gives: `/effort medium` or `/effort high`. Templates at the bottom run at medium, except Bug fix, Upstream API changed and Docs review: high; Resume uses the session's own level. A typed level is saved for that model, so skipping this step means inheriting the last session's level. Optional: `/rename S03 nhl adapter` so `claude --resume` finds it later.
3. Paste the session's prompt. Claude creates the session branch (the Overview's Branch column) and runs the tests.
4. **Design** (`superpowers:brainstorming`). Answer its questions about gaps in the section and approve the short design doc it writes to `docs/superpowers/specs/`. Push back here — it's the cheapest moment to change direction.
5. **Plan** (`superpowers:writing-plans`). Read the task list in `docs/superpowers/plans/`: tasks map to the acceptance criteria, stay in scope, name any new dependency, and (where the prompt asks for one) the test-writer task comes right after the stubs. Press `Shift+Tab` until the mode reads **auto**, *then* reply with your approval — execution starts on that reply.
6. **Build** (`superpowers:subagent-driven-development`). Opus helper agents implement and review each task without pausing. Claude stops only for destructive, security-sensitive or outside-the-branch actions, a broken plan, a red-phase test or fixture that looks wrong, or a spec question from the test-writer; everything else becomes a ruling it lists at the end. Press `Esc` the moment it heads somewhere wrong. Your steps (the "You:" line and criteria marked "run by you") never go in the plan: after the final review, Claude walks you through the in-session ones one at a time and waits for each result; steps timed later (after `/handoff`, after merging, in parallel) land in the briefing's Next.
7. When Claude says the work is ready: run **`/handoff`**. It updates `PROGRESS.md` and `DECISIONS.md`, commits and pushes (approve the push prompt), opens the session's PR, posts the briefing, runs `/code-review` (findings land as inline PR comments) and reports CI.
8. Read the briefing's files and the review comments on the PR. If you accept any finding, run the "Review fixes" template on the same branch, then `/handoff` again. When CI is green, merge with **Create a merge commit**, then `git switch main && git pull --ff-only`.
9. Exit. The next session starts fresh; `PROGRESS.md`, git and the PRs carry the state.

**In the cloud** (sessions marked "either" in the Overview): start the session at claude.ai/code — pick the repo, branch `main`, **Accept edits** mode (the cloud dropdown has no Default) — or with `claude --cloud "<prompt>"` from `main`, and paste the same prompt. Set effort with `/effort <level>` as the first message. At step 5, switch the dropdown to **Auto** before you reply with your approval. The session creates the session branch itself, so `/handoff` works exactly as it does locally. Live checks ("run by you") stay local: `git fetch && git switch <branch>` first, or, once the plan has finished, bring the whole session to your terminal with `claude --teleport`. Details: WORKFLOW.md → Cloud sessions.

**Sizing.** A session is one reviewable change, usually a few hundred to ~1,500 changed lines. Opus 5.6 has a 1M-token window, so `/context` will rarely look full; use an absolute budget instead: if the session passes **~200K tokens** of context before the work is done, stop at a task boundary (the superpowers ledger shows `Task N: complete`), optionally `git push`, and exit — don't run `/handoff` until the plan is done. Continue in a new session on the same machine with the "Resume" template at the bottom; the ledger under `.superpowers/sdd/` is gitignored and stays on the machine that ran the plan (`claude --teleport` brings the branch and the conversation, not the ledger), so a cloud session always finishes its plan, through the final review and its "Rulings I made" list, before you teleport it. A clean restart beats a long, compacted session.

## Overview

All sessions and their helper agents run on **Opus 5.6** (D-079; sessions before 2026-12-21 ran on Opus 5.5). **Effort** is what to set with `/effort` at the start of every session (Opus 5.6 defaults to medium, but a typed level is saved for it); the reviewer agent runs at high automatically. **Where**: *local* needs your machine (phone, mise, consoles, secrets, or live upstream calls); *either* also runs well as a cloud session. Every session is one branch and one pull request into `main`.

| ID | Session | Branch | Size | Effort | Where | You can try afterwards |
|---|---|---|---|---|---|---|
| K0 | Kit review (docs only) — done | `kit-review` | S | high | either | A plan reviewed by a fresh pair of eyes; the PR flow tried once |
| S00 | Bootstrap | `s00-bootstrap` | M | medium | local | App placeholder on phone + web; `/health`; CI on the PR |
| S01 | Data spike + fixtures | `s01-data-spike` | M | medium | local | `pnpm spike --date …` prints Latvians' lines |
| S02a | Domain model, selection rule, nationality | `s02a-domain-model` | M | high | either | Selection-rule and nationality tests |
| S02b | Database schema + repositories | `s02b-database` | M | high | either | Local DB; idempotency tests |
| S03 | NHL adapter | `s03-nhl-adapter` | M | medium | either | `pnpm inspect nhl boxscore …` |
| S04a | Jobs + recap CLI | `s04a-jobs-recap` | M | high | either | `pnpm recap` — terminal morning recap (NHL) |
| S04b | Season stats, corrections, scheduler | `s04b-scheduler` | M | high | either | The dev server schedules its own runs |
| S05 | ESPN NBA adapter + jobs | `s05-nba` | L | high | either | `pnpm recap` with NHL + NBA |
| S06 | API: days, games, meta | `s06-api-days` | M | high | either | `curl …/v1/days/<date>?countries=LVA` |
| S07 | API: players, search, countries | `s07-api-players` | M | medium | either | Search and player detail over HTTP |
| S08 | App shell, settings, screenshots | `s08-app-shell` | M | medium | local | Settings on phone; `pnpm screenshots` |
| S09 | Main page | `s09-main-page` | L | high | local | **The morning recap app**, with who plays in upcoming games |
| S10a | Hosting choice + upstream probe | `s10a-hosting-probe` | S | medium | local | Both APIs answer from the chosen host — before any monthly bill |
| S12 | Search, favorites, hidden | `s12-favorites` | M | medium | local | Star/hide players |
| S13 | Player page + game page | `s13-player-game` | L | medium | local | Full v1 feature set (locally) |
| S14a | Web build as a home-screen app (local) | `s14a-web-build` | M | medium | local | The web app, built and checked locally |
| S10b | Deploy backend | `s10b-deploy` | L | medium | local | Public API with a running scheduler and a staleness alert; **server bill starts** |
| S14b | Web go-live | `s14b-web-live` | S | medium | local | PC and iPhone friends use it |
| S16 | Security audit + fixes | `s16-security-audit` | L | high | local | Every part of the stack checked, the findings fixed or decided, a re-runnable checklist |
| S17 | Visual overhaul | `s17-visual-overhaul` | L | high | local | The app's own look, icon and splash on phone and web |
| S11 | Google Play closed test | `s11-closed-test` | L | medium | local | First build checked, store documents ready; after the merge you submit to the closed track |
| S18 | Design loop (Claude's own redesign) | `s18-design-loop` | L | high | local | Claude's best design, round by round; you keep it, keep part, or drop it |
| — | Testers join over time (no session) | — | — | — | you | **12+ testers opted in for 14 days** |
| S15 | Production access + runbook | `s15-launch` | S | medium | local | Public on Google Play |
| S19a | Teams and standings: data + API | `s19-teams` | L | medium | local | `/v1/standings/nhl`; records frozen on games |
| S19b | Teams and standings: screens | `s19b-team-screens` | L | medium | local | Team pages, standings, records on Today and game pages |

Slices group the sessions on the roadmap; they no longer map to a branch or PR. Everything is built and used locally first; the server bill, the public web app and the Play closed test all start in slice 7 (DECISIONS.md D-048). S10a runs right after S09: it needs nothing from S12–S13, and a provider whose IPs the upstream APIs block is better found before the rest is built. After S14b the order is S16 → S17 → S11 → S18 → S15 (D-062, D-074): S11 runs after S17, so the first upload already has the final icon; S18 runs before testers are recruited, so they meet the look that's kept. S11 was once split into S11a and S11b; D-069 merged them. Finished sessions' sections, log entries, decisions and `docs/superpowers/` keep the old names. Spend the three free `/code-review ultra` runs on the S02a, S04a, S05 and S09 PRs (pick three).

**Size** is a rough guess at your attention per session: S under 1 h, M 1–2 h, L 2–3 h. An L session may need a second sitting — use the "Resume" template.

---

## Before you start

### K0 — Kit review (done)

Done on 2026-10-03 (PR #1): an independent review of these docs and the Claude Code setup before any code existed; 20 findings applied. After the switch to the plugin workflow, use the "Docs review" template at the bottom for the next independent pass over the docs.

---

## Slice 0 — Setup + data spike

### S00 — Bootstrap

**Goal:** a working monorepo skeleton where every command in `CLAUDE.md` exists, the app runs on web and Android, and the quality gate (`pnpm verify`) runs locally and in CI on the session's pull request.

**In scope**
- pnpm workspace (`apps/server`, `apps/mobile`, `packages/shared`), `nodeLinker: hoisted`. The `apps/server/data/` folder already exists with the overrides file — keep it.
- Node 24 LTS and pnpm pinned once, read by all three of: mise (my version manager), corepack (`packageManager`) and GitHub Actions. Cloud sessions ship Node 22, so the code must also run there: `engines.node` is `>=22`.
- Shared TypeScript config (strict, `noUncheckedIndexedAccess`), Biome config (ignores `**/test/fixtures/**`, `.data`, `.expo`, `dist`), Vitest across packages (`pnpm test <filter>` works).
- `apps/server`: Hono app with `GET /health` → `{ "ok": true }` on port 3001; config from env with defaults.
- `apps/mobile`: current stable Expo SDK via `create-expo-app` (default template, example screens removed), one placeholder screen that renders a value imported from `packages/shared`. App identity in `app.json` per VISION §11: name `Our Players`, slug `our-players`, scheme `ourplayers`, `android.package` `io.github.adve1s.ourplayers`.
- `packages/shared`: consumed as TypeScript source by server and app; one trivial pure function with a test.
- Root scripts for every `CLAUDE.md` command; ones that arrive later print which session adds them and exit with code 1.
- CI: `.github/workflows/ci.yml` runs on pull requests and on pushes to `main` — frozen-lockfile install, then `pnpm verify` — in a job named `verify` on a Node 22 and 24 matrix, so the checks read `verify (22)` and `verify (24)`.
- Cloud sessions: a second SessionStart hook that runs `corepack enable && pnpm install --frozen-lockfile` only when `CLAUDE_CODE_REMOTE` is `true` (a no-op locally); then shorten the cloud gotcha in CLAUDE.md.
- `README.md`: what the project is, a quick start, links to `docs/`. `.gitignore` additions for the generated stuff.

**Out of scope:** any data fetching, DB, real screens.

**Acceptance criteria**
1. Clean `pnpm install` works; versions pinned as described.
2. `pnpm verify` runs typecheck + Biome + Vitest for all packages and is green, with at least one real test in `shared` and `server`.
3. `curl localhost:3001/health` returns `{"ok":true}` while `pnpm dev:server` runs.
4. `pnpm dev:mobile` → web shows the placeholder including the value from `packages/shared` (proves Metro resolves the workspace package).
5. Every command in `CLAUDE.md` exists; not-yet-implemented ones name their session.
6. Editing a `.ts` file through Claude gets it formatted by the hook (show a before/after).
7. `app.json` carries the app identity from VISION §11.
8. After `/handoff` pushes, the PR's `verify (22)` and `verify (24)` checks pass (the handoff reports it).

**You:** run the phone check: allow Metro and the dev API through Omarchy's firewall (WORKFLOW.md → One-time setup, step 5), then scan the QR code with Expo Go and confirm the placeholder renders. After the first green CI run, add the required `verify` checks to `main`'s protection (step 4, second part). After this first helper-agent session, check `/usage` (WORKFLOW.md §9).

```text
Session S00 — Bootstrap (slice 0). Create branch `s00-bootstrap` from the latest `main`.

Read CLAUDE.md, docs/PROGRESS.md, docs/SESSIONS.md §S00 (scope, out-of-scope and acceptance criteria are the contract for this session) and docs/DECISIONS.md. The repo currently holds only docs, .claude/ config and apps/server/data/nationality-overrides.json. I develop on Arch Linux (Omarchy) and install Node with mise; `origin` points to my GitHub repo.

Brainstorm with §S00 as the spec. The design must cover:
- the workspace layout and the root package.json scripts — every command listed in CLAUDE.md must exist;
- the exact dependencies per package, one line of justification each (I approve the list once; don't add others without asking);
- how the Node and pnpm versions are pinned so mise, corepack and GitHub Actions all use the same ones (cloud sessions run Node 22, so the code must work there too);
- the Expo setup: current stable SDK via create-expo-app, default template with example screens removed, pnpm nodeLinker hoisted, app identity from VISION §11;
- shared TypeScript, Biome and Vitest config, and the CI workflow;
- how apps/server and apps/mobile consume packages/shared as TypeScript source.
Ask me whatever needs deciding. Look up current Expo, Hono, Vitest and Biome setup with context7.

Then plan and build it, keeping code minimal — this session is plumbing, not features. This is the first session with helper agents: if superpowers' helper scripts trigger repeated permission prompts, list them for me as candidate allow rules instead of adding them. Prove each acceptance criterion with command output. When `pnpm verify` is green, tell me it's ready for /handoff.
```

### S01 — Data spike + fixtures

**Goal:** prove both sources deliver what v1 needs, build the two keepers (polite HTTP client, fixture recorder), record a fixture set, and write down what we learned.

**In scope**
- `apps/server/src/http/polite-client.ts`: ≤ 1 request/s per host, User-Agent `OurPlayers/<version> (+<repo URL>)` with the GitHub repo URL as the contact (from config), timeout, retries on 429/5xx/network errors with exponential backoff + jitter, honors `Retry-After`, no retry on other 4xx. Unit-tested with fake timers and a fake fetch.
- `pnpm fixtures:record <source> <endpoint> <id-or-date>` → `apps/server/test/fixtures/<source>/<endpoint>/<id>.json` plus `<id>.meta.json` (url, fetchedAt, status, bytes); refuses to overwrite without `--force`; `--as <name>` saves under another file name, so a re-recorded response can sit next to the old one.
- Throwaway `pnpm spike --date YYYY-MM-DD` (in `apps/server/scripts/spike/`): prints Latvian players' lines for that game day in both leagues, plus total requests and runtime. Replaced by `pnpm recap` in S04a.
- Fixture set (minimum). It's early October 2026, so use last season's regular season for most, plus one 2026 preseason game per league:
  - NHL: `score` and `schedule` for one game day with Latvians playing; `boxscore` for a game with a Latvian skater, one with a Latvian goalie, an OT game, a shootout game, a preseason game; `roster` for two teams with Latvians; `player-landing` for a Latvian skater and a goalie; first page of `skater-summary` and `goalie-summary`.
  - NBA: `scoreboard` for the same game day; `summary` for a game Porziņģis played, a game with a DNP, an OT game, a preseason game; `athlete` for Porziņģis (3102531), Embiid (3059318) and Towns (3136195) — the latter two exercise country mapping and the overrides; a team `roster` if it carries birthplaces; `overview` (season stats) for Porziņģis.
  - Any response over ~1 MB: propose a pruning rule; don't prune yet.
- `docs/sources/nhl.md` and `docs/sources/espn-nba.md`: endpoints used, verified field paths for everything VISION needs, quirks, and evidence-backed answers to the eight questions in VISION §9.

**Out of scope:** DB, normalized model, adapters, anything in `apps/mobile`.

**Acceptance criteria**
1. Polite-client tests cover spacing, retry with backoff on 429/503, `Retry-After`, timeout, no retry on 404, User-Agent header.
2. `pnpm spike --date <date>` prints at least one NHL and one NBA Latvian line, plus request count and runtime.
3. Fixture set recorded with `.meta.json` files and committed.
4. Both source docs answer all eight questions with evidence (endpoint, field path, example value).
5. `pnpm verify` green.

**You:** spot-check two or three spike numbers against nhl.com / espn.com; skim `docs/sources/`. The fixture JSON is collapsed in the PR's diff view; the reviewer agent checks that each fixture came from the recorder (its `.meta.json` and `git log`).

```text
Session S01 — Data spike + fixtures (slice 0). Create branch `s01-data-spike` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S01 (the contract) and docs/VISION.md §6–§9. First run the tests.

This session talks to the live NHL and ESPN APIs. Be polite: every request goes through the polite client (at most 1 request/s per host), and keep the whole session's requests in the low hundreds.

Brainstorm with §S01 as the spec. The design must cover: the polite client's API and how you'll test it without network; the recorder's file layout; how the spike finds Latvian players cheaply (check which endpoints carry birth country before assuming); the concrete games and dates you'll record for each fixture item (look them up); and how you'll answer each of the eight questions in VISION §9.

Then plan and build: red/green for the polite client, then the recorder, fixtures, spike and the two docs/sources files. Recording and the spike call live APIs and may run in helper agents: the plan's Global Constraints set the request budget (low hundreds in total), each implementer report states the polite client's request count, and you keep a running total in the ledger. Prove each acceptance criterion with output, then tell me it's ready for /handoff.
```

---

## Slice 1 — Data core

### S02a — Domain model, selection rule, nationality

**Goal:** the normalized model in `packages/shared`, plus the two pieces of core logic, the selection rule and nationality resolution, written test-first from the spec. Pure code only; the database follows in S02b.

**In scope**
- `packages/shared`: league / status / kind enums, alpha-3 country type, normalized model types (team, player, game, stat line, season stats), zod schemas for stat payloads per kind; `selection.ts` (`isShown` + `Prefs`).
- Nationality (VISION §7): zod-validated loader for `apps/server/data/nationality-overrides.json` (it already holds Embiid and Towns), and a pure resolver: the override if one exists, else the birth country, else `null`, returned with its source.

**Out of scope:** the database and repositories (S02b), adapters, jobs, API, app.

**Acceptance criteria**
1. Selection-rule tests: one per behavior in VISION §3 (test names state the behavior), plus a check over generated inputs that `isShown` matches the set formula.
2. Nationality tests: an override replaces the birth country (source `override`); without one, the birth country is used (source `birth`); an unknown birth country gives `null`; an invalid overrides file (bad JSON, unknown country code, duplicate player) fails with a message naming the file and the entry; the committed overrides file loads cleanly.
3. The stat payload schemas accept a valid payload of each kind and reject invalid ones with a clear error.
4. `pnpm verify` green.

```text
Session S02a — Domain model, selection rule, nationality (slice 1). Create branch `s02a-domain-model` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S02a (the contract), docs/VISION.md §3, §7 and §8, docs/DECISIONS.md D-009, D-010 and D-012, and docs/sources/*.md. First run the tests.

Brainstorm with §S02a as the spec. The design must cover: the shared domain types and zod schemas (show them); how overrides are loaded and validated; the resolver's signature; and the exact list of test cases for the selection rule and nationality resolution.

Then plan and build, red/green, in this task order:
1. Create stubs for isShown and the nationality resolver: real signatures, bodies throw "not implemented".
2. The test-writer agent writes their tests from VISION §3 and §7 only. Run them and confirm they fail on "not implemented". Commit: `test: selection rule and nationality spec`.
3. Implement until green without changing those tests — if one looks wrong, stop and tell me.
4. Then the stat payload schemas and the overrides loader, with tests.

Prove each acceptance criterion with output, then tell me it's ready for /handoff.
```

### S02b — Database schema and repositories

**Goal:** the database per VISION §8, and repositories that write the normalized model idempotently.

**In scope**
- `apps/server/src/db`: Drizzle `pg-core` schema per VISION §8; PGlite client for dev (file-backed under `.data/`) and tests (in memory); node-postgres client when `DATABASE_URL` is set; generated migrations; `db:migrate`, `db:generate`, `db:reset`.
- Repositories with idempotent upserts by natural key: teams, players (+ external IDs), games, stat lines (payloads validated with S02a's schemas), season stats, job runs.
- Nationality recomputation: applies S02a's resolver to stored players, and warns about overrides whose player isn't in the DB or whose name doesn't match the stored name.
- Test helper `createTestDb()` (in-memory PGlite with migrations applied).
- `.gitattributes`: mark the generated migration snapshots `linguist-generated`, like the fixtures.

**Out of scope:** adapters, jobs, API, app.

**Acceptance criteria**
1. `pnpm db:migrate` succeeds on a fresh local DB, and `pnpm db:generate` right afterwards produces no new migration.
2. Writing the same normalized game and lines twice leaves identical rows (PGlite test).
3. Invalid stat payloads are rejected on write with a clear error.
4. Nationality recomputation (PGlite tests): stored players get their nationality and its source from the resolver; an override whose player isn't in the DB, or whose name doesn't match the stored name, logs a warning.
5. `pnpm verify` green.

```text
Session S02b — Database schema and repositories (slice 1). Create branch `s02b-database` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S02b (the contract), docs/VISION.md §7 and §8, docs/DECISIONS.md D-004, D-005, D-010 and D-012, and the shared domain types from S02a. First run the tests.

Brainstorm with §S02b as the spec. The design must cover: the Drizzle schema — tables, keys, indexes — mapped to VISION §8; how the dev, test and prod DB clients differ; the repository functions and their natural keys; how nationality recomputation applies the resolver and reports override warnings; and the test list mapped to the acceptance criteria.

Then plan and build: red/green for the repositories and the recomputation. Check Drizzle and PGlite APIs with context7. Prove each acceptance criterion with output, then tell me it's ready for /handoff.
```

### S03 — NHL adapter

**Goal:** NHL raw JSON → normalized model, proven against every recorded fixture.

**In scope**
- `apps/server/src/sources/nhl/`: URL builders and fetchers (polite client injected), raw zod schemas (only fields we use, unknown fields allowed), and **pure mappers**: schedule/score → games (status, period scores, OT/SO, season, season type, `gameDate`); boxscore → stat lines (skaters vs goalies by box-score section, TOI → seconds, save % as 0–1, decision) plus team/player stubs; roster → players (birth country, position group); landing → player enrichment; skater/goalie summary → season stats (totals).
- `packages/shared/src/countries.ts`: alpha-3 validation; scaffold for the ESPN name → code alias map.
- `pnpm inspect nhl <endpoint> <fixture-id>` prints the normalized result.

**Out of scope:** DB writes and jobs (S04a/S04b), ESPN (S05).

**Acceptance criteria**
1. Every NHL fixture has at least one mapper test asserting specific values read from the raw JSON (no whole-object snapshots).
2. Covered: skater line, goalie line with decision, OT and shootout games, preseason season type, scheduled vs final, period scores, TOI parsing, season-ID normalization.
3. A malformed payload (mutated inside the test, never in the file) throws an error naming source and endpoint.
4. Tests can't reach the network: the test setup fails any real fetch.
5. `pnpm inspect nhl boxscore <id>` works.
6. `pnpm verify` green.

```text
Session S03 — NHL adapter (slice 1). Create branch `s03-nhl-adapter` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S03 (the contract), docs/VISION.md §6.2, §8 and §9, and docs/sources/nhl.md. First run the tests.

Brainstorm with §S03 as the spec. The design must cover: the adapter's module layout (fetch layer vs pure mappers), the raw zod schemas (only fields we use), each mapper's signature and output, the status / season / OT mapping tables, and the list of fixture-based test cases (which fixture, which values).

Then plan and build, red/green, in this task order:
1. Create mapper stubs that throw "not implemented".
2. The test-writer agent writes the mapper tests from the fixtures and VISION, with expected values read from the raw JSON by hand. Confirm they fail for the right reason. Commit `test: NHL mapper spec from fixtures`.
3. Implement mappers and fetchers until green without changing those tests.
4. Add `pnpm inspect`.

Prove each acceptance criterion with output, then tell me it's ready for /handoff.
```

### S04a — Ingestion jobs + recap CLI

**Goal:** NHL data flows into the database through jobs you run by hand, and the terminal recap works — the first genuinely usable thing.

**In scope**
- Job runner: `job_runs` rows, per-job overlap lock, structured logs.
- Jobs per VISION §6.1: `schedule`; `results` (finalization: for each game that became final, fetch its box score once and store every line); `roster` (nationality recomputation, plus the off-roster rule in §6.1); `backfill`. Unknown players in box scores become stubs and get enriched.
- `pnpm job …` and `pnpm recap --date … [--countries …]`; remove the spike.
- Fixture-backed fake fetcher for job tests.
- Carried over from S02b (PR #7 review, PROGRESS parking lot):
  - How `pnpm job`/`pnpm recap` and `pnpm dev:server` share the single-process dev PGlite (`shortcut:` in `apps/server/src/db/client.ts`).
  - Every `upsertPlayers` call passes the loaded overrides; otherwise the write reverts an overridden player to his birth country.
  - A stored FINAL game is never downgraded: a schedule re-run must not set it back to SCHEDULED/LIVE or null its scores.
  - Consistency checks on write: a game's `league` matches its `source` and both teams' league, and home ≠ away; a season-stats row's `kind` fits the player's league.
- Carried over from S03 (PROGRESS notes, D-034/D-035):
  - `schedule` games carry `periodScores: null` (only `score` has goals): the schedule job must not write past games over score-derived period scores.
  - Jobs log the `warnings` that `mapRoster`/`mapPlayerLanding` return (unknown birth countries); otherwise they vanish.
  - Fetch box scores for FINAL games only: `mapBoxscore` throws on a game that hasn't started.
  - The live run is the first check of the unrecorded game states (PRE/LIVE/CRIT/OVER/PPD/CNCL) and of fields the API may send as `null` rather than omit (raw schemas accept only absent); widen a field to `.nullish()` with a re-recorded fixture if it does.

**Out of scope:** season stats, corrections and the scheduler (S04b); ESPN; API; app.

**Acceptance criteria**
1. Job tests (PGlite + fixture-backed fetcher): results stores lines for final games only; re-running changes nothing; a schedule re-run never downgrades a stored FINAL game; an unknown player becomes an enriched stub; roster sets a player who is missing from every roster of his league to `active = false` with no current team, and restores him when he reappears; when any of that league's roster fetches fails, no `active` flag changes and `job_runs` records the partial failure.
2. Starting a job while the same job runs is skipped and logged.
3. Every run writes a `job_runs` row with counts; a forced failure records the error.
4. Live, run by you: `pnpm job roster --league nhl`, `pnpm job backfill --league nhl --from <d> --to <d>`, then `pnpm recap --date <d> --countries LVA` shows the Latvians' lines matching nhl.com.
5. Spike removed; scripts and docs updated.
6. `pnpm verify` green.

```text
Session S04a — Ingestion jobs + recap CLI (slice 1). Create branch `s04a-jobs-recap` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S04a (the contract), and docs/VISION.md §6, §7 and §8. First run the tests.

Brainstorm with §S04a as the spec. The design must cover: the job runner (locking, job_runs, logging); each job's algorithm step by step — especially results: which games a run looks at and how finalization works; how roster handles players who left every roster; how jobs share the dev PGlite with the dev server; the S02b and S03 carry-overs (FINAL never downgraded, overrides on every player write, game/season-stats consistency checks, schedule vs score period scores, mapper warnings); the fixture-backed fake fetcher; the CLI surface of `pnpm job` and `pnpm recap`; and the live commands I'll run at the end (small request count).

Then plan and build: red/green for job behavior (the implementers write these tests; no test-writer needed). Prove each criterion with output. For criterion 4, give me the exact commands and wait for my result before calling it done. Then tell me it's ready for /handoff.
```

### S04b — Season stats, corrections, scheduler

**Goal:** the pipeline runs on its own: season stats, box-score corrections, and a scheduler that decides what to run.

**In scope**
- `season-stats` job (NHL bulk endpoints, totals) for rostered players. The current season per league is derived from the stored schedule, not configured: the season of the most recent game that has started, falling back to the next scheduled game. Record this in DECISIONS.md; `/v1/meta` reuses it in S06.
- Corrections in `results`: re-fetch each final box score once, at least 6 h after it went final.
- Scheduler (croner or similar) driven by a **pure** "what should run now?" function; runs only with `SCHEDULER_ENABLED=1`.
- Game-day helpers in `packages/shared` (latest started game day, previous/next game day).

**Out of scope:** ESPN, API, app.

**Acceptance criteria**
1. Season-stats tests over the bulk fixtures: totals stored per rostered player with season and season type. Current-season derivation tested, including preseason and the rollover between seasons.
2. A correction re-fetch updates changed numbers, and happens only once per game (tests).
3. Scheduler decision logic, with an injected clock: no upstream calls when nothing is in progress; polling during game windows; corrections after 6 h; `schedule` at startup when no future games are stored.
4. Game-day helpers tested with an injected clock and time zone.
5. Live, run by you: `pnpm job season-stats --league nhl` logs its request count, and `SCHEDULER_ENABLED=1 pnpm dev:server` logs the decisions of its first ticks.
6. `pnpm verify` green.

**You:** after merging, run `/walkthrough the ingestion pipeline from a scheduled tick to stat_lines rows` — it's the heart of the backend.

```text
Session S04b — Season stats, corrections, scheduler (slice 1). Create branch `s04b-scheduler` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S04b (the contract), docs/VISION.md §6 and §8, and the job runner and jobs from S04a. First run the tests.

Brainstorm with §S04b as the spec. The design must cover: the season-stats job and how the current season is derived; how corrections fit into results; the scheduler's pure "what should run now?" function and its test cases; the game-day helpers; corrections for backfilled games (their `final_at` is the ingestion time, so the 6 h rule would re-fetch each once); catching a rejected `runJob` (a failed `job_runs` write) in the scheduler; releasing the PGlite lock when opening fails in the long-lived dev server, together with the stale-lock takeover race (PR #9 parking lot); the run order of schedule vs results (a stale schedule can set a LIVE game back to SCHEDULED until results runs); and the live commands I'll run at the end.

Then plan and build: red/green for the decision logic, corrections and season stats. Prove each criterion with output. For criterion 5, give me the exact commands and wait for my result. Then tell me it's ready for /handoff.
```

---

## Slice 2 — NBA

### S05 — ESPN NBA adapter + jobs

**Goal:** NBA data flows through the same pipeline; the recap shows both leagues.

**In scope**
- `apps/server/src/sources/espn-nba/`: scoreboard → games; summary → stat lines mapped **by label** (DNP + reason, starter, shooting splits like "8-15"), period scores; roster/athlete → players with `birthPlace.country` → alpha-3 via `countries.ts` aliases; season stats per S01's decision (bulk endpoint, or per-athlete calls within the budget written in `docs/sources/espn-nba.md`).
- Season-label and status mapping per VISION; plug the adapter into all jobs; extend `pnpm inspect` and `pnpm recap`.
- Scheduler for two leagues: key `job_runs`/`lastRuns` by league (the `decide.ts` `shortcut:`), replace both `arrives in S05` guards in `results` (the day loop and the corrections pass) with dispatch by source, and pass `['NHL','NBA']` to `startScheduler` in `main.ts`.

**Out of scope:** API, app.

**Acceptance criteria**
1. Mapper tests for every NBA fixture with hand-read values: regular line, DNP with reason, OT game, preseason, statuses, period scores, shooting splits.
2. A test that reorders the label and stat arrays gets identical output.
3. Country mapping: "Latvia" → LVA, "Cameroon" → CMR, "USA" → USA; aliases for every spelling seen in fixtures; an unknown name → `null` + warning (tested).
4. Overrides reach NBA players: a test over the Embiid and Towns athlete fixtures yields USA and DOM with source `override`; live, after the roster job, the database shows the same (show the query).
5. NBA ingestion keeps the idempotency and stub/enrichment guarantees (tests).
6. Live, run by you: backfill a date Porziņģis played; `pnpm recap` shows NHL and NBA Latvians.
7. The season-stats job stays within the documented request budget (logged count).
8. The scheduler runs both leagues: a daily job that ran today for NHL is still due for NBA, and an NBA results run (day loop and corrections) fetches only ESPN URLs (tests).
9. `pnpm verify` green.

```text
Session S05 — ESPN NBA adapter + jobs (slice 2). Create branch `s05-nba` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S05 (the contract), docs/VISION.md §7–§9, docs/sources/espn-nba.md, and skim apps/server/src/sources/nhl/ for the established adapter pattern. First run the tests.

Brainstorm with §S05 as the spec. The design must cover: module layout mirroring the NHL adapter; raw zod schemas; label-based stat mapping; DNP handling; country-name mapping and aliases; the season-stats strategy with its request budget; how the adapter plugs into the jobs and the scheduler (per-league `job_runs`, dispatch by source in `results`); and the fixture test cases.

Then plan and build, red/green: mapper stubs → the test-writer agent writes the fixture tests (hand-read values) → confirm red → commit `test: NBA mapper spec from fixtures` → implement until green without changing those tests. Then wire up the jobs, with tests. Give me the live commands for criteria 4 and 6 and wait for my results. Then tell me it's ready for /handoff.
```

---

## Slice 3 — Read API

### S06 — API: days, games, meta

**Goal:** the endpoints the Main page and Game page need, typed by a shared contract.

**In scope**
- Hono app structure under `apps/server/src/api/`; zod contract in `packages/shared/src/contract/` (params + responses); preferences parsing and validation.
- `GET /v1/meta`, `GET /v1/days/{gameDate}`, `GET /v1/games/{gameId}`, `GET /health` per VISION §10 (`/health/data` arrives in S10b): ordering rules (§4.1), did-not-play rows, prev/next game day, cache headers, error format, request logs without query strings.
- API test harness: in-memory PGlite seeded by running the real ingestion over fixtures.

**Out of scope:** players, search, countries, CORS (S07); app.

**Acceptance criteria**
1. Every response in tests parses with the shared contract schema.
2. Filtering behavior: followed country shown; hidden player removed; favorite from another country included; league filter applied to everyone.
3. Ordering and rows: games with shown players first; DNP and "Not in lineup" rows, and no "Not in lineup" row for a player with no current team; prev/next game day.
4. `latestGameDate` with an injected clock: 08:00 in Riga returns the previous US date.
5. Bad parameters → 400 with the error format; logs contain no query strings (test).
6. With S04a/S05 data loaded, `curl "localhost:3001/v1/days/<date>?countries=LVA"` returns that night's lines; 100 sequential requests print their p95, next to the row counts of `games` and `stat_lines` (a smoke check — the real p95 target is measured in production in S10b).
7. `pnpm verify` green.

```text
Session S06 — API: days, games, meta (slice 3). Create branch `s06-api-days` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S06 (the contract), and docs/VISION.md §3, §4.1, §4.5, §6.2 and §10. First run the tests.

Brainstorm with §S06 as the spec. The design must cover: the contract schemas (show them); the route structure; how preferences are parsed and validated; how a day response is assembled (queries, selection rule, ordering, did-not-play rows); the test harness that seeds PGlite through the real ingestion code; and the test list mapped to the acceptance criteria.

Then plan and build, red/green; check Hono and zod APIs with context7. Prove each criterion with output (including the curl and the latency measurement), then tell me it's ready for /handoff.
```

### S07 — API: players, search, countries

**Goal:** the remaining v1 endpoints, CORS, and a typed client the app will use.

**In scope**
- `GET /v1/players/search` (diacritic-insensitive via `search_name`; prefix matches before substring matches; current players first), `GET /v1/players?ids=`, `GET /v1/players/{id}` (bio, nationality with its source, season stats, last 10 lines), `GET /v1/countries` (by sporting nationality).
- CORS with configurable allowed origins.
- A small typed API client (fetch + contract parse) the app will import, tested against the in-memory app.

**Out of scope:** app screens.

**Acceptance criteria**
1. Search: "porzingis", "PORZ", "merzlikins" and "girgen" find the right players; an empty query → 400; the limit is respected.
2. Player detail: season stats per kind; game log newest first, at most 10; nationality carries its source (Embiid: USA, `override`).
3. Countries: only countries with active players, with counts per league; Embiid counts for USA, not CMR.
4. CORS: an allowed origin gets the headers; others don't.
5. Typed client tests pass against the in-memory app.
6. `pnpm verify` green.

**You:** after the handoff, run `/run-skill-generator` once so the bundled `/run` and `/verify` skills know how to start the server. Re-run it after S08.

```text
Session S07 — API: players, search, countries (slice 3). Create branch `s07-api-players` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S07 (the contract), docs/VISION.md §4.3, §4.4 and §10, and the S06 routes for the established pattern (reuse `parseQuery`, `badRequest` and the `test/api-seed.ts` seed). First run the tests.

Brainstorm with §S07 as the spec. The design must cover: the contract additions; the search query and ranking (and how diacritics are handled); the player-detail assembly; CORS config; the typed client's shape and where it lives; and the test list mapped to the acceptance criteria.

Then plan and build, red/green. Prove each criterion with output, then tell me it's ready for /handoff.
```

---

## Slice 4 — App v1

### S08 — App shell, settings, screenshot tooling

**Goal:** the app's skeleton, preferences, Settings screen, and a way for Claude to *see* the UI.

**In scope**
- Expo Router layout: tabs Today, Search (placeholder until S12), Settings; light/dark theme tokens.
- API base URL from `EXPO_PUBLIC_API_URL`: `http://localhost:3001` for web, the computer's LAN address for a phone (on the phone, `localhost` is the phone itself). Document both in the README.
- TanStack Query for server state; preferences store (Zustand + persist on AsyncStorage; `version: 1`; defaults Latvia + NHL + NBA).
- Settings: league toggles (at least one on), countries from `/v1/countries` with search, About with the non-affiliation note.
- `pnpm screenshots`: Playwright against the web build at phone size, light and dark, saved to `apps/mobile/.screenshots/` (gitignored). My machine runs Arch, where Playwright's `--with-deps` installer doesn't work: install the browser without it, and allow pointing Playwright at a system Chromium through an env var if the bundled one won't launch. CI doesn't run screenshots.
- Friendly error and offline states; an error boundary.

**Out of scope:** Main page content (S09), search and favorites (S12), player and game pages (S13).

**You, in parallel (long lead time for S11a/S11b):** create the Google Play Console personal developer account and finish its identity verification, which can take days. Start collecting 15+ testers' Google-account email addresses — people who'd actually open the app, since Google also checks that testers used it.

**Acceptance criteria**
1. A fresh install defaults to Latvia + both leagues; preferences survive a web reload and an Android relaunch.
2. Preferences store logic is unit-tested (pure reducer-style functions).
3. `pnpm screenshots` produces PNGs; Claude looks at them and fixes visible layout problems (show before/after in the session).
4. Runs on Android (Expo Go, talking to the dev API over the LAN) and web without errors; API down → friendly error.
5. `pnpm verify` green.

```text
Session S08 — App shell, settings, screenshot tooling (slice 4). Create branch `s08-app-shell` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S08 (the contract), docs/VISION.md §4.2 and §4.6, and the typed API client from S07 (`packages/shared/src/client.ts`; `createApiClient(baseUrl, fetch)`, `baseUrl` without a trailing slash; the server's `CORS_ORIGINS` defaults to `http://localhost:8081`, so a web build on another origin needs it set). First run the tests.

Brainstorm with §S08 as the spec. The design must cover: the route/tab structure; the theme tokens; the preferences store shape and its pure update functions; the Settings screen layout (describe it); how `pnpm screenshots` starts what it needs and which screens/states it captures; and any new dependencies with justification.

Then plan and build: red/green for the store logic; build the screens (check Expo Router, TanStack Query and Zustand APIs with context7); then run `pnpm screenshots`, look at every image, and fix what looks wrong. Prove each criterion, then tell me it's ready for /handoff.
```

### S09 — Main page

**Goal:** the morning recap screen — the reason the app exists.

**In scope**
- Game-day stepper + "Latest"; data from `/v1/meta` and `/v1/days`.
- Game cards (all status variants), stat cards per kind, did-not-play rows, ordering, collapsed "Other games".
- Loading, empty, error and offline states; pull to refresh; local-time formatting; accessibility labels.
- Formatting helpers as pure, tested functions (TOI, SV%, shooting splits, status labels, local start time).
- Upcoming games (VISION §4.1, D-049): a game with no stored box score yet (scheduled, live, or final awaiting its box score; not postponed or cancelled) lists the shown players whose current team plays in it, as an `upcoming` row in `/v1/days` (contract + server change), and those games sort first, like games with lines. On a final game the row reads "Waiting for stats" (in the app and in `pnpm recap`). D-038's guard carries over: a player with a line in another game that day gets no `upcoming` row. The row comes from `gameDayRows` (D-038), so `pnpm recap` prints it too (`rowText` in `apps/server/src/recap.ts` becomes an exhaustive switch over the row kind, like `playerRow` and `rank`, so the compiler catches a missing kind). D-049 lists the existing tests whose expectations change.

**Out of scope:** navigation targets (player/game pages arrive in S13); anything team-based (v2).

**Acceptance criteria**
1. Formatting helpers unit-tested (e.g. `.933`, `18:32`, `Final/OT`, start time in an injected timezone).
2. Screenshots reviewed and fixed by Claude for: a busy night; a night with a goalie, a skater and an NBA player; DNP rows; an upcoming day with `upcoming` rows; an empty day; the error state; dark mode.
3. With default preferences, opening the app shows the latest game day (seeded or real data).
4. API tests for `upcoming` rows: a followed player whose current team plays a scheduled game gets one and the game sorts first; a live game and a final game without a stored box score give one too (`pnpm recap` prints the final one as "Waiting for stats"); a favorite from another country gets one; a hidden player, a player with no current team and a player with a line in another game that day don't; a final game keeps its line, DNP and "Not in lineup" rows; `pnpm recap` prints upcoming rows.
5. Works on web and Android.
6. `pnpm verify` green.

**You:** use it on your phone for a few real mornings (the NHL season will be running) and note anything that annoys you in the PROGRESS.md parking lot. Until launch that means Expo Go against your computer with `SCHEDULER_ENABLED=1 pnpm dev:server` running. After a sleep, its next tick catches up every unfinished game as long as some game started in the last 24 hours; otherwise (a break in the schedule, a reboot) start the dev server again, which catches up on startup. Only game days missing from the DB — more than a week off, since the schedule job stores a week ahead — need `pnpm job backfill --league <nhl|nba> --from … --to …`, with the dev server stopped first (it holds the PGlite lock).

```text
Session S09 — Main page (slice 4). Create branch `s09-main-page` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S09 (the contract), docs/VISION.md §2 and §4.1, docs/DECISIONS.md D-044 and D-049, the day view (`apps/server/src/api/day.ts`, `apps/server/src/game-day-rows.ts`), and the app shell from S08. First run the tests.

Brainstorm with §S09 as the spec. The design must cover: the `upcoming` row (contract shape, which statuses get it, ordering, how it goes through the selection rule) and its tests; the component breakdown (game card, stat card per kind, DNP row, upcoming row, stepper); data fetching and caching (query keys, refetch on focus and pull); exact text formats for every card and status; empty/error/offline designs (describe them); and the screenshot states you'll capture.

Then plan and build: red/green for the formatting helpers and the `upcoming` rows, then the UI. Run `pnpm screenshots`, look at each image, fix what's off, repeat until it looks right. Prove each criterion, then tell me it's ready for /handoff.
```

---

## Slice 5 — Favorites, player and game pages

### S12 — Search, favorites, hidden

**Goal:** find any player and star or hide him.

**In scope:** Search tab (debounced, 2+ characters, `/v1/players/search`); star/hide actions that keep favorites and hidden disjoint; Favorites and Hidden lists in Settings (via `/v1/players?ids=`); undo; the Main page refreshes when preferences change.

**Acceptance criteria**
1. Pure tests for preference actions: favoriting unhides; hiding unfavorites; toggles are idempotent; `version` preserved.
2. On a device: search "porzingis" → star → he appears on Main for a day he played, even with no countries followed.
3. Hiding a Latvian removes him from Main; unhiding brings him back.
4. Screenshots reviewed: results, empty search, both lists.
5. `pnpm verify` green.

```text
Session S12 — Search, favorites, hidden (slice 5). Create branch `s12-favorites` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S12 (the contract), docs/VISION.md §3 and §4.2–§4.3, and the preferences store from S08. First run the tests.

Brainstorm with §S12 as the spec. The design must cover: the preference actions and their tests; the Search screen and list designs (describe them); how Main reacts to preference changes; and the screenshot states.

Then plan and build: red/green for the preference logic, then the UI and screenshots. Prove each criterion, then tell me it's ready for /handoff.
```

### S13 — Player page + game page

**Goal:** the remaining v1 screens.

**In scope:** routes `/player/[id]` and `/game/[id]`; navigation from stat cards, game cards and search; player bio, season stats per kind, game log; game page with the period table and the full box score (VISION §4.5, D-049: every stored line of both teams plus shown players' "Not in lineup" rows, `/v1/games/{id}` contract + server change, shown players first within each team and marked, each group in `rank()` order; a game without a stored box score returns its upcoming rows instead); loading and error states; web deep links work on reload.

**Out of scope:** anything team-based (v2).

**Acceptance criteria**
1. Season-stats layout correct per kind (skater, goalie, basketball) — screenshots.
2. Game log: last 10, correct formatting; tapping a row opens that game.
3. Period table correct for regulation, OT and shootout hockey games and an OT basketball game.
4. Full box score: API tests over a fixture game return every stored line of both teams (DNP lines included) plus a shown player's "Not in lineup" row, with shown players first per team and marked, each group in `rank()` order; a game in a deselected league returns the full box score with nobody marked; a scheduled game returns its upcoming rows and no box score; screenshots of a hockey and a basketball box score.
5. Loading `/player/nhl-…` directly on web works.
6. `pnpm verify` green.

```text
Session S13 — Player page + game page (slice 5). Create branch `s13-player-game` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S13 (the contract), docs/VISION.md §4.4–§4.5 and §10, docs/DECISIONS.md D-044 and D-049, the API's player and game contracts, and `loadGame` in `apps/server/src/api/day.ts`. First run the tests.

Brainstorm with §S13 as the spec. The design must cover: routes and navigation; layouts per stat kind (describe them); the period table for each sport; the box-score contract, ordering and layout per sport (describe them); deep-link handling on web; and the screenshot states.

Then plan and build: build, screenshot, fix, repeat. Prove each criterion, then tell me it's ready for /handoff.
```

---

## Slice 6 — Ready to launch (local, no hosting bill)

Everything is finished and checked on your machine; nothing here starts a monthly bill (D-048). S10a sits here with its launch partners but runs right after S09 (Overview). Claude prepares configs, scripts, text and checklists; you do the account and console steps and paste results back.

### S10a — Hosting choice + upstream probe

**Goal:** know which host the backend will run on, and that both upstream APIs answer from it, before paying for anything monthly.

**In scope**
- A short hosting options memo in the session's design doc (an always-on small VPS with Docker Compose vs a PaaS with managed Postgres): monthly cost, effort, how each runs the scheduler, and whether its router or reverse proxy logs request query strings — and how to stop that (VISION §11) → you pick.
- An upstream probe script (`pnpm probe`, through the polite client): both APIs answer, normal latency, no block. You run it from a throwaway server or one-off job at the chosen provider, billed by the hour, and delete it afterwards — the cost is cents. S10b runs it again on the real host.

**Out of scope:** Dockerfile, deploy, alerting, rate limit (S10b).

**Acceptance criteria**
1. The memo compares the options on the points above; your pick is recorded in the design doc.
2. Probe output from the chosen provider shows both APIs reachable with normal latency (pasted by you); the throwaway server is deleted (you confirm).
3. `pnpm verify` green.

```text
Session S10a — Hosting choice + upstream probe (slice 6). Create branch `s10a-hosting-probe` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S10a (the contract) and §S10b (what the host must support), docs/VISION.md §6, §9 (etiquette), §11 and §12. First run the tests.

Brainstorm with §S10a as the spec. Start with the hosting options memo; current prices and free tiers change, so look them up. Then write the probe script as a brainstorming spike; I run it from the provider I tentatively pick and paste the output before confirming the choice, and the design keeps the script as an in-scope deliverable. Give me the exact steps to rent the throwaway server, run the probe and delete the server.

Then plan and build the repo work. Then tell me it's ready for /handoff.
```

### S14a — Web build as a home-screen app (local)

**Goal:** the web version is finished and checked locally — iPhone friends will add it to their home screen and PC users will open it in a browser once it goes online in S14b.

**In scope:** static web export by one command; web manifest (name, icons, theme color, standalone display); iOS home-screen meta tags and apple-touch-icon; the icon set (reuse S11a's artwork if it exists, else make the simple text-based icon here and S11a reuses it); SPA fallback so deep links survive reloads; an "Add to Home Screen" help page; static hosting options (Claude proposes — GitHub Pages is one candidate; you choose) and the deploy config for the chosen host, written but not switched on: a CI deploy workflow runs only when triggered by hand (no push trigger) until S14b.

**Out of scope:** going online (S14b); production `CORS_ORIGINS` (S10b).

**Acceptance criteria**
1. The static build is produced by one command and screenshot-checked.
2. Served locally as a production build: deep links work on reload; the manifest and icons load (show them).
3. Hosting choice recorded; the deploy config is ready for S14b and doesn't run on a push to `main`.
4. `pnpm verify` green.

**You:** open the local build in your phone's browser over the LAN and check that it looks right.

```text
Session S14a — Web build as a home-screen app, local (slice 6). Create branch `s14a-web-build` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S14a (the contract) and §S14b (what follows), docs/VISION.md §11, and the screenshot tooling from S08 (it already serves a web export with an index.html fallback). The dev server's `CORS_ORIGINS` defaults to `http://localhost:8081`, so a local build served on another origin needs it set. First run the tests.

Brainstorm with §S14a as the spec. The design must cover: static hosting options with trade-offs (wait for my choice); manifest and icon set; iOS meta tags; deep-link fallback locally and on the chosen host; how the build gets its API URL; and what S14b will have to switch on.

Then plan and build it, screenshot the built site, and wait for my phone check. Then tell me it's ready for /handoff.
```

---

## Slice 7 — Launch

The server bill starts with S10b. S10b and S14b put the API and the web app live; S16 then hardens what is public, S17 gives the app its final look, and S11 puts that finished app on Google Play's closed track (D-062). S18 lets Claude redesign it on its own before anyone is invited (D-074). You then add testers over time with nothing open (D-069); their 14 days are the last fixed wait before S15 and the public Play release.

### S10b — Deploy the backend

**Goal:** the API and scheduler running on an always-on host with Postgres, documented well enough to rebuild from scratch, and an alert reaches you when data goes stale.

**In scope**
- The host and provider chosen in S10a; S10a's probe run again from the production host before deploying.
- Dockerfile (multi-stage), production config via env, migrations on deploy, scheduler on, health check, log retention. Platform and proxy access logs record no query strings.
- Staleness alerting (VISION §10, §12): `/health/data` returns 503 when, during the season, the last successful `results` run is too old or the last few runs failed (propose the thresholds); a free external uptime monitor polls it and emails you. The host's health check keeps using `/health`, which stays green during upstream outages.
- A per-IP rate limit on the read API (at the reverse proxy or in the app), answering 429 in the error format.
- Production `CORS_ORIGINS`: required in production (see the S10b parking-lot note), set to the web origin chosen in S14a.
- `docs/DEPLOY.md`: deploy, rollback, rebuild from scratch (migrations, `roster`, the season-to-date `backfill`, then `season-stats`, with request count and duration — DECISIONS.md D-021), rotating secrets. The production API URL recorded in DEPLOY.md (S14b and S11b put it into their builds).

**Out of scope:** Android builds (S11a, S11b), web go-live (S14b).

**Acceptance criteria**
1. Probe output from the production host shows both APIs reachable (pasted by you).
2. `https://<api>/health` OK; `/v1/meta` fresh; after a few hours, `job_runs` shows scheduled runs.
3. No secrets in git (the reviewer checks); the server refuses to start in production without `CORS_ORIGINS`.
4. The rebuild from `docs/DEPLOY.md` performed once on the host (migrations, `roster`, the season-to-date `backfill`, then `season-stats`), with request count and duration recorded in DEPLOY.md.
5. `docs/DEPLOY.md` covers deploy, rollback, rebuild and secret rotation from zero; the reviewer walks through it against the repo.
6. A production access-log line for a `/v1/days` request shows no query string (pasted).
7. A forced staleness or failure makes `/health/data` return 503 and the monitor emails you (you confirm), while `/health` stays 200.
8. `/v1/days/{date}` p95 is under 150 ms server-side against a DB holding a full season — last season backfilled, locally or on the host (VISION §12; print the measurement and the row counts).
9. Lines arrive within ~15 minutes of a game going final (VISION §2): for one night's games, `boxscore_fetched_at` minus the start of the last `results` run that still saw the game not final is at most 15 minutes (show the query).
10. Requests over the rate limit get 429.
11. `pnpm verify` green.

```text
Session S10b — Deploy the backend (slice 7). Create branch `s10b-deploy` from the latest `main`.

Read docs/PROGRESS.md (including the parking-lot items marked S10b), docs/SESSIONS.md §S10b (the contract), S10a's design doc in docs/superpowers/specs/ (the hosting choice), docs/VISION.md §2, §6, §9 (etiquette), §11 and §12, and docs/DECISIONS.md D-021. First run the tests.

Brainstorm with §S10b as the spec. The design must cover: Dockerfile and runtime config; how migrations and the scheduler run in production; how access logs avoid query strings; the staleness rule for `/health` and the uptime monitor; the rate limit; the rebuild procedure; and the DEPLOY.md outline. Mark clearly which steps I must do in provider consoles and which you do in the repo.

Then plan and build the repo work. Console and host steps are mine: after the final review, hand me each as an exact checklist, one at a time, and wait for my results where criteria depend on them. Then tell me it's ready for /handoff.
```

### S14b — Web go-live

**Goal:** PC users open the web app in a browser; iPhone friends add it to their home screen.

**In scope:** switch on S14a's deploy config (its push trigger) with the production API URL; check the production API's `CORS_ORIGINS` (set in S10b) matches the live web origin; the help page reachable from the site. If you've bought a domain by then, the site goes there instead of `workers.dev` (DNS on Cloudflare, a Workers custom domain), and the web origin, deep links and home-screen install are re-checked on that address.

**Out of scope:** new features.

**Acceptance criteria**
1. Deployed URL works on desktop and iPhone Safari; added to the home screen it opens standalone with the right icon (you, or your iPhone friend).
2. Deep links work on reload on the host.
3. Production API accepts the web origin and rejects others.
4. `pnpm verify` green.

```text
Session S14b — Web go-live (slice 7). Create branch `s14b-web-live` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S14b (the contract), S14a's design doc in docs/superpowers/specs/, docs/VISION.md §11, and docs/DEPLOY.md. First run the tests.

Brainstorm with §S14b as the spec. The design must cover: the deploy steps for the host chosen in S14a; the production API URL in the web build; the CORS check; and the console steps I must do.

Then plan and build it, walk me through deployment, and wait for my phone test. Then tell me it's ready for /handoff.
```

### S16 — Security audit + fixes

**Goal:** everything we run — API and jobs, the Android and web app, Docker and the host, CI, accounts and the Claude Code setup — is checked for vulnerabilities and misconfiguration; what's found is fixed or consciously decided; and a short checklist lets future-you re-run the checks. The S11b Data safety answers then rest on checked facts.

**Before the session (prep, D-062):** Dependabot alerts and CodeQL default setup are on in GitHub (done 2026-10-28). Scanners: `sudo pacman -S gitleaks nmap` and `mise use -g trivy zizmor` (Omarchy's mirror lacked the trivy and zizmor packages that day). Plugin: `claude-security@claude-plugins-official` in the project settings. You: check `/usage` — the codebase scan is the heaviest step of any session so far.

**How the audit runs** (research 2026-10-28, D-062): scanners first, then Claude, then what no code scanner can see.
1. **Scanners** — repeatable and cheap; each finding still gets a human-readable verdict:
   - `pnpm audit` — known CVEs in all dependencies, dev ones included: build tools run in CI next to the repo secrets. The verdict says whether a finding ships or only builds.
   - `trivy fs --scanners vuln,secret,misconfig --skip-dirs '**/node_modules,apps/mobile/dist,apps/server/.data' --skip-files '**/.env' .` — skips installed packages, build output, the dev DB and local gitignored `.env` files; dependency CVEs from `pnpm-lock.yaml`, `Dockerfile` misconfiguration, secrets in the tree (Trivy has no Compose scanner: `deploy/compose.yaml` and the `Caddyfile` go through the manual checklist).
   - `gitleaks git --redact` — secrets anywhere in the git history, not only the current tree (a key deleted later is still in old commits of a public repo).
   - `zizmor .github/workflows` — workflow permissions, actions not pinned to a commit SHA, template injection, credential persistence.
   - `trivy image` on a local build of the API image (`docker build -t our-players-api:scan .`, same Dockerfile) — OS and Node CVEs in what runs on the host. Never run `deploy/deploy.sh` for a scan: it ships the image and rewrites the host's `API_TAG`.
   - GitHub's Dependabot alerts and CodeQL results (read with `gh api`).
2. **`/claude-security` → Scan codebase** (Anthropic's in-session Claude Security, plugin `claude-security`): maps the architecture, builds a threat model, hunts per component, and hands every candidate to independent verifiers told to disprove it, so the report stays short. Report in `CLAUDE-SECURITY-<timestamp>/` (gitignored by its own `.gitignore`; not committed). The code is ~10K lines, so effort `high` is affordable; it states its cost and asks once before starting; its hook cancels the scan if that question goes unanswered for 60 s, so stay at the keyboard. Scans are nondeterministic: a clean report says what was examined, not that nothing is there.
3. **Manual checklist** — config and live behavior the scanners don't reach. Live checks are read-only and only against our own hosts:
   - **API, live:** response headers (`curl -sI`), HSTS on `api.ourplayers.adveis.dev`, CORS for a foreign origin, 429 over the rate limit, error bodies without stack traces or SQL, odd or oversized query parameters, TLS versions.
   - **Web app, live:** security headers (Mozilla HTTP Observatory via its API; Cloudflare static assets take a `_headers` file: CSP, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`), what the bundle contains (only `EXPO_PUBLIC_*` values, source maps or not).
   - **Host over ssh** (commands shown first; read-only until a fix is approved): keys-only ssh and root login, the firewall from outside (`nmap` our own IP) and inside (`ufw`, Docker's published ports), unattended upgrades and a pending reboot, `.env` file permissions, Postgres not reachable from outside, log retention and the no-IP/no-query-string promise (VISION §10–§11, DEPLOY.md §1); `deploy/compose.yaml` and `deploy/Caddyfile` read line by line.
   - **Android config** (before S11a's first upload makes it permanent): no permission beyond `INTERNET`, `allowBackup`, no cleartext traffic in a release build, the `ourplayers://` deep links and route params (`player/[id]`, `game/[id]`) handled safely.
   - **Accounts and tokens:** the Cloudflare API token's scope, GitHub repository settings (Actions' default token permission read-only, approval for fork PRs), and 2FA on GitHub, Cloudflare (registrar of `adveis.dev`), Linode, Google Play and Expo (you confirm).
   - **Supply chain and tooling:** pnpm's `minimumReleaseAge` and install-script policy, third-party Claude Code plugins pinned to an immutable ref (a git tag can be moved), `.claude/settings.json` deny rules, and the tools CI runs outside the lockfile (`pnpm dlx wrangler@…` in `deploy-web.yml`, which holds `CLOUDFLARE_API_TOKEN`): advisories for that exact version.

**In scope**
- Running all three layers above; the design doc is the audit report: what ran (commands and summarized output), the manual checklist with evidence, and a findings table (ID, severity, where, found by, proposed decision: fix now / accept with reason / park).
- Fixing the findings you mark "fix now": code with red/green tests where the behavior is testable (headers, input limits, error bodies), config files in the repo, host changes over ssh with your OK, console changes as your checklist.
- `docs/SECURITY-CHECKS.md`: the scanner commands, the manual checklist, and when to re-run (before S11b and S15, after adding a dependency, monthly `pnpm audit`).
- Deploying the API fixes (`deploy/deploy.sh`) and repeating the live checks against production.

**Out of scope:** new features; load or DoS testing against production (one small shared host; the rate limit is checked with a few requests, not a flood); scanning or probing anything we don't own (NHL, ESPN, Cloudflare's or Linode's infrastructure); certificate pinning (no secrets travel, and pinning breaks on Let's Encrypt renewals); accounts, auth and encryption at rest (there are no accounts or personal data); the paid `claude-code-security-review` GitHub Action (needs a billed API key) and the `security-guidance` plugin (an LLM review on every turn; too much usage on Pro); the visual overhaul (S17).

**Acceptance criteria**
1. Every scanner in step 1 ran on the session's start commit; command and summarized result are in the design doc. No secret value is ever printed, pasted or committed — file, line and kind only.
2. A `claude-security` codebase scan ran; its severity counts and Coverage section are summarized in the design doc; the report folder is not committed.
3. Every manual-checklist item has evidence (command and output) or is marked "you confirm" and confirmed by you.
4. Every finding has a severity and a decision you agreed to; fixed ones name their commit, accepted ones their reason, parked ones a PROGRESS.md parking-lot line.
5. No Critical or High finding is left unfixed, unless the fix is outside the repo, the host and the consoles you can reach — then it's parked with a date.
6. After the fixes the scanners re-run without the fixed findings; the API is deployed from the session branch and the live checks repeated against production (pasted). Web-only fixes deploy on merge, so their live re-check, and redeploying the API from `main` after the merge, go to the briefing's Next.
7. `docs/SECURITY-CHECKS.md` written; the reviewer walks through it against the repo.
8. `pnpm verify` green.

**You:** confirm the 2FA and account items; approve each batch of ssh commands; decide each finding (about 1.5 h in total).

```text
Session S16 — Security audit + fixes (slice 7). Create branch `s16-security-audit` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S16 (the contract), docs/DEPLOY.md, docs/VISION.md §10–§12, docs/DECISIONS.md D-054, D-056, D-061 and D-062, and .claude/settings.json. First run the tests.

Brainstorm with §S16 as the spec; the audit itself is the recon. Run the scanners in §S16's order (show each command first; never print a secret value — file, line and kind only), then `/claude-security` scan codebase at high effort (tell me its cost estimate before it starts), then the manual checklist. ssh commands to the host are read-only and need my OK per batch; ask me for the server IP. Write the design doc as the audit report with a proposed decision for each finding, and wait for my decisions.

Then plan and build the fixes. After the final review, deploy the API with my OK, walk me through the host and console steps one at a time, and re-run the checks. Then tell me it's ready for /handoff.
```

### S17 — Visual overhaul

**Goal:** the app looks like a finished, professional product on Android and the web, with its own identity — palette, typeface, icon and splash — while it stays text-only (no logos, no player photos) and every behavior stays as it is.

**Before the session:** the plugins `frontend-design@claude-plugins-official` and `expo@claude-plugins-official` are in the project settings (2026-10-28). Optional (you): save 3–5 screenshots of apps whose look you like into `design-refs/` at the repo root (gitignored: screenshots of other apps don't go in a public repo). Sports apps are the obvious place to look, but anything whose feel you like counts; add `design-refs/notes.md` with one line per image on what you like about it (`fotmob-scores.png — compact score rows, team colors as thin bars`), which helps most.

**How** (research 2026-10-28, D-063):
- **Direction before code.** Taste comes from references and your pick, not from the model: without them, AI-made UI drifts toward the same generic defaults. In brainstorming, Claude shows 2–3 clearly different directions as clickable mockups (the visual companion) of Today and the player page, with real-looking data, in light and dark; you pick or mix.
- **Tokens first, then components, then screens.** The pick becomes a written token set in `theme.ts` — color roles for light and dark, one typeface and a type scale, spacing, radius, elevation, motion durations — reviewed against the `frontend-design` skill's list of generic tells before any code. Screens change through the shared components in `src/components/`, so the look stays consistent and no screen gets one-off styles.
- **Skills:** `frontend-design` (picks a committed direction, two-pass token review, anti-generic rules; written for the web, the principles carry over) and Expo's plugin (`expo-design-system` for tokens and shared components; from `expo-animation` only its should-it-animate reasoning — it implements with Reanimated, Gesture Handler and haptics, which this session doesn't add; `expo-native-ui` follows Apple's guidelines, so it's only background here — our targets are Android and web).
- **Screenshot loop with fresh eyes.** The approved mockups are saved as PNGs (Today and Player, light and dark) in `docs/superpowers/specs/s17-mockups/`, the reference for every review. After each screen task, `pnpm screenshots` (it always captures the whole set), and the task reviewer — not the implementer — compares that screen's shots with the mockups. The loop looks at about 10 key shots; the full set (~95 images, roughly 150K tokens of images) only in the final review.
- **The phone is the truth for Android.** Screenshots render through react-native-web; Android differs in font rendering, shadows (elevation) and text metrics, so you check on the phone (Expo Go) and at the largest system font size.

**In scope**
- The direction (mockups, your pick) and the token set, recorded in the design doc; the approved mockups saved as PNGs in `docs/superpowers/specs/s17-mockups/`.
- `theme.ts` rebuilt from the tokens, with the token objects in a module that doesn't import `react-native`, so a Vitest test can load them. A custom typeface loaded with `expo-font` (in the tree through `expo`; declared directly once imported) and a font package — both named in the plan for approval. A test checks that every text color role except `textDisabled` (disabled controls, exempt in WCAG) reaches 4.5:1 against the backgrounds it's used on, and `onAccent` on `accent`, in both schemes.
- One icon set for the tab bar (icons beside the text labels — Revisit for v2) and in-app glyphs (★, chevrons, back, expand); a new dependency (e.g. `@expo/vector-icons`) named for approval.
- Every screen and state in the new look: Today (day stepper, cards, DNP and "Not in lineup" rows, upcoming, Other games, banners), Search, Settings (lists, undo), Player, Game (the box score — Revisit for v2 "Game page visuals", including its two text tweaks: "–" instead of "0.0" for FG%/3P%/FT% at 0 GP, and no team abbreviation repeated under its own section heading), Install, and the loading, empty, error and offline states; headers and the tab bar.
- Restrained motion with a purpose (pressed states, expanding Other games, skeleton loading) with React Native's built-in `Animated`, respecting the system's reduce-motion setting (`AccessibilityInfo.isReduceMotionEnabled`).
- The brand: app icon, Android adaptive icon (foreground, background, monochrome), splash, favicon, web manifest icons and theme color — one source, `assets/icon.svg`, with the `icons` script extended to render the adaptive layers and the splash too (today it renders the web icons, favicon and `icon.png`) — in the app's palette (Revisit for v2 "One color scheme for the icon and the app"). `app.json` stops pointing at Expo's default adaptive icon, splash and colors, and drops `ios.icon` (no App Store); S11a uses these.
- On a wide browser window the content sits in a centered column of readable width instead of stretching.
- `pnpm screenshots` re-captured; a before/after pair for each screen in the design doc's closing section.

**Out of scope:** new features, screens or behavior; changed texts beyond labels the new layout needs; logos, team logos and player photos (VISION §4.6); team colors (they'd need data per team from the server — park for v2); server or API changes; moving styling to a UI library (NativeWind, Tamagui, Gluestack, Paper) — style stays in `useTheme()` tokens; a dedicated desktop layout (VISION §5); translations; Play Store graphics (S11b).

**Acceptance criteria**
1. The design doc records the mockups shown, your pick, the token set, and each new dependency with why; you approved it.
2. Components take every color, size, radius and duration from the theme (a grep for hex colors and numeric font sizes in `apps/mobile/src` outside the theme finds nothing new); the contrast test passes for both schemes.
3. The full `pnpm screenshots` set is re-captured, and every screen and state follows the chosen direction in light and dark (the final reviewer compares with the mockups).
4. Icon, adaptive icon, splash, favicon and manifest icons come from the new source; `app.json` no longer references Expo's defaults.
5. No behavior change: the existing tests and screenshot flows pass without edits to what they assert, except the game-page text tweaks in scope (the plan names each changed assertion, e.g. `player-page.test.ts`'s `'0.0'`).
6. On your Android phone (Expo Go), in light and dark and at the largest font size, and in a desktop browser, the app looks right and nothing is clipped (you).
7. `pnpm verify` green.

**You:** pick a direction from the mockups (~20 min); the phone and desktop check at the end; about 1.5 h in total. It's a large session: if the plan passes ~1,500 changed lines or the context ~200K tokens, stop after the tokens, components and brand tasks and finish the screens with the Resume template.

```text
Session S17 — Visual overhaul (slice 7). Create branch `s17-visual-overhaul` from the latest `main`.

Read docs/PROGRESS.md (including "Revisit for v2"), docs/SESSIONS.md §S17 (the contract), docs/VISION.md §4, docs/DECISIONS.md D-063, .claude/rules/mobile.md, apps/mobile/src/theme.ts and src/components/. Run `pnpm screenshots` and look at the light and dark shot of each screen. If design-refs/ has images, study them and their notes. First run the tests.

Brainstorm with §S17 as the spec, using the frontend-design skill and the Expo plugin's expo-design-system skill. Open the visual companion and show me 2–3 clearly different directions as mockups of Today (a hockey and a basketball card, a DNP row, an upcoming game, Other games) and the player page, light and dark; let me pick or mix. Then write the token set, review it against frontend-design's generic tells, and show it to me before writing the design doc. Name each new dependency and why.

Then plan and build it: tokens and shared components first, then screens, then the icon and splash. Save the approved mockups as PNGs in docs/superpowers/specs/s17-mockups/; after each screen task, the task reviewer compares that screen's screenshots with them. After the final review, walk me through the phone and desktop check. Then tell me it's ready for /handoff.
```

### S11 — Google Play closed test

**When:** after S17, so the first upload carries the final icon (Overview, D-062). The production API is live by then (S10b).

**Goal:** the finished app is ready for Google: its first build checked on your phone through internal testing, its store documents written, its security re-checked and all of it reviewed and merged. After the merge you submit it to the closed track with Claude's help. Once Google approves it you can add testers, on your own time, with no session or PR open (D-069).

**In scope**
- App identity per VISION §11, in `app.json`: name **Our Players**, package `dev.adveis.ourplayers` (D-070). Icon, adaptive icon and splash come from S17's brand source (`assets/icon.svg` and the `icons` script); check `app.json` points at them.
- `eas.json` profiles (development, preview, production), version codes (every upload needs a higher one), a production AAB build with the production `EXPO_PUBLIC_API_URL` (`https://api.ourplayers.adveis.dev`, DEPLOY.md §9).
- Check `docs/store/play-requirements.md` against Google's current rules, then meet them.
- Internal track first, because it has no review wait: create the app, fill in what the console requires before an internal release, create an email list with your own account and upload. This is the first native build, so check it on your phone (icon, adaptive icon, splash, fonts).
- Before uploading any AAB, check its merged permissions and target API (`docs/SECURITY-CHECKS.md` §4.4).
- `docs/SECURITY-CHECKS.md` re-run, everything its first table lists before the closed test: sections 2, 3 and 4; results in PROGRESS.md (VISION §12).
- Privacy policy: a page specific to this app, and a link to it inside the app (Settings → About). Google requires both. The URL must be settled before the build, because the app carries it.
- `docs/store/`: listing texts (with the non-affiliation note), Data safety answers, content-rating answers and the other required forms' answers, tester invitation message and a "keep testers opted in" plan. The repo is public, so no tester names or emails go in it.
- Play listing graphics per `docs/store/play-requirements.md`: 512 px icon, 1024×500 feature graphic, phone screenshots.
- Back up the EAS signing credentials outside the repo.
- `docs/store/release.md`: how to ship an update (build, version code, upload, roll out), how to submit to the closed track (the console checklist) and how to add a tester.

**Out of scope:** new features beyond the privacy link; recruiting testers, the 14-day requirement and production access (see "Between S11 and S15" and S15).

**Acceptance criteria**
1. A production AAB builds (you run the EAS build; Claude fixes config issues).
2. The uploaded AAB's package is `dev.adveis.ourplayers` — permanent from this upload on.
3. Installed from internal testing on your phone, it loads Today from the production API without crashing (run by you).
4. Signing credentials backed up (you confirm); `docs/store/release.md` written.
5. `docs/store/` complete, listing graphics ready; the privacy page is in the PR and the app links to its URL.
6. Security re-run (sections 2, 3 and 4), including the built-app check on the uploaded AAB; results in PROGRESS.md (run with you).
7. In-app About shows the non-affiliation note and the privacy link; no logos or player photos anywhere.
8. `pnpm verify` green.

**You:** check the internal-track install on your phone and time a warm open (VISION §2: under 2 s on a mid-range Android), noting the result in PROGRESS.md; do the host and console parts of the security re-run.

**After merging, you (with Claude, following `docs/store/release.md`):**
1. Check the privacy URL is live.
2. If the review changed the app, build a new AAB, repeat the §4.4 check and check it on your phone.
3. Complete the console's remaining forms and listing, create the closed-track tester list with your own account on it, and submit the release. No PR waits for Google's review.
4. Once it's approved, install it through the opt-in link and check that Today loads. From then on you can add people.
5. If Google rejects it, come back for a bug-fix session and ship the fix as `docs/store/release.md` says: new version code, new AAB, resubmit.

```text
Session S11 — Google Play closed test (slice 7). Create branch `s11-closed-test` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S11 (the contract) and "Between S11 and S15" (what follows), docs/store/play-requirements.md, docs/VISION.md §4.6 and §11, and docs/DEPLOY.md. First run the tests.

Brainstorm with §S11 as the spec. The design must cover: whether docs/store/play-requirements.md still matches Google's current rules; confirmation that app.json matches the app identity in VISION §11; eas.json profiles and versioning; whether S17's icon, adaptive icon and splash meet Play's asset requirements; which Play Console forms the internal track and the closed track each require; the docs/store/ files with draft contents; where the privacy page is hosted and its URL, and the in-app link; how the listing graphics are produced; credential backup; and the step-by-step console checklist (EAS and the internal track in this session, the closed track after the merge). Keep the Data safety answers strictly truthful to how the app and API behave — check the code and the host's log configuration (VISION §11).

Then plan and do the repo work; after the final review, walk me through the phone check, the host and console parts of the security re-run, and the internal-track console steps, one at a time, waiting for my confirmation. Then tell me it's ready for /handoff. After I've merged, walk me through "After merging" the same way.
```

### S18 — Design loop (Claude's own redesign)

**When:** after the closed track is approved and before you recruit testers, so testers meet the look you keep. Optional: if you don't like the result, the PR closes and S17's look stays.

**Goal:** see how far Claude gets with the app's design and UX when it decides for itself. It works in rounds: a fresh critic finds what to improve, an implementer changes it, and the loop repeats until the critic finds nothing that matters. Then you decide on the phone whether it ships as the next Play release.

**Before the session (you):**
- Playwright MCP is in the project (`.mcp.json`, pinned, runs your `/usr/bin/chromium` headless). That path is Arch's: on another machine change `--executable-path`, or replace it with `--browser chromium` and run `npx -y @playwright/mcp@0.0.86 install-browser chromium` once (Playwright's own Chromium, the revision this MCP bundles). On the first start Claude Code may ask you to approve it; run `/mcp` and check that `playwright` shows as connected.
- Optional, paid: Mobbin's MCP gives the critic real app screens to compare against. It needs Pro (no monthly plan: $45 a quarter, 50% off for students; payments aren't refunded, so cancel right after buying and it simply runs out after 3 months). Then: `claude mcp add mobbin --scope user --transport http https://api.mobbin.com/mcp`, then `/mcp` → mobbin → Authenticate. The loop works without it.
- Type `/ponytail lite` as the session's first message, before the prompt: the level is set only that way, and every helper agent inherits it (at `full` they'd be told to skip anything nobody asked for).
- Optional: images in `design-refs/` (S17) are fair game for the critic, but nothing there is required. The point is Claude's own taste.
- Check `/config` shows **Continue automatically at usage limit** on (default for a claude.ai subscription since about v2.1.234; set only in user settings, never the project's). Start the session so the laptop can't sleep: `systemd-inhibit --what=sleep:idle:handle-lid-switch --why="S18 design loop" claude` (`handle-lid-switch` matters: by default logind suspends on a closed lid despite a plain sleep inhibitor). Sleep longer than 30 minutes across a reset stops the auto-continue (D-075).
- The project settings allow the Playwright tools that can't write files and Mobbin's three search tools, and deny Playwright's code-run and file tools and Mobbin's save, comment and collection tools (D-075). The Playwright tools that can save a file (`take_screenshot`, `snapshot`, `evaluate`, `find`, `console_messages`, `network_requests`) are left to auto mode, which sees the file name. For the run only, create `.claude/settings.local.json` (gitignored) with `{ "permissions": { "allow": ["Bash(npx expo install *)", "Bash(git revert *)"] } }`, and delete it after S18: other sessions must ask before adding a dependency (CLAUDE.md).

**How it differs from other sessions (D-074, this session only):**
- **Claude decides.** No direction pick, no design-doc approval, no plan file. D-063's "taste comes from the owner's pick" is lifted. Ponytail runs at `lite`: improvements are the goal, though each change still uses the existing components and tokens rather than duplicating them.
- **Anything about the app's look and use may change:** palette, typeface, icons, layout, what each screen shows and in what order, wording (English), navigation, interactions, gestures, haptics, motion, the icon and splash, and new screens built only from data the `/v1` API already returns. A new preference is allowed only with a `version` bump and a migration of stored preferences, plus its test.
- **New libraries without asking**, if they ship in Expo Go for the installed SDK (for example `react-native-reanimated`, `react-native-gesture-handler`, `expo-haptics`, `react-native-svg`, `expo-linear-gradient`, `expo-blur`, a font package), installed with `npx expo install` and working on web too (or with a web fallback); each is named in the round log with why, and with any Android permission it adds (e.g. `expo-haptics` adds `VIBRATE`), so the permission check at release expects it. A library outside Expo Go is skipped and parked in the log; the loop doesn't wait.
- **Tests may follow a changed UI.** A test that pins UI behavior a round deliberately changed may be updated in that round's commit, named in the round log with the reason. The same goes for `apps/mobile/scripts/screenshots.ts`, whose flows find screens by their wording: a round that rewords or moves something updates the script's selectors in the same commit and keeps every screen's file name, so before and after still match. Never to get green over a bug, never deleting coverage of pure logic, and nothing under `apps/server` or `packages/shared` changes.

**Fixed rules (stay as they are):** no logos or player photos (VISION §4.6; static team colors are fine, kept in `tokens.ts`, with their text pairs added to `tokens.test.ts`'s contrast check in both schemes); no server, API, shared-package or data changes; Android and web from one codebase; the contrast test, font scaling, screen-reader labels, reduce motion; English only; every color, size, radius and duration through the theme tokens (S17's grep, extended for animation libraries, must print nothing: `grep -rnE "#[0-9A-Fa-f]{3,8}\b|fontSize: *[0-9]|fontWeight|borderRadius: *[0-9]|duration: *[0-9]|opacity: *0\.|rgba?\(|\.(duration|delay)\( *[0-9]|withDelay\( *[0-9]|(damping|stiffness|mass): *[0-9]" apps/mobile/src | grep -v "src/tokens.ts"`; named colors like `'white'` aren't caught, so the final reviewer checks for them by eye); `pnpm verify` green after every round; one branch, one PR.

**The loop**
- **Round 0 (setup):** save the current light and dark shots of about 10 key screens to `docs/superpowers/specs/s18-shots/before/`. Add a way to keep the seeded web build and API running for Playwright (e.g. `pnpm screenshots --serve`). Start the round log `docs/superpowers/specs/<session date>-s18-design-loop.md`. Ask a `design-critic` and a `design-judge` to list the tools they can call (no files, no browser): anything beyond their `tools:` lines (D-075) means the restriction doesn't hold in this session, so stop before round 1 and say so.
- **Polish rounds:** `pnpm screenshots`, then a fresh `design-critic` agent (mode **direction** in round 1, **critique** after that). Its findings and verdict go in the round log. After every critic the controller runs `git status --porcelain`: anything listed was written by the critic (a Playwright `filename` outside `.playwright-mcp/`), so it puts those paths back (`git restore` for tracked files, deletes new ones) and logs it before the implementer starts. A fresh implementer (model opus) takes every major and medium finding and the polish it judges worth doing, records what it skipped and why, runs `pnpm verify` and the token grep, and makes one commit per round (`style(s18): round <n> — <summary>`). The controller records the commit and the outcome in the log. Round 1 may throw away S17's direction; if it does, it may take several commits.
- **Full-set rounds:** every fifth round and every round after one with no major or medium findings, the critics look at every screenshot, not the usual sample. The set (~95 images) is too big for one context, so two fresh critics split it, one every light image (`light-*.png`) and one every dark image (`dark-*.png`), run one after the other because all subagents share one Playwright browser; the controller merges their findings into one list (a finding both report counts once, at the higher severity).
- **Breakthrough rounds:** once two polish rounds in a row have no major or medium findings (the second a full set), polishing has converged. A fresh critic in **breakthrough** mode then proposes the single change that would improve the app most and that shows in the compared shots (layout, hierarchy, density, a new screen or state; interaction and motion ideas belong in polish rounds, where the critic tries them live), through a lens no earlier breakthrough used (a first-time user, a 5-second glance over coffee, one-handed use, the busiest night, the largest font, dark mode at night, the best sports apps on Mobbin if connected, …; the log lists the lenses used). The implementer builds it as one commit. Two fresh `design-judge` agents (`.claude/agents/design-judge.md`, tools `Read` and `Glob` only, so they can't run git or open the live app; `.git/`, the round log and `.screenshots/` are off limits by instruction) judge it blind, once in each order, because AI judges often flip their verdict when the order changes: before building, the controller runs `pnpm screenshots` on the current HEAD (the last polish round committed after its shots were taken) and copies the key shots aside; after the build and a fresh `pnpm screenshots` it puts the two sets in `.superpowers/s18/round-<n>/1/A` and `/1/B` by a coin flip (`shuf -n1 -e before-is-A before-is-B`), and the same sets swapped in `/2/A` and `/2/B`, then runs `touch` on every file in `round-<n>/` so file times and listing order don't show which set is older. Each judge gets one pair of paths and nothing else and answers A, B or tie with reasons; the controller writes the coin flip in the log only after both verdicts. The new version wins only if both judges pick it; anything else (a loss, a tie, or the judges split) counts as not a win. If it wins, it stays and polish rounds run again until clean; otherwise the commit is reverted (`git revert`) and logged as tried, with both verdicts. A reverted breakthrough doesn't count as a change for the no-churn rule.
- **No churn:** the log names each design element a round changes (e.g. `today.card.score-size`). An element changed in either of the last two rounds isn't changed again unless the finding names a new reason, and an element set back to an earlier state is frozen for the rest of the loop.
- **Stop:** when three breakthrough attempts in a row aren't won (a win resets the count), or when you press Esc. A cap of 40 polish and breakthrough rounds (round 0 and judge runs don't count) only stops an endless loop.
- **Unattended:** the loop never waits for you. When the session limit hits, Claude Code waits for the reset and continues, as long as the terminal stays open and the laptop awake (the `systemd-inhibit` start above). It doesn't wait for a reset more than 24 hours away (the weekly limit), and it gives up after repeated limit hits; then the loop simply stops, and you type `continue` when you're back: the round log has the state. When the context fills, it compacts and continues from the round log, which holds everything a fresh context needs. The settings above allow the loop's own commands, so no permission prompt stalls a night run.
- **After the loop:** the project `reviewer` agent on the whole branch (rules above, tests honest, accessibility, no server changes); fixes for its Critical and Important findings; a full `pnpm screenshots`; `docs/superpowers/specs/s18-shots/after/` with the same screens as `before/`; the store screenshots and graphics regenerated (`pnpm screenshots --store`, `store-graphics`), so a keep can ship right away.

**Out of scope:** server, API, `packages/shared` and database changes; data the API doesn't return; logos and player photos; libraries outside Expo Go or a custom dev build; translations; the Play release itself (after the merge, `docs/store/release.md`).

**Acceptance criteria**
1. The round log records the direction brief, every round's findings with severity, what was done or skipped and why, each new library and why, each test changed and why, and the stop reason.
2. The loop stopped by its rule (three breakthrough attempts in a row weren't won in both blind comparisons), at the 40-round cap, or you stopped it; every breakthrough's lens, both judges' verdicts, the coin flip and keep or revert are in the log.
3. Fixed rules hold: `git diff main -- apps/server packages/shared` is empty, §S18's extended token grep prints nothing, the contrast test passes in both schemes, and the reviewer found no Critical issue left.
4. `before/` and `after/` hold the same screens in light and dark; the store screenshots and graphics are regenerated.
5. On your Android phone (Expo Go), in light and dark and at the largest font size, and in a desktop browser, nothing is clipped or broken (you).
6. You decide: keep (merge, then ship it to the closed track with `docs/store/release.md` → Ship an update, and upload the new icon, feature graphic and screenshots per `docs/store/listing.md`), keep some rounds (up to a round, or named rounds: Claude reverts the others with `git revert`, says if one doesn't revert cleanly, and redoes the after-loop captures and `pnpm verify` on the result), or drop (close the PR).
7. `pnpm verify` green.

**You:** the Playwright check (5 min), then the phone and desktop check and your decision at the end. The rounds run without you: start Claude Code under `systemd-inhibit` (Before the session), switch to auto mode (`Shift+Tab`) before pasting the prompt and leave it; expect a long run that pauses at usage limits and resumes by itself.

```text
Session S18 — Design loop. Create branch `s18-design-loop` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md §S18 (the contract: where it differs from CLAUDE.md, it wins for this session), docs/DECISIONS.md D-074 and D-075, docs/VISION.md §1–§4, .claude/rules/mobile.md, .claude/agents/design-critic.md and design-judge.md, apps/mobile/src/tokens.ts, theme.ts and src/components/. Check that the Playwright MCP answers (and Mobbin, if connected). First run the tests.

Skip brainstorming and planning: §S18 is the design. Do round 0, then run the loop as §S18 describes: polish rounds, then breakthrough rounds with the two blind comparisons, the no-churn rule, one commit per round, the round log updated each time. I'm not watching: never wait for me and don't ask me about design choices; you decide, and the critic's findings and the log are the record. Pause only for destructive or outside-the-branch actions. When the loop stops, run the final review and the after-loop steps, then walk me through the phone and desktop check and my decision. Then tell me it's ready for /handoff.
```

### Between S11 and S15 — testers (no session)

Nothing is open during this stretch, and it can take as long as it takes. Google's exact rules are in `docs/store/play-requirements.md`.

- Add people as you meet them: their Google-account email in the Play Console's tester list, then send them the opt-in link (`docs/store/release.md`).
- Google needs **12+ testers opted in continuously for 14 days**, counted per tester. The earliest finish is 14 days after the twelfth tester who stays has joined, and someone who opts out before their 14 days doesn't count. Aim for 15 as a buffer, and keep everyone opted in until S15 is done.
- Encourage people to use all of the app. Google sets no minimum, but it asks about usage, and too little can mean more testing.
- Keep a private note outside the repo: the date Google approved the release, when each person joined, and any feedback they gave. S15's production-access answers need it.
- Found a bug? Come back for a normal bug-fix session; `docs/store/release.md` covers shipping the update to testers.
- Requirement met: come back and start S15.

### S15 — Production access + runbook

**When:** you start it once 12+ testers have been opted in for 14 continuous days, however long that takes after S11.

**Goal:** the production-access answers and the runbook are ready and merged. After the merge you apply and, once approved, release the app publicly, with no PR waiting for Google (the same split as S11, D-069).

**In scope**
- Draft the production-access answers (`docs/store/production-access.md`) from your private tester notes, with no tester names or emails (the repo is public).
- Fix tester-reported issues first, each in its own bug-fix session (template below).
- Check `docs/store/play-requirements.md` against Google's current rules.
- `docs/SECURITY-CHECKS.md` re-run before the production release; results in PROGRESS.md (VISION §12).
- `docs/RUNBOOK.md`: upstream breakage (detect via the staleness alert and `job_runs` → record a fresh fixture → red test → fix the adapter), season rollover, adding a nationality override, adding a league (checklist), switching NHL to the ESPN backup.

**Acceptance criteria**
1. Answers saved in `docs/store/production-access.md`.
2. `RUNBOOK.md` covers the five scenarios.
3. Security re-run results in PROGRESS.md (run with you).
4. `pnpm verify` green.

**After merging, you (with Claude):** submit the application; Google says review usually takes seven days or less. If it asks for more testing, carry on as in "Between S11 and S15". Once it's approved, release to production. Afterwards, one more `/walkthrough the whole system end to end` for yourself.

```text
Session S15 — Production access + runbook (slice 7). Create branch `s15-launch` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSION-RULES.md, docs/SESSIONS.md §S15 (the contract), docs/VISION.md §11, and docs/store/. First run the tests.

Brainstorm with §S15 as the spec. The design must cover: the production-access answers based on our real closed test (ask me for tester feedback and numbers); the RUNBOOK.md outline per scenario, grounded in how the code actually works (cite files).

Then plan and write them. Then tell me it's ready for /handoff. After I've merged, walk me through the application and release steps.
```

---

## Slice 8: Teams and standings

S19 is one design in two pull requests: data first, then screens. It doesn't wait for S15. The design is `docs/superpowers/specs/2026-12-23-s19-teams-standings.md`; both sessions follow it.

**Out of scope (both sessions)**
- Following teams, team search, team preferences
- A full-season schedule; standings for a past date
- Team stats that need another source (power play %, and so on); clinched/eliminated marks; injuries
- Records in Other games; place on Today
- Other standings views (division, whole league)
- Logos; any redesign

### S19a: Teams and standings, data and API

**Goal:** the API can say how good each team was before a game, how the standings look, and who is on a team.

**In scope:** standings adapters for both leagues with fixtures; the `standings` table and the two new `games` columns; the `standings` job, its schedule and its health rule; records for past games in `backfill`; `/v1/standings/{league}`, `/v1/teams/{teamId}` and the new fields on days, games and players; docs (VISION, DEPLOY, `docs/sources/`).

**Acceptance criteria**
1. Mapper tests over newly recorded fixtures assert hand-read values for one NHL and one NBA team, including a wild-card team; an off-season or preseason answer stores nothing.
2. Running `standings` twice changes nothing the second time. A scheduled game gets both records; once its start has passed, a later run with new standings leaves them unchanged. After an empty answer, a scheduled playoff game still gets the stored record.
3. `decide` tests: runs when never run, daily, after a final and within 30 minutes of it; not otherwise.
4. `backfill` over a fixture day gives an NHL game the records and places of the day before, and an NBA win and loss each the record without that game. Preseason games get none, a team's first game gets 0-0 (0-0-0 in the NHL) without a place, and a rerun keeps an NBA place already stored.
5. `/v1/standings/{league}` and `/v1/teams/{teamId}` pass their contract schemas over seeded data; the roster marks shown players through `selection.ts`; an unknown team is a 404. Days, games and players carry the new fields.
6. `/v1/days/{date}` stays under 150 ms p95 (`pnpm latency`).
7. Typecheck, lint and all tests are green.
8. *(run by you, after the merge)* Deploy, run the season backfill, and compare three teams and one old game with nhl.com and espn.com.

**You:** criterion 8, after the merge.

### S19b: Teams and standings, screens

**When:** after S19a is deployed and its season backfill has run.

**Goal:** see both teams' records at a glance, and reach a team or the playoff race in a tap.

**In scope:** `/standings` and `/team/[id]`; the Standings icon on Today; records on your players' cards and Tonight; records, places and team links on the game page; the team link on the player page; the screenshot seed and states.

**Acceptance criteria**
1. Screenshots in light and dark: standings for both leagues, a team page for both leagues, Today with records on a one-sided card, a two-sided card and Tonight, and the game page with records and places.
2. The NHL playoff line sits after the 2nd wild card, the NBA lines after 6th and 10th (unit tests on the grouping).
3. Team links work from the game page, the player page, standings and a deep link on web; the place on a team page opens standings on its conference with the team highlighted.
4. A game without a record shows no record line; loading, error, offline and not-found states are screenshotted.
5. Nothing is clipped at 320 dp or at the largest font.
6. Typecheck, lint and all tests are green.
7. *(run by you)* Check on your phone.

**You:** criterion 7, before the merge.

```text
Session S19b: team and standings screens. Create branch `s19b-team-screens` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSION-RULES.md, docs/SESSIONS.md §S19b (the contract), docs/superpowers/specs/2026-12-23-s19-teams-standings.md (the approved design: skip brainstorming unless you find a real gap), docs/app-notes.md, .claude/rules/mobile.md and docs/DECISIONS.md D-076 and D-078. First run the tests.

Write the plan and wait for my approval, then build: build, screenshot, fix, repeat. Prove each criterion, walk me through the phone check, then tell me it's ready for /handoff.
```

---

## Templates

**Size.** Templates skip the design doc and plan file (CLAUDE.md → Workflow). Small change is brainstorming's "quick, clear task": Claude just does it. The others are its "small change" size: the change is agreed in chat first.

**Branches.** A template that changes code runs on its own branch: start the prompt with "Create branch `fix-<slug>` from the latest `main`." — `/handoff` then opens a pull request for it. Review fixes are the exception: they go on the PR's existing branch.

**Review fixes** (after `/code-review` commented on a PR):
```text
Address the /code-review comments on PR #<number> (branch `<branch>`; switch to it if needed).

Read docs/PROGRESS.md and the PR's review comments (`gh pr view <number> --comments`, `gh api repos/{owner}/{repo}/pulls/<number>/comments`). Use superpowers:receiving-code-review. My decisions:
- <comment or file:line>: accept
- <comment or file:line>: reject — <why>
- <comment or file:line>: defer
<one line per finding>

For each accepted finding: the smallest fix plus the test that proves it, red/green. Leave rejected findings alone and reply on their comment with my reason; move deferred ones to the PROGRESS.md parking lot. When `pnpm verify` is green, tell me it's ready for /handoff.
```

**Bug fix:**
```text
Bug: <symptom in one sentence>.
Where/when: <screen, game day, player, request URL, log line, screenshot>.
Expected: <what should happen>.

Create branch `fix-<slug>` from the latest `main`. First run the tests. Use superpowers:systematic-debugging to find the root cause, then show me: a failing test that reproduces the bug, the fix, and what else might be affected. Fix the cause, not the symptom. After I approve: red/green, then tell me it's ready for /handoff.
```

**Upstream API changed** (local — cloud sessions can't reach the upstream APIs):
```text
The <nhl|espn-nba> adapter broke. Evidence: <job_runs error / failing endpoint / log line>.

Create branch `fix-<source>-<slug>` from the latest `main`. First run the tests. Record a fresh fixture for the failing endpoint with `pnpm fixtures:record … --as <id>-<YYYY-MM-DD>` and show me how its shape differs from the existing fixture. Keep the old fixture; the new one becomes an extra test case. Propose the adapter change and wait for my OK. Then red/green, and tell me it's ready for /handoff.
```

**Small change** (no brainstorm or plan):
```text
Small change: <one sentence>. Create branch `chore-<slug>` from the latest `main`, skip brainstorming and planning, run the affected tests and `pnpm verify`, then tell me it's ready for /handoff.
```

**Resume an interrupted session:**
```text
Continue session S<nn> on branch `<branch>`. Read docs/PROGRESS.md, docs/SESSION-RULES.md, `git status` and `git log --oneline -10`. Re-invoke superpowers:subagent-driven-development on docs/superpowers/plans/<plan file>; it resumes from its ledger under .superpowers/sdd/. Before dispatching anything, tell me where we stand against the plan and each acceptance criterion in §S<nn>.
```

**Explore an idea** (no code changes):
```text
I'm considering <idea>. Don't change code. Use superpowers:brainstorming to interview me — technical approach, UX, edge cases, trade-offs; skip obvious questions. Instead of a design doc, draft a new session section for docs/SESSIONS.md (goal, in scope, out of scope, acceptance criteria, prompt) for me to review.
```

**Docs review** (fresh session at high effort, in plan mode — `Shift+Tab` before pasting — after you or Claude change VISION.md, SESSIONS.md or the Claude Code setup substantially):
```text
Review the docs changed since <commit or "the last docs review">: <files>. You haven't seen how they were written. Don't change files yet. Present findings as the plan, in a table: ID, severity, file and section, issue, suggested edit. Look for contradictions with the rest of docs/, CLAUDE.md and the installed plugins' behavior, gaps, ambiguous instructions, scope creep, and acceptance criteria that can't be checked. Skip style nits. I'll reply with a decision for each finding; then apply the accepted ones and tell me it's ready for /handoff.
```
