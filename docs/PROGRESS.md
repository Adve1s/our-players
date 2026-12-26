# Progress

Read this first in every session. **Current state** is rewritten at each `/handoff`; the sections below it are append-only.

## Current state
- **Last session:** the app reduced by two models (PR #59, `reduce-mobile`, D-096): a smaller bundle, faster tests, the same look; it reaches phones with the next app update. Before it: a second look at the server (PR #58, D-095).
- **Waits for a deploy:** D-095, with migration `0005` (one index; the image now live runs on it too, so a rollback works).
- **Permissions:** pick Auto in T3 Code's permission selector; the project sets no mode. What still asks is under `ask` in `.claude/settings.json`.
- **Next:** nothing is open. S15 (`docs/SESSIONS.md`) starts once 12+ testers have been opted in for 14 days. Until then only bug fixes and small changes, on the templates in `docs/SESSIONS.md`.
- **What works:** the full v1 app on Android and web, with S18's design (D-076), the calmer Today (D-078), team and standings screens (D-082 to D-084), the playoffs (D-087 to D-090) and the polished look (D-091; the redesign branches aren't merged). The production API sits behind the host's own Caddy (`/opt/server`).
- **Production** runs `b4bf49f` since 2026-12-25 20:59 UTC: everything in `main` up to PR #55, migrations included (`0004` came with PR #54 the same day). `/health/data` ok. Rollback image: `5d3c20a`. TalkBack is built but not checked by hand (the owner's choice).
- **Early April 2027:** check the real playoff schedule (`docs/DEPLOY.md`, end of section 7).
- **Host:** monthly maintenance (`docs/SECURITY-CHECKS.md` section 6) next due late January. The TLS certificate renewed itself on 2026-12-24, the first time since Caddy moved (now until 2027-03-24). To check: apt held back kernel 6.8.0-163. The other projects on the host need memory limits of their own.
- **Google Play:** 1.2.0 (versionCode 7) went for review on the closed track on 2026-12-12. If the review flags anything, fix it and ship as in `docs/store/release.md` → Ship an update. The next app update waits for the owner's go, so phones keep 1.2.0 and the API must keep working with it. S15 follows once 12+ testers have been opted in for 14 days.
- **How to try it:** on the phone against production: `EXPO_PUBLIC_API_URL=https://api.ourplayers.adveis.dev pnpm dev:mobile --clear` (`--tunnel` if phone and laptop aren't on the same Wi-Fi; if the app says "Couldn't refresh", close Expo Go fully and scan the QR again). Web dev can't use production (CORS). Seeded web: `PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium pnpm screenshots --serve`, then http://localhost:8091 (clock 2026-03-24; `/?date=2026-01-17`, `/?date=2026-03-23`, `/player/nhl-8475810`).
- **Worth checking on a real phone:** the app starts at all since D-096 (its new Metro config has only run on web), and reduced motion switched on and off with the app open; Today and one game page against the new API; Home beside Android's own Back arrow, also on Settings and a player page; dots during a fast drag of the dock; the swipe near the screen edge; pull-to-refresh; bottom insets; a light ↔ dark switch with the app open; at the largest font Tonight's "+N" line, a day when someone sat out and a player's Last game card.
- On the laptop run the full tests with `--maxWorkers=2` (Known issues).
- **Where the notes are:** the app `docs/app-notes.md` · production `docs/DEPLOY.md` · Play Store `docs/store/release.md` · security `docs/SECURITY-CHECKS.md`.

## Known issues
- `pnpm verify` on the owner's laptop (7.5 GB RAM) swapped with Vitest's default workers (S10b); use `pnpm typecheck && pnpm lint && pnpm test --maxWorkers=2`. Since `reduce-server` that takes about a minute and the server tests peak near 2.5 GB, so nothing has to run in parts any more.
- NBA opening week: ESPN's table with teams that haven't played yet couldn't be observed. The `standings` job may fail loudly and the NBA table stay out of date until the mapper is fixed (D-081).

## Revisit for v2
Owner topics to look at once v1 (S00–S15) is done, when planning v2 changes. Only things no v1 session already changes.
- ~~**Tab bar: text labels only, no icons** (S08). Icons would need `@expo/vector-icons` or similar.~~ Planned in S17.
- **Settings countries list** (S08; order changed in S17): ticked countries first, then alphabetical by English name (owner, 2026-11-02), in a box that scrolls; substring search on code and shortest English name only; no flags.
- **Default when stored preferences are missing or invalid** (S08): falls back to Latvia + NHL + NBA, no favorites or hidden.
- **Everything team-based** (owner, 2026-10-20): team tabs, teams in search, following a team. Team pages and standings came with S19a and S19b.
- **Schedule horizon** (owner, 2026-10-20): the schedule job stores about a week ahead; looking further forward would need more.
- **Infinite calendar days** (owner, S17 phone check, 2026-11-02): Today's day strip shows 14 days either side of the shown day; a future day past the stored schedule says "No games on … yet. The schedule is loaded about a week ahead." Reconsider an endless strip, together with the schedule horizon above (e.g. store the whole season's schedule, or fetch further ahead on demand).
- **Offline after a restart** (owner, S09 brainstorming, 2026-10-20): server data lives only in memory, so an app started offline (e.g. Android killed it overnight) shows the error, not the planned games. Option: persist loaded days on the device (`@tanstack/query-async-storage-persister` + `@tanstack/react-query-persist-client`), optionally prefetch the next game day.
- ~~**Game page visuals**~~ planned in S17, including the "–" at 0 GP and the repeated abbreviation (owner, S13 handoff, 2026-10-22): reconsider how the game page looks. v1 shows the box score as Today's card text (one row per player, your players first with an accent bar); each row repeats the team abbreviation its section is headed with, and a basketball player with 0 games played shows FG%/3P%/FT% as "0.0" on the player page (both kept for v1, owner). Options: a stats table per sport, dropping the repeated abbreviation, "–" at 0 GP.
- **Languages** (owner, S09, 2026-10-21): v1 is English-only — day labels and the "Sat 04:00" weekday use fixed English names; only the 12/24 h clock follows the phone. Translating the app (and following the phone's language) is a v2 idea.
- ~~**One color scheme for the icon and the app**~~ planned in S17 (owner, S14a phone check, 2026-10-23): v1's icon is neutral on purpose (white "OP" on charcoal, `assets/icon.svg`), but it looks weak on the owner's wallpaper. An orange → pink-red sunrise stood out but didn't match the grey/white app with its blue accent; a night sky with a rising sun tied in better but blended into a dark wallpaper. Options: bring an icon color into the app's accent, or design the icon and the theme together.

## Parking lot
Ideas that came up but are out of scope for now.
- `reduce-mobile`: Ionicons ships its whole font and name map (about 400 KB) for some 20 icons; a subset font would drop most of it. `install.tsx` has no bottom inset. The game page's `useSeasonPreviews` also asks while offline or covered by another page. The shared `localDate` builds an `Intl` formatter on every call (about 0.1 ms on the laptop).
- `polish-current`: point both arrows on the game page's plate right (the left "‹" looks like Back, D-083); drop the team stripe or name inside a two-sided card, which repeats the band; Today's error and "No games yet" states no longer show whom you follow; on a 320 dp phone at the largest font "TOI" on the Last game card may break inside the word; the chips' press tint is cut a little by Today's header.
- On web, dragging the dock while offline raises its wave count to the whole strip without loading anything, so all 29 days load at once when the connection returns (`day-strip.tsx`: advance a wave only while online; read, not reproduced; older than PR #59).
- After a drag, the dock's strip counts as dragged until the day changes or another page covers Today, so bringing the app back from the background after 5 minutes on the same day refetches all 29 days, not 7 (`day-strip.tsx`). Under the API's limit; reset it when the app goes to the background if it ever matters.
- S19b: on web, opening a page for the first time while offline shows the root "Something went wrong", not that page's offline state: each route is its own JS file, loaded on the first visit. It was so before S19b. Load the route files ahead, or give a failed route file its own message.
- S19b, a phone at 200% zoom (206 dp wide), an older screen, left as it is: the game page's one-line score in the top bar, shown once the plate has scrolled away, ends in "…" for an NBA game ("MIN 137–131 POR"); the plate has it whole.
- S19b: an NHL game page shows records without a place, since a game stores only the conference place (D-083). To show "2nd in Metropolitan" there, store the division place on the game too: a change to the `standings` job and the API, a deploy and a new season backfill.
- S19b: before December 2027, keep records off the NBA Cup final on the server (ESPN marks it `competitions[].type.abbreviation` `"CC"`): it counts for no record, but the app would add its result to one frozen live (D-084).
- S19b, final review, left as they are: at large fonts your own player's name can still end in "…" in a team roster ("K. Porzi…"; only box scores widen the name column for it); the bold winner on Today's cards has no automated check, only the images.
- S19b, new with it: at 200% zoom (206 dp wide) the NHL standings show only GP, with the record and points a swipe away. Put points first there, or narrow the record column, if anyone uses the app that large.
- `calmer-today` review leftovers: Tonight's expanded list stays open across day changes. `pnpm screenshots --store` needs production for `04-settings` (its country list).
- The player hero opens for one frame as "#17 Center" with no number column, then swaps once `Measure` has the column's width (`jersey` needs `col`, `fix-phone-v5`); before, the column showed at once and could flicker the other way on long names. Reserve a width estimate from the font size if the swap is ever visible on the phone (final review).
- S18 parked (round log, final reviews): a 429 retry guard for Search's fan-out (up to 8 requests per settled term); while Settings covers Today, a country tick still refetches the shown day and the neighbour prefetch (1–2 requests); the night summary's "played" for viewers far east of the US (round 1's ruling); "Tonight" for Asia/Oceania viewers shows the next US game day under that heading (kept, times are bare only within 24 h); the dock's first-layout jump can fetch 2–3 extra days; Today's chips are ordered by code while Settings orders by name; the hidden-player banner and Settings' inline countries error stay on cards (round 88's scope).
- Play flags `android.hardware.screen.portrait` as a required feature (the app is portrait-only, `app.json` `"orientation": "portrait"`), so devices without portrait (some Chromebooks, TVs, XR) can't install it; ignored at the closed-track submission (2026-11-24). Mark the feature optional (a config plugin adding `<uses-feature android:name="android.hardware.screen.portrait" android:required="false"/>`) and check the layout in landscape, if anyone asks for those devices or before production.
- S11 deferred (ledger and reviews): `store-config` doesn't pin `extends: "base"`; its email scan covers `docs/store/` only; two plan-mandated weak checks (a describe-level `read`, a heading-only "Deletion" match); store screenshots show seed totals (Canada "NHL 28", 72 GP over two recent games) and a "Latest" pill on the lead shot; About doesn't name ESPN in its non-affiliation note; `pnpm-workspace.yaml`'s node-forge comment says "and two more" advisories.
- A Today card's groups pick their layout separately (`stat-table.tsx` `crowded`): at a large font or a narrow width the stat groups go fixed-name while a DNP / not-in-lineup group between them stays side by side, so the name column's divider and the row rule break around that row. The names' left edge still lines up (checked at 280 px, 2026-01-17 in the seed) and the row reads fine. Decide `crowded` once per card and pass it down, if it ever bothers (PR #28 review).
- `tableRow` in `game/[id].tsx` and the row builder in `game-card.tsx` share most of their lines (name lead, `values`, `rowText`, `rowLabel`, push to the player). Their differences are deliberate today (box rows drop the team, `marked`, ", your player"), so a shared helper needs several parameters for ~10 saved lines. Extract `playerTableRow` when a third caller appears or the two next change together (PR #28 review).
- S17 deferred minors (ledger triage, none blocking): at font scale 2 on a 360 dp phone a long single word still breaks inside StatTable's fixed name column (`LEAD_SHARE` 0.45); in the box score's scrolling layout the stat values sit outside the row button, so screen readers also read them as loose numbers; the game page's navigator title repeats the plate's score, the back icon is arrow-back (design: chevron-back) and Stack headers aren't in the centered column on wide windows; `stat-table.tsx` (~280 lines) has three similar row Pressables (a `RowButton` or a split `BoxTable`); the clear button's `hitSlop` reaches ~5 dp into the text input; the Settings country-code column, the Install step numbers and the period table's lead column don't scale with font size (alignment only); Today's day strip doesn't dim while the next day loads and the Latest pill has no fade-out.
- ~~`/health/data` rule 1: a false alarm for a game still LIVE after 4 h (PR #23 review).~~ Done: 8 h for LIVE games (D-087).
- ~~`db/client.ts` imports `createLogger` from `jobs/runner` (PR #23 review).~~ Done in `reduce-server`: `src/log.ts`.
- Today reads its kept day from a ref during render (`shortcut:` at `apps/mobile/src/app/(tabs)/index.tsx:64`); the React Compiler already skips Today (try/finally in `onRefresh`). Keep the last day in state if Today is ever made compilable (S10a).
- `pnpm probe` checks only that each body is JSON, so upstream schema drift (renamed fields, a 200 with an error body) passes. Call the adapters' `fetchX(client, …)` through the timed client instead, if S10b wants the probe as a post-deploy smoke check (PR #21 review).
- Today's kept day (D-055) can be an old-prefs day after a failed prefs change; its `prevGameDate`/`nextGameDate` are for the old leagues, so ‹/› can land on a day the user no longer follows ("No games on …"). Move the kept day beside `useDay` (keyed by date and prefs) together with the ref → state shortcut below, if it ever shows up (PR #21 review).
- `pnpm probe` prints its lines only after the ~15 s run; stream them through a callback if the silence confuses in S10b (S10a final review).
- Today: a `?date=` link to a day that fails to load (no old day to keep) replaces the whole screen with "Try again", stepper included. Show Latest beside the error if that ever happens; the ‹/› case was fixed in S10a, D-055 (PR #18 review).
- ~~S10b, if the host has a CDN: `s-maxage=60` (D-051) lets a refetch within 60 s of a results run get the old day, which TanStack's 5 min `staleTime` then keeps until focus or a pull. Purge the CDN after a `results` run, or keep `/v1` off the CDN (PR #18 final review).~~ Answered in S10b: no CDN, Caddy serves `/v1` directly.
- Today pull to refresh (`apps/mobile/src/app/index.tsx` `onRefresh`) refetches the old day beside meta; when the new meta moves the latest day, that fetch is wasted and the spinner stops before the new day lands (the old day stays on screen meanwhile, `keepPreviousData`). Fix by refetching meta first and then fetching the day it picks (`dayQuery`), if a morning pull ever feels off (PR #18 review).
- `startTime` (`apps/mobile/src/lib/format.ts`) builds two `Intl.DateTimeFormat`s per scheduled card per render; Hermes builds them slowly. Cache them per `(locale, timeZone)` if Today feels slow on the phone on a busy night (PR #18 review).
- `upcoming` rows (S09, D-049) have no date bound: a past game stuck SCHEDULED/LIVE (`results.ts` `shortcut:`) keeps showing them on its old date, from the current roster, and a FINAL game whose box score never arrives keeps "Waiting for stats". Bound by start time (e.g. started ≤ 24 h ago) if that ever shows up (PR #17 review).
- Mobile typecheck differs between a dev machine and CI: Expo's typed-route and asset types (`.expo/types`, `expo-env.d.ts`) are gitignored and only exist after `expo start`. S08 didn't need it (no `Link href`, no asset imports); S13 navigates with `router.push` string paths and its typecheck passes with and without the generated types (checked 2026-10-22); it bit in S17: `useSegments()` is a one-element tuple without the generated types, so `segments[1]` failed only in CI (fixed by typing it `string[]`); before trusting a local mobile typecheck, move `apps/mobile/.expo/types` and `expo-env.d.ts` aside once; settle it when a screen first imports assets or needs typed `href`s — e.g. run `expo customize`/type generation before `tsc` in the mobile `typecheck` script (PR #4 review).
- CI: cache the pnpm store (`corepack enable` before `actions/setup-node`, then `cache: pnpm`) once runs get slow; they take about 20 s now (PR #4 review).
- S01 deferred minors: the polite-client backoff test asserts `≥` delays rather than exact ones; the polite client reads the wall clock (`Date.now`), so a backward clock step could stall a host's queue — inject a monotonic clock if the jobs ever show it (PR #5 review).
- `docs/sources/nhl.md` size table lacks rows for `skater-summary-reg`/`goalie-summary-reg` (~20 KB each).
- `apps/server/test/config.test.ts`: add `' 8080'`, `'1e3'`, `'0x10'`, `'+80'` to the invalid-PORT cases (the inputs its regex exists to reject).
- Nationality upgrade (D-030): NHL stats `bios` `nationalityCode` as a source value between the override and the birth country (override → source → birth; `nationality_source` gains `source`). Backward-compatible: an optional resolver input. Needs the bios pages (~20 requests a season) in the season-stats job.
- `packages/shared/src/model.ts:90` — `shortcut:` `SeasonStats.stats` stays an untyped number record on the write side; S07 types the read side (`seasonStatsEntrySchema`, each stored row parsed by the API).
- S02a deferred test minors: `stats.test.ts` never pins the exact `invalid <kind> stats:` prefix and has no goalie `savePct` < 0 case; `nationality.ts` checks `birthCountry` by truthiness where `selection.ts` uses `!== null`.
- S02b deferred minors (task and final reviews): the stat-payload error drops the zod error as `cause` (`games.ts`); one line-deletion test asserts `≥ 1` where the count is known; the played/sport/team rejection tests match only the `stat line <game>/<player>` prefix; the sport check is tested one direction only; "migrating twice" checks only `leagues` rows; `STAT_BASES` `satisfies` is one-way; `teamIdLookup` filters by `external_id` only (the map keys by source); a line for an unstored team reports "is not the home or away team" rather than "unknown team"; a line's player from the other league isn't rejected.
- `recomputeNationalities` runs one UPDATE per changed row — fine at override scale; batch it if a mass change ever happens.
- ~~S10b: the node-postgres `Pool` has no `'error'` listener (an idle-client error would crash the process); exercise `openPostgres` against the real deploy (`client.ts` `shortcut:`).~~ Fixed in S10b (`pool.on('error')` logs; exercised by the local compose run).
- `apps/server/src/db/players.ts:14` — `shortcut:` `searchName` leaves ø, ł, đ undecomposed; search queries go through it too, so only an ASCII query for such a name misses (S07 kept it).
- S03: mapper files are `games.ts`, `boxscore.ts`, `players.ts`, `season-stats.ts`, while `.claude/rules/adapters.md` says `map-*.ts` (the rule was missed in the design; the red tests import these paths). Owner picks: rename the files and their test imports, or amend the rule to allow topic names.
- S03 deferred minors: `mapScore` reads a missing `goals[]` as no goals (a scored game without it would show 0–0 periods; could throw when goal counts ≠ score); `boxscore.ts` `savePctg ?? null` is an unreachable fallback; `periodDescriptor` is `.nullish()` while other optional fields are `.optional()`; no tests for `fetchSchedule`, `fetchPlayerLanding`, skater truncation; `scripts/endpoints.ts` imports `nhl/client`, not `nhl/index`; birthCountry warning tests use `toContain`; `pnpm inspect` joins the fixture id into the path unsanitised (local tool) and its exit/usage behaviour is checked by hand; root `vitest.setup.ts` is lint-only (not typechecked); only `fetch` is blocked in tests, not `node:http`.
- NHL stats REST `start` paging is untested (S03 uses `limit=-1`, probed live 2026-10-17).
- S04a deferred minors (task and final reviews; ledger triage "defer"): `inspect.test.ts` endpoint list is a substring match (`schedule-calendar` unasserted); repository-guards: bare `toThrow()` in the batch test, raw `excluded.*` SQL in the guards; PGlite lock: ENOENT race between EEXIST and read, two simultaneous stale takeovers, pid reuse; logger fields can overwrite `level`/`msg`/`job`/`run`; untested: the runner's summary log line, roster/schedule warnings at warn, reactivation frozen on a partial roster run, `loadRecap`'s "line but current team elsewhere" branch, a goalie with `savePct` null (percentage omitted), four CLI guards; `jobs-results` "seeded stubs keep their names" can't fail; `scoreOnly` helper duplicated in two test files; schedule default-date test at 09:00Z can't tell UTC from local; country error quotes the untrimmed value; spec's sample recap shows a `SV ` prefix the code doesn't print.
- `apps/server/src/game-day-rows.ts:78` — `shortcut:` "Not in lineup" uses the current team, so older dates can be wrong after a trade (VISION §4.1).
- `apps/server/src/jobs/runner.ts:70` — `shortcut:` in-process job lock; a second process on the same Postgres isn't locked out. S10b settled it by stopping the API for long manual jobs (DEPLOY.md); upgrade if manual jobs against prod become routine.
- PR #9 review, deferred (owner decision):
  - ~~`db/client.ts:77` PGlite stale-lock takeover race~~ fixed in S04b (guard file + link-created lock, D-041); still open: pid reuse keeps a stale lock alive, a raw ENOENT if the holder releases between EEXIST and the read.
  - `jobs/results.ts:124` a failed-enrichment stub is never retried: `boxscore_fetched_at` is set, so re-running results/backfill skips him and no roster lists a retired/AHL player, so he never shows in a recap. Needs a retry path (e.g. stubs with no birth country) and a `shortcut:` comment until then.
  - `jobs/roster.ts:15` `--date` changes only the calendar's team list; rosters are always `/roster/{abbrev}/current`, so a past date mixes seasons (ARI → 404, `partial`, no deactivation). Reject `--date` for roster in `parseJobArgs`, or drop the flag.
  - `jobs/results.ts:103` each unknown box-score player costs one team SELECT and one `upsertPlayers` transaction (~40 per first game); batch per game before a season backfill.
  - ~~`jobs/backfill.ts:15` date validation duplicated from `parseJobArgs`; the `message(e)` helper is copied into results, roster and runner.~~ Done in `reduce-server`.
- S04b shortcuts: `apps/server/src/main.ts:39` tsx watch SIGKILLs a tick longer than 5 s; `apps/server/src/jobs/results.ts:21` stuck-game re-fetch now bounded by the scheduler's 24 h window only.
- S04b deferred minors (task and final reviews): `db-lock.test.ts`: the loser test doesn't assert the guard survives; `current-season.test.ts` lacks the fallback's league filter, a future POSTPONED game in the fallback, start == now; `jobs-season-stats` "no games" doesn't assert its log; `results` can fetch one box score twice in a run (first fetch 8.5–12 h after start, > 6 h after final), nested ternary in `finalizeGame`, failed-correction test doesn't assert the error text; `scheduler-decide.test.ts` `uncorrected()` builds finals before their start, the 24 h window edges are untested, `noFuture` helper overwrites `games`; no test for `loadState` ignoring an unknown `job_runs.job` or `stop()` with no tick in flight; PGlite integrity after a SIGKILL mid-write unverified; a crash between the lock's tmp write and link leaves a `.tmp` file.
- Full `pnpm verify` showed PGlite boot timeouts (30 s hooks, 5 s default tests) when the machine's load average was 11–15; one recap test got a 30 s timeout. Revisit (fewer parallel workers, or longer hook timeouts) if CI flakes.
- S04b handoff review minors: after the first Ctrl-C further signals are ignored (outside tsx watch a hung close needs SIGKILL); a signal during `migrate()` comes before the handlers (lock left, taken over next start); a failed `close()` on the migrate-failure path hides the migrate error; a manual `pnpm job schedule` after 09:00 UTC counts as the day's run. Daily slots are UTC and shift an hour in Riga with DST: owner accepted, 2026-10-18 (D-041).
- PR #10 review, deferred:
  - `jobs/results.ts` a DB with finals stored before S04b (e.g. a big backfill made with S04a) re-fetches each of them once on the first startup catch-up (~1 request per game). The owner's DB already did (16 corrections); fix only if someone restores an old backfill: mark rows with `boxscore_fetched_at` ≥ 12 h after the start as corrected.
  - `scheduler/decide.ts` any `job_runs` row of a daily job counts, including a manual `--date` run (already parked above); keyed per league since S05.
  - `db/client.ts:90` raw ENOENT when the holder releases between EEXIST and the read (already parked under PR #9).
  - `main.ts` repeats `scripts/job.ts`'s bootstrap (package version, User-Agent, overrides, open + migrate); extract one `createJobContext()` when S10b rewires the server for deploy.
- Late NHL stat fixes: each game is re-fetched once, ≥ 6 h after the final (D-040), so a fix the NHL makes days later is never picked up. If it matters, add a second re-fetch a few days later (one request per game) (owner question, PR #10).
- `roster` prints each nationality-override warning twice (plain line and JSON log) — seen in the S04b live run.
- S05 deferred minors (task and final reviews): `espn-nba-fetch.test.ts` "caps byathlete at 20 pages" asserts the constant against itself; `COUNTRY_NAMES`/`ESPN_COUNTRY_ALIASES` exported from shared but unused outside `countries.ts`; `jobs-nba.test.ts` `countOf(…) ?? 0` lets a missing counter pass; a LIVE NBA game without linescores gets `periodScores: []` not `null`; the DNP comment in `espn-nba/boxscore.ts` sits two lines above the `reason` read; skip warnings end `…, game skipped`; malformed-payload tests are one `it.each` per file; the recap two-league test checks only headers + the Porziņģis line and doesn't assert the NBA run's status; `roster.ts` "no teams" error is untested and names the league, not the source endpoint; the roster test's copied rosters offset athlete IDs by team × 10M.
- S05 ESPN unknowns: preseason games against non-NBA clubs would store those clubs as NBA teams (unseen); play-in / All-Star season types are skipped with a warning until seen; a hybrid position like "G-F" would throw and sink that game's summary; `byathlete seasontype=1/3` unseen live; the 2026-03-16 recap showed Alberts Smits "Not in lineup" for NYR via the current-team shortcut (`game-day-rows.ts:78`, already parked).
- S06 deferred minors (task and final reviews; final reviewer: none blocks the PR):
  - ~~A 500 logs `err.message`; a Drizzle query error includes its params, and for the prev/next query those are the `leagues` preference — strictly a preference in a log. Log a fixed message (or `err.name`/code) plus the path instead.~~ Fixed in S11.
  - Tests: contract tests exercise only the skater line variant (API tests cover the rest); `/health` test doesn't pin "latest of several runs"; the 2026-03-16 `leagues=NBA` and `fav=nhl-1` day tests can't fail on their own (other tests cover both); the "no row without a team" API assertion is vacuous (`loadRecap` never loads such a player; `game-day-rows.test.ts` pins it); `latestGameDate`'s status filter isn't pinned separately from its start-time filter (a postponed past game would); health tests and a seed that throws midway leave PGlite handles open.
  - Duplication: `api-seed.ts` copies `recap.test.ts`'s `calendar()`/`score()` filters; `latency.ts` copies `recap.ts`'s arg-parse try/catch; `meta.ts` repeats `currentSeason`'s started-game filter (a `startedBy()` helper would tie them). `latency.ts` `?? Number.NaN` is unreachable; the `params.ts` cap comment says "countries" (also leagues).
- PR #12 review, deferred:
  - `espn-nba/players.ts` `mapAthlete` takes the team from `team.$ref` without reading `active`/`status` or the ref's season; a free agent whose core record still names an old team would be enriched onto it (as active) until the next complete roster run deactivates them. Every recorded athlete is active, so record an inactive one (`pnpm fixtures:record espn-nba athlete <id>`) before deciding: null the team when `active` is false, or check the ref's season.
  - `espn-nba/boxscore.ts` a stub is built for every box-score row, so one unknown position throws for the whole game (the "G-F" unknown above). Needs a rule for an unknown position first (a warning plus a stub without a group, or skip the line); the athlete fetch throws the same way.
  - `espn-nba/games.ts` (and `nhl/games.ts`, which does the same): one malformed event (FINAL without linescores, a bad LIVE score, uneven period scores) throws for the whole day, so the day's other games wait until the source fixes it. Owner decision: keep rule 2 (fail loudly) or extend D-035's skip-with-warning to malformed events in both adapters.
- PR #13 review, deferred to S10b (it rewires `main.ts` for deploy, where restarts happen):
  - ~~`main.ts` startup: the DB opens before `package.json`/overrides load and before the signal handlers are registered, so a bad local overrides file (the committed one is checked by `nationality-overrides.test.ts`) or a Ctrl-C during startup exits with PGlite open; the pid lock is taken over at the next start. Load them before `openDb()` and register `shutdown` right after it.~~ Fixed in S10b.
  - ~~`main.ts` shutdown never closes the `serve()` server: requests that arrive during `scheduler.stop()` or after `handle.close()` get a 500. Keep `serve()`'s return value and `server.close()` it first.~~ Fixed in S10b.
  - `api/day.ts` `loadDay`: if the production p95 misses 150 ms, run the prev/next query alongside `loadRecap` (`Promise.all`; PGlite runs one query at a time, so the dev number won't move). ~~And pass the leagues into `loadRecap`.~~ Done in `second-look`.
- `apps/server/src/api/players.ts:55` — `shortcut:` search is a full scan of `players` (strpos); add a `pg_trgm` index if search shows in the p95.
- S07 deferred minors (task and final reviews): the game log has no tiebreaker after `start_time_utc`; `seed` run guard lets a `partial` job pass; the seed's byathlete cut hard-codes `count: 50`. Tests missing: `_` wildcard, exactly 200 IDs, a preflight from a disallowed origin, `season === null` → `[]`, a POST row, end-to-end `fav` through the client, a non-2xx JSON body of another shape, a client `baseUrl` with a trailing slash.
- ~~S10b (PR #14 review): with `CORS_ORIGINS` unset, `loadConfig` falls back to `http://localhost:8081` in every environment, so a production deploy that forgets the variable starts with only localhost allowed (the web build then fails its CORS checks), and there's no way to allow zero origins. Settle it with S10b's production config: require the variable in production, or default only in dev.~~ Fixed in S10b: production requires `CORS_ORIGINS` (and `DATABASE_URL`).
- ~~S10b (PR #14 final review): a D-021 rebuild done during a preseason leaves the player page's season stats empty — `season-stats` and `backfill` fetch only the new season, so last season's REG/POST rows are never stored. Say so in DEPLOY.md, or fetch last season's stats once in the rebuild. Also check one search request on the real Postgres (`collate "und-x-icu"` needs an ICU build).~~ Done in S10b: DEPLOY.md's rebuild says so; search checked on Postgres 17 in the local compose run.
- `pnpm screenshots` robustness (S08 review, dev script only): a failed API start keeps Node alive until its 60 s timer fires; only SIGINT is handled (SIGTERM/SIGHUP leave the detached API on :3101, and the next run refuses to start); paths are relative to `apps/mobile` (pnpm guarantees it; `__dirname` would be sturdier); `screenshot-api.ts` listens on all interfaces. `/// <reference types="node" />` in the script also exposes Node globals to the app's typecheck (a `scripts/tsconfig.json` would scope it).
- PR #15 review, deferred:
  - `apps/mobile/src/app/_layout.tsx` renders `null` until prefs rehydrate, so no navigator is mounted on the first render; an imperative `router.*` call or a notification handler in that gap would throw "Attempted to navigate before mounting the Root Layout". S13's stacked pages still navigate only from taps, so it kept the gap; before anything navigates at startup (a notification handler), render the navigator first and gate the queries (or hold the splash with `expo-splash-screen` until hydrated).
  - `pnpm screenshots`: ports are written twice (`screenshot-api.ts` 3101 + CORS origin :8091, `screenshots.ts` `API_PORT`/`WEB_PORT`) — pass them from `screenshots.ts` via env; the static server answers a missing asset with `index.html` + 200 (fall back only for extension-less paths). (Belongs with the robustness item above.)
- S08 deferred minors: `countries.ts` sorts names with `localeCompare` without a locale; `restorePrefs` returns the shared mutable `DEFAULT_PREFS`; search doesn't fold apostrophe variants (`'` vs `’`); "Try again" has no pressed feedback; `safeStorage` parses JSON once more than needed; the web-only `activeThumbColor` goes through an object spread (no excess-prop check); an empty country list from the server with nothing selected has no message of its own; the disabled switch's 0.4 opacity is a bare number; the search focus indicator is a 1 px border colour change; `ErrorBoundary` has never run (nothing throws yet); `settings.tsx` shows "Version undefined" if `expoConfig` were missing.

- S12 deferred minors (task and final reviews): Remove/Undo re-renders the whole Settings screen; old results stay up for the 300 ms debounce after clearing the field; `searchTerm`'s 50-character cut can end in a space (the server trims); `restorePrefs` doesn't cap stored lists at 200 (tampered storage only); `settings-about` and `settings-lists-empty` shots look nearly alike. Tests: "drops non-string entries" checks only the affected list; `listRows`' sort test uses ASCII names; no test for favoriting a hidden player when favorites is full.
- Mobile duplication (PR #19 review): `Caption`, `MarkButton` and `Card` now live once in `src/components/` (S13). Still repeated: the full name `${firstName} ${lastName}` (search, settings, `PlayerItem`, `PlayerRow`, `format.ts`, the player page) — a `fullName()` helper if it ever drifts.
- `apps/mobile/src/state/prefs.ts:89` — `shortcut:` a 201st favorite or hidden player is ignored silently (the API caps lists at 200); add a caption if anyone reaches it.
- Player and game pages repeat the same four-branch state (data → not found → error/offline → skeleton, `src/app/player/[id].tsx`, `src/app/game/[id].tsx`). Extract a pure `pageView(query, id)` in `src/lib/` (tested like `searchView`) when a third page needs it or one copy changes (PR #20 review).
- S13 deferred minors (task and final reviews): `flow-game-to-player`'s after-check can pass before the back navigation finishes (wait for the player page to be gone first); `age()` compares MM-DD strings (a Feb 29 birthday ticks on Mar 1) and reads the real clock in the screenshots; the bio name lacks `accessibilityRole="header"`; a game-log row's label repeats the player's name; the GameCard header's tap area overlaps the first row's by `xs`. Tests: `api-days.test.ts` hard-codes `hide=nhl-8478007`, the rank-order guard `Set(kinds).size > 1` is weak, `boxScoreRows` test names repeat the describe prefix, `logCaption`'s test uses a DNP entry.
- ~~NBA 2025-26 backfill (S10b, local): 56 of 1,316 games not stored — ESPN summaries with box-score athletes missing `id`/`displayName`/`position` (~30 games), `MIN "--"` (15), summary 404 (3+).~~ Fixed in S10b after the first live nights hit it (owner): an ID-less DNP row is skipped, `MIN "--"` reads as 0 minutes, position `"NA"` is stored as null (`docs/sources/espn-nba.md`, Quirks). Still open: a `summary` 404 for a scheduled game (4 in 2025-26) alerts for up to 48 h.
- `/v1/days` with many followed countries is slow: LVA,USA,CAN p95 424.7 ms on PGlite (LVA 128.8 ms) on 2025-12-23; the host's Postgres reading is in DEPLOY.md (section 7). Pairs with the parked `loadDay` `Promise.all` note (PR #13 review).

- S10b deferred: an ESPN `summary` 404 for a scheduled game (4 in 2025-26) alerts in `/health/data` for up to 48 h; if ESPN ever shows `+/-` as `"-"` during the live MIN `"-"` window, the game still fails loudly until corrected (extend the same zero-count rule); `packages/shared` contract tests have no null-`position` case (the API tests cover it).
- S10b host chores (owner): apply security updates and reboot now and then (`apt-get upgrade`, `reboot`; containers restart on their own); prune old images per DEPLOY.md §4 when the disk passes ~80%.

- `deploy-web.yml`'s `paths` leave out the root `package.json` (holds `build:web`), `pnpm-workspace.yaml` and `.tool-versions`: a change to only those doesn't redeploy the site. Run the workflow by hand then, or add them if it bites (S14b review).
- A stale local `apps/mobile/.expo/types/router.d.ts` (generated, git-ignored) fails the mobile typecheck on a new route (`'/install' is not assignable`, S14b) until `pnpm dev:mobile` runs once; CI has no such file and passes. Belongs with the typed-routes item above.
- Settings' "Add to Home Screen" is a `Pressable` with `accessibilityRole="link"` and `router.push`, like the other in-app links: on web no real `href`, so no middle-click or "open in new tab". Expo Router's `<Link href>` would give one (S14b review).
- (2026-10-31, S16 AN1) If the app ever adds haptics, remove android.permission.VIBRATE from blockedPermissions in apps/mobile/app.json.
- (2026-11-03, D-067) A dash in a stat other than `MIN` still fails the whole game's box score (owner: stays loud until it's actually seen). A `MIN` dash ESPN never fixes, or one on a backfilled or settled game, keeps its 0 for good, with only a warning in the log when the row has other stats (`msg` holds `with stats on the row`; it also fires on a re-fetch that kept stored minutes).
- (2026-11-03, D-068) A re-fetch failing 24 h or more after the final only logs a warning and adds to `counts.correctionsFailed`, so nothing alerts on it: check `job_runs` if a line looks stale. A first correction that kept failing and succeeds after the 24 h mark gets no further re-fetch. `loadState` still loads old uncorrected finals every 10 min, which nothing uses now outside startup; removing that clause means changing the first `loadState` test (reviewer minor, left).
- (2026-11-04, D-071) A 90-day cap on host logs would allow Data safety's deletion badge and a firmer sentence in the privacy policy, at the cost of a host change. Reconsider in S15.

- ~~S19a: close the PGlite copies tests open, `health.test.ts` first.~~ Done in `reduce-server`: tests share one database per worker.
- S19a: the NHL's `standings/now` answers with a redirect, so each run makes two back-to-back requests while the polite client counts one. The runner drops a job's `run.fail` text when the job later throws. A standings outage under 50 h raises no alert, but games that start during it can keep an old record until `backfill` is run (DEPLOY.md section 8).
- S19a, test gaps left on purpose: the hockey-kind guard in a team's roster, the public-ID tie-break, one empty NBA conference (15 teams, no warning), the standings health rule firing together with the others.
- Playoffs (2026-12-25), nice to have: show a playoff game whose teams or time aren't decided ("TBD", "time to be decided") instead of leaving it out; the next game's date on a series in the bracket; your players' totals over a series on its page; mark the teams of your players in the bracket; a player's series record on his page.
- Playoffs, small things left from the PR #51 review: a source that goes on listing an unneeded game flips it SCHEDULED and back to CANCELLED within one run (the end state is right); the Table | Bracket pill disappears for a moment while the other league's bracket loads the first time.
- Playoffs: the bracket is built from the table on the day the regular season ends. If the `standings` job is down that whole day (NHL: the list is empty from the next day), round 1's seeds come from the table before it; the pairs correct themselves from the games played.

## Session log
<!--
One entry per session, newest last, at most ~12 lines. Format:

### S03 — NHL adapter — 2026-10-12 — PR #2
- Changed: …
- Decisions: … (DECISIONS.md D-0xx)
- Read these: …
- Reviewer: approve-with-fixes; fixed 2 majors, deferred 1 nit (…)
- CI: green
- Follow-ups: …
-->

### K0 — Kit review — 2026-10-03 — PR into `main` (`kit-review`)
- Changed: CLAUDE.md, VISION, SESSIONS, WORKFLOW, DECISIONS, the handoff and slice-review skills. Red-phase commit exception; cloud sessions push the slice branch directly; effort set every session; S02/S04 split into a/b; S10 gains log hygiene, `/health/data` alerting, rate limit, rebuild instead of backups; off-roster players handled; Play Console started in S08; CI on Node 22 + 24.
- Decisions: D-020 (supersedes D-019), D-021.
- Read these: docs/SESSIONS.md (S00, S02a–S04b, S10), docs/VISION.md §4.1, §6.1, §10–§12, docs/DECISIONS.md D-020–D-021.
- Reviewer: approve-with-fixes; fixed 4 majors (split `/health` liveness from `/health/data` freshness; off-roster rule only after a complete league fetch; checkable S10 latency criteria; DEPLOY.md criterion restored) and 5 nits.
- CI: none yet (no package.json before S00).
- Follow-ups: verify D-020 on the first cloud session (does the harness let Claude push the slice branch?).

### Plugin workflow — 2026-10-16 — PR into `main` (`plan-change`)
- Changed: CLAUDE.md (Workflow configures superpowers; test rules beat ponytail), WORKFLOW.md (rewritten around the plugins), SESSIONS.md (per-session branches, brainstorm/plan prompts, R rows and K0 prompt removed, templates updated), handoff skill (per-session PR + `/code-review`), reviewer/test-writer agents, settings (default mode, project plugins, ponytail marketplace), `.gitignore` (`.superpowers/`); `/slice-review` and `docs/reviews/` deleted.
- Decisions: D-022 (supersedes D-015), D-023, D-024 (supersedes D-016/D-020 in part), D-025 (amends D-018).
- Read these: docs/WORKFLOW.md (TL;DR, Plugins, GitHub), CLAUDE.md (Workflow), docs/SESSIONS.md (How to run a session, S00 prompt), .claude/skills/handoff/SKILL.md.
- Reviewer: not run (docs-only change; the "Docs review" template is the independent pass).
- CI: none yet (no package.json before S00).
- Follow-ups: check `/usage` after S00; confirm cloud sessions install the project plugins on first cloud run.

### Docs review of the plugin workflow — 2026-10-16 — PR #3 (`plan-change`)
- Changed: CLAUDE.md (stops, owner steps, test-writer routing, Opus-not-Fable, context7 fallback, template sizes), SESSIONS.md (How to run, sizing/resume via the SDD ledger, S01 live calls in helper agents, S02a "write isShown yourself" removed, S10 probe as a brainstorming spike), WORKFLOW.md, handoff skill (branches without a session ID, Rulings section, scoped re-review), reviewer agent (Critical/Important/Minor, design doc/plan/ledger, Declined to judge), settings allow list.
- Decisions: D-022 and D-024 amended in place; no new IDs.
- Read these: CLAUDE.md (Workflow), docs/SESSIONS.md (How to run a session, Sizing, Templates), .claude/agents/reviewer.md.
- Reviewer: approve-with-fixes; fixed 4 Important (S02a red tests left failing — resolved by dropping the owner exercise; handoff review without a session ID; an unused PR-review write rule; owner steps timed after the handoff) and 2 minors.
- CI: none yet (no package.json before S00).
- Follow-ups: watch S00 for test-writer routing and the reviewer → SDD fix-wave hand-off.

### Review fixes for PR #3 — 2026-10-17 — PR #3 (`plan-change`)
- Changed: SESSIONS.md and WORKFLOW.md (a cloud session finishes its plan before teleport — the ledger stays on the VM; cloud starts in Accept edits, Auto before approving the plan; plugin check is 3 project + 1 user; the duplicated session loop now points to SESSIONS.md), test-writer agent (SDD brief/report/commit contract; spec questions → BLOCKED), CLAUDE.md (that BLOCKED is a stop), reviewer agent (fallback range = whole branch), settings (ponytail pinned to `v5.3.1`; `gh api` rules for posting PR comments and replies).
- Decisions: D-023 amended in place (ponytail pin); D-022 amended (new stop).
- Rejected: the `.env.example` deny-rule finding — `!` negation works in deny lists (tested: `.env.example` readable, `.env.local` denied).
- Reviewer: approve; 0 Critical/Important; fixed 3 of 4 minors (missing stub → NEEDS_CONTEXT; follow-up red commit after a spec answer; tag in setup step 6), left 1 (the `gh api` wildcard also matches spaces — guardrail, not a boundary).
- CI: none yet (no package.json before S00).
- Follow-ups: re-add the ponytail marketplace with `@v5.3.1` locally; confirm the cloud dropdown and the pin on the first cloud session.

### S00 — Bootstrap — 2026-10-17 — PR into `main` (`s00-bootstrap`)
- Changed: root tooling (`.tool-versions` Node 24.22.0, pnpm 12.14.0 via `packageManager`, TS ~6.0.3, Biome 2.5.15, Vitest 5), `packages/shared` (`seasonLabel`), `apps/server` (Hono `/health`, `loadConfig`), `apps/mobile` (Expo SDK 58 default template reset and trimmed), `.github/workflows/ci.yml` (`verify (22)`/`verify (24)`), cloud SessionStart install hook, README.
- Decisions: D-026 (toolchain pins), D-027 (Expo template trimmed; TS follows Expo).
- Read these: docs/superpowers/specs/2026-10-17-s00-bootstrap.md, package.json, pnpm-workspace.yaml, apps/server/src/config.ts, apps/mobile/src/app/index.tsx, .github/workflows/ci.yml.
- Reviewer: approve; 0 Critical/Important; 5 minors left (3 parked in the parking lot). Task 3 needed 2 fix rounds over pnpm's release-age exemptions (kept, dated).
- CI: first run on this PR.
- Follow-ups: delete the release-age exemptions after 2026-10-17 20:00 UTC; add `verify (22)`/`verify (24)` as required checks; check `/usage`; watch the cloud install hook on the first cloud session.

### Review fixes for PR #4 — 2026-10-17 — PR #4 (`s00-bootstrap`)
- Changed: `.claude/settings.json` (cloud install hook: `cd "$CLAUDE_PROJECT_DIR"`, matcher `startup|resume`, all output to stderr, `timeout: 600`), `.claude/rules/mobile.md` (Expo Router `export default` exception), `apps/mobile/tsconfig.json` (duplicate `strict` removed), PROGRESS parking lot.
- Decisions: none new.
- Deferred (parking lot): typed-route/asset types differ between dev machine and CI (S08); `web.output: "server"` (S08/S14); pnpm store cache in CI.
- Declined: `seasonLabel` input validation (adapters validate with zod and convert ESPN's end-year label); typechecking the root `vitest.config.ts` (Vitest loads it on every `pnpm verify`).
- Reviewer: approve; 0 Critical/Important; fixed 1 minor (rule wording), left 3 (`timeout: 600` equals the documented default; a failing install's notice shows pnpm's first stderr line; the Vitest-config reply overstates — misspelled options are ignored silently).
- CI: re-run on push.

### S01 — Data spike + fixtures — 2026-10-17 — PR into `main` (`s01-data-spike`)
- Changed: `apps/server/src/http/polite-client.ts` (+17 tests), `src/fixtures/record-fixture.ts` + `scripts/fixtures-record.ts` + `scripts/endpoints.ts`, `loadConfig` gains `contactUrl`, 42 fixtures under `apps/server/test/fixtures/`, throwaway `scripts/spike/spike.ts`, `docs/sources/nhl.md`, `docs/sources/espn-nba.md`.
- Decisions: D-028 (polite client), D-029 (fixture format). Nationality wording proposed in docs/sources for S02a, not adopted.
- Read these: docs/superpowers/specs/2026-10-17-s01-data-spike.md, apps/server/src/http/polite-client.ts, docs/sources/nhl.md, docs/sources/espn-nba.md.
- Reviewer: final whole-branch review found 1 Important (NHL summary rows sum REG+POST) — fixed with `gameTypeId=2` fixtures and doc corrections; cheap doc minors fixed; code minors parked.
- Rulings: 8 (demo date 2026-03-16 because Porziņģis hasn't played in 2026-27; spacing start-to-start; others in the PR briefing).
- Requests: 68 of 250. Owner spot-check of spike numbers: matched.
- CI: first run on this PR.
- Follow-ups: release-age exemptions after 20:00 UTC; delete `s01-data-spike-old`; S02a settles nationality.

### Review fixes for PR #5 — 2026-10-17 — PR #5 (`s01-data-spike`)
- Changed: polite client pauses the whole host during a retry backoff / `Retry-After` (queued requests included); `recordFixture` rejects names that aren't plain file names (`../x`, `a/b`, `.hidden`); `endpoints.ts` escapes every id and uses `satisfies` (keys stay typed); recorder prints "bytes upstream". +7 tests (47).
- Decisions: D-028 corrected (the clock isn't injected; fake timers drive it) and extended (host-wide pause).
- Declined: clock injection (fake timers already make tests deterministic; backward-step risk parked); shared script setup and the scripts' PORT validation (the duplicate lives in the spike, deleted in S04a); the three spike findings (throwaway, replaced by `pnpm recap` in S04a).
- Checked: 41 of 42 recorded fixture URLs rebuild identically from `endpoints.ts` (the 42nd is the `--as`-named states fixture).
- CI: re-run on push.

### S02a — Domain model, selection rule, nationality — 2026-10-17 — PR into `main` (`s02a-domain-model`)
- Changed: `packages/shared/src/` `enums.ts`, `countries.ts` (249 ISO alpha-3 from iso-codes 4.20.1), `ids.ts`, `model.ts`, `stats.ts`, `selection.ts` (`isShown`), `nationality.ts` (`resolveNationality`); `apps/server/src/nationality/overrides.ts` (loader); zod ^4.6.7 in shared + server. +67 tests (114).
- Decisions: D-030 (nationality rule kept: override, else birth, else null; NHL `nationalityCode` parked), D-031 (zod 4; country codes as a literal `z.enum`).
- Read these: docs/superpowers/specs/2026-10-17-s02a-domain-model.md, packages/shared/src/selection.ts, packages/shared/test/selection.test.ts, apps/server/src/nationality/overrides.ts.
- Red/green: test-writer's `949b7a2` — 22/22 failed on "not implemented"; unchanged since; task reviewer ran 12 mutants, each failed ≥ 1 test.
- Reviewer: approve; 0 Critical/Important; 5 minors left (parked: 4 test/style minors; the design doc's zod-hoisting sentence fixed).
- Rulings: none. CI: first run on this PR.
- Follow-ups: release-age exemptions after 20:00 UTC; S03 skips the alpha-3 part of `countries.ts`.

### Review fixes for PR #6 — 2026-10-17 — PR #6 (`s02a-domain-model`)
- Changed: `StatLine` split on `played` (a played line needs stats, a DNP line has none; type test `packages/shared/test/model.test.ts`); `parseStatPayload` throws `invalid stat kind: <kind>` for a kind outside the three (`Object.hasOwn`, so `constructor` is caught too); `publicIdSchema` rejects leading zeros; missing overrides file → `<file>: cannot read (ENOENT)`, test anchored; committed-file test no longer pins the count. Design doc snippets updated to match. +4 tests (118).
- Decisions: none new.
- Declined: plain unions instead of the "unused" zod enums (§S02a asks for them; S02b/S03 use them); dropping the `firstIndex` map (a few lines); a subpath export to keep zod out of the mobile bundle (the API contract brings zod in anyway); `XKX` for Kosovo (real limit, no current player needs it).
- Reviewer: approve; 0 findings; 3 minors (stale test count — fixed; design doc snippets — fixed; `?? message` fallback in the missing-file rethrow — left, `readFile` always sets `code`).
- CI: re-run on push.

### S02b — Database schema and repositories — 2026-10-17 — PR #7 (`s02b-database`)
- Changed: `apps/server/src/db/` (`schema.ts`, `client.ts`, `cli.ts`, `upsert.ts`, `teams.ts`, `players.ts`, `games.ts`, `season-stats.ts`, `job-runs.ts`), `src/nationality/recompute.ts`, `drizzle/0000_init.sql` (generated), `drizzle.config.ts`, `test/db.ts`; root `db:*` scripts; `.gitattributes` (migration snapshots), Biome ignores `apps/server/drizzle`. Deps: drizzle-orm 0.45.4, @electric-sql/pglite 0.5.10, pg 8.23.1, drizzle-kit 0.31.11, @types/pg. +91 tests (209).
- Decisions: D-032 (DB clients, own migrate CLI, leagues seeded in code, enums from shared), D-033 (no-op upserts; a game's lines as one set; nationality on write).
- Read these: docs/superpowers/specs/2026-10-17-s02b-database.md, apps/server/src/db/schema.ts, apps/server/src/db/upsert.ts, apps/server/src/db/games.ts, apps/server/src/nationality/recompute.ts.
- Red/green: test-writer's `827224a` + follow-up `3810d24` — 89/89 failed on "not implemented"; unchanged since (only `db-client.test.ts` gained a warm-up hook).
- Reviewer: approve; 0 Critical/Important; 4 optional minors parked with the task-review minors.
- Rulings: 8 (clone-based test DBs, `games.league` FK, `stat_basis` tied to the model, init migration regenerated, warm-up hook, follow-up red tests, Tasks 3+4 in one commit, scope of "tests unchanged").
- Follow-ups: release-age exemptions after 20:00 UTC; S04a settles PGlite sharing and must pass overrides to `upsertPlayers`.

### Review fixes for PR #7 — 2026-10-17 — PR #7 (`s02b-database`)
- Changed: `upsertStatLines` rejects an empty batch (`stat lines <game>: empty batch`) so a broken box score can't wipe a game; `finishJobRun` only finishes a `running` run (`job run <id> is not running`); why-comment on `season_stats.fetched_at`. The two empty-batch tests now pin the rejection (owner decision); +1 test (210).
- Decisions: D-033 amended in place (empty batch rejected; `fetched_at` = when stored, freshness from `job_runs`).
- Declined: injecting a clock for bookkeeping timestamps (owner: use the database clock); bumping `fetched_at` on every fetch (breaks the no-op rule).
- Parked: FINAL-downgrade guard, game league/source/team checks and season-stats kind check (S04a); `teamIdLookup` source filter and batched recompute (already parked).
- Reviewer: approve; 0 Critical/Important; 2 doc minors fixed (D-033 wording, test count).
- Follow-ups: release-age exemptions after 20:00 UTC.

### S03 — NHL adapter — 2026-10-17 — PR (`s03-nhl-adapter`)
- Changed: `apps/server/src/sources/nhl/` (schemas, mappers, `client.ts` URLs + fetchers, `index.ts`), `pnpm inspect` (`src/fixtures/inspect.ts` + `scripts/inspect.ts`), root `vitest.setup.ts` (no network in tests), `ESPN_COUNTRY_ALIASES` scaffold, `scripts/endpoints.ts` reuses `nhlUrls`; `docs/sources/nhl.md` (limit=-1 probes, OVER).
- Decisions: D-034, D-035. Owner rulings in brainstorming: bios fixtures exempt from AC1; TOI 00:00 → DNP line.
- Read these: `docs/superpowers/specs/2026-10-17-s03-nhl-adapter.md`, `apps/server/src/sources/nhl/games.ts`, `boxscore.ts`, `client.ts`, `apps/server/test/nhl-games.test.ts`.
- Red/green: test-writer's `5bcfaeb` — 180/180 failed on "not implemented"; the four mapper test files and `test/json.ts` unchanged since.
- Reviewer: approve-with-fixes; fixed 1 Important (`gameState` OVER → LIVE) and 3 minors (R position test, season-guard test + endpoint in its error, nhl.md paging line); minors parked.
- Rulings: 7 (summary error endpoint names, gameState validated in the mapper, client.ts/index.ts layout vs mapper names, optional-not-nullish raw fields, OVER → LIVE, season TOI float kept, mapper names to the parking lot).
- Follow-ups: S04a live run is the first check of PRE/LIVE/CRIT/OVER/PPD/CNCL and of null-vs-absent fields.

### Review fixes for PR #8 — 2026-10-17 — PR #8 (`s03-nhl-adapter`)
- Changed: an unknown `gameScheduleState` skips only its game (`mapScore`/`mapSchedule` return `warnings`; the old throw test now asserts skip + warning — owner decision); non-league game types dropped before the strict parse; period scores only for LIVE/FINAL games; `fetchRoster(client, { abbrev, externalId })`; boxscore stubs pushed in their own loop + `playedOrDnp`; unused `nhlUrls` summary builders deleted; `inspect` reuses `lookup`. +5 tests (411).
- Decisions: D-035 amended in place; `.claude/rules/adapters.md` (season-stats units, warn-and-skip exceptions); `SeasonStats.basis` comment.
- Declined: #5 recorder `-reg` URLs via `nhlUrls` (they must rebuild the committed fixtures' URLs; `limit=-1` fixtures ~400 KB); #7 `inspect` roster prints the fixture id as team id (owner: local tool, documented).
- Reviewer: approve; 0 findings; 3 doc minors fixed (PROGRESS shapes/count, status note, spec amendment line); its S04a question parked.
- CI: re-run on push.

### S04a — Ingestion jobs + recap CLI — 2026-10-18 — PR (`s04a-jobs-recap`)
- Changed: `apps/server/src/jobs/` (runner, schedule, results + backfill, roster, registry), `src/game-day-rows.ts`, `src/recap.ts`, `src/cli-args.ts`, `scripts/job.ts`, `scripts/recap.ts`; NHL `schedule-calendar` (fixture recorded 2026-10-18); `upsertGames` guards + checks, `upsertSeasonStats` kind check, `teamLookup`/`playerLookup`; PGlite lock + `resetPglite`; spike deleted; docs/sources updated. +96 tests (507).
- Decisions: D-036 (runner + locks), D-037 (ingestion rules), D-038 (game-day rows). Owner rulings: team list from `schedule-calendar`; the recap shows §4.1's rows through one function S06 reuses.
- Read these: `docs/superpowers/specs/2026-10-18-s04a-jobs-recap.md`, `apps/server/src/jobs/results.ts`, `jobs/roster.ts`, `jobs/runner.ts`, `src/game-day-rows.ts`, `src/db/games.ts`.
- Red/green per task (implementers wrote the tests); 9 tasks, one fix round (Task 8: no "Not in lineup" before the box score is stored).
- Reviewer: approve; 0 Critical/Important; fixed 2 minors in the final wave (empty roster = failed fetch; fallback stubs get no current team), rest parked.
- Rulings: 8 (in the PR briefing).
- Live (owner): roster + backfill 2026-10-15..16, recap matched nhl.com.
- Follow-ups: release-age exemptions; S04b decides corrections for backfilled games and catches runner DB errors.

### Review fixes for PR #9 — 2026-10-18 — PR #9 (`s04a-jobs-recap`)
- Changed: `gameDayRows` skips "Not in lineup" for a player with a line that day, breaks ties by public ID; `usGameDay` (shared, Pacific date) is the default date of `schedule` and `roster`; `loadRecap` turns 42P01 into "the database has no tables yet: run `pnpm job` … first"; `upsertGames` coalesces period scores instead of skipping the row (the guard test's start-time assertion flipped — owner decision). +13 tests (520).
- Decisions: D-037, D-038 amended in place; S04a spec amended.
- Deferred (parking lot): PGlite stale-lock race, failed-enrichment stubs never retried, `roster --date`, per-newcomer queries, duplicated date validation.
- Reviewer: approve; 0 findings; 2 doc minors fixed (stale line ref, spec roster default), 2 left as notes (a stale schedule can move a LIVE game back to SCHEDULED or older scores until the next results run).
- CI: re-run on push.

### S04b — Season stats, corrections, scheduler — 2026-10-18 — PR (`s04b-scheduler`)
- Changed: `src/jobs/season-stats.ts` + `currentSeason` (`db/games.ts`); corrections pass in `jobs/results.ts`; `src/scheduler/decide.ts` (pure) + `scheduler.ts` (`loadState`, `tick`, `startScheduler`); `main.ts`/`config.ts` (`SCHEDULER_ENABLED`); shared `latestStartedGameDay`/`previousGameDay`/`nextGameDay`; PGlite lock (no leak on a failed open, guard-file takeover, link-created lock); two `-reg-all` fixtures (`limit=-1`, 2 live requests). +120 tests (640).
- Decisions: D-039 (current season, stored players), D-040 (corrections, 12 h settled rule), D-041 (scheduler, no croner — owner ruling). 
- Read these: `docs/superpowers/specs/2026-10-18-s04b-scheduler.md`, `src/scheduler/decide.ts`, `src/scheduler/scheduler.ts`, `src/jobs/results.ts`, `src/jobs/season-stats.ts`, `src/db/client.ts`.
- Red/green per task (implementers); 6 tasks, one fix round (Task 6: D-041 claimed a graceful stop under tsx watch's 5 s kill).
- Reviewer: approve-with-fixes; fixed 2 Important in the final wave (lock appears with its pid in one step; the race loser reports "in use"), minors parked.
- Live (owner): season-stats 742 rows / 2 requests; scheduler ticks logged; found Ctrl-C leaving the lock (`process.once` + tsx's relayed second SIGINT) — fixed (`process.on` + guard), confirmed by the owner's Ctrl-C.
- Rulings: 7 (in the PR briefing).

### Review fixes for PR #10 — 2026-10-18 — PR #10 (`s04b-scheduler`)
- Changed: `results` corrections only for finals of the last 24 h (`RESULTS_WINDOW_MS`, moved to `jobs/results.ts`) unless `JobArgs.catchUp` — set by the scheduler's startup tick and by every manual `pnpm job results` (owner-agreed); a non-NHL run fails `corrections: … arrives in S05` with no request; ticks stay startup ticks until one completes; `latestStartedGameDay` takes `status` and skips POSTPONED/CANCELLED. "A correction happens only once" now runs its second pass with `catchUp` (the window would make it pass trivially). +13 tests (653).
- Decisions: D-040, D-041 amended in place.
- Deferred (parking lot): pre-S04b finals re-fetched once at startup (owner: note, not fix); daily slot counting any `job_runs` row; ENOENT lock race; `main.ts`/`job.ts` bootstrap; late NHL stat fixes (owner question).
- Declined: bounding `loadState`'s future games (a few ms per tick on local PGlite).
- Reviewer: approve-with-fixes; fixed 1 Important (no test that a later tick runs results without `catchUp`) and stale PROGRESS line refs; left 2 minors (the `cli-args` catch-up test repeats an expectation; an NBA run logs "arrives in S05" per day and for corrections).
- CI: re-run on push.

### Release-age cleanup — 2026-10-18 — PR (`chore-release-age`)
- Changed: `pnpm-workspace.yaml` loses the S00 `minimumReleaseAgeExclude` block (9 Expo SDK 58 exemptions, inert since 2026-10-17 20:00 UTC); `pnpm install --frozen-lockfile` passes without it. Known issues now empty.
- Decisions: D-041 amended in place (owner: UTC daily slots shifting an hour in Riga with DST is fine).
- Housekeeping: merged local branches `s04a-jobs-recap`/`s04b-scheduler` deleted, stale remote-tracking refs pruned; `main` now requires `verify (22)`/`verify (24)` (strict), set by the owner. The remote `slice-0-setup` (closed PR #2, the pre-plugin workflow) stays on purpose as a v2 to try that workflow again — don't delete it.

### S05 — ESPN NBA adapter + jobs — 2026-10-18 — PR (`s05-nba`)
- Changed: `apps/server/src/sources/espn-nba/` (schemas, mappers, `client.ts` with `espnUrls` + fetchers, byathlete paging with a 20-page cap), `src/sources/common.ts` (shared `parsePayload`/`lookup`), `src/jobs/adapters.ts` (one adapter per league; all `arrives in S05` guards gone), `--league nba`, `pnpm inspect espn-nba`, shared `countryFromName` + iso-codes name table, scheduler `lastRuns` per league + both leagues in `main.ts`; ESPN `teams` fixture recorded (1 live request); `docs/sources/espn-nba.md` budget; `.claude/rules/adapters.md` (NBA whole minutes). +227 tests (880).
- Decisions: D-042 (ESPN adapter rules), D-043 (league adapters, byathlete budget); D-041 amended (lastRuns per league). Owner ruling: `overview` fixture exempt from AC1.
- Read these: `docs/superpowers/specs/2026-10-18-s05-nba.md`, `src/sources/espn-nba/boxscore.ts`, `games.ts`, `client.ts`, `src/jobs/adapters.ts`, `src/scheduler/scheduler.ts`, `test/jobs-nba.test.ts`.
- Red/green: test-writer's `9a859f2` — 182/182 failed on "not implemented"; unchanged since. 7 tasks, no fix rounds.
- Reviewer: approve; 0 Critical/Important; minors parked.
- Rulings: 7 (in the PR briefing).
- Live (owner): roster nba (31 req), overrides in the DB, backfill + recap NHL + NBA for 2026-03-16, season-stats nba 474 rows / 12 req; follow-up aliases for 3 live spellings.

### Review fixes for PR #12 — 2026-10-18 — PR #12 (`s05-nba`)
- Changed: `countries.ts` (17 English short-form aliases; Kosovo/Korea/Virgin Islands stay null), `espn-nba` byathlete throws when the response's season or type isn't the one requested, `season-stats` job fetches each season type on its own (`partial` when some fail, `failed` when all do), `addDays` in shared `game-day.ts` (backfill's `nextDay` gone), one `getJson` in `sources/common.ts`. +29 tests (909).
- Review input: `/code-review` (8 comments) + an ultra review (4): fixed 4, deferred 3 (parking lot, "PR #12 review, deferred"), rejected 2 (NBA week all-or-nothing, a ruling; `SEASON_TYPE_IDS` kept, owner).
- Red/green: each fix red first for the right reason (null country, rows resolved instead of a throw, `addDays` not a function, PRE 404 stopping REG).
- Reviewer: approve-with-fixes; 1 Important fixed (the new season check would have stopped REG season stats all season behind a failing PRE); 2 minors left (check season on every byathlete page; a `countries.ts` comment overlaps its test's).
- Note: full `pnpm verify` timed out in PGlite hooks twice at load average ~20 (reviewer running tests in parallel); green when idle (parked flake).

### S06 — API: days, games, meta — 2026-10-19 — PR (`s06-api-days`)
- Changed: `packages/shared/src/contract/` (prefs query → `Prefs`, day/game/meta/health/error schemas), `apps/server/src/api/` (`createApp`, request logs without queries, error format, `/health`, `/v1/meta`, `/v1/days`, `/v1/games`), `main.ts` always opens the DB, `DayGame` + `seasonType`/`gameDate`/`periodScores`, `byStartTime`, `test/api-seed.ts` (real jobs over fixtures), `pnpm latency`; `src/app.ts` removed. +68 tests (977).
- Decisions: D-044 (API contract and routes), D-045 (dev server always holds the DB; amends D-041). Owner approved the design's 7 calls.
- Read these: `docs/superpowers/specs/2026-10-19-s06-api-days.md`, `src/api/day.ts`, `src/api/app.ts`, `packages/shared/src/contract/responses.ts`, `test/api-days.test.ts`, `test/api-seed.ts`.
- Red/green per task (implementer-written); 6 tasks, 2 fix rounds (seed ignored failed jobs; `dataUpdatedAt` test too thin).
- Reviewer: approve; 0 Critical/Important; 5 minors parked.
- Rulings: 2 (repeated unknown params ignored, per the spec; stronger `dataUpdatedAt` test).
- Live (on the owner's DB): curl day 2026-03-16 → Porziņģis + Silovs + 10 other games; `pnpm latency` p95 38.9 ms. The pre-existing `repositories.test.ts:371` flake failed once on main at session start, not since.

### Review fixes for PR #13 — 2026-10-19 — PR #13 (`s06-api-days`)
- Changed: `api/app.ts` onError: only a 400 `HTTPException` echoes its message, any other goes through the generic logged 500; `cli-args.ts` missing-date message is `missing --date YYYY-MM-DD` (latency reuses it); `api/day.ts` `dayGames` matches shown games by `publicId`, not object identity. +1 test (978).
- Review input: `/code-review` (8 comments): fixed 3, deferred 3 to S10 (parking lot, "PR #13 review"), declined 2 with replies (prev/next over all games per D-044; `loadGame` refactor same size).
- Red/green: the 500 test failed on `expected 404 to be 500`, the cli-args one on the old `recap needs` text; the `publicId` change keeps behavior (the exact game-list test guards it).
- Reviewer: approve; no findings.

### S07 — API: players, search, countries — 2026-10-19 — PR (`s07-api-players`)
- Changed: contract (`searchQuerySchema`, `idsQuerySchema`, player summary/detail, typed `seasonStatsEntrySchema`, `gameLogEntrySchema`, countries); `src/api/players.ts` (search, by IDs, detail), `src/api/countries.ts`; CORS on `/v1/*` + `CORS_ORIGINS` in `config.ts`; `packages/shared/src/client.ts` (typed client); `test/api-seed.ts` (NBA teams, Embiid/Towns, inactive Gustavsen, season stats). +94 tests (1072).
- Decisions: D-046 (search, player detail, countries, CORS, typed client). Owner: current players first in search; the game log includes DNP.
- Read these: `docs/superpowers/specs/2026-10-19-s07-api-players.md`, `src/api/players.ts`, `packages/shared/src/contract/responses.ts`, `packages/shared/src/client.ts`, `test/api-players.test.ts`.
- Red/green per task (implementer-written); 6 tasks, 1 fix round (hyphen test passed without the hyphen handling) + the final fix wave (client sorts pref lists; pin the 404 message).
- Reviewer: approve; 0 Critical/Important; 3 minors fixed, the rest parked; 2 owner questions (preseason stats, player ID in log paths).
- Rulings: 5 (byathlete cut `{pages:1, count:50}`; exact hyphen order; `?ids=` skips prefs parsing; async `app.request` wrapper; structural `FetchLike`).
- Live (owner's dev DB): search/detail/countries/CORS curls as in Current state; Merzļikins not in the dev DB (data gap). One re-review was dispatched on sonnet by mistake, stopped and re-run on opus.

### Review fixes for PR #14 — 2026-10-19 — PR #14 (`s07-api-players`)
- Changed: `api/players.ts` search translates hyphens in the query too (word-start rank) and sorts ties by last/first name under `collate "und-x-icu"` (PGlite's database collation is `C`: Ā, Č after Z); player detail calls `currentSeason(…, { skipPreseason: true })` (new option in `db/games.ts`), so the preseason keeps last season's stats (owner); `api/app.ts` `rejectRepeated` makes a repeated `q` or `ids` a 400 like a repeated pref (owner: "do the standard" — this API's standard); `client.ts` sorts `leagues` for `searchPlayers`/`countries` too. D-046 amended. +7 tests (1079).
- Review input: `/code-review` (8 comments): fixed 5, deferred 1 to S10 (parking lot: the `CORS_ORIGINS` default in production), declined 2 with replies (`Promise.all` for the game log: no measured need, PGlite serializes queries; a shared `toGameSummary`: the two inputs differ in shape and the contract type already fails typecheck on a missed field).
- Red/green: the 7 new tests failed on `200 to be 400` (×2), different URLs (×2), C-collation order, hyphen order and `[]` stats before the fixes.
- `pnpm verify`: two runs hit the parked PGlite timeout flake (a different `repositories.test.ts` test each time; the file passes alone), the third was green.
- Reviewer: approve; 0 Critical/Important; 3 minors: one parked (S10 preseason rebuild), two left (the older prefs-URL test could reuse `client(urls)`; the repeated-`q` test's `toContain('q')` is loose, its 400 carries it).

### S08 — App shell, settings, screenshot tooling — 2026-10-19 — PR (`s08-app-shell`)
- Changed: `apps/mobile`: tabs (`src/app/_layout.tsx`, `index`, `search`, `settings`), `src/theme.ts`, `src/state/prefs.ts` + `prefs-store.ts`, `src/api/`, `src/lib/{countries,errors,api-url,safe-storage}.ts`, `src/components/`, `scripts/screenshots.ts`; `apps/server/scripts/screenshot-api.ts`; shared `countryName`; `app.json` web output `"single"`; mobile tsconfig extends `expo/tsconfig.base.json` (Vitest couldn't resolve it). Deps: TanStack Query, Zustand, AsyncStorage 2.2.0, zod; dev Playwright, tsx. +46 tests (1125).
- Decisions: D-047. Owner: every country can be unticked; the row label is just the name (`aria-checked` carries the state); three topics to revisit for v2 (tab icons, countries list, default prefs).
- Read these: `docs/superpowers/specs/2026-10-19-s08-app-shell.md`, `src/state/prefs.ts`, `src/app/settings.tsx`, `src/app/_layout.tsx`, `scripts/screenshots.ts`.
- Red/green: test-writer red commit (41 tests failing on "not implemented"), then green; `safeStorage` tests came with Task 4. 7 tasks, 0 fix rounds; Task 7 = the screenshot review: 5 visual fixes with before/after (tab labels, row alignment, dark switch thumb, focus ring, disabled switch).
- Reviewer: approve-with-fixes; 1 Important fixed (rows had no `aria-checked` on web: RNW ignores `accessibilityState`); minors parked.
- Rulings: 10 (tsconfig `.json`, `safeStorage`, hidden tab icons + shared placeholder, node:http static server, export-based smoke, scratchpad temp dir, fresh implementer for visual fixes, 7th shot, keep the shortest-name rule, keep the ledger until handoff).
- Live: Android in Expo Go over LAN checked by the owner; README's LAN command fixed for Arch (`hostname -I` doesn't exist there).

### Review fixes for PR #15 — 2026-10-19 — PR #15 (`s08-app-shell`)
- Changed: `apps/mobile/src/lib/errors.ts` (ZodError/SyntaxError → "server had a problem"), new `src/lib/timeout-fetch.ts` wired in `src/api/client.ts` (10 s abort; RN OkHttp has no timeouts), shared `countryName` override map for 10 inverted iso-codes names (COD "DR Congo", PSE "Palestine", …; parking-lot item removed). D-047 amended. +16 tests (1141).
- Review input: `/code-review` (8 comments): fixed 3, declined 1 with a reply (memoize `countryRows`: the list is dozens of rows), deferred 4 with replies (`restorePrefs` → S12 note; root layout before hydration → S13; screenshots ports and 200-for-missing-asset → parking lot).
- Red/green: the new tests failed on the old message (×2), the old names (×10 + the comma guard) and a missing `timeout-fetch` module before the fixes.
- `pnpm screenshots`: 14 PNGs; API-down still shows the friendly error through the timeout wrapper. Not seen on a phone: the 10 s timeout against a dead LAN IP.
- Reviewer: approve; 0 findings; 3 minors fixed (parking-lot pointer, duplicate S12 line, the comment names `expo/fetch`), 1 left (searching "Democratic" no longer finds COD).

### Plan change: local-first until launch — 2026-10-20 — PR #16 (`plan-local-first`)
- Changed: SESSIONS.md (Overview; slices 5–7 reordered: S09 → S10a → S12 → S13 → S14a, then launch S10b → S14b → S11b → S15; S11a placeholder Play upload any time after verification; S13 no longer ships to the closed track; S09's local-use note), VISION §9/§11, WORKFLOW one-time setup, PROGRESS parking lot and two code `shortcut:` comments S10 → S10b.
- Decisions: D-048 (supersedes D-014).
- Read these: docs/SESSIONS.md (Overview, S10a, S11a, S10b–S11b), docs/DECISIONS.md D-048.
- Reviewer: approve-with-fixes; fixed 2 Important (S11a's console answers saved in `docs/store/console-answers.md` for S11b; the S09 backfill note says to stop the dev server first) and 3 minors (S11a criterion before S09, the production URL lives in DEPLOY.md, S10a probe wording).
- Owner: Play Console account created; identity verification pending.

### Review fixes for PR #16 — 2026-10-20 — PR #16 (`plan-local-first`)
- Changed: SESSIONS.md (S10a right after S09; S14a's deploy config manual-only until S14b; production `CORS_ORIGINS` owned by S10b with a criterion; S11b verify criterion; S09 sleep/catch-up note matches the scheduler), D-021/D-045/D-048 wording, `runner.ts`/`client.ts` comments S10 → S10b, PROGRESS PR #16.
- Review input: `/code-review` (8 comments): fixed 8 (owner: accept all).
- Reviewer: approve; 0 findings; 3 minors fixed (catch-up wording, CORS criterion, "docs only"), 1 handled here (this log entry).

### Plan change: v1 additions — 2026-10-20 — PR #17 (`plan-v1-additions`)
- Changed: SESSIONS.md (S09: `upcoming` rows in `/v1/days` + `pnpm recap`, criterion 4; S13: full box score via `/v1/games/{id}`, criterion 4, size L, prompt reads D-044/D-049 and `loadGame`), VISION §4.1/§4.5/§5/§10, PROGRESS "Revisit for v2" (team features, schedule horizon).
- Decisions: D-049 (amends D-038, D-044).
- Read these: docs/DECISIONS.md D-049, docs/SESSIONS.md §S09 and §S13, docs/VISION.md §4.1, §4.5.
- Reviewer: approve-with-fixes; fixed 4 Important (VISION §10 contract table; D-049 names amended decisions and the tests whose expectations change; `pnpm recap` prints upcoming rows; S13 prompt reads D-049 and `loadGame`) and 5 minors. Claude's calls: "favorites on top" = shown players (selection rule); a deselected-league game page shows the full box score with nobody marked; upcoming rows also cover a final game still awaiting its box score, shown as "Waiting for stats" (owner, PR #17 review).

### Review fixes for PR #17 — 2026-10-20 — PR #17 (`plan-v1-additions`)
- Changed: D-049 (FINAL-awaiting rows read "Waiting for stats"; D-038's played-elsewhere guard; both changing `game-day-rows.test.ts` tests named; `/v1/games` without a box score returns upcoming rows; box score adds shown players' "Not in lineup" rows, `rank()` order), D-038/D-044 marked "amended by D-049", SESSIONS §S09 (scope, `rowText` exhaustive switch, criterion 4) and §S13 (scope, criterion 4), VISION §4.1 (trade wording, future-day empty state, "Not in lineup" needs a stored box score), §4.5, §10; parking lot: no date bound on upcoming rows.
- Review input: `/code-review` (8 comments): fixed 8 (owner: "Waiting for stats" instead of dropping final-awaiting rows); 1 part deferred (date bound → parking lot).
- Reviewer: approve-with-fixes; fixed 1 Important (dangling "the one that stays" test reference in §S09) and 2 minors (VISION "Not in lineup" needs a stored box score; latest game day of the selected leagues).

### S09 — Main page — 2026-10-21 — PR (`s09-main-page`)
- Changed: `apps/mobile`: Today (`src/app/index.tsx`), `src/api/queries.ts` (`useMeta`, `useDay`), `_layout.tsx` (`focusManager` on `AppState`), components `day-stepper`, `game-card`, `player-row`, `other-games`, `day-message`, `src/lib/{format,day-message}.ts`, theme `textDisabled`, `scripts/screenshots.ts` (12 Today states × light/dark). Server: `gameDayRows` `upcoming` rows, contract row kind, `recap.ts` exhaustive `rowText`; shared `src/format.ts` (card text for app and recap). Fixture `nhl/boxscore/2025021067` recorded for the screenshot night. +103 tests (1244).
- Decisions: D-050. Owner: upcoming text "Not started" / "In progress" / "Waiting for stats"; cache in memory only (persisting on "Revisit for v2"); after the Android check, a night stays on its US game day with an English weekday marker ("Sat 04:00"); v1 English-only (languages on "Revisit for v2").
- Read these: `docs/superpowers/specs/2026-10-20-s09-main-page.md`, `apps/server/src/game-day-rows.ts`, `packages/shared/src/format.ts`, `apps/mobile/src/lib/format.ts`, `apps/mobile/src/app/index.tsx`.
- Red/green: test-writer red commits (7001c74, 1424e71), then green; the weekday marker and English weekday each red first (5 and 1 failing tests).
- Screenshots: first review found 5 issues (dark disabled stepper, unmuted non-stat rows, misaligned compact cards and banner, short button), fixed with before/after.
- Reviewer: approve (twice: at a847ef9 and after the weekday commits); 0 Critical/Important; 2 minors fixed (one date formatter per call, screenshot waits for "Sat 04:00"); the DNP sentence-case minor (`G League` → `g league`) left.
- Rulings: 3 (2026-01-17 row order, red-phase negative tests, `timeStyle: 'short'`).
- Live: Android in Expo Go over LAN checked by the owner (times, stats, Latest, pull to refresh, server off, weekday marker). Without the scheduler, finished games stay "Not started" until a results job runs (by design).

### Review fixes for PR #18 — 2026-10-21 — PR #18 (`s09-main-page`)
- Changed: `apps/mobile/src/api/queries.ts` (`dayQuery` with `keepPreviousData`, none without a date), `src/lib/day-message.ts` `refreshBanner` (meta `isRefetchError`), new `components/accent-button.tsx` (Try again now 48 px), GameCard's dead `compact` branch dropped, settings `shortcut:` restored; restored LIVE + stored box score test in `game-day-rows.test.ts`; new `apps/mobile/test/today-queries.test.ts` (real `QueryObserver`s). +5 tests (1249).
- Review input: `/code-review` (8 comments): fixed 6 (owner: stepper and banner), 2 deferred to the parking lot (pull to refresh's old-day fetch; Intl formatter caching).
- Red/green: the stepper and banner tests failed for the reviewed reasons, then passed; the restored test was the only one to fail when the branch was broken on purpose.
- Reviewer: approve; 0 findings; minor 1 (stepper points at the old day's neighbours while loading) to the parking lot, 2 minors left.
- Owner question: stepping to a day while offline on web now keeps the old day with the offline banner, where before a full-screen "can't reach" appeared.

### Fix: stale day after the startup catch-up — 2026-10-21 — PR #18 (`s09-main-page`)
- Owner found: opening the web app during the startup catch-up left a finished game "Waiting for stats" until the server restarted. The jobs were fine (11 box scores stored in 12 s); `stale-while-revalidate` let the browser hand the app its stale copy while it fetched the new one in the background (reproduced in Chromium). Android's OkHttp disk cache does the same within 60 s.
- Changed: day and game 200s send `public, max-age=0, s-maxage=60` (`apps/server/src/api/app.ts`), header test red then green, VISION §10, D-044 amended.
- Decisions: D-051 (owner picked the server header over an app cache-buster).
- Reviewer: approve; 0 findings; the CDN note went to the parking lot for S10b.

### Review fixes for PR #18, round 2 — 2026-10-21 — PR #18 (`s09-main-page`)
- Changed: `dateParamFor` (stepping onto the latest day drops `?date=`; before, ‹ then › pinned Today to it), ‹/› disabled while the next day loads, shared `dnpText`/`sentenceCase` (`pnpm recap` now prints "DNP — Coach's decision" like the app), shared `localDate`, one `runSeedJob` for the seeds and the screenshot API; `api-meta` dataUpdatedAt cases get 30 s (they migrate their own PGlite; failed once at 5.6 s). +9 tests (1258).
- Review input: `/code-review` (10 comments): fixed 5, 2 already parked (pull-to-refresh old day, Intl formatters), 1 parked (a failing stepped-to day hides the stepper), 2 declined on their threads ("No games yet." pull to refresh; sharing score/status words with the recap).
- Reviewer: approve; 0 findings; 3 minors left (day-message buttons still work while loading, arrows grey briefly on a prefs change, `localDate`'s device-zone default untested).
- Owner: Android rechecked; the offline-step question is settled (keep the old day, name the day that didn't open) and queued as a small fix in S10a.

### S12 — Search, favorites, hidden — 2026-10-21 — PR (`s12-favorites`)
- Changed: `apps/mobile`: Search tab (`src/app/search.tsx`), Favorites/Hidden cards with Remove + Undo in `settings.tsx`, `src/state/prefs.ts` (`Mark`, `markOf`, `setMark`, toggles; `restorePrefs` drops only bad IDs) + store actions, `src/lib/players.ts`, `src/api/queries.ts` (`useSearch`, `usePlayers`), components `search-field` (shared with the country search), `player-item`; `placeholder.tsx` deleted; `scripts/screenshots.ts` (9 new states incl. the favorite/hide flows). +59 tests (1317).
- Decisions: D-052. Owner: favorites/hidden never in the page URL; a deselected league is gone from Search and both lists; everything else delegated to Claude.
- Read these: `docs/superpowers/specs/2026-10-21-s12-favorites.md`, `src/state/prefs.ts`, `src/lib/players.ts`, `src/app/search.tsx`, `src/app/settings.tsx`.
- Red/green: test-writer red commit 2ccfb27 (46 failing on "not implemented", 4 restore cases on value), then green. 6 tasks, 2 fix rounds (offline unreachable after the first search; flow-hidden's gone-check before Today was on screen).
- Reviewer: approve, 0 findings, at 64c3458 and again at handoff over 0cede1a; its doc minor fixed (spec amended for the star-first row), task minors parked.
- Rulings: 5 (restore test row replaced, silent 200 cap, league filter, optional live check in Task 4, deferred minors + empty-copy note).
- Live: Android checked by the owner (criteria 2–4); found Undo missing on Android (old mark read inside a state updater) and Hide louder than the star — both fixed in 0cede1a, not yet rechecked on the phone.

### Review fixes for PR #19 — 2026-10-22 — PR #19 (`s12-favorites`)
- Changed: `apps/mobile/src/lib/players.ts` (`listRows` keeps only requested IDs; new `listView`; `searchView` errors only without data), `src/api/queries.ts` (search placeholder dropped on a league change), `src/state/prefs.ts` (`restorePrefs`: an ID in both lists stays only in hidden), `settings.tsx` (count waits for the list; "None of your favorites play in the leagues you have on."), theme `font.icon`; after the handoff review, a placeholder with no requested row reads as loading, not "none shown". +13 tests (1330).
- Review input: `/code-review` (9 comments): fixed 8 (the two stale-list comments by one `listRows` filter), deferred 1 (Caption / touch-target duplication → parking lot, at S13's third copy). Decisions by Claude on the owner's say-so.
- Red/green: 15 new or changed tests failed (old `listRows` signature, missing `listView`, old refetch/league/restore behaviour, the placeholder flash), then passed.
- Reviewer: approve; 0 findings; minor 1 fixed (placeholder flash), 2 notes left (one cited test passes on the old code at runtime; the none-shown copy also covers IDs the server no longer knows).

### S13 — Player page + game page — 2026-10-22 — PR #20 (`s13-player-game`)
- Changed: server `boxScoreRows` (`src/game-day-rows.ts`, per-player rule shared with `gameDayRows`), `loadGame`, contract `boxScoreRowSchema` (`shown`), `test/api-seed.ts` `seedMixedNight`; app routes moved under `src/app/(tabs)/` with a root Stack (`anchor: '(tabs)'`), `player/[id].tsx`, `game/[id].tsx`, `src/lib/{player-page,game-page}.ts`, components `card`, `caption`, `mark-button`, `skeleton`, `period-table`; GameCard header, PlayerRow and PlayerItem pressable; `useGame`/`usePlayer`; 17 new screenshot states. +48 tests (1378).
- Decisions: D-053. Owner: the player/game ID stays in the request-log path (a viewed page isn't a stored preference); design approved; the repeated team abbrev and "0.0" at 0 GP kept for v1, game page visuals on "Revisit for v2".
- Read these: `docs/superpowers/specs/2026-10-22-s13-player-game.md`, `apps/server/src/game-day-rows.ts`, `apps/mobile/src/lib/player-page.ts`, `src/lib/game-page.ts`, `src/app/game/[id].tsx`, `src/app/_layout.tsx`.
- Red/green per task (implementers wrote the tests). 4 tasks, one fix round (Task 4: period-table widths ignored the font scale; the header showed the route name before load).
- Reviewer: approve; 0 Critical/Important; 5 optional minors parked.
- Rulings: 8 (in the PR briefing).
- Live: not yet checked by the owner (web reload in a real browser, Android).

### Review fixes for PR #20 — 2026-10-22 — PR #20 (`s13-player-game`)
- Changed: `apps/mobile/src/api/queries.ts` (`retryQuery`, the QueryClient default in `_layout.tsx`: once, never a 404), `src/lib/game-page.ts` (`periodTableLabel` names each period for screen readers), `src/components/mark-button.tsx` (`MarkToggles`, the ★/Hide pair of Search and the player page), `pageId` moved to `src/lib/format.ts`; server `boxScoreRows` runs the per-player rule only for this game's players and shown players (5.0 → 0.46 ms on a 1,100-player night); `.claude/rules/mobile.md` query keys include the preferences the request sends. +5 tests (1383).
- Review input: `/code-review` (9 comments): fixed 6; declined 2 with replies (a line of a team in neither side failing the game page: `upsertStatLines` rejects it on write, rule 2 wants it loud; "0.0" at 0 GP: owner's v1 call); deferred 1 (page state duplication → parking lot). Decisions by Claude on the owner's say-so; D-053 amended.
- Red/green: the 404 retry test failed on `expected 2 to be 1`, the label tests on the old wording; the `boxScoreRows` speed-up keeps the existing tests green (no deterministic red for speed).
- Reviewer: approve; 0 findings; minors fixed (`retry: 1` in PROGRESS and D-053; the declined reason recorded in D-053).
- Verify under load: with a second vitest beside it (load ~20), PGlite hooks time out in server suites the change doesn't touch (parked); alone it is green.

### S10a — Hosting choice + upstream probe — 2026-10-22/23 — PR #21 (`s10a-hosting-probe`)
- Changed: `apps/server/src/probe.ts` + `scripts/probe.ts` + `test/probe.test.ts` (the spike made a tested module; `probe` scripts in both package.json); `apps/mobile/src/lib/day-message.ts` (`refreshBanner(meta, day, requested, shown)` → `{ text, retry }`), `src/app/(tabs)/index.tsx` (kept day, banner Try again, stepper grey only while loading), `test/today-queries.test.ts`, `scripts/screenshots.ts` (2 states). +13 tests (1396).
- Decisions: D-054 (Linode Nanode, owner), D-055 (kept day; owner agreed both edge cases: same date → "showing saved data", the latest day failing = any step, Latest stays marked).
- Hosting research and probe runs were done in an earlier chat (owner pasted memo data and output); not repeated.
- Read these: `docs/superpowers/specs/2026-10-22-s10a-hosting-probe.md`, `apps/server/src/probe.ts`, `apps/mobile/src/lib/day-message.ts`, `src/app/(tabs)/index.tsx`.
- Red/green per task (implementers wrote the tests); 2 Today tests pin library behaviour and were never red. 3 tasks, no fix rounds.
- Reviewer: approve; 0 Critical/Important; 2 optional minors fixed (shortcut comment, flake note); a `pnpm probe` line in CLAUDE.md was added and then dropped (owner: SESSIONS.md and PROGRESS are enough); the rest left.
- Rulings: 3 (in the PR briefing).
- Live: not yet checked by the owner on Android.

### S10a review fixes — 2026-10-23 — PR #21 (`s10a-hosting-probe`)
- Changed: 8 `/code-review` comments: 6 fixed red/green, 2 parked (probe schema-drift check; kept old-prefs day's ‹/› and moving the kept day beside `useDay`). Today: a step toward the failed day retries it (screenshot `after` check on `today-step-failed`); a same-date prefs error offers Try again (the S10a test's `retry` changed false → true, owner-delegated, D-055). Probe: `usGameDay`, October season cutoff, ms includes the body, FAIL column aligned. +4 tests (1400).
- Reviewer: approve; 0 findings; 2 minors fixed (ms taken before JSON parse, season comment), 1 left (a plain refetch error still has no Try again).

### S14a — Web build as a home-screen app (local) — 2026-10-23 — PR #22 (`s14a-web-build`)
- Changed: `pnpm build:web` (`expo export -p web` → `apps/mobile/dist/`), `pnpm serve:web` (`scripts/serve-web.ts` on :8090; the static server moved from `screenshots.ts` to `scripts/web-server.ts` + `test/web-server.test.ts`, 5 cases incl. traversal and a malformed `%`); `public/index.html` + `manifest.json` + icons from `assets/icon.svg` via `scripts/icons.ts` (incl. a padded maskable 512); `/install` help page; `wrangler.jsonc` + `.github/workflows/deploy-web.yml` (manual only). +5 tests (1405).
- Decisions: D-056 (Cloudflare Workers static assets; owner chose Cloudflare, Workers over classic Pages was Claude's call). S14b in SESSIONS.md gains the bought-domain re-check (owner).
- Read these: `docs/superpowers/specs/2026-10-23-s14a-web-build.md`, `apps/mobile/scripts/web-server.ts`, `apps/mobile/public/index.html`, `apps/mobile/scripts/icons.ts`, `.github/workflows/deploy-web.yml`.
- Red/green: the web-server tests failed on the missing module first. 5 tasks, no fix rounds; `pnpm screenshots` 92 PNGs plus a manifest/icon content-type check.
- Reviewer: approve-with-fixes (ufw port 8090 for the phone check, docs), all 6 fixed; the handoff re-review after the icon change: approve, 0 findings; minors left (see the PR briefing).
- Live: owner's Android phone check over the LAN passed (Today, deep-link reload, Search ☆, light/dark, `/install`, home-screen shortcut). Icon: blue → charcoal for v1 after trying orange and night-sky versions (owner); the maskable copy's letters at 0.72 after the first shortcut showed them oversized. Not checked: iPhone, a standalone install (HTTPS, S14b).
- Rulings: 2 (in the PR briefing).

### S14a review fixes — 2026-10-23 — PR #22 (`s14a-web-build`)
- Changed: 5 `/code-review` comments: 4 fixed, 1 declined with a reply. `web-server.ts`: a missing `index.html` (a rebuild while serving) answers 500 instead of crashing `pnpm serve:web` (red/green: the new test hung on ENOENT first; parking-lot item removed); `serve-web.ts`: a taken port prints one line, exit 1 (checked by hand); `deploy-web.yml`: the job runs only on `main`; `wrangler.jsonc`: dead `$schema` line removed. +1 test (1406).
- Declined: the web-server test's loopback server vs "No network, ever" — the server is the unit under test, in-process on 127.0.0.1; the rule targets real/upstream network (reviewer agreed).
- Reviewer: approve; 0 findings; 2 minors left (the `.catch` also covers the `.then` body; every index.html read error says "run pnpm build:web").

### S10b — Deploy the backend — 2026-10-25/26 — PR #23 (`s10b-deploy`)
- Changed: `Dockerfile`, `deploy/` (`compose.yaml`, `Caddyfile`, `.env.example`, `deploy.sh`), `docs/DEPLOY.md`; `/health/data` (`api/data-health.ts`), `/v1` rate limit (`api/rate-limit.ts`), production config guard (`config.ts`), `main.ts` startup/shutdown order, results job's 24 h retry bound, NBA adapter fixes from live data (nullable position, migration 0001), byathlete passes.
- Decisions: D-057 (deploy shape, own domain), D-058 (`/health/data` + UptimeRobot), D-059 (rate limit), D-060 (NBA box-score leniency). Owner: deSEC was closed to new `.dedyn.io` names, so `adveis.dev` was bought; NBA fixes done in-session.
- Read these: `docs/superpowers/specs/2026-10-25-s10b-deploy.md`, `docs/DEPLOY.md`, `apps/server/src/api/data-health.ts`, `deploy/compose.yaml`, `apps/server/src/sources/espn-nba/boxscore.ts`.
- Host (owner, from checklists): Linode created, hardened (keys-only SSH, ufw, swap), Docker, `.env`, ship, probe 14/14, rebuild, UptimeRobot; criteria 1, 2, 4, 6, 7, 10 pasted; 8 on PGlite + host.
- Live findings: two ESPN box-score shapes broke games on night one (fixed, refetched); ORL@NY's MIN `"-"` caused a 02:02–02:33 UTC data alert; NBA season stats truncated by page shifts (fixed).
- Red/green throughout; 6 SDD tasks, 1 final fix wave; three scoped reviews of the live fixes; final whole-branch review: approve, 0 findings, doc minors fixed.
- Open: criterion 9 re-check on 2026-10-27 morning (DEPLOY.md §7 query B). Rulings: 12 (in the PR briefing).

### S10b review fixes — 2026-10-26 — PR #23 (`s10b-deploy`)
- Changed: 8 `/code-review` comments: 4 accepted, 2 parked, 2 declined with replies. `/health/data`'s schedule rule is per league (`NBA: no successful schedule run in 50 h`; one league's success hid the other's failures); the results job's 24 h window now also bounds games stuck SCHEDULED/LIVE (their day was picked forever, so a failing box score that day kept every run partial; old `shortcut:` removed); `shortcut:` comment on the rate limit's IPv6 /64 bypass (no AAAA record today); a comment that the SQL window is only a prefilter. Red/green: +3 tests (1471); one results test's clock moved to 4 h after its game's start.
- Docs: D-058, DEPLOY.md §8 (reason text; a restart re-polls a stuck game), current state.
- Parked: rule 1's false alarm for a late or multi-OT LIVE game; `db/client.ts` → `jobs/runner` logger import.
- Declined: `deploy.sh` caddy-reload race and rollback (first start goes through §2.8 + §5; §4 covers rollback); `Promise.all` in `loadDataHealth` (a 5-min probe).
- Reviewer: approve; 0 findings; 1 minor fixed (DEPLOY.md §8 restart pointer), 1 left (the schedule rule checks every league, which the scheduler always runs).
- CI: re-run on push. The host still runs 741cd39: the per-league rule goes live with the next deploy.

### S14b — Web go-live — 2026-10-26/27 — PR (`s14b-web-live`)
- Changed: `apps/mobile/wrangler.jsonc` (custom domain `ourplayers.adveis.dev`, `workers_dev: false`), `.github/workflows/deploy-web.yml` (push trigger on `main` with paths, `WRANGLER_SEND_METRICS=false`), Settings → About "Add to Home Screen" link on web (+ `settings-install-link` screenshot flow), `docs/DEPLOY.md` §10 "Web app".
- Decisions: D-061 (custom domain only; first deploy from the laptop because the workflow deploys only `main`). D-056 marked partly superseded.
- Read these: `docs/superpowers/specs/2026-10-26-s14b-web-live.md`, `apps/mobile/wrangler.jsonc`, `.github/workflows/deploy-web.yml`, `docs/DEPLOY.md` §10.
- Owner: Cloudflare token + repo secrets, `wrangler login`; Claude set `WEB_API_URL`, built, deployed (after the owner's go), ran the curls and a headless-browser check, `wrangler logout`. Owner checked PC, Android Chrome and the Android home-screen install.
- 2 SDD tasks, no fix rounds; final whole-branch review: approve, 0 findings; 3 doc minors fixed at handoff, 3 parked.
- Open: iPhone check (owner, with a friend; separate fix session if needed); the first CI deploy after the merge.
- Rulings: 2 (in the PR briefing).

### chore — Plan S16 (security audit) and S17 (visual overhaul) — 2026-10-28 — PR (`chore-plan-s16-s17`)
- Changed: `docs/SESSIONS.md` (Overview rows, §S16, §S17 with prompts; order S16 → S17 → S11a → S11b → S15; S11a uses S17's icon; S11b/S15 re-run the security checks), D-062, D-063 (D-048 marked amended), VISION §12 security line, WORKFLOW.md plugins/cheat sheet/sources, three "Revisit for v2" items moved to S17, `.gitignore` `design-refs/`, `.claude/settings.json` (+`claude-security`, `frontend-design`, `expo`).
- Research: Claude's security review complements scanners and is not hardened against prompt injection; Anthropic's `claude-security` plugin scans the whole repo with independent verifiers (built-in `/security-review` covers only a branch diff); AI-made UI needs references, a committed direction, tokens first and a fresh-eyes screenshot review.
- Outside the repo: Dependabot alerts and CodeQL default setup enabled (owner OK); trivy/zizmor via mise (Omarchy's mirror 404'd them), gitleaks/nmap via pacman (owner).
- Final review: approve-with-fixes; 10 Important fixed (gitleaks `--redact`, trivy misconfig scanners and no Compose support, no `deploy.sh` for the image scan, motion without Reanimated, contrast test scope, game-page text tweaks in S17, S11a/S11b/S15 follow-ups, mockup PNG path, expo plugin hooks documented); minors mostly folded in.
- Code review (PR #25): 10 findings fixed — S11a moved to slice 7 after S17 and builds against the production API (S11b no longer sets the URL), slice 7 intro rewritten, S16 scans dev deps (`pnpm audit` without `--prod`), trivy skips `node_modules`/build output/dev DB/local `.env`, wrangler on the supply-chain checklist, D-062's Trivy/Compose wording, deny rule `Bash(npx *submit-expo-feedback*)` (checked: a matching command is denied), Current state trimmed.

### S16 — Security audit + fixes — 2026-10-30/31 — PR (`s16-security-audit`)
- Audit: scanners on `b2e66ca`, a `/claude-security` codebase scan (high effort; 3 Medium, all `.claude/settings.json`), manual checklist (API/web live, host over ssh, Android, accounts, supply chain). 26 findings (A1–A3, P1, C1–C4, W1, H1, D1–D3, I1, I2, S1, AN1, T1–T3, G1, Q1, X1–X3); owner agreed all proposed decisions 2026-10-31.
- Changed: `apps/server/src/api/app.ts` (`secureHeaders`), `apps/mobile/public/_headers`, `.claude/settings.json`, `ci.yml`/`deploy-web.yml` (SHA pins, `persist-credentials: false`, `production` environment, `pnpm exec wrangler`), new `audit.yml`, `Dockerfile` (trixie, no npm), `deploy.sh --pull`, `pnpm-workspace.yaml` (overrides, `audit`, `minimumReleaseAge`, `allowBuilds`), `app.json` permissions, new `docs/SECURITY-CHECKS.md`, DEPLOY.md, D-064.
- Owner steps: environment + rolled token, fork-PR approval, CodeQL dismissal, sshd hardening, image refresh (Caddy needed `--force-recreate`), API deploy `386b8b4`, live re-check, ponytail `ref` in user settings; all gh writes now ask (owner).
- 9 SDD tasks, 2 fix rounds; final review approve-with-fixes → clean; a second whole-branch review at handoff after the owner-step commit.
- Rulings: 5 (in the PR briefing). Open: web live re-check, old repo secrets, SHA-pinning setting, Audit run, API redeploy from `main` (Current state).

### S16 review fixes — 2026-10-31 — PR #26 (`s16-security-audit`)
- 6 `/code-review` comments: 3 fixed, 3 declined with replies.
- Fixed: zod's `new Function` probe tripped the CSP on every page load (reproduced in Chromium against `wrangler dev`) → custom entry `apps/mobile/index.ts` sets `jitless` before `expo-router/entry`; `deploy-web.yml` refuses a `WEB_API_URL` that isn't `_headers`' `connect-src`; `audit.yml` also audits the server's production deps at moderate (SECURITY-CHECKS §1–2).
- Declined: `.env.example` blocked by the deny rules (it reads fine), wrangler installed everywhere (that is C4's lockfile pin), the exact-string CSP test (exact values are the convention; the deploy guard covers a wrong origin).
- Checks: `pnpm verify` green (1482 tests); `pnpm screenshots` still show data.

### chore — post-S16 checks — 2026-10-31 — PR #27 (`chore-post-s16-checks`)
- Docs only: Current state records the post-merge steps (web deploy via the `production` environment, Observatory A+, clean console, old repo secrets deleted, SHA pinning required, Audit run green, API redeployed from `main` as `558d8b7`) and the owner's iPhone check (Safari and the home-screen install OK, closing S14b criterion 1); the S16 spec's C1, C2 and W1 rows now record the after-merge steps too.

### S17 — Visual overhaul — 2026-11-01/02 — PR (`s17-visual-overhaul`)
- Changed: `apps/mobile` only (+ lockfile): `src/tokens.ts` + `theme.ts`, Instrument Sans (`@expo-google-fonts/instrument-sans`, `expo-font`) and Ionicons (`@expo/vector-icons`), new `Plate`, `StatTable`, `DayStrip`, `LatestPill`, `Section`; Today, player, game, Search, Settings and Install restyled; `DayStepper` and `PlayerRow` removed; icon/adaptive/monochrome/splash/web icons from `assets/icon.svg` (`scripts/icons.ts`); `app.json` without Expo defaults. Docs: design doc with mockups, tokens, before/after shots; D-065.
- Named text changes: commas instead of middots, `'0.0'` → `'–'` at 0 GP, `gameWhen` comma, Today's title "Monday, March 16"; screenshot-flow edits each covered by a plan step or a ledger ruling.
- Owner phone check (Expo Go, light/dark, largest font) found an invisible tab bar on Android (`height: 'auto'`) and a wrapping SV% "1.000"; owner change requests done in-session: no stacked rows, DNP rows in the name column, countries alphabetical in a scrolling box, search clears on tab switch (flow-checked), clear buttons, bigger checkmark/x, a "schedule loaded about a week ahead" message; v2 idea "Infinite calendar days".
- 11 SDD tasks over two sessions (fix rounds: T4 2, T6 1, T7 1); final review approve-with-fixes (log-row date in the label, box-score check, scheduled plate status, strip `aria-current`) → clean; handoff review of the owner-check commits: 1 Important (the tab-switch check reloaded the page and couldn't fail) fixed and proven red, 3 minors fixed, rest parked.
- Rulings: 22 (in the PR briefing). Open: desktop browser check and web icons after the deploy; adaptive icon/splash at S11a.

### S17 review fixes — 2026-11-02 — PR #28 (`s17-visual-overhaul`)
- `/code-review` left 10 comments. Fixed (7): status bar inset on Search and Settings (2 comments; owner reproduced it on Android, fix not rechecked on the phone), "yet" schedule message after the season (D-066), switch thumb contrast (1.76:1, now dark brown, owner approved), banner text flush in its box, Latest pill's label now its visible text, tab bar sizes named and pinned by a test. Deferred (2, parking lot): layouts per group in one card, duplicated row builder. Rejected (1, replied): `useFade` hook.
- Learned: expo-router zeroes safe-area insets on web; a first flow check for the inset failed before and after the fix, so it proved nothing and was dropped.
- Reviewer: approve-with-fixes; 1 Important fixed (Settings after-shots still showed the white thumb), all 5 minors fixed. `pnpm verify` green (1557 tests), `pnpm screenshots` 94 shots.

### fix — NBA `MIN "-"` alert and a second re-fetch — 2026-11-03 — PR (`fix-nba-min-dash`)
- Incident: data monitor red 06:04–08:12 EET. `nba-401909914` (NO@MEM) went final at 03:40 UTC and 15 NBA runs were partial on `malformed MIN "-"` (Mashack 4683934) until ESPN changed the row (06:10 UTC, later `MIN` `"0"`, `STL` `"1"`). The other 18 games loaded normally; no Latvian rows in that game. The original payload wasn't seen: only the error and the corrected row.
- Changed: `espn-nba/boxscore.ts` (D-067, owner: every stat treated the same); `correctionDue` in `jobs/results.ts`, read by the job and `decide()`, `loadState` loads finals up to 48 h old (D-068); `docs/sources/espn-nba.md`, DEPLOY §8 (a partial run logs at `info`), VISION results row, D-040/D-060 headers. No fixture and no migration.
- Tests: +16 net (1573). Two changed on purpose: the `loadState` "old corrected" case moved to 48 h (+ a 27 h test) and "a correction happens only once" → "the 6 h correction…", checked at 26 h; the old `MIN "--"` + points throw now expects 0 minutes + 12 points (owner).
- Reviewer: approve, 0 Critical/Important; minors fixed (stale comment, overclaim in D-067, an NBA case for the second re-fetch); one left (no job-level case for a late catch-up, `decide` covers it).

### fix-nba-min-dash review fixes — 2026-11-03 — PR #29 (`fix-nba-min-dash`)
- `/code-review` left 10 comments. Fixed (8): a re-fetch failing 24 h+ after the final warns instead of making the run partial; a `MIN` dash warns when the row has stats and never replaces stored minutes (`minutesUnknown`); scheduled retries run until 48 h for both re-fetches; no 48 h cap on catch-up runs, so the `shortcut:` is gone; `loadState` loads every final at startup; the moved test is back at 30 h; tighter SQL prefilter, `Omit<SchedulerGame, 'league'>`, the `MIN` check at its call site.
- Declined with replies (2): a dash in another stat stays loud (owner); re-fetching only NBA rows at 0 minutes (owner wants a general safety net).
- Corrected: the first version said every restart would re-fetch the season without a cap. That was wrong: each game is owed once, so the cost is one batch on the first deploy. Also wrong: "the row must have had a non-zero stat": `STL` `"-"` would have given the same error.
- Tests: +10 net (1583), red/green. Changed on purpose: the 24 h and 48 h boundary cases in `jobs-results` and `decide`.
- Reviewer (these fixes): approve-with-fixes; 1 Important fixed (a failed late re-fetch left no trace in `job_runs`: `counts.correctionsFailed`); minors fixed (2 stale comments, D-040/D-067 wording, warning text, an outage note); 1 left (the unused `loadState` clause, Parking lot).

### chore — state after PR #29 — 2026-11-03 — PR (`chore-post-pr29-state`)
- Docs only: Current state records the `e756fdc` deploy and its first-start batch (108 games re-fetched, 134 lines changed, no failures) and the owner's S17 look check on web, Android and iOS; the two post-merge bullets are gone.

### Plan change: one S11 — 2026-11-03 — PR (`plan-s11-merge`)
- Changed: SESSIONS.md (Overview, slice 7 intro, §S11a and §S11b → §S11, new "Between S11 and S15", §S15 "When"), VISION §11, SECURITY-CHECKS, WORKFLOW, DEPLOY and D-048 point at S11.
- Decisions: D-069. S11 ends when the closed-track release is submitted and the tester list is ready; recruiting is outside any session.
- Code review (PR #31): 9 findings fixed. The closed-track submission moved to after the merge (owner), S15 got the same split, and the security re-run, internal-track setup and rejection path were tightened. New `docs/store/play-requirements.md` holds Google's rules as of today (owner asked); it found the missing in-app privacy link.
- Reviewer: approve-with-fixes; 3 Important fixed (one end condition everywhere, Play listing graphics named in S11, owner steps and the security re-run's order marked), 4 minors fixed (other console answers, D-062 pointer, privacy page live before the merge, no tester data in S15's answers).

### S11 — Google Play closed test — 2026-11-04 to 2026-11-23 — PR (`s11-closed-test`)
- Changed: package `dev.adveis.ourplayers` (D-070), `eas.json` (remote version codes, pnpm pinned on builders), EAS project link; `public/privacy.html` + Settings → About link (`src/lib/links.ts`); `docs/store/` (listing, data-safety, app-content, testers, release, graphics, play-requirements re-read); `scripts/store-graphics.ts`, `pnpm screenshots --store`; launcher icon/splash at 70%; Hono and node-forge updates.
- Truth fixes found while writing the policy: the API's 500 log held a failed query's params (now only the SQLSTATE code); Caddy's log could hold client IPs via `X-Forwarded-For` and the `error` field (both filtered, proven on a local rig). D-071.
- Decisions: D-070, D-071, D-072. Owner: target audience 13+, no deletion badge, manual uploads, automatic protection on, 70% icon.
- Owner steps done: email routing, EAS login, first build (failed on Corepack, fixed), internal track, phone check, keystore backup, security re-run (results in Current state).
- Reviews: 4 SDD tasks (each 1 fix round); final review approve-with-fixes (log purpose on the page, Caddy `error` field) → fixed and re-reviewed; handoff review approve-with-fixes (release guide promoted the old AAB) → fixed.
- Rulings: 18 (in the PR briefing).

### S11 review fixes — 2026-11-23 — PR #32 (`s11-closed-test`)
- `/code-review` left 8 comments. Fixed (6): a failed query's 500 also logs its SQL (`$n` placeholders only), so it can be debugged; one shared broken test DB instead of three; `store-graphics` checks the icon's viewBox before cropping and falls back to `convert` (Ubuntu's ImageMagick 6); `--store` empties its folder first; the `runAfter` flag is gone.
- Declined with replies (2): Postgres's own log (its parameter list and `STATEMENT:` lines hold no values: `log_parameter_max_length_on_error` 0, `$n` placeholders; only a cast error's message quotes a value, and no preference or search value is ever cast: search goes to `strpos` on text, countries and IDs compare with text columns, leagues pass a zod enum; 0 ERROR lines in 30 days on the host); `openURL`'s rejection (no realistic case, and a silent catch hides errors).
- Graphics unchanged by the script fixes (re-run: 0 pixels differ). Tests: 1616, the query-logging case red first.

### docs-post-s11 — S11 after merging and docs fixes — 2026-11-23/24 — PR #33 (`docs-post-s11`)
- Owner walk (with Claude): API `e084017` deployed, Caddy recreated once, log greps `0`; privacy page live; EAS build 4 (versionCode 4, 70% icon) passed §4.4 and the phone check; Play account: public developer email → `ourplayers@adveis.dev`, non-trader declared (Google shows the legal name for every personal account, D-073); App content, Data safety (preview matched `data-safety.md`), category, listing and graphics; closed track with all countries and a "Testers" list; submitted 2026-11-24. Advertising ID was missed in the walk and caught by the console; the portrait-only warning was ignored (parking lot).
- Changed: `docs/store/app-content.md` and `play-requirements.md` (the "EEA non-traders show only email and country" claim was wrong; real console paths), the privacy policy's server sentence without the SSH detail, a new README, a note in the S11 design.
- Decisions: D-073 (Play shows the owner's legal name; the public email is the support address).
- Reviewer: approve, no findings; 2 minors fixed. `/code-review` left 6 comments, all fixed: the README's "no analytics" now matches the Data safety form, the policy keeps "log in … and read its logs" (Linode has infrastructure access), "by invitation only" instead of "ask for an invite", the screenshot facts restored, and this entry's missing lines.
- CI: green. Follow-ups: Google's review of the closed track; the portrait-only item in the parking lot.

### docs-s18-design-loop — planning S18, the design loop — 2026-11-24 — PR (`docs-s18-design-loop`)
- Owner: the closed track was approved; before recruiting, they want to see Claude's own design and UX limit, unattended, with scope (c) (look, layout, wording, interactions, new screens from existing data).
- Added: SESSIONS §S18 (polish rounds → breakthrough rounds judged by a blind A/B critic → stop after three losses or ties; no-churn rule; 40-round cap; keep / keep some rounds / drop), D-074, a CLAUDE.md pointer (S18's rules win for that session), the `design-critic` agent, `.mcp.json` with `@playwright/mcp@0.0.86` (enabled in project settings, output gitignored), WORKFLOW.md's MCP and agent lists.
- Owner: opened the opt-in link; bought Mobbin Pro quarterly and signed in to its user-scope MCP (search checked: iOS and web only, use deep mode).
- Reviewer: approve-with-fixes; all 6 Important fixed (compare mode made truly blind; breakthroughs limited to what shows in shots; ties count toward the stop; reverted breakthroughs exempt from no-churn; `/ponytail lite` as an owner step; partial keep redoes the captures, a keep uploads the new listing graphics) and 4 of 5 minors (token grep inline, Android permissions logged, web fallback, stale docs). Left: the critic agent has no tool restriction (Edit is possible, the agent is told not to), because an MCP-tool allow list in agent frontmatter wasn't verified.
- Verify: 78 files, 1616 tests (`--maxWorkers=2`).

### docs-s18-design-loop review fixes — 2026-11-24 — PR #34 (`docs-s18-design-loop`)
- `/code-review` left 7 comments, all fixed: the breakthrough's "before" shots are retaken on HEAD first; the critic's stop rule wording; CLAUDE.md's S18 line covers `.claude/rules/` too; the token grep catches `rgba(` and animation timings (named colors by eye); team colors live in `tokens.ts` with their contrast pairs; `screenshots.ts` selectors follow rewording and keep file names; the Chromium path is Arch's, with the off-Arch fallback (`--browser chromium` + `install-browser`).
- Reviewer: approve-with-fixes; its one Important (the first off-Arch fallback picked installed Chrome, not Playwright's Chromium) fixed, 2 of 3 minors fixed.
- Verify: 78 files, 1616 tests (`--maxWorkers=2`).

### docs-s18-loop-fixes — hardening S18 before it runs — 2026-11-24 — PR (`docs-s18-loop-fixes`)
- Owner asked for a review of S18 against current practice; agreed to all five changes (D-075).
- Changed: §S18 (two swapped blind judges, a split is not a win; full sets split light/dark between sequential critics; `systemd-inhibit … handle-lid-switch`; honest usage-limit text; round 0 checks the agents' tools), `design-critic.md` (`tools:` allowlist naming 21 Playwright and 3 Mobbin search tools plus Read/Glob/Grep/Skill; overflow check at 412/320 px; `browser_emulate_media`; compare mode removed), new `design-judge.md` (Read, Glob), D-075, WORKFLOW's agent list.
- Owner: added allow rules `Bash(npx expo install *)`, `Bash(git revert *)`, `mcp__playwright`, `mcp__mobbin`, and denies for those three Playwright tools (auto mode refused to let Claude edit permissions).
- Checked: a fresh headless `claude -p` listed exactly the allowlisted tools for both agents; the `__*` wildcard was dropped after it also granted `browser_run_code_unsafe` and Mobbin's save/comment tools.
- Reviewer: approve-with-fixes; fixed all 4 Important where docs could (dark/light file names `dark-*.png`; lid switch; the two full-set critics run in sequence and reset the browser); the fourth, the server-wide Playwright allow also opening `browser_run_code_unsafe`, `browser_file_upload` and `browser_drop`, fixed by the owner's three deny rules. Minors: Skill added, "can't see the log" reworded, "judge runs", innermost-entry note; the expo-install allow went to the parking lot.
- Verify: 78 files, 1616 tests (`--maxWorkers=2`).

### docs-s18-loop-fixes review fixes — 2026-11-24 — PR #35 (`docs-s18-loop-fixes`)
- `/code-review` left 7 comments, all fixed: the overflow check is a `() =>` function and resizes to 320×915; the critic's "read-only" claim corrected (six Playwright tools take a `filename` resolved against the repo root), with a `git status` check after every critic; the server-wide `mcp__playwright`/`mcp__mobbin` allows replaced by named no-write tools plus denies for Mobbin's write tools (owner's edit); `npx expo install` and `git revert` moved to a run-only, gitignored `settings.local.json`; the judges' folders `touch`ed so file times don't show the order; `.git/` named off limits for the judge.

### S18 — Design loop (Claude's own redesign) — 2026-11-24 → 2026-12-04 — PR (`s18-design-loop`)
- 100 rounds by fresh `design-critic`/opus-implementer pairs (cap 40, raised by the owner to 60, 80, 100); round log `docs/superpowers/specs/2026-11-24-s18-design-loop.md` with every finding, ruling, frozen element and judging.
- 21 breakthroughs judged by two blind `design-judge` agents: 16 won (glance cards, busiest night grid, player page, first morning, one-handed dock, night scheme, Search last-game column (later removed by the owner), condensed numerals, evening-before previews, no tab bar, jersey hero, team names, dock dots, flat non-player sections, Tonight, Countries-first Settings), 5 reverted.
- Owner requests built: Search's last-game column removed, a no-season line on upcoming rows, one Recent games header, countries by name, the day swipe.
- Fixed rules held: no server/shared diff, the extended token grep empty, contrast test green; one font file added (OFL), no new library.
- Final review (round 60 and round 100): approve-with-fixes; fixed nightSummary's copied selection rule (round 60) and Tonight's device-date game day (rule 8), dead tab-bar tokens, focused-only dock loads (round 100).
- Owner: desktop and phone check passed (2026-12-04), keep.
- Verify: 91 files, 2561 tests (`--maxWorkers=2`).

### Review fixes for PR #36 — 2026-12-04 — PR #36 (`s18-design-loop`)
- `/code-review` left 4 comments, all fixed (`35209f9`): Today's tense ("Last night"/"played" vs "Tonight"/"play") counts from Tonight's game day once the device date is past the latest game day (`tenseDay`, rule 8), so after midnight in Riga the not-yet-started night no longer reads as played; a second Search fallback no longer shows the previous fallback's players (no placeholder); the neighbour prefetch and season previews load only while Today is focused; `nightSummary` filters with `isShown` (rule 7).
- Left: the latest day while its games are still live reads "Last night" once the device date is past it (as before; changing it would put two "Tonight" days on screen).
- Verify: 91 files, 2571 tests (`--maxWorkers=2`); screenshots byte-identical.

### Second review fixes for PR #36 — 2026-12-05 — PR #36 (`s18-design-loop`)
- The second `/code-review` left 6 comments, all fixed (`f00a925`): Today moves past the latest game day only once none of its games is SCHEDULED or LIVE, so a night still in play stays "Tonight" and its unstarted players don't read as "played" (and Tonight doesn't point at the next day meanwhile; the time-zone caption can't show twice); a future all-postponed day says "will play"; Today's "No games yet." page is a section (one h1); the Last game comparison only uses the game's own season; the "Following …" chip speaks country names; the screenshot script exits 143 on SIGTERM.
- Verify: 91 files, 2577 tests (`--maxWorkers=2`); screenshots unchanged apart from 132-pixel render noise on dark-scheduled-night.

### Third review fixes for PR #36 — 2026-12-05 — PR #36 (`s18-design-loop`)
- The third `/code-review` left 4 nits, all fixed (`1d88c0a`): Tonight's "N more games" no longer counts a game whose other side is shown; Search rows speak the team/position and the "hidden" tag; Today's tense keeps the last known latest night while that day refetches under new prefs (`latestNight`); the box rows' hidden Pressables carry the row label.
- Verify: 91 files, 2580 tests (`--maxWorkers=2`); all 102 shots byte-identical.

### fix-phone-v5 — three phone bugs in version 5 — 2026-12-05 — PR into `main` (`fix-phone-v5`)
- Changed: `Measure` lays its children out in an absolute box inside its zero-height clip, so Android stores real widths (Today's tiles step down instead of "12:…"; every Measure fit check — box names, Other games, Tonight, plate, game card — works on Android for the first time); the player hero's jersey column is absolute with its width reserved (the digits drew 0 px high under a `height: 0` wrapper); Settings' short list is ticked + the first 6 others A–Z (`countryPreview`); the screenshot script waits for "Canada"; Play's `04-settings.png` regenerated.
- Decisions: D-077 (short list A–Z, owner).
- Read these: `apps/mobile/src/components/measure.tsx`, `apps/mobile/src/app/player/[id].tsx` (Bio), `apps/mobile/test/android-zero-height.test.ts`, `apps/mobile/src/lib/countries.ts`.
- Reviewer: approve; took two cleanups (a stale comment, an always-true check), left the overlap between one `countryPreview` test and `countryRows`' sort.
- Verify: 92 files, 2582 tests (`--maxWorkers=2`); screenshots: only the 10 Settings shots changed, the other 93 byte-identical; `expo export --platform android` bundles; owner phone check passed.

### calmer-today — phone feedback on 1.1.1 + release prep for 1.2.0 — 2026-12-12 — PR into `main` (`calmer-today`)
- Changed: Android back arrow on the player page (`headerBackVisible: true`); a calmer Today (summary only without cards, outlined W/L, gray dock days and dots, no "Final" beside a tag, regular-weight Tonight times, no time-zone note, band centred with `alignContent`); Tonight's "N more" opens in place (`LinkRow`); one card per two-sided game (`gameHeader`, `SideLabel`, full-width line between sides); box names `shortName` + ellipsis (`boxName`/`sharedSurnames` and their 6 tests removed with the behaviour); version 1.2.0, store shots retaken, `04-settings` takes production's country list.
- Decisions: D-078 (owner; amends S18 rounds 11, 31 and 81).
- Read these: `apps/mobile/src/components/game-card.tsx`, `apps/mobile/src/lib/side.ts` (`gameHeader`), `apps/mobile/src/components/tonight.tsx`, `apps/mobile/src/components/result-tag.tsx`, `apps/mobile/scripts/screenshots.ts` (`liveCountries`).
- Reviewer: approve-with-fixes; took the `tagSlot` fix (two-sided finals no longer make other cards reserve tag room) and three cleanups; left the bold "Final" on two-sided bands, the per-card season heading and Tonight's open state across days (parking lot).
- Verify: 92 files, 2578 tests; 102 screenshots; store shots regenerated; owner phone checks passed against production.

### docs-post-calmer-today — after PR #40 — 2026-12-12 — PR (`docs-post-calmer-today`)
- 1.2.0 (versionCode 7) built on EAS, checked with SECURITY-CHECKS §4.4 (`INTERNET` + the androidx receiver permission only, targetSdk 36) and sent for review on the closed track with the four new screenshots. S18 leftovers: CLAUDE.md's S18-only rule removed (the loop is over); `.claude/settings.local.json` was already gone; Playwright MCP, the design agents and Mobbin's settings entries stay (Mobbin's renewal is cancelled, it lapses ~2027-02-24).

### chore-opus-5-6 — Claude Code setup for Opus 5.6 — 2026-12-23 — PR into `main` (`chore-opus-5-6`)
- Changed: CLAUDE.md from 12.7 to about 4.6 KB; planned-session rules in `docs/SESSION-RULES.md`; "Current state" from 14 to about 2.5 KB, its how-it-works notes in `docs/app-notes.md` and the deploy, store and security docs; the full command list in README; API quirks in the adapter rules. The reviewer tries to disprove its serious findings. The SessionStart hook had passed Claude Code's 10,000-character cap (sessions saw a 2,000-character preview); it now cuts at 8,000.
- Decisions: D-079.
- Read these: CLAUDE.md, `docs/SESSION-RULES.md`, `docs/app-notes.md`, `.claude/hooks/session-start.mjs`.
- Reviewer: approve-with-fixes; fixed both Important findings (the compaction rules back in CLAUDE.md, the effort for Docs review and Resume) and four minors; left two code comments that cite CLAUDE.md for text now in the adapter rules (`packages/shared/src/season.ts:1`, `apps/mobile/test/flags.test.ts:9`).
- `/code-review` on PR #42: six nits, all fixed.
- Verify: typecheck, lint, 92 files, 2578 tests (`--maxWorkers=2`).

### own-caddy-out — Caddy in its own project — 2026-12-23 — PR #44 (`own-caddy-out`)
- Changed: this repo's Compose project is only `api` and `db`; Caddy and the host setup live in the private `server` repo (`/opt/server`); `deploy.sh` installs `deploy/our-players.caddy` with `add-site`.
- Decisions: D-080.
- Live since 2026-12-23 (API `81ef2f8`). Checked after the switch: containers healthy, host files match both repos, HTTPS and the redirect work, port 3001 closed, no client IP fields in Caddy's log.

### chore-alerts-docs — security alerts and stale docs — 2026-12-23 — PR into `main` (`chore-alerts-docs`)
- Changed: vite, cross-spawn, ws, node-forge, semver, terser, glob and hono updated within their majors (overrides for ws 8 in miniflare and node-forge); two newer minimatch/glob advisories accepted (D3); two ignores dropped (`deepmerge`, withdrawn; one for glob, fixed in 13.0.7). The weekly Audit had been red since 2026-12-07.
- Docs: "Current state", D-079 and D-080 accepted, Dependabot does read the lockfile now.
- `shortcut:` in `pnpm-workspace.yaml`: the ws 8 override, until wrangler ships a miniflare with ws ≥8.23.0.

### docs-host-maintenance — monthly host routine — 2026-12-23 — PR into `main` (`docs-host-maintenance`)
- On the host: database dump copied to the owner's laptop, Ubuntu updates and a reboot (kernel 6.8.0-155), Postgres 17.12, Caddy 2.11.9, the unused `/opt/our-players/Caddyfile` deleted. Health, HTTPS, row counts and Caddy's log checked after. Not run: the monthly `trivy image`.
- GitHub: PR #45 merged; the 6 accepted Dependabot alerts dismissed, 0 open.

### S19a — Teams and standings: data and API — 2026-12-24 — PR into `main` (`s19-teams`)
- Changed: standings and past-record mappers for both leagues with recorded fixtures; the `standings` table and two record columns on `games` (migration `0002`, additive); the `standings` job (daily, and for 30 minutes after a final) and its health rule; records in `backfill`; `/v1/standings/{league}`, `/v1/teams/{teamId}`, and team IDs and records on days, games and players.
- Decisions: D-081. S19 was split into S19a (data) and S19b (screens).
- Read these: `apps/server/src/db/standings.ts`, `apps/server/src/jobs/standings.ts`, `apps/server/src/sources/espn-nba/map-records.ts`, `apps/server/src/api/teams.ts`, `packages/shared/src/contract/responses.ts`.
- Reviewer: approve-with-fixes; both Important findings fixed (`season` on a standings row, repair steps in DEPLOY.md), re-review clean; the deferred minors are in the parking lot.
- Live check on the dev database: 62 of 62 teams and 28 of 28 past records matched the sources; `/v1/days` p95 131 ms (limit 150).
- Verify: typecheck, lint, 99 files, 2752 tests, run in parts.
- `/code-review` on PR #47: 6 findings, 5 fixed (no false 0-0 when the first fetch fails, warnings for finals without records, an empty table in mid-season fails the run, NHL ranks start at 1, the fresh-database commands); the NHL redirect stays (parking lot).

### S19b — Teams and standings: screens — 2026-12-24 — PR into `main` (`s19b-team-screens`)
- Changed: `/standings` (both leagues, playoff lines, the team you came from marked) and `/team/[id]` (place, season numbers, next and last games, roster); records on Today's cards and Tonight; records, NBA places and team links on the game page; a team link on the player page. The screenshot script seeds standings and fails on cut text at 320 and 206 dp.
- After the phone check, in several rounds: full team names, both conferences on one page, the score centred in three lanes with the winner bold, OT and SO in their own column, one-line roster names, cut table columns faint instead of hidden.
- Decisions: D-082, D-083, D-084.
- Read these: `apps/mobile/src/lib/standings.ts`, `apps/mobile/src/lib/team-page.ts`, `apps/mobile/src/lib/side.ts`, `apps/mobile/src/components/game-card.tsx`, `apps/mobile/src/components/stat-table.tsx`.
- Reviewer: approve-with-fixes after the six tasks (one Important, fixed: a link at large fonts opened the wrong team); approve after the owner's rounds, 0 Critical/Important, three minors fixed, the rest in the parking lot.
- Verify: typecheck, lint and all tests, the server's run one file at a time; 190 screenshots.
- `/code-review` on PR #48: 3 nits, all fixed (the spoken wild-card place, the game page's loading height, a contrast test for the loser's grey). Fixed together with D-084.

### fix-home-groups-season — Home, position groups, season panel — 2026-12-25 — PR into `main` (`fix-home-groups-season`)
- Changed: `HomeButton` in the stack's bar (`dismissAll`, so Today keeps its day); Forwards / Defense / Goalies in rosters and box scores (`positionGroup` on `/v1/games` rows, optional for the app); `SeasonPanel` with its own `season` color, every row naming its season, "per game" for the NBA; the dock loads its whole strip on a drag, nearest days first.
- Decisions: D-085.
- Read these: `apps/mobile/src/components/home-button.tsx`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/lib/stat-table.ts` (`boxGroups`), `apps/mobile/src/lib/season-preview.ts`, `apps/mobile/src/components/day-strip.tsx`.
- Red/green: the grouping, caption, API and dock-order tests failed first for the right reason.
- Reviewer: approve; 0 Critical/Important; two of four minors fixed (Hide's word at large fonts, a VISION line), one in the parking lot, one was stale screenshots.
- `/code-review` on PR #49: 4 nits, all fixed (the strip loads in waves of four, only on a sideways scroll by hand, and not again when a dragged day comes back; "Regular season" before a playoff game).
- Verify: typecheck, lint, 2938 tests (`health.test.ts` in parts); 190 screenshots, with a new four-pages-deep `flow-home`. Not checked on a phone.

### fix-nhl-season-stats — NHL season stats load again — 2026-12-25 — PR into `main` (`fix-nhl-season-stats`)
- Changed: NHL season stats come from `club-stats` per club, a traded player's clubs added up; `/health/data` has a season stats rule; the closed summary's adapter code and its tests are gone, its fixtures stay as the reference.
- Decisions: D-086.
- Tests changed on purpose: two expected values in `api-players.test.ts` gained the new source's extra decimal (886.0541, 0.883005); the summary mapper's tests were replaced by `club-stats` ones.
- Checked live: McDavid 39 GP, Girgensons 32 (the audit's "real: 18" was the frozen number in our own app), 917 rows in 33 requests and 32 s.

### playoffs — ready for the playoffs — 2026-12-25 — PR #51 into `main` (`playoffs`)
- Changed: play-in games stored (round 0); round, game and series score on every game; unneeded games cancelled; undecided teams and times left out; `GET /v1/bracket/{league}`; bracket view in the standings; series lines on Today, the game, team and player pages; playoff numbers from a player's second playoff game; LIVE alarm after 8 h.
- Decisions: D-087, D-088, D-089, D-090.
- After the owner's look at it: the bracket is offered only from about March; before the playoffs it shows points, sure spots and locked seeds; the standings' two switches look different now.
- Two reviews of the whole PR, fixes: a stale table can't put a series under the wrong winner; the early bracket ends with the first playoff game played, not listed; a response without the round keeps the stored one; an NBA tie marks nobody too early; seeds are spoken; "Playoffs" no longer breaks in the roster switch with large fonts; a chosen table doesn't wait for the bracket.
- Tested on last spring's recorded data from the play-in to the finals; the NHL bracket equals the league's own. Built in the tests, as it can't be recorded yet: games to come, undecided teams, unknown start times, an unneeded game 7.
- Tests changed on purpose: the LIVE alarm's boundary (4 h → 8 h), the NBA adapter's "skips season type 5" case (now type 4), the player page and season panel cases for playoff games (D-088), `shownStanding` for a playoff game (null, as its line is the series).

### polish-current — the current look, polished — 2026-12-25 — PR into `main` (`polish-current`), picked by the owner
- Changed: those who played lead Today and those who sat out share one compact card; team color only on your players' games; larger numbers, quiet zeros; standings with the record under the name; team header on a plate; tighter Settings.
- After the owner's phone check, the same day: Other games has its stripes back; standings have W, L and OTL columns again, names on two lines (city over nickname); all box-score tables of a game share one name column.
- After the owner's look at the playoffs: a drawn bracket with TBDs; a page per series with its games (`/series`); the real scores on play-in games.
- Decisions: D-091 (replaces part of D-083).
- Reviewer: approve with fixes; 0 Critical, 5 Important, all fixed: names broke mid-word in the sat-out card, the Last game card overflowed at large fonts, a long absence reason ran out of its row on web, a status line that could wrap on Android, a touch target under the next card. The sat-out card also got the team codes and the series line back.
- Tests changed on purpose: standings columns and name widths, `normalTrack` widths, one tile count. New shots: `sat-out`, `playoffs-sat-out`, with a check that no name breaks inside a word.
- `/code-review` on PR #53: 8 findings (2 important), all fixed: a player whose game is live got the small sat-out row; the team page's standings link was clipped; the tile layout is now a tested pure function (`tileGrid`).
- Before the merge: `/code-review` again (7 nits, all fixed) and `/security-review` (nothing found). Tests changed on purpose: the plate's name widths and boxes (its inset is gone), the unused `wide` flag's test removed with the flag.
- Verify: typecheck, lint; all 3131 tests; 312 screenshots. The series page isn't checked on a phone.

### tune-server — less memory, less disk, faster answers — 2026-12-25 — PR into `main` (`tune-server`)
- Changed: `Dockerfile` (bundle on distroless), `deploy/` (Postgres settings, health check times, gzip in the site file, old images removed, new `measure.sh`), `loadRecap`'s `keep`, `gameDayRows`, two indexes (`0004_indexes.sql`), the pool's size.
- Decisions: D-092.
- Measured on the laptop against the live version (3db3f85), `postgres:17`, the season's 713 games, all nine jobs of a scheduler's round replayed at one request a second. API: peak 151 → 69 MB, after the round 140 → 67, after a fresh start 128 → 42. Postgres: peak 40 → 28, after 34 → 22. Image 310 → 160 MB. Start about 5.5 → 1.2 s. A day for LVA,USA,CAN: 126 → 15 kB, p50 88 → 34 ms; for LVA 7.3 → 1.2 kB, 30 → 17 ms. Meta plus seven days at once, as the app opens: about 370 → 180 ms.
- The owner asked for memory limits: API 256 MB, Postgres 192 MB, tried by making both run away.
- Reviewer: approve with fixes; 0 Critical, 2 Important, both reproduced and fixed: the image cleanup could remove the rollback image, and Ctrl-C didn't stop a one-off job. CI now builds the bundle.
- `/code-review`: 6 findings (2 important), all fixed: the database check goes over TCP, the cleanup asks the API itself, a game page reads its lines before the players, untagged images go too, and CI starts the real image with the compose file.
- Checked: 254 responses byte-identical to the live version; the jobs' counts identical; upgrade and rollback with the real compose file on Docker 29; the scripts in the image; a clean stop. Not checked: production itself.
- The laptop rebooted during the session: git, dependencies, the dev database and the disk were checked afterwards, nothing was damaged; every number above was measured after it.

### reduce-server — less code, faster tests — 2026-12-25 — PR into `main` (`reduce-server`)
- Changed: `recap.ts` (`loadRecap`, new `loadBoxScore`), `game-day-rows.ts`, `api/day.ts` (one shape for a day's games), new `src/log.ts`, dead helpers and exports gone, `test/db.ts` (one emptied database per worker), overlapping tests removed.
- Decisions: D-093.
- Measured on the laptop, PGlite with the season's data (p50): game page 82 → 13 ms, a busy day 59 → 48; eight other routes unchanged. Server and shared tests with two workers: 362 → about 45 s, peak 3.7 → 2.5 GB.
- Checked: 651 responses byte-identical to `main`. Removed tests: the code they covered was broken in 47 ways and a remaining test failed for 46 (the other is a prefilter that `correctionDue` repeats).
- Reviewer: approve with fixes; 0 Critical, 2 Important, both fixed: two test merges had gone too far (an override name without diacritics; the recap's own status and final label), so those cases are back.
- `/code-review` on PR #55: 2 nits, both fixed: a test's mock is restored even when it fails, and a finished parking-lot item is struck.
- Found during the handoff: `polite-client.test.ts` failed about once in 15 runs, because its fake clock ran the timer of a waiting test database. It now runs in a process of its own.
- Deployed 2026-12-25 (`b4bf49f`). On production's Postgres 17, 35 answers (6 day views, 25 game pages, 4 others) byte-identical before and after. `latency.mjs` with both images on the host, three rounds: no difference on Today (p50 about 12 ms for LVA, 33 ms for LVA,USA,CAN on 2026-12-23). A game page takes the API about 10 ms; seen from the laptop it is unchanged (143 ms, mostly network), so the laptop's 82 → 13 ms doesn't show there.

### chore-auto-permissions — auto mode decides, /handoff runs unattended — 2026-12-26 — PR into `main` (`chore-auto-permissions`)
- Changed: `.claude/settings.json` (`ask` keeps only what `/handoff` doesn't need, `defaultMode` gone, `deny` covers more forms of force push), the handoff skill, and the docs that described the old rules.
- Decisions: D-094 (amends D-064 and D-022).
- Reviewer: approve with fixes; 0 Critical, 3 Important, all fixed: three docs still described the old prompts, and D-094 left out what `gh api` and `--body-file` can do.
- `/code-review` on PR #57: 6 findings (2 important), all fixed: force pushes spelled `+branch`, risky gh commands and `pnpm --filter … add` had no rule; the security check prints all three lists; the cloud steps say Auto.
- Verify: typecheck, lint, all 3026 tests. The first `/handoff` under the new rules ran without a block.

### second-look — two models review the tuned server — 2026-12-26 — PR into `main` (`second-look`)
- Changed: the bundle (PGlite stub, zod imports with a Biome rule), `Dockerfile` (one malloc arena), `loadRecap` (followed leagues only, early stop), index `0005`, CI runs two bundled scripts, `api-meta.test.ts` (one database less at a time).
- Decisions: D-095 (amends D-092's "Not done").
- PRs #54 and #55: no bug in production code. One removed test case had lost its cover (an override name with diacritics); breaking the code passed all tests, now one fails.
- Checked: 8,777 answers (two seasons, both playoffs, errors, 3,166 of them with `fav` and `hide`) byte-identical between 3db3f85, b4bf49f and this branch, on `postgres:17`; both older images also run on a database with `0005`. All 3026 tests.
- Reviewer: approve; 0 Critical/Important, 2 Minor, both fixed: the comparison had never sent `fav` or `hide`, and a comment on `loadRecap` was out of date.
- Measured on the laptop, the images under production's limits, before → after. API memory: after a start 40 → 29 MB, after 120 large upstream answers 67 → 55 (average of three). p50: Today with one league 15.4 → 9.0 ms, a day with nobody to show 15.1 → 12.9, team 25.8 → 21.8, player 13.3 → 11.5, meta 11.3 → 10.0; the other day views unchanged. Image 160 → 157 MB. Production itself not measured with it yet.
- Not done: a round of real jobs (the large answers were recorded ones from the fixtures).

### reduce-mobile — less code, smaller bundle, faster tests — 2026-12-26 — PR #59 into `main` (`reduce-mobile`)
- Changed: `metro.config.js` (new), one copy of repeated helpers in `src/lib`, new `useStoredPrefs`, `useWidths`, `IconButton`, `Divider`, one reduced-motion listener, dead code, tokens and `expo-status-bar` gone; duplicate tests removed, test files share modules; `answerWith` in the screenshot script.
- Decisions: D-096.
- Measured, before → after: the web build's entry file 1,649 → 1,353 KB (gzip 386 → 346), fonts 750 → 682 KB; the app's tests 5.1 → 1.6 s (1,601 → 1,095); a team page's 12 game rows 1.5 → 0.25 ms on the laptop.
- Checked: 312 screenshots byte-identical to `main`; about 3,000 automatic breakages of the code give the same 2,444 test failures with and without the removed tests. Typecheck, lint, all 2,520 tests. Not checked: a real phone.
- Reviewer (Gemini Neon): one bug of this branch, fixed: a one-part line that gained a "·" was never measured on web, so a dot at a row's end stayed visible. Also fixed: a theme listener per divider, the order in which the dock asks for days. `reviewer` in the handoff: approve; 3 Minor, 2 fixed (a test that the dock loads only the days asked for, a docs line), 1 left (the "·" fix has no automatic test: the app's tests don't render components). `/code-review`: 4 findings; 3 nits fixed, 1 older bug parked (the dock dragged offline).
