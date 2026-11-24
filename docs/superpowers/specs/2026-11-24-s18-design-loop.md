# S18 — Design loop: round log

Session S18 (SESSIONS.md §S18, D-074, D-075). Branch `s18-design-loop`. Started 2026-11-24, unattended, auto mode, ponytail `lite`.

This log is the loop's state: a fresh context continues from it. Each round records the critic's findings with severity, what the implementer did or skipped and why, design elements changed (for the no-churn rule), libraries added, tests changed, the commit and the outcome.

## Setup (round 0)

- **Shots:** `pnpm screenshots --serve` captures the full set to `apps/mobile/.screenshots/` (412×915 @2x, light and dark, reduced motion, fixed clock 2026-03-24T12:00Z, `Europe/Riga`, `en-GB`), then keeps the seeded build on `http://localhost:8091` (API `http://localhost:3101`) until it gets SIGINT or SIGTERM. The controller runs it in the background each round and stops it before the next capture.
- **Key screens** (`before/`, `after/` and the judges' A/B sets), light and dark: `today`, `night-mixed`, `night-busy`, `upcoming`, `dnp`, `empty-past`, `api-down`, `game-hockey`, `game-basketball`, `player-skater`, `player-basketball`, `search-results`, `settings`, `install`.
- **MCPs:** Playwright answered (`about:blank`); Mobbin connected (a test search returned a screen).
- **Tool check (D-075):** a `design-critic` listed exactly its `tools:` line (Read, Glob, Grep, Skill, the 21 named Playwright tools, Mobbin's three search tools); a `design-judge` listed Read and Glob. Both also listed `SubagentHandback`, the harness's own reply tool every subagent has. No Edit, Write, Bash or `browser_run_code_unsafe`: the restriction holds.
- **Tests before the loop:** `pnpm typecheck && pnpm lint && pnpm test --maxWorkers=2` green, 78 files, 1616 tests.
- **Before shots:** `docs/superpowers/specs/s18-shots/before/` (28 images, the key screens above) from `main` at `e298d65`.

## Libraries added

(none yet)

## Tests changed

(none yet)

## Element ledger (no-churn)

Element — rounds that changed it (frozen = set back to an earlier state).

## Breakthrough lenses used

(none yet)

## Rounds

### Round 1 — direction (polish round)

**Critic** (fresh `design-critic`, direction mode). Looked at 18 shots (light/dark Today, night-mixed, night-busy, dnp, upcoming, empty-past, nothing-followed, api-down, both game pages, player skater/basketball/override, search-results, settings) and Playwright flows: Today → Other games → game → player, star/hide on and off, the hockey game, the goalie page, Search ("merz", "ins"), Settings, 1280 px wide, dark, reduced motion. Overflow check at 412 and 320 px on Today, game, player, Search, Settings: all empty. No stray files (`git status` clean).

**Direction brief (critic, verbatim in substance):** *Keep the direction, change its hierarchy.* S17's base is sound (neutral palette, amber accent, Instrument Sans, score plate over a stat body, sticky day strip); replacing it would only be different. What fails is the focus: on every screen the game is the hero and the player's line, the reason anyone opens the app, is 15 pt under a 30 pt score. The app should answer "how did my guys do", not "what were the scores". Feeling: a calm morning box score of *your* players — confident, compact, numbers first. Palette roles: keep the greys; amber means "yours" and nothing else (selected day, your-player mark, favorite star), no longer Hidden; team colors as 4 dp stripes beside team abbreviations from a token table keyed by abbreviation (non-text); in dark the plate needs real separation from the surface. Type: Instrument Sans, tabular figures; a player's headline numbers 22–24 bold with small labels under them. Today: a relative eyebrow ("Last night" / "Tonight") and a flag + code chip of what you follow; each game becomes a slim strip (stripes, abbreviations, score, status); your players become large rows under it (name, then stat tiles); Other games quieter, compact rows, open by default, winner bold, loser muted. Game page: plate, then "Your players" (Today's rows), period table, box score with single-line names and an edge fade where it scrolls. Player page: hero with flag chip and spelled-out role ("#7, Center, Warriors"), a three-cell fact row (Age / Born / Nationality), the last game highlighted, season grid, game log with chevrons. Dropped: the false "Today" label, inline Hide on search rows, the nested country scroller, a stack of identical white cards (cards only where they group something).

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | major | Today | Focal point is the dark plate (30 pt score); the player's line is a 15 pt row and the name shares weight with a redundant team code. → Slim plate strip (~44 dp: stripes, abbreviations, score at `heading`, status + league right); player rows: name (`heading`) + position, then stat tiles (value 22 bold tabular, muted `label` under); drop the team code after the name. Borrowed: winner bold/loser muted and color stripes ([NFL scores](https://mobbin.com/screens/27a81c6e-8be4-4020-9a74-304abd62ecad)), favorites first ([theScore](https://mobbin.com/screens/d087370b-baac-45f1-8edf-27817fd44e89)). Test: squinting at light-today, the player's numbers are the darkest, largest thing. |
| 2 | major | Game page (hockey) | Your players are buried: Merzlikins after ~18 CBJ rows, Silovs ~1400 px down; only a 3 dp bar marks them; first screen shows none. → A "Your players" section under the plate reusing Today's rows, before the period table; marked box rows get an `accentWash` background as well as the bar. Test: light-game-hockey shows Merzlikins's line above the fold. |
| 3 | medium | Today header | Eyebrow "Today" over "Monday, March 23" when the clock says Tue Mar 24; over "Friday, October 16" on upcoming. → Relative eyebrow from the device date: yesterday "Last night", today "Tonight", tomorrow "Tomorrow", else none; pure helper with a test. |
| 4 | medium | Today, dark | Plate (#2B2F34) barely separates from the surface (#1C1F22); the Latest pill (`inverse`) is the brightest object. → A distinct dark plate role (lighter or team-tinted) with its text pairs tested; Latest pill in dark as a raised surface with `accent` text. |
| 5 | medium | Today, Other games open | The floating Latest pill covers the last row (LAL 100 – 92 HOU); no bottom inset. → Pad the list by pill height + `space.lg` while the pill shows. |
| 6 | medium | Today (one game) | One card, collapsed "Other games (9)", then ~1100 px of empty background. → Open Other games by default (critic: remember the toggle); quieter rows: muted league tag, stripes, winner bold. |
| 7 | medium | Player page | Reads like a form: label/value bio, comma subtitle ("Penguins, NHL, #17"), single-letter positions, Nationality "LVA" with no flag; log rows give no sign they open the game. → Hero with flag chip, name, "#17 Right wing, Penguins"; three-cell fact row (Age / Born / Nationality, "override" tag) ([FotMob](https://mobbin.com/screens/6392888a-4a1f-4f63-adb4-3e0736de6da2)); last game in large tiles, then the season grid; chevron on log rows. |
| 8 | medium | Game box score | 140 dp name column wraps full names to two lines next to upstream "B. Gaunce" style; PIM/FT cut at the edge with no hint it scrolls; 4 columns at 320. → Initial + surname on one line with an ellipsis; edge fade while columns are off-screen. |
| 9 | medium | Search results | Every row repeats an eye icon + "Hide" as large as the name; "Hidden" in amber, same as favorite; meta is a comma list without flag. → Name + flag chip + "FLA, Defense", star the only inline action; Hide stays on the player page; a hidden player shows a muted "Hidden" tag. |
| 10 | medium | Settings, Countries | Fixed-height inner scroller inside the scrolling page; last row sliced ("Finland / NHL 5"); no flags. → List flows in the page: selected first, then top 6, then "Show all 23 countries" (search filters the full list); flag before each code. |
| 11 | polish | Upcoming | Every row ends in muted "Not started" (the plate already says it); "Sat 04:00" on a Fri Oct 16 card unexplained. → Drop "Not started", show position; clarify the local start ("Sat 04:00 your time" or in the eyebrow). |
| 12 | polish | Error/empty states | API-down loses the day strip and floats one line mid-screen; empty cards centered while all else is left-aligned. → Keep header and strip on errors, message where the first card sits; left-align empty text and buttons. |

**Keep (critic):** the plate-over-body split (slimmer); the sticky day strip with amber on the selected day; tabular figures and right-aligned stat columns; the rows' screen-reader labels; Instrument Sans with one accent, and no overflow at 412/320.

**Controller rulings before the implementer:** Other games opens by default without a new preference (a stored toggle would need a prefs `version` bump for little gain; revisit if a later critic asks). Team colors are non-text stripes in `tokens.ts`; if any is used as text or under text, its pair goes in the contrast test. The relative eyebrow uses the device's local date against the game day.

**Implementer (opus):** commit `a291cd0` "style(s18): round 1 — your players first: slim plates, stat tiles, flags". `pnpm test --maxWorkers=2` 79 files / 1655 tests, typecheck and lint green, token grep empty, no named colors, `git diff main -- apps/server packages/shared` empty; 94 shots, overflow checked at 320 px (two fixes: the log row's chevron now counts toward the stat table's narrow switch; Other games rows tightened so a matchup stays on one line).
- 1 done: slim plate (~48 dp, stripes, abbreviations, score at 17 pt, winner bold/loser muted, status + league right); player rows = name, then stat tiles (22 bold tabular, muted label); team code after the name dropped. New components `PlayerLine`, `Matchup`.
- 2 done: "Your players" card under the game plate; marked box rows get `accentWash` + bar; Merzlikins above the fold.
- 3 done: `dayEyebrow(gameDate, today)` in `lib/format.ts` (tested first).
- 4 done: dark `plate` #353A41, `onPlateMuted` #B4B9C0; dark Latest pill `inverse` #3A3F46 with `onInverse` amber #FFB547 (pairs in the contrast test).
- 5 done: bottom padding = pill height + 2 × `space.lg` while it shows.
- 6 done: Other games open by default, no new preference; quieter rows.
- 7 done: player hero (flag chip, name, "#17 Right wing, Penguins"), Age / Born / Nationality row with a muted "override" tag, a "Last game" card with tiles, season grid, Recent games with chevrons (`playerRole`, `factCells`, `positionName`).
- 8 done: box names as initial + surname on one line with an ellipsis (`shortName`); a stepped right-edge fade while columns are off-screen (no library).
- 9 done: search row = name, flag chip, "FLA, Defense", star only; Hide only on the player page (now neutral, not amber); hidden players show a muted "Hidden" tag.
- 10 done: Settings countries flow in the page: selected, then the 6 largest, then "Show all N countries"; search filters all (`countryPreview`, tested); flag before each code.
- 11 done: "Not started" dropped from scheduled rows (`rowNote`); days with a scheduled game get "Start times are in your time zone." Position not added: day rows don't carry it.
- 12 partly: Today errors keep the header and show a left-aligned card with Try again where the first box sits; the strip stays when a date is known, but when meta fails (api-down) there's no date, so no strip. Empty cards and `RetryMessage` left-aligned.
- Left for later (implementer): the edge fade is surface-colored over a washed row; at 320 px the fact row wraps Nationality when the birthplace is long; team stripe colors are its own mid-tones, not official, decoration only (not in the contrast test).

**Elements changed:** `today.plate.size`, `today.plate.layout`, `today.plate.stripes`, `today.player-row.layout`, `today.player-row.stat-tiles`, `today.player-row.team-code`, `today.eyebrow`, `today.header.follow-chips`, `today.header.local-times-caption`, `today.other-games.default-open`, `today.other-games.row`, `today.pill-padding`, `today.error-state`, `color.dark.plate`, `color.dark.onPlateMuted`, `latest-pill.dark`, `type.headingBold`, `type.stat`, `tokens.teams`, `skeleton.plate-height`, `game.plate.stripes`, `game.your-players`, `game.period-table.card`, `game.box.names`, `game.box.marked-wash`, `game.box.edge-fade`, `player.hero`, `player.facts`, `player.last-game`, `player.log.chevron`, `player.hide-color`, `search.row`, `search.hidden-tag`, `search.inline-hide`, `settings.countries`, `settings.countries.flags`, `day-message.align`, `error-state.align`.

**Libraries:** none. **Tests changed:** `test/players.test.ts` (`playerMeta` now "BOS, Center": the row deliberately dropped league and nationality code, the flag chip carries nationality; `positionName` table added); `test/player-page.test.ts` (`bioRows`/`playerSubtitle` replaced by `factCells`/`playerRole`, every old case kept an equivalent). New, red first: `test/flags.test.ts`, `countryPreview` in `test/countries.test.ts`, `rowNote`/`dayEyebrow`/`shortName` in `test/format.test.ts`. **Screenshot selectors** (file names kept): night-busy no longer clicks Other games (open by default) and waits for `/ORL 112 – 124 ATL/`; upcoming waits for "Rust", "Sat 04:00" and the time-zone caption; search-results waits for the "Hidden" tag; flow-hidden hides and unhides via the player page; player-override waits for exact "override"; game-upcoming waits for "Your players", "Silovs", "No box score yet."; flow-game-to-player `.first()`.

**Controller:** the implementer found that the browser clock wasn't fixed in the shots (only the API's), so the relative eyebrow never showed. Fixed in the harness: `capture()` installs the Playwright clock at the seed's 2026-03-24T12:00Z for every shot (time still runs; offline-banner's own `clock.install()` dropped, its `fastForward` works on the context clock), committed separately as controller work. Outcome: kept.

### Round 2 — critique

**Critic** (fresh, critique). Looked at: light-today, dark-today, light-night-mixed, dark-night-busy, light-dnp, dark-upcoming, light-empty-past, light-api-down, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, light-settings. Flows: Mar 16 row → player page, star then hide Silovs (hiding cleared the star silently), unhide; hockey box score down to the goalies and PIT; Search "ber", "ins"; Settings; Merzlikins; Today at 1280 px; dark + reduced motion (Other games collapse/reopen instant). Overflow at 412/320: empty except "P. Wotherspoon" at 320 on the game page, the intended ellipsis. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Today, Other games rows (new reason: ragged scores) | Matchup is one string, so scores sit at x=104–121 (away) and 153–173 (home); "NBA" repeats on every row of a one-league night. → Fixed columns: away abbreviation right-aligned in a fixed slot with its stripe, a fixed-width centered tabular score block, home left-aligned, status right; league as a small group header only when both leagues are listed ([Fixtured](https://mobbin.com/screens/4830c00b-60df-4c8a-be19-878827e5daf6), [FotMob](https://mobbin.com/screens/7218059e-c194-4c92-a0a4-1294045af4a0)). |
| 2 | medium | Today light plate (new reason: squint test still fails) | Light plate is still a near-black slab, the heaviest shape on light-night-mixed. → In light, a light raised tint with ink text and muted loser, hairline to the body; dark plate unchanged; pairs in the contrast test. |
| 3 | medium | Today rows, game "Your players" (new reason: sides) | With players on both sides (Merzlikins CBJ, Silovs PIT) nothing says who played for whom; upcoming rows are bare names. → A 3 dp team-color stripe before each name; scheduled rows get a muted "for PIT" line. |
| 4 | medium | Section headings | Two patterns: outside the card (Today, Settings) vs inside at row-title size (game "Your players", player "Last game", "Regular season", "Recent games"). → One rule: titles outside their cards. |
| 5 | medium | Player page | Last game tiles are value-over-label; the season grid is label-over-value. → Season grid in tile order, one step smaller, same spacing. |
| 6 | medium | Game plate date line | "Sat, Jan 17, Sun 02:00": two days in one line, no hint the second is local. → One moment: "Sun, Jan 18 · 02:00" (local start). |
| 7 | medium | Player page, Hide | Hiding a favorite silently clears the star; hidden state is only "Hide" → "Hidden" in darker grey. → While hidden: a muted line "Hidden from Today and game pages." with "Unhide"; a filled neutral pill for Hidden; star dimmed/`aria-disabled`; if it was a favorite, "Removed from favorites and hidden." |
| 8 | polish | Player facts | Nationality cell repeats the flag chip; Born "Riga, LVA". → Born with the country name; Nationality only when it differs (override tag). |
| 9 | polish | Player hero, Search | "#90 Goalie, No team". → Drop "No team". |
| 10 | polish | Player Last game | Opens the game but has no chevron (log rows do). → Same chevron. |
| 11 | polish | Empty/error states | "Previous game day" and "Try again" are big solid amber buttons, louder than content; amber means "yours". → Neutral tonal button or an amber text button. |
| 12 | polish | Game tables | Period table "T" floats with ~30% empty; the edge fade covers real values and mismatches a washed row in dark. → Spread the columns or right-align T with a hairline; narrow ~16 dp gradient from the row's own background. |

**Keep:** stat tiles (big tabular value, small muted label); "Your players" on the game page and washed, barred marked rows; Other games open by default, winner bold/loser muted; the relative eyebrow and flag chip; clean overflow and labelled rows.

**Implementer (opus):** commit `ccef249` "style(s18): round 2 — columned Other games, light plate, team stripes, one heading rule". 79 files / 1661 tests green, token grep empty, no server/shared diff; 320 px checked on Today, game and player (hidden state included).
- 1 done: fixed columns (right-aligned away slot + stripe, fixed tabular score block with the dash in its own slot, home left, status right; slots grow with font scale); a muted league header only when both leagues are listed (`leagueGroups`, tested first).
- 2 done: light `plate` #E6E7E3, `onPlate` #17191C, `onPlateMuted` #5B6068 (pairs tested), hairline to the body; dark unchanged.
- 3 done: 4 dp team stripe before each your-player name (`layout.stripe`); scheduled rows get a muted "for PIT"; Today and the game page share a new `GameRowLine`.
- 4 done: every section title above its box (`SectionHeading`; `Card` lost `title`): game "Your players" and team box headings, player "Last game", season, "Recent games".
- 5 done: season grid uses the tiles (value over label, `StatTile`) at `headingBold`, four a row.
- 6 done: `gameWhen` = local start, "Sun, Jan 18 · 02:00" (`clockTime` shared with `startTime`).
- 7 done (UI only): Hidden is a filled neutral pill (new `fill` role); while hidden the star is disabled, `aria-disabled` and dimmed (Search too); under the hero "Hidden from Today and game pages." + Unhide, or "Removed from favorites and hidden from Today and game pages." when the hide cleared a star.
- 8 done: Born shows the country name (shared's `countryName`); Nationality only when it differs, is an override, or birth is unknown.
- 9 done: "No team" dropped (`playerRole`, `playerMeta`).
- 10 done: chevron on Last game.
- 11 done: `AccentButton` → `TonalButton` (neutral `fill`, `text`), used by `DayMessageCard` and `RetryMessage`.
- 12 done: period columns share the width with a hairline before T; edge fade 16 dp drawn per row from the row's own background.
- Left for later (implementer): light `plate` and `fill` share a hex under two roles; no shot covers the hidden player page (checked live); a scheduled Other-games row looks wide ("BOS @ ANA"); at 320 px a long status may wrap; docs may still name `AccentButton`.

**Elements changed:** `today.other-games.row`, `today.other-games.league-header`, `today.plate.light`, `color.light.plate`, `color.light.onPlate`, `color.light.onPlateMuted`, `today.plate.hairline`, `today.player-row.team-stripe`, `today.player-row.upcoming-caption`, `game.your-players.team-stripe`, `section.heading`, `game.box.section-heading`, `player.season-grid`, `game.plate.when`, `player.hidden-state`, `player.hidden-note`, `mark.star.disabled-when-hidden`, `search.star.disabled-when-hidden`, `player.facts`, `player.hero.role`, `search.row.meta`, `player.last-game.chevron`, `button.tonal`, `color.fill`, `game.period-table.columns`, `game.box.edge-fade`, `tokens.layout.abbrevSlot`, `tokens.layout.scoreSlot`, `tokens.layout.fade`.

**Libraries:** none. **Tests changed:** `test/game-page.test.ts` (`gameWhen` now "Tue, Mar 17 · 01:00", a same-day case added: the line deliberately shows one local moment); `test/player-page.test.ts` (`factCells` expects country names and Nationality only when it differs, every old case kept an equivalent; free-agent `playerRole` "Goalie"); `test/players.test.ts` (`playerMeta` without a team "Center"); `test/tokens.test.ts` (pair `text` on `fill` added). New, red first: `leagueGroups` (3 cases). **Selectors:** flow-search-to-player waits for "Liepaja, Latvia". Outcome: kept.
