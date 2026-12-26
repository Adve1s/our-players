# NHL source notes

Unofficial, keyless, undocumented. Checked against recorded fixtures, the first from 2026-10-16. Community docs: https://github.com/Zmalski/NHL-API-Reference. Fixture paths are relative to `apps/server/test/fixtures/`; URL builders live in `apps/server/src/sources/nhl/client.ts` (`nhlUrls`); `apps/server/scripts/endpoints.ts` has the ones for recording.

## Endpoints

| Name | URL | Fixtures |
|---|---|---|
| score | `https://api-web.nhle.com/v1/score/{YYYY-MM-DD}` | `nhl/score/2026-01-17.json`, `nhl/score/2026-03-14.json`, `nhl/score/2026-03-16.json`, `nhl/score/2026-03-23.json`, `nhl/score/2026-03-24.json`, `nhl/score/2026-10-16-states.json` |
| schedule | `https://api-web.nhle.com/v1/schedule/{YYYY-MM-DD}` (7-day `gameWeek`) | `nhl/schedule/2026-03-24.json`, `nhl/schedule/2026-09-25.json` |
| schedule-calendar | `https://api-web.nhle.com/v1/schedule-calendar/{YYYY-MM-DD}` (`teams[]`: the 32 current-season teams, `id`, `abbrev`, `commonName.default`, `seasonId` per team) | `nhl/schedule-calendar/2026-10-18.json` |
| boxscore | `https://api-web.nhle.com/v1/gamecenter/{gameId}/boxscore` | `nhl/boxscore/2025020760.json` (SO), `nhl/boxscore/2025021064.json` (OT), `nhl/boxscore/2025021127.json` (REG), `nhl/boxscore/2025021067.json` (REG, PIT@COL 2026-03-16: Šilovs W, Rust), `nhl/boxscore/2026010059.json` (preseason, SO) |
| standings | `https://api-web.nhle.com/v1/standings/{YYYY-MM-DD}`; `standings/now` redirects to today's date | `nhl/standings/2026-01-16.json`, `nhl/standings/2026-03-23.json`, `nhl/standings/2026-09-28.json` (empty), `nhl/standings/2026-09-30.json` (17 teams with no games) |
| right-rail | `https://api-web.nhle.com/v1/gamecenter/{gameId}/right-rail` | `nhl/right-rail/2025020760.json` |
| roster | `https://api-web.nhle.com/v1/roster/{teamAbbrev}/current` | `nhl/roster/CBJ.json` (no Latvian), `nhl/roster/FLA.json`, `nhl/roster/PIT.json` |
| player-landing | `https://api-web.nhle.com/v1/player/{playerId}/landing` | `nhl/player-landing/8476878.json` (Girgensons), `nhl/player-landing/8478007.json` (Merzļikins) |
| club-stats | `https://api-web.nhle.com/v1/club-stats/{teamAbbrev}/{seasonId}/{gameType}` (`gameType` 2 = regular season, 3 = playoffs; 1 answers with empty lists) | `nhl/club-stats/{TEAM}-20252026-{2\|3}.json`, all 32 clubs, plus `nhl/schedule-calendar/2025-12-01.json` |
| skater/goalie summary (**closed**, see Season stats) | `https://api.nhle.com/stats/rest/en/{skater\|goalie}/summary?cayenneExp=seasonId=20252026` | `nhl/skater-summary/20252026.json`, `nhl/goalie-summary/20252026.json`, `nhl/skater-summary-lva/20252026.json`, `nhl/skater-summary-reg/20252026.json`, `nhl/goalie-summary-reg/20252026.json`, `nhl/skater-summary-reg-all/20252026.json`, `nhl/goalie-summary-reg-all/20252026.json` |
| skater/goalie bios (**closed** too) | `https://api.nhle.com/stats/rest/en/{skater\|goalie}/bios?cayenneExp=seasonId=20252026` | `nhl/skater-bios/20252026.json`, `nhl/goalie-bios/20252026.json`, `nhl/skater-bios-lva/20252026.json`, `nhl/goalie-bios-lva/20252026.json` |

The closed endpoints' fixtures: `-lva` variants were filtered to Latvians, `-reg` to the regular season (without that filter a row sums regular season and playoffs), and `-reg-all` holds every row (940 skaters, 98 goalies).

## Field paths for VISION §8

| Need | Path | Example (fixture) |
|---|---|---|
| Game ID | `score.games[].id`, `boxscore.id` | `2025021134` (`nhl/score/2026-03-24.json`) |
| Season | `games[].season` | `20252026` → store `"2025-26"` |
| Season type | `games[].gameType`: 1 = PRE, 2 = REG, 3 = POST | `1` in `nhl/boxscore/2026010059.json` |
| Game date | `score.games[].gameDate`; schedule: `gameWeek[].date` (schedule games have no `gameDate`) | `"2026-03-24"` |
| Start time | `games[].startTimeUTC` | `"2026-03-25T02:00:00Z"` |
| Status | `games[].gameState`, `games[].gameScheduleState` | `"OFF"` / `"OK"` |
| Teams | `awayTeam` / `homeTeam` `.id`, `.abbrev` | `{"id":10,"abbrev":"TOR"}` |
| Scores | `awayTeam.score`, `homeTeam.score` | CBJ 4, PIT 3 (`nhl/boxscore/2025020760.json`) |
| Ended in | `gameOutcome.lastPeriodType` (`REG`/`OT`/`SO`), `gameOutcome.otPeriods` | `{"lastPeriodType":"OT","otPeriods":1}` (`nhl/boxscore/2025021064.json`) |
| Period scores | counted from `score.games[].goals[]` (see Period scores) | |
| Skater line | `boxscore.playerByGameStats.{awayTeam,homeTeam}.{forwards,defense}[]`: `goals`, `assists`, `points`, `plusMinus`, `sog`, `toi`, `pim`, `hits`, `blockedShots`, `powerPlayGoals` | Girgensons `{"goals":0,"assists":0,"points":0,"plusMinus":1,"sog":1,"toi":"12:49","pim":0,"hits":1,"blockedShots":0,"powerPlayGoals":0}` (`nhl/boxscore/2025021127.json`) |
| Goalie line | `...goalies[]`: `saves`, `shotsAgainst`, `goalsAgainst`, `savePctg`, `toi`, `decision`, `starter` | Merzļikins `saves` 30, `shotsAgainst` 33, `goalsAgainst` 3, `savePctg` 0.909091, `toi` `"65:00"`, `decision` `"W"` (`nhl/boxscore/2025020760.json`) |
| Player in box score | `playerId`, `sweaterNumber`, `position`, `name.default` | `8476878`, `28`, `"C"`, `"Z. Girgensons"` |
| Roster player | `roster.{forwards,defensemen,goalies}[]`: `id`, `firstName.default`, `lastName.default`, `sweaterNumber`, `positionCode`, `birthDate`, `birthCity.default`, `birthCountry` | Vilmanis `8483771`, `95`, `"L"`, `"LVA"` (`nhl/roster/FLA.json`) |
| Landing | `playerId`, `isActive`, `currentTeamAbbrev`, `position`, `sweaterNumber`, `birthDate`, `birthCity.default`, `birthCountry`, `featuredStats`, `last5Games[]`, `seasonTotals[]` | Girgensons `"TBL"`, `"C"`, `28`, `"1994-01-05"`, `"Riga"`, `"LVA"` (`nhl/player-landing/8476878.json`) |
| Season stats (totals) | `club-stats` (see Season stats) | |

## Season stats
**Since about 2026-11-19 the stats REST API refuses every season** (summary and bios, old seasons too): HTTP 400 `{"message":"Unsupported request (SEASON)"}`; without a season, `(GAME_TYPE)`; with nhl.com's own `seasonId<=…` form, `(PARAM)`. Checked 2026-12-25. The fixtures recorded before stay as the reference for a complete league. Season stats now come from `club-stats`, one request per club (32, plus the calendar for the club list), about 35 s per season type (D-086).

- `season` is a **string** (`"20252026"`), `gameType` a number. `skaters[]`: `gamesPlayed`, `goals`, `assists`, `points`, `plusMinus`, `shots`, `penaltyMinutes`, `powerPlayGoals`, `avgTimeOnIcePerGame` (seconds, float). `goalies[]`: `gamesPlayed`, `gamesStarted`, `wins`, `losses`, `overtimeLosses`, `saves`, `shotsAgainst`, `goalsAgainst`, `savePercentage` (0–1), `goalsAgainstAverage`, `shutouts`, `timeOnIce` (seconds).
- **A traded player has a row at each club, with that club's part only**: Carlson `8474590` 55 GP at WSH and 16 at ANA. Landing's `seasonTotals` splits the same way. The adapter adds the parts up; for all of 2025-26 this gives exactly the counts of the league summary recorded before it closed (940 skaters, 81 of them traded; 98 goalies, 2 traded), with rates equal to the summary's rounding (`nhl-season-stats.test.ts`).
- A club that isn't in the playoffs answers type 3 with empty lists (`nhl/club-stats/CHI-20252026-3.json`).
- `schedule-calendar/{date}` answers a summer date with the coming season's teams, so the adapter asks for 1 December of the season's first year.

## Standings
`standings[]` holds one row per team, as the table stood after the games of that date. Recorded 2026-12-23.

- **No team ID**: match by `teamAbbrev.default`. `teamName.default` is the full name ("Pittsburgh Penguins").
- Ranks: `conferenceSequence`, `divisionSequence`, `wildcardSequence` (0 for a division's top three, stored as null). `conferenceName` is `"Eastern"` or `"Western"`.
- `streakCode` is `"W"`, `"L"` or `"OT"`, stored with `streakCount` ("L1", "OT1"). Goals are season totals (`goalFor`, `goalAgainst`).
- **Teams with 0 games** (`nhl/standings/2026-09-30.json`, 17 of 32) have no `winPctg`, `streakCode` or `streakCount`, nor `pointPctg`, `goalsForPctg`, `goalDifferentialPctg`, `regulationWinPctg`, `regulationPlusOtWinPctg`. They still have ranks (ANA `conferenceSequence` 5). The adapter gives `winPct` 0 and `streak` null, and throws if a team that has played lacks one of the three it uses.
- **Before the season's first game** the list is empty: `{"wildCardIndicator":true,"standings":[]}` (`nhl/standings/2026-09-28.json`). The adapter returns no standings and a warning; it does the same for a `gameTypeId` other than 2 (not observed).

- **After the regular season the list is empty again**: `2026-04-17` still has the full 82-game table (`nhl/standings/2026-04-17.json`), every date from 2026-04-18 through the summer is empty. The stored final table stays (D-082) and the bracket is built on it.

## Playoffs
Recorded 2026-12-25 from spring 2026.

- `seriesStatus` on `score` and `schedule` games: `round` (1 to 4), `gameNumberOfSeries`, `topSeedTeamAbbrev`, `topSeedWins`, `bottomSeedTeamAbbrev`, `bottomSeedWins`; on a finished game the wins include it. We store the round and game number and count the wins ourselves (D-087).
- Game IDs: `2025030144` = season 2025, type 03, round 1, series 4, game 4.
- `https://api-web.nhle.com/v1/playoff-bracket/{year}` has all 15 series, and before the playoffs a projection (`/2027` had 8 pairs on 2026-12-25). Not used by the app; it was the check for our own bracket (D-089).
- **Not observed**: an upcoming round whose teams aren't decided. The adapter skips a game with a team ID that isn't positive, with a warning; `gameScheduleState` `TBD` is skipped too.

## Details

### Game-day convention
Same as ESPN: a game is listed under the US schedule date, not its UTC date. `score/{date}` `games[].gameDate` is the schedule date. Example: ANA@VAN `2025021134` is in `nhl/score/2026-03-24.json` with `gameDate` `"2026-03-24"` and `startTimeUTC` `"2026-03-25T02:00:00Z"`; `nhl/schedule/2026-03-24.json` lists it under `gameWeek[].date` `"2026-03-24"`. Store `gameDate` from the field, never from `startTimeUTC`.

### Game states
`games[].gameState` / `gameScheduleState` across all recorded `score`, `schedule` and `boxscore` fixtures:

| State | Where | Example |
|---|---|---|
| `OFF` / `OK` | finished regular-season games (all `score` dates, `schedule/2026-03-24`, three boxscores) | `nhl/score/2026-03-24.json`: 15 games `OFF` |
| `FINAL` / `OK` | finished **preseason** games (`gameType` 1), even weeks later | `nhl/schedule/2026-09-25.json`: 18 preseason `FINAL`, 16 regular `OFF`; `nhl/boxscore/2026010059.json` `"FINAL"` |
| `FUT` / `OK` | future games, `period` null | `nhl/score/2026-10-16-states.json`: `2026020119` `FUT`, `startTimeUTC` `"2026-10-17T01:00:00Z"` |
| `PRE`, `LIVE`, `CRIT`, `OVER` | not observed (no game in progress at recording time); `OVER` (after the final horn, before `FINAL`/`OFF`) comes from community docs, the adapter maps it to `LIVE` | |
| postponed / cancelled (`gameScheduleState` other than `OK`) | not observed | |

So both `FINAL` and `OFF` must map to FINAL.

### Rosters
`roster/{team}/current` carries `birthCountry` (alpha-3) on every player: Šilovs `8481668` `"LVA"` in `nhl/roster/PIT.json`; no per-player call needed for birth country. There is **no status, injury or assignment field** (player keys: `birthCity`, `birthCountry`, `birthDate`, `firstName`, `headshot`, `height*`, `id`, `lastName`, `positionCode`, `shootsCatches`, `sweaterNumber`, `weight*`). Vilmanis `8483771` is listed on `nhl/roster/FLA.json` (`forwards[]`); the data cannot tell whether he is in the AHL or injured. `nhl/roster/CBJ.json` has no `"LVA"` player (Merzļikins moved; landing `currentTeamAbbrev` `"TOR"`). The roster has no season field: it is always the current one.

### Period scores
Not in the boxscore. We count them from `score`'s `games[].goals[].periodDescriptor` (`"SO"` for the deciding shootout goal of `2025020760` in `nhl/score/2026-01-17.json`), which costs no extra request (D-034). `right-rail` has them ready made (`linescore.byPeriod[]`) and agrees (`nhl/right-rail/2025020760.json`); no adapter calls it.

### DNP
Not an NHL field. Goalies who didn't play appear with `toi` `"00:00"` and no `decision`; in regular-season boxscores `savePctg` is absent, in preseason it is `0` (`nhl/boxscore/2026010059.json`, goalie `8481544`). Scratched skaters: not verified whether they appear.

### Formats
| Field | Format | Example (fixture) |
|---|---|---|
| `toi` (boxscore, landing `last5Games`) | `"MM:SS"` string, minutes can exceed 59 | `"12:49"`, goalie `"65:00"` (`nhl/boxscore/2025020760.json`) |
| shots | `sog` in boxscore; `shots` in landing and club-stats | `1` (`nhl/boxscore/2025021127.json`) |
| `savePctg` | 0–1 float | `0.909091` |
| `saveShotsAgainst` | `"saves/shots"` string | `"30/33"` |
| `decision` | `"W"`, `"L"`, `"O"` (OT/SO loss → OTL); absent if no decision | `"O"` Šilovs, `"L"` in `nhl/boxscore/2025021127.json` |
| `starter` | boolean; **absent in the preseason boxscore** | `true` |

## Nationality

| Field | Where | Notes |
|---|---|---|
| `nationalityCode`, `birthCountryCode` | stats REST bios `data[]` (closed since 2026-11-19) | alpha-3 |
| `birthCountry` | roster players, landing | alpha-3; no nationality field on these endpoints |
| `seasonTotals[]` national-team rows | landing | `leagueAbbrev` in the landing fixtures: `"OG"`, `"OGQ"`, `"Olympics"`, `"WC"`, `"WC-A"`, `"WJ18-A"`, `"WJC-A"`, `teamName.default` e.g. `"Latvia"` (`nhl/player-landing/8476878.json`, `8478007.json`; all `leagueAbbrev` values there: AHL EJHL EmJHL NHL NL OG OGQ Olympics Swiss Swiss-Jr. Swiss-U17 USHL WC WC-A WJ18-A WJC-A) |

Where `nationalityCode` ≠ `birthCountryCode` (page 1 of `nhl/skater-bios/20252026.json`; none on goalie page 1):

| Player | ID | `nationalityCode` | `birthCountryCode` |
|---|---|---|---|
| Drake Batherson | `8480208` | `CAN` | `USA` |
| Harrison Brunicke | `8484839` | `CAN` | `ZAF` |
| Nathan Walker | `8477573` | `AUS` | `GBR` |

In each case `nationalityCode` appears to be the national team the player represents. We don't use it (D-030). For every Latvian row (`nhl/skater-bios-lva/20252026.json` 6 rows, `nhl/goalie-bios-lva/20252026.json` 3 rows) both are `"LVA"`.

## Quirks
- Names come without diacritics in `default`: `"A. Silovs"`, with `cs`/`sk` variants `"A. Šilovs"` (`nhl/boxscore/2025020760.json`); landing `lastName.default` `"Merzlikins"`.
- Goalie `toi` in a shootout game differs between goalies (`"65:00"` vs `"64:26"` in `nhl/boxscore/2025020760.json`).
- Preseason games stay `FINAL`, never `OFF`; preseason boxscores lack `starter` and set `savePctg` 0 for unused goalies.
- The regular season 2026-27 started 2026-09-29.
