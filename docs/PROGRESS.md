# Progress

**Current state** is rewritten at each `/handoff` and loads by itself at the start of every session. The lists below it hold only what is still open: delete an item when it's done. History is in git and the pull requests.

## Current state
- **v1 is live** on Android (Google Play's closed track) and the web; the look is D-091. Nothing is in progress.
- **Last session:** Play release 1.3.0 prepared (PR #61, branch `chore-release-1-3-0`): version, listing text and screenshots, privacy page and Data safety evidence.
- **Production** runs `3cac168` since 2026-12-26 (D-095, migration `0005`); rollback image `b4bf49f`. **Nothing waits for a deploy:** what came after it changes only comments on the server. The web app deploys itself on each merge.
- **Google Play:** 1.2.0 (versionCode 7) is the last build sent (closed track, 2026-12-12). **1.3.0 waits for,** in this order (`docs/store/release.md`): the merge; the build and its §4.4 check; "Internal track" and the phone checks below; "Before a review with changed forms" steps 2–3 (the policy and the listing changed, the form answers didn't; its log checks printed 0 on 2026-12-26); then the closed track, sent for review once. Release notes are in PR #61. The API must keep working with 1.2.0 until testers have updated.
- **Next:** S15 (`docs/SESSIONS.md`) once 12+ testers have been opted in for 14 days in a row. Until then only bug fixes and small changes, with the templates there.
- **Dates:** host maintenance late January (`docs/SECURITY-CHECKS.md` section 6; also check that kernel 6.8.0-163, held back by apt, is in, and give the other projects on the host memory limits); the TLS certificate runs until 2027-03-24 and renews itself; the real playoff schedule in early April 2027 (`docs/DEPLOY.md`, end of section 7).
- **To check on a real phone with the next app build:** that it starts (D-096's Metro config bundles for Android but has only run on web); reduced motion and light ↔ dark switched with the app open; Today and a game page; Home beside Android's own Back arrow, also on Settings and a player page; dots during a fast drag of the dock; the swipe near the screen edge; pull to refresh; bottom insets; at the largest font Tonight's "+N" line, a day when someone sat out and a player's Last game card.

## Known issues
- NBA opening week: ESPN's table with teams that haven't played yet couldn't be observed. The `standings` job may fail loudly and the NBA table stay out of date until the mapper is fixed (D-081).

## Ideas for v2
- **Following and searching teams.** Team pages and standings exist; following needs a preference list and the selection rule.
- **The whole season's schedule.** The schedule job stores about a week ahead, and Today's strip shows 14 days either side; an endless strip needs both.
- **Offline after a restart.** Server data lives only in memory, so an app started offline shows an error. Persist loaded days on the device, perhaps with the next game day loaded ahead.
- **Languages.** v1 is English only; only the 12/24 h clock follows the phone.
- **Choices to look at again:** the country search in Settings finds only codes and the shortest English names, and a new user starts with Latvia and both leagues.
- **Playoffs:** games whose teams or time aren't decided shown as "TBD"; the next game's date on a series in the bracket; your players' totals over a series; your players' teams marked in the bracket; a player's series record on the player page.

## Parking lot
Out of scope for now, true on 2026-12-26. Limits the code already names in a `shortcut:` comment aren't repeated here (`git grep 'shortcut:'`).

**App**
- Dragging the dock while offline on web raises its waves to the whole strip, so all 29 days load at once when the connection returns; and after a drag the strip counts as dragged until the day changes, so coming back after 5 minutes refetches 29 days, not 7 (`day-strip.tsx`).
- On web, opening a page for the first time while offline shows the root "Something went wrong": each route is its own file. Load the route files ahead, or give a failed one its own message.
- Search asks up to 8 requests per settled term, without a guard against a 429. The game page's `useSeasonPreviews` also asks while offline or covered. While Settings covers Today, a country tick refetches the shown day.
- Pull to refresh asks for the old day beside meta; when the latest day moves, that request is wasted and the spinner stops early.
- After a failed change of leagues, the day kept on screen (D-055) steps by the old leagues.
- `install.tsx` has no bottom inset. The left chevron on the game page's plate looks like Back. The Table | Bracket pill disappears for a moment while the other league's bracket first loads. Tonight's opened list stays open across days.
- Screen readers: in a box score that scrolls sideways the stats stand outside the row's button, so they are also read as loose numbers.
- Large fonts and 200% zoom: a long word can break inside a name column, "TOI" on the Last game card too (320 dp); a roster name can still end in "…"; NHL standings show only GP before a swipe; an NBA game's score in the top bar ends in "…".
- "Tonight" for viewers in Asia and Oceania heads the next US game day; the night summary's "played" can be off far east of the US.
- The app draws nothing until the preferences are loaded, so a notification handler that navigates at startup would throw: mount the navigator first.
- Links are buttons with `router.push`, so on web they have no address to open in a new tab.
- Ionicons ships its whole font (about 400 KB) for some 20 icons. `localDate` and `startTime` build `Intl` formatters on every call.
- About doesn't name ESPN in "Not affiliated with…". If the app ever adds haptics, take `VIBRATE` out of `blockedPermissions` in `app.json`.
- Play flags `android.hardware.screen.portrait` as required, so some Chromebooks and TVs can't install the app. Make it optional (a config plugin) and check landscape, before production or if anyone asks.

**Server and data**
- One malformed game (a FINAL without period scores, uneven periods, a bad score) or one unknown player position fails the whole day or box score until the source or the adapter is fixed. Rule 2 wants it loud; D-035's skip with a warning would lose less.
- A stub player whose lookup failed is retried only if a roster lists them; without a birth country they never show (`jobs/results.ts`).
- `roster --date` changes only the team list, never the rosters, so a past date mixes seasons.
- ESPN: a free agent whose record still names an old team would be stored as active there until the next roster run (`espn-nba/players.ts`); a preseason game against a club from outside the NBA would store it as an NBA team; a `summary` that answers 404 for a scheduled game (4 in 2025-26) alerts for up to 48 h; `"-"` in a stat other than `MIN` fails the game (D-067).
- The NHL's `score` without `goals[]` would store 0–0 periods without an error (`nhl/games.ts`).
- A fix a league makes more than a day after the final never reaches us (D-068). After that only `counts.correctionsFailed` in `job_runs` says a re-fetch failed.
- A game stuck SCHEDULED or LIVE keeps showing "who plays" rows on its old date.
- `standings/now` redirects, so each NHL run makes two requests while the polite client counts one. A job that throws loses the text of its earlier `run.fail` lines.
- A standings outage under 50 h raises no alert, but games that start during it keep an old record until `backfill` is run (`docs/DEPLOY.md` section 8). One lasting the whole day the regular season ends leaves round 1 seeded from the table before it; games played correct the pairs.
- An NHL game page shows records without a place, because a game stores only the conference place (D-083): storing the division's needs the job, the API and a backfill.
- Before December 2027: keep records off the NBA Cup final on the server (`competitions[].type.abbreviation` `"CC"`), or the app adds its result to a frozen record (D-084).
- A 90-day cap on host logs would allow Data safety's deletion badge and a firmer privacy policy (D-071): reconsider in S15.

**Development**
- Expo 58.1 and React Native 0.88.2 are out (`expo install --check`); 0.88.2 fixes Android 15+ text losing its last line. Tried on 2026-12-26 and left out of 1.3.0: with them `pnpm screenshots --only game-basketball` finds the first "Final/OT" hidden, cause not looked into. `@react-native/metro-config` then needs an override to the same version as React Native. Three accepted advisories (zod 3, uuid 7, glob 13) go away with it.
- `pnpm probe` checks only that each body is JSON, not its shape, and prints only at the end (~15 s).
- The recording table (`apps/server/scripts/endpoints.ts`) still lists nine NHL stats addresses that have refused every request since November 2026, and `eas.json` a `development` profile that can't build. Tests expect both, so removing them means changing those tests.
- `pnpm screenshots` leaves its API running after a SIGHUP, and that API listens on every network interface. `--store` needs production for `05-settings` (its country list), and store images show seed totals.
- The mobile typecheck depends on generated, git-ignored types: a local run can pass where CI fails, and a new route needs `pnpm dev:mobile` or `expo customize tsconfig.json` once. Move `apps/mobile/.expo/types` and `expo-env.d.ts` aside to see what CI sees.
- `deploy-web.yml` doesn't run for a change to only the root `package.json`, `pnpm-workspace.yaml` or `.tool-versions`: start it by hand.
- The PGlite lock can stay after a crash if another process has taken its number, and a release at the wrong moment shows a raw ENOENT.
