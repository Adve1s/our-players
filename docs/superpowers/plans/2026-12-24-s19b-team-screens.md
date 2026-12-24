# S19b: Team and Standings Screens: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** See both teams' records at a glance, and reach a team or the playoff race in a tap.

**Architecture:** Two new stack routes, `/standings` and `/team/[id]`, read the S19a endpoints through TanStack Query hooks. All wording, grouping and column choices are pure functions in `src/lib/standings.ts` and `src/lib/team-page.ts`. Tables, tiles, headings and states reuse `StatTable`, `TileGrid`, `Section`, `Skeleton`, `PageMessage` and `ErrorPage`. Today, the game page and the player page gain lines and links on their existing components.

**Tech Stack:** Expo Router, React Native / react-native-web, TanStack Query, zod contract from `packages/shared`, Vitest, Playwright screenshots. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-23-s19-teams-standings.md` (S19b parts). Contract: `docs/SESSIONS.md` §S19b.

## Global Constraints

- `docs/SESSION-RULES.md` wins over the skills. Helper agents run with `model: opus`. Branch `s19b-team-screens`. Never push, merge, rebase or open a PR.
- Read `docs/app-notes.md` and `.claude/rules/mobile.md` before touching `apps/mobile`, `.claude/rules/tests.md` before any test.
- Checks before each commit: `pnpm typecheck && pnpm lint && pnpm vitest run packages apps/mobile --maxWorkers=2`. A task that changes `apps/server` also runs the server test files that import what it changed, one file at a time. The whole suite, in parts (PROGRESS Known issues), runs in Task 6. Nothing heavy beside it.
- Existing components and tokens only. No hex colors, font sizes, weights, radii or durations outside `tokens.ts`. Light and dark. No logos.
- No `any`, named exports (routes: `export default`), kebab-case files, comments say why.
- An unknown record means no line, never a dash. `0-0` shows only when the API sends it.
- `id` and `standing` are optional in the contract (a rolled-back API): without an ID there is no link, without a standing no line.
- State in `aria-*` props, an `accessibilityLabel` and a 48 dp target on everything touchable. Never text under a `height: 0` box.
- Records stay out of Other games, and places out of Today.
- No existing test is weakened or deleted, no fixture is edited. `stack-insets.test.ts` gains `team`; new insets tests follow it.

**Out of scope:** following teams, team search, team preferences; a full-season schedule or standings for a past date; stats from another source, clinched marks, injuries; records in Other games, place on Today; other standings views; logos, any redesign.

**Acceptance criteria:** §S19b 1–7. Tasks: 1 → T6 (shots added in T2–T5) · 2 → T1 · 3 → T2–T4 · 4 → T2–T5 · 5 → T6 · 6 → T6. Criterion 7 is the owner's.

## Owner's answers (2026-12-24)

1. Autumn: last season's table stays, labelled as last season's, until the new one arrives.
2. The team you came from is marked in standings with the same amber bar as your players.
3. With both leagues on, standings open on the NHL.
4. A live game in Tonight shows no records.
5. A player without a current team links to the team of his last game.
6. Per commit: typecheck, lint, app and shared tests, plus the affected server tests. The whole suite once at the end.

## Review Focus

1. **Autumn, before the new season's first table:** the stored rows are last season's. They must be labelled as last season's, never read as current (T1, T2, T3).
2. **An API without the new fields** (rollback): Today, the game page and the player page render as they do now (T1, T4, T5).
3. **A row with nulls or an odd rank** (no last ten, no streak, no wild-card rank outside the top 3): every team is still listed exactly once (T1).
4. **Switching league while offline or on a slow network:** the old league's rows never stand under the new league's name (T2).
5. **A garbage or repeated URL parameter** (`?league=xyz`, `?team=abc`, `/team/abc`): the default view, or "No such team." (T1, T3).

---

### Task 1: Records, places and standings groups as pure functions, and the two hooks

**Files:**
- Create: `apps/mobile/src/lib/standings.ts`, `apps/mobile/test/standings.test.ts`
- Modify: `apps/mobile/src/api/queries.ts`; its tests in `apps/mobile/test/today-queries.test.ts` or a new `team-queries.test.ts`

**Interfaces, produces:**

```ts
// lib/standings.ts
recordText(r: TeamRecord): string                       // '23-12-9', NBA '32-35'
spokenRecord(r: TeamRecord): string                     // '23 wins, 12 losses, 9 overtime losses'
placeText(p: { conference: Conference; rank: number }): string   // '6th in East'
recordsLine(g: GameSummary, first?: 'away' | 'home'): string | null  // 'GS 32-35 · DAL 23-47'
spokenRecords(g: GameSummary, first?: 'away' | 'home'): string | null // team nicknames, spokenRecord
type StandingsGroup = { title: string | null; rows: StandingRow[]; cuts: number[] } // a line after the nth row
standingsGroups(league: League, conference: Conference, teams: StandingRow[]): StandingsGroup[]
playoffNote(league: League): string
standingsColumns(league: League): Column[]
standingValues(league: League, row: StandingRow): string[]
standingLabel(league: League, row: StandingRow): string // a row's spoken label
isLastSeason(season: string, today: string): boolean    // season !== seasonOf(today)
standingsParams(raw: Record<string, string | string[] | undefined>, leagues: League[]):
  { league: League; conference: Conference; team: PublicId | null }
// api/queries.ts
standingsQuery(league: League); useStandings(league: League)               // key ['standings', league]
teamQuery(id: PublicId | null, prefs: StoredPrefs); useTeam(id, prefs)     // key ['team', id, leagues, countries, favorites, hidden]
```

- [ ] **Step 1: Write the failing tests.** Rows are built in the test from tuples of the recorded 2026-03-23 NHL and 2025-26 NBA tables (type the ranks in; don't import from `apps/server`). Assertions:
  - `recordText`: `23-12-9`, `32-35`, `0-0-0`, `0-0`. `placeText`: 1st, 2nd, 3rd, 4th, 11th, 12th, 13th in East, `15th in West`.
  - `recordsLine`: away first; `first: 'home'` puts the home team first; one side unknown gives the other alone; both `null`, or fields absent, gives `null`.
  - NHL East: groups titled `Atlantic` (BUF, TBL, MTL), `Metropolitan` (CAR, PIT, CBJ), `Wild card` (BOS, NYI, DET, OTT, PHI, WSH, NJD, FLA, TOR, NYR). Only `Wild card` has a cut: `[2]`. NHL West: `Central` (COL, DAL, MIN), `Pacific` (ANA, VGK, EDM), wild card starting UTA, NSH, LAK, cut `[2]`.
  - NBA East: one group, title `null`, DET, BOS, NY, CLE, TOR, ATL, PHI, ORL, CHA, MIA, MIL, CHI, BKN, IND, WSH, cuts `[6, 10]`.
  - Every team appears exactly once when a fourth-placed team has `wildcardRank: null` (it goes to the end of the wild-card list, by conference rank). Two wild-card rows or fewer: no cut past the end.
  - Columns: NHL `GP, W-L-OTL, PTS, L10`; NBA `W, L, PCT, GB, L10`. Values: BUF `71, 44-20-7, 95`; DET NBA `60, 22, .732, –` with GB `–` for 0; ATL GB `14`; `3.5` stays `3.5`; a null last ten is `–`; a 1.000 win percentage is `1.000`.
  - `isLastSeason('2025-26', '2026-10-01')` true, `('2025-26', '2026-06-20')` false.
  - `standingsParams({}, ['NBA', 'NHL'])` → NHL, EAST, no team; `({}, ['NBA'])` → NBA; `{ league: 'NBA', conference: 'WEST', team: 'nba-9' }` kept; `xyz`, arrays and `abc` fall back.
  - `teamQuery`'s key holds every preference; its placeholder is kept for the same ID and dropped for another. `standingsQuery` has no placeholder.
- [ ] **Step 2: Run them, expect failures on missing modules:** `pnpm vitest run apps/mobile/test/standings.test.ts`
- [ ] **Step 3: Implement.** The default league is the first of `leagueSchema.options` the user has on (NHL, then NBA). `playoffNote`: NHL "The top 3 in each division and two wild cards make the playoffs."; NBA "The top 6 make the playoffs, 7th to 10th the play-in." Reuse `seasonOf`, `savePct`, `teamName`, `pageId`.
- [ ] **Step 4: Run the tests, expect a pass; run the checks; commit** `feat(mobile): records, places and standings groups`

### Task 2: The standings screen, its way in, and the screenshot data

**Files:**
- Create: `apps/mobile/src/app/standings.tsx`, `apps/mobile/src/components/segments.tsx`
- Modify: `src/app/_layout.tsx` (route, bar title "Standings"), `src/app/index.tsx` (third header icon), `src/components/stat-table.tsx`, `src/lib/stat-table.ts`, `src/tokens.ts` (`statColumnRecord`), `src/components/skeleton.tsx` (shape `table`), `scripts/screenshots.ts`, `apps/server/scripts/screenshot-api.ts`, `apps/server/test/api-seed.ts`
- Test: `test/stat-table.test.ts`, `test/screen-insets.test.ts` (standings joins the padded screens)

**Interfaces:**
- Consumes: Task 1.
- Produces: `StatTableRow.cut?: boolean` (a heavier line above this row, in both table layouts); `Column.wide: boolean | 'record'`; `<Segments label options={{ value, label }[]} value onChange />` (a radio group, 48 dp targets); `Skeleton shape="table"`; `seedNbaRoster(handle)`.

- [ ] **Step 1: Failing tests:** `columnWidth('record', 1)` equals `layout.statColumnRecord` and grows with the font; `true` and `false` stay as they are; the insets test for `standings`.
- [ ] **Step 2: Build the table changes.** `cut` draws the line in `textMuted` at 2 × hairline. `statColumnRecord` fits `44-13-10` in `type.body`.
- [ ] **Step 3: Build the screen.** League switch over East/West switch, both writing the URL with `router.setParams`. Then a section per group; one `playoffNote` caption under the last. The season (`2026–27`) as the first heading's aside. A row's lead is its place in the group, the team stripe and the nickname, or the code where the nickname has no room. A row pushes `/team/{id}`. The `team` parameter's row is `marked` and scrolled into view once, by measuring its lead against the scroll content. When `isLastSeason`: the caption "Last season’s final table. The new one starts with the season’s first games." above the groups. States: skeleton, error and offline (`ErrorPage`), and "No standings yet." for an empty table.
- [ ] **Step 4: The icon on Today:** `podium-outline`, label "Standings", between Search and Settings; the eyebrow's right margin grows to three targets.
- [ ] **Step 5: Screenshot data.** `screenshot-api.ts` runs `seedStandings` before `seedUpcoming` (so Mar 24's games get frozen records before they go final), then `seedNbaRoster`: the roster job over the recorded teams and the Warriors' roster, partial on purpose. Existing shots must still pass.
- [ ] **Step 6: Shots:** `standings-nhl` (East), `standings-nba` (West), `standings-highlight` (`?league=NBA&conference=WEST&team=nba-9`: the Warriors marked and on screen), `standings-last-season` (response mocked through the contract schema with season `2024-25`), `standings-loading`, `standings-api-down`, `standings-offline`, `flow-today-to-standings` (icon, switch to NBA and West, Back returns to Today). Its `after` checks that a failed league switch shows the error and none of the old league's rows.
- [ ] **Step 7: Run `PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium pnpm screenshots`, look at every new image and the changed Today shots in both schemes, fix, repeat; checks; commit** `feat(mobile): standings screen`

### Task 3: The team page

**Files:**
- Create: `apps/mobile/src/app/team/[id].tsx`, `apps/mobile/src/lib/team-page.ts`, `apps/mobile/src/components/team-games.tsx`, `apps/mobile/test/team-page.test.ts`
- Modify: `src/app/_layout.tsx`, `test/stack-insets.test.ts`, `scripts/screenshots.ts`

**Interfaces, produces:**

```ts
// lib/team-page.ts
seasonTiles(league: League, row: StandingRow): Cell[]
type RosterGroup = { title: 'Skaters' | 'Goalies' | 'Players'; columns: Column[]; rows: { player: RosterPlayer; values: string[] }[] }
rosterGroups(league: League, roster: TeamResponse['roster']): RosterGroup[]   // keeps the API's order
teamGame(g: GameSummary, teamId: PublicId, now: Date, locale?, timeZone?):
  { day: string; where: string; record: string | null; mark: 'W' | 'L' | null; status: string; label: string }
```

- [ ] **Step 1: Failing tests:**
  - NHL tiles: `PTS, GF/GP, GA/GP, L10, STREAK, HOME, AWAY`; per-game values with two decimals. NBA: `W, L, PF/G, PA/G, L10, STREAK, HOME, AWAY`, one decimal. Null values are left out.
  - Roster: skaters `GP G A PTS`, goalies `GP W GAA SV%`, NBA one `Players` group `GP PTS REB AST` per game (total ÷ GP, D-043). A player without stats keeps his place, every value `–`. A goalie without stats is still in Goalies. An empty group is left out.
  - `teamGame`: home `vs Hurricanes`, away `@ Hurricanes`, the opponent's record or null; scheduled → local start with its weekday when the local day differs; live → `Live`; final → mark and `4–3 SO`, own score first.
- [ ] **Step 2: Run, expect failures; implement** on `seasonCells`, `logDay`, `sideResult` and `statusLabel`.
- [ ] **Step 3: Build the page.** Hero: stripe, full name as the h1 (nickname without a standing), league at the right; under it "2nd in East · 23-12-9 ›", a link that pushes `/standings` with league, conference and team. For last season's row it reads "Last season: 2nd in East · 23-12-9 ›", and Season's heading is always "Regular season 2026–27". No standing: no line, and Season says "No standings yet." Then Season, Next games, Last games (both rows push the game), Roster (rows push the player, yours marked). Empty sections: "No games in the next week.", "No games yet.", "No players yet." States as the player page; not found: "No such team." with "Go to Today". Web tab: "Pittsburgh Penguins · Our Players".
- [ ] **Step 4: Shots:** `team-nhl` (`nhl-5`), `team-nba` (`nba-9`), `team-nhl-roster` (scrolled to Goalies: Silovs marked), `team-no-standing` (mocked null), `team-loading`, `team-not-found` (`after`: `/team/abc`), `team-api-down`, `team-offline`, `flow-team-to-standings` (the place opens East with the Penguins marked and in view; a row opens a team; Back twice), `flow-team-deep-link` (Back lands on Today).
- [ ] **Step 5: Screenshots, look, fix, repeat; checks; commit** `feat(mobile): team page`

### Task 4: Team links on the game and player pages

**Files:**
- Modify: `src/components/plate.tsx`, `src/app/game/[id].tsx`, `src/app/player/[id].tsx`, `src/lib/player-page.ts`, `scripts/screenshots.ts`
- Test: `test/game-page.test.ts`, `test/player-page.test.ts`

**Interfaces, produces:** `teamLinkLabel(league, team: GameSummary['away']): string` ("Penguins, 23 wins, 12 losses, 9 overtime losses, 2nd in East, open team") in `lib/standings.ts`; `roleTeamId(p: PlayerResponse): PublicId | null` in `lib/player-page.ts`.

- [ ] **Step 1: Failing tests:** the label with record and place, with a record only, with neither. `roleTeamId`: his team's ID; without a current team, the side of his last game (the team the line names); `null` when the API sends none.
- [ ] **Step 2: The plate.** Record and place as two muted lines under each team name, away left, home right; a missing one adds no line. Each half is its own link laid over the plate, beside the heading and not inside it, because Android swallows a button inside an `accessible` parent. A small › after each name says it opens. The heading keeps its label. No ID: no link, no ›.
- [ ] **Step 3: The player's role line** ("Right wing, Penguins ›") is one link of 48 dp, its extra height taken back with margins as Today's chips do, so the hero doesn't move. The jersey's measured baseline must stay right with and without a flag chip.
- [ ] **Step 4: Shots:** `game-hockey`, `game-basketball` and `game-upcoming` get records; `game-ot` (Mar 16) is the game without a record; new `flow-game-to-team` (each side by its own link name, then Back) and `flow-player-to-team`.
- [ ] **Step 5: Screenshots, look, fix, repeat; checks; commit** `feat(mobile): team links on game and player pages`

### Task 5: Records on Today

**Files:**
- Modify: `src/components/game-card.tsx`, `src/lib/tonight.ts`, `src/lib/side.ts` (labels), `src/components/skeleton.tsx` (the card band's height), `scripts/screenshots.ts`
- Test: `test/side.test.ts`, `test/tonight.test.ts`

- [ ] **Step 1: Failing tests:** `tonightRows` line for a scheduled game `35-18-15 vs COL 44-13-9` after the team code; one side unknown leaves only that record out; both unknown leaves today's text exactly as it is; a live game keeps its score line without records. Card and Tonight labels gain the spoken records.
- [ ] **Step 2: The card.** One muted `meta` line under the matchup, inside the band's button: your team first on a one-sided card, away first on a two-sided one. No records: the band is as tall as now.
- [ ] **Step 3: Shots:** `today` (one-sided and Tonight), `not-in-lineup` (Jan 17, two-sided), `night-mixed` (the Mar 16 NHL card has no record and shows no line). Check that Other games is unchanged.
- [ ] **Step 4: Screenshots, look, fix, repeat; checks; commit** `feat(mobile): team records on Today`

### Task 6: Narrow and large-font proof, docs, full checks

**Files:**
- Modify: `scripts/screenshots.ts` (optional `viewport` per shot), `docs/app-notes.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md` (D-082: how last season's table shows, and the owner's answers), `docs/SESSIONS.md` (status), `README.md` if a command changed

- [ ] **Step 1: Shots at 320 dp** of standings (both leagues), both team pages, `game-hockey`, `today`, `not-in-lineup` and `player-skater`; the same at 206 dp, which is a 412 dp phone at 200% zoom. react-native-web always reports font scale 1, so real system font scaling is left for the phone check. Each fails when the page scrolls sideways or a text box is wider than its room, apart from the tables' own scrollers.
- [ ] **Step 2: Fix what is clipped; run the whole screenshot set; look at every image that changed in light and dark.**
- [ ] **Step 3: Run the S17 token grep from app-notes, then typecheck, lint and the whole test suite in parts.** All green, output kept for the report.
- [ ] **Step 4: Docs; commit** `docs(s19b): progress, notes and decision`

After the tasks: the final whole-branch review (`reviewer` agent), its fixes, a criterion-by-criterion report, and stop before the phone check. In the morning, before `/handoff`: check that `s19a-backfill-1223` filled the 11 NBA games of 2026-12-23 and update PROGRESS.md (its "Current state" still says S19a needs deploying).
