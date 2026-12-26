# Our Players — Vision & v1 Spec

This is the source of truth for **what** we build and **why**; `docs/DECISIONS.md` has the choices behind it. Code and tests cite the section numbers. If code and this document disagree, raise it — don't silently pick one.

---

## 1. Problem and motivation

Fans who follow their country's athletes abroad need several league apps, each organized around teams. Our Players is organized around **people and nationality**: one place to see how "our guys" did, across leagues.

Origin: a Latvian fan who wants to see, every morning, how Latvians did in the NHL and NBA.

## 2. Users and the core moment

- **Primary user:** a fan in Europe following players from one or a few countries in North American leagues.
- **The morning recap.** NHL and NBA games start roughly 19:00–22:30 US Eastern, which is about 02:00–05:30 in Riga; the last games end around 07:30–08:30 Riga time. Over breakfast the user opens the app and immediately sees how every followed player did last night — no tapping, no setup.
- **Secondary moments:** checking a player's season and recent form; checking which games are on tonight.

v1 is successful when:
- Opening the app in the morning shows last night's games with followed players' stat lines, in under 2 s on a mid-range Android phone with a warm cache.
- A game's lines are available within ~15 minutes of it going final.
- The default experience (Latvia; NHL + NBA) needs zero setup.

## 3. Core concept: the selection rule

Notation: **L** = selected leagues, **C** = followed countries, **F** = favorited players, **H** = hidden players, **nat(p)** = the sporting nationality of player *p*, or none if unknown (§7).

```
shown(p)  ⇔  league(p) ∈ L  ∧  p ∉ H  ∧  ( p ∈ F  ∨  nat(p) ∈ C )
```

In words: (players from followed countries ∪ favorited players) − hidden players, filtered by selected leagues.

Behavior details — each one is a test case:
1. **Hidden beats favorite.** The UI keeps F and H disjoint (favoriting a hidden player unhides him and vice versa), but the rule still applies H last.
2. **The league filter applies to favorites too.** A favorited NBA player is not shown when NBA is deselected.
3. **Unknown nationality:** shown only if favorited.
4. **Nothing followed** (C = ∅ and F = ∅): nothing is shown; the Main page explains how to follow countries or players.
5. **Unknown IDs** in F or H (a player removed upstream) are ignored.
6. **Overrides decide nationality:** a player with an override counts for the override's country, never for his birth country (§7). Embiid (born in Cameroon) appears for USA, not CMR.

The rule is implemented once, as a pure function in `packages/shared/src/selection.ts`. Every filtered endpoint uses it.

## 4. v1 screens

### 4.1 Main — the game day
- **Changing the day:** a dock of days along the bottom, with a "Latest" cell when you are elsewhere, or a swipe left or right. The header has the date, Search, Standings and Settings.
- **Default game day:** the latest US game day on which at least one game in the selected leagues has started (provided by the server). In the Riga morning this is last night's games. Preseason games are shown too.
- **Order:** games that include shown players come first (by start time); games where all of them sat out share one compact card after those; all other games are in an "Other games" section that can be closed. On the latest day, "Tonight" lists the next game day's games of your players.
- **Game card:** the two teams' abbreviations and records at the ends, the score between them (D-083); status:
  - scheduled → start time in the device's local time
  - live → "Live" (no live updates in v1; data refreshes on pull)
  - final → "Final", "Final/OT", "Final/SO"
  - postponed / cancelled → label
- **Stat lines** under each game, one per shown player who appeared in it, ordered by team (away first); within a team, skaters and basketball players by points (descending), then goalies:

| Kind | Content | Example |
|---|---|---|
| Hockey skater | G · A · +/- · SOG · TOI | `1 G · 1 A · +2 · 4 SOG · 18:32` |
| Hockey goalie | SV/SA · SV% · GA · decision | `28/30 · .933 · 2 GA · W` |
| Basketball | PTS · REB · AST · MIN, then shooting | `22 PTS · 8 REB · 3 AST · 31 MIN` / `FG 8-15 · 3PT 3-7 · FT 3-3` |

- **Upcoming games:** a game that isn't postponed or cancelled and has no stored box score yet (scheduled, live, or final while its box score is still being fetched) lists the shown players whose *current* team plays in it, unless the player has a line in another game that day, and such games sort first like games with lines, so stepping to tomorrow shows who plays and when. On a final game the row reads "Waiting for stats", so the game stays in place until its lines replace the rows. (Current team again: a trade between the last roster update and the game can show the wrong player.)
- **Did-not-play rows:** if the box score lists a shown player as not playing (NBA DNP), show "DNP — reason". If a shown player's *current* team played a final game with a stored box score that day and he has no line, show "Not in lineup". A player on no current roster (sent to the AHL or G League, released, retired) has no current team, so he gets no such row. (This uses the current team, so it can be wrong for older dates after a trade — acceptable in v1.)
- **States:** loading skeleton; empty (no games that day, or none of your players in them, each with a jump to the nearest game day; `lib/day-message.ts`); error with retry; offline shows the last cached data with a banner.
- **Pull to refresh.** Tapping a game opens the Game page; tapping a player opens the Player page.

### 4.2 Settings
- **Leagues:** NHL and NBA toggles, both on by default; at least one must stay on.
- **Countries:** searchable list of countries that have players in our database, with player counts; multi-select, ticked first; Latvia preselected on first launch.
- **Favorites** and **Hidden** lists with remove/undo.
- **About:** data source credits, "Not affiliated with the NHL or NBA", app version, privacy policy link.
- Preferences live on the device as one object with `version: 1`, so later migrations (e.g., to accounts) are mechanical.

### 4.3 Player search, favorites, hidden
- Search by name across leagues, case- and diacritic-insensitive: "porzingis" finds Porziņģis, "merzlikins" finds Merzļikins.
- Result row: name, team, league, nationality code, position; a ★ to favorite. A hidden player is tagged; hiding is on the player page.

### 4.4 Player page
- **Bio:** name, team, league, position, jersey number, age, birthplace, and "Plays for" when the nationality isn't the birth country.
- **Season stats** (current season; regular season, plus playoffs when present):
  - hockey skater: GP, G, A, PTS, +/-, SOG, TOI/GP
  - hockey goalie: GP, W, L, OTL, GAA, SV%, SO
  - basketball (per game): GP, MIN, PTS, REB, AST, FG%, 3P%, FT%
- **Recent game log:** last 10 stored games, same line format as the cards; stretches of preseason and playoff games get a heading.
- Favorite / hide actions.

### 4.5 Game page
- Score, status, local start time, and a period table (hockey: 1, 2, 3, OT, SO; basketball: Q1–Q4, OT).
- The full box score: every stored line of both teams (DNP lines included), plus the "Not in lineup" rows of shown players, so the page never shows fewer of your players than the Main page. Within each team, shown players come first and are marked; each group keeps the Main page's order (skaters and basketball players by points, goalies, DNP, not in lineup); hockey's skaters are split into forwards and defense (D-085). A game without a stored box score shows the same upcoming rows as the Main page.

### 4.6 UI principles
- English UI in v1; dark and light themes follow the system.
- **Text-only branding:** no league or team logos and no player photos in v1 (IP risk on the Play Store, §11). Team colors are fine.
- Flag emoji don't render on Windows browsers — always show the country code next to a flag.
- Everything must work on Android phones and on the web (iPhone home-screen web app and desktop browsers). No native-only API without a web fallback.

## 5. Not in v1 — and how the design leaves room

| Later feature | What v1 already does so it fits |
|---|---|
| Live updates | `games.status` has `LIVE`; ingestion is per game, so a live-polling job is additive; responses carry `updatedAt` for ETag/polling later |
| Team follow / team search | Team pages exist; preferences can gain a `teams` list; the selection rule stays the single place to extend |
| More leagues and countries | `leagues` table, one adapter per source, stat lines typed by `kind` per sport |
| Push notifications | Would need server-side preferences per device; preferences are already a versioned object that can be uploaded later |
| Accounts with sync | Preferences are a versioned object keyed by stable public IDs, ready to move into `users` / `user_prefs` tables |
| Dedicated PC web experience | Same API; only layouts change |

Standings, team pages and the playoff bracket were on this list and have been built: see D-081 to D-091.

## 6. Architecture

```
            ┌───────────── scheduled jobs (inside the server process) ─────────────┐
NHL API ───▶│  nhl adapter ─────┐                                                   │
            │                   ├──▶ normalized model ──▶ ingestion (upserts) ──▶ PostgreSQL
ESPN API ──▶│  espn-nba adapter ┘                                                   │       │
            └───────────────────────────────────────────────────────────────────────┘       │
                                                                                            ▼
Android app / web app ──── HTTPS GET /v1/... (preferences in the query) ────▶ read API ──── reads
```

- **Fetch on a schedule, by game — never by user.** About 15 games a night per league; fetch everything. Users never cause upstream calls.
- **Own database** is the only thing the API reads, so upstream outages don't break the app; it serves the last stored data.
- **One adapter per source** maps upstream JSON into the normalized model in `packages/shared`. Both sources are unofficial; when one changes, only its adapter changes.
- **User-agnostic backend.** No accounts in v1. The app sends its preferences (leagues, country codes, favorite/hidden player IDs) as query parameters; the server filters with the selection rule and returns results. Nothing about the user is stored.

### 6.1 Jobs

| Job | When (UTC) | What it does |
|---|---|---|
| `schedule` | daily 09:00, and at startup if no future games are stored | Upcoming games for the next 7 days, per league |
| `results` | every 10 min | Only does work if some game has started and isn't final yet: fetch that game day's scoreboard; for each game that became final, fetch its box score once and store every player's stat line. Corrections: re-fetch each final box score at least 6 h after it went final, and once more 24 h after (D-068) |
| `standings` | daily 09:00, at startup if it has never run, and every 10 min from a game going final until 30 min after | Each league's current table, one request. Then writes both teams' record and place onto every upcoming game except preseason; once a game's start time has passed, they stay as they were (D-081) |
| `roster` | daily 10:00 | All teams' rosters: players, teams, positions, birth countries; recompute nationalities with the overrides (§7). A player missing from every roster of his league gets no current team and `active = false`, but only when all of that league's rosters were fetched successfully; otherwise no `active` flag changes and the run records the partial failure. He becomes active again when he reappears |
| `season-stats` | daily 11:00 | Official season stats for every stored player: NHL per club (D-086), NBA in bulk (D-043) |
| `backfill` | manual (CLI) | Schedule + results for a date range — dev data, and the season-to-date at launch. Also fills in each finished game's records from before it (NBA: without the place) |

09:00 UTC is 05:00 US Eastern and noon in Riga — after every game of the night is final.

Rules: jobs are idempotent; overlapping runs of the same job are prevented; every run writes a `job_runs` row (status, counts, error). A box score may contain a player we haven't seen (call-up between roster syncs): store a stub player and enrich him immediately — never drop a stat line.

Request budget (rough): ~100 scoreboard polls, ~60 box scores, ~65 roster calls, 33 NHL club-stats calls and ~12 NBA stats pages per season type, and a few dozen standings calls a day — 15 minutes or so of upstream traffic at 1 request/s, spread over the day.

### 6.2 Time and dates
- Timestamps are stored in UTC.
- **Game day** (`gameDate`) is the league's schedule date — the US calendar date the game is played on. Both sources list games by this date.
- The app shows start times in the device's local time and labels dates as game days.

## 7. Nationality

In this app, **nationality means sporting nationality: the national team a player represents** — or, for a player who hasn't represented one yet, the team he would be expected to represent. It is not citizenship: a player can hold several passports but represents one national team.

- **One value per player:** an ISO 3166-1 alpha-3 code, or unknown (`null`), stored with its source: `birth` or `override`.
- **Default: birth country.** For most players the birth country is right, and neither source has a nationality field we can use (D-030). The NHL gives an alpha-3 code directly. ESPN gives a country name ("Cameroon"; US-born players show "USA"), mapped to alpha-3 with an alias table (ESPN spellings; England, Scotland, Wales → GBR). An unknown name maps to `null` with a warning — never a guess.
- **Overrides** correct the default for players who represent a country other than their birth country. They live in `apps/server/data/nationality-overrides.json`, keyed by public player ID and reviewed in git; the roster job applies them, and an override replaces the birth-country default. Each entry also records the player's name, so the job can warn when an override's player isn't in the database (not in the league yet, or a typo) or the stored name doesn't match.

Initial overrides:

| Player | Public ID | Born | Represents |
|---|---|---|---|
| Joel Embiid | `nba-3059318` | Yaoundé, Cameroon (CMR) | USA |
| Karl-Anthony Towns | `nba-3136195` | Edison, NJ, USA | Dominican Republic (DOM) |

```json
{
  "overrides": [
    {
      "player": "nba-3059318",
      "name": "Joel Embiid",
      "nationality": "USA",
      "note": "Born in Yaoundé, Cameroon; represents the USA (2024 Olympics).",
      "addedAt": "2026-10-02"
    }
  ]
}
```

- **Later, not in v1:** Benjamin "Benji" Berrouet (born in the USA, plays for Latvia) gets an override by ID if he reaches the NBA. NHL `seasonTotals` national-team entries (World Championships, Olympics) are a strong signal; a job could *suggest* overrides for human review.

## 8. Data model (conceptual)

Postgres everywhere (PGlite locally and in tests). Drizzle schema in `apps/server/src/db/schema.ts`; migrations are generated, never hand-edited.

| Entity | Key fields | Notes |
|---|---|---|
| `leagues` | `code` (NHL, NBA), `sport` (hockey, basketball), `name` | Seeded |
| `teams` | `id`, `league`, `source`, `external_id`, `abbrev`, `name` | Unique (`source`, `external_id`) |
| `players` | `id`, `public_id`, `league`, names, `search_name`, `position`, `position_group`, `current_team_id`, `jersey`, `birth_date`, `birth_city`, `birth_country`, `nationality`, `nationality_source`, `active`, `updated_at` | `public_id` = `<league>-<source id>`; `search_name` = lowercase, diacritics removed; `nationality` (alpha-3 or null) and `nationality_source` (`birth`/`override`) per §7, recomputed by the roster job |
| `player_external_ids` | `player_id`, `source`, `external_id` | Lets a later backup source map onto the same player |
| `games` | `id`, `public_id`, `league`, `season` ("2026-27"), `season_type` (PRE/REG/POST), `game_date`, `start_time_utc`, `status`, `home_team_id`, `away_team_id`, scores, `period_scores` (jsonb), `ended_in` (REG/OT/SO), `final_at`, `boxscore_fetched_at`, `corrected_at`, `away_standing`, `home_standing` (jsonb), `source`, `external_id` | `status` ∈ SCHEDULED, LIVE, FINAL, POSTPONED, CANCELLED. `playoff_round` (0 = the NBA's play-in) and `playoff_game` are set on playoff games (D-087). The two standings hold each team's wins, losses, overtime losses and place in its conference before the game; null when unknown |
| `standings` | `team_id`, `season`, `full_name`, `conference`, `division`, conference/division/wild-card rank, `games_played`, `wins`, `losses`, `ot_losses`, `points`, `win_pct`, `games_behind`, scored and allowed per game, `last_ten`, `streak`, `home`, `away`, `updated_at` | One row per team: the current table only. Division, overtime losses and points are null for the NBA, games behind for the NHL |
| `stat_lines` | `game_id`, `player_id`, `team_id`, `kind`, `played`, `dnp_reason`, `starter`, `stats` (jsonb), `updated_at` | PK (`game_id`, `player_id`); `kind` ∈ `hockey_skater`, `hockey_goalie`, `basketball_player`; `stats` validated by a zod schema per kind |
| `season_stats` | `player_id`, `season`, `season_type`, `kind`, `basis` (`totals`/`per_game`), `stats` (jsonb), `fetched_at` | Stored as the source gives it: totals, plus the NHL's own rates and averages. The app divides NBA totals by games played |
| `job_runs` | `id`, `job`, `args`, `started_at`, `finished_at`, `status`, `counts`, `error` | Observability |

**Stat payloads** (zod schemas in `packages/shared`):
- `hockey_skater`: goals, assists, points, plusMinus, shots, toiSeconds (+ optional pim, hits, blocks, powerPlayGoals)
- `hockey_goalie`: saves, shotsAgainst, goalsAgainst, savePct (0–1), toiSeconds, decision (W/L/OTL or null)
- `basketball_player`: minutes, points, rebounds, assists, fgMade, fgAttempted, threeMade, threeAttempted, ftMade, ftAttempted, turnovers, steals, blocks, offRebounds, defRebounds, fouls, plusMinus

Why common columns plus typed JSON: new sports and positions add a `kind` and a schema instead of a migration of wide nullable tables; queries v1 needs (by game, by player) stay on indexed columns.

**Status mapping:**
- NHL `gameState`: FUT, PRE → SCHEDULED; LIVE, CRIT, OVER → LIVE; FINAL, OFF → FINAL (OFF = official); postponed/cancelled from the schedule state.
- ESPN `status.type.name`: STATUS_SCHEDULED → SCHEDULED; STATUS_IN_PROGRESS, STATUS_HALFTIME, STATUS_END_PERIOD → LIVE; STATUS_FINAL → FINAL; STATUS_POSTPONED → POSTPONED; STATUS_CANCELED → CANCELLED.

## 9. Data sources

- **NHL:** `api-web.nhle.com`, official but undocumented, keyless. Endpoints, fields and quirks: `docs/sources/nhl.md`.
- **NBA:** ESPN's API, unofficial, keyless: `docs/sources/espn-nba.md`. ESPN also covers the NHL (`/sports/hockey/nhl/...`), a possible backup source.
- **Rejected:** NBA.com (blocks datacenter requests); BallDontLie (key required, stats paywalled).

**Etiquette:** at most ~1 request/s per host, an honest User-Agent naming the project and a contact URL, retries with exponential backoff and jitter (respect `Retry-After`), timeouts, no parallel bursts. Raw responses are recorded as fixtures for adapter tests. Unofficial APIs may block cloud IPs: test from a new host before moving to it (`docs/DEPLOY.md` 2.9).

## 10. Read API (v1 contract sketch)

All responses are JSON validated by zod schemas in `packages/shared/src/contract/`. Preferences travel as query parameters: `leagues=NHL,NBA&countries=LVA&fav=nhl-8478402&hide=nba-1234` (comma-separated; at most 200 IDs per list; invalid input → 400).

| Endpoint | Returns |
|---|---|
| `GET /v1/meta` | leagues with current season and `latestGameDate`; `dataUpdatedAt` |
| `GET /v1/days/{gameDate}?<prefs>` | that game day's games (ordered per §4.1) with shown players' lines, did-not-play rows, and upcoming rows for games without a stored box score; `prevGameDate`, `nextGameDate` |
| `GET /v1/games/{gameId}?<prefs>` | one game with period scores and the full box score (every stored line of both teams plus shown players' not-in-lineup rows, shown players first per team and marked); a game without a box score returns its upcoming rows |
| `GET /v1/players/search?q=&leagues=` | up to 20 player summaries |
| `GET /v1/players?ids=` | player summaries for a list of IDs (favorites and hidden lists) |
| `GET /v1/players/{playerId}` | bio, nationality with its source, season stats, last 10 game lines |
| `GET /v1/standings/{league}` | the league's current table (`NHL` or `NBA`): `season`, `updatedAt` and every team's row; the app does the playoff grouping |
| `GET /v1/bracket/{league}` | the league's playoff bracket (D-089): `state` (projected, started, finished) and the rounds with each series' teams, seeds, wins, winner, games and the game to open; before the playoffs each team's record so far and whether its spot or seed is locked (D-090) |
| `GET /v1/teams/{teamId}?<prefs>` | team, its standings row (or null), up to 3 next games, last 5 final games, and the active roster with regular-season and playoff stats and shown players marked |
| `GET /v1/countries?leagues=` | countries (by sporting nationality) that have active players, with counts per league |
| `GET /health` | Liveness for the host's health check: 200 when the DB answers, plus the last successful run per job. Never fails because upstream data is stale |
| `GET /health/data` | Freshness for the uptime monitor: 503 when, during the season, results have gone stale, a league had no successful `schedule` or `standings` run for 50 h, or its season stats stopped updating while games were played |

In every game, each team also has its `id` (`nhl-5`) and `standing`, its record from before the game (or null). A player's `team` has the `id` too.

Errors: `{ "error": { "code": "BAD_REQUEST", "message": "..." } }`. Day, game, standings, bracket and team responses send `Cache-Control: public, max-age=0, s-maxage=60`: the browser and the phone always ask the server (the app's own cache is TanStack Query), a shared cache (CDN) may keep them 60 s (D-051). Request logs omit query strings, so preferences are never logged — this covers the host's router and reverse-proxy access logs too, not only ours. CORS allows the web app's origin. A per-IP rate limit protects the small host (429 in the error format).

## 11. Platforms, distribution and policies

- **App identity:** name **Our Players**; Android package ID **`dev.adveis.ourplayers`** — the reverse of the web app's host `ourplayers.adveis.dev`, on the domain the owner owns. It's permanent since the first upload to Google Play.
- **One Expo codebase** (Expo Router) for Android and web. No iOS App Store.
- **Android / Google Play:** EAS Build produces an AAB; Play App Signing. The developer account is personal, so before production the app needs a **closed test with at least 12 testers opted in continuously for 14 days**, then an application (`docs/store/play-requirements.md`). The closed test is live since 2026-11-24; testers join over time, with no session open, and S15 (`docs/SESSIONS.md`) applies.
- **Play listing prep:** privacy policy URL, linked from the listing and inside the app (`https://ourplayers.adveis.dev/privacy`); Data safety form answered honestly (preferences are sent to our server to filter results and are neither stored nor logged — by our code or by the host's proxies; no accounts or ads, no analytics or tracking services, only a server request log with no IP addresses or query strings); content rating questionnaire; store listing text, 512 px icon, 1024×500 feature graphic, phone screenshots.
- **IP:** no league or team logos and no player photos; no "NHL"/"NBA" in the app name or icon (descriptive mentions in the listing only); a "not affiliated" note in the app and listing. Keep the project free and non-commercial, and credit the data sources.
- **Web:** static export of the Expo web build on a static host, with a web manifest and icons so "Add to Home Screen" works on iPhone. The API allows the web origin via CORS. Favorites live per browser until accounts exist.
- **Hosting (D-054, `docs/DEPLOY.md`):** must be always-on (the scheduler can't live on a host that sleeps); confirm both upstream APIs answer from the host before committing to it; Postgres. Every row can be fetched again, so recovery is a rebuild (migrations, `roster`, the season-to-date `backfill`, then `season-stats`), not a backup restore (D-021).

## 12. Quality bar

- **Tests:** the selection rule exhaustively (§3 cases); every adapter mapper against recorded fixtures (each stat kind, each status, DNP, OT/SO); ingestion idempotency; API responses parse with the shared contract schemas; key screens screenshot-checked on web.
- **Performance:** `/v1/days/{date}` under 150 ms p95 server-side with a full season stored.
- **Resilience:** an upstream failure never breaks the app — the API serves stored data and `/health` and `dataUpdatedAt` reveal staleness. During the season, `/health/data` fails when results go stale and an external uptime monitor emails the owner; `/health` stays green, so the host never restarts the API over an upstream outage.
- **Observability:** `job_runs` table, structured JSON logs without user preferences.
- **Security:** dependency, secret, workflow and image scans clean or triaged, and the manual checklist passed, again before the public release (`docs/SECURITY-CHECKS.md`).

## 13. Glossary

| Term | Meaning |
|---|---|
| Game day | The league's schedule date of a game (US calendar day) |
| Stat line | One player's box-score numbers for one game, typed by `kind` |
| Shown player | A player who passes the selection rule for the current preferences |
| Nationality | Sporting nationality: the national team a player represents. The birth country unless an override says otherwise |
| Public ID | Stable, source-derived ID used by the app (`nhl-8478402`) |
| Adapter | Code that fetches one upstream source and maps it to the normalized model |
| Fixture | A recorded raw upstream response used in tests |
| Session | One Claude Code working session with one branch and one pull request (`docs/SESSIONS.md`); commits and pull requests name the finished ones by ID (S00 to S19b) |
