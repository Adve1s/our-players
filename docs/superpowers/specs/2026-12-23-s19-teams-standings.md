# S19: teams and standings (design)

Covers both sessions: **S19a** (data and API, branch `s19-teams`) and **S19b** (screens, branch `s19b-team-screens`). Status: approved by the owner 2026-12-23.

## Why

Someone looking at a player's line or a score also wants to know who the teams are. A win over a top team means more than the same win over the 30th, a big night means more against a good opponent, and two teams fighting for the last playoff spot make a game matter. The app stays about players; this adds the context around them.

**Goals:** see how strong both teams were *before* a game without leaving it; reach a team from any game or player; see the playoff race.

**Anti-goals:** louder Today cards (D-078); numbers that are silently wrong; a second league app.

## What the owner decided

1. **Records are frozen**: a game shows each team's record from before that game.
2. **Where records show:** your players' cards and Tonight on Today; the game page. Not in Other games.
3. **Place** ("5th in East") shows on the game page, not on Today.
4. **Links:** team names on the game page and the player page open the team page.
5. **Standings** are a playoff picture, one conference at a time, as the NHL's own app does it.
6. **Way in:** a third icon at the top of Today, and a tap on the place on a team page, which opens the right conference with the team highlighted.
7. **Team page:** header, Season, Next games (up to 3), Last games (5), Roster with stats, best scorers first, your players first and marked.
8. **A team's first game shows 0-0**, so every game has the same structure and the record fills in over the season.
9. **Freezing is approach A** below. Two PRs: data first, then screens.

## Approaches

- **A. Save the record on the game (picked).** One table of current standings, refreshed as games end; each refresh writes record and place onto upcoming games, and a started game is never written again. Simple reads. Downside: after a day of downtime a few games can keep an old record until `backfill` is run for those days.
- **B. Save all standings every day**, and look up the day before each game. Allows standings for any date, which nobody asked for, and past NBA days can't be filled in.
- **C. Count wins from stored games.** No requests, but no place (tiebreakers), one missing game makes every later record wrong unnoticed, and it bends CLAUDE.md rule 5.

## S19a: data and API

### Sources (checked live 2026-12-23)

| What | Endpoint | Notes |
|---|---|---|
| NHL current | `api-web.nhle.com/v1/standings/now` | Conference, division and wild-card ranks, home/away, last 10, streak |
| NHL past | `api-web.nhle.com/v1/standings/{date}` | Includes that date's games. An empty list outside the regular season |
| NBA current | `site.api.espn.com/apis/v2/sports/basketball/nba/standings?level=2` | By conference. `level=3` counts games behind from the *division* leader, so it isn't used |
| NBA past | the scoreboard we already fetch: `competitors[].records[]`, `type: "total"` | Record *after* that game, frozen |

The two schedule endpoints from the prompt aren't needed: finished games and a week ahead are already stored.

NBA place is ESPN's `playoffSeed`. ESPN describes it as a projection, but on 2026-12-23 it matched the win-percentage order for all 30 teams.

### Storage (one generated migration)

- **`standings`**, one row per team (key: `team_id`): season, full team name ("Pittsburgh Penguins"), conference, division (null for the NBA), conference/division/wild-card rank, games played, wins, losses, overtime losses (null for the NBA), points (null for the NBA), win percentage, games behind (null for the NHL), goals or points for and against per game, last 10, streak, home and away records, `updated_at`.
- **`games`** gains `away_standing` and `home_standing` (nullable jsonb, validated with zod): wins, losses, overtime losses, conference, conference rank. The rank is null where unknown. `upsertGames` never touches them.

### Job `standings` (per league)

1. Fetch and map the current standings; upsert them. The NHL answer names teams by abbreviation only, so they are matched on that, and an unknown one fails loudly. An empty answer or one that isn't the regular season keeps the stored rows and logs a warning (off-season, preseason, perhaps the playoffs). In mid-season, with regular-season games both played in the last week and still to come, it fails the run instead.
2. Always, from the stored rows: write each team's record and place onto its games that are `SCHEDULED`, start in the future, belong to the same season and aren't preseason. A started game no longer matches, which is what freezes it.

Playoff games get the final regular-season record and place this way, whatever the source answers by then. A team's first regular-season game gets 0-0 (0-0-0 in the NHL) and no place, even while the source still answers with last season or nothing: only when no row of the new season is stored for the team and no earlier regular-season game of that season either. When the fetch failed and no row at all is stored for the team, the record is unknown, not 0-0.

**When it runs** (in `decide.ts`, after `schedule`, so new games get records in the same tick): if it has never run; daily at 09:00 UTC; and on every 10-minute tick while a game went final after the last run or less than 30 minutes before it. The 30 minutes give the source time to count the result. The daily jobs alone would leave the standings a night behind at breakfast in Riga.

`/health/data` treats `standings` like `schedule`: no successful run in 50 hours is stale.

### Past games

`backfill` also writes the records for each day it covers, on final games that aren't preseason:

- **NHL:** the standings of the day before, with the place.
- **NBA:** the scoreboard's record minus that game's result (a playoff game's record is already the regular-season one, so nothing is subtracted). No place: no past NBA standings were found.

It overwrites, so rerunning a range repairs it, except that an NBA game whose stored record comes out the same keeps its place, which can't be fetched again. The NHL's answer for the day before opening day is empty, so a regular-season game with no earlier one stored for the team gets 0-0-0. That is one extra request per league per day covered, about 3–4 minutes for the season so far, run once on production after the deploy.

**Known gap, shown as no record rather than a wrong one:** NHL playoff games filled in after the fact. The NBA Cup final doesn't count in the record, and ESPN sends no record with it (checked on 2025-12-16), so a refill leaves that game alone.

### API (contract in `packages/shared`)

- **Every game summary:** each side gains `id` (`nhl-5`, `nba-17`; from source IDs, rule 9) and `standing` (or null).
- **Player summary:** `team` gains `id`.
- **`GET /v1/standings/{league}`** (`NHL` or `NBA`, spelled as in `leagues=`)**:** season, `updatedAt` and all teams with their row above. The app does the playoff grouping. No preferences are sent.
- **`GET /v1/teams/{teamId}?<prefs>`:** team, its standings row (or null), up to 3 next games (one in progress first, then soonest; postponed and cancelled left out), the last 5 final games (newest first, preseason left out once 5 others exist), and the active roster. Each player has jersey, position, this season's regular-season stats (or null) and `shown` from the selection rule. Unknown team: 404.

Everything added to existing responses is additive, so the app version now in testers' hands keeps working.

## S19b: screens

Existing components and tokens only; the redesign comes later. No logos (VISION §4.6). Numbers in the sketches are examples.

**Today card**, one muted line in the band; the same line on a two-sided card, away team first:

```
[W] ▌GS 137–131 OT @ DAL          NBA
 GS 32-35 · DAL 23-47
```

**Tonight:** `PIT 35-18-15 vs COL 44-13-9` in the existing muted line. It may wrap at large fonts.

**Game page**, under each team name in the score panel; each side is a link to its team, reachable on its own by a screen reader:

```
▌CBJ  4      Final/SO      3  PIT▌
 Blue Jackets             Penguins
 20-18-6                   23-12-9
 6th in East           2nd in East
```

**Player page:** the team in the role line ("Right wing, Penguins") is a link.

**Standings** (`/standings`, optional `league`, `conference`, `team` parameters). A league switch and an East/West switch. It opens on the first league you have on, East. Rows open the team page.

- **NHL:** each division's top 3, then the wild-card list with the playoff line after the 2nd. Columns GP, W-L-OTL, PTS, L10.
- **NBA:** one list, with lines after 6th (playoffs) and 10th (play-in). Columns W, L, PCT, GB, L10.

**Team page** (`/team/[id]`):

```
←
▌Pittsburgh Penguins                 NHL
 2nd in East · 23-12-9             ›
Season      PTS · GF/GP · GA/GP · L10 · STREAK, then Home · Away
Next games  day, opponent and its record, local start (or Live)
Last games  day, opponent, W/L tag and score
Roster      Skaters GP G A PTS · Goalies GP W GAA SV%
```

NBA: Season shows W, L, PF/G, PA/G, L10, STREAK. The roster has one table with GP, PTS, REB, AST per game. Your players come first and are marked, as in the box score; then by points (NBA: points per game), goalies by games played, players without stats last. The roster is whoever the source lists today and says nothing about injuries.

**Missing data:** an unknown record means no line, never a dash. 0-0 shows only when it is true: a team's first game. Both pages handle loading, error, offline and not-found as the player page does.

## Out of scope

- Following teams, team search, team preferences
- A full-season schedule; standings for a past date
- Team stats that need another source (power play %, and so on); clinched/eliminated marks; injuries
- Records in Other games; place on Today
- Other standings views (division, whole league)
- Logos; any redesign

## Acceptance criteria

**S19a**
1. Mapper tests over newly recorded fixtures assert hand-read values for one NHL and one NBA team, including a wild-card team; an off-season or preseason answer stores nothing.
2. Running `standings` twice changes nothing the second time. A scheduled game gets both records; once its start has passed, a later run with new standings leaves them unchanged. After an empty answer, a scheduled playoff game still gets the stored record.
3. `decide` tests: runs when never run, daily, after a final and within 30 minutes of it; not otherwise.
4. `backfill` over a fixture day gives an NHL game the records and places of the day before, and an NBA win and loss each the record without that game. Preseason games get none, a team's first game gets 0-0 (0-0-0 in the NHL) without a place, and a rerun keeps an NBA place already stored.
5. `/v1/standings/{league}` and `/v1/teams/{teamId}` pass their contract schemas over seeded data; the roster marks shown players through `selection.ts`; an unknown team is a 404. Days, games and players carry the new fields.
6. `/v1/days/{date}` stays under 150 ms p95 (`pnpm latency`).
7. Typecheck, lint and all tests are green.
8. *(run by you, after the merge)* Deploy, run the season backfill, and compare three teams and one old game with nhl.com and espn.com.

**S19b**
1. Screenshots in light and dark: standings for both leagues, a team page for both leagues, Today with records on a one-sided card, a two-sided card and Tonight, and the game page with records and places.
2. The NHL playoff line sits after the 2nd wild card, the NBA lines after 6th and 10th (unit tests on the grouping).
3. Team links work from the game page, the player page, standings and a deep link on web; the place on a team page opens standings on its conference with the team highlighted.
4. A game without a record shows no record line; loading, error, offline and not-found states are screenshotted.
5. Nothing is clipped at 320 dp or at the largest font.
6. Typecheck, lint and all tests are green.
7. *(run by you)* Check on your phone.

## Calls made while writing this

- From the reviewer's questions: playoff games are filled from the stored standings, a refill keeps NBA places, and a game in progress heads Next games.
- The 30-minute window after a final, the 50-hour health rule, up to 3 next and 5 last games, and the roster's sort order.
- Per-game goals and points come from the source's own totals or averages, not our game logs (rule 5).
- S19b is its own session with its own plan; this document is its design.
