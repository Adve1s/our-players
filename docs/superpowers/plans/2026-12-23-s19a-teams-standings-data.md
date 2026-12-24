# S19a: Teams and Standings, Data and API: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The API serves league standings, team pages, and each team's record from before every game.

**Architecture:** A `standings` job keeps one row per team and copies record and place onto games that haven't started; a started game is never written again. `backfill` fills past games from the sources. Two new endpoints and additive fields on the existing ones read only the database.

**Tech Stack:** TypeScript, zod 4, Drizzle 0.45 on Postgres/PGlite, Hono, Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-23-s19-teams-standings.md` (S19a parts). Contract: `docs/SESSIONS.md` §S19a.

## Global Constraints

- `docs/SESSION-RULES.md` wins over the skills. Helper agents run with `model: opus`. Branch `s19-teams`. Never merge, rebase, force-push or push to `main`.
- Full check, green before each commit: `pnpm typecheck && pnpm lint && pnpm test --maxWorkers=2`. Nothing heavy beside it.
- No new runtime dependency, no `any`, named exports, kebab-case files. Comments say why. Read `.claude/rules/adapters.md` before Tasks 2–3 and `.claude/rules/tests.md` before any test.
- Upstream HTTP only through the polite client. Fixtures only through `pnpm fixtures:record`, never edited by hand. Migrations only through `pnpm db:generate`.
- Jobs are idempotent. The clock is injected; `updated_at` uses the database's `now()`.
- `selection.ts` is the only selection rule. Everything new on existing responses is additive.
- Existing tests keep their expectations, with one exception: tests that build a `SchedulerState`, a `DataHealthInput` or a full `lastRuns` gain the `standings` entry, and a test that lists every due job gains the `standings` decision. List each changed test in the task report.

**Out of scope (from the spec):**
- Following teams, team search, team preferences
- A full-season schedule; standings for a past date
- Team stats that need another source (power play %, and so on); clinched/eliminated marks; injuries
- Records in Other games; place on Today
- Other standings views (division, whole league)
- Logos; any redesign
- Also not here: anything under `apps/mobile` (S19b)

**Acceptance criteria:** §S19a 1–8. Tasks: 1 → T2, T3, T5 · 2 → T4, T5 · 3 → T5 · 4 → T4, T5 · 5 → T6, T7 · 6 → T8 · 7 → all. Criterion 8 is the owner's, after the merge.

## Review Focus

1. **The first week of a season,** while the source still answers with last season: a new game must not show last season's 50-win record (T4).
2. **The standings request fails or comes back empty:** records already on games stay, and upcoming games still fill from the stored rows (T4, T5).
3. **A game past its start but still stored as SCHEDULED** (late poll): its record must not move (T4).
4. **A postponed game played weeks later** under the same ID: it shows the record from before the new date (T4).
5. **A team with no standings row, or a rostered player without stats:** the team endpoint answers with nulls, not a 500 (T7).

---

### Task 1: Shared types, contract and client

**Files:**
- Create: `packages/shared/src/standings.ts`
- Modify: `packages/shared/src/ids.ts`, `src/contract/responses.ts`, `src/client.ts`, `src/index.ts`
- Test: `packages/shared/test/standings.test.ts`, additions to `test/contract.test.ts`

**Interfaces, produces:**

```ts
// standings.ts: zod schemas, types inferred with z.infer
conferenceSchema = z.enum(['EAST', 'WEST']);                                   // Conference
teamRecordSchema = { wins: int, losses: int, otLosses: int | null };           // TeamRecord; null for the NBA
gameStandingSchema = teamRecord + { place: { conference, rank: int } | null }; // GameStanding
standingSchema = teamRecord + {                                                // Standing: what adapters return
  season: string; teamExternalId: string | null; teamAbbrev: string;           // the NHL gives no ID here
  fullName: string; conference: Conference; division: string | null;
  conferenceRank: int; divisionRank: int | null; wildcardRank: int | null;
  gamesPlayed: int; points: int | null; winPct: number;
  gamesBehind: number | null; scoredPerGame: number | null; allowedPerGame: number | null;
  lastTen: TeamRecord | null; streak: string | null; home: TeamRecord | null; away: TeamRecord | null;
};
PastRecord = { season: string; teamExternalId: string | null; teamAbbrev: string; standing: GameStanding };

// ids.ts
teamPublicId(league: League, externalId: string): PublicId      // 'nhl-5', 'nba-17'

// responses.ts
teamScore            += { id: publicIdSchema.optional(), standing: gameStandingSchema.nullish() }
playerSummary.team   += { id: publicIdSchema.optional() }
gameSummarySchema     = the existing `gameSummary`, now exported; type GameSummary
standingRowSchema     = standingSchema without season, teamExternalId, teamAbbrev, fullName
                        + { team: { id, abbrev, name, fullName } }              // StandingRow
standingsResponseSchema = { league, season: string | null, updatedAt: iso datetime | null, teams: StandingRow[] }
teamResponseSchema = {
  team: { id, league, abbrev, name }, standing: StandingRow | null,
  nextGames: GameSummary[], lastGames: GameSummary[],
  roster: { id, firstName, lastName, nationality, position, positionGroup, jersey,
            shown: boolean, seasonStats: SeasonStatsEntry | null }[] }

// client.ts
standings(league: League)            // GET /v1/standings/{league}
team(id: string, prefs: Prefs)       // GET /v1/teams/{id}?<prefs>
```

The new fields on existing responses are optional, with a comment saying why: a newer app must still parse an API that was rolled back.

- [ ] **Step 1: Failing tests.** `teamPublicId('NBA', '17')` is `'nba-17'`. `gameStandingSchema` accepts `{ wins: 21, losses: 19, otLosses: 7, place: { conference: 'EAST', rank: 15 } }` and the same with `place: null`, and rejects `wins: -1` and `rank: 0`. A day response without `id` or `standing` still parses; one with them keeps them. The client asks for `/v1/standings/NHL` and for `/v1/teams/nhl-5?` plus the four preference keys.
- [ ] **Step 2: Run** `pnpm test packages/shared`. Expected: the new tests fail on missing exports.
- [ ] **Step 3: Implement** as above. Integers use `z.int().min(0)`, ranks `z.int().min(1)`.
- [ ] **Step 4: Run** the same command, then `pnpm typecheck` (the app must compile unchanged). Expected: PASS.
- [ ] **Step 5: Full check, commit** `feat(shared): standings and team contract`

---

### Task 2: NHL standings adapter

**Files:**
- Create: `apps/server/src/sources/nhl/map-standings.ts`
- Modify: `src/sources/nhl/{client,schemas,index}.ts`, `scripts/endpoints.ts`, `docs/sources/nhl.md`
- Test: `apps/server/test/nhl-standings.test.ts`
- Fixtures: `nhl/standings/2026-01-16`, `2026-03-23`, `2026-09-28` (empty), `2026-09-30` (teams with no games)

**Interfaces:**
- Consumes: `Standing`, `PastRecord` (T1).
- Produces: `nhlUrls.standings(date: string)` (`'now'` or `YYYY-MM-DD`) · `mapStandings(raw: unknown): { standings: Standing[]; warnings: string[] }` · `fetchStandings(client, date = 'now')` · `fetchRecordsBefore(client, date: string): Promise<{ records: PastRecord[]; warnings: string[] }>` (the standings of `addDays(date, -1)`; `place` null at 0 games played)

- [ ] **Step 1: Add the URL and endpoint, record the four fixtures:** `pnpm fixtures:record nhl standings <id>` each. Expected: four files with `.meta.json`. Commit them with the tests.
- [ ] **Step 2: Failing tests:**

```ts
// 2026-03-23, PIT
{ season: '2025-26', teamExternalId: null, teamAbbrev: 'PIT', fullName: 'Pittsburgh Penguins',
  conference: 'EAST', division: 'Metropolitan', conferenceRank: 6, divisionRank: 2, wildcardRank: null,
  gamesPlayed: 70, wins: 35, losses: 19, otLosses: 16, points: 86, gamesBehind: null, streak: 'L1',
  lastTen: { wins: 4, losses: 3, otLosses: 3 },
  home: { wins: 17, losses: 10, otLosses: 8 }, away: { wins: 18, losses: 9, otLosses: 8 } }
// winPct 0.5; scoredPerGame ≈ 241/70, allowedPerGame ≈ 219/70 (toBeCloseTo, 3)
// 2026-01-16, CBJ: 21-19-7, conferenceRank 15, divisionRank 7, wildcardRank 9
// 2026-03-23: 32 standings, no warnings
// 2026-09-28: standings [] and one warning
// 2026-09-30, ANA: gamesPlayed 0, streak null, scoredPerGame null, allowedPerGame null
// a gameTypeId other than 2 (changed in memory): standings [] and one warning
// an unknown conferenceName (changed in memory) throws, naming "nhl standings" and the value
// fetchRecordsBefore('2026-01-17') requests standings/2026-01-16; its records' CBJ is
//   { season: '2025-26', teamExternalId: null, teamAbbrev: 'CBJ',
//     standing: { wins: 21, losses: 19, otLosses: 7, place: { conference: 'EAST', rank: 15 } } }
```

- [ ] **Step 3: Run** `pnpm test nhl-standings`. Expected: FAIL, `mapStandings` is not exported.
- [ ] **Step 4: Implement.** Per game = goals ÷ games played. `wildcardSequence` 0 → null. Streak = `streakCode + streakCount`. `streakCode` is absent at 0 games, so it is optional; every other field used is required.
- [ ] **Step 5: Run** the test again (PASS), document the endpoint and its empty and zero-game answers in `docs/sources/nhl.md`, full check, commit `feat(server): NHL standings adapter`

---

### Task 3: NBA standings adapter

**Files:**
- Create: `apps/server/src/sources/espn-nba/map-standings.ts`, `map-records.ts`
- Modify: `src/sources/espn-nba/{client,schemas,index}.ts`, `src/jobs/adapters.ts`, `scripts/endpoints.ts`, `docs/sources/espn-nba.md`
- Test: `apps/server/test/espn-nba-standings.test.ts`
- Fixtures: `espn-nba/standings/2026` (2025-26, final), `espn-nba/scoreboard/2025-12-16` (Cup final), `espn-nba/scoreboard/2026-04-25` (playoffs)

**Interfaces:**
- Consumes: `Standing`, `PastRecord` (T1); T2's functions for `ADAPTERS`.
- Produces: `espnUrls.standings(endYear?: string)` (`https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?level=2`, plus `&season=` when given) · `mapStandings` and `fetchStandings(client)` with T2's result shape · `mapRecordsBefore(raw: unknown): { records: PastRecord[]; warnings: string[] }` · `fetchRecordsBefore(client, date)` (reads the scoreboard of `date`)
- `LeagueAdapter` gains `standings(client): Promise<{ standings: Standing[]; warnings: string[] }>` and `recordsBefore(client, date): Promise<{ records: PastRecord[]; warnings: string[] }>` for both leagues.

- [ ] **Step 1: Add the URL and endpoint (its id is the end year), record the three fixtures.**
- [ ] **Step 2: Failing tests:**

```ts
// standings/2026, GS
{ season: '2025-26', teamExternalId: '9', teamAbbrev: 'GS', fullName: 'Golden State Warriors',
  conference: 'WEST', division: null, conferenceRank: 10, divisionRank: null, wildcardRank: null,
  gamesPlayed: 82, wins: 37, losses: 45, otLosses: null, points: null, gamesBehind: 27, streak: 'L3',
  lastTen: { wins: 3, losses: 7, otLosses: null },
  home: { wins: 22, losses: 19, otLosses: null }, away: { wins: 15, losses: 26, otLosses: null } }
// winPct ≈ 0.451, scoredPerGame ≈ 114.61, allowedPerGame ≈ 115.17
// DET: conferenceRank 1, gamesBehind 0, streak 'W3'. 30 teams, no warnings
// seasonType 1 (changed in memory): standings [] and one warning
// an entry without a "wins" stat throws, naming "espn-nba standings" and the team
// an entry without "lasttengames": lastTen null

// mapRecordsBefore, scoreboard/2026-03-16: ATL (win, 37-31 after) → 36-31; ORL (loss, 38-29) → 38-28;
//   GS (win, 33-35) → 32-35; each otLosses null, place null, season '2025-26'
// scoreboard/2026-04-25: OKC 64-18 and PHX 45-37 unchanged (playoffs)
// scoreboard/2026-10-10 (preseason) → []; scoreboard/2025-12-16 (Cup final, no records) → []
// a final whose stored record can't contain its result (0 wins after a win) throws, naming the game
```

- [ ] **Step 3: Run** `pnpm test espn-nba-standings`. Expected: FAIL on missing exports.
- [ ] **Step 4: Implement.** Find stats by `type` (`wins`, `losses`, `winpercent`, `gamesbehind`, `playoffseed`, `streak`, `avgpointsfor`, `avgpointsagainst`, `home`, `road`, `lasttengames`), never by position. Streak is the `displayValue`. Only `STATUS_FINAL` events give past records. `records` and `winner` join the scoreboard schema as optional, so existing fixtures still parse.
- [ ] **Step 5: Run** the test and `pnpm test espn-nba` (PASS), document both in `docs/sources/espn-nba.md` (why `level=2`; `playoffSeed`; no record on the Cup final), full check, commit `feat(server): NBA standings adapter`

---

### Task 4: Storage and freezing

**Files:**
- Modify: `apps/server/src/db/schema.ts`; generate `drizzle/0002_*.sql`
- Create: `apps/server/src/db/standings.ts`
- Test: `apps/server/test/standings.test.ts`

**Interfaces:**
- Consumes: `Standing`, `PastRecord`, `GameStanding` (T1); `playedOrPlaying` (`db/games.ts`), `conflictUpdate`.
- Produces:
  - table `standings` (primary key `team_id`, columns as `Standing` minus the team keys; `last_ten`, `home`, `away` jsonb; `updated_at`), and `games.awayStanding` / `games.homeStanding`, jsonb `GameStanding`, nullable
  - `upsertStandings(db, league: League, rows: readonly Standing[]): Promise<number>`
  - `freezeUpcoming(db, league: League, now: Date): Promise<number>`
  - `fillPast(db, league: League, date: string, records: readonly PastRecord[]): Promise<number>`

  The numbers are rows written.

**Rules:**
- Teams match by external ID when given, else by abbreviation within the league. Any unknown team throws `unknown team <league>/<abbrev>` before anything is written.
- `freezeUpcoming` touches games with status `SCHEDULED`, `start_time_utc > now` and type not `PRE`. For each side: a standings row of the **game's season** with games played gives record and place; with 0 games, 0-0 and `place: null`. No row of that season: 0-0 with `place: null` if the game is `REG` and the team has no started regular-season game of that season stored, otherwise null: a 0-0 written before the opener is cleared once it isn't true.
- `fillPast` touches `FINAL`, non-`PRE` games of that date. A matching record of the same season is written, except when it has no place and the stored W-L-OTL is equal: then the stored value stays. No record, NHL: with an empty list, 0-0-0 with `place: null` if the game is `REG` and the team has no earlier regular-season game of that season stored, otherwise unchanged; with a non-empty list, throw `no past record for NHL/<abbrev>` before writing anything (a table always has every team). No record, NBA: unchanged.
- 0-0 means `otLosses: 0` in the NHL and `null` in the NBA. "Started" and "earlier" ignore postponed and cancelled games. Only changed rows are written.

- [ ] **Step 1: Schema and `pnpm db:generate`.** Expected: one new migration with one `CREATE TABLE` and two `ADD COLUMN`, nothing dropped.
- [ ] **Step 2: Failing tests,** with teams and games built from `test/db-data.ts`:

| Test | Expect |
|---|---|
| storing the same standings twice | second call returns 0, `updated_at` unchanged |
| an unknown abbreviation among valid rows | throws `unknown team NHL/XYZ`, no row stored |
| a scheduled game tomorrow | both sides hold the stored record and place |
| freezing twice | second call returns 0 |
| new standings after its start passed, still SCHEDULED | unchanged |
| new standings once it is LIVE, and once FINAL | unchanged |
| a preseason game | null |
| a playoff game | the stored regular-season record and place |
| stored rows are last season's, a new-season opener | 0-0-0, `place: null`, not last season's record |
| two games frozen at 0-0, then the opener starts with no row of this season | the second game goes back to null, the opener keeps 0-0 |
| a row of this season with 0 games played | 0-0-0, `place: null` |
| a game goes POSTPONED, then SCHEDULED at a later date | the newer record |
| `upsertGames` runs again over a frozen game | both columns unchanged |
| `fillPast` with a different record on a frozen game | overwritten |
| `fillPast`, NBA, same record, stored place 5th | place kept |
| `fillPast`, NBA, different record, stored place 5th | new record, `place: null` |
| `fillPast`, NHL, no records, the team's first game | 0-0-0, `place: null` |
| `fillPast`, NHL, no records, a playoff game | unchanged |

- [ ] **Step 3: Run** `pnpm test apps/server/test/standings.test.ts`. Expected: FAIL on the missing module.
- [ ] **Step 4: Implement.** Load the league's rows and the candidate games, compute in a pure helper, update changed games one by one (tens of rows at most).
- [ ] **Step 5: Run** it again (PASS), full check, commit `feat(server): store standings and freeze records on games`

---

### Task 5: Job, scheduler, health, backfill

**Files:**
- Create: `apps/server/src/jobs/standings.ts`
- Modify: `src/jobs/{index,backfill}.ts`, `src/scheduler/decide.ts`, `src/api/data-health.ts`, the usage line in `scripts/job.ts`
- Test: `apps/server/test/jobs-standings.test.ts`; additions to `scheduler-decide`, `data-health` and `cli-args` tests

**Interfaces:**
- Consumes: `ADAPTERS[league].standings` / `.recordsBefore` (T3); T4's three functions.
- Produces: `standingsJob: Job`, registered as `standings`; `STANDINGS_SETTLE_MS = 30 * 60 * 1000` in `decide.ts`; `DataHealthInput.lastStandingsSuccess: Partial<Record<League, Date>>`.

**Rules:**
- **Job:** fetch, log warnings, `upsertStandings` when there are rows, then always `freezeUpcoming`. A failed fetch or upsert calls `run.fail` and still freezes. Counts: `standings`, `gamesFrozen`.
- **Decision:** reason `'never run'` with no earlier run; `'daily 09:00'` by the existing `dailyDue`; `'games finished'` when a FINAL game has `finalAt > lastRun − STANDINGS_SETTLE_MS`. One decision at most, in that order. It comes after `results` and before `roster`.
- **Backfill:** after each `ingestDay`, `fillPast` with `recordsBefore(day)`, its warnings logged. A failure calls `run.fail('records <day>: …')` and the loop goes on. Count: `recordsFilled`.
- **Health:** `<league>: no successful standings run in 50 h`, the same limit as `schedule`, but only `succeeded` runs count: a failed fetch ends `partial`, and must not look healthy.

- [ ] **Step 1: Failing tests:**
  - job over `standings/2026-03-23` stores 32 rows; a second run stores 0 and freezes 0
  - an empty answer: status `succeeded`, stored rows kept, a scheduled playoff game still gets the stored record
  - a 404: the run is `partial`, stored rows kept, a scheduled game still gets its record
  - decide: never run → due; ran at 09:05 with no new final → nothing; a final 1 minute after the last run → `'games finished'`; a final 29 minutes before the last run → due; 30 minutes before → nothing; both a daily slot and a new final → one decision; order `schedule, results, standings, roster, season-stats`
  - backfill of NHL 2026-01-17 (as `api-seed.ts` routes it) plus `standings/2026-01-16`: CBJ `21-19-7`, 15th in the East; PIT `22-14-10`, 8th
  - backfill of NBA 2026-03-16: GS `32-35`, ATL `36-31`, ORL `38-28`, `place: null`
  - backfill with the standings a 404: the games and lines are stored, the run is `partial`
  - health: stale when never succeeded and at 50 h 1 min, fresh at exactly 50 h, checked per league; a `partial` run doesn't count
- [ ] **Step 2: Run** `pnpm test jobs-standings scheduler-decide data-health cli-args`. Expected: the new tests fail.
- [ ] **Step 3: Implement.** Add `standings` to `RAN_TODAY_NHL` in the decide tests at `NOW` (14:00), so the existing cases keep their expectations.
- [ ] **Step 4: Run** the same tests plus `pnpm test scheduler` (PASS).
- [ ] **Step 5: Full check, commit** `feat(server): standings job, schedule, health and backfill`

---

### Task 6: Records and team IDs on days, games and players

**Files:**
- Create: `apps/server/src/api/game-summary.ts`
- Modify: `src/recap.ts`, `src/game-day-rows.ts` (`DayTeam` gains optional `publicId`, `standing`), `src/api/{day,players}.ts`, `test/api-seed.ts`
- Test: additions to `api-days.test.ts`, `api-players.test.ts`

**Interfaces:**
- Produces: `loadGameSummaries(db, { where: SQL, orderBy: SQL[], limit: number }): Promise<GameSummary[]>` in `game-summary.ts`, for T7; `toGameSummary(row): GameSummary` shared with the player's game log · `seedStandings(handle: DbHandle): Promise<void>` in `api-seed.ts`: the `standings` job for both leagues at `2026-03-24T12:00:00Z` over `nhl/standings/2026-03-23` and `espn-nba/standings/2026`, then `backfill` of NHL 2026-01-17 and NBA 2026-03-16 and 2026-03-23

`seedApiDb` stays as it is, so existing tests see the same data.

- [ ] **Step 1: Failing tests** after `seedApiDb` + `seedStandings`: `/v1/days/2026-01-17` has CBJ with `id: 'nhl-29'` and `standing: { wins: 21, losses: 19, otLosses: 7, place: { conference: 'EAST', rank: 15 } }`; `/v1/games/nhl-2025020760` has the same; Merzļikins' newest log entry carries both sides' `id` and `standing`, and his summary `team.id` is `'nhl-29'` there and in search. Without `seedStandings`, `standing` is null.
- [ ] **Step 2: Run** `pnpm test api-days api-players`. Expected: the new tests fail.
- [ ] **Step 3: Implement.** Stored standings go through `gameStandingSchema.parse`, so a drifting writer fails loudly.
- [ ] **Step 4: Run** again (PASS), with `pnpm test recap game-day-rows`.
- [ ] **Step 5: Full check, commit** `feat(server): records and team ids on days, games and players`

---

### Task 7: Standings and team endpoints

**Files:**
- Create: `apps/server/src/api/{standings,teams}.ts`
- Modify: `src/api/app.ts`
- Test: `apps/server/test/api-standings.test.ts`, `api-teams.test.ts`

**Interfaces:**
- Consumes: T1's response types, `loadGameSummaries` and `seedStandings` (T6), `currentSeason`, `isShown`.
- Produces: `loadStandings(db, league): Promise<StandingsResponse>` · `loadTeam(db, teamId: PublicId, prefs: Prefs, now: Date): Promise<TeamResponse | null>`

**Rules:**
- `/v1/standings/:league` takes `NHL` or `NBA`; anything else is a 400. Teams go EAST then WEST, by conference rank. `updatedAt` is the newest row's `updated_at`. Nothing stored: `season: null`, `updatedAt: null`, `teams: []`.
- `/v1/teams/:teamId` parses with `publicIdSchema` (400) and answers 404 for an unknown team. Both endpoints send the day endpoint's `Cache-Control`.
- **Next games:** at most 3, status `LIVE` or `SCHEDULED`, started no more than 24 h ago (`RESULTS_WINDOW_MS`); LIVE first, then by start.
- **Last games:** at most 5 `FINAL` games of `currentSeason(db, league, now)`. Non-preseason games are picked first, newest first; preseason games only fill the remaining places. The result is newest first.
- **Roster:** active players whose current team it is. `seasonStats` is the `REG` row of `currentSeason(…, { skipPreseason: true })`, parsed by `seasonStatsEntrySchema`, or null. Order: shown first; then skaters and basketball players before goalies; with stats before without; points per the source's basis (`totals`: hockey total points, basketball points ÷ games played, 0 at 0 games), goalies by games played; ties by last name, then public ID.

- [ ] **Step 1: Failing tests:**
  - `/v1/standings/NHL`: 32 teams, first is conference `EAST` rank 1, PIT has `team: { id: 'nhl-5', abbrev: 'PIT', name: 'Penguins', fullName: 'Pittsburgh Penguins' }`, rank 6, points 86; `/v1/standings/NBA`: 30 teams, DET first; before any standings: the empty answer; `/v1/standings/KHL`: 400
  - `/v1/teams/nhl-5?countries=LVA…`: Silovs is first in the roster with `shown: true`; Rust has `shown: false` and season stats; goalies come after skaters among those not shown; hiding Silovs makes him `shown: false`
  - deselecting the NHL marks nobody; `/v1/teams/nhl-999`: 404; `/v1/teams/5`: 400
  - a team without a standings row: `standing: null`, status 200; a rostered player without stats: `seasonStats: null`, after those with stats
  - next games: LIVE before SCHEDULED, at most 3, no POSTPONED, none started 25 h ago
  - last games: with 4 regular and 3 preseason finals, 5 come back, the 4 regular included; with 6 regular, no preseason
  - both responses parse through the shared client
- [ ] **Step 2: Run** `pnpm test api-standings api-teams`. Expected: FAIL with 404s.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** again (PASS).
- [ ] **Step 5: Full check, commit** `feat(server): standings and team endpoints`

---

### Task 8: Live check, latency, docs

**Files:** `docs/VISION.md` (§5, §6.1 job table, §8, §10), `docs/DEPLOY.md`, `docs/DECISIONS.md` (D-081), `README.md` (job list)

- [ ] **Step 1: Live run on the dev database** (dev server stopped): `pnpm job standings --league nhl`, the same for `nba`, then `pnpm job backfill` for both leagues over the last 3 finished game days. Expected: `succeeded`; compare three teams with a fresh request to each source and paste the comparison.
- [ ] **Step 2: Repeat both `standings` runs.** Expected: `standings` and `gamesFrozen` are 0, unless a game ended in between.
- [ ] **Step 3:** `pnpm latency`. Expected: `/v1/days/{date}` p95 under 150 ms. Paste the output.
- [ ] **Step 4: Docs.** VISION: team pages and standings move out of "Later" (following and search stay), the `standings` job row, the table and two columns, the two endpoints. DEPLOY: after deploying S19a, stop the API, run the two season `backfill` commands already listed there, start it again; `/health/data` can be red until the first standings run. D-081: records are saved on the game and frozen at its start, with the alternatives from the spec.
- [ ] **Step 5: Full check, commit** `docs(s19a): standings job, endpoints and D-081`

After Task 8: the final whole-branch review (project `reviewer` agent, with the ledger path), then "ready for /handoff".
