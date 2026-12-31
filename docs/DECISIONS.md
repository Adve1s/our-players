# Decisions

What we decided, why, and what we turned down. Each entry says what applies today: when a decision changes, edit its entry (and its date) instead of adding an amendment; git history has the earlier versions. A new decision gets the next free number, and numbers are never reused, because code and docs cite them.

Retired, no longer in force or folded into another entry: D-014 to D-020 (D-016 and D-020 → D-024, D-017 → D-070, D-018 → D-079), D-025 (→ D-079), D-027, D-045 (→ D-041), D-048, D-056 (→ D-061), D-062 (→ D-064), D-063 (→ D-065), D-069, D-074, D-075.

## Foundations

**D-001 — Monorepo with pnpm workspaces** (2026-10-02)
`apps/mobile`, `apps/server`, `packages/shared`. Why: one TypeScript contract shared by app and server. Turned down: separate repos (the contract drifts).

**D-002 — Scheduled ingestion into our own DB; user-agnostic read API** (2026-10-02)
Jobs fetch by game and league on a schedule; users never trigger upstream calls; the app sends preferences and gets filtered results. Why: polite to unofficial APIs, survives upstream outages, needs no accounts. Turned down: proxying on demand (rate limits, blocking, slow).

**D-003 — One adapter per upstream source, mapping to a normalized model** (2026-10-02)
Why: both sources are unofficial and will change; a breakage should mean fixing one adapter.

**D-004 — PostgreSQL everywhere: PGlite for local dev and tests, real Postgres in production** (2026-10-02)
PGlite is Postgres in WASM, in-process: no install, no Docker, real Postgres behavior. Turned down: SQLite in dev (Drizzle needs a second schema, and search, JSON and dates behave differently, so tests prove less); Docker Postgres locally (heavier setup).

**D-005 — Drizzle ORM + drizzle-kit migrations** (2026-10-02)
Why: TypeScript-first, close to SQL, one schema for PGlite and node-postgres. Turned down: Prisma (heavier, hides the SQL), Kysely (more to hand-write).

**D-006 — Hono for the HTTP API** (2026-10-02)
Why: small, `app.request()` tests the API without a server, zod validation built in. Turned down: Fastify (more concepts), Express (dated types).

**D-007 — Vitest for all tests; mobile UI verified with screenshots** (2026-10-02)
UI logic that matters lives in pure modules; screens are checked by a Playwright script on the web build and by hand on the phone. Turned down: jest-expo component tests (slow, little value here).

**D-008 — Biome for formatting and linting** (2026-10-02)
Why: one tool and one config, fast enough to run on every edit. Turned down: ESLint + Prettier.

**D-009 — Nationality = sporting nationality: one alpha-3 code per player** (2026-10-02)
The national team a player represents: the override if there is one, else the birth country. Overrides live in `apps/server/data/nationality-overrides.json`, keyed by public player ID. Why: a player has one national team, so one value keeps schema and selection simple; overrides are rare and gain from git review. Turned down: a set of citizenships (not what the app means), matching by name, overrides in the database (needs an admin page), alpha-2 codes (the NHL gives alpha-3).

**D-010 — Stable public IDs derived from source IDs** (2026-10-02)
`nhl-<id>`, `nba-<espn id>`, games alike. Why: favorites are stored on devices without accounts, so IDs must survive a rebuild. If a source is ever swapped, the old public IDs stay and new source IDs map through `player_external_ids`.

**D-011 — Game day = the league's schedule date; default view = latest started game day** (2026-10-02)
Why: seen from Latvia, one night's games start and end on different dates; the viewer's date would split the night.

**D-012 — Stat lines: common columns + typed JSONB per `kind`** (2026-10-02)
Why: a new sport or position is a new `kind` and zod schema, not a migration. Turned down: a table per kind (more joins), one wide table (mostly nulls).

**D-013 — No league or team logos, no player photos** (2026-10-02)
Why: intellectual-property risk for a Play Store listing; text and team colors carry the information.

**D-021 — Production recovery is a rebuild, not a backup restore** (2026-10-03)
Every row can be fetched again, and the overrides live in git, so recovery is the rebuild in `docs/DEPLOY.md`. Why: backups protect data we can't recreate, and there is none. Turned down: daily `pg_dump` with restore drills.

**D-026 — Toolchain pins** (2026-10-17)
Node in `.tool-versions` (mise and CI's `setup-node` both read it; mise ignores `.nvmrc` on the owner's machine), pnpm in `packageManager` with corepack's hash. `engines.node` is `>=22.13`, the floor Expo's CLI and Vitest need. TypeScript stays on the line the Expo SDK pins.

## Ingestion

**D-028 — Polite client: spacing per hostname, start to start; `Retry-After` capped at 60 s** (2026-10-17)
At least 1 s between request starts per host; 429, 5xx, network errors and timeouts are retried up to 3 times with backoff and jitter, other 4xx never; a retry pause holds every request to that host; a `Retry-After` over 60 s fails instead of sleeping. Why: a job shouldn't block for an hour on one header, the next run retries. Turned down: one request in flight per host (slower when an answer is slow).

**D-029 — Fixtures are pretty-printed recorder output** (2026-10-17)
Readable diffs when re-recorded; `.meta.json` keeps the original size. Recording URLs live in `apps/server/scripts/endpoints.ts`, apart from the adapters' own. Turned down: byte-exact bodies, a URL table shared with `src/` (ties a dev tool to the adapters).

**D-030 — The NHL's `nationalityCode` is not used** (2026-10-17)
`resolveNationality`: override → birth country → null. Why: for every Latvian the NHL's code agreed with the birth country (9 of 9 in 2025-26), and it needs a third source value and a column. It would be right for players such as Batherson (born USA, plays for CAN), but its endpoint has refused every season since November (D-086); an override does the same job. ESPN's `citizenship` is often missing, and wrong for Embiid.

**D-031 — zod 4 for every schema; country codes as a literal enum** (2026-10-17)
`countries.ts` holds the 249 ISO 3166-1 alpha-3 codes (from Debian iso-codes 4.20.1), so a typo fails the typecheck. Stat payloads and override entries are strict objects. Turned down: a country-code package, `^[A-Z]{3}$` (accepts `XXX`).

**D-032 — Database clients and migrations** (2026-10-17)
PGlite on disk in dev, in memory in tests, node-postgres with `DATABASE_URL`. `pnpm db:migrate` is our own CLI: one path for both databases, and it seeds the two leagues; migrations are generated, never hand-edited. Fixed value sets are `pgEnum`s built from the shared zod enums. Turned down: `drizzle-kit migrate` (can't seed), text columns with check constraints (no link to the shared enums).

**D-033 — Upserts are no-ops on unchanged data; a game's stat lines are written as one set** (2026-10-17)
An upsert writes only where a value differs, so a repeat changes nothing, not even `updated_at`. Bookkeeping timestamps are the database's `now()`; `season_stats.fetched_at` therefore says when the values last changed. `upsertStatLines` replaces a game's whole set in one transaction, so a corrected box score leaves no stale line; an empty set is refused, because it would wipe the game. Nationality is computed on every player write and recomputed when the overrides change. Turned down: always bumping `updated_at`, upserting lines one by one.

**D-034 — Mappers validate `unknown` themselves; NHL period scores come from `score`'s goals** (2026-10-17)
A schema failure names the source and endpoint. Period scores are counted from `goals[]` (a shootout counts 1 for the winner), so no `right-rail` request per game. A team's `externalId` is the NHL's numeric ID, because abbreviations change on relocation.

**D-035 — NHL edge rules: local failures stay local** (2026-10-17)
Ice time `00:00` (a dressed backup goalie) is a DNP line. Game types other than 1, 2 and 3 (All-Star, international) are dropped before the strict parse. An unknown `gameScheduleState` skips its game with a warning; an unknown `gameState` throws; `OVER` counts as LIVE, so only `FINAL`/`OFF` finalize. An unknown birth country becomes null with a warning. `savePct` is null for a goalie who faced no shots. Season values stay as the source gives them. Turned down: throwing on every unknown (one All-Star game would fail a whole job).

**D-036 — Job runner: in-process lock, one `job_runs` row per run, JSON-line logs; the dev database is locked to one process** (2026-10-18)
A run ends `succeeded`, `partial` (some units failed) or `failed`; a job's error is never rethrown. `openPglite` holds a pid lock file, because two processes corrupt PGlite; a dead pid's lock is taken over. Turned down: Postgres advisory locks (no protection on PGlite's single connection), `pglite-socket` (a dependency).

**D-037 — Ingestion rules** (2026-10-18)
`results` goes by game day: `score` → teams and games → the box score of each new final. Days, games and players fail one by one. Unknown players are fetched one at a time; if that fails, a stub is stored and the line is kept. The repositories guard every caller: a FINAL game never changes status, stored period scores are never replaced by none, leagues can't mix. `roster` takes its team list from the source, and deactivates players only when every roster came back non-empty. `backfill` runs the same day step over a range.

**D-038 — Game-day rows: one pure function decides line / DNP / not in lineup / upcoming** (2026-10-18)
`gameDayRows` serves both `pnpm recap` and `/v1/days`, so they can't differ. "Not in lineup" = the shown player's current team played, the box score is stored, and he has no line in any game that day (a line elsewhere means he was traded since).

**D-039 — The current season comes from the stored schedule** (2026-10-18)
It is the season of the latest started game, so summer stays on the finished season and there is no calendar to maintain. `season-stats` covers its started season types for every stored player, active or not. Turned down: a fixed date (wrong for lockouts and late starts), active players only (drops real totals of a player sent down).

**D-040 — Box-score corrections: re-fetched 6 h after the final** (2026-10-18)
A box score first fetched 12 h or more after the start counts as settled, which covers backfill and downtime without a flag. The later re-fetch and the limits are in D-068. Turned down: re-fetching every final for days.

**D-041 — Scheduler: a pure `decide()` every 10 minutes, daily UTC slots** (2026-10-18)
Per league: schedule (09:00) → results → standings (09:00, and again after a final, D-081) → roster (10:00) → season-stats (11:00); in Riga the slots move an hour with daylight saving (owner accepted). A daily job is due when its slot has passed and it hasn't run since, whatever that run's status, so a failing job waits for tomorrow instead of retrying every tick. `results` runs while a game started in the last 24 h awaits its result. The startup tick reaches games of any age, and stays the startup tick until one completes. The API always opens the database; the dev server runs the scheduler only with `SCHEDULER_ENABLED=1`. Turned down: a cron library (the missed-slot check needs `job_runs` anyway), a separate scheduler process.

**D-042 — ESPN NBA adapter rules** (2026-10-18)
The game day is the `dates=` day requested, since no field carries it; a Pacific date from the start time is wrong for games in Asia. An unknown status or season type skips that game with a warning. Stats are read by label. A DNP reason is stored word for word. Minutes stay whole. An unknown position throws. Country names map through the iso-codes names plus ESPN's aliases; unknown → null and a warning.

**D-043 — One adapter per league; NBA season stats from bulk `byathlete`** (2026-10-18)
Jobs call `ADAPTERS[league]`. NBA season stats are stored as totals with percentages on a 0–1 scale, about 12 pages per season type; above 20 pages the fetch throws, and it pages again up to 3 times when rows moved between pages. The app divides by games played. Turned down: `overview` per athlete (hundreds of requests).

**D-060 — NBA box scores: lenient on shapes seen live, loud otherwise** (2026-10-26)
A DNP row without an athlete ID is skipped; a played row without one throws. Position `"NA"` is stored as null. Each shape used to cost a whole game's lines. Turned down: skipping any row that doesn't parse (hides real changes).

**D-067 — NBA box scores: `MIN` `"-"` or `"--"` is 0 minutes** (2026-11-03, owner)
Whatever the row's other stats say; a row with other stats also logs a warning. The dash seems to mean under a minute on court, and one such row once held back a whole game for 2.5 h. A dash never replaces minutes already stored, and the re-fetches (D-068) pick up the real number. A dash in any other stat still throws (owner: loud until it is seen).

**D-068 — A second box-score re-fetch 24 h after the final** (2026-11-03, owner)
Why: a fix ESPN makes late would never reach us. No extra column: `corrected_at` earlier than the final + 24 h means it is still owed. Scheduled runs retry until 48 h after the final; a startup or manual run takes any age. From 24 h on a failure is only a warning, so `/health/data` doesn't stay red over good data. One rule, `correctionDue`. Known limit: a fix published later still doesn't reach us.

**D-081 — Team records are saved on the game and frozen at its start** (2026-12-23, owner)
The `standings` job refreshes the one current table, then writes each team's record and place onto its upcoming games; it never writes to a started game. It runs daily and on every tick until 30 minutes after a final, because a source can count a result late. `backfill` fills past games: the NHL has a table for any date; for the NBA the scoreboard's record minus that game's result, without a place. Unknown is null, never a guess. ESPN's table is read with `level=2`, because `level=3` counts games behind from the division leader. Turned down: a table per day (nobody asked for it), counting wins from our games (one missing game makes every later record wrong). Known limits: after a day of downtime a few games keep an old record until `backfill` runs; the NBA's table in opening week is unseen, so the job may fail loudly then.

**D-086 — NHL season stats come from each club's page** (2026-12-25)
The NHL's stats REST API has refused every request naming a season since about 2026-11-19. `club-stats` splits a traded player by club, so the adapter adds his clubs' season totals (averages weighted). That is still rule 5: the parts are the source's own totals. One failed club fails the season type, because half a total looks real. `/health/data` reports a season type whose stored numbers stopped changing, rather than a job that failed, so a frozen source shows too. Turned down: a page per player (900 requests a day).

**D-087 — Playoff games: series from our own games, nothing stored that isn't decided** (2026-12-25)
(1) The play-in is stored as POST with `playoff_round` 0: a new `seasonType` would break the app on phones (1.2.0). (2) The series score is counted from our stored results, so a game shows the score of its night; the sources only give today's. (3) A game without decided teams or a start time is not stored; it appears once both are known. (4) Games 6 and 7 are cancelled once a side has four wins, never because a response lacks them. (5) A game counts as stuck after 8 h live, 4 h otherwise: the longest playoff games took about six.

## API

**D-044 — Read API v1: one zod contract, preferences in the query** (2026-10-19)
`packages/shared/src/contract/` holds the query and response schemas. Responses are non-strict and error codes plain strings, so an older app survives added fields. Lists hold at most 200; malformed values → 400, unknown IDs and parameters are ignored. The request log has the path, never the query. A deselected league's games don't appear on a day, but its game page opens. Turned down: strict responses (old apps break), the latest game day computed from preferences.

**D-046 — Players and search** (2026-10-19)
Search matches a substring of a lower-case, accent-free name, active players first, then word starts, then by name; it ignores `hide`, because the user is looking on purpose. The player page moves to the new season at the first regular-season game, so the preseason keeps last season's numbers (owner). Stored season stats are parsed on read, so a drifting mapper fails loudly. The typed client lives in `packages/shared` with an injected `fetch` and sorted lists: one URL per set of preferences. CORS allows only `CORS_ORIGINS`. Turned down: prefix-only matching (misses second names), `pg_trgm` (an extension for ~1,500 rows).

**D-049 — Upcoming rows and the full box score** (2026-10-20, owner)
A game without a stored box score has an `upcoming` row for each shown player whose team plays, so the app answers "who plays tomorrow, and when". The game page shows every stored line of both teams, yours marked. A new row `type` breaks older apps (the schema is a discriminated union): the app must tolerate unknown types first.

**D-051 — Day, game, standings, bracket and team responses: no cache on the device, 60 s in a shared cache** (2026-10-21)
`Cache-Control: public, max-age=0, s-maxage=60`. Why: browsers and Android's HTTP client kept serving a stale day after a refetch; the app's cache is TanStack Query. There is no CDN today.

**D-058 — Staleness alert: `/health/data`, polled by UptimeRobot** (2026-10-25)
503 with every reason: a game without its box score long after its start, a league whose last results runs all failed, no recent successful `schedule` or `standings` run, season stats that stopped updating (D-086). `roster` isn't watched. `/health` only says the database answers and stays green during upstream outages. The limits keep the off-season and one dead game from alerting forever (at most ~48 h). Turned down: alerting from inside the host (dies with it), last-success age only (misses a game that never gets its box score).

**D-059 — Rate limit: 120 requests per minute per client IP on every path, in the app** (2026-12-31)
Keyed on the last `X-Forwarded-For` entry, which our own Caddy sets. In memory: one process, so it is exact. Registered after CORS, so a 429 carries CORS headers. One counter covers `/v1`, the health checks and unknown paths: the health checks query the database too. Refused requests are still logged. Turned down: Caddy's module (a custom build).

**D-098 — Outside data is limited where it enters** (2026-12-31, from the codebase scan and the attack surface analysis)
(1) The polite client reads at most 5 MB per answer (the largest real one is about 1.3 MB) and follows at most three redirects, only within the same origin, each spaced and counted as a request. (2) The adapters' schemas check ranges, IDs and list lengths; a game's date must fit its start time and season. A value outside is a loud error, as rule 2 says. (3) The repositories check once more what a wrong row would break: public IDs, dates, playoff rounds, finite numbers, standings rows; a game's teams can't change once its box score is stored. (4) Rows of teams missing from a new standings table are deleted; a table that leaves out more than two is refused as cut short. (5) Logs and terminal output escape control characters, and a logged path is cut to 200 characters. (6) A connection idle for 30 s is closed; a database query stops after 15 s, so its error still reaches the client. (7) The app has no sitemap page and no `ourplayers:` link scheme (owner: never shared). Side effect on Android: the router's own not-found page can't be shown; nothing in the app leads there.
If a league outgrows a cap (40 teams, 50 games a day, 60 players per group, 20 periods), its job fails and names the field: raise the number in `sources/*/schemas.ts`. Turned down: a time limit for whole jobs (the caps already bound their work), picking one of two teams that share an abbreviation (a guess; the job fails instead). What stays open on purpose is in `docs/SECURITY-CHECKS.md` section 5.

**D-089 — The bracket is built from our table and games** (2026-12-25)
`GET /v1/bracket/{league}` uses the stored final table and playoff games, alike for both leagues; for spring 2026 it gave exactly the NHL's own 15 series. The app offers it from the regular season's last weeks (every team has played 60 games) until the new season; until the playoffs it shows round 1 "If the playoffs started today" (owner: playoff things shouldn't show all year). It opens on the bracket once a playoff game was played; a link to a team's row opens the table. Turned down: the NHL's bracket endpoint (one league only).

**D-090 — Before the playoffs the bracket shows what is locked** (2026-12-25)
A check for a sure playoff spot, a lock for a sure seed, worked out from our table by who can still pass whom (`apps/server/src/api/secured.ts`). A tie counts as open. Compared with the NHL's own marks on 11 days it was never early, sometimes late. If a league changes its number of games, `gamesLeft` must follow, or it locks too early. Turned down: the sources' letters (a migration, two alphabets, none for a locked seed).

**D-093 — A game page loads its own game; tests share a database** (2026-12-25)
`loadBoxScore` reads the game and its players, not the whole day. Test databases come from a pool and are emptied between tests: a test must undo any change to the schema or to what `migrate()` seeds, and one that fakes `setTimeout` runs in the `server-clock` project. Overlapping tests go only when breaking the code they cover fails another test. Not done: the selection rule in SQL (rule 7), deleting fixtures no test reads (`docs/sources` cites them).

## App

**D-047 — App shell: token theme, one persisted preferences object, TanStack Query, single-page web build** (2026-10-19)
Preferences are one versioned Zustand object on AsyncStorage (key `prefs`), changed only through pure functions and checked on load, so corrupt storage can't blank the app; the root renders nothing until they are loaded. The web build is `web.output: "single"`, because pre-rendering would show the defaults first. Every request aborts after 10 s, since Android's client has no timeout. `pnpm screenshots` uses its own seeded API with a fixed clock, never the dev database.

**D-050 — Today: the day in the URL, US game days, shared card text, in-memory cache** (2026-10-21, owner)
`?date=YYYY-MM-DD`, so a reload or shared link keeps the day. A start on another local date gets its weekday ("Sat 04:00"), in English like the rest of v1. Card text lives once in `packages/shared/src/format.ts`. Server data isn't persisted: a cold start offline shows an error. Turned down: grouping by local date (splits a night), NetInfo (a native module for one banner).

**D-052 — Favorites and hidden** (2026-10-21, owner)
`setMark` keeps the lists disjoint; hidden wins if storage says both. They live on the device and in the API query, never in a page URL. Players of a deselected league stay stored but aren't listed. Loading drops only malformed IDs. Undo exists only in Settings, where a removed row stays dimmed until you leave; elsewhere a second tap undoes.

**D-053 — Player and game pages stack over Today; one per-player rule** (2026-10-22)
`unstable_settings.anchor` gives a reloaded or shared page a way back to Today. `boxScoreRows` and `gameDayRows` share their row rule, so page and day can't drift. A 404 says "No such player." at once, without a retry. A box-score line whose team is on neither side fails the page, because it can only be broken data. The ID in the request log is accepted (owner: a viewed page is not a preference).

**D-055 — Today: a day that can't open keeps the shown day** (2026-10-22, owner)
The banner names the day that failed and offers Try again; a failed preference change on the same day says the saved data is showing. Only a cold start shows the full-screen error. Why: the old day is real data, and before this a failed step looked like an ignored tap.

**D-065 — Look: neutral greys, sunrise amber, Instrument Sans, tokens** (2026-11-02, owner)
One amber accent in small areas. Tokens live in `apps/mobile/src/tokens.ts`, contrast-tested in both schemes, and reach components only through `useTheme()`. One row per player at every font size: when columns don't fit, names stay fixed and stats scroll sideways (the owner rejected stacked rows). Every icon and the splash are rendered from one SVG. Motion uses React Native's own `Animated`. Turned down: a styling library (a migration for a look tokens give).

**D-066 — "No games yet" depends on the phone's date** (2026-11-02)
An empty day with nothing stored after it says "yet" only past today + 5 days, because the schedule is stored about a week ahead. Turned down: measuring from the latest game day (said "yet" on past days).

**D-076 — No tab bar, flat sections, Tonight, condensed numerals** (2026-12-04, owner)
Today is the root of a stack with Search, Standings and Settings as header icons; the day dock is the one bottom control, and a swipe changes day. Only your players' lines sit on cards; other games, box scores and season stats are flat. The player hero shows the number instead of a photo. Tonight's day comes from the API's `nextGameDate`, never the device's date (rule 8). Settings' order stays still while you tick.

**D-077 — Settings' collapsed countries: ticked first, then the first 6 others A–Z** (2026-12-05, owner)
It reads as one alphabet. Countries without players sink to the end. Turned down: the 6 with the most players (read as "ordered by size").

**D-078 — A calmer Today: the stats lead** (2026-12-12, owner)
Things were turned down, not shrunk: the night summary shows only on days without cards; the W/L tag is outlined; the dock's unselected days and dots are grey; Tonight's times are regular weight. "N more games tonight" opens in place. A game with your players on both sides is one card. Box-score names are "T. van Riemsdyk", ending in "…" when too long, never the surname alone. Kept on purpose: the score line's size, the date title, the shooting line, the dock always visible.

**D-082 — Last season's table stays, labelled, until the new one arrives** (2026-12-24, owner)
The team you came from has your players' amber bar in the standings. With both leagues on, standings open on the NHL. A live game in Tonight shows no records. A player without a team links to the team of his last game.

**D-083 — Team names, places and stat labels** (2026-12-24, owner)
(1) A team is its code or its full name, never the nickname alone, on screen and in spoken labels. (2) Both conferences stand under each other, without a switch. (3) An NHL place is the division's, because that decides the playoffs; an NBA place the conference's. Games store only the conference place, so an NHL game page shows none. (4) A team page says PPG and OPP PPG as ESPN does, GF/GP and GA/GP for the NHL. (5) A Today card's band has three lanes, a team at each end and the score in the centre, or under them where there is no room; the winner is bold, the loser grey, and there is no W/L or "@" in it. Every finished game says "Final". (6) Your player's name in a box score gets one line, up to half the table; a roster whose names don't fit shortens every name. (7) A column cut at the right edge of a scrolling table shows faint: at full strength a cut "27" reads as "2".

**D-084 — A finished game shows records with its result counted** (2026-12-24, owner)
Next to a final score, as the league and stats sites do. The API still holds the record from before; the app adds the one result (`shownStanding`). Not rule 5's "computed from game logs": it is the source's record plus the game it stands on. A finished game shows no place; playoff games count for none. Known limit: the NBA Cup final counts for no record but nothing marks it (parking lot, December 2027).

**D-085 — Home beside Back, a panel for season numbers, forwards and defense apart** (2026-12-24)
(1) Every page with the bar has Home, always in the same place: pages link on without end. Search has none, it is one step from Today. (2) Large tiles always mean that game; season numbers sit in their own panel that names the season. (3) NHL rosters and box scores list Forwards, Defense, Goalies. (4) The dock loads the days in view, and the rest once it is dragged, nearest first, four at a time: Android sends a host five requests at once, and all 29 on every opening would reach the rate limit.

**D-088 — Playoff numbers from his second playoff game** (2026-12-25)
Until then a player's season numbers around a playoff game are his regular season: one game's average is that game. The label always names which. One function, `countsAsPlayoffs`. Turned down: both side by side (too much for a card).

**D-091 — The current look** (2026-12-25, owner picked it over two redesigns)
(1) Games where all your players sat out share one compact card under the others. (2) Team color is strongest on your players' games; Other games keep small stripes (the owner missed them). (3) Zeros step back. (4) Standings give wins and losses a column each, and a name two lines in every row; short of room, L10 goes first, then names become codes. All tables of a box score share one name column. (5) A day away from now says how far ("3 nights ago"). (6) The playoffs are a drawn bracket, one conference at a time, without sideways scrolling; a list before the playoffs, on very narrow phones and at large fonts. (7) A series has its own page, `/series?league=&round=&team=`; a play-in pair is one game and opens that game.

**D-096 — A smaller app bundle; tests share modules** (2026-12-26)
`metro.config.js` answers zod's language index with an empty module (285 KB of script at every start); if zod's file layout moves, the app still works and only grows. The app's test files share one module registry (`isolate: false`), so a file that stubs a global must put it back. Not done: caching `Intl` formatters (stale after a time zone change), stubbing zod's JSON-schema part (schemas use it).

## Hosting and releases

**D-054 — Hosting: one Linode Nanode 1 GB in Frankfurt, Docker Compose** (2026-10-22, owner)
$5 a month plus VAT. Why: the cheapest always-on server that was available and that both upstream APIs answered; our own reverse proxy guarantees no query strings in access logs; room for other small apps; moving is a rebuild (D-021). Turned down on price, availability or unclear query logging: DigitalOcean, Hetzner, OVH, Render, Railway, Fly.io, Lightsail, a serverless rewrite.

**D-057 — Image built locally and shipped over ssh; API at `api.ourplayers.adveis.dev`** (2026-10-25, owner)
`deploy/deploy.sh`: clean tree only, no registry; migrations run at every start. The API's DNS record isn't proxied: Caddy keeps TLS, and the rate limit sees real addresses. Caddy writes no access log; the app's own log (path, status, ms) is the only one. Turned down: a registry with CI deploys (more parts for one box), building on the host (too small), a free subdomain (the URL is baked into app builds).

**D-061 — Web: Cloudflare Workers static assets, only on `ourplayers.adveis.dev`** (2026-10-27, owner)
Assets only, with `not_found_handling: "single-page-application"`, so deep links survive a reload. `workers_dev: false`, because CORS allows one origin. `deploy-web.yml` deploys pushes to `main`. Turned down: GitHub Pages (sub-path, no real fallback), Caddy on the Linode (a production ssh key in CI, and the site down with the box).

**D-064 — Security: fixes and accepted risks** (2026-10-31)
Three layers, re-run from `docs/SECURITY-CHECKS.md`: scanners (repeatable), Claude Security (logic and cross-file flaws scanners miss, but not deterministic), and a manual checklist (live headers, the host, accounts). In place: security headers on the API and a CSP for the site; actions pinned by commit; wrangler locked as a devDependency, so the job with the Cloudflare token installs nothing unlocked; the deploy job limited to `main`; `minimumReleaseAge`; Android asks only for `INTERNET`; zod runs `jitless` in the app, because its `new Function` breaks the CSP; `deploy-web.yml` refuses an API address the CSP doesn't allow. A weekly `pnpm audit` workflow backs up Dependabot, which can miss advisories in the pnpm lockfile. ponytail is pinned to a tag, since Claude Code can't pin a commit. Accepted: advisories in build and dev tools whose fix needs a major bump inside Expo or drizzle-kit (reasons in `pnpm-workspace.yaml`), and those in `docs/SECURITY-CHECKS.md` section 5.

**D-070 — "Our Players", Android package `dev.adveis.ourplayers`** (2026-11-03, owner)
Permanent since the first upload. The reverse of the web host, on the owner's domain; later apps can be `dev.adveis.<app>`. A lapsed domain wouldn't affect the app.

**D-071 — Data safety: declare the request log, no deletion badge, audience 13+, manual uploads** (2026-11-04, owner)
Google exempts no anonymized log, and its Analytics purpose includes watching app health. No deletion badge, because logs rotate by size and nobody could act on a request; a 90-day cap on host logs would change that (parking lot). `eas submit` isn't worth a service-account key. The log fixes that make the answers true must stay: no query parameters in an error, no client address in Caddy's log.

**D-072 — Native build facts** (2026-11-23)
`eas.json` pins `pnpm`, because `corepack: true` breaks EAS's own install. The launcher mark is drawn at 70% and the splash at 140 dp (owner, on the phone). Play's automatic protection stays on.

**D-073 — Google Play shows the owner's legal name** (2026-11-24, owner)
A personal account shows name, country and developer email either way. Declared non-trader; the public email is `ourplayers@adveis.dev`. Turned down: an organisation account (needs a registered business).

**D-080 — Caddy lives in its own project, the private `server` repo** (2026-12-23, owner)
The host will run more apps, and one program holds ports 80 and 443. This repo's Compose has only `api` and `db`; Caddy reaches the API on the network `web-our-players`, one network per app so they can't reach each other; `deploy.sh` installs `deploy/our-players.caddy`. Turned down: a second Linode, Cloudflare Tunnel (all traffic goes through Cloudflare).

**D-092 — A small server on the same stack** (2026-12-25)
(1) An esbuild bundle on distroless: no `node_modules`, shell or package manager; scripts run as `node job.mjs`. (2) Memory: `--max-semi-space-size=8` (2 and 4 were slower) and fixed malloc thresholds, because glibc otherwise keeps the space of large ESPN answers; small Postgres buffers, four pooled connections. (3) Health checks start a second Node, so they run every 5 minutes after the start. (4) `init: true`, so Ctrl-C stops a one-off job. (5) Memory limits, so no app takes the others down (owner): API 256 MB + 128 swap, Postgres 192 + 64; a container over its limit restarts alone. Not done: `postgres:17-alpine` (sorts text differently, so the live volume would need a reindex), an in-memory response cache (stale days), deleting old `job_runs` (tiny, and the history of failures), a CPU limit.

**D-095 — The bundle leaves out what production never runs** (2026-12-26)
PGlite is swapped for a stub (6 MB of memory). zod is imported as `import * as z`, because the named `z` brings all its languages (4 to 6 MB); Biome enforces it. `MALLOC_ARENA_MAX=1`. CI runs the bundled scripts on an empty database. Not done: `Promise.all` inside one request (one CPU, four connections), minifying (unreadable stack traces).

## Working with Claude

**D-022 — Superpowers drives planned sessions** (2026-10-16, owner)
Brainstorm → plan → subagent-driven development → `/handoff`; `docs/SESSIONS.md` has our rules for it. Why: the owner wants to be hands-off with high quality. During execution superpowers' rulings replace check-ins. No worktrees: the branch is the isolation, and each one needs its own install.

**D-023 — Plugins** (2026-12-26)
In the project: superpowers (process), ponytail (against bloat), context7 (current framework docs), claude-security (scans), frontend-design (new UI). The project's test rules beat ponytail's. `/code-review` is the built-in one, not the plugin. Removed: Expo's plugin, never used since October while it added about 20 skills and 80 tools to every session; switch it on for an Expo SDK upgrade. Also removed with the design loop they served: the Playwright MCP server and the design agents.

**D-024 — One branch and one pull request per session** (2026-10-16, owner)
From the latest `main`; `/handoff` reviews, opens the PR and runs `/code-review`; the owner merges with a merge commit once CI is green, which keeps the red/green commits. `main` is protected. Cloud sessions create the session's branch too, instead of `claude/…`. Turned down: a PR per group of sessions (larger diffs, worse reviews), squash merges.

**D-079 — Opus 5.6 for every session and helper agent** (2026-12-23, owner)
Medium effort is the base, high for bugs, upstream breakage and intricate logic. The reviewer runs at high and tries to disprove its serious findings, because precision is this model's weak side in reviews. A session stops at a green checkpoint around 200K tokens of context. If the weekly limit bites: implementers on Sonnet or `superpowers:executing-plans`, reviewers stay on Opus. After a model change, run `/doctor prompt-audit`.

**D-094 — Auto mode's check approves pushes and most gh writes** (2026-12-26, owner)
The `ask` list keeps only what `/handoff` doesn't need (`.claude/settings.json`), and the project sets no default mode. Why: an `ask` rule prompts even in auto mode, and a prompt nobody can judge protects less than the check. The deny rules stay, those for Playwright and Mobbin too, although the project no longer loads either: a server added on the machine could still run code on it, read any file or write to the owner's account. Cost: text injected through the public repo could steer a gh write (publish a file, merge a PR, change settings), and only auto mode's check stops that. Turned down: no `ask` rules at all; allow rules for gh writes (they skip the check).

**D-097 — The repo keeps only what applies now** (2026-12-26, the owner asked two models for a reduction and left the choices to them)
Finished specs and plans, the session log, finished session sections and superseded decisions are deleted; git history and the pull requests keep them. The pull request is the session's log, and `/handoff` deletes the specs and plans of sessions already merged. Why: every session paid to read or search about 1 MB of history. Turned down: an archive folder (still found by every search).
