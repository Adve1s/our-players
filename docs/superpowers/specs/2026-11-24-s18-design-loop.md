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

None. Round 50 added one font file, Instrument Sans Condensed Bold (`apps/mobile/assets/fonts/`, OFL, loaded with the existing `expo-font`), and no package; `package.json` and the lockfile are unchanged.

## Tests changed

Recorded per round in each implementer's **Tests:** line, with the rulings for every deliberate change: helpers deleted with their tests (`gameWhen` round 9, `rowCaption` round 11, two `pillLabel` cases round 37, round 52's height-based dot case round 53), expectations changed on purpose where a round changed the UI they pin (e.g. `normalTrack` round 50, `seasonCells` round 55, the country order round 25), and new tests for every new pure helper. Totals: 78 files / 1616 tests before the loop, 86 files / 2303 after round 60.

## Element ledger (no-churn)

Element — rounds that changed it (frozen = set back to an earlier state). Each round's "Elements changed" line is the record; frozen so far: `today.player-row.team-stripe`, the "for X" part of `today.player-row.caption` (round 11); the decision part of `player.last-game.note-line` (round 28, set back to its round-26 state).

## Breakthrough lenses used

- Round 11: a 5-second glance over coffee — won (both judges).
- Round 22: the busiest night — won (both judges).
- Round 26: the player page through a fan's eyes — won (both judges).
- Round 31: a first-time user's first morning — won (both judges).
- Round 35: the best sports apps on Mobbin (team-colour heroes) — not won (judges split), reverted.
- Round 36: one-handed use (the day dock) — won (both judges).
- Round 40: dark mode at night (a night scheme, players lit) — won (both judges).
- Round 43: the game page after a big night (rank rows) — not won (both judges preferred the old), reverted.
- Round 44: a glance in bright daylight (28 px tiles, 4 columns) — not won (both preferred the old: goalie values collide), reverted.
- Round 45: a name heard on the radio (a last-game column on Search) — won (both judges).
- Round 50: the arena scoreboard, numbers as typographic identity (condensed numerals) — won (both judges).
- Round 59: the evening before, who plays tonight (season preview on upcoming rows) — won (both judges).
- Round 63: the once-a-day app, what earns a permanent place on screen (no tab bar) — won (both judges).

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

### Round 3 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light/dark night-mixed, light-night-busy, light-dnp, light-waiting, dark-upcoming, light-empty-past, light-api-down, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, light-settings. Flows: Porzingis row → player; Mar 16 PIT plate → game → back; Merzlikins hide/look/unhide; Search "ber"; Settings to About; the shootout game; 1280 px; dark + reduced motion; hover and press feedback; measured stripe edges, tile x positions and page gutters. Overflow at 412/320: only the intended "P. Wotherspoon" ellipsis. The browser was at 320×800 when it started (left by round 2's implementer); reset to 412×915. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Stat tiles (new reason: stacked rows don't line up) | Tiles grow with content (`flexGrow: 1` + `minWidth`), so Merzlikins's SV%/GA/DEC sit at x=145/245/317, Silovs's at 140/235/302; Last game and the season grid use different grids. → Equal columns (`flexBasis: 0, flexGrow: 1`) with the same column count per sport/role (skaters 5; goalies 4 + an empty slot); Last game and season grid share it. Test: both goalies' labels line up on light-game-hockey. |
| 2 | medium | Other games rows (new reasons: ragged edge, holes) | Right-aligned away abbreviations put stripes at x=39–56 (away) and 197–212 (home); a 3-digit score slot leaves holes in hockey ("BOS   3 – 4   NJD") and scheduled rows ("BOS   @   ANA"). → Stripes at fixed x, abbreviations left-aligned in fixed slots, scores hugging the dash; score slot sized per league group (NHL 2 digits, NBA 3); scheduled rows drop the score block and center "@" ([Fixtured](https://mobbin.com/screens/4830c00b-60df-4c8a-be19-878827e5daf6)). |
| 3 | medium | Waiting / DNP / not-in-lineup rows (team stripe; new reason: two left edges) | The stripe pushes the name to x=40 while tiles and status lines start at 29; waiting rows have three lines on two edges; the stripe is tall on caption rows. → Hang the stripe in the left padding so everything starts at one x; stripe as tall as the name line; one muted line "for FLA · Waiting for stats"; scheduled rows keep "for PIT". |
| 4 | medium | Search, Settings vs Today/game/player | Cards 12 dp from the edge on content screens, 16 on Search/Settings; Settings headings at x=20 under a title at 16. → One page gutter token everywhere; headings aligned with the screen title on every tab. |
| 5 | polish | Light Latest pill | A near-black `inverse` slab, now the darkest shape on light-night-mixed. → Raised `surface` + shadow/hairline + `accent` text, mirroring dark; pair tested. |
| 6 | polish | Every pressable | Only opacity 0.6 on press, no web hover; a pressed game card fades whole. → A pressed/hover background tint token; opacity only for icon buttons. |
| 7 | polish | Game nav title | "CBJ 4 – 3 PIT" repeats the plate below. → Empty title, or "NHL · Sun, Jan 18". |
| 8 | polish | Headings, tab labels (a11y) | Every section title is h1; the player page bar has an empty h1; tab names read with icon-font glyphs. → Screen title h1, sections h2; remove the empty heading; hide tab icons from accessibility. |
| 9 | polish | Box rows | 48 dp rows make a hockey box ~1000 dp. → 40 dp rows with `hitSlop`. |
| 10 | polish | Settings links | "Show all 10 countries", "Privacy policy", "Add to Home Screen" in amber. → `text` 600 with a chevron, or neutral tonal; amber stays for selected/toggles. |

**Keep:** your-players-first tiles and the game page's "Your players" on top; both plates as they are now; winner bold/loser muted and the league subheader on mixed nights; the relative eyebrow, flag chip and one local start; the player page's hidden state; clean overflow.

**Controller ruling:** skip 9 — adjacent rows' `hitSlop` would overlap, so 40 dp rows can't keep a real 48 dp target each; touch targets are a fixed accessibility rule.

**Implementer (opus):** commit `6641562` "style(s18): round 3 — tile columns, columned Other games, one edge, one gutter, press tint". 79 files / 1720 tests green, token grep empty, no server/shared diff; 320 px checked live on game and Today.
- 1 done: tiles on fixed columns per sport (hockey 5, basketball 4); a goalie's SV/SA and SV% take 1.5 columns each so GA/DEC sit under a skater's SOG/TOI (a plain empty slot made "30/33" touch ".909"); narrow screens drop columns (min `statTile` 60 × font scale) and share by weight so "30/33" never wraps at 320; season grid and Last game share it (`tileColumns`, `tileSpans`).
- 2 done: stripes + abbreviations left-aligned in fixed slots both sides; `scoreSlot` per league (NHL 20, NBA 30) hugging the dash; scheduled rows a lone "@" (full block width only when scored rows in the same group share the columns).
- 3 done: team stripe hangs in the box padding, name-height; name, tiles and caption on one x; a row without numbers is one muted line ("for FLA · Waiting for stats", "for CBJ · Not in lineup", "for GS · DNP — Coach's decision", `rowCaption`); scheduled "for PIT".
- 4 done: `layout.gutter` 12 on every screen and state; titles and section headings at gutter + `space.xs` on every tab.
- 5 done: light Latest pill white (`inverse` #FFFFFF) with amber text (`onInverse` #8C5200), hairline, existing shadow.
- 6 done: translucent `hover`/`pressed` tint roles (`pressTint(t, state)` in `theme.ts`) on rows, plate strip, day strip, buttons, pill, links; hover reads RN-web's `hovered` (never set on Android); opacity kept for icon buttons only; dividers became separate hairlines where tints would stretch them.
- 7 done: game bar title empty (`headerTitle: () => null`); the plate is the page's h1, labelled "NHL, CBJ 4 – 3 PIT, Final/SO, Sun, Jan 18 · 02:00".
- 8 done: screen titles h1, sections h2 (`aria-level`), Other games league headers h2; player bar's empty heading gone; tab icons `aria-hidden`.
- 9 skipped (ruling). 10 done: `LinkRow` (ink `bodyStrong` + chevron) for "Show all N countries", "Privacy policy", "Add to Home Screen".
- Left for later (implementer): Settings Remove/Undo and the banner's Try again still amber text; install step numbers amber; the web tab title is "Our Players", not the score; at ~280–300 px a goalie's "30/33" could wrap at 3 columns; hockey groups' rows narrower than NBA groups' on mixed nights.

**Elements changed:** `today.player-row.stat-tiles`, `player.last-game.tiles`, `player.season-grid`, `tokens.layout.statTile`, `today.other-games.row`, `tokens.layout.scoreSlot`, `today.player-row.team-stripe`, `game.your-players.team-stripe`, `today.player-row.caption`, `layout.page-gutter`, `search.title`, `settings.title`, `install.title`, `latest-pill.light`, `color.light.inverse`, `color.light.onInverse`, `press.feedback`, `color.hover`, `color.pressed`, `today.plate.press`, `button.tonal.press`, `day-strip.press`, `dividers.row`, `game.nav-title`, `game.plate.heading`, `player.nav-title`, `a11y.heading-levels`, `a11y.tab-icons`, `settings.links`.

**Libraries:** none. **Tests:** new, red first: `rowCaption` (6), `tileColumns` (7), `tileSpans` (5; the round-local red set was revised once before commit when the narrow weighted fallback was added); `tokens.test.ts` gained an `over()` blend helper with a self-check and a 4.5:1 check of text pairs under both tints over every surface in both schemes (forced the alphas down to 3/6% light, 4/8% dark). No test weakened. **Selectors:** game-regulation waits for the heading `/PIT 7 – 2 COL/` (the nav title that showed it is gone). Outcome: kept.

### Round 4 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-upcoming, light-waiting, light-empty-past, dark-api-down, light-game-hockey, dark-game-basketball, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, light/dark settings. Flows: Today → GS–DAL plate → game → K. Porzingis box row → player; star, hide (saw the "Removed from favorites…" note), unhide; Mar 16 Other games columns measured; Search "ber", "ins" with hover; Settings to About, NBA off and on; dark + reduced motion (0 running animations); 1280 px; hockey box headers measured. Overflow at 412/320: only the row press-tint bleed (by design, nothing clipped) and the intended "P. Wotherspoon" ellipsis. Prefs back to the seed. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Game plate date (`game.plate.when`; new reason: contradicts the rest of the app) | Tapping a game under "Last night / Monday, March 23" shows "Tue, Mar 24 · 03:30"; player logs list the shootout as "Sat, Jan 17", its page "Sun, Jan 18 · 02:00". → Date the plate by the game day ("Mon, Mar 23"), date only for finals; not-started: "Fri, Oct 16 · starts Sat 04:00" (local weekday only when it differs); pure helper, test first ([Fixtured](https://mobbin.com/screens/3756c1f6-d4a9-4612-9ffc-82ddae6e1268)). |
| 2 | medium | Box score rows (`press.feedback`; new reason: half a row) | Only the fixed name cell is pressable; hovering tints the name half only, stats do nothing. → Lift the hovered/pressed index to the table; each stats-pane row a Pressable to the same player, hidden from screen readers; both halves tint together; 48 dp kept. |
| 3 | medium | Settings league switches | ON thumb near-black on amber (a hole in dark; OFF thumb brighter than ON); thumb wider than the track; disabled-on turns muddy brown; only the 40 dp switch is tappable, not the label row. → Light thumb both states, track `accent` on / `fill` off; disabled-on lowers the whole control's opacity; the whole row is the switch (role switch, label "NHL"). |
| 4 | polish | Player page, no season stats | "No season stats yet." is the only untitled box. → Keep the season heading over the empty card. |
| 5 | polish | Box score columns | 34 dp right-aligned columns with no gap ("+/- SOG" run together); 140 dp name column at 320 leaves 4 stats visible. → ~8 dp between columns; name column `min(140, max(104, 32%))` ([NBA](https://mobbin.com/screens/6406c4cb-4349-45c8-82f3-65a9bc0da55b), [Apple News](https://mobbin.com/screens/8836e5be-244a-4cc1-b14a-d577719d342f)). |
| 6 | polish | Search results | Stub players without flag/team/league sort first and look like failed rows. → Stable client sort: followed countries first, then players with a nationality, then the rest; no team → league in the meta if returned. |
| 7 | polish | Search row tint (`press.feedback`; new reason: different shape) | Search's hover tint is an inset rounded rect stopping before the star; other rows bleed square to the card padding. → Shared row tint geometry. |

**Keep:** your players first (slim plate, big tiles, same row on Today and the game page, washed barred box row); Other games on fixed columns with the mixed-night league subheader; the hidden state; reduce motion works, `aria-current=date`, h1/h2; no overflow, one gutter.

**Implementer (opus):** commit `fbe55e7` "style(s18): round 4 — game-day plate date, whole box rows, row switches, search order". 79 files / 1738 tests green, token grep empty, no server/shared diff; live at 320 px on game, Settings, player: no overflow; hidden stats halves not in the tab order; switches `role=switch`, 48 dp, full row, `aria-checked`.
- 1 done: `gameWhen` dates by `gameDate`; finals/live/postponed/cancelled show the date only ("Sat, Jan 17"); scheduled "Fri, Oct 16 · starts Sat 04:00" via `startTime` (weekday only when the local day differs); the plate's h1 label built from what it shows.
- 2 done: `useRowPress(t)` in `theme.ts`, one hover/press state per row; the stats half is a Pressable to the same player, hidden from screen readers (`accessible={false}`, `aria-hidden`, `importantForAccessibility="no-hide-descendants"`, `tabIndex={-1}`); both halves tint together.
- 3 done: a hand-drawn switch (`LeagueRow`) replaces RN's `Switch`: the whole row is `role="switch"` with label, press tint; on = light `thumb` on new `switchOn` (light #8C5200, dark #B87400: a light thumb on dark `accent` fails 3:1); off = `textMuted` thumb on `fill` (deviates from the critic: a white thumb on light `fill` is ~1.2:1); the locked last league fades the whole switch with `opacity.disabled`.
- 4 done: empty season box under a "Season" heading.
- 5 done: `layout.statGap` 8 dp between columns in both layouts (counted in the crowded check); `leadWidth(edge, fontScale)` = 36% clamped 104–140 × font scale, ≤ 45% (140 at 412, 107 at 320; 36% not 32% so 412 keeps 140).
- 6 done: `searchOrder(players, countries)`: followed countries first, then known nationalities, then none (stable); `playerMeta` shows the league without a team ("NHL, Goalie").
- 7 done: `PlayerItem` tints the whole row behind the star, −8 dp edge and radius like other rows; divider a separate hairline.
- Left for later (implementer): at 320 px "E. Gudbranson" → "E. Gudbra…"; the switch has no slide animation; on Android a touch that starts a horizontal scroll on a stats row may flash the tint (unchecked on a device); "Season" has no year (no entry to name it from).

**Elements changed:** `game.plate.when`, `game.plate.heading`, `press.feedback`, `game.box.row-press`, `game.box.columns`, `game.box.name-column`, `tokens.layout.statGap`, `tokens.layout.statLeadMin`, `settings.switch`, `tokens.layout.switch`, `color.thumb`, `color.switchOn`, `player.season-empty`, `search.sort`, `search.row.meta`, `search.row-tint`, `dividers.row`.

**Libraries:** none. **Tests:** new, red first: `searchOrder` (3), `leadWidth` (6), `gameWhen` final/live/postponed/cancelled/scheduled cases; changed (UI deliberately changed): `game-page.test.ts` (two old local-start `gameWhen` cases replaced by the above), `players.test.ts` (`playerMeta` without a team "NBA, Center", plus a no-team-no-position case), `tokens.test.ts` (on-thumb 3:1 now against `switchOn`; added 3:1 for `switchOn` on `surface` and the off thumb on `fill`, both schemes; written with the values, not before). **Selectors:** settings-one-league moves the mouse away after the click (the whole row is now the switch and its hover tint showed). Outcome: kept.

### Round 5 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 47 `light-*.png`. Flows: Mar 16 → Latest pill → Porzingis → hide/look/unhide (prefs back to the seed); hockey box scrollers measured, goalie rows; Rust at 412/320; Search "ins" row heights; Settings row heights; 1280 px; reduced motion (0 animations). Overflow at 412/320: only the rows' −8 dp tint bleed (intended) and eight intended ellipses in the CBJ box at 320. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | medium | Game box, hockey (`game.box.columns`; new reason: values cut mid-value since round 4's `statGap`) | The goalie table is 272 dp in a 248 dp pane: DEC cut to a sliver, header "DE"; skater TOI cut mid-value ("19:") on game-hockey/-regulation/-ot; the log's TOI at 320; the fade too faint to read as scrollable. → (a) overflow under one column: trim that table's gaps / lead to `statLeadMin` so it fits; (b) otherwise end the visible width on a column boundary and snap per column. Test: no glyph cut at the pane edge at 412/320; the goalie table needs no scroll at 412. |
| L2 | medium | Player Last game / Recent games | The score line is away–home with no point of view ("GS 137 – 131 DAL" on Flagg, DAL); nothing says whether his team won; the hockey log lead wraps to 3 lines and drops into the narrow layout (rule, empty header, no chevron) while basketball's stays one line. → From the player's side: "W 4–3 SO vs PIT", "L 131–137 OT @ GS"; W/L a small bold tag (ink W, muted L); pure helper, test first; one-line lead so both sports share the row layout with a chevron ([NBA](https://mobbin.com/screens/f38470ec-8fae-46c0-ac27-89bde58b0f3e), [theScore](https://mobbin.com/screens/a9626c05-7c71-4e83-bd7e-23ed09288a3c)). |
| L3 | medium | Error states | Three treatments of "Can't reach the server": a card at 28 dp (Today); a card with `RetryMessage`'s own padding nested, text at 44 dp (Search, Settings); bare text at 16 dp (player). → One geometry: message + Try again in a card at the gutter, content at the card padding; `RetryMessage` drops its padding inside a card; player and game errors use the "No such player." card. |
| L4 | medium | Search results; Settings Favorites/Hidden | Two-line rows squeezed into 48 dp (4 dp above, 5 below); country rows are 54 dp. → One two-line row spec (min ~60 dp, `sm`–`md` above and below) shared by `PlayerItem` and country rows; one-line rows keep 48. |
| L5 | medium | Settings Remove / Undo | "Remove" is bold amber on every row, the loudest thing in the card (accent drift left by round 3); Undo's tint pill runs past the content edge. → Remove `textMuted` `bodyStrong` (or an × icon labelled "Remove <name>"), Undo ink `bodyStrong`, both on the shared row tint geometry. |
| L6 | polish | Refresh / offline notices | "Couldn't refresh — showing saved data." looks like an empty-state card; step-failed has an amber Try again. → A slim `fill` notice with an alert/offline icon, `text`, ink Try again; one shape for all three. |
| L7 | polish | Game box at 320 (`game.box.name-column`; new reason: truncates your players) | The 107 dp lead cuts "E. Merzlik…", "Z. Girgen…" on the washed rows. → Surname only when it would truncate, or two lines for marked rows. |
| L8 | polish | Game page | Period table and "No box score yet." are the only untitled boxes. → "By period", "Box score" headings. |
| L9 | polish | Settings cards | About's link rows 60 dp apart, no dividers; slack under card contents (~28–40 dp). → Bottom padding = top; hairline dividers between link rows. |
| L10 | polish | Install page | Footnote at 12 dp, not at the headings; amber step numbers. → Align with the headings; numbers `textMuted` `bodyStrong`. |
| L11 | polish | Not-found states | No way forward but Back. → A tonal "Go to Today" in the card. |

**Light Keep:** your players first (slim plate, big tiles on fixed columns, same row on Today and the game page, washed barred box row); Other games' fixed columns; one gutter and one heading rule; the hidden state; the relative eyebrow, flag chip, reduce motion.

**Dark critic** (fresh, run after the light one). Looked at all 47 `dark-*.png` (and light-night-mixed for D1). Flows in dark: Porzingis row hover/tap → player, star/hide/unhide; Last game → GS–DAL box scores both ways; CBJ goalie rows; Search "ber", "ins"; Settings; Mar 16 and Rust at 320; reduce motion (0 animations); team stripe contrast computed against both schemes. Overflow: the intended tint bleed and CBJ ellipses (L7), and the log's TOI cut at 320 (L1). Prefs back to the seed. No stray files. It says L1, L3, L5–L10 apply to dark too.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | medium | Team stripes (`tokens.teams`; new reason: since round 2 the stripe is the only cue for a player's side, so it carries meaning and 3:1 applies) | One table for both schemes: on the dark plate NYR 1.16:1, WPG 1.35, DAL 1.43, CLE 1.45, TBL 1.56, COL 1.74; on dark surface 1.7–2.8; in light GS 1.26, SEA 1.27, SA 1.29, PIT 1.44 on the light plate. → Per-scheme team colors (same hue, lightness adjusted to ≥ 3:1 on `surface` and `plate`), with a 3:1 check for every team × {surface, plate} × scheme in `tokens.test.ts`. |
| D2 | polish | Hockey box, goalie block | The goalie header starts mid-table with an empty name cell. → "Skaters" / "Goalies" in the header's name cell (`label`, `textMuted`) ([NBA](https://mobbin.com/screens/6406c4cb-4349-45c8-82f3-65a9bc0da55b)). |
| D3 | polish | Box, dark, adjacent washed rows (`game.box.marked-wash`) | The `border` hairline vanishes on dark `accentWash`, two marked rows merge. → A divider that shows on the wash (e.g. `background`) or a 1 dp gap. |
| D4 | polish | Player Recent games | Appears or not by player (Merzlikins none, Embiid "No games yet.", Rust one row). → Always the heading; "No other games yet." when the only game is the Last game. |
| D5 | polish | Last game tiles at 320 (new reason: orphan tile at 320) | Rust's five tiles wrap 4 + 1. → Balance wrapped rows (3 + 2). |
| D6 | polish | Search field focus, dark | The 2 dp amber focus border is the loudest thing on every Search state. → Focus border in `text` (3:1), amber stays "yours". |
| D7 | polish | Today, favorites only | No chip when no country is followed. → A "★ 1 player" chip styled like the flag chip. |

Considered and dropped by the dark critic: the dark switch track's second amber (settled in round 4), the step-failed strip showing Mar 13–19 (the user scrolled there), the hover box landing on the neighbour day after a strip tap (web-only, harness pointer).

**Dark Keep:** the dark palette's roles (raised plate, one amber for "yours", the grey Latest pill with amber text); your players first; Other games in dark; the hidden state; reduce motion and layout discipline.

**Merged list:** 6 medium (L1–L5, D1), 12 polish (L6–L11, D2–D7); no major. No duplicates between the halves (the dark critic left the shared ones to the light list).

**Implementer (opus):** commit `1702116` "style(s18): round 5 — whole box columns, player-side log, per-scheme team colors, one error card". 79 files / 2004 tests green (most new ones are per-team contrast cases), token grep empty, no server/shared diff; game and player live at 412/320: no overflow, no glyph cut at the pane edge, goalie table fits at 412.
- L1 done: a table overflowing by less than its gaps shrinks them to `layout.statGapMin` (2) and doesn't scroll; otherwise an opaque per-row mask covers any column that would show cut (recomputed on scroll, keeps the row's wash), a muted › in the header replaces the fade; Android snaps to column starts (`snapToOffsets`); web has no snap, so mid-scroll can cut a column at the left edge only (`fitGap`, `cutMask`, `columnStarts`; fade tokens gone).
- L2 done: `logResult(entry)` → W "4–3 SO @ PIT" / L "131–137 OT vs GS" with a small `label` tag (ink W, muted L), `logResultLabel` "Win, 137–131 OT at DAL"; `NAME_SHARE` 0.3 → 0.28 so a hockey log row stays side by side with its chevron at 412 (box layout at 320, nothing cut). The critic's "@ GS" example was wrong (DAL was home).
- L3 done: `Message` (in-box content), `DayMessageCard`, `PageMessage` (card at the gutter); `ErrorState` padding-free inside a box; `ErrorPage` for Today, player, game and the root ErrorBoundary; `RetryMessage` removed.
- L4 done: `layout.rowTwoLine` 60 dp for `PlayerItem` and country rows with counts. L5 done: Remove `textMuted` `bodyStrong`, Undo ink, as a `PlayerItem` `action` tinting the whole row.
- L6 done: slim `fill` notice with `cloud-offline-outline` / `alert-circle-outline`, `text`, ink Try again. L7 done: your players' box names may take two lines. L8 done: "By period", "Box score". L9 done: About's links one hairline-divided list; trailing link rows reach into the card padding. L10 done. L11 done: tonal "Go to Today" on player and game not-found.
- D1 done: `lightTeams`/`darkTeams`, same hue, HSL lightness to ≥ 3.1:1 on `surface` and `plate`; `useTheme().teams`; the test checks every team × both × both schemes and identical keys. Light gold teams (PIT, BOS, GS, NSH, IND, LAL, DEN) become dark ochre, close to the amber accent (3:1 on the light plate forces it).
- D2 done: "Skaters"/"Goalies" in the header's name cell (`StatTable` `title`); basketball has one table, no title. D3 done: a washed row's top rule is `surface`. D4 done. D5 skipped: 3 + 2 tiles at 320 would break round 3's shared columns with the season grid. D6 done: focus border `text`. D7 done: "★ N players" chip (`Chip` under `FlagChip`), seen in no shot (no seeded favorites-only state).
- Left for later (implementer): at 412 the skater pane shows 5 columns and a ~40 dp blank band before the › (TOI 52 dp doesn't fit); no web scroll-snap; ErrorBoundary card has no safe-area top inset (as before); the mask repeats the row tint in its area, unchecked on Android; D7 unseen.

**Elements changed:** `game.box.columns`, `game.box.edge-fade` (replaced), `game.box.scroll-snap`, `tokens.layout.statGapMin`, `tokens.layout.fade` (removed), `game.box.group-labels`, `game.box.marked-wash`, `game.box.name-column`, `player.log.line`, `player.last-game.caption`, `player.log.layout`, `player.recent-empty`, `tokens.teams`, `error-state.layout`, `not-found.action`, `notice.refresh`, `row.two-line`, `tokens.layout.rowTwoLine`, `settings.remove-undo`, `settings.cards`, `game.section-headings`, `install.layout`, `search.field.focus`, `today.header.follow-chips`, `chip`.

**Libraries:** none. **Tests:** new, red first: `logResult` (6), `logResultLabel` (2), `fitGap` (4), `cutMask` (4), `columnStarts` (1), team 3:1 cases and matching keys; replaced: `logCaption` → `logResult` (the caption changed on purpose; the GS 137–131 DAL OT game still covered from both sides). **Selectors:** player-skater waits for "7–2 @ COL", player-basketball "131–137 OT vs GS", flow-search-to-player "137–131 OT @ DAL", flow-log-to-game clicks `/137–131 OT at DAL.*open game$/`. Outcome: kept.

### Round 6 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-waiting, light-upcoming, light-empty-past, dark-api-down, light-game-hockey, dark-game-basketball, dark-game-upcoming, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, light-settings. Flows: Mar 23; Mar 16 → Porzingis → Last game → GS–DAL, both boxes scrolled, a DAL row hovered; CBJ@PIT skater pane at scroll 0 and 60; Mar 24 ("Tonight"); Other games in dark + reduced motion (0 animations); Search "ber" → Nick Robertson, star/hide/unhide, Back keeps the query; Search "ins"; Settings; game page at 1280; one Mobbin query. Overflow: the intended tint bleed; at 320 six CBJ names ellipsized (see 6); the player log's narrow layout at 320 as built. Browser reset. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Today after the latest results day (waiting, upcoming, Mar 24) | The pill reads "Latest: Mon, Mar 23 ›" on a later day: points back with a forward chevron. → Direction by shown vs latest: later → leading `chevron-back` + "Back to last night" (the `dayEyebrow` text when it applies) or "Back to Mon, Mar 23"; earlier → "Latest: … ›"; pure `pillLabel(shown, latest, today)`, test first; label = text ([FotMob](https://mobbin.com/screens/81517771-4531-4dc4-a1f5-373ee29dff7d), [theScore](https://mobbin.com/screens/bc93136f-e9d5-4459-a725-012fe731ae69)). |
| 2 | medium | Hockey skater table at 412 (`game.box.columns`; new reason: round 5's mask leaves a dead band) | Pane 248 dp shows G A PTS +/- SOG then ~40 dp of blank mask on every row; TOI off-screen though the columns take 222 dp and all six fit at ~5 dp gaps. → Extend `fitGap`: shrink gaps toward `statGapMin` when that brings the next whole column in (› slot counted); else spread the leftover over the visible gaps. Test: light-game-hockey shows TOI at 412, no band. |
| 3 | polish | Box rows hovered/pressed (new reason: tints stack) | The mask adds its own 3% tint over the row's, a darker box at the row's right end. → Paint the mask as the row background already blended with the current tint. |
| 4 | polish | Player hidden state | The hidden note is bare muted text; round 5 made notices a slim `fill` notice. → Same notice shape. |
| 5 | polish | Player facts row | Born's x moves by player (145–177 dp). → Fixed Age width, Born takes the rest. |
| 6 | polish | Game box at 320 (`game.box.name-column`; new reason: scale) | 7 of 18 CBJ skaters truncate ("E. Gudbra…"). → Surname only when "I. Surname" would truncate. |
| 7 | polish | Game/player pages at 1280 | The back arrow sits at x=16 while content is a centered column. → Header content in the same max-width column. |

**Keep:** your players first (slim plate, tiles on shared columns, same row on Today and game, washed barred box row); Other games on fixed columns, open by default; the player-side log line with its W/L tag; one gutter, one heading rule, one error card, the dark palette's roles; reduce motion, h1/h2, labels, no clipping.

**Implementer (opus; stopped once by the 5-hour usage limit before any edit, resumed after the reset):** commit `a0a6d63` "style(s18): round 6 — directional pill, whole box columns, one notice shape". 79 files / 2016 tests green, token grep empty, no server/shared diff; live at 412/320: no overflow, the 7 initials that would be cut at 320 drop, a hovered box row tints evenly.
- 1 done: `pillLabel(shown, latest, today)`: from a later day "Back to last night" (the eyebrow's words, else "Back to Mon, Mar 23") with a leading `chevron-back`; from an earlier day "Latest: Mon, Mar 23 ›"; label = text; `LatestPill` takes `shown`.
- 2 done: `fitGap(widths, gap, min, room, visible)` ends the most whole columns at the visible width (pane minus hint), narrowing gaps toward `statGapMin` or spreading up to 2 × `gap`; the hint is now the 16 dp icon alone (TOI didn't fit with the 24 dp hint even at 2 dp gaps). At 412 skater gaps 2 and TOI shows, basketball 11; at 320 skater 12. Fixed a real bug: the mask used a stale gap from before the width was known; it's now computed in render from scroll and width state.
- 3 done: mask rows opaque (surface, or `accentWash` untinted) with the row tint laid over in a child, so tints don't stack.
- 4 done: shared `components/notice.tsx` (`Notice`: icon, text, optional ink action, alert/polite live region) for Today's banner and the player's hidden note.
- 5 done: Age a fixed 25%, Born and Nationality share the rest (≥ 33% each).
- 6 done: a local `BoxName` measures "I. Surname" once at natural width (zero-height, aria-hidden, re-measured on font scale change) and shows the surname alone when it would be cut (pure `boxName(first, last, need, room)`); your players keep two lines.
- 7 skipped: native-stack doesn't type `headerLeftContainerStyle`; centering needs a cast or a re-implemented back button, too hacky for a desktop-only polish.
- Left for later (implementer): a half-pixel sliver of "PIM" at the card's rounded corner beside the › (dark-game-regulation, antialiasing, likely older); at 320 three surnames still cut without the initial; at 2 dp gaps "TOI ›" sits close at 412; a first frame with the old 8 dp gaps before the width is measured (as before).

**Elements changed:** `latest-pill.label`, `latest-pill.chevron`, `game.box.columns`, `game.box.scroll-hint`, `game.box.mask`, `game.box.row-press`, `game.box.names`, `player.hidden-note`, `notice.refresh`, `player.facts`.

**Libraries:** none. **Tests:** new, red first: `pillLabel` (5), `boxName` (3), `fitGap` (4 new + a `BALL` widths constant); changed: every existing `fitGap` case gained the `visible` argument with the same expectation; "keeps the gap when even the narrowest gaps overflow" pinned the deliberately changed behavior and became "keeps the gap when not even two columns fit the visible width" (the keep-the-gap branch still covered). **Selectors:** none (night-mixed clicks the pill from an earlier day, still "Latest: Mon, Mar 23"). Outcome: kept.

### Round 7 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light/dark night-mixed, dark-night-busy, light-upcoming, light-dnp, dark-empty-past, light-api-down, light-game-hockey, light/dark game-basketball, dark-game-regulation, light-player-skater, light/dark player-basketball, light-search-results, light-settings, and `before/light-today` for comparison. Flows: Today, Other games in dark + reduced motion (0 animations), GS–DAL → game, both boxes scrolled; Porzingis → player (dark); CBJ@PIT down to the goalies and PIT, the box at 320; Merzlikins loading and loaded; Rust at 320; Search "berg" → Lomberg, star, hide, unhide; Search "ins" at 320; Settings at 412/320; one Mobbin query. Overflow: only the intended tint bleed and, at 320, three CBJ surnames (noted in round 6). Browser reset. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | major | Basketball box (dark-game-basketball key shot; new reason: header and mask depend on a measurement) | The shot shows every name one row above its stats (K. Porzingis in the header row with its wash, Moody beside Porzingis's numbers), a cut "4" sliver at the edge and no › — the first frame: the name column's header cell is `height: heights['']` (measured from the stats header; basketball has no `title`, so 0 until `onLayout`), and the mask is 0 until the pane is measured. → Give the header cell a natural height (always render the label Text, title or an aria-hidden space, with the stats header's padding; `heights['']` only as `minHeight`); before `view.width` is known compute the mask from `edge - lead`. Test: capture game-basketball light and dark 3× each, aligned every time. **Controller confirmed in the captured shot.** |
| 2 | medium | Basketball lines: Today rows, game "Your players", player Last game / Recent games | No shooting line (missing before S18 too), though VISION §4.1 asks for `FG 8-15 · 3PT 3-7 · FT 3-3`; the label already carries it; four tiles leave the right quarter empty. → One muted tabular line under the tiles, `FG 7-17 · 3PT 2-6 · FT 6-7`, on the tile x; skip with no shots; box score unchanged ([NBA](https://mobbin.com/screens/cebf4f9b-db58-46a7-840f-cff431fb1cfc)). |
| 3 | medium | Hockey box (`game.box.group-labels`; new reason: mislabels a skater) | DNP and not-in-lineup rows follow the goalies under the "Goalies" header (Girgensons, a forward and your player, reads as a CBJ goalie); the goalie block changes table style (no rule, no name/stat divider, other column x) because it fits without scrolling. → Their own group under a "Did not play" header ([NBA](https://mobbin.com/screens/6406c4cb-4349-45c8-82f3-65a9bc0da55b)); every group header gets a top rule, and every group in a card draws the name/stat divider even when it doesn't scroll. |
| 4 | polish | Player page loading | ~1 s blank page with a "Player" nav title that vanishes once the hero renders. → A skeleton shaped like the loaded page (tokens and timing shared with Today's), no nav title in any state. |

**Keep:** your players first; Other games on fixed columns; the directional pill, relative eyebrow and flag chip; the player-side log line and the one-notice hidden state; the dark palette's roles, reduce motion, h1/h2, labels, no clipping.

**Implementer (opus):** commit `059b623` "style(s18): round 7 — first-frame box alignment, shooting line, Did not play group, player skeleton". 79 files / 2021 tests green (no flake), token grep empty, no server/shared diff; three screenshot runs, light and dark game-basketball and game-hockey aligned every time; CBJ box live at 412 light and 320 dark: no overflow.
- 1 done: the name column's header cell always renders a label-type Text (the title, or an aria-hidden `LabelStrut` space) with the stats header's padding, `heights['']` only a `minHeight`; the mask's header cell likewise (absolutely positioned ›) and its rows `minHeight: target`; until the pane is measured the mask uses `edge - lead`.
- 2 done: `shootingLine(line)` in `lib/stat-table.ts` (reuses the box's FG/3PT/FT cells, null for hockey or zero attempts) as one muted tabular line under the tiles in `PlayerLine` (Today, game "Your players", player Last game); skipped in the Recent games table (too narrow at 320).
- 3 done: DNP and not-in-lineup rows under their own "Did not play" header (a text-only table now renders a header row with the lead cell and divider); `StatTable` `ruled` gives every later group a top rule; order unchanged. The name/stat divider was already drawn in the goalie block (pixel-sampled), so unchanged; goalie columns' x still differs (right-aligned columns), left.
- 4 done: `Skeleton` `shape: 'games' | 'player'` (hero, 3-up facts box, a box of rows; same pulse and reduce motion); `headerTitle: ''` for player and game so the bar never shows "Player"/"Game" (web tab title kept).
- Left for later (implementer): no shooting line in Recent games; "Did not play" over rows reading "DNP — …" is slightly redundant; goalie column x differs from skaters'.

**Elements changed:** `game.box.header-cell`, `game.box.mask`, `game.box.group-labels`, `game.box.dnp-group`, `game.box.divider`, `player-line.shooting`, `player.loading`, `nav.title`.

**Libraries:** none. **Tests:** new, red first: `shootingLine` (5). None changed. **Selectors:** none. Outcome: kept.

### Round 8 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-upcoming, light-waiting, light-dnp, dark-empty-past, light-api-down, light-today-step-failed, light-nothing-followed, light-game-hockey, dark-game-basketball, light-game-upcoming, light-player-skater, dark-player-basketball, dark-player-goalie, light-player-override, light-search-results, dark-search-empty, light-settings, light-settings-lists. Flows: Today Mar 23 (Other games in dark + reduced motion: 0 animations; Porzingis → player; plate → GS–DAL in dark down to GS's "Did not play" and DAL); Mar 16; Mar 24 with "Back to Mon, Mar 23"; CBJ@PIT to goalies, Did not play, PIT; Rust in dark hide/notice/unhide; Merzlikins; Search "berg"; Settings; player at 1280; keyboard Tab on Today; glyph widths in the shooting line measured; two Mobbin queries. Overflow at 412/320: only the intended tint bleed, the hanging stripe and the three surnames from round 6. Browser reset. No stray files. "The app has earned a short list."

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Search before typing | One hint card over ~1400 px of empty background; a favorite who didn't play can only be reached by typing again ([theScore](https://mobbin.com/screens/90172d23-daa9-4d3d-8769-8c78efa3167e), [Fixtured](https://mobbin.com/screens/6689830d-dd89-47fa-bd11-c2c50b32517c), [NBA](https://mobbin.com/screens/28bd0300-c837-4193-9418-1dc33efbf4ae)). → Empty query: the hint as one muted line under the field, then a "Favorites" section of Settings' `PlayerItem` rows from `usePlayers(favorites)`; no favorites, only the hint; typing replaces it. |
| 2 | polish | "·" joins (`player-line.shooting`; new reason: measured) | Instrument Sans's space is 2.6 px at 13 px, so " · " is as wide as the hyphen: "FG 7-17·3PT 2-6·FT 6-7", "for CBJ·Not in lineup", "Fri, Oct 16·starts Sat 04:00". → Parts as separate `Text`s with `gap: space.sm`, the dot its own muted `Text`, for every "·" join. |
| 3 | polish | Box "Did not play" group (`game.box.dnp-group`; new reason: the header says it) | Rows still read "DNP — Coach's decision". → The reason only inside the group ("No reason given" when null; "Not in lineup" unchanged; label stays full); Today keeps "DNP — …". |
| 4 | polish | Basketball box header (`game.box.group-labels`; new reason: a titled second group) | First group's header cell blank while the second says "Did not play". → "Players". |
| 5 | polish | Settings Hidden list | "Remove" there vs "Unhide" on the player page. → "Unhide" (label "Unhide <name>"); Favorites keeps "Remove". |
| 6 | polish | Today flag chip | Looks like a control, does nothing; label "Following LVA". → A link to Settings → Countries (role link, "Following LVA, change countries", press tint); the player page's flag stays static. |

**Keep:** your players first; Other games on fixed columns; the directional pill, relative eyebrow and one-shape notice; the player-side log line and the "Did not play" group; the dark palette's roles, reduce motion, h1/h2, labels, no clipping.

**Controller ruling:** the search-empty shot keeps its default prefs (no favorites, so it still shows the hint-only state); finding 1's filled state gets a new shot (e.g. `search-favorites`), a new file name, so no existing before/after pair changes.

**Implementer (opus):** commit `863fa62` "style(s18): round 8 — search favorites, spaced dot lines, box DNP reasons, Unhide, linked follow chips". 79 files / 2024 tests green, token grep empty, no server/shared diff; live: CBJ box at 412, Today at 320 (no overflow, follow link 48 dp, opens /settings), Search favorites in dark at 320.
- 1 done: empty query = the hint as one muted line, then a "Favorites" section of `PlayerItem` rows via `usePlayers(favorites)` (`listRows`/`listView`, query key shared with Settings), with offline/error/loading states; no favorites (or none in the leagues on) → only the hint; typing replaces both. The rows have no star toggle (unstarring would drop the row from under the finger with no Undo; managing stays in Settings).
- 2 done: `components/dot-line.tsx` (`DotLine`) splits " · " lines into Texts with `space.sm` around the dot (each part wraps whole); used for the shooting line, row captions and the plate's "Fri, Oct 16 · starts Sat 04:00"; all inside one labelled button/header, so no extra stops; helpers still return strings.
- 3 done: `boxNote(row, status)` — the reason alone inside the box, "No reason given" when null, "Not in lineup" unchanged, label full; Today keeps "DNP — …".
- 4 done: `GROUP_TITLES.basketball_player = 'Players'` (every kind listed). 5 done: Hidden list "Unhide" (labels "Unhide <name>", "Undo unhiding <name>"); Favorites keeps "Remove".
- 6 done: Today's follow chips (and the "★ N players" chip) are a link (role link, "Following LVA, change countries", press tint, muted chevron) to Settings via `router.navigate('/settings')` (no scroll to Countries); 48 dp target from padding cancelled by a negative margin; the player page's chip stays static.
- Left for later (implementer): the follow link's tap area reaches ~6 px into the title above (touch area and tint only); the Favorites card looks a little airy (Settings' row padding); no shot of the moment typing replaces Favorites.

**Elements changed:** `search.empty-favorites`, `search.empty-hint`, `text.dot-joins` (covers `player-line.shooting`, `today.player-row.upcoming-caption`, `game.plate.when`), `game.box.dnp-text`, `game.box.group-labels`, `settings.hidden-action`, `today.header.follow-chips`.

**Libraries:** none. **Tests:** new, red first: `boxNote` (3). None changed. **Shots:** new `search-favorites` (favorites Porzingis and Rust; its after-check types "ins" and confirms results replace them); `search-empty` keeps default prefs; no selector changed. The full set is now 96 images (48 per scheme). Outcome: kept.

### Round 9 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-upcoming, light-waiting, light-dnp, dark-empty-past, light-api-down, light-game-hockey, dark-game-basketball, light-game-upcoming, light-player-skater, dark-player-basketball, dark-player-goalie, light-player-override, light/dark search-favorites, light-search-results, light-settings. Flows: Porzingis → player; CBJ@PIT to goalies, Did not play, PIT; Search "ber": star Lomberg, clear the query to see Favorites, open him, hide/unhide, Back to /search; "ins"; Settings with "Show all 10 countries"; Mar 16 in dark + reduced motion (0 animations); 1280 px; one Mobbin query. Overflow at 412/320: only the intended tint bleed, the day strip's scroller and the three round-6 surnames. Browser reset, prefs back to the seed. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Search Favorites (`search.empty-favorites`; new reason: same row, three looks) | Rows end in nothing (star in results, "Remove" in Settings); nothing says they open. → A trailing muted `chevron-forward` like the log's; star stays off ([DAZN](https://mobbin.com/screens/23512053-4ca2-4514-982e-8f78c99ddf41), [Fixtured](https://mobbin.com/screens/4d9cdff2-5b72-473d-bc68-ffd80c179f41)). |
| 2 | polish | Game plate, scheduled (`game.plate.when`; new reason: the same fact has two weights) | Today's scheduled plate shows "Sat 04:00" bold; the game page shows only muted "NHL" in the status slot and the start in the muted date line. → The finished plate's layout: "Sat 04:00" bold in the status slot, "NHL" under it, "Fri, Oct 16" alone on the date line; h1 label rebuilt. |
| 3 | polish | Player Recent games at 320 (`player.log.layout`) | The narrow layout drops the chevron and wraps "L 3–4 SO vs / CBJ". → Chevron at the row's right end outside the scroller; the result ellipsizes or the opponent moves to the date line. |

**No major or medium findings.** **Keep:** your players first; Other games; the relative eyebrow, linked follow chip, directional pill and one notice shape; the player-side log line, shooting line and "Did not play" group; the dark palette's roles, reduce motion, h1/h2, labels, no clipping.

**Controller:** round 9 has no major or medium finding, so round 10 is a full-set round; if it also has none, polishing has converged and breakthrough rounds start.

**Implementer (opus):** commit `38f8284` "style(s18): round 9 — favorites chevrons, start time in the game plate, log chevron outside the scroller". 79 files / 2018 tests green (6 fewer, see below), token grep empty, no server/shared diff; live at 320: Rust's and Porzingis's logs, the upcoming plate, Search Favorites, no overflow.
- 1 done: `PlayerItem` `chevron` (muted `chevron-forward` inside the row's button, no extra stop), only Search Favorites passes it.
- 2 done: the game page's status slot is `statusLabel(g)` for every status ("Sat 04:00" bold, "NHL" under it), the date line `dayLabel(g.gameDate)` alone; h1 label "NHL, PIT @ COL, Sat 04:00, Fri, Oct 16".
- 3 done: a crowded `StatTable` with `chevron` puts each row's › in its own column right of the scroller (no stop of its own, presses and tints with the row; its width subtracted from `fitGap`'s room); the result keeps "vs CBJ" together with a non-breaking space (wraps "L 3–4 SO" / "vs CBJ" at 320 rather than ellipsizing).
- Left for later (implementer): at 320 the header › sits just left of the rows' ›; the chevron column (~32 dp) leaves G, A, +/- visible at 320 (SOG was); Porzingis's "Mon, Mar 16" wraps in the 104 dp name column at 320 (likely older); the chevron column uses measured row heights, so the first frame uses the minimum height.

**Elements changed:** `search.empty-favorites.chevron`, `game.plate.status-scheduled`, `game.plate.when`, `player.log.layout`, `player.log.result-wrap`.

**Tests:** `gameWhen` deleted from `lib/game-page.ts` with its `describe` (6 tests) in `test/game-page.test.ts`: no callers were left. **Controller ruling: accepted** — the function no longer exists, and what it did is now `dayLabel` (date line) and `statusLabel`/`startTime` (status slot), already tested in `test/format.test.ts` including the cross-day "Sat 04:00" case; no live logic lost coverage. **Selectors:** none. Outcome: kept.

### Round 10 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 48 `light-*.png`. Flows in light: Today → Porzingis → Last game → GS–DAL (both teams, Did not play); Search "berg", star Lomberg, open, hide/unhide, Back to /search; Settings; CBJ@PIT to goalies, Did not play, PIT; Mar 16 → PIT plate → PIT–COL; Mar 16 → Mar 17 ("No games"); Other games under reduced motion (0 animations); a brief dark switch; two cold-load probes sampled every 25 ms; one Mobbin query. Overflow at 412/320: only the intended tint bleed, the log table reaching the card edges at 320 by design, and the round-6 surnames. Browser reset, prefs back to the seed. No stray files.

**No major or medium findings** ("the light set looks finished and consistent").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | polish | Today cold open | Measured: ~320 ms of empty background with only the tab bar, then header + skeleton with the day strip at the start of its range (Mar 9–15), then a jump to the right week. → Page chrome (title/chip/strip placeholders + `Skeleton shape='games'`) while meta loads ([Riot Mobile](https://mobbin.com/screens/4e5a96da-9b2d-4753-8f2f-510b1e1e0e58)); the strip's initial offset at the selected day so it never paints another week. |
| L2 | polish | Player log at 320 (`player.log.layout`; new reason: two chevrons, two meanings) | The header's scroll-hint › sits ~17 px from the row's open-game ›. → With a row chevron column, the header hint takes another shape (muted `ellipsis-horizontal` or "+2"). |
| L3 | polish | Today favorites-only chip | The chip's ★ is ink; every other favorite star is amber. → `accent` star, ink text; 3:1 pair tested. |
| L4 | polish | Hockey box header | A sliver of the next header still shows right of "TOI ›" at the card's rounded corner (light-game-regulation). → Opaque hint cell to the card's inner edge, or clip 1 dp inside the radius. |
| L5 | polish | Box Did not play (`game.box.dnp-text`; new reason: the backup goalie) | J. Greaves, a dressed backup goalie, reads "No reason given", like missing data, in every hockey box. → Empty cell when the reason is null, or "Backup" for a goalie; label stays full. |

**Light Keep:** your players first everywhere; Other games; the day header (eyebrow, linked chip, directional pill, one notice shape); the player page (log line, shooting line, hidden state, Did not play); discipline (one gutter, one heading rule, one error card, reduce motion, h1/h2, labels, no new clipping).

**Dark critic** (fresh, after the light one). Looked at all 48 `dark-*.png`. Flows in dark: Porzingis hover → player, star, hide (note), unhide; Last game → GS–DAL to Did not play and DAL with a hovered row; CBJ@PIT to goalies and Did not play; Mar 16 reduced motion (0 animations); the Latest pill; Search "ins"; Settings; Rust at 320; console 0 errors/warnings; one Mobbin query. Overflow: only the intended tint bleed (measured) and the round-6 surnames. Browser reset, prefs back to the seed (localStorage checked). No stray files. Also sees L2–L5 in dark (counted once).

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish | Search/country field focus, dark (`search.field.focus`; new reason: round 5's `text` ring is the brightest stroke in dark, jumping from a ~1.2:1 unfocused outline to a white frame) | → `textMuted` 2 dp in both schemes (~7:1 on dark surface), or `text` at 1.5 dp ([theScore](https://mobbin.com/screens/f4531fbd-de13-416b-bc46-a18f4891398d), [Riot Mobile](https://mobbin.com/screens/19341b7a-fe47-41e7-8821-3b76792cc3f4)). |
| D2 | polish | Notices, dark (`notice.refresh`) | `fill` #33383E ≈ dark `plate` #353A41, so a notice above the first game reads as a plate without a body. → Notice on `surface` with a `border` hairline and a `textMuted` icon. |
| D3 | polish | Settings locked league, dark (`settings.switch`) | The whole-switch `opacity.disabled` turns the on-track a dim brown: a third, broken-looking state. → Full-strength on-track and thumb; the caption and `aria-disabled` carry the lock (or dim only the thumb). |

**Dark Keep:** the dark palette's roles; your players first; Other games; the day header and states; discipline.

**Merged:** 0 major, 0 medium, 8 polish (L1–L5, D1–D3).

**Convergence (controller):** rounds 9 and 10 both have no major or medium findings, and round 10 is a full set: polishing has converged. Round 10's implementer does the polish it judges worth doing; then the breakthrough rounds start (round 11 onward).

**Implementer (opus):** commit `8f87ecc` "style(s18): round 10 — strip opens on its day, quieter focus and notices, amber favorites chip, clean box corner". 79 files / 2020 tests green, token grep empty, no server/shared diff; 96 shots (the first run failed the step-failed check — the notice's new hairline made the one-line banner 50 px, not 48; padding fixed, second run passed); live checks of the focus ring, Rust's log and the CBJ Did not play rows at 320, the favorites-only chip in dark.
- L1 partly: the day strip starts scrolled to the selected day before measuring (`stripOffset(view, item, count)`; Android `contentOffset`, web a mount `useLayoutEffect` before first paint); a cold load sampled per frame keeps the day centred, no jump. Skipped "page chrome while meta loads": Today already shows its title and skeleton during meta (~17 ms locally); the blank first ~690 ms is app start (bundle, fonts, prefs), covered by the splash on Android.
- L2 done: header hint `ellipsis-horizontal` when a chevron column exists. L3 done: the favorites-only chip's ★ in `accent` (`Chip` `star`). L4 done: the box scroller ends a hairline short of the card edge and the mask is a hairline wider (Chrome smoothed each layer at the rounded corner separately); gone at 8× zoom.
- L5 done: `boxNote` returns nothing for a DNP without a reason (empty cell under "Did not play"; label still full; no position field, so no "Backup").
- D1 done: focus border `textMuted` 2 dp. D2 done: notices on `surface` with a `border` hairline and a `textMuted` icon (padding one hairline smaller to stay 48 px). D3 done: the locked switch keeps full strength; the caption and `aria-disabled` carry the lock.
- Left for later (implementer): no shot of the favorites-only chip or the cold open (checked live); the light notice reads a little more like a card than before.

**Elements changed:** `day-strip.initial-offset`, `player.log.header-hint`, `today.header.follow-chips.star`, `chip.star`, `game.box.header-corner`, `game.box.dnp-text`, `search.field.focus`, `notice.refresh`, `settings.switch.locked`.

**Libraries:** none. **Tests:** new, red first: `stripOffset` (2); changed: `boxNote` "a DNP without a reason" now expects `undefined` (deliberate L5 change, case kept). **Selectors:** none. Outcome: kept.

## Breakthrough rounds

Procedure (§S18, D-075): before building, `pnpm screenshots` on HEAD and the 28 key shots copied to `.superpowers/s18-staging/round-<n>/before/`; after the build and a fresh capture, to `…/after/`; `abset.sh` flips a coin (`shuf -n1 -e before-is-A before-is-B`, written to the staging folder, read only after both verdicts), builds `.superpowers/s18/round-<n>/1/{A,B}` and the swapped `/2/{A,B}`, and `touch`es every file to one fixed time. Two fresh `design-judge` agents each get one pair. A win needs both judges to pick the new set; otherwise `git revert`.

### Round 11 — breakthrough, lens "a 5-second glance over coffee"

**Before set:** HEAD `8f87ecc` (round 10's polish, committed before these shots were taken), 28 key shots in `.superpowers/s18-staging/round-11/before/`.

**Critic** (fresh, breakthrough; stopped once by the 5-hour limit, resumed). Looked at light-today, light-night-mixed, light/dark night-busy, light-upcoming, light-dnp, dark-empty-past, light-game-hockey, light-player-skater; Today Mar 23 (overflow at 412: only the tint bleed); `/?date=2026-01-17` (CBJ 4–3 PIT, your players on both sides; 320: none); one Mobbin query. Browser reset. No stray files.

**Proposal (major): "your side's night" cards.** Each card's header is the neutral away-first plate; nothing on the rows says whether *your* player's team won — the fan decodes the bold abbreviation, its stripe and the row's stripe; only goalies get W/OTL. → (1) One card per game per side with your players (a two-sided game becomes two cards, away first, both open the game page). (2) The header is written from that side in the plate band: a W/L tag (W filled ink: `text` background, `surface` letter; L outlined `textMuted`; same size), the team abbreviation bold with its stripe, the line from `logResult` ("W PIT 7–2 @ COL", "L PIT 3–4 SO @ CBJ"), status and league right; no tag for scheduled, live, postponed, cancelled; a final "Waiting for stats" game gets the tag; label "Win, Penguins side: PIT 7–2 at COL, Final, NHL". (3) Rows get lighter: no per-row stripe, no "for PIT", "DNP — Coach's decision", "Not in lineup". (4) Game page "Your players" split into side groups with a compact sub-header ("CBJ · W" with the stripe). (5) No new data: a pure `sideHeader(game, team)` built on `logResult`, tested first (two-sided, scheduled, waiting, postponed, SO/OT). Why: the eye lands on the tag and the name, then the numbers ("W, Porzingis 22 PTS"); no color decoding; works on both sides of one game; removes ~3 repeated cues per card ([NBA](https://mobbin.com/screens/0f18235e-4a25-4384-a89f-f550534c1846), [Riot Mobile](https://mobbin.com/screens/94c87784-e20a-4b2e-bded-b5cab317c465), [Fixtured](https://mobbin.com/screens/e9b1a011-6e94-41b5-89eb-24465fb133f7)). Shows in: today, night-mixed, night-busy, dnp, upcoming, game-hockey, game-basketball. Checks: squint test; Jan 17 two cards; game-hockey "CBJ · W" / "PIT · L" above the fold; overflow empty at 412/320 (longest "UTAH 127–143 @ TOR" fits at 320); tag pairs in `tokens.test.ts`. Risks it named: no key shot has a two-sided night; a judge may miss the neutral away–home symmetry on Today.

Considered and not picked: "Last night" as the title with a smaller date; a digest strip of every player; muting zero stats.

**Implementer (opus):** commit `15c3938` "style(s18): round 11 — your side's night: per-side cards with W/L headers (breakthrough)". 80 files / 2036 tests green, token grep empty, no server/shared diff; 96 shots; live at 320 on Mar 23 and the two-sided Jan 17: no overflow (with "UTAH 127–143 @ TOR" swapped in, it fits).
- Built: per-side cards on Today (away side first; Jan 17 shows two cards, both open the game page); the plate band carries a W/L tag (`components/result-tag.tsx`; W filled ink, L outlined muted, same size; final only), the team stripe and the line ("GS 137–131 OT @ DAL"), label "Win, GS 137–131 OT at DAL, Final, NBA, open game"; rows lose the stripe and "for X" (only the reason; scheduled rows just the name; row labels still name the team); the game page's "Your players" split per side under a small sub-header (stripe, abbreviation, tag; an h3 "CBJ, Win"); the game page's top plate and Other games unchanged. `src/lib/side.ts` (`bySide`, `sideHeader`); `logResult`'s core moved to `sideResult` (same output, its tests untouched); `TeamStripe` exported and shared; `Matchup` keeps only Other games' form. Tokens `radius.tag` 4, `layout.tag` 22 (font-scaled).
- Changed from the proposal: a final's status reads "Final" (the line already says OT/SO); status sits over the league (side by side it wrapped at 320; header band 48 → 54 dp); the label has no team name (day data carries only the abbreviation).
- Left for later (implementer): the skeleton plate is still 48 dp; no key shot has a two-sided night; the light W tag reads strong; side groups on the game page are divided like rows.

**Elements changed:** `today.card.side-split`, `today.plate.side-header`, `today.plate.status-stack`, `tag.result`, `today.player-row.team-stripe` (removed), `today.player-row.caption` (incl. `upcoming-caption`), `game.your-players.side-groups`, `game.your-players.team-stripe` (removed), `today.plate.stripes`, `tokens.radius.tag`, `tokens.layout.tag`.

**Tests:** new, red first: `test/side.test.ts` (10: `bySide` 3, `sideHeader` 7); 12 tag contrast cases in `tokens.test.ts`. Removed: `rowCaption` and its 6 cases (no callers left; "for X" dropped on purpose; the reason text stays covered by `rowNote`). **Controller ruling: accepted**, as round 9's `gameWhen`. **Selectors:** none changed.

**Blind judging.** After set: fresh `pnpm screenshots` at `15c3938`, 28 key shots. Judge 1 (pair `1/A` vs `1/B`): **B** — "gives the result from your side at a glance", fewer repeated cues, CBJ W / PIT L grouping on game-hockey, one result wording with the player page; the loser's header matched its Other games rows and carried the result with less weight; moderate, not a landslide. Judge 2 (pair `2/A` vs `2/B`, swapped): **A** (narrowly) — the result said outright, clearer two-sided grouping, less repeated decoration, same wording as the player screens; the loser had one score grammar on Today and a shorter header. **Coin flip (read after both verdicts): `before-is-A`** → pair 1: A = before, B = after; pair 2: A = after, B = before. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

Both judges noticed light-game-hockey's TOI column blank in the after set while dark showed it: a flaky first-measure of round 6's mask (seen by the controller in the after set; not part of round 11's design). Carried into round 12 as a controller finding.

**No-churn:** round 11 set `today.player-row.team-stripe` and the "for X" part of `today.player-row.caption` back to their round-1 state (no stripe, no "for X"): **frozen** for the rest of the loop.

### Round 12 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light/dark not-in-lineup, light-upcoming, light-waiting, light-dnp, dark-empty-past, light-api-down, light-game-hockey, dark-game-basketball, light-game-ot, light-game-upcoming, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, light-settings. Flows: Mar 23; Jan 17 Merzlikins → player → back, PIT (L) card → game (in-app and direct load); Rust hide/notice/unhide; Search "berg", "ins"; Settings; Mar 16 dark + reduced motion (0 animations), PIT card → PIT–COL; Mar 23 dark GS card → GS–DAL with box headers measured; one Mobbin query. Overflow at 412/320: only the intended tint bleed and the round-6 surnames. Browser reset, prefs back to the seed. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | major | Box score, both sports (`game.box.mask`/`header-corner`; new reason: round 10's hairline trim split `fitGap`'s and the mask's widths) | Measured at 412: pane 247 dp, visible 231, `fitGap` plans to 232, so the last whole column is masked: hockey TOI (~40 dp band after SOG) on CBJ@PIT and PIT–COL in both schemes; basketball FG (~70 dp band after AST, visible in dark-game-basketball). The controller's "flaky TOI": at @2x the hairline is 0.5 px, so rounding decides. → One width for both (`fitGap`'s `visible` from the trimmed pane the mask uses), or `cutMask` treats a ≤ 1 dp overhang as visible; pure test first feeding `fitGap` into `cutMask` with pane = edge − hairline. Check: TOI and FG show at 412 in 3 captures and live at DPR 1. |
| 2 | polish | Game "Your players" side groups (`game.your-players.side-groups`; new reason: measured hierarchy) | The PIT group starts after a row-weight hairline with a sub-header smaller than the names under it, so it reads as the next CBJ row. → Each side its own card under "Your players" (`space.md` apart) with a short `plate`-tint band like Today's (tag, stripe, abbreviation) ([Riot Mobile](https://mobbin.com/screens/272f910f-30ff-4080-b7d9-62c0e83d4780)). |
| 3 | polish | W/L mark across screens (`tag.result`, `player.log.line`) | Tag first on Today, tag last in the game sub-header, a bare bold letter on the player page. → Tag first everywhere; `ResultTag` at a small size on the player page's Last game and Recent games ([DAZN](https://mobbin.com/screens/8ec7b52e-6ca1-4015-bb71-f5bbcd87b3a0), [NBA](https://mobbin.com/screens/f38470ec-8fae-46c0-ac27-89bde58b0f3e)). |
| 4 | polish | Today untagged side headers | Without a tag the stripe moves into the tag's slot (~28 vs ~60 dp), ragged on a day mixing finals and later games. → Reserve the tag's width on untagged cards when any card that day has a tag. |
| 5 | polish | Today loading | Skeleton plate 48 dp vs the 54 dp side header band: a 6 dp shift on load. → Match the band height (font-scaled). |

**Keep:** round 11's "your side's night" (Jan 17 reads instantly); lighter player rows; Other games; the day header; discipline.

**Implementer (opus):** commit `7856f67` "style(s18): round 12 — one pane for the box's gap and mask, side cards on the game page, tag first everywhere". 80 files / 2038 tests green, token grep empty, no server/shared diff; 3 final captures byte-identical (TOI and FG show at 412 in both schemes, no band); live at 320: no overflow.
- 1 done. Root cause: `fitGap` planned for the untrimmed pane while `cutMask` got the scroller's width, trimmed by a hairline in round 10, so a column ending exactly at the visible edge was masked. Fix: one `pane`, measured on the stats wrapper (untrimmed), falling back to edge − lead − end; `fitGap(…, pane, pad, hint)` derives room and visible itself. A second, older race (a capture catching the very first frame, edge null, 8 dp gaps, no mask): the stats ScrollView renders only once `pane > 0`; game-hockey and game-basketball shots wait for a box value.
- 2 done: "Your players" = a SectionHeading over one card per side (`space.md` apart), each with a plate-tint band (tag, stripe, `headingBold` abbreviation) and a hairline; header label "Win, CBJ".
- 3 done: tag first everywhere; `ResultTag` `small` fits an 18 dp meta line; the player page's `ResultCaption` = small tag + muted "7–2 @ COL".
- 4 done: on a day where any card has a tag, untagged cards reserve its width (not seen in any shot: no seed day mixes them). 5 done: the skeleton's plate band sized by aria-hidden text struts + the same hairline, matching the 54 dp header at any font size.
- Left for later (implementer): game-regulation, game-ot and not-in-lineup's game flow wait only on "Your players" (no cut columns can paint now, but a very fast capture could catch the box before stats draw).

**Elements changed:** `game.box.pane-width`, `game.box.first-frame`, `game.your-players.side-cards`, `game.your-players.side-band`, `tag.result.placement`, `tag.result.small`, `player.log.line`, `today.plate.tag-slot`, `skeleton.plate-height`.

**Tests:** new, red first: "fitGap and cutMask in one pane" (2: hockey TOI, basketball FG; failed with the mask covering the last fitted column); the 8 existing `fitGap` cases rewritten mechanically to the new signature (pane = old room + 16, pad 16, hint 16), every expectation unchanged. **Selectors:** game-hockey waits for `getByText('19:50', { exact: true })`, game-basketball for `'7-17'` (plain `getByText`: stat cells are aria-hidden). Outcome: kept.

**Controller:** round 8's implementer had left a wait loop running ~4 h 40 min (waiting for "serving and no headless Chromium", which never holds while the Playwright MCP is open); stopped on the owner's question. Harmless (a curl every 3 s), no repo effect. The controller now checks for leftover shells after each implementer.

### Round 13 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light/dark not-in-lineup, light-upcoming, light-waiting, light-dnp, light-empty-past, light-api-down, dark-game-hockey, light/dark game-basketball, light-game-ot, light-game-upcoming, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, light-search-favorites, light-settings. Flows: Mar 23 → Porzingis; strip → Mar 24 (waiting cards, "Back to Mon, Mar 23"); Jan 17 → Silovs; CBJ@PIT to goalies, Did not play, PIT; Mar 16 Other games → BOS–NJD; Rust (lead cell measured); Search "ber" star/open/hide/unhide Lomberg, "ins"; Settings; Mar 16 dark + reduced motion (0 animations); scheme switches; Jan 17 at 1280; console 0 errors/warnings; one Mobbin query. Overflow at 412: tint bleed only, CBJ@PIT empty, BOS–NJD "M. Khusnutdinov" (3); at 320: tint bleed and the round-6 surnames. Browser reset, prefs back to the seed. No stray files. Not listed: once, switching to dark mid-navigation left the tab bar white; not reproducible on a loaded page (3 tries).

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Player Recent games, hockey at 412 (`player.log.line`; new reason: round 12's small tag takes ~26 of the 104 dp lead, so it wraps at full width now) | Rust's row becomes three lines ("Sat, Jan 17" / "[L] 3–4 SO" / "vs CBJ") next to one-line stats; Silovs's and Porzingis's stay two: two row shapes. → Log rows only: "Jan 17 vs CBJ" on the date line, "[L] 3–4 SO" under it, exactly two lines in both sports at 412 and 320; Last game keeps its wider form; pure helper, test first ([theScore](https://mobbin.com/screens/a9626c05-7c71-4e83-bd7e-23ed09288a3c), [NBA](https://mobbin.com/screens/f38470ec-8fae-46c0-ac27-89bde58b0f3e)). |
| 2 | polish | Result tag on two-sided nights (`tag.result`; new reason: measured) | `minWidth` only: filled W 23.05 dp vs outlined L 22, so the W card's line sits 1 dp right of the L card's. → Fixed `width` = `layout.tag` × font scale, centered glyph. |
| 3 | polish | Box name column (`game.box.names`; new reason: the measuring is upside down) | `BoxName` measures `shortName` in an absolute row with no width, so it wraps at the column width; `need` exceeds `room` only when the surname alone is too wide, exactly when dropping the initial can't help ("M. Khusnutdin…" at 412 though "Khusnutdinov" fits). → Measure unwrapped (a large explicit width with `height: 0`, or `numberOfLines={1}` + `flexShrink: 0`). Check: light-game-ot shows "Khusnutdinov"; BOS–NJD's probe empty. |

**Keep:** round 11's "your side's night" and the per-side game cards; lighter player rows; Other games; the day header; discipline.

**Implementer (opus):** commit `4b02743` "style(s18): round 13 — two-line log lead, fixed-width result tag, unwrapped box-name measure". 80 files / 2044 tests green, token grep empty, no server/shared diff; 96 shots (the first run failed `light-settings-api-down`, see Controller; the rerun passed).
- 1 partly: `logLead(entry, locale?, tz?)` → `{ day, where, mark, text }` ("Jan 17", "@ CBJ", L, "3–4 SO"; a non-final game keeps its status); `monthDay` added to `format.ts` (`dayLabel` reuses it); `sideResult` built on a shared `sideParts`, same output. Recent games rows: "**Jan 17** vs CBJ" (opponent muted, non-breaking space), then "[L] 3–4 SO"; Last game keeps its wide form; labels unchanged. Two lines at 412 in both sports (worst measured "Dec 28 @ UTAH" 100 dp in the 104 dp lead). At 320 the lead has 80 dp and "Jan 17 vs CBJ" needs 83, so the opponent moves whole to its own muted line (three short lines, nothing cut, both sports alike); no type size fits the worst case in 80 dp without truncating.
- 2 done: `ResultTag` fixed `width` (`layout.tag` × font scale), centred glyph: W and L both 22 dp, text after them at x=60 on both Jan 17 cards.
- 3 done: `BoxName`'s hidden measurer is window-wide, anchored `right: 0`, height 0; game-ot and BOS–NJD at 412 show "Khusnutdinov", no overflow; at 320 surnames that are too wide alone stay cut (round 6's limit).
- Left for later (implementer): the 320 log lead (a wider narrow-layout lead, shared with the box, or a smaller date type); large font scales unchecked for the new date line.

**Elements changed:** `player.log.lead`, `player.log.line`, `tag.result.width`, `game.box.names.measure`.

**Tests:** new, red first: `logLead` (6; the round's red set revised once before commit to split `date` into `day` + `where`). None changed. **Selectors:** none (the listed selectors match Last game, which keeps its form). Outcome: kept.

**Controller:** `settings-api-down` waited with a strict `getByText("Can't reach the server")`, which fails when Countries and a list both show the error; made it `.first()` (harness only, committed with this log).

### Round 14 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light/dark not-in-lineup, light-upcoming, light-waiting, light-dnp, dark-empty-past, light-empty-future, light-api-down, light-offline-banner, light/dark game-hockey, dark-game-basketball, light-game-upcoming, light-player-skater, dark-player-basketball, light-search-results, dark-search-favorites, light-settings, light-settings-lists. Flows: Mar 23; Jan 17 PIT (L) card → CBJ@PIT, box to Goalies, Did not play, PIT; Merzlikins star/hide/unhide; Flagg cold load; Rust at 320; Search "ber"; Settings; Mar 16 dark + reduced motion (0 animations), Silovs → Recent games in dark; BOS–NJD at 1280; one Mobbin query. Overflow at 412/320: only the intended tint bleed, the round-6 surnames and Rust's log reaching the card edges at 320 (accepted in round 10). Browser reset, prefs back to the seed. No stray files. Seen, not counted: finals under "Tonight"/"Tomorrow" in waiting/empty-future (seed + fixed clock), Flagg and Merzlikins teamless in the seed, the ~1 s cold-load blank (settled in round 10), Rust's 4 + 1 tiles at 320 (round 5 D5).

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Today side header (`today.plate.status-stack`) | On every tagged final, "Final" is ink semibold, the band's second-loudest text, repeating the tag. → With a tag, status in `onPlateMuted` regular (like Other games); untagged states (start time, Live, Postponed) stay bold ink; label unchanged; the game page's centre status unchanged ([FotMob](https://mobbin.com/screens/7218059e-c194-4c92-a0a4-1294045af4a0), [DAZN](https://mobbin.com/screens/c201be8a-81f9-4fea-a217-6d85da18e938)). |
| 2 | polish | Player season heading | "Regular season 2025-26" uses a hyphen; scores use an en dash. → Display "2025–26" (data unchanged). |

**Keep:** round 11's "your side's night" and side cards; lighter player rows; Other games; the day header system; discipline.

**Controller:** round 14 is clean, so round 15 is a full-set round (it is also the fifth since round 10); if it is clean too, polishing has converged again and round 16 is the next breakthrough.

**Implementer (opus):** commit `7f2a586` "style(s18): round 14 — muted Final beside a result tag, en dash in the season heading". 80 files / 2044 tests green, token grep empty, no server/shared diff; 96 shots.
- 1 done: with a W/L tag, the side header's status is `onPlateMuted` `type.body` (same size, band height unchanged); untagged states stay bold ink; labels and the game page unchanged.
- 2 done: `seasonHeading` displays "2025–26" (data keeps "2025-26").

**Elements changed:** `today.plate.status-stack` (tagged status), `player.season-heading`.

**Tests changed:** `test/player-page.test.ts` `seasonHeading` expects "Regular season 2025–26" / "Playoffs 2025–26" (deliberate display change; both cases kept). **Selectors:** player-skater waits for "Regular season 2025–26". Outcome: kept.

### Round 15 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 48 `light-*.png`. Flows in light: Mar 23; Jan 17 Silovs hover → page; CBJ@PIT box to Goalies, Did not play, PIT; Mar 16 reduced motion (0 animations); Merzlikins star/hide/unhide (prefs back to the seed); Search "ber"; Settings; Jan 17 at 1280; section-heading and card positions measured on player, Settings, game; one Mobbin query. Overflow: only the intended tint bleed, the round-6 surnames and Rust's log at 320 (accepted). Browser reset. No stray files. Seen, not counted (settled): finals under "Tonight"/"Tomorrow", teamless Flagg, Rust's 4 + 1 tiles at 320, no strip on api-down, 48 dp box rows, the strip hover box on step-failed, the strong W tag.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | medium | Section spacing, game/player/Today vs Settings (`section.heading` spacing, not changed in rounds 13–14) | Measured at 412: Settings 24 dp above a heading / 8 below; player and game 12 / 8, and the game's two side cards are also 12 apart, so a section break equals the gap inside a section; Today's "Other games" sits ~29 below / ~24 above. → One rule: `space.xl` above every `SectionHeading` that follows content, 8 below; cards within a section keep 12; Today's "Other games" the same 24 / 8 (toggle padding, 48 dp target kept) ([NBA](https://mobbin.com/screens/cda363e6-603d-414a-8465-8e4a8aca6def)). Check: on game-hockey PIT → "By period" is twice CBJ → PIT. |
| L2 | polish | +/- values | Negatives use a hyphen-minus, ragged under "+". → Display U+2212 "−" (wrap `signed` in the mobile display layer; shared unchanged); labels "minus 1". |
| L3 | polish | Box names | Every box name semibold, the table's heaviest part. → Regular `body`; your players' rows semibold with the wash and bar. |
| L4 | polish | Settings Countries | "Show all 10 countries" floats after the last row (no divider, ~35 dp extra). → A hairline before it or the rows' spacing. |
| L5 | polish | flow-log-to-game shot (harness) | The pointer rests on a "Your players" row, so its hover tint shows as a nested panel. → Move the mouse away after the click (as settings-one-league does). |

**Light Keep:** round 11's "your side's night"; your players first; Other games; the day header system; the player page's two-line log lead, Did not play, one error card, and the discipline.

**Dark critic** (fresh, after the light one; stopped once by the 5-hour limit, resumed). Looked at all 48 `dark-*.png` (and light-settings-api-down to compare). Flows in dark: GS side header hover tint measured (4% over the band), GS–DAL both boxes and Did not play groups; Rust star/hide/unhide (prefs back to the seed); reduced motion Jan 17 → Jan 18 (0 animations); Search "ber"; Settings; tab mounting checked; console 0 errors/warnings; one Mobbin query. Overflow: only the intended tint bleed and the round-6 surnames. Browser reset. No stray files. L1–L4 apply to dark too (counted once); "dark mode is as good as light".

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish (harness) | dark-settings-api-down | The shot shows Countries' spinner, not the error: Today stays mounted under the Settings tab with its own "Can't reach the server", so round 13's `.first()` wait matches it at once while Countries is still retrying. → Scope the wait to Settings (spinner gone and a "Try again" under "Countries", or two matches). |
| D2 | polish | Loading spinners (Settings Countries, Search) | `ActivityIndicator` in `accent`: amber as "loading". → `textMuted`. |
| D3 | polish | Today "Couldn't refresh — showing saved data." | Has Try again when the shown day reloads and fails, none on a refetch error (`day-message.ts`), though web has no pull to refresh either way. → `retry: true` on the refetch-error branch too. |

**Dark Keep:** the dark palette's roles; round 11 in dark; the dark game page; your players first; discipline.

**Merged:** 0 major, 1 medium (L1), 7 polish (L2–L5, D1–D3). Round 15 is not clean, so polish continues; round 16 is a critique round.

**Controller:** D1 is a flaw in the controller's round-13 harness fix (the wait wasn't scoped to the Settings screen); the round 15 implementer fixes it.

**Implementer (opus):** commit `5f88ccb` "style(s18): round 15 — one section spacing, minus signs, regular box names, quiet spinners". 80 files / 2047 tests green, token grep empty, no server/shared diff; two screenshot runs, both with settings-api-down showing the Countries error in both schemes.
- L1 done: `space.xl` above every section heading that follows content, `space.sm` below, boxes within a section `space.md` (game page: PIT card → "By period" 24 dp vs CBJ → PIT 12; player page; Search Favorites; Settings and Install already matched; Today's "Other games" 24 / 8 with its 48 dp toggle taking slack from the surrounding space, computed from `heading.lineHeight × fontScale`).
- L2 done: `plusMinus(n)` wraps shared `signed` with U+2212 (stat tables, season tiles); labels still "minus N". L3 done: box names regular `body`, your players `bodyStrong` (`BoxName` `strong`). L4 done: "Show all N countries" is the list's last row under a hairline. L5 done (harness).
- D1 done (harness): `settings-api-down` waits with `seen(page, "Can't reach the server", 'Try again')`, which skips Today's aria-hidden copy. D2 done: every `ActivityIndicator` and Today's refresh spinner `textMuted`. D3 done: `refreshBanner`'s refetch-error branch `retry: true`.
- Left for later (implementer): if "Other games (N)" wraps at a large font scale, the toggle's slack is an overestimate (a little extra space; nothing cut).

**Elements changed:** `section.spacing` (game, player, Search Favorites, Today's Other games heading), `text.minus-sign`, `game.box.names.weight`, `settings.countries.show-all`, `spinner.color`, `today.refresh-control.color`, `notice.refresh.retry`.

**Tests:** new, red first: `plusMinus` (3). Changed (deliberate): `stat-table.test.ts` basketball box line expects "−7"; `player-page.test.ts` skater season +/- "−3"; `today-queries.test.ts` refetch-error now `retry: true` (changed first and seen failing). **Selectors:** settings-api-down (D1), flow-log-to-game mouse move (L5). Outcome: kept.

### Round 16 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-not-in-lineup, light-upcoming, light-waiting, light-dnp, light-api-down, dark-empty-past, light-game-hockey, dark-game-basketball, light-game-upcoming, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, dark-search-favorites, light-settings, dark-settings-lists. Flows: Porzingis star → hide (note) → Today falls back to "None of your players played…" → unhide (prefs back to the seed); CBJ@PIT to Goalies, Did not play; Search "ber", "ins"; Settings; Mar 16 dark + reduced motion (0 animations), PIT side header → PIT–COL; BOS–NJD at 320; Jan 17 at 320 and 1280 in dark; one Mobbin query. Overflow: only the intended tint bleed, Rust's log at 320 (accepted) and the round-6 surnames. Browser reset (verified by matchMedia). No stray files. Seen, not counted (settled earlier): cold-load blank, teamless Flagg, Rust's 4 + 1 tiles, no shooting line in Recent games, 48 dp box rows, tight "TOI ›", finals under "Tonight". Considered and dropped: Today's "None of your players played" when the only player is hidden (consistent with hiding); bold zeros in PTS (NBA and Apple News do the same).

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Box at 320, BOS–NJD (`game.box.names`; new reason: same-surname teammates) | Round 6's rule shows Hampus Lindholm as "Lindholm" and Elias Lindholm as "E. Lindholm" in one table. → Never drop the initial when another row in the same team's table shares the surname (let it ellipsize); pure test first ([NBA](https://mobbin.com/screens/ed57a659-fde3-4e08-8288-df56bc0fb488)). |

**Keep:** round 11's "your side's night"; your players first; Other games; the day header system; discipline.

**Controller:** round 16 is clean, so round 17 is a full-set round; if clean, round 18 is the next breakthrough.

**Implementer (opus):** commit `1684b6e` "style(s18): round 16 — keep the initial on box names that share a surname". 80 files / 2050 tests green, token grep empty, no server/shared diff; screenshots pass. `sharedSurnames(players)` in `format.ts`; `boxName(…, shared = false)`; the game page computes shared surnames once per team section across its groups and passes them to `BoxName` (a shared row skips the hidden measure). Not seen live at 320: its background `--serve` was blocked by the permission classifier, so round 17's critic checks BOS–NJD at 320.

**Elements changed:** `game.box.names.shared-surname`. **Tests:** new, red first: 3 (`boxName` keeps the initial with a shared surname; `sharedSurnames` with and without duplicates). None changed. Outcome: kept.

### Round 17 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 48 `light-*.png`. Flows in light: Porzingis star/hide/unhide (prefs back to the seed); Last game → GS–DAL to DAL's Did not play; **BOS–NJD at 320: round 16's fix works live** (both Lindholms keep their initial, "H. Lindhol…", "E. Lindholm"); CBJ@PIT at 412/320 to PIT's goalies and Did not play; Rust at 320; Jan 17 at 320 and 1280; Search "ber" at 320; Settings at 412/320; Mar 16 reduced motion (0 animations), Mar 17 → Next game day; keyboard Tab on Today; a dark switch; one Mobbin query. Overflow: only the intended tint bleed (measured, exactly 8 px), the accepted round-6 surnames and Rust's log at 320. Browser reset. No stray files. Seen, not counted: the items settled earlier (cold-load blank, strip state on step-failed, teamless seed players, Rust's 320 tiles and log lead, "Season" without stats, tight "TOI ›", bare scheduled rows (frozen), the amber switch track, the strip spanning the 600 dp column at 1280).

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | medium | Today day strip, keyboard and screen reader (new: no round touched its focus model) | Measured: all 29 days are separate focusable buttons, so 30 Tab stops come before the first game (TalkBack's swipe likely the same, inferred, not device-checked); tabbing scrolls the strip to Mar 9–15 and leaves the selected day off-screen under a header saying March 23 (re-centring runs only on a date change). → One stop: web `tabIndex={selected ? 0 : -1}` with ArrowLeft/Right calling `onGo` (focus follows); native: other days hidden from accessibility, the selected day `accessibilityRole="adjustable"` with `increment`/`decrement` actions, label "Mon, Mar 23, day"; touch unchanged; re-centre when focus leaves. Check: Tab from the follow chip lands on Mon 23, the next Tab on the first card; ArrowRight loads Tue 24 ([FotMob](https://mobbin.com/screens/7218059e-c194-4c92-a0a4-1294045af4a0), [DAZN](https://mobbin.com/screens/92a09c9b-224f-404e-85c1-79c1e6fea478)). |

No other finding in the light half ("every light screen and state reads finished and consistent").

**Light Keep:** round 11's "your side's night"; your players first; Other games; the day header system; discipline.

**Dark critic** (fresh, after the light one). Looked at all 48 `dark-*.png`. Flows in dark: GS side header hover; Porzingis star/hide/unhide (prefs back to the seed); BOS–NJD at 412/320 (round 16 works: "H. Lindhol…", "E. Lindholm"); CBJ@PIT box through Goalies, Did not play, PIT; Jan 17 at 320; Rust at 320; Search "ber" at 320; Settings at 412/320; Mar 16 reduced motion (0 animations), Latest pill hover; keyboard Tab (focus ring visible on dark rows); console 0 errors/warnings; one Mobbin query ([theScore](https://mobbin.com/screens/d087370b-baac-45f1-8edf-27817fd44e89), [DAZN](https://mobbin.com/screens/c201be8a-81f9-4fea-a217-6d85da18e938), [Apple Sports](https://mobbin.com/screens/ca47e978-21c7-4144-9a16-a10d5dae51e4), [NFL](https://mobbin.com/screens/e75c112e-e02e-48ce-b067-5f0312b06e80): "nothing they do in dark beats what is already here"). Overflow: only the intended tint bleed and the round-6 surnames. Browser reset (matchMedia confirmed). No stray files.

**No major or medium findings** ("dark mode is as finished as light").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish | Box at 320, BOS–NJD (`game.box.names.shared-surname`; new reason: measured) | "H. Lindholm" is 83 dp in an 82 dp lead, so "H. Lindhol…" sits right above a fitting "E. Lindholm". → Take ≤ 2 dp from `fitGap`'s spread or round the lead up to the widest shared name; cheap to skip. |

Seen, not counted (settled, seed or harness): the strong W tag in dark (settled; both judges kept it), the floating pill over a mid-list row (inherent; end padding fixed in round 1), no strip on api-down, the step-failed hover box, teamless Flagg, 48 dp box rows, Rust's 320 tiles and log, "Season" without stats, airy Favorites rows, Rust on PIT@COL in upcoming but not on its game page (different shot prefs).

**Dark Keep:** round 11 in dark; the dark palette's roles; your players first; one shape per state; the discipline.

**Merged:** 0 major, 1 medium (L1), 1 polish (D1). Round 17 is not clean: polish continues with round 18 (critique); round 20 is the next scheduled full set.

**Implementer (opus):** commit `0153620` "style(s18): round 17 — one keyboard and screen-reader stop for the day strip". 80 files / 2058 tests green, token grep empty, no server/shared diff; 96 shots, the strip looks unchanged.
- L1 done (`day-strip.tsx`): web — only the selected day has `tabIndex` 0 (others -1, still clickable buttons with their labels); ArrowLeft/Right step one day (`preventDefault`), focus stays on the selected day; on blur the strip re-centres; `aria-current="date"` kept. Native — other days `aria-hidden` (touch still works), the selected day `accessibilityRole="adjustable"`, label "Mon, Mar 23, day", increment/decrement actions. Bug found and fixed: on web a disabled `<button>` drops focus to `<body>` while the next day loads, so the selected day stays enabled and ignores presses until loaded. Pure `stripStep(date, key)` in `format.ts`.
- Verified with a foreground Playwright script (scratchpad, not the repo): Tab order follow chip → Mon, Mar 23 → first game card; ArrowRight loads Tuesday, March 24 with focus on it, centred; ArrowLeft back; clicking "Mon, Mar 16" still navigates. Limit: two fast ArrowRights move one day (the second arrives while loading).
- D1 skipped: the lead width comes from `leadWidth` with a tuned test table; closing 1 dp needs that table changed or measured names fed back — more than cheap.
- Left for later (implementer; **owner phone check**): TalkBack on the adjustable day (reads as a slider?), swipe up/down stepping, hidden days for touch exploration, a hardware keyboard on Android.

**Elements changed:** `day-strip.focus-model`, `day-strip.keyboard-step`, `day-strip.a11y-adjustable`, `day-strip.recentre-on-blur`.

**Tests:** new, red first: `stripStep` (8). None changed. **Selectors:** none. Outcome: kept.

### Round 18 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-upcoming, light-waiting, light-empty-past, dark-api-down, light-game-hockey, light-game-upcoming, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings. Flows: keyboard on Today (Tab: follow chip → Mon, Mar 23 → first card; ArrowRight loads Mar 24 with focus kept; dark + reduced motion ArrowLeft Mar 16 → Mar 15 "No games", focus kept); Jan 17 PIT (L) → CBJ@PIT → Silovs → star/hide/unhide (prefs back to the seed); Search "ber" at 412, "ins" at 320; Settings at 412/320; Mar 16 at 320 and in dark + reduced motion (0 animations); BOS–NJD at 320; Porzingis at 320; one Mobbin query. Overflow: only the intended tint bleed and accepted items. Browser reset (matchMedia confirmed). No stray files. Seen, not counted: settled, seed or clock items; two fast ArrowRights move one day (round 17's known limit).

**No major or medium findings** ("round 17's keyboard model works as described").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Day strip, web (`day-strip.focus-model`; new reason: round 17 gave only native a role) | On web the one stop is a plain `button` in an unnamed `div`; nothing says arrows step days; `aria-current="date"` on the selected day means "today's date", so a reader announces "current date" on Mar 15. → Web only: container `role="radiogroup"` + `aria-label="Game day"`, each day `role="radio"` with `aria-checked`, labels kept; drop `aria-current="date"` (or keep it only on the device's real today); Tab/arrows unchanged ([FotMob](https://mobbin.com/screens/7218059e-c194-4c92-a0a4-1294045af4a0), [theScore](https://mobbin.com/screens/bc93136f-e9d5-4459-a725-012fe731ae69)). |

**Keep:** round 11's "your side's night"; your players first; Other games; the day header system with round 17's single strip stop; the discipline.

**Controller:** round 18 is clean, so round 19 is a full-set round; if clean, round 20 is the next breakthrough.

**Implementer (opus):** commit `fbc7c07` "style(s18): round 18 — the day strip is a Game day radio group on web". 80 files / 2058 tests green, token grep empty, no server/shared diff; shots pass, the strip looks the same. Web only: the strip `role="radiogroup"` + `aria-label="Game day"`, each day `accessibilityRole="radio"` + `aria-checked`, labels unchanged, `aria-current="date"` dropped; tabIndex, arrows, re-centre on blur and native props unchanged. react-native-web 0.21.4 checked in the installed package (roles passed through, `aria-checked` written incl. false, explicit `tabIndex` wins; a radio renders as a `<div>`: Enter presses, Space doesn't). A foreground check script (scratchpad) passed: one checked radio "Mon, Mar 23" in `radiogroup "Game day"`, no `aria-current`, no day a `button`, Tab order chip → day → first card, arrows step with focus kept, clicking Mar 16 checks it, one tab stop.
- Found, not fixed (out of scope): **round 17 bug** — while a strip day has keyboard focus, clicking another day that was scrolled into view misses: mousedown blurs the focused day, `onBlur={centre}` scrolls the strip back, and the target slides out from under the pointer (seen in its check: Mar 16 at x = −214, heading stayed Mar 23). Suggested: re-centre only when the blur's `relatedTarget` is outside the strip.

**Elements changed:** `day-strip.web-semantics`, `day-strip.focus-model` (dropped `aria-current`).

**Tests:** none. **Selectors:** four `getByRole('button', { name: 'Mon, Mar 16' … })` → `getByRole('radio', …)` (three in today-step-failed, one in today-step-offline): the days are radios now. Outcome: kept.

**Controller:** the round-17 click bug is carried into round 19 as a controller finding (C1, medium: a click that does nothing, for anyone mixing keyboard and mouse on web).

### Round 19 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 48 `light-*.png`. Flows in light: Today keyboard (17 stops: chip → "Mon, Mar 23" radio, checked, focus ring → GS card → Porzingis → Other games → rows → tabs; a click on Fri 20 with the strip focused worked, near the centre, so C1's scrolled case untested); Jan 17 PIT (L) → Silovs → star/hide/unhide (prefs back to the seed); CBJ@PIT through PIT; Oct 16 → Oct 15 with the strip position measured; Search "ber" (320), "ins" (412); Settings 412/320; Mar 16 reduced motion (0 animations); heading list on Today; one Mobbin query. Overflow: only the intended tint bleed and the accepted surnames. Browser reset. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | medium | Today header → strip (`today.eyebrow`, `today.header.local-times-caption`; new reason: the strip's position across days was never measured) | The header's height changes by day, so the sticky strip moves: live Oct 16 (with the time-zone caption) y=118 → Oct 15 y=92 (26 dp); in the shots the day numbers sit at 147 (eyebrow), 127 (none), 153 (caption): up to ~46 dp. The strip moves under the finger between taps. → A fixed-height header: always keep the eyebrow line (blank, aria-hidden, same type and scale when none applies); move "Start times are in your time zone." below the strip (under the last card with a start time, or above Other games). Check: the radiogroup's y is equal on Mar 22, 23, 24, Oct 15, 16 ([theScore](https://mobbin.com/screens/bc93136f-e9d5-4459-a725-012fe731ae69), [FotMob](https://mobbin.com/screens/81517771-4531-4dc4-a1f5-373ee29dff7d), [DAZN](https://mobbin.com/screens/7d2085cd-0867-4232-8043-b4e79c20b65f)). |
| L2 | polish | Today "Other games" (`a11y.heading-levels`; new reason: measured) | "Other games (8)" is a button, not a heading, while its "NBA"/"NHL" subheaders are h2. → Wrap the toggle in an h2 (button inside, label/`aria-expanded`/48 dp kept); league headers h3. |
| L3 | polish | Settings Favorites/Hidden counts | A bare "0" beside cards that say "No favorites yet…"; Countries says "1 selected". → Hide 0; one count form. |
| L4 | polish | Long box scores | The column header and team heading scroll away after ~9 rows. → A sticky header row per team table ("PIT · Skaters") ([NBA](https://mobbin.com/screens/6406c4cb-4349-45c8-82f3-65a9bc0da55b)); cheap to skip if it fights the mask. |

**Light Keep:** round 11's "your side's night"; your players first; Other games; the day header system incl. rounds 17–18's single radio stop; the discipline.

**Dark critic** (fresh, after the light one). Looked at all 48 `dark-*.png`. Flows in dark: GS side header → GS–DAL through both boxes; Porzingis star/hide/unhide (prefs back to the seed); Search "ber" 412, "ins" 320; Settings 412/320; Jan 17, CBJ@PIT and Rust at 320; Mar 16 reduced motion (0 animations); keyboard Tab/Shift+Tab (focus ring visible in dark); one Mobbin query. Overflow: only the intended tint bleed and accepted items. Browser reset. No stray files. Agrees with L1–L4 in dark (counted once).

**No major or medium findings in the dark half.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | (extends L1) | Today header in every state | Day numbers at y≈293 (eyebrow), 253 (none), 305 (caption), 237 (nothing-followed: no chip row either). → With L1, also keep the chip row's height when nothing is followed (a muted "Not following anyone" chip linking to Settings, or a strut). |
| D2 | polish | Player facts, override (`player.facts`; new reason: wording) | "Nationality / United States  override": "override" is the pipeline's word; a fan can't tell why "Born: Cameroon" sits beside it. → Label the cell "Plays for" (or "National team"), drop the tag; shown whenever it differs, as now ([FotMob](https://mobbin.com/screens/42133af5-3384-467d-8641-b2215be0e3f6)). |

**Dark Keep:** round 11 in dark; the dark palette's roles; your players first; Other games; the discipline.

**Merged:** 0 major, 2 medium (L1 with D1; C1, the controller-carried strip click), 4 polish (L2–L4, D2). Round 19 is not clean; round 20 (the fifth since round 15) is a full set.

**Implementer (opus; stopped once by the 5-hour limit mid-edit, resumed):** commit `985ca22` "style(s18): round 19 — Today's header holds one height; strip clicks work under keyboard focus". 80 files / 2058 tests green, token grep empty, no server/shared diff; shots pass; a foreground check script (scratchpad) passed every check.
- L1 + D1 done: the eyebrow line is always there (blank, same type, aria-hidden when none applies); nothing followed → a "Not following anyone" chip linking to Settings; "Start times are in your time zone." moved below the strip (under your cards, above Other games). Measured radiogroup y at 412: Mar 22, 23, 24, Oct 15, Oct 16 and nothing-followed all **112**.
- C1 done: the strip re-centres on blur only when focus leaves the strip (or goes nowhere). Check: focus Mon 23, ArrowRight, ArrowLeft, scroll Fri 13 into view (x −382 → 178), a real click loads Friday, March 13 checked; tabbing out still re-centres (x 178).
- L2 done (web): the Other games toggle inside an h2, NBA/NHL h3 (outline H1 date → H2 "Other games (8)" → H3 NBA/NHL; `aria-expanded` kept). L3 done: Favorites/Hidden show no count when empty, else "N player(s)"; Countries hides "0 selected". D2 done: `factCells` labels the cell "National team" with no "override" tag (the unused `tag` field removed).
- L4 skipped: a sticky header per box table would fight the mask and the measured columns.
- Left for later (implementer): TalkBack on the "Not following anyone" chip (**owner phone check**); at large font scales the day title can wrap and move the strip (only scale 1 measured); ~20 dp of blank eyebrow space on days without one (the cost of a fixed height).

**Elements changed:** `today.header.fixed-height`, `today.eyebrow`, `today.header.follow-chips.empty`, `today.header.local-times-caption`, `day-strip.recentre-on-blur`, `today.other-games.heading`, `settings.list-counts`, `player.facts.plays-for`.

**Tests changed:** `player-page.test.ts` — the two Nationality `factCells` cases expect `{ label: 'National team', value: 'Latvia' }` without a tag (deliberate rewording; seen red first, failing only on the label). **Selectors:** player-override waits for "National team". Outcome: kept.

### Round 20 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 48 `light-*.png`. Flows in light: GS side header → GS–DAL → K. Porzingis box row → star/hide/unhide (prefs back to the seed); Search "ber" 412, "ins" 320; Settings 412/320; Jan 17 and CBJ@PIT at 320; Rust at 320; Mar 16 reduced motion (0 animations); Oct 16 caption x measured; keyboard on Today (chip → "Mon, Mar 23" radio; ArrowRight loads Mar 24, focus kept, radiogroup still y=112; Tab → first card, Enter → game, next Tab "Go back"); Search hint measured; one Mobbin query. Overflow: only the intended tint bleed and accepted items. Browser reset. No stray files.

**No major or medium findings** ("the light set reads finished and consistent").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | polish | Today time-zone caption (`today.header.local-times-caption`; new reason: round 19's move put it on a third left edge) | x=12 (the card edge); every other loose text line is at 16. → Inset like Search's hint (gutter + `space.xs`). |
| L2 | polish | Today nothing followed (`today.header.follow-chips.empty`; new reason: duplicates the card) | The "Not following anyone ›" chip sits ~60 dp above a card saying the same with "Open Settings". → Keep the chip; card copy benefit-first: "Pick a country or star a player to see their lines here each morning", button "Choose countries" ([Apple News](https://mobbin.com/screens/3b70b523-f045-4387-98c8-3d89b3173c7d)). |
| L3 | polish | Player facts with a national team (`player.facts`; new reason: layout) | "Yaounde, Cameroon" fills row 1, "National team" wraps alone: a 2×2 grid with an empty quarter. → Age | Born, then National team full width (or before Born); cheap to skip. |
| L4 | polish | Web page titles | `document.title` is "Our Players" on game and player pages (left for later in round 3). → "CBJ 4–3 PIT · Our Players", "Elvis Merzlikins · Our Players" via `Stack.Screen` `title`, `headerTitle` still empty. |

**Light Keep:** round 11's "your side's night"; your players first; Other games; the day header system (fixed height, y=112); the discipline.

**Dark critic** (fresh, after the light one). Looked at all 48 `dark-*.png`. Flows in dark: GS side header → GS–DAL through both boxes and Did not play groups (hovered row tints both halves); Flagg star/hide/unhide (prefs back to the seed); Rust; CBJ@PIT through Goalies, Did not play, PIT; Mar 16 reduced motion (0 animations) → Mar 17; Search "ber" 412, "ins" 320; Settings 412/320; Jan 17, BOS–NJD, Merzlikins at 320; console clean; one Mobbin query (theScore, DAZN, Apple Sports, NBA, Fixtured in dark: "nothing they do in dark beats what's here"). Overflow: only the intended tint bleed and accepted surnames. Browser reset. No stray files. L1–L4 apply to dark too.

**No major or medium findings** ("dark mode reads as finished and as good as light").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish | UI copy, both schemes | Straight quotes and apostrophes everywhere (`Can't`, `You're`, `"zzzz"`) in an app that sets en dashes and minus signs. → ’ and “ ” in display strings (`lib/errors.ts`, `lib/day-message.ts`, `search.tsx`, `settings.tsx`), tests that pin them updated; cheap to skip. |

**Dark Keep:** the dark palette roles; round 11's "your side's night"; your players first; the day header system; the discipline.

**Merged:** 0 major, 0 medium, 5 polish (L1–L4, D1). **Round 20 is clean**; round 21 is a full set; if it's clean too, polishing has converged and round 22 is the next breakthrough.

**Implementer (opus):** commit `d2f239c` "style(s18): round 20 — web tab titles, benefit-first nothing-followed copy, curly quotes". 80 files / 2058 tests green, token grep empty, no server/shared diff; shots pass with the same file names.
- L1 done: the caption at x=16 (`paddingHorizontal: space.xs`). L2 done: the card reads "Pick a country or star a player to see their lines here each morning." with "Choose countries" (still to Settings). L3 skipped: moving "National team" before Born would break Born's fixed x across players; it already takes a full row.
- L4 done: Expo Router 58's forked NavigationContainer has no document-title support, so `title` never reached the web tab; game and player pages set it with `<Head><title>` from `expo-router/head` (part of expo-router, no new library; nothing on Android): "CBJ 4 – 3 PIT · Our Players", "Elvis Merzlikins · Our Players", "Our Players" while loading or on error; `(tabs)/_layout.tsx` sets "Our Players" back. Visible header titles stay empty.
- D1 done: ’ and “ ” in `lib/errors.ts`, `lib/day-message.ts`, `search.tsx`, `settings.tsx`; "DNP — Coach's decision" unchanged (API data).
- Left for later (implementer): the install page has no title of its own (shows "Our Players"); L3; the DNP reason's straight apostrophe (data).

**Elements changed:** `today.header.local-times-caption`, `today.nothing-followed.copy`, `today.nothing-followed.action`, `web.page-title`, `copy.typography`.

**Tests changed** (deliberate text, seen failing only on the old strings first): `day-message.test.ts` (nothing-followed text), `errors.test.ts` and `timeout-fetch.test.ts` ("Can’t reach the server…"), `today-queries.test.ts` (six banner strings). **Selectors:** the pinned "Can't"/"Couldn't"/"You're"/"player's"/`“zzzz”`/nothing-followed waits follow the new strings; new `titled()` checks in flow-deep-link and flow-game-to-player test L4 end to end. Outcome: kept.

### Round 21 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 48 `light-*.png`. Flows in light: Porzingis star/hide (notice, Hidden pill, star disabled)/unhide; Last game → GS–DAL to the end of both boxes; keyboard on Jan 17 (chip → "Sat, Jan 17" radio at y=112; ArrowRight → Jan 18, focus kept; "No games" offers Previous/Next); Search "ber" 412, "ins" 320; Settings 412/320; Merzlikins 412/320; CBJ@PIT and Mar 16 at 320; Mar 16 reduced motion (0 animations); Mar 16 at 1280; one Mobbin query (nothing there beats this). Web titles correct. Overflow: only the intended tint bleed and the accepted round-6 surnames. Browser reset, prefs back to the seed. No stray files. Round 20's changes work as described.

**No major or medium findings** ("every light screen and state reads finished and consistent").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | polish | Shooting line and box FG/3PT/FT | Made–attempted pairs use a hyphen ("FG 7-17") while the app sets en dashes elsewhere. → U+2013 in the display layer only (labels "7 of 17"); cheap to skip (the NBA's own apps use a hyphen). |
| L2 | polish | Settings Countries on error | The search field stays live above "Can’t reach the server"; the lone LVA fallback row sits in a two-line slot with ~28 dp slack. → Disable the field while countries are in error; one-line 48 dp fallback rows without counts; cheap to skip. |

Seen, not counted: settled items (blank eyebrow line, finals under "Tonight"/"Tomorrow", teamless Flagg, shot prefs, no strip on api-down, tight "TOI ›", the strong W tag, round-6 surnames), and desktop-only spacing at 1280 (Other games rows pack left; hockey and basketball tiles on different x).

**Light Keep:** round 11's "your side's night"; your players first; Other games; the day header system; the discipline.

**Dark critic** (fresh, after the light one). Looked at all 48 `dark-*.png`. Flows in dark: GS side header hover → GS–DAL to DAL's Did not play; Merzlikins deep link star/hide/unhide, Back to Today (prefs back to the seed); Mar 16 reduced motion (0 animations, 0 transitions); CBJ@PIT through Goalies and Did not play to PIT; Search "ber" at 320; Settings 412/320 with "Show all 10 countries"; one Mobbin query ([theScore](https://mobbin.com/screens/a9626c05-7c71-4e83-bd7e-23ed09288a3c), [NBA](https://mobbin.com/screens/f38470ec-8fae-46c0-ac27-89bde58b0f3e), [MLS](https://mobbin.com/screens/ab95dffc-2274-4cb5-953b-0aeef280a253): nothing to copy). Overflow: only the intended tint bleed and accepted items. Browser reset. No stray files. Round 20's changes look right in dark.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish | Settings Countries after "Show all N countries" | Expanding is one-way and stays open across visits (tabs stay mounted); with 20–40 countries in production it pushes the lists ~1–2 screens down. → "Show fewer" (`chevron-up`) while expanded, or collapse on blur; cheap to skip. |

**Dark Keep:** round 11 in dark; the dark palette roles; your players first; the day header system; the discipline.

**Merged:** 0 major, 0 medium, 3 polish (L1, L2, D1). **Round 21 is clean, and so was round 20, both full sets: polishing has converged again.** Round 21's implementer does the polish it judges worth doing; then round 22 is the next breakthrough.

**Implementer (opus):** commit `095e9cb` "style(s18): round 21 — en-dash shooting pairs, countries search off while down, Show fewer toggle". 80 files / 2058 tests green, token grep empty, no server/shared diff; shots pass.
- L1 done: one `pair()` in `lib/stat-table.ts` for box columns and `shootingLine` ("7–17"); labels unchanged; shared's `lineText` second string keeps its hyphen (shared off-limits; not displayed).
- L2 half: the Countries search field is disabled while countries are in error with no data (`SearchField` `disabled`: `editable={false}`, `aria-disabled`, `textDisabled`; Clear stays live). Skipped the row-height part: the fallback row already is one-line 48 dp; the space was the box's bottom padding.
- D1 done: "Show all N countries" ⇄ "Show fewer countries" (`LinkRow` `expanded` sets `aria-expanded` and turns the chevron down/up; other link rows keep `chevron-forward`); hidden while searching.
- Extra: "No country matches “…”" got the curly quotes round 20 missed.

**Elements changed:** `text.made-attempted-dash`, `settings.countries.search-disabled-on-error`, `settings.countries.show-fewer`, `settings.countries.show-all.chevron`, `copy.typography`.

**Tests changed:** `stat-table.test.ts` five pinned pairs expect the en dash (seen failing on the dash alone first). **Selectors:** game-basketball waits for "7–17". **New shot** `settings-show-fewer` (the expanded state). Outcome: kept.

### Round 22 — breakthrough, lens "the busiest night"

**Before set:** HEAD `095e9cb` (round 21's polish, committed before these shots), 28 key shots in `.superpowers/s18-staging/round-22/before/`. The full set is now 98 images (49 per scheme).

**Critic** (fresh, breakthrough). Looked at light/dark night-busy, light-night-mixed, light-today, light-dnp, light-upcoming; live Mar 16, 23, 24 and Mar 28 (a seeded Saturday: 3 side cards, 4 waiting players, 12 Other games), Mar 23 at 320; sampled every March day via `/v1/days` (read-only, in the browser); two Mobbin queries. Measured: an Other games row is 48 dp with content ending at x=221 and "Final" at ~351 (38% of every row empty); Mar 23's 9 games take 440 dp (a ~24-game Saturday ~1,180 dp, ~1.4 screens). Overflow: only the accepted tint bleed. Browser reset. No stray files.

**Proposal (major): Other games as a two-column scoreboard grid** (`today.other-games.row`, last changed in round 3; new reason: it doesn't scale with the number of games). Each game a tile, away over home: a 3–4 dp team stripe, abbreviation left, score right-aligned tabular; winner ink semibold, loser `textMuted` regular; `body` size; ~64 dp, whole tile pressable, label unchanged, reading order row by row. Two per row in the existing card with hairlines; an odd last cell stays empty; a one-game group gets a full-width tile. Status only where it adds something: a muted group label "NBA · Final" when all ended plainly Final (one-league night: "Final"), a per-tile status line only for Final/OT, Final/SO, start time, Live, Postponed (a row keeps the space if either tile has one). The h2 toggle stays. One column at 320 or large font scales (half the inner width vs stripe + "UTAH" + "143" + padding at the current scale). Pure `scoreGrid(groups, columns)`, test first; no new data or tokens. Why: ~32 dp per game instead of 49 (Mar 23 440 → ~340 dp; a 24-game night ~1,180 → ~790), half the rows, stacked scores read top to bottom like every scores app ([Fixtured](https://mobbin.com/screens/d1a52420-563f-4a13-8b8e-581111e74c10), [X / NFL](https://mobbin.com/screens/073b2c02-89c5-4c75-a5f0-60d1267b88e5), [DAZN](https://mobbin.com/screens/92a09c9b-224f-404e-85c1-79c1e6fea478)), "Final" once per league, your side cards stay the only full-width blocks. Checks: today shows the GS card and all 9 Other games above the tab bar with ≥ 80 dp to spare (card ≤ 350 dp); scores and stripes align per column; night-busy shows more of the PIT card; squint test; overflow only the tint bleed, one-column fallback at 320/1.3; labels, row-by-row tab order, ≥ 48 dp tiles; upcoming shows a one-game full-width tile with "Sat 05:00". Risks it named: a judge may find stacked tiles busier or see two score styles on one screen; if every tile keeps a status line, the saving shrinks to ~15% and the change probably isn't worth it.

Considered and not picked: played sides first with a compact "Didn't play / Waiting" list (no key shot shows it); a shorter header; a digest of every player.

**Implementer (opus):** commit `1f2778c` "style(s18): round 22 — Other games as a two-column scoreboard grid (breakthrough)". 81 files / 2069 tests green, token grep empty, no server/shared diff; shots pass, file names unchanged.
- Built: tiles (away over home; stripe, abbreviation, right-aligned tabular score; winner `bodyStrong` ink, loser `body` muted; whole tile pressable with the press tint, `radius.control`, 58 dp; label unchanged "NBA, ORL 112 – 124 ATL, Final, open game"); two per row with row hairlines and a short column divider, an odd last cell empty; a one-game group gets one wide tile (teams in the left column's width so scores align, status right). "Final" once per group ("NBA · Final" as an h3; one-league night "Final", skipped by screen readers since every tile label says Final); per-tile status only for Final/OT, Final/SO, start time, Live, Postponed (a row keeps the space); a group with no regulation final shows just the league; a group not all final keeps every status. One column when half the inner width can't hold padding + stripe + "UTAH" + "143" + `space.lg` at the current scale (120 dp at scale 1). Toggle, count, fade and reading order (row by row) unchanged. `scoreGrid(groups, columns, locale?, timeZone?)` in `lib/score-grid.ts`, test first. `Matchup` replaced by a small `TeamLine`; `layout.scoreSlot` → 30 (only the fit measure uses it).
- Measured (foreground script): at 412 on Mar 23 the card is **330 dp** (was ~440; target ≤ 350), **118 dp** to spare above the tab bar (target ≥ 80); each column has one score right edge and one abbreviation left edge; at 320 two columns fit (140 dp tiles); at 246 (320 at 1.3 zoom) one column; no overflow.
- Changed from the proposal: two columns at 320 at scale 1 (one column at 320/1.3, ~1.9 at 412, or below ~250 dp); "Final" leaves the caption when no game in the group ended in regulation; tiles 58 dp not ~64.
- Left for later (implementer): the native `fontScale` fallback unrun on a phone; wide desktop tiles (~280 dp) leave space between abbreviation and score; night-busy's lone NHL tile puts "Final/OT" far right.

**Elements changed:** `today.other-games.grid`, `today.other-games.tile`, `today.other-games.tile.wide`, `today.other-games.status-label`, `today.other-games.group-caption`, `today.other-games.one-column-fallback`, `today.other-games.row` (replaced), `tokens.layout.scoreSlot`.

**Tests:** new: `score-grid.test.ts` (11; two of its own expectations fixed before green: a Riga start past midnight carries its weekday; a lone-game group has one tile). None changed. **Selectors:** none.

**Blind judging.** After set: fresh `pnpm screenshots` at `1f2778c`. Judge 1 (pair 1): **B** — density (9–10 games in about half the height, the player card stays the focal point), right-aligned score columns, status once per group, the scoreboard idiom; the loser handled OT/odd counts and the "@" of scheduled games more cleanly and reads plainly top to bottom. Judge 2 (pair 2): **A** (narrowly) — density (all games above the fold on today/dnp/empty-past, where the list ran under the tab bar), "Final" once, score columns, a real scoreboard identity; the loser handled exceptions and odd counts better, matched the card header's "away @ home" form, one line per game. **Coin flip (read after both verdicts): `before-is-A`** → pair 1 B = after, pair 2 A = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

Both judges named the grid's rough edges: an OT/SO status on a third line making its row taller, a lone tile's status floating far right, orphan half-empty last rows, scheduled tiles without "@". Polish rounds follow.

### Round 23 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, light/dark night-busy, light-dnp, light-waiting, light/dark upcoming, light-empty-past, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings. Flows: Mar 28 (12 NHL Other games) every tile measured, hover, SEA–BUF and back (scroll kept); Mar 16 dark + reduced motion (0 animations); hockey game → Merzlikins star/hide/unhide; Search "ber" 412, "ins" 320; Settings 412/320; Rust at 320; Mar 28 grid at 320 (two columns hold); `/v1/days` Mar 25–27, Oct 15, 17 checked read-only (the seed has no day with several scheduled games); one Mobbin query. Overflow: Today clean; the rest accepted items. Browser reset; it removed the `prefs` key its taps created (localStorage empty again, as found). No stray files. Not counted: orphan last rows (normal for a grid, Apple Sports does it), scheduled tiles without "@" (stacking is the convention; "@" would break the home column), settled items.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Other games OT/SO tiles (`today.other-games.status-label`; new reason: measured, and it breaks the app's own OT style) | Tiles 58 dp, a row with a Final/SO tile 78 dp (2 of 6 rows on Mar 28; GS–DAL on empty-past) because the status takes a third line; elsewhere the app writes "137–131 OT". → Just "OT"/"SO" (`meta`, `textMuted`) inside the tile, vertically centred across the two lines, right-aligned against the score column in the gap; 58 dp every tile; label keeps "Final/OT"; the third line only as a fallback for a status that can't fit. Check: every Mar 28 tile and GS–DAL on empty-past 58 dp. |
| 2 | medium | "Tonight"/"Tomorrow" scheduled tiles (`today.other-games.tile`; new reason: a state no shot covers) | Every scheduled tile gets a third-line start time: a night of upcoming games would be all 78 dp tiles with an empty score column ([Apple Sports](https://mobbin.com/screens/0ed0318d-b2b3-4d5a-9073-50694893dcd2), [FotMob](https://mobbin.com/screens/68103f32-f478-475f-a76d-0946917d7a97) put the time where the score goes). → Start time in the score position (right-aligned, vertically centred, `textMuted`, tabular), 58 dp; if the weekday is too wide at 320, "NHL · Sat" in the caption and "05:00" in the tile. Add a shot with several scheduled games. |
| 3 | polish | Lone game in a group (`today.other-games.tile.wide`; new reason: the judges' "floating status", measured ~185 dp from its score) | → Retire `wide`: a lone game is an ordinary left-column tile followed by the empty cell. |

**Keep:** round 22's grid; round 11's "your side's night"; the day header system; dark mode roles; the discipline.

**Controller ruling:** the scheduled-night shot uses a Playwright route mock in `apps/mobile/scripts/screenshots.ts` (a `/v1/days/<date>` response valid against the shared contract), not a seed change: `apps/server` must not change. It's a new shot name, so no before/after pair changes.

**Implementer (opus; stopped once by the weekly limit before any edit, resumed after the reset):** commit `301878a` "style(s18): round 23 — OT/SO and start times inside 58 dp tiles, no wide tile". 81 files / 2070 tests green, token grep empty, no server/shared diff; 100 shots, existing names unchanged.
- 1 done: "OT"/"SO" (`meta`, `textMuted`) vertically centred between the names and scores, against the score column; label keeps "Final/OT". Measured: all 12 Mar 28 tiles 58 dp at 412, 320 and 246; empty-past's GS–DAL 58 dp at 412 and 320.
- 2 done: the start time in the score position (right-aligned, centred, `textMuted`, tabular, `maxWidth: room`, wraps at its weekday if needed; "Thu 01:00" 57 dp fits on one line at 412 and 320); Postponed/Cancelled there too. Scheduled tiles 58 dp at 412 and 246; at 320 "Postponed" needs 66 dp with 65.5 free, so it falls back to a third line (78 dp; rare).
- 3 done: no wide tile; a lone game is a left-column tile beside an empty cell (night-busy's BOS–NJD scores line up with the NBA tiles).
- Flagged: an all-finals group says "Final" in its caption again even when no game ended in regulation ("NHL · Final" over a lone OT game), since the tile now says only "OT". A status too wide for its slot falls back to a third line; tokens `layout.markSlot` 30 ("Final") and `layout.statusSlot` 66 ("Postponed"), measured in Instrument Sans 13 px. `TeamLine` is the stripe and abbreviation only; new `TeamScore`.
- Left for later (implementer): a 12-hour clock ("12:30 AM", ~58 dp) could crowd a tile near the one-column threshold (`shortcut:` comment); the native `fontScale` fallback unchecked on a phone; the OT mark's position judged from shots only.

**Elements changed:** `today.other-games.status-mark`, `today.other-games.tile.scheduled`, `today.other-games.status-label` (now only a third-line fallback), `today.other-games.group-caption`, `today.other-games.tile`, `today.other-games.tile.wide` (retired), `tokens.layout.markSlot`, `tokens.layout.statusSlot`.

**Tests changed** (`score-grid.test.ts`, seen failing first): three `wide` assertions removed (field retired; the one-game group expects `[[id, null]]`); "Final once in caption" expects four entries (lone game + empty cell); the OT/SO cases expect "OT"/"SO"; "leaves Final out…" became "says Final in the caption when every game went past regulation"; new: an OT final in a mixed group shows "OT". **New shot** `scheduled-night`: `page.route` on `/v1/days/2026-03-25` fetches the real response and swaps in 10 games (GS @ SAC with Porziņģis upcoming, 8 scheduled Other games, 1 Postponed); both the real and the mocked body are parsed with the shared `dayResponseSchema`. Outcome: kept.

### Round 24 — critique

**Critic** (fresh, critique). Looked at: light/dark scheduled-night, light/dark today, light-night-mixed, dark-night-busy, light-dnp, light-upcoming, light-waiting, light-empty-past, dark-api-down, light-game-hockey, light-game-upcoming, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings. Flows: Mar 23 GS card → GS–DAL → Porzingis star/hide ("None of your players played")/unhide; Mar 28 at 412 and 320 (SO tiles 58 dp, two columns hold); Oct 16 at 412, 360, 320 (live browser en-US, 12-hour clock); Mar 16 dark + reduced motion (0 animations, 0 transitions); Search "ber" and Settings at 320; game and player pages at 412/320; one Mobbin query. Overflow: only accepted items. Browser reset; the `prefs` key its taps created removed. No stray files. Seen, not counted: settled or deliberate items, and "Thu" repeated on 8 of 9 scheduled-night tiles (honest: one game is on Wednesday locally).

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Scheduled tile, 12-hour locale at 320 (`today.other-games.tile.scheduled`; new reason: measured live, breaks round 23's intended wrap) | Live en-US Oct 16 at 320: "Sat 5:00" / "AM" — `clockTime` returns "5:00 AM" with a plain space, so the break falls before "AM". → In `startTime`, U+00A0 inside the time, a normal space after the weekday ("Sat" / "5:00 AM" when forced); test that `en-US` output has no breakable space inside the time ([X / NFL](https://mobbin.com/screens/ab9e17d1-af63-41eb-b8e2-84547b2fa911)). |

**Keep:** round 22's grid with round 23's fixes (time where the score goes, like [Apple Sports](https://mobbin.com/screens/6e38370d-dd88-40f6-a066-6aa6cd4b0931), [DAZN](https://mobbin.com/screens/e739f2c9-0d25-410f-afa1-330e5df558f0)); round 11's cards; the day header system; the dark palette roles; the discipline.

**Controller:** round 24 is clean, so round 25 is a full set (also the fifth since 20); if clean, round 26 is the next breakthrough.

**Implementer (opus):** commit `08796ca` "style(s18): round 24 — no-break spaces inside the start time". 81 files / 2071 tests green, token grep empty, no server/shared diff; shots pass. `clockTime` (only caller `startTime`) turns the locale's plain spaces into U+00A0 (en-US, ko, hi, es-US, fil have one; U+202F already doesn't break); the space after the weekday stays breakable. Not checked live at 320 in en-US.

**Elements changed:** `text.time-nbsp`. **Tests:** new, red first: "startTime > only the space after the weekday can break" (en-US). None changed. **Selectors:** none (the seed uses 24-hour Riga times). Outcome: kept.

### Round 25 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 50 `light-*.png`. Flows in light: Mar 23 TOR–UTAH tile → game → back; Porzingis star/hide (notice, pill, disabled star)/unhide; Last game → GS–DAL to the end of DAL's Did not play; Mar 28 cold load and 12-game grid; keyboard (Tab to the "Sat, Mar 28" radio, ArrowRight → Mar 29 with focus kept); dark + reduced motion (0 animations); Search "ber" (clears on tab switch, intended per the code comment); Settings 412/320; Jan 17, BOS–NJD, Rust at 320; one Mobbin query (nothing better). Overflow: only accepted items. Browser reset; the `prefs` key its taps created removed. No stray files. Rounds 23–24's tile changes look right in every light shot that has them.

**No major or medium findings** ("every light screen and state reads as finished and consistent").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | polish (harness) | light-settings-undo | The pointer stays on the row after "Remove", so its hover tint looks like a designed "removed" panel. → `page.mouse.move(0, 0)` after the Undo wait (as round 15 did for flow-log-to-game). |
| L2 | polish | Tab titles: Today vs Search/Settings | Today's fixed eyebrow line puts its title ~20 dp lower than "Search"/"Settings", so the title jumps on tab switch. → An eyebrow-height strut on Search and Settings, or accept it; cheap to skip. |

**Light Keep:** round 22's grid with round 23's fixes; round 11's "your side's night"; your players first; the day header system; the discipline.

**Dark critic** (fresh, after the light one). Looked at all 50 `dark-*.png`. Flows in dark: TOR–UTAH tile hover → game (title right; "No box score yet." from the seed); CBJ@PIT through Goalies and Did not play to PIT; Merzlikins star/hide/unhide; Search "ber"; Settings 412/320; Mar 28, BOS–NJD, Rust at 320; Mar 16 reduced motion (0 animations) → Mar 17 "No games"; one Mobbin query ([DAZN](https://mobbin.com/screens/b312587d-28c7-4248-befb-4753096f1603), [Apple Sports](https://mobbin.com/screens/df62e2f0-6d75-4f29-8063-96de6bea5e5f), [NBA](https://mobbin.com/screens/d82cfc84-982d-4555-a0f9-d9c16c0ebaec), [Fixtured](https://mobbin.com/screens/f4fd1320-14b4-489b-9fd5-5261bb88ac63): none handles dark better). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. L1 seen in dark too (counted once).

**No major or medium findings** ("dark mode looks as finished as light").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish | "+/-" labels (`text.minus-sign`; new reason: round 15 fixed only the values) | Values use "−", every "+/-" label a hyphen; visible as two strokes in box headers. → "+/−" in label strings only; screen reader "plus/minus"; cheap to skip. |
| D2 | polish | Settings, all countries expanded | Rows lead with the code but sort by name ("RUS, SWE, CHE, USA"). → Sort the expanded list by code, or lead with the name; cheap to skip. |

**Dark Keep:** round 22's grid with round 23's fixes; round 11's per-side cards; the dark palette's roles; the day header system; the discipline.

**Merged:** 0 major, 0 medium, 4 polish (L1, L2, D1, D2). **Round 25 is clean, and so was round 24 (round 25 a full set): polishing has converged for the third time.** Round 25's implementer does the polish it judges worth doing; round 26 is the next breakthrough.

**Implementer (opus):** commit `0a8b05c` "style(s18): round 25 — +/− labels, countries by code, undo shot off hover". 81 files / 2071 tests green, token grep empty, no server/shared diff; shots pass.
- L1 done (harness): `settings-undo` moves the mouse away after the Undo wait. L2 skipped: a strut would leave ~20 dp of blank space above "Search"/"Settings", worse than the jump (the App Store's Today tab has the same eyebrow-only offset).
- D1 done: `PLUS_MINUS = '+/−'` in `format.ts`, used by the box and today columns and the season grid; fits the 34 dp column. Box headers are aria-hidden; season-grid tiles read their visible text ("+/−").
- D2 done (test first): `countryRows` sorts unselected countries by the code each row starts with (CHE before CIV); selected first, also in code order; the short list and search results follow. **Owner note:** this changes the order the owner chose at S17's phone check (ticked first, then alphabetical by English name; PROGRESS "Revisit for v2"). Allowed under D-074, but flagged for the owner's review at the end.

**Elements changed:** `text.plus-minus-label`, `settings.countries.order`, `harness.settings-undo.pointer`.

**Tests changed:** `stat-table.test.ts` (3) and `player-page.test.ts` (1) pin "+/−"; `countries.test.ts`: "…then the rest by code" (unsorted selected input, result CAN, CHE, CIV), search `sw` → `['CHE','SWE']`, the tie-break uses SWE/FIN/CHE → `['CHE','FIN']` (seen failing with the old order first). Outcome: kept.

### Round 26 — breakthrough, lens "the player page through a fan's eyes"

**Before set:** HEAD `0a8b05c` (round 25's polish, committed before these shots), 28 key shots in `.superpowers/s18-staging/round-26/before/`.

**Critic** (fresh, breakthrough). Looked at light/dark player-skater, light/dark player-basketball, light-player-goalie; read the contract (`responses.ts`) and the player page; Rust and Flagg at 412 and 320; each seeded player's `/v1/players/<id>` read-only (Rust 2 log games + skater totals, Flagg 1 + basketball totals, Merzlikins 1 + goalie totals, Porzingis 2 and no season, Embiid nothing); overflow only the accepted bleed; one Mobbin query. Browser reset. No stray files. Why not a form chart: 1–2 log games per player in the seed would show 1–2 points.

**Proposal (major): "last game against his normal".** The Last game card's tiles become four comparison rows (label in a ~40 dp slot; the value 22 bold tabular in ~56 dp; a flexible ~8 dp `fill` track with `radius.control`; his season per-game average `meta` muted in ~48 dp; a muted "2025–26 avg" header). The bar = min(value ÷ (2 × average), 1), so his average sits at the midpoint, marked by a 2 dp `text` tick on every track (one vertical "his normal" line); ink when at or above average, `textMuted` when below (GA: lower is better). Rows: basketball PTS, REB, AST, MIN (+ the shooting line); skater G, A, SOG, TOI (+ a muted "+/− +1" line); goalie SV, GA, SV% (+ "DEC W · TOI 65:00"). The season entry matching the game's `seasonType`; today's tiles kept when there is none, GP is 0 or the game is a DNP. One labelled element per row ("Points 32, season average 21.0, above average"), bars aria-hidden; the bar drops to its own line when it would be < ~48 dp. Pure `normalRows(entry, seasonEntry)`, test first (Flagg PTS .76 better, REB .30 worse, AST 1 better; Rust G 1 better, TOI worse; Merzlikins GA better; edge cases). No new colours; 3:1 checks for `text`/`textMuted` on `fill`/`surface`. Today and the game page keep their tiles; Season and Recent games unchanged. Why: answers "was last night good *for him*" before any number is read, no mental division, fills the page's empty lower half ([FotMob](https://mobbin.com/screens/6ef1353d-b8f7-4d0c-bc30-92750e87464b), [The Outsiders](https://mobbin.com/screens/ee550909-e4d5-4508-83ec-8275853dbff9), [Hevy](https://mobbin.com/screens/0f91d578-7a46-466f-897c-08a505b17507)). Shows in 4 of 28 judged images (player-skater, player-basketball, light and dark). Risks it named: only 4 judged images change; the Last game no longer mirrors Today's tiles; a single goal fills the G track (2.5× his average).

**Implementer (opus):** commit `e208c5f` "style(s18): round 26 — last game against his normal (breakthrough)". 81 files / 2109 tests (the controller re-ran the full suite on the commit: green), token grep empty, no server/shared diff; shots pass.
- Built (`components/normal-rows.tsx`): per stat a muted label (40 dp), the value in `stat` (60 dp), a flexible 8 dp `fill` track with the bar, his average `meta` muted right-aligned (48 dp); columns scale with the font; a muted "2025–26 avg" header ("Playoffs avg" for a playoff game). Bar = min(value ÷ (2 × average), 1); a 2 dp `text` tick at the middle poking 4 dp above and below; ink at/above average, `textMuted` below (GA lower is better). Rows: basketball PTS/REB/AST/MIN + shooting line; skater G/A/SOG/TOI + "+/− +1"; goalie SV/GA/SV% + "DEC W · TOI 65:00" (`DotLine`). Tiles kept for a DNP, no matching season entry, another kind or GP 0 (Porziņģis keeps tiles). Each row one stop ("Points 32, season average 21.0, above average"); bars and header aria-hidden; the note line one stop with a spelled-out label; the header keeps its open-game button and 48 dp; only the header opens the game (rows can't sit inside a labelled button and stay their own stops). Bar drops to its own line when `normalTrack(width, fontScale)` < 48 dp (seen at a 260 px window).
- Choices: values compared with the displayed average ("21" vs "21.0" is at average); goalie GA average = GAA (matches the Season card), SV per game; SV% bar runs linearly from his average (middle) to 1.000 (the plain ratio would always sit at ~0.5), left out without a save percentage; average 0: any value above fills, 0 sits at the middle.
- Measured (foreground script): ticks on one x (412: x 236.0, 320: x 190.0, spread 0.00 across Rust, Flagg, Merzlikins, light and dark); track 184 dp at 412, 92 at 320; player-skater ends at 884 dp; no new overflow. Averages: Rust 0.40, 0.50, 2.5, 19:57; Flagg 21.0, 6.7, 4.5, 33.5; Merzlikins 23.9, 3.40, .883.
- Left for later (implementer): the tick blends into an ink bar where they overlap; the goalie's SA is no longer its own number; a real large-font check on Android.

**Elements changed:** `player.last-game.normal-rows` (new), `player.last-game.tiles` (fallback only), `player.last-game.note-line`, `tokens.layout.normal*`.

**Tests:** new, red first: `normalRows` (26), `normalNote` (5), `normalTrack` (4); `tokens.test.ts` "normal rows" 3:1 checks (ink bar and muted bar on the track, tick on the card, both schemes). None changed. **Selectors:** none.

**Blind judging.** After set: fresh `pnpm screenshots` at `e208c5f` (24 of 28 key images unchanged; the player-skater and player-basketball pairs differ). Judge 1 (pair 1): **A** — answers "was that a good night for him?" at a glance, a clear focal point on the player page, colour restraint holding in dark, product-specific identity; the loser was consistent with Today's tiles, kept +/− as a headline stat, was half as tall without repeating the season averages, and didn't over-dramatise small hockey counts. Judge 2 (pair 2): **B** — faster answer, stronger hierarchy (the last game the focal block, the season card the reference), restrained colours in dark, more identity; the loser was more consistent, had an honest scale (G 1 vs 0.40 and A 1 vs 0.50 both pinned full with no explanation of the cap), less redundancy and density (~240 vs ~530 px on the skater, Recent games pushed below the fold). **Coin flip (read after both verdicts): `before-is-B`** → pair 1 A = after, pair 2 B = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

Both judges named the costs: card height (Recent games below the fold on the skater), +/− demoted to a footnote, full bars for small hockey counts with no explanation of the cap, repeated season averages, and a third look for one player's line. Polish rounds follow.

### Round 27 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: light/dark player-skater, light/dark player-basketball, light-player-goalie, light-player-override, light/dark today, light-night-mixed, dark-night-busy, light-empty-past, light-game-hockey, dark-game-basketball, light-search-results, dark-settings. Flows: Rust deep link (Last game header hover, full page at 320); Search → Silovs (goalie rows live); Mar 16 → Silovs; CBJ@PIT; Mar 28 at 320; Flagg in dark + reduced motion (0 animations), star/hide/unhide; Porzingis fallback tiles in dark; Settings 412/320; one Mobbin query ([Hevy](https://mobbin.com/screens/0f91d578-7a46-466f-897c-08a505b17507): a signed delta beside the label). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Normal rows, hockey counts (`player.last-game.normal-rows`; new reason: both judges, two-state bars) | Rust's G (1 vs 0.40) and A (1 vs 0.50) fill the bar like Flagg's AST; one goal looks like a hat trick; nothing shows the 2× cap; a forward's G/A bars are only empty or full. → Above 2×: full bar with a broken-axis end (a 2 dp card-coloured gap ~8 dp before the end) and the multiple ("2.5×", `meta` muted) after the value; label ", 2.5 times his average"; exactly 2× stays a plain full bar. |
| 2 | medium | Average column vs Season card (new reason: measured repetition) | Flagg's 21.0, 6.7, 4.5, 33.5 repeat as 4 Season tiles ~120 dp lower; Rust's 19:57; goalies' GAA and SV%. → The column shows the signed difference (`meta`, ink when better, muted when worse: "+11.0", "−2.7", TOI "−2:52", GA "−0.40", SV% "+.026"); header "vs 2025–26 avg"; the label keeps "season average 21.0". |
| 3 | medium | Player page hierarchy (`player.facts`; new reason: round 26's taller card) | The Age/Born card (72 dp + 24 gap) sits between the name and Last game; Recent games starts ~765 dp on the skater (~1,000 on a real Android viewport). → Facts as one muted hero line ("Age 33 · Born Pontiac, United States"; override: "Plays for United States · born Yaounde, Cameroon"); drop the card; parts stay screen-reader readable. |
| 4 | polish | Tick over an ink bar | Same colour as the bar (white on white in dark): only the stubs show. → A `surface` knockout where it crosses the fill; 3:1 check. |
| 5 | polish | Goalie Last game order (`player.last-game.note-line`) | SV, GA, SV% vs SV/SA, SV%, GA, DEC elsewhere; SA gone; "DEC W" repeats the tag. → Order SV, SV%, GA; note "SA 33 · TOI 65:00"; DEC only when it differs (or keep). |
| 6 | polish | Skater note "+/− +1" | Two sign glyphs touch. → +/− as a fifth row without a track (value and difference), or "+1 +/−" with a gap. |
| 7 | polish | Screen reader, Last game | The header reads the whole line, then each row again; TOI "17:05" vs "17 minutes 5 seconds". → With normal rows, the header label stops at "Mon, Mar 16, Win, 7–2 at COL, open game"; rows use the spoken duration. |

**Keep:** round 26's comparison rows (fix their edges, don't retreat); round 22's grid with round 23's fixes; round 11's per-side cards; the day header system and dark palette roles; the discipline.

**Implementer (opus):** commit `f1d6e9c` "style(s18): round 27 — off-scale bars, differences, facts in the hero". 81 files / 2120 tests green, token grep empty, no server/shared diff; shots pass.
- 1 done: past 2× (the multiple rounded first, so "2.0×" never shows) a full bar with a 2 dp `surface` gap 8 dp before its end and the multiple after the value ("1 2.5×", `meta` muted), label ", 2.5 times his average"; exactly 2× plain; no multiple over a zero average or for SV%; only Rust's G row breaks.
- 2 done: the right column shows the signed difference (`meta`, ink when better, muted when worse; true minus; no sign at zero): Rust +0.60, +0.50, +0.5, −2:52; Flagg +11.0, −2.7, +4.5, +8.5; Merzlikins +6.1, +.026, −0.40; header "vs 2025–26 avg"; labels keep "season average 21.0".
- 3 done: facts as one muted `DotLine` under the role ("Age 33 · Born Pontiac, United States"; override "Age 32 · Born Yaounde, Cameroon · Plays for United States"), one stop; the card dropped; Last game starts at y 202 (was 264), Recent games at 692 (was 754) on the skater, page ends 822; the player skeleton's facts box became a line.
- 4 done: the tick inside a filled track is `surface` (knockout), stubs stay ink. 5 done: goalie order SV, SV%, GA; note "SA 33 · TOI 65:00"; **DEC dropped entirely** (the tag gives W/L; cost: a goalie with no decision in a won game now looks like he got the win). 6 done: "+1 +/−". 7 done: with comparison rows the header reads "Mon, Mar 16, Win, 7–2 at COL, open game"; TOI spoken in rows and notes (`spokenToi`).
- Measured: ticks on one x (236.0 / 190.0, spread 0.00), tracks 184 / 92 dp, overflow as before.
- Left for later (implementer): spoken TOI says "0 seconds" for whole minutes; GA's label says "below average" when lower is better; no real large-font check on Android.

**Elements changed:** `player.last-game.normal-rows.off-scale`, `player.last-game.normal-rows.delta`, `player.last-game.header-label`, `player.last-game.tick`, `player.last-game.normal-rows.goalie-order`, `player.last-game.note-line`, `player.last-game.label`, `player.facts`, `player.hero`, `player.skeleton`.

**Tests changed:** `factCells` (2 cases "National team" → "Plays for"); `normalRows` (`average` replaced by `delta` in the comparisons; per-game and season-type tests; goalie order; heading "vs …"; spoken TOI label); `normalNote` ("−2 +/−"; "SA 32 · TOI 65:00" and its label; no-decision case). New, red first: no sign at zero, the 2.5× multiple and label, none at or under 2×, rounding, GA yes/SV% no, none over a zero average; `tokens.test.ts` 2 new 3:1 pairs per scheme (`surface` gap on both bars). **Selectors:** player-override waits on exact "Plays for United States". Outcome: kept.

**Controller:** dropping DEC makes a no-decision goalie in a won game read as the winner — misleading data. Carried into round 28 as **C2 (medium)**: show the decision whenever it differs from the team's result (including no decision). The GA label wording ("below average" when lower is better) is carried as **C3 (polish)**.

### Round 28 — critique

**Critic** (fresh, critique). Looked at: light/dark player-skater, light/dark player-basketball, light-player-goalie, light-player-override, dark-player-api-down, light/dark today, light-night-mixed, dark-night-busy, light-empty-past, light-game-hockey, dark-game-basketball, light-search-results, dark-settings. Flows: Rust and Merzlikins row labels; Mar 16 → Silovs → Last game → PIT–COL; Flagg hide/unhide/star/unstar; Today → Porzingis (fallback tiles); Search "ber" 412, "ins" 320; Settings 412/320; Mar 28 at 320; CBJ@PIT 412/320; Silovs in dark + reduced motion (0 animations); one Mobbin query. Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Goalie GA row (`player.last-game.normal-rows`; new reason: the bar runs against its own colour; a shutout draws nothing) | GA uses the plain ratio (`ratio`, `player-page.ts`) though lower is better: Silovs's 2 vs 3.07 is a short ink bar, a shutout an empty track, a 7-GA night full. → Mirror GA's share `1 − min(GA ÷ (2 × GAA), 1)` (as SV% isn't proportional either); no multiple for GA; label "fewer/more goals than his average" (folds C3) ([FotMob](https://mobbin.com/screens/6ef1353d-b8f7-4d0c-bc30-92750e87464b)). Test: GA 0 → share 1. |
| 2 | medium | Goalie decision (C2, confirmed) | Silovs's Last game has no decision while his Recent games has a DEC column ("OTL") and Today/the game page show "W / DEC". → DEC back at the head of the note every time ("DEC W · SA 27 · TOI 60:00"; "No decision · SA 12 · TOI 21:40"). |
| 3 | polish | Spoken goalie TOI | "65 minutes 0 seconds". → `spokenToi` drops "0 seconds"; test a whole-minute value. |

Seen, not counted: "Season" without stats (Embiid), teamless seed players, the 320 log collapse, the round-26/27 costs the judges accepted, mixed decimals in the difference column (aligned as tabular figures).

**Keep:** round 26's rows with round 27's fixes; round 22's grid with round 23's marks; round 11's cards; the dark palette's roles; the discipline.

**Controller ruling:** finding 2 returns the note line's decision to its round-26 state ("DEC W" first): after this round the decision part of `player.last-game.note-line` is **frozen**.

**Implementer (opus):** commit `409ccf0` "style(s18): round 28 — mirrored GA bar, decision back in the goalie note". 81 files / 2129 tests green, token grep empty, no server/shared diff; shots pass; player-goalie in both schemes: Merzlikins's GA 3 vs 3.40 an ink bar just past the middle, note "DEC W · SA 33 · TOI 65:00".
- 1 done: GA share `1 − min(GA ÷ (2 × GAA), 1)` (shutout fills, average at the middle, ≥ 2× empty); no multiple for GA; labels "fewer/more goals than his average", "at average" when equal (folds C3).
- 2 done: the decision leads the note every time ("DEC W · …", "Decision win, shots against 33, time on ice 65 minutes"; "No decision · …"; OTL spoken "overtime loss" via the now-exported `DECISIONS`). Frozen per the ruling.
- 3 done: `spokenToi` drops "0 seconds" on whole minutes (shared, so Today's and the game page's labels follow).
- Left for later (implementer): under a minute `spokenToi` says "0 minutes 45 seconds"; no real large-font check on Android.

**Elements changed:** `player.last-game.normal-rows.ga-share`, `player.last-game.normal-rows.off-scale` (no GA multiple), `player.last-game.label`, `player.last-game.note-line` (decision frozen), `text.spoken-toi`.

**Tests:** new, red first: GA share (shutout → 1, 2 vs 2.46, 6 → 0) and the fewer/more labels; a `spokenToi` block (17 min 5 s, 1 min 1 s, 65 min); an OTL `normalNote` case. Changed (ruling/finding): "gives a multiple for goals against too…" → "gives no multiple for goals against or a save percentage" (SV% check unchanged); the two goalie `normalNote` cases expect "DEC W · …"/"No decision · …" and the spoken TOI without "0 seconds". **Selectors:** none. Outcome: kept.

**Note:** the controller's usage limit was reached during this round (the loop paused; the implementer finished on its own); resumed after the reset.

### Round 29 — critique

**Critic** (fresh, critique). Looked at: light/dark player-skater, dark-player-basketball, light/dark player-goalie, light-player-override, light/dark today, light-night-mixed, dark-night-busy, light-empty-past, light-game-hockey, dark-game-basketball, light-search-results, dark-settings. Flows: Merzlikins and Rust row labels (GA "fewer goals than his average", G "2.5 times his average", TOI without "0 seconds", the note "Decision win, shots against 33, time on ice 65 minutes"); Mar 16 → Silovs star/hide/unhide (prefs back); Silovs's Last game → PIT–COL → B. Rust box row → Rust; Rust and Mar 28 in dark + reduced motion (0 animations); Search "ber" 412, "ins" 320; Settings 412/320; Jan 17, Mar 28, CBJ@PIT, Merzlikins, Flagg, Rust at 320; the goalie log's DEC weight measured (400); one Mobbin query (nothing better to borrow). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. Round 28's changes work in both schemes and at 320.

**No findings** (no major, medium or polish). Seen, not counted: settled items (mixed precision in the difference column, A at exactly 2× vs G at 2.5×, +/− as a footnote vs a tile, SV/SA vs SV + "SA" note, "NHL · Final" over a lone OT game, seed gaps, the 320 log collapse, the live clock). Considered and dropped: SV's "better" ink for a volume stat (SV% and GA carry the quality; changing it would churn rounds 26–28 with no new failure); the goalie log's "OTL" looking bold (weight 400, caps).

**Keep:** round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's per-side cards; the day header system; the dark palette's roles and the discipline.

**Controller:** nothing to implement, so no round-29 commit. Round 28 had two medium findings, so round 29 is the first clean round of this stretch; round 30 (the fifth since 25) is a full set, and if it is clean, polishing has converged and round 31 is the next breakthrough.

### Round 30 — critique, full set (light + dark critics)

Shots and build reused from round 29's capture (no code changed since).

**Light critic** (fresh). Looked at all 50 `light-*.png`. Flows in light: GS side header → GS–DAL to the end → C. Flagg box row → Flagg star/hide/unhide; CBJ@PIT deep link (title right); Search "ber" typed slowly, keyboard Tab order and Enter → Robertson, Back keeps the query; Settings NBA off/on, Show all ⇄ Show fewer; Mar 28 keyboard (radio at y=112, ArrowLeft → Mar 27, focus kept); reduced motion (0 animations); Jan 17, CBJ@PIT, Rust, Search "ins", Settings at 320; a dark switch on Mar 24; one Mobbin query (settings/country pickers: nothing better). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. Rounds 26–28's player page works live in light and at 320.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | polish (harness) | light-flow-game-to-player | The pointer rests on the Last game header, its hover tint showing. → `page.mouse.move(0, 0)` after the wait. |
| L2 | polish | Today notices | 47 dp with Try again, 41 without: content sits 6 dp differently. → One `minHeight`; cheap to skip. |
| L3 | polish | Settings Countries with a league off | With NBA off rows still say "NHL 6, NBA 1" and an NBA-only country is still offered. → Count only the leagues that are on, sink or mute countries at 0; cheap to skip. |
| L4 | polish | Search rows, keyboard focus (web) | The focus outline sits on the inner button, flush to the name, while the tint is 8 dp wider. → Focus ring on the tint's geometry or offset by `space.sm`; cheap to skip. |

Seen, not counted: settled, seed or clock items (incl. "None of your players play on Fri, Mar 27" over finals: the seed's data runs past its own latest results day).

**Light Keep:** round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's per-side cards; the day header system; the discipline.

**Dark critic** (fresh, after the light one). Looked at all 50 `dark-*.png`. Flows in dark + reduced motion: Mar 28 live (0 animations); FLA–NYI header → game ("No box score yet.") → Vilmanis star/hide/unhide → Back twice, day kept; strip → Mar 27; CBJ@PIT box through Goalies and Did not play; Search "ber" 412, "ins" 320; Settings 412/320; tile hover tint; a light switch on Mar 23; one Mobbin query ([NBA](https://mobbin.com/screens/6406c4cb-4349-45c8-82f3-65a9bc0da55b), [theScore](https://mobbin.com/screens/87e55e08-fe57-4d67-bce5-415ed2912fe0), [DAZN](https://mobbin.com/screens/e6732c4c-b709-474b-895f-2551c66cc0a1), [FotMob](https://mobbin.com/screens/6c1b4111-3a96-4b03-9859-aebf5c45a4bf): none better in dark). Overflow: only accepted items (measured). Browser reset; `prefs` key removed. No stray files. Round 28's changes read correctly in dark. L1 seen in dark too (counted once).

**No major or medium findings** ("dark mode looks as finished as light").

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish | Settings Favorites during Undo (`settings.list-counts`) | "1 player" while two rows show (one pending undo). → Count the pending row until its Undo closes; cheap to skip. |

Seen, not counted: settled, seed or clock items (incl. a player tapped from a "Waiting for stats" card has no Last game: no box score yet, and fixing it needs an API change).

**Dark Keep:** round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's per-side cards; the day header system; the dark palette's roles and the discipline.

**Merged:** 0 major, 0 medium, 5 polish (L1–L4, D1). **Round 30 is clean, and so was round 29 (round 30 a full set): polishing has converged for the fourth time.** Round 30's implementer does the polish it judges worth doing; round 31 is the next breakthrough.

**Implementer (opus):** commit `bd03c48` "style(s18): round 30 — league-aware country counts, one notice height, undo-aware list count". 81 files / 2131 tests green, token grep empty, no server/shared diff; shots pass.
- L1 done (harness): `flow-game-to-player` moves the mouse away after its wait. L2 done: `Notice` `minHeight: layout.target` + `alignContent: 'center'` (48 dp with or without Try again).
- L3 done: `countryRows(countries, selected, query, leagues)` keeps counts only for leagues that are on; unselected countries at 0 sink to the end (one-line rows); selected stay first; `countryPreview` follows. settings-one-league reads "NHL 6", "NHL 19", … with no NBA part.
- D1 done: `PlayerList` counts the row waiting for Undo ("2 players" in settings-undo). L4 done: `PlayerItem`'s name Pressable spans the row padding with `radius.control`, so the web focus ring follows the tint shape (no shot shows it; a manual Tab check on web).

**Elements changed:** `notice.min-height`, `settings.countries.league-counts`, `settings.countries.zero-sink`, `settings.list-counts.undo`, `search.row.focus-ring`, `harness.flow-game-to-player.pointer`.

**Tests:** `countries.test.ts`: existing `countryRows` calls pass both leagues (expectations unchanged); new: "counts only the leagues that are on, and sinks countries with none of their players" (red first, on the order), "keeps a selected country first even with none of its players in the leagues on" (a regression guard, green before). **Selectors:** none (one added `mouse.move`). Outcome: kept.

### Round 31 — breakthrough, lens "a first-time user's first morning"

**Before set:** HEAD `bd03c48` (round 30's polish, committed before these shots), 28 key shots in `.superpowers/s18-staging/round-31/before/`.

**Critic** (fresh, breakthrough). Looked at light/dark today, light-night-mixed, dark-night-busy, light-dnp, light-upcoming, light-empty-past, light-settings; `/` and Mar 23 as a fresh install (localStorage empty, left empty); Mar 16 dark + reduced motion (0 animations); read-only `/v1/days/2026-03-23` (10 games, all NBA) and `/v1/countries` (LVA {NHL 6, NBA 1}, SWE {NHL 6}); overflow on Today at 412/320 empty; last Other games tile bottom y=739 vs tab bar 861 (~110 dp spare); one Mobbin query. Browser reset. No stray files.

**Proposal (major): Today says whose night it is.** A first-timer on Mar 23 sees one Porzingis card and "Other games (9)" with nothing explaining why he's there, how many players are followed or where the other (NHL) Latvians are; empty-past just says "None of your players played…"; favorites (Rust, Leons) appear unmarked; the your-player cards are Today's only unheaded section. → (1) An h2 "Your players" above the first side card, styled like "Other games" (matches the game page). (2) A summary line under it (`body` `textMuted`, the fraction `bodyStrong` `text`, wraps) from a pure `nightSummary(day, countryCounts, prefs, today)`: "**1 of 7** players from Latvia played. No NHL games." ("No <league> games." only for a league on with zero games that day); today/future "plays"/"play tonight"/"play on Fri, Oct 16"; two countries "from Latvia and Finland", three+ "from 3 countries" (shared `countryName`); favorites outside the countries "Plus 1 favorite."; favorites only "2 of your favorites played."; hidden excluded; "played" = a line row; N = `/v1/countries` counts over the leagues on (a TanStack query keyed like Settings'); without it drop "of N". (3) The empty day's card sentence becomes the summary ("None of the 6 players from Sweden played. No NHL games."), button kept. (4) A small `accent` ★ after favorites' names on rows, label ", favorite" ([Apple Sports](https://mobbin.com/screens/05602543-647a-43e0-a5cc-4cbd148aaf06); section like [theScore](https://mobbin.com/screens/d087370b-baac-45f1-8edf-27817fd44e89), [FotMob](https://mobbin.com/screens/89cc7501-1389-4221-8b53-d0b46e91ae8b)). No API, data or prefs change; frozen stripe and "for X" untouched; the strip stays at y=112. Shows in 12 of 28 judged images (today, night-mixed, night-busy, upcoming, dnp, empty-past). Checks: light-today "Your players" + "1 of 7 players from Latvia played. No NHL games." with all tiles above the tab bar; empty-past one sentence; night-mixed "2 of 7 … Plus 1 favorite." with ★ on Rust; upcoming "1 of 7 … plays on Fri, Oct 16. Plus 1 favorite."; dnp ★ on Leons, not counted as played; overflow empty at 412/320; outline H1 → H2 Your players → H2 Other games. Risks it named: extra text on a dense screen; "of N" counts the active roster; the heading isn't sticky.

**Implementer (opus):** commit `b8f9784` "style(s18): round 31 — Today says whose night it is (breakthrough)". 82 files / 2153 tests green (typecheck covers the tests; the controller re-checked it), token grep empty, no server/shared diff; 100 shots.
- Built: `lib/night-summary.ts` `nightSummary(day, countries, prefs, today)` → the bold count + the rest; past when the day is before the device date or every game is over, else "tonight"/"on Fri, Oct 16"; counts line rows plus "upcoming" rows in games not postponed/cancelled (a "Waiting for stats" row on a finished night counts as played), never DNP, not-in-lineup or hidden; N from `useCountries` summed over the leagues on, dropped when not loaded, < 2 or smaller than the shown count; one or two countries named, 3+ "from 3 countries"; favorites outside "Plus 1 favorite." (or "1 favorite did."); favorites only "1 of your favorites played."; " No NHL games." only for a league on with no games. Today: "Your players" h2 (`SectionHeading`) with the summary (`body` muted, count `bodyStrong` ink), only when following something and the day has games; on a day without your rows the card shows the summary instead (button kept); header and strip unchanged. `dayMessage`'s `following: boolean` → `summary: string | null`. `PlayerLine` `star` (amber ★ after the name), set by `GameRowLine` from favorites (game page too); `rowLabel` ", favorite".
- Measured: today "1 of 7 players from Latvia played. No NHL games."; night-mixed "2 of 7 … Plus 1 favorite." (★ on Rust); upcoming "1 of 7 … plays on Fri, Oct 16. Plus 1 favorite. No NBA games."; empty-past "None of the 6 players from Sweden played. No NHL games."; dnp ★ on Leons, not counted; LVA+SWE on Mar 16 "6 of 13 players from Latvia and Sweden played."; outline H1 → H2 Your players → H2 Other games; the strip at y=112 everywhere; today's last tile ends at y=793 (tab bar 861); no overflow at 412/320.
- Departures: empty-future reads "None of the 7 players from Latvia played. No NBA games." (the seed has finished games after its latest results day, so past tense) with Next game day; N counts hidden players too (`shortcut:`); a one-player country says "1 player from X played"; at 412 the upcoming line wraps between "Plus 1" and "favorite".
- Left for later (implementer): no real large-font check on Android; no shot of a favorite inside the followed country.

**Elements changed:** `today.your-players.heading`, `today.night-summary`, `today.empty-day.copy`, `today.player-row.favorite-star`, `today.player-row.label`, `game.your-players.favorite-star`.

**Tests:** new, red first: `night-summary.test.ts` (20), a `rowLabel` favorite case. Changed: `day-message.test.ts` (calls pass a summary string or null; the four "none of your players" cases expect the summary with the same actions; four names reworded) — they pinned the empty-day wording this round replaced. **Selectors:** today, night-mixed, upcoming, dnp also wait for their summary; empty-past for "None of the 6 players from Sweden played."; empty-future for the new sentence and "Next game day".

**Blind judging.** After set: fresh `pnpm screenshots` at `b8f9784` (16 of 28 key images unchanged). Judge 1 (pair 1): **A** — a labelled primary section and a two-part "mine vs everyone else" structure, the same words as the game page, the favorite star explaining an American in a Latvian recap, a useful empty state whose counts match Settings; the loser put the first stats ~108 px higher, had shorter upcoming text, and kept its empty message in one place. Judge 2 (pair 2): **B** — answers "how did my players do" before any card, explains non-Latvians, a more useful empty state, consistent with the game page and search; the loser put the first line higher and had no wordy copy (B's upcoming sentence repeats the date; empty-past orphans "games."). **Coin flip (read after both verdicts): `before-is-B`** → pair 1 A = after, pair 2 B = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

### Round 32 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-dnp, light-upcoming, light-scheduled-night, light-waiting, light-empty-past, dark-empty-future, light-nothing-followed, light-api-down, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings. Flows: Mar 23 cold load with positions and outline measured; Mar 16 → Silovs star → Today ★; hide Silovs ("1 of 7", Other games 9), unhide; Rust star, Oct 16 at 320; Search "ber" 412, "ins" 320; Settings 412/320; Mar 16 dark + reduced motion (0 animations); canvas widths of the summaries; one Mobbin query. Overflow: only accepted items; Today empty at both widths. Browser reset; `prefs` key removed. No stray files. Seen, not counted: the accepted ~54 dp lower first card, seed/clock tense, N counting hidden (`shortcut:`), the pill over the last tile, settled items.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Future-day summary (`today.night-summary`; new reason: contradicts the cards on the same screen) | "plays on Fri, Oct 16" above "Sat 04:00" (`night-summary.ts:32`: the US schedule day stated as when *you* watch, while start times are local); repeats the title; "Plus 1 / favorite" breaks at 412/320. → Drop the "on <day>" clause (future tense alone; "tonight" stays); U+00A0 inside "Plus 1 favorite" and the bold count; tests updated. |
| 2 | medium | Empty day (`today.empty-day.copy`; new reason: one sentence in two places at two sizes, both judges named it) | The summary is a 15 px muted line under "Your players" on full days, a 17 px ink sentence in a white card on empty days (looks like api-down's error card; orphans "games."). → Always the muted line under "Your players"; on an empty day the Previous/Next `TonalButton` directly under it (`space.md`), no card; nothing-followed keeps its card; U+00A0 keeps "NHL games." together. Check: empty-past/empty-future show heading, one muted line, the button; Other games ~60 dp higher. |

**Keep:** round 31's heading and counted summary; the ★ on favorites; round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's cards, the fixed-height header, the dark palette's roles.

**Implementer (opus):** commit `dd2c55d` "style(s18): round 32 — no date in the future summary, empty day as the line under Your players". 82 files / 2156 tests green, token grep empty, no server/shared diff; shots pass.
- 1 done: no "on <day>" clause; a later day reads "will play" (favorites "N favorite(s) will."), "tonight" stays; U+00A0 inside the bold count, "Plus 1 favorite", "No NHL games." and "1 favorite did". upcoming: "1 of 7 players from Latvia will play. Plus 1 favorite. No NBA games." (breaks only before "No NBA games."); scheduled-night: "1 of 7 players from Latvia will play."; today on one line.
- 2 done: a day with games but none of your rows shows the "Your players" h2, the summary as the usual muted line, and the Previous/Next `TonalButton` directly under it (`space.md`), no card; nothing-followed, a day with no games at all ("No games on …") and errors keep their cards. empty-past: the line, then the button at y≈260–308, "Other games (10)" at y≈343. Header and strip unchanged.
- Left for later (implementer): 320 px reasoned, not measured; the no-games day keeps its card; no real large-font check on Android.

**Elements changed:** `today.night-summary.future-tense`, `today.night-summary.nbsp`, `today.empty-day.layout`, `today.empty-day.copy`.

**Tests:** `night-summary.test.ts`: the `text()` helper reads U+00A0 as a space; three `toEqual` cases expect the exact no-break spaces; the two "on Fri, Oct 16" expectations became "will play" (the clause was removed); new: one player tonight "plays", a later day with only a favorite, an exact no-break-space test (red first). **Selectors:** upcoming waits for '1 of 7 players from Latvia will play. Plus 1 favorite.'. Outcome: kept.

### Round 33 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light/dark night-mixed, dark-night-busy, light-dnp, light-upcoming, light-scheduled-night, light-waiting, light-empty-past, dark-empty-future, light-nothing-followed, light-api-down, light-today-step-failed, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings. Flows: Mar 23 cold load → Porzingis → star (★ on his Today row: a favorite inside a followed country, no shot covers it; summary stays "1 of 7") → hide (empty-day layout: "None of the 7 players from Latvia played. No NHL games." + "Previous game day", Other games 10) → unhide, unstar; CBJ@PIT → Merzlikins; Search "ber" 412, "ins" 320; Settings 412/320; Mar 28 dark + reduced motion (0 animations, 0 transitions) → Mar 27 (empty day, "Next game day", "Back to Mon, Mar 23"); Oct 16 at 320 dark; Mar 16 at 1280; one Mobbin query ([NBA](https://mobbin.com/screens/2a85cf45-0207-498a-afe1-65473c8d3bae), [Apple News](https://mobbin.com/screens/88c2db63-3d1c-4c6b-9346-3e1d18a0fdec), [FotMob](https://mobbin.com/screens/80755844-ec6f-4271-985f-3f5661274705): nothing better). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. Round 32's changes work at 412 and 320 in both schemes.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Summary with a hidden player who played (`today.night-summary`; new reason: at zero it flips into the empty-day state) | With Porzingis hidden, Mar 23 says "None of the 7 players from Latvia played" + "Previous game day" though he played; N still counts him (`shortcut:`). → Take hidden players out of N for their country ("None of the 6 …"), or leave it (hiding is deliberate and rare); cheap to skip. |

**Keep:** round 31's summary and ★ with round 32's fixes; round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's per-side cards; the fixed-height header, the dark palette's roles, reduced motion.

**Controller:** round 33 is clean, so round 34 is a full set; if clean, round 35 is the next breakthrough.

**Implementer (opus):** commit `7308261` "style(s18): round 33 — hidden players leave N in the night summary". 82 files / 2159 tests green, token grep empty, no server/shared diff; 100 shots. `nightSummary(…, hiddenPlayers?)`: N drops by each hidden player who is active, from a followed country and in a league that is on (`/v1/countries` counts only active players); an entry counts only while its ID is still in `prefs.hidden`; if hidden details aren't loaded or failed, "of N" is dropped; the `shortcut:` removed. Today passes `usePlayers(hidden)` (key `['players', ids]`, shared with Settings; no fetch when nothing is hidden). With Porzingis hidden on Mar 23: "None of the 6 players from Latvia played." (no shot covers it; unit tests do). Left for later: right after hiding, N can be one too high until the details load; if loading fails "of N" stays dropped.

**Elements changed:** `today.night-summary.hidden` (and so `today.empty-day.copy`). **Tests** (red first): "hidden players are left out, of the count and of N" (expects "1 of 6"), hiding the one who played → "None of the 6 …", "of N" dropped while hidden players load; a guard test (another country, a league off, inactive, stale, no nationality) green from the start. Outcome: kept.

### Round 34 — critique, full set (light + dark critics)

**Light critic** (fresh; stopped once by the 5-hour limit, resumed). Looked at all 50 `light-*.png`. Flows in light: Porzingis star/hide; **round 33 live**: Today with him hidden reads "None of the 6 players from Latvia played. No NHL games." + Previous game day; unhid via Settings (Undo works); Jan 17 CBJ header → CBJ@PIT (title right); keyboard on Mar 16 (chip → radio, ArrowRight → Mar 17, focus kept); Search "ber" letter by letter; Settings 412/320; reduce motion (0 animations, 0 transitions); one Mobbin query. Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | polish (harness) | light-flow-today-to-game | The pointer rests on Merzlikins's row on the game page (hover panel). → `page.mouse.move(0, 0)` after the wait. |
| L2 | polish | Today, a day with no games at all (round 32's leftover) | Still a white card with an ink sentence and two buttons, like api-down's error card; stepping Mar 16 → 17 switches layouts. → "No games on Tue, Mar 17." as the same muted line with the buttons under it, no card (errors and nothing-followed keep cards); cheap to skip ([Apple Sports](https://mobbin.com/screens/6ff5ffdd-4056-4071-af2e-43b8855c5d5c) keeps a card, so it's defensible). |

**Light Keep:** round 31's summary and ★ with rounds 32–33's fixes; round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's per-side cards; the fixed header, one keyboard stop, one gutter and heading rule, reduce motion, no real overflow.

**Dark critic** (fresh, after the light one). Looked at all 50 `dark-*.png`. Flows in dark + reduce motion: Porzingis star/hide; **round 33 live in dark** ("None of the 6 players from Latvia played. No NHL games."); GS–DAL → both boxes → K. Porzingis → Unhide; Mar 16 (0 animations, 0 transitions); Mar 17 no-games card (same as L2); CBJ@PIT 412/320; Rust and Mar 28 at 320; Search "ber" 320; Settings 412/320; keyboard order chip → day → GS card → Porzingis → Other games; one Mobbin query ([Apple Sports](https://mobbin.com/screens/df62e2f0-6d75-4f29-8063-96de6bea5e5f), [theScore](https://mobbin.com/screens/d087370b-baac-45f1-8edf-27817fd44e89), [DAZN](https://mobbin.com/screens/c201be8a-81f9-4fea-a217-6d85da18e938), [NBA](https://mobbin.com/screens/d82cfc84-982d-4555-a0f9-d9c16c0ebaec), [NFL](https://mobbin.com/screens/e75c112e-e02e-48ce-b067-5f0312b06e80): none better in dark). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. L1 seen in dark too (counted once). Rounds 31–33 look right in every dark shot that has them.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| D1 | polish | Country names (Settings, "Born …") | "Russian Federation" (shared's formal ISO name) while others use everyday names. → Map RUS to "Russia" in the mobile display layer only, with a test; cheap to skip. |

**Dark Keep:** round 31's summary with rounds 32–33's fixes; round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's per-side cards; the discipline.

**Merged:** 0 major, 0 medium, 3 polish (L1, L2, D1). **Round 34 is clean, and so was round 33 (round 34 a full set): polishing has converged for the fifth time.** Round 34's implementer does the polish it judges worth doing; round 35 is the next breakthrough. Rounds left before the 40-round cap: 35–40.

**Implementer (opus):** commit `e1158ee` "style(s18): round 34 — no-games day as a muted line, Russia by its everyday name". 82 files / 2163 tests green, token grep empty, no server/shared diff; shots pass.
- L1 done (harness): flow-today-to-game moves the mouse away after its wait.
- L2 done: "No games on Tue, Mar 17." is the same muted line with the Previous/Next buttons under it (`space.md`), no card (the button row shared with the empty-day branch); errors and nothing-followed keep their cards; checked with a temporary Mar 17 shot in light and dark (strip still y=112), then removed.
- D1 done (test first): `countryLabel(code)` in `lib/countries.ts` ("Russia" for RUS, shared's `countryName` otherwise), used by Settings rows and search, "Born"/"Plays for" and the night summary.
- Left for later (implementer): no permanent shot of the no-games day; no real large-font check on Android.

**Elements changed:** `today.no-games.layout`, `text.country-names`, `harness.flow-today-to-game.pointer`. **Tests:** new, red first: `countryLabel` (RUS → Russia, pass-through), Settings search "russia", "Born uses the everyday country name", "names a country by its everyday name". None changed. **Selectors:** none. Outcome: kept.

### Round 35 — breakthrough, lens "the best sports apps on Mobbin"

**Before set:** HEAD `e1158ee` (round 34's polish, committed before these shots), 28 key shots in `.superpowers/s18-staging/round-35/before/`.

**Critic** (fresh, breakthrough). Looked at light/dark today, light-night-mixed, dark-night-busy, light-dnp, light-upcoming, light-empty-past, dark-api-down, light-game-hockey, dark-game-basketball, light-player-skater, light-player-basketball, light-search-results, light-settings, light-install; Mar 23; CBJ@PIT at 412/320 (plate at y=76, 80 dp; "Your players" at y=180); Rust (Last game y=202); Flagg in dark + reduced motion (0 animations); read-only API checks (Flagg `team: null`, `nationality: null`, latest log `side: "home"` → DAL; Rust PIT). Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files. Six deep Mobbin queries: Search and Settings already at the best apps' level; Today holds up next to theScore Favorites / Apple Sports My Teams / DAZN Following; the gap is the game and player pages, which every strong app opens with a hero in team colours ([Apple News game](https://mobbin.com/screens/8e94abb0-4fcc-46e0-b00d-b09952fb826f), [Fixtured](https://mobbin.com/screens/8f469fc5-4a5e-4ff6-9d4e-7358d05e854f), [NFL](https://mobbin.com/screens/923d1339-0a2a-46bf-8990-4c81a4810f3e); players [NBA](https://mobbin.com/screens/1f190621-809d-40e9-b869-8a92171aeb3d), [FotMob](https://mobbin.com/screens/5a2aaf61-5e0d-4bc8-aeaa-cf41253bfd07), [NFL](https://mobbin.com/screens/8b0d3d62-9dc3-4241-bcdc-d3bd264526a9)); logos are banned here, so team colour is our one identity tool.

**Proposal (major): team colours on the game and player pages.** (1) The game plate becomes a two-colour hero: away/home halves in each team's field colour with a 2 dp `background` seam; each half stacks the abbreviation (`headingBold`, white) over the score at a new ~56/60 pt bold tabular display size (capped by `scoreMaxScale`); winner white, loser `onFieldMuted`; the team's stripe colour as a 4 dp outer-edge bar; "Final/SO · NHL · Sat, Jan 17" as one muted line under the hero on the page background; h1 and label unchanged; ~120 dp tall; "Your players" right under it. (2) The player hero as a full-bleed band in his team's field (from `player.team`, else his latest log entry's side; Flagg → DAL with "#32 Forward · DAL"; none → as now), white / `onFieldMuted` text and icons, the active star in `accentFill`; Last game, Season, Recent games unchanged. (3) Tokens: `lightTeamFields`/`darkTeamFields` (62 teams, each team's darkest official colour; never amber/gold hues; near-black fields lifted to charcoal in dark), `onField`, `onFieldMuted`; contrast test per team × scheme (text ≥ 4.5:1, edge stripe and `accentFill` ≥ 3:1 on the field, dark fields ≥ 1.3:1 against `background`, no field in the amber hue band); pure `teamField(league, abbrev, scheme)` (falls back to `plate`), test first. Today, side cards, grid, summary, frozen elements, box score, By period, side bands, normal rows, Search, Settings unchanged; no API/data change, no new library. Shows in 8 of 28 judged images. Risks it named: heavy slabs in light mode; the judged games pair similar colours (seam and edges carry the split); a 62-colour table to maintain (display-only, like the stripes). Considered and not picked: colour washes on Today's side bands (undoes round 2's reason), a bigger neutral plate, Search/Settings changes.

**Implementer (opus):** commit `1c3e0fa` "style(s18): round 35 — team colours on the game and player pages (breakthrough)". 83 files / 2857 tests green (mostly new per-team contrast cases), token grep empty, no server/shared diff; today, night-*, search, settings, install, api-down byte-identical to the before set.
- Built: the game plate as two team-colour halves (2 dp seam, 4 dp outer stripe bars, abbreviation over a 56/60 `scoreDisplay` score, winner white / loser muted, one muted status line under it; 114 dp); the player hero as a team-colour band under a same-coloured header (light icons, `accentFill` star, a 4 dp stripe edge; team from `player.team` else his latest game's side: Flagg → DAL "#32 Forward, DAL", Embiid → PHI); light status-bar icons on the player page, the theme's style elsewhere. `lightTeamFields`/`darkTeamFields` (62 teams, darkest primary, reds and some same-hue teams darkened for contrast, black lifted to #2D2D2D in dark), `onField`, `onFieldMuted`, `type.scoreDisplay` (replaced `scoreLarge`), `layout.seam`; `teamField`, `playerTeam` with tests first; per-team × scheme contrast checks. "Your players" moved y≈190 → 253 on the hockey game; "Last game" 213 → 226 (Rust).

**Blind judging.** After set: fresh `pnpm screenshots` at `1c3e0fa` (20 of 28 key images unchanged; game-hockey, game-basketball, player-skater, player-basketball changed). Judge 1 (pair 1): **B** (narrow) — a stronger focal score on the game page, identity from the one allowed lever, player pages anchored to a team ("#32 Forward, DAL"), dark holds up; the loser kept one colour per team on a screen (B's hero painted GS royal and CBJ navy while their ticks below stay gold/red), avoided two near-identical blues and a heavy black slab in light, kept header controls' contrast, and put "Your players" ~125 px higher. Judge 2 (pair 2): **B** (narrow) — one colour per team on a screen (A's navy/royal hero vs the gold/red bars below), A's GS|DAL split reads as one blue slab with edge strips like artefacts, A's dark PIT half looks disabled grey, denser hierarchy with "Your players" higher, colour restraint consistent with the rest of the app; the loser had the most distinctive player-page identity, "#32 Forward, DAL", and an instant big score. **Coin flip (read after both verdicts): `before-is-A`** → pair 1 B = after (judge 1 picked the new), pair 2 B = before (judge 2 picked the old). **Split: not a win — reverted** with `git revert` (`df8434d`); the code is back exactly at `e1158ee` (no diff in `apps` or `packages`). The reverted breakthrough doesn't count as a change for the no-churn rule.

**Breakthroughs not won in a row: 1.**

### Round 36 — breakthrough, lens "one-handed use"

**Before set:** HEAD code = `e1158ee` (round 35 reverted), 28 key shots in `.superpowers/s18-staging/round-36/before/`.

**Critic** (fresh, breakthrough). Looked at light-today, light-night-busy, dark-night-mixed, light-empty-past, light-upcoming, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, light-settings. Measured every touch target on Mar 23; the Latest pill on Mar 16 at y=795–843 over the DAL–NO and LAL–HOU tiles (the Today tab doesn't jump back, so the pill is the only bottom route); Rust's Hide (281, 8) and star (364, 8) in the far corner; Today at 320 (5 strip days); Mar 16 → 15 in dark + reduced motion (0 animations). Overflow: only accepted items. Two Mobbin queries: date strips stay at the top ([Apple Fitness](https://mobbin.com/screens/eac5518f-afb2-4ddc-9fdf-9680fb1bc1d4), [DAZN](https://mobbin.com/screens/92a09c9b-224f-404e-85c1-79c1e6fea478), [theScore](https://mobbin.com/screens/bc93136f-e9d5-4459-a725-012fe731ae69), [FotMob](https://mobbin.com/screens/63822eb3-04ec-42a9-80f7-fb90180c65ae)); [NBA](https://mobbin.com/screens/d82cfc84-982d-4555-a0f9-d9c16c0ebaec) adds a bottom "TODAY" jump. Browser reset, localStorage `{}`. Wrote `.playwright-mcp/r36-mar15-dark.png` (gitignored).

**Proposal (major): the day dock.** The repeated day control (the strip, y 112–169) is out of thumb reach while the one bottom control (the Latest pill) floats over scores; the header states the date twice within 150 dp; a scrolled page has the sticky strip slicing a card (night-busy's orphan "FG 8–13"). → (1) The header (eyebrow, title, chip; fixed height kept) scrolls away; nothing sticky at the top; "Your players" moves up ~58 dp. (2) The existing strip (cells, labels, radio group, arrows unchanged) pinned directly above the tab bar on its surface colour, one hairline on top, the selected-day indicator moved to the strip's top edge; one y on every Today state (~804–861 at 412). (3) The floating pill removed; when the selected day isn't the latest, a fixed 56 dp trailing cell in the dock ("Latest" over "23" with a directional chevron; label as today's pill); the strip scrolls in the remaining width (4 days at 320). (4) Content bottom padding = measured dock height + `space.lg`. (5) api-down: no dock; dated errors keep it; empty-past keeps its button; wide windows: the strip in the content column. (6) DOM/focus order unchanged (header → strip → content); labels, ≥ 48 dp, font-scaled dock, reduce motion. No tokens, data, API or library change; frozen elements and other screens untouched. Shows in 12 of 28 judged images. Why: every day change in the thumb zone next to the tab bar; one editorial statement at the top; no pill over scores, no sliced card, one place for day controls. Risks it named: a bottom strip is unconventional (every scores app keeps it at the top); date context after scrolling only in the dock; two ambers stacked (selected day over the active tab). Considered and not picked: a pinned player-page action bar, a bottom Search field, swipe between days, a pager at the end of Today.

**Controller note for the implementer:** the fixed-height header rule (round 19) changes here for a new reason (the strip leaves the header). expo-router reports zero safe-area insets on web, so the dock's position over the tab bar on Android can only be checked on a phone; keep it attached to the tab bar's own layout, not a hard-coded inset.

**Implementer (opus):** commit `2751693` "style(s18): round 36 — the day dock above the tab bar (breakthrough)". 82 files / 2168 tests green, token grep empty, no server/shared diff; shots pass (selectors unchanged); game, player, search, settings, install byte-identical to the before set. A foreground check script (scratchpad) passed: the strip at y 803–860 at 412 in 8 states (bottom meeting the tab bar at 861); "Your players" y=124 everywhere; content ends at 802 above the dock; no pill; the Latest cell (56×57) only off the latest day; keyboard order chip → day radio → "Latest: Mon, Mar 23" → first card; the header scrolls with the list; round 19's C1 click still works; 320 px and 1.3 zoom fit (5 whole days).
- Built: `DayStrip` carries the dock (`surface`, top hairline, selected bar on the top edge, rounded-bottom press tint, a `trailing` slot outside the radio group); the dock sits at the bottom of Today's own view, which ends where the tab bar starts (no inset arithmetic; a reversed column keeps it second in the tree); the header is absolutely positioned over the list's top padding and moved with `Animated.event` (native driver on Android, `scrollEventThrottle={1}` for web), fixed height kept, only the chips take touches; loading, error and loaded day share one tree (no strip remount; pull-to-refresh in every state); `latest-pill.tsx` → `latest-cell.tsx` `LatestCell` ("Latest" over the day number with a directional chevron, label from `pillLabel`, a vertical hairline), the fade removed.
- Changed from the proposal: no extra bottom padding (the dock is in the layout, so the list ends at it); added `stripCell(view, min)` (tests first): an odd number of whole days ≥ 48 dp (7 at 412, 7 + Latest with the cell, 5 at 320), days ~51–59 dp wide instead of a fixed 56.
- Needs a phone check: the dock flush on the tab bar on Android incl. the bottom inset; the header following the scroll on the native driver; the pull-to-refresh spinner under the header; dragging from the header area; TalkBack order header → day (adjustable) → Latest → content; the largest font.
- Left for later (implementer): `inverse`/`onInverse` tokens and `shadow.float` now unused; "Back to last night" doesn't contain the visible word "Latest" (voice control); the desktop header may trail the scroll by a frame; night-busy now starts at Porzingis's stats.

**Elements changed:** `today.day-dock`, `today.header.scrolls`, `today.header.fixed-height` (new reason), `latest-pill.dock-cell`, `day-strip.indicator-edge`, `day-strip.chrome`, `day-strip.cell-width`, `day-strip.press-tint-corners`, `today.pill-padding` (removed), `today.refresh.all-states`.

**Tests:** `tab-insets.test.ts` matches `/<(Animated\.)?ScrollView\b/` and asserts the list exists (Today's list is now `Animated.ScrollView`); new `stripCell` cases (4 + 1 edge). **Selectors:** none.

**Blind judging.** After set: fresh `pnpm screenshots` at `2751693` (16 of 28 key images unchanged). Judge 1 (pair 1): **B** — the player's line sooner (~115 px higher; Silovs's line above the fold on night-mixed), no pill over scores, no cropped card when scrolled, one focal point in the header, controls consistent across states; the loser had clearer "Back to last night" wording, a stable 7-column strip, more scrolling room. Judge 2 (pair 2): **A** — players first (stats at ~575 vs ~690), nothing covers scores, the Latest control one cell on every screen, calmer scrolling, dark equally good; the loser kept "which day" in one place at the top, clearer pill wording, even day columns (the Latest cell squeezes them), ~225 px of bottom chrome. **Coin flip (read after both verdicts): `before-is-A`** → pair 1 B = after, pair 2 A = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: back to 0.

Both judges named the costs: "Latest ‹ 23" is cryptic on a future day (no month), the strip's columns shift when the Latest cell appears, and the bottom chrome is heavy. **Rounds used: 36 of 40.** Polish rounds 37–40 follow; the cap stops the loop after round 40.

**Note:** the controller's and both judges' 5-hour usage limit hit during this round; resumed after the reset.

### Round 37 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: light/dark today, light-night-busy, dark-night-mixed, light-upcoming, light-empty-past, dark-api-down, light-today-step-failed, light-today-step-offline, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings, and round 36's `before/light-upcoming`. Flows: Mar 23 dock cells measured (7 × 59 dp at y=803); Sun 22 (Latest cell appears, days 51 dp; "23" shown twice); Mar 16 scrolled to the end (header scrolls away, last card ~12 dp above the dock); Oct 16 (cell labelled "Back to Mon, Mar 23", opens Mar 23); Porzingis star/hide ("None of the 6 …")/unhide; hockey game and Rust deep links; Search "ber" 412, "ins" 320; Settings 412/320; Oct 16 and Mar 16 at 320 ("Sun 18 | Latest ‹ 23"); Mar 28 dark + reduced motion, ArrowLeft → Mar 27 (focus kept, y=803, 0 animations); one Mobbin query. Overflow: Today empty at 412 and 320; elsewhere only accepted items. Browser reset; `prefs` key removed. Controller confirmed `git status` clean.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Latest cell (`latest-pill.dock-cell`; new reason: wrong-looking date, a repeated day, name ≠ label) | Only a day number: on Oct 16 "‹ 23" right after "Mon 19" reads as Oct 23; on Sun 22 "Mon 23" and "Latest 23" ~100 dp apart; on a later day the label "Back to Mon, Mar 23" lacks "Latest" (voice control); the component's comment is wrong ([Flo](https://mobbin.com/screens/b2be87ee-9bd6-4592-9a02-4fc8b92a4e1b), [MacroFactor](https://mobbin.com/screens/f8d0e547-22cd-4c2d-8710-1b8a9b2f0eb5), [monday.com](https://mobbin.com/screens/2f8c862f-1198-4b72-a213-dd37e96d1154) name the target in words). → "Latest" on top, "Mar 23" under it in `label`/`bodyStrong` (not the 20 pt numeral), chevron kept, the cell grows with its text (`stripCell` sizes days from what's left); label always starts "Latest, …"; fix the comment. Check: Oct 16, Mar 16, Sun 22 at 412, 320 and 1.3 zoom. |
| 2 | polish | Failed/offline day step | The strip stays where the tap left it (Fri 13–Thu 19) with no amber day while the content is Mar 23 (`centre` doesn't run when the shown day doesn't change); the pointer's hover tint on Mon 16 looks like a half-selection. → Re-centre on the shown day when a step settles; `page.mouse.move(0, 0)` in both step shots; cheap to skip. |
| 3 | polish | Dock height | 57 dp + 54 dp tab bar = 112 dp (12% of the screen). → Cell padding `space.xs` (~48–50 dp, targets ≥ 48); recheck 1.3 zoom and focus ring; cheap to skip. |

Seen, not counted: day columns 59 → 51 dp with the Latest cell (re-centring moves taps anyway); empty-day buttons at the top (kept on purpose); tab order chip → dock → first card (unchanged order); seed/clock items; unused tokens (logged).

**Keep:** round 36's dock; round 31's summary with rounds 32–33's fixes; round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's cards, the dark palette's roles, reduced motion.

**Implementer (opus):** commit `48ba6fc` "style(s18): round 37 — the Latest cell names its date, a slimmer dock". 82 files / 2166 tests green (2 fewer, see below), token grep empty, no server/shared diff; shots pass.
- 1 done: "Latest" + chevron on the top line, "Mar 23" under it in `bodyStrong` (the 20 pt numeral gone); the chevron on the date line made the cell 80.6 dp (only 5 days at 412), on the top line 68.5 dp; width = its text (`minWidth` one target; a 1.5-target estimate before layout, `shortcut:`); the label is always "Latest: Mon, Mar 23"; comment fixed. Measured (scratchpad script): 412 → cell at x 344, 7 × 49.1 dp days (7 × 58.8 on Mar 23); 320 → 5 × 50.4 (5 × 64); 1.3 zoom → 5 × 49.8 (5 × 63.4); no clipping; keyboard chip → day → cell, focus rings on both; the cell opens Mar 23.
- 2 done: `DayStrip` `asked` (the URL date); the re-centre runs when not disabled and reacts to `asked`/`disabled`, so a failed or offline step brings the strip back to Mar 23; both step shots move the pointer away.
- 3 done: day-cell padding `space.xs`: dock 49 dp (was 57), targets ≥ 48; its top at y=811 in every state.
- Left for later (implementer): `pillLabel` keeps its name; with the cell, days are 49.1 dp at 412 (a wider text or font drops to 5 days); check the slimmer dock at the largest font on Android.

**Elements changed:** `latest-pill.dock-cell`, `latest-pill.label`, `latest-pill.chevron-line`, `day-strip.cell-width`, `day-strip.recentre-on-failed-step`, `day-strip.cell-padding`, `today.day-dock.height`.

**Tests:** `pillLabel(shown, latest)` lost its `today` argument and always returns "Latest: <day>"; the "Back to last night"/"Back to Mon, Mar 23" cases now expect "Latest: Mon, Mar 23" (voice control); "points back to tonight" and "names the latest day when it is not last night" removed (that eyebrow wording no longer exists); red first (2 failures on the label). **Controller ruling: accepted** — the removed cases covered branches that no longer exist; the remaining 3 cover back from a later day, from months ahead, and forward. **Selectors:** unchanged. Outcome: kept.

### Round 38 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-upcoming, light-waiting, light-empty-past, dark-empty-future, dark-api-down, light-today-step-failed, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings. Flows: Mar 23 cold load; dock → Sun 22; Mar 16 scrolled to the end, "Latest: Mon, Mar 23" opens Mar 23 at the top; GS header → GS–DAL → Porzingis, star/hide ("None of the 6 …")/unhide; Search "ber" 412, "ins" 320; Settings 412/320; keyboard on Mar 16 (radio at y=811, ArrowRight → Mar 17, focus ring); Mar 28 dark + reduced motion (0 animations, 0 transitions); Oct 16 and Mar 16 at 320 in dark (5 × 50 dp days, no clipping); Mar 16 at 1280; Mar 31 (dock crosses into April); read-only `/v1/meta`; one Mobbin query. Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. Rounds 36–37 work live (dock at y=811 everywhere; the Latest cell names its date; keyboard chip → day → Latest).

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Dock at a month boundary (new reason: since round 36 the dock is the only date on a scrolled page) | Mar 31: "Mon 30 · Tue 31 · Wed 1 · Thu 2 · Fri 3 | Latest Mar 23": nothing says April ([theScore](https://mobbin.com/screens/bc93136f-e9d5-4459-a725-012fe731ae69), [FotMob](https://mobbin.com/screens/7218059e-c194-4c92-a0a4-1294045af4a0) show the month). → On the 1st only, the top line shows the short month ("Apr") in the weekday's place; label unchanged; pure `stripTopLabel(date)`, test first; cheap to skip. |
| 2 | polish | Latest cell after a tap (new reason: what lands under the finger) | The cell disappears and the strip re-centres; "Thu 26" now sits where it was, so a quick second tap opens a future day. → Ignore dock presses ~300 ms after using Latest (or until the day loads), or keep a muted non-interactive slot; cheap to skip. |

**Keep:** round 36's dock with round 37's fixes; round 31's summary with rounds 32–33's fixes; round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's cards, the dark palette's roles, reduced motion.

**Controller:** round 38 is clean, so round 39 is a full set; if it is clean too, round 40 (the last before the cap) is a breakthrough.

**Implementer (opus):** commit `85ceccd` "style(s18): round 38 — the 1st names its month, a guard after Latest". 82 files / 2170 tests green, token grep empty, no server/shared diff; shots pass.
- 1 done: pure `stripTopLabel(date)` (short month on the 1st, else the weekday) used for the strip's top line; radio/button labels unchanged (`dayLabel`). Seen only in unit tests (no shot has a 1st in view).
- 2 done: the Latest tap records the time (`latestAt` ref); `dockGo` drops day presses, arrow keys and adjust steps for `motion.tapGuard` (400 ms, new token) after it (time-based, since a cached latest day appears at once); the fallback strip keeps `go`. No test for the guard (a timestamp check in a handler).
- Left for later (implementer): a live look at Mar 31/Apr 1; a phone feel check of the 400 ms guard.

**Elements changed:** `day-strip.month-label`, `latest-pill.tap-guard`, `tokens.motion.tap-guard`. **Tests:** new, red first: `stripTopLabel` (4). None changed. **Selectors:** none. Outcome: kept.

### Round 39 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 50 `light-*.png`. Flows in light: Mar 23 cold load; dock → Mon 30 (**round 38 live**: "Fri 27 … Tue 31 · Apr 1 · Thu 2 | Latest Mar 23"), Latest back to Mar 23; Porzingis star/hide ("None of the 6 …" + Previous game day); GS–DAL (hidden Porzingis not marked) → K. Porzingis → Unhide; Search "ber" letter by letter, Tab to Clear; Mar 28 reduced motion (0 animations, 0 transitions); a dark spot check on Jan 17; one Mobbin query (nothing better). Overflow: Today empty at 412 and 320; elsewhere only accepted items (tint bleed measured: scrollWidth 364 vs 356). Browser reset; `prefs` key removed. No stray files. Rounds 37–38 work live.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| L1 | polish | Today notices (offline-banner, step-failed, step-offline) | ~29 dp under the chip but only ~12–16 dp above "Your players" (elsewhere ~32 dp between a card and the next heading): it reads as stuck to the heading. → The usual section gap below it (or split evenly); cheap to skip. |

Seen, not counted: settled items, the web-only hover tint on a cell sliding under the pointer after a re-centre, a lone "Other games (1)" tile filling the left column.

**Light Keep:** round 36's dock with rounds 37–38's fixes; round 31's summary with rounds 32–33's fixes; round 26's rows with rounds 27–28's fixes; round 22's grid with round 23's marks; round 11's cards and amber only for "yours".

**Dark critic** (fresh, after the light one). Looked at all 50 `dark-*.png`. Flows in dark + reduced motion: Mar 23 → Sun 22 → Latest back; Mar 16 scrolled (header away, dock fixed) → PIT–COL → goalies → Silovs star/hide/unhide; Search "ber" 412, "ins" 320; Settings 412/320; Mar 31 at 320 ("Apr 1"); Mar 28 → Fri 27 (0 animations, 0 transitions); keyboard focus ring in the dock; Jan 17 and Mar 16 at 1280; one Mobbin query ([Apple Sports](https://mobbin.com/screens/b40515b0-b548-4c98-b6b4-f8fb35418f45), [theScore](https://mobbin.com/screens/42e77b66-6244-4202-984b-db9d5075364c), [DAZN](https://mobbin.com/screens/42e78ff9-03ea-4db6-be9e-bf4283b8bd4c), [FotMob](https://mobbin.com/screens/835c3811-7679-4db3-b5cd-1db7f1939d23): none handles dark better). Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files. Rounds 37–38 hold up in dark. Not reproducible: once a cold load of Mar 28 showed Sat 28 at the dock's left edge before centring (two later loads centred from the first frame).

**No findings** in the dark half (L1 seen in dark too, counted once).

**Dark Keep:** round 36's dock with rounds 37–38's fixes; round 31's summary and ★; round 26's player page; round 22's grid and round 11's cards; the dark palette's roles and reduced motion.

**Merged:** 0 major, 0 medium, 1 polish (L1). **Round 39 is clean, and so was round 38 (round 39 a full set): polishing has converged for the sixth time.** Round 39's implementer does L1 if worth it; **round 40, the last round before the 40-round cap, is a breakthrough.**

**Implementer (opus):** commit `01c0587` "style(s18): round 39 — the Today notice gets a section gap". 82 files / 2170 tests green, token grep empty, no server/shared diff; shots pass. The notice is wrapped with `marginBottom: space.xl − space.md` (with the column's 12 dp gap, the usual 24 dp): notice → "Your players" ~28 dp (was ~12–16), matching card → "Other games"; header, dock and the `Notice` component unchanged.

**Elements changed:** `today.notice.spacing`. **Tests:** none (layout only). **Selectors:** none. Outcome: kept.

### Round 40 — breakthrough, lens "dark mode at night" (the last round before the cap)

**Before set:** HEAD `01c0587` (round 39's polish, committed before these shots), 28 key shots in `.superpowers/s18-staging/round-40/before/`.

**Critic** (fresh, breakthrough). Looked at all 14 dark key screens plus light-today and light-game-hockey; dark flows on Mar 16, CBJ–PIT, Rust, Search, Settings; Mar 28 → 27 reduced motion (0 animations); overflow at 412/320 (only accepted items); measured every element's computed colour and area on dark Today; prototyped the proposal by overriding colours in the live DOM in memory (shots `.playwright-mcp/r40-proto-*.png`, gitignored); one deep Mobbin query. Browser reset, localStorage `{}`. No stray files.

**Proposal (major): "lights on your players" — dark becomes a true night scheme.** Light mode recesses the score band (grey over a white body, 1.24:1: "so the score strip never outweighs the players under it", round 2); dark does the opposite: `plate` #353A41 is a lighter slab over the #1C1F22 body (1.44:1), its line in `onPlate` #F5F5F4 (the app's brightest text, brighter than the stats), the W tag a near-white block; the page #131517 is a grey sheet with cards at only 1.11:1, so at low brightness the slabs are what remains. → Dark tokens only (light byte-identical): `background` → #000000 (cards at 1.33:1); `surface` → #202327; `plate` → #0E1012 (recessed, 1.21:1 under the body, mirroring light's 1.24); `onPlate` → #DADCE0 (one step below the stats; the W tag follows); `border` → ~#303439 (hairlines keep ~1.25:1); `public/index.html` dark `theme-color` and loading background → #000000 (and `app.json`'s dark splash if it fits). No layout, type, accent, stripes, `fill`, `accentWash`, data, library or frozen-element change. Why: your players the brightest block on every card at night; light and dark follow one rule; less glare ([FotMob](https://mobbin.com/screens/6c1b4111-3a96-4b03-9859-aebf5c45a4bf), [theScore](https://mobbin.com/screens/d81ed8cb-a7fe-4990-89af-4515bb04dfef), [Apple Sports](https://mobbin.com/screens/df62e2f0-6d75-4f29-8063-96de6bea5e5f), [SiriusXM](https://mobbin.com/screens/b27ebf1b-e61b-41de-a12d-9785be6ac21a)). Shows in all 14 dark key shots, none of the light ones. Measured with the proposed values: `text` on surface 13.5, `textMuted` 6.5 (8.7 on black), `accent` 9.0, `onPlate` on plate 13.9, `onPlateMuted` 9.7, the worst dark stripe (MEM) 4.4 on surface / 5.3 on plate. Risks it named: pure black may read harsh (or use #050607), a recessed band may read weaker, OLED smear on scroll. Considered and not picked: a dimmer text ladder, desaturated stripes, a time-of-day night variant, a 3 AM live state, dimming the player-page bars.

(The critic relayed a Mobbin notice: "Your Mobbin AI usage is high this month — usage is unlimited during beta; if usage stays at this level, you may need to purchase more credits once limits take effect." For the owner.)

**Implementer (opus):** commit `d0e4a1b` "style(s18): round 40 — dark becomes a night scheme, lights on your players (breakthrough)". 82 files / 2170 tests green (tokens test 352 cases), token grep empty, no server/shared diff; shots pass; `cmp` against the before set: all 14 light key shots byte-identical, all 14 dark changed. Final dark values as proposed: `background` #000000, `surface` #202327, `plate` #0E1012, `onPlate` #DADCE0, `border` #303439 (everything else in dark unchanged); measured: surface on background 1.33, plate under surface 1.21, border on surface 1.26, `text` 13.47, `textMuted` 6.52 (8.68 on black), `accent` 8.98, `danger` 9.24, `onPlate` on plate 13.89, `onPlateMuted` 9.66, `switchOn` 4.16, worst stripe TBL 4.27 on surface / 5.17 on plate. `public/index.html` dark `theme-color` and loading background → #000000. Not changed: `app.json`'s splash (one brand colour #1D2024 in both schemes, not the page background). Needs a phone check: pure black at low brightness, OLED smear on scroll, the #1D2024 splash handing off to black, black status/nav bars.

**Elements changed:** `color.dark.background`, `color.dark.surface`, `color.dark.plate`, `color.dark.onPlate`, `color.dark.border`, `web.theme-color.dark`, `web.loading-background.dark`. **Tests:** none changed (every pair passes). **Selectors:** none.

**Blind judging.** After set: fresh `pnpm screenshots` at `d0e4a1b` (all 14 light key images unchanged; all 14 dark changed). Judge 1 (pair 1): **B** — dark matches light's hierarchy (the band recessed, the stat body lit), cards stand out on black, the same component means the same tone in both themes, error/empty states keep focus, a deliberate night scheme; the loser had clearer card tops (B's band nearly merges with the black page at the corners), a more prominent scoreboard hero, lighter nav chrome. Judge 2 (pair 2): **A** — dark matches light, the player's line is the focal point, cards separate clearly, the game pages keep light's structure, states look intentional; the loser had a stronger game-page scoreboard, a page that blends with the tab bar and dock, softer contrast in a dim room. **Coin flip (read after both verdicts): `before-is-A`** → pair 1 B = after, pair 2 A = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

## Stop

**The loop stopped at the 40-round cap** (rounds 1–40: 33 polish rounds and 7 breakthrough rounds; round 0 and the judge runs don't count). The three-in-a-row stop rule never triggered: of 7 breakthroughs, 6 won both blind judges (rounds 11, 22, 26, 31, 36, 40) and one didn't (round 35, a split, reverted). Polishing converged 6 times (after rounds 10, 21, 25, 30, 34, 39).

Summary of what changed, by breakthrough: "your side's night" per-side cards with W/L tags (11); Other games as a two-column scoreboard grid (22); the player page's last game against his season average (26); Today's "Your players" summary and ★ on favorites (31); the day dock above the tab bar (36); dark mode as a night scheme with the players lit (40).

**After the loop (next):** the project `reviewer` on the whole branch; fixes for its Critical and Important findings; a full `pnpm screenshots`; `docs/superpowers/specs/s18-shots/after/` with the same screens as `before/`; the store screenshots and graphics regenerated.

## Cap raised to 60 (owner, 2026-11-26)

After the stop at round 40 the owner raised the loop cap from 40 to 60 ("continue working when limit resets"). The whole-branch review that had started was stopped (it would review code the loop is still changing; it re-runs after the loop). The loop continues with round 41: a polish round after round 40's won breakthrough; the same rules (polish until two clean rounds in a row with the second a full set, then a breakthrough; stop after three breakthroughs in a row not won, or at round 60). Full-set rounds: every fifth (45, 50, 55, 60) and after a clean round.

### Round 41 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: dark/light today, dark-night-busy, dark-night-mixed, dark-upcoming, dark-empty-past, dark-api-down, dark-offline-banner, dark-nothing-followed, dark/light game-hockey, dark-game-basketball, dark-game-upcoming, dark/light player-skater, dark-player-basketball, dark-search-results, dark-settings, dark-settings-lists, dark-install. Flows in dark + reduced motion: Mar 16 PIT plate hover → PIT–COL → goalies → Silovs star/hide/unhide; CBJ–PIT to goalies and Did not play; Search "ber", "ins"; Settings 412/320; Mar 28 → Fri 27 (0 animations); Mar 16 at 1280; read `skeleton.tsx` (loading colours hold); one Mobbin query. Overflow: Today empty at 412/320; elsewhere only accepted items. Browser reset; `prefs` key removed. No stray files. Round 40's costs checked: the band vs black page ΔL* ≈ 4.9 (light's 3.6: not counted); the recessed scoreboard (same rule as light; not counted); the heavier dock/tab-bar slab: real, at taste level (finding 1).

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Dark dock and tab bar (`day-strip.chrome`; new reason: round 40's black page) | Both use `surface` #202327 like the cards: ΔL* ≈ 14 on black (light's chrome ≈ 5), the bottom ~105 dp is the heaviest block; a scrolled last card runs into the dock with only a 1.26:1 hairline ([theScore](https://mobbin.com/screens/d087370b-baac-45f1-8edf-27817fd44e89), [DAZN](https://mobbin.com/screens/c201be8a-81f9-4fea-a217-6d85da18e938), [FotMob](https://mobbin.com/screens/6c1b4111-3a96-4b03-9859-aebf5c45a4bf) keep the tab bar a step below the cards). → A `chrome` token (light = `surface`, byte-identical; dark = `plate` #0E1012) for the dock and the tab bar, top hairline in `border`; contrast pairs on dark `chrome`; cheap to skip. |

**Keep:** round 40's night scheme; round 36's dock with rounds 37–38's fixes; round 31's summary and ★; round 26's player page; round 22's grid and round 11's cards; reduced motion.

**Controller:** round 41 is clean, so round 42 is a full set; if clean, round 43 is the next breakthrough.

**Implementer (opus):** commit `75ba895` "style(s18): round 41 — a chrome token sets the dark dock and tab bar below the cards". 82 files / 2188 tests green, token grep empty, no server/shared diff; shots pass; all 50 light shots byte-identical (`cmp`). New `chrome` role (light #FFFFFF = `surface`; dark #0E1012 = `plate`) for the day dock and the tab bar (the Latest cell and press tints pick it up; the hairline stays `border`). Dark contrasts on `chrome`: `text` 16.3, `textMuted` 7.9, `accent` 10.9, the hairline 1.52 (was 1.26). The navigation theme's `card` unchanged (the tab bar sets its own background).

**Elements changed:** `color.chrome`, `day-strip.chrome`, `tab-bar.background`, `latest-cell.background`. **Tests:** `tokens.test.ts` gained `text`/`textMuted`/`accent` on `chrome` (plain and hover/press pairs, both schemes). Outcome: kept.

### Round 42 — critique, full set (light + dark critics)

**Light critic** (fresh). Looked at all 50 `light-*.png`. Flows in light: Mar 23 → dock to Sun 22 (no-games line with Previous/Next) → Latest back; GS header → GS–DAL through both boxes; Porzingis star/hide ("None of the 6 …" + Previous game day), unhid via Settings' Undo row; Search "ber"; Mar 28 reduced motion (0 animations); keyboard (chip → "Mon, Mar 23" radio at y=811, ArrowLeft → Sun 22, focus kept, centred); one Mobbin query (no-game-day states: none beats ours). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. Light shots byte-identical to before rounds 40–41.

**No findings** in the light half (seen, not counted: settled, seed, clock and harness items).

**Light Keep:** round 36's dock with rounds 37–38's fixes; round 31's summary and ★ with rounds 32–33's fixes; round 26's player page; round 22's grid and round 11's cards; the discipline.

**Dark critic** (fresh, after the light one). Looked at all 50 `dark-*.png`. Flows in dark + reduced motion: Mar 23 live backgrounds measured (page #000000; cards `surface` #202327; dock at y=810 and tab bar at 860 `chrome` #0E1012: round 41 working); row hover; Porzingis star/hide (star disabled, `aria-disabled`) → "None of the 6 …" → GS–DAL (hidden not marked) → Unhide; Search "ber"; Settings 412/320; Mar 16 at 320 (5 days + "Latest Mar 23"; last card ~12 dp above the dock); CBJ–PIT and Rust at 320; Mar 28 keyboard (focus at y=811, 0 animations, 0 transitions); BOS–NJD at 1280; one Mobbin query ([FotMob](https://mobbin.com/screens/6c1b4111-3a96-4b03-9859-aebf5c45a4bf), [DAZN](https://mobbin.com/screens/0e01c2b0-ae94-4fd1-a229-bd3dc690c1ac), [theScore](https://mobbin.com/screens/d81ed8cb-a7fe-4990-89af-4515bb04dfef), [Apple Sports](https://mobbin.com/screens/31114dc5-2276-4382-9724-5eec2c8b237b): the recessed game plate on black matches them). Overflow: only accepted items. Browser reset; `prefs` key removed. No stray files. Rounds 40–41 hold up in every dark shot.

**No findings** in the dark half.

**Dark Keep:** round 40's night scheme with round 41's `chrome`; round 36's dock with rounds 37–38's fixes; round 31's summary and ★; round 26's player page, round 22's grid, round 11's cards; the discipline.

**Merged:** no findings at all. **Round 42 is clean, and so was round 41 (round 42 a full set): polishing has converged for the seventh time.** Nothing to implement, so no round-42 commit. Round 43 is the next breakthrough; its before set is round 42's capture (HEAD code `75ba895`, unchanged since).

### Round 43 — breakthrough, lens "the game page after a big night"

**Before set:** HEAD code `75ba895` (round 42 had nothing to implement), 28 key shots in `.superpowers/s18-staging/round-43/before/`.

**Critic** (fresh, breakthrough). Looked at light/dark game-basketball, light-game-hockey, light-player-basketball; loaded CBJ@PIT and GS–DAL (`/game/nba-401810899`) live and read both `/v1/games/<id>` responses read-only; overflow on the game page: empty at 412, the accepted box-name ellipsis at 320; dark + reduced motion (0 animations); one Mobbin query. Browser reset, localStorage `{}`. Wrote `.playwright-mcp/r43-gsdal.png` (gitignored).

**Proposal (major): "his place in the game".** The game page's "Your players" repeats Today's tiles (Porzingis 22/7/5/29); learning that his 22 was 3rd in the game and his 7 REB tied 2nd needs scanning two 21-row tables. → On finished games, each side card's player row with a line gets round 26's comparison-row layout with the game as the yardstick: a muted header "of 21 in this game" (comparable players with a line, both teams); rows label | value (`stat`) | track | rank; bar = value ÷ the game's highest (full = game high, no mid tick); competition rank with ties ("3rd", "T-2nd"); ink when in the game's top 3, `textMuted` otherwise; a muted `DotLine` "Game highs: Flagg 32 PTS · Podziemski 10 REB · …" naming only highs held by others (omitted when he holds all). Basketball PTS/REB/AST/MIN vs everyone with a line (shooting line kept); skaters G/A/SOG/TOI vs every skater ("+1 +/−" note kept); goalies SV/SV%/GA vs the goalies who played (GA fewest first; SV% and GA rank only, no bar). Unchanged: DNP/not-in-lineup/upcoming rows, live/scheduled/postponed games, fields < 2, Today, the player page, By period, the box score, the plate, frozen elements. Pure `gameRanks(row, rows)` test first (Porzingis PTS 22 → 3rd of 21 share 0.69, REB T-2nd, AST T-5th, MIN 10th; Merzlikins 1st/1st/T-1st of 2; Silovs 2nd/2nd/T-1st with "Game highs: Merzlikins 30 SV · Merzlikins .909 SV%"); one screen-reader stop per row ("Points 22, 3rd of 21 players in this game, game high 32"); the bar drops to its own line when narrow. No new data, tokens, colours or libraries. Why: answers "how big was his part" where the eye lands; replaces a repeat of Today; one visual language with the player page ([NBA](https://mobbin.com/screens/2a85cf45-0207-498a-afe1-65473c8d3bae), [theScore](https://mobbin.com/screens/87e55e08-fe57-4d67-bce5-415ed2912fe0), [Hevy](https://mobbin.com/screens/0f91d578-7a46-466f-897c-08a505b17507)). Shows in 4 of 28 judged images. Risks it named: "of 2" goalies; side cards 60–100 dp taller (the box starts lower); a second muted line on basketball cards. Considered and not picked: a cumulative lead row in By period, a separate Game leaders card, a dot strip per stat, a team-scoring share bar.

**Implementer (opus):** commit `107ac6e` "style(s18): round 43 — his place in the game on the game page's side cards (breakthrough)". 83 files / 2212 tests green, token grep empty, no server/shared diff; 24 of 28 key shots byte-identical (only game-hockey and game-basketball changed). Built `lib/game-ranks.ts` (`gameRanks`, `ordinal`; 24 tests first), `NormalRows` `tick` and no-bar rows, a `RankedRowLine` (header "of 21 players / 36 skaters / 2 goalies in this game", rank rows, the `normalNote` line, the "Game highs" line; GA left out of highs, "fewest" label); finals only, fields ≥ 2. Measured: columns aligned at 412/320, the bar on its own line at 260; "By period" at y=555 (basketball) and 823 (hockey); cards ~100–170 dp taller.

**Blind judging.** After set: fresh `pnpm screenshots` at `107ac6e`. Judge 1 (pair 1): **A** — density (cards twice as tall; "By period" pushed from ~1180 to ~1665 px on hockey, the box off the first screen), the goalie case adds noise ("of 2 goalies", "T-1st" GA for both, bars on SV only, the decision demoted to a footnote, Game highs repeating the card above), consistency with Today's tiles, the same bars meaning something else than on the player page, a wrapped "Game highs" line with a dangling dot; the loser gave real context on basketball ("3rd in points of 21") and shared the player page's structure. Judge 2 (pair 2): **B** — the hockey ranking adds nothing ("of 2", both "T-1st"), the goalie's decision demoted, inconsistent bars (SV only; ink/grey meaning differently than on the player page), repetition (Game highs restating the card), the tight consistent card with By period and the box start on the first screen; the loser had the basketball context, the shared structure with the player page, legible dark bars. **Coin flip (read after both verdicts): `before-is-A`** → pair 1 A = before, pair 2 B = before. **Both judges picked the old version: not won — reverted** (`cd51bb2`); the code is back exactly at `75ba895` (no diff in `apps`/`packages`). A reverted breakthrough doesn't count as a change for the no-churn rule.

**Breakthroughs not won in a row: 1.** Next: round 44, another breakthrough (nothing changed since polishing converged).

### Round 44 — breakthrough, lens "a glance in bright daylight"

**Before set:** HEAD code `75ba895` (round 43 reverted), 28 key shots in `.superpowers/s18-staging/round-44/before/`.

**Critic** (fresh, breakthrough). Looked at light-today, light-night-mixed, light-night-busy, light-dnp, light-game-hockey and the whole log; measured Mar 16 tile columns (basketball 4 × 89 dp; goalie spans 107/107/71/71 on a 71.2 dp column; card inner width 356) and Instrument Sans Bold widths at 22–32 px; an in-memory prototype at 28 px (`.playwright-mcp/r44-proto-28.png`, reloaded after); overflow on CBJ@PIT at 412 empty; one Mobbin query. Browser reset, localStorage `{}`. No stray files.

**Proposal (major): "arm's-length numbers".** In glare the grey structure (page/card 1.12:1, band/body 1.24:1, hairlines) and the 12 px muted labels go first; of the solid ink, the 26 pt day title and ~18 bold winner rows in the grid outrank the player's 22 pt numbers — round 1's squint test fails. → (1) A `type.statHero` (Bold 28/32, tabular) for every tile value in `PlayerLine` (Today's side cards, the game page's "Your players", the player page's fallback tiles); labels stay `label` muted; `type.stat` (22) unchanged elsewhere (normal rows, season grid, box, plate, grid). (2) Every line on exactly 4 equal columns: basketball as now; skaters G A SOG TOI with "+1 +/−" in the muted line under the tiles (as the player page since round 27); goalies SV/SA SV% GA DEC on 4 equal columns (instead of round 3's 1.5/1.5/1/1 spans). Measured at 28 px in 89 dp: "30/33" 78 dp, "17:05" 68, ".926" 57, "OTL" ~55 (30 px makes "30/33" 83.5 and touches ".926": 28 is the ceiling). (3) A pure `heroSize(columnWidth, fontScale)`: `statHero` when a column holds ~90 dp × fontScale, else `stat` (412 → 28, 320 → 22, 412 at 1.3 → 22), test first with the new 4-column `tileColumns`/`tileSpans` expectations. Why: size survives glare; the line becomes the largest type on Today and the game page; fewer, consistent rows ([MLS player overview](https://mobbin.com/screens/d0b09f63-cdb4-4c2f-b80f-cee37b89086a)); no colour change, so dark isn't worse. Shows in 12 of 28 judged images. Costs it named: +/− no longer a headline tile; tile rows ~6 dp taller and a skater line gains a ~22 dp muted line; the player page's Last game (22) smaller than Today's (28).

**Implementer (opus):** commit `c1a6c1c` "style(s18): round 44 — arm's-length numbers: 28 px tiles on four equal columns (breakthrough)". 82 files / 2202 tests green, token grep empty, no server/shared diff; 12 key shots changed (today, night-mixed, night-busy, dnp, game-hockey, game-basketball × 2 schemes), the other 16 byte-identical. `type.statHero` (28/32) when `heroSize(column, fontScale)` finds ≥ `layout.statHeroTile` (88) × scale (the measured "30/33" is 79.7 dp + 8), else `type.stat`; a `'tiles'` column set gives every line 4 columns (skaters G/A/SOG/TOI with "+1 +/−" in the note via `normalNote`; goalies SV/SA SV% GA DEC); the season grid keeps 5; below `layout.statTileWide` (71) a goalie's SV/SA and SV% get weight 1.2/1.2/0.8/0.8 (at 320/1.3 zoom "30/33" wrapped otherwise). Measured: 28 px values at 412, the largest type on Today (title 26); clearance 9.3 dp after "30/33", 13.8 after "17:05"; 4 shared x-positions; 22 px with no wrap/overflow at 320 and 1.3 zoom. Left for later: row labels still read +/− after assists; the player page's hockey fallback tiles (4) no longer align with its 5-column season grid; no Android large-font check.

**Elements changed:** `type.statHero`, `tokens.layout.statHeroTile`, `tokens.layout.statTileWide`, `player-line.tile-size`, `player-line.tile-columns`, `player-line.goalie-spans`, `player-line.plus-minus-note`, `player.last-game.tiles` (fallback). **Tests:** `tileColumns` cases take a `'line'`/`'season'` set (lines 4, season 5/5/4; the old 5-column line cases pinned the removed layout); `tileSpans` rewritten for equal columns and the narrow fallback; new, red first: `heroSize` (5) and the `'tiles'` cases.

**Note:** both round-44 judges stopped at the 5-hour limit; resumed after the reset.

**Blind judging (round 44).** After set: fresh `pnpm screenshots` at `c1a6c1c`. Judge 1 (pair 1): **B** — at 28 px the goalie values collide ("25/27 .926", "30/33 .909" read as one string), the tile numerals nearly match the game plate's score (two focal points), the skater line complete in one row (the "+1 +/−" footnote adds a row and pushes Other games down), right density; the loser had a strict shared grid, a faster "22 PTS", and +/− consistent with the player page; "if A's goalie columns had more room, A would probably win". Judge 2 (pair 2): **A** (narrowly) — the goalie collision, no layout faults, more compact (Other games ~90 px higher on night-mixed), a cryptic "+1 +/−" footnote; the loser read faster on the NBA cards, aligned columns across cards, matched the player page; "if B gave the goalie row enough width it would probably win". **Coin flip (read after both verdicts): `before-is-B`** → pair 1 B = before, pair 2 A = before. **Both judges picked the old version: not won — reverted**; the code is back exactly at `75ba895`.

**Breakthroughs not won in a row: 2.** One more not won stops the loop. Next: round 45, another breakthrough.

### Round 45 — breakthrough, lens "a name heard on the radio" (third in a row after two not won)

**Before set:** HEAD code `75ba895` (round 44 reverted), fresh capture, 28 key shots in `.superpowers/s18-staging/round-45/before/`.

**Critic** (fresh, breakthrough). Looked at light/dark search-results, light-search-empty, light-search-favorites, light-settings, light-player-skater and every Search/Settings finding in the log; Search "merzlikens" (misspelt: "No player matches"), "berg" → Lomberg, "ins"; Settings at 412; read-only GETs (`/v1/meta`, `/v1/players/search?q=ins`, `/v1/players/<id>` for the hits, Rust, Porzingis); an in-memory DOM prototype in light/dark at 412/320 (`.playwright-mcp/r45-proto-search-*.png`); overflow only the accepted bleed. Browser reset, localStorage `{}`. Facts: search folds diacritics server-side but is substring-only; `/v1/players/<id>` carries `gameLog` (newest first) and `seasonStats`; three of the four "ins" hits have `team: null`; the API's rate limit is 120/min per IP.

**Proposal (major): a last-game column on Search results.** Rows are near-identical text (name, chip, "NHL, Defense", star) with nothing saying who just played or what he did — the only judged screen with no number, in an app about numbers. → (1) A right-aligned column per row between the name block and the star: the headline value in `type.stat` with the small `ResultTag` to its left, a muted `label` line "<STAT> · <date>" ("Last night" when it applies); headline per kind: basketball PTS, skater PTS, goalie SV; a DNP → muted "DNP"; no logged game but a season entry → the season figure muted ("15" over "PTS · 2025–26"); neither → no column; right edges aligned; row height unchanged ([DAZN](https://mobbin.com/screens/0acc1a1c-6125-44ff-bd27-5ddf7d94914e), [MLS](https://mobbin.com/screens/2c4464bc-04f9-4f22-a3e1-36b9233e4d73)). (2) Optional: when `team` is null, the meta uses the last game's side ("CBJ, Goalie"). (3) Data: `useQueries` over `/v1/players/<id>` with the player page's key `['player', id]` (the tap then opens from cache), only when the settled result has ≤ 8 players (≤ 8 requests per settled term, under the 120/min limit), a few minutes' `staleTime`; pure `searchLine(player)` test first; the same column on Search's Favorites (same `PlayerItem`); Settings untouched (no per-country player list without an API change). (4) A static skeleton while loading (reduce motion), empty on error/offline, the "Open X" label gains ", last game: win, 30 saves, Jan 17", a one-line muted fallback under the meta when the name column would drop below ~140 dp or at large font. No tokens, colours, library, API or data change. Shows in 2 of 28 judged images (search-results). Risks it named: one number can undersell a quiet game; last-known team; up to 8 extra requests; only 2 judged images change. Noted for a later critique round: the misspelling dead end (re-query with the first 4 letters on no match).

**Implementer (opus):** commit `5da6753` "style(s18): round 45 — a last-game column on Search results (breakthrough)". 83 files / 2206 tests green, token grep empty, no server/shared diff; 26 of 28 key shots byte-identical (only search-results changed); search-favorites shows the column too.
- Built: `lib/search-line.ts` `searchLine(player, today)` (last game: basketball/skater PTS, goalie SV, the W/L tag from `sideResult`, "Last night" via `dayEyebrow` else `monthDay`; DNP; no logged game → the season figure muted (goalies: SV%); nothing → null) plus the screen-reader phrase and the last game's team; `lastGameIds` (none when > 8 players); `lastGameState`. `queries.ts`: `playerQuery(id)` (key `['player', id]`) shared by `usePlayer` and the new `useLastGames(ids, fetch)` (`useQueries`, enabled once the list is settled). `PlayerItem` `last` prop: a right-aligned aria-hidden column (`ResultTag`, `type.stat` value, muted `label` caption); the row label gains ", last game: win, 30 saves, Jan 17"; meta via `playerMeta(player, line.team)`; folds into one muted line under the meta when the name would get < `layout.statLead` × fontScale. `Skeleton`'s pulse extracted as `usePulse()` (still under reduce motion) for the column's placeholder bars. Search results and Favorites pass `last`; Settings unchanged.
- Measured: Balinskis "15 PTS · 2025–26" muted, Merzlikins W 30 "SV · Jan 17", Malinski L 0 "PTS · Mar 16", Watkins L 6 "PTS · Mar 16"; team fill CBJ/COL/WSH; right edges at x=324 in both schemes; rows 60 dp as before (72–74 dp folded at 320); no overflow; "ins" → 4 detail requests, a tap on Merzlikins → 0 new requests, "er"/"an"/"is" (> 8 hits) → 0.
- Changed from the proposal: the goalie season fallback shows SV%; no new tokens (`layout.statLead`, `statColumn`/`statTile` reused); nothing while loading in the folded form.

**Elements changed:** `search.row.last-game`, `search.row.last-game.skeleton`, `search.row.last-game.narrow-fallback`, `search.row.label`, `search.row.team-fill`, `search.favorites.last-game`, `skeleton.pulse` (refactor). **Tests:** new `search-line.test.ts` (16); a cache test in `search-queries.test.ts` (one request in total); a team-fill case in `players.test.ts`. **Selectors:** search-results waits for the four rows' loaded labels; search-favorites for Porzingis's and Rust's (the column is aria-hidden).

**Blind judging.** After set: fresh `pnpm screenshots` at `5da6753`. Judge 1 (pair 1): **A** — answers how he did without a tap, one kind of value in the meta line (teams for every row), the W/L tiles and figures consistent with Today, the game and the player page, dark holds up, a scorecard rhythm; the loser led with the name, never mixed meanings (Balinskis's muted season total in a last-game column), and didn't present old games as news. Judge 2 (pair 2): **B** — fits the app's promise, consistent meta, reuses the app's parts, dark as good as light, aligned numbers; the loser had one meaning per column and calmer rows with the name in front. **Coin flip (read after both verdicts): `before-is-B`** → pair 1 A = after, pair 2 B = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: back to 0.

Both judges named the costs: the bold number competes with the name; a muted season figure shares the last-game column; old games carry the same weight as last night's. Polish rounds follow (round 46 on; round 50 is a full set).

### Round 46 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: light/dark search-results, light-search-favorites, light-search-empty, light-search-no-match, light-search-api-down, light-today, dark-night-mixed, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-settings. Flows: Search "ins" (Merzlikins → page → Back keeps the term), "merzlikens" (no match), "an" (> 8, no column), "berg" (Lomberg muted season "9"; Holmberg, Lilleberg "W … Mar 24"); CBJ@PIT → Silovs → star → Favorites "W 25 SV · Mar 16"; dark + reduced motion "lov" (0 animations), Silovs hidden; Today and the game page at 320; one Mobbin query. Measured: search name 15 px semibold, value 22 px bold. Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files. Round 45 works live (≤ 8 rule, team fill, cached tap, the 320 fold).

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Search no match (round 45's noted dead end) | "merzlikens" → "No player matches" with nothing to tap (substring-only matching). → When a ≥ 5-letter term returns 0, re-query once with its first 4 letters; show the results under a muted "No exact match for 'merzlikens'. Players matching 'merz':"; else today's message; pure `fallbackTerm(term)` test first. |
| 2 | medium | Season fallback in the column (`search.row.last-game`; new reason: measured) | A season total ("15", "9") sits in the 22 px slot that means "last game" everywhere else; muting changes only its colour. → For a season figure: no big value, one muted `meta` line "15 PTS this season" (goalies ".883 SV% this season"), right-aligned with the other captions; label kept. |
| 3 | medium | Older last games (new reason: no sense of time) | "W 30 · SV · Jan 17" (66 days old) in the same ink as "Last night"; with the live clock, rows say "Mar 16" with no year. → Pure `lineAge(gameDate, today)`: ≤ 7 days as now; older → value `textMuted` (tag unchanged); an earlier season or > ~180 days → the year in the caption and label. |
| 4 | polish | Name vs value | Name 15 px vs value 22 px (1.47×); names are `heading` 17 on Today/game ([MLS](https://mobbin.com/screens/2c4464bc-04f9-4f22-a3e1-36b9233e4d73), [DAZN](https://mobbin.com/screens/0acc1a1c-6125-44ff-bd27-5ddf7d94914e)). → Row name `type.heading`; recheck height and the 320 fold; cheap to skip. |
| 5 | polish | Hidden player | "Hidden" next to a full-ink "W 25". → Muted column when hidden; cheap to skip. |

**Keep:** round 45's column for recent games and its 320 fold; round 40's night scheme with round 41's `chrome`; round 36's dock with rounds 37–38's fixes; round 31's summary and ★; round 26's player page; round 22's grid and round 11's cards; amber only for "yours", reduced motion.

**Implementer (opus):** commit `b1ae133` "style(s18): round 46 — Search no-match fallback, season caption line, aged last games". 83 files / 2225 tests green, token grep empty, no server/shared diff; shots pass; a foreground check (light 412 and dark 320 on the seed clock, light 412 on the real clock): 0 overflow.
- 1 done: `fallbackTerm(term)` in `lib/players.ts` (first 4 letters of a ≥ 5-letter term, counting letters; null when < 2 left); the screen calls the existing `useSearch(fallback, leagues)` (key shared with typing "merz"); rows under the muted "No exact match for “merzlikens”. Players matching “merz”:"; a spinner while it loads; the plain no-match line on error/offline/nothing. "merzlikens" lists Merzlikins; "zzzzz" shows the card; "an" makes 0 player requests.
- 2 done: a season figure is one muted `meta` line on the captions' edge ("15 PTS this season", ".915 SV% this season", "20.1 PPG this season"; an earlier season "15 PTS in 2025–26"); label unchanged.
- 3 done: `lineAge` → `recent` (≤ 7 days, as now) / `older` (value muted, tag unchanged) / `dated` (earlier season or > 180 days: year in caption and label, also on a DNP; seasons split at July). Seed clock: Jan 17 and Mar 16 muted, "Last night" full ink; real clock: every row ", 2026".
- 4 skipped: findings 2–3 already lower the value's weight; Settings' `PlayerItem` rows would diverge; 17 px names risk wrapping at the 140 dp minimum. 5 done: a hidden player's value muted beside "Hidden".

**Elements changed:** `search.no-match.fallback`, `search.row.season-caption`, `search.row.line-age`, `search.row.hidden-muted`. **Tests:** new `fallbackTerm` and `lineAge` cases; `searchLine` expectations changed on purpose (gain `kind`; Jan 17 games `muted: true`; season captions "PTS/PPG/SV% this season" instead of "PTS · 2025–26"); new cases for the year on a game, a DNP, an earlier season. **Selectors:** none. `SearchLine` gained `kind: 'game' | 'dnp' | 'season'`. Outcome: kept.

### Round 47 — critique

**Critic** (fresh, critique). Looked at: light/dark search-results, light-search-favorites, light-search-empty, light-search-no-match, light-today, light-night-mixed, dark-night-busy, dark-empty-past, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-settings. Flows: Search "merzlikens" (round 46's fallback works) and "berg"; Today → Porzingis → star → Favorites "W 22 PTS · Mar 23, 2026" (live clock); Mar 16 → PIT–COL → Silovs → Hide; dark + reduced motion: Search "silovs" (hidden row), Settings lists and About, "ins" at 320 (the fold holds), Search at 1280, Today Mar 16 → Sun 15 (0 animations); Merzlikins at 320; one Mobbin query. Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Search column when muted (`search.row.line-age`/`hidden-muted`; new reason: measured, the tag outweighs the value) | With every value muted, Merzlikins's solid black W (the oldest game) is the heaviest mark in the list; in dark the #ECEDEF W block on the hidden Silovs row is the brightest thing in a row meant to be quiet; W outweighs L of the same age ([FotMob](https://mobbin.com/screens/7218059e-c194-4c92-a0a4-1294045af4a0), [Fixtured](https://mobbin.com/screens/4830c00b-60df-4c8a-be19-878827e5daf6) keep the badge quiet). → When the column is muted (older, dated or hidden), W and L both as the outline chip in `textMuted`; recent rows unchanged; no new tokens; the pair passes 4.5:1. |
| 2 | polish | Player page dates vs `lineAge` | Search says "Jan 17, 2026"; the player page "Sat, Jan 17" with no year. → Run the Last game date and log dates through `lineAge` (`dated` adds the year); cheap to skip. |
| 3 | polish | Player hero with `team: null` | Search "CBJ, Goalie"; the page "#90 Goalie". → A muted "· last played for CBJ" in the hero (or drop the fill from Search); cheap to skip. |

Seen, not counted: Settings' lists have no column (logged in round 45); no shot covers the no-match fallback (`search-no-match` types 4 letters) — a harness shot with "merzlikens" is worth adding; web hover leftovers.

**Keep:** round 45's column with round 46's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock; round 26's player page and round 31's summary; round 22's grid and round 11's cards.

**Implementer (opus):** commit `cf63b4c` "style(s18): round 47 — quiet W/L tag on muted Search rows, dated player-page days, last team in the hero". 83 files / 2229 tests green, token grep empty, no server/shared diff; shots pass.
- 1 done: `ResultTag` `quiet` (a W drawn like an L: outline in `textMuted`), set from `line.muted` in the column and the folded line (older, dated, hidden); recent rows unchanged. In the shots: Merzlikins (Jan 17) and Rust (Mar 16) outlined W; Porzingis (last night) filled W. The quiet W uses L's colours, so the existing L pairs cover it (two test cases renamed, same values).
- 2 done: `logDay(gameDate, today)` ("Sat, Jan 17", plus ", 2026" when `lineAge` is `dated`) for the player page's Last game title and every log row's label; the Recent games rows' visible "Jan 17 vs CBJ" left without the year (it would wrap; noted for later).
- 3 done: `playerRole` ends ", last played for CBJ" when there's no current team but a logged game ("#90 Goalie, last played for CBJ").
- Harness: new shot `search-fallback` ("merzlikens" → the fallback line and Merzlikins's row).

**Elements changed:** `search.row.tag-muted`, `player.dates.line-age`, `player.hero.last-team`, `harness.search-fallback`. **Tests:** new, red first: `logDay` (3), a `playerRole` no-current-team case; `tokens.test.ts` two cases renamed. Outcome: kept.

### Round 48 — critique

**Critic** (fresh, critique). Looked at: light-today, dark-night-mixed, light-game-hockey, dark-game-basketball, light-player-skater, light-player-goalie, dark-player-basketball, light/dark search-results, light-search-favorites, dark-search-fallback, light-search-no-match, light-settings, dark-empty-past. Flows on the live clock: Porzingis star → Favorites ("PTS · Mar 23, 2026"); Search "ins", "berg" → Holmberg → Back, "merzlikens" (fallback); Mar 16 → PIT–COL → Silovs hide/unhide; CBJ@PIT at 320; Settings at 412; dark + reduced motion: Settings, Mar 16 → Sun 15 (0 animations); one Mobbin query (none better than our column). Overflow: only accepted items. Browser reset; prefs restored, localStorage `{}`. No stray files. Round 47 holds up live (quiet tags, dated player-page days, "last played for").

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Player Recent games (round 47's leftover; live clock only) | The Last game title has the year, the log row "Jan 17 vs CBJ" doesn't. → When any log row is `dated`, a muted season suffix on the section title ("Recent games · 2025–26"); rows unchanged; cheap to skip. |

**Keep:** round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock; round 26's player page and round 31's summary; round 22's grid and round 11's cards.

**Controller:** round 48 is clean, so round 49 is a full set; if clean, round 50 is the next breakthrough.

**Implementer (opus):** commit `9d65c5b` "style(s18): round 48 — season beside Recent games when its rows are dated". 83 files / 2233 tests green, token grep empty, no server/shared diff; shots pass. `logSeasons(gameDates, today)` (nothing unless a row is `dated`; else the seasons covered, newest first, "2025–26, 2024–25" across a split) shown in `Section`'s existing muted `aside` beside "Recent games" (like Settings' "3 selected"), so the h2 stays "Recent games"; rows unchanged. Never visible in the seed-clock shots (no dated rows); live clock only.

**Elements changed:** `player.log.heading-season`. **Tests:** new, red first: `logSeasons` (4). Outcome: kept.

### Round 49 — critique, full set (light and dark halves)

**Critic, light half** (fresh). Looked at all 51 `light-*.png`. Flows on the live clock: Today Mar 23 → Porzingis (round 48's "2025–26" aside, "Mon, Mar 23, 2026"), star, Hide, back to Today ("None of the 6 …"), unhide via Settings' Undo; Search "ins" (column, "15 PTS in 2025–26", dated captions), Watkins → Back keeps the term; CBJ@PIT → Silovs; Mar 16 → Tue 17 on the dock → Previous game day; Other games toggle in dark + reduced motion (0 animations); one Mobbin query. Overflow: only accepted items. The usage limit stopped it partway; resumed after the reset in a fresh browser context. Browser reset, localStorage `{}`. No stray files.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Game plate date (`game.plate.date`; live clock only) | The player page says "Sat, Jan 17, 2026"; one tap opens CBJ@PIT whose plate says "Sat, Jan 17" ([Premier League](https://mobbin.com/screens/23dce6cf-7ec9-4bd5-b8a2-6adc573f8eb4), [NBA](https://mobbin.com/screens/32ab765d-2ea9-439e-bb65-eb2200c51820)). → Run the plate's date through `logDay`; seed shots unchanged; cheap to skip. |

Harness note (not a UI finding): `flow-log-to-game` clicks the Last game card, so since round 26 it no longer exercises a Recent games row; retarget it to the "Mar 16 @ WSH" log row.

**Critic, dark half** (fresh). Looked at all 51 `dark-*.png`. Flows in dark + reduced motion on the live clock: Mar 16 → Silovs star/Hide/Unhide → PIT–COL; Search "ins" at 412 and 320 (fold); Mar 23 → Sun 22 via the dock (0 animations, 0 transitions); the "2025–26" aside and "last played for" on Silovs, Merzlikins, Flagg; one Mobbin query (none beats the column). Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files.

**Findings: none.** Seen, not counted: settled, seed and clock items; the quiet W on Search vs the filled W on the Last game card judged consistent with their roles (no new reason).

**Keep (both):** round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock; round 26's player page with rounds 47–48's dates and aside; round 31's summary and ★; round 22's grid and round 11's cards; amber only for "yours".

**Controller: converged** (round 48 clean, round 49 clean as a full set). Round 49's implementer takes the polish item and the harness retarget; round 50 is a breakthrough (breakthroughs not won in a row: 0).

**Implementer (opus):** commit `d05961e` "style(s18): round 49 — year on a dated game's plate, log-to-game shot opens a Recent games row". 83 files / 2233 tests green, token grep empty, no server/shared diff; shots pass. The plate's date is `logDay(g.gameDate, localDate(new Date()))` instead of `dayLabel` (same format plus the year when `dated`; the plate's label uses the same string). `flow-log-to-game` now opens Porzingis's page and clicks the "Mon, Mar 16 … at WSH … open game" Recent games row (waits for "Mon, Mar 16" and a title ending "WSH · Our Players"); the shot shows GS 125–117 WSH with Porzingis 30 PTS.

**Elements changed:** `game.plate.date`, `harness.flow-log-to-game`. **Tests:** none new (no new logic). Outcome: kept.

### Round 50 — breakthrough, lens "the arena scoreboard: numbers as the app's typographic identity"

**Before set:** HEAD code `d05961e`, fresh capture, 28 key shots in `.superpowers/s18-staging/round-50/before/`.

**Critic** (fresh, breakthrough). Looked at the light key screens plus waiting, scheduled-night and dark-today; flows: Mar 16 → PIT–COL → Silovs, Rust, Flagg via GS–DAL, Settings, Search "ins", Jan 17 in dark + reduced motion, 412 and 320; in-memory prototypes with Instrument Sans's width axis (wdth 75) (`.playwright-mcp/r50-proto-*.png`, pages reloaded after); one Mobbin query. Overflow: only accepted items. Browser reset, localStorage `{}`.

**Proposal (major): "scoreboard numerals".** All figures share the text's normal-width face: the player's 22 px numbers are outranked by the 26 px date title, and nothing marks it as a sports app. Round 44 tried 28 px and lost on room (goalie values collided). A condensed face gives the size without the width ([NBA top performers](https://mobbin.com/screens/2a85cf45-0207-498a-afe1-65473c8d3bae), [NFL game leaders](https://mobbin.com/screens/87520593-ebb3-4668-801d-d0ce87517679), [adidas Running](https://mobbin.com/screens/bf2b978e-c0ec-4df9-aa77-71affc711038)). → (1) New `FONTS.numeral`: Instrument Sans Condensed Bold (same family, wdth 75, OFL), a static TTF under `apps/mobile/assets/fonts/` in the existing `useFonts` map. (2) `type.stat` 22/26 → numeral 28/30 (tiles on Today and the game's "Your players", the player page's comparison rows, Search's column). (3) New `type.statSmall` numeral 22/24 for `PlayerLine`'s `small` figures (season grid). (4) `type.scoreLarge` (the plate) 34/38 → numeral 44/46, cap kept. (5) Unchanged: labels, names, side-card headers, tables (box score, By period, Recent games), the Other games grid (prototyped, looked spindly), colours, frozen elements. Measured widths (normal 22 → condensed 28): "30/33" 61.2 → 58.5, "17:05" 53.5 → 53.6, ".926" 45.0 → 44.3, "143" 34.9 → 34.8; goalie gaps unchanged (42 dp at 412, 14 at 320); 28 is the ceiling (30 touched Rust's track). Shows in 18 of 28 judged images. Costs: rows ~4 dp taller; may read as a second face; one more font file gates web first paint; the skeleton struts must follow the new line heights.

**Controller ruling:** `@expo-google-fonts/instrument-sans` has no condensed cut, so the implementer may fetch the OFL static file from the family's public source (Google Fonts / the upstream repo), or instance the variable font with fontTools in a throwaway venv in the scratchpad; no system-wide installs; the source URL and the OFL licence go beside the file. If neither works, the round stops and is logged as not built.

**Implementer (opus):** commit `331bd64` "style(s18): round 50 — scoreboard numerals in Instrument Sans Condensed Bold (breakthrough)". 83 files / 2233 tests green, token grep empty, no server/shared diff; shots pass.
- Font: the upstream static file, unmodified (https://github.com/Instrument/instrument-sans/blob/7fa22308a3d0c94ee2b3cd537a1196b65db34a3e/fonts/ttf/InstrumentSansCondensed-Bold.ttf, 87,980 bytes), at `apps/mobile/assets/fonts/` with `OFL.txt` and a README line (source and sha256); google/fonts ships only the variable font; no instancing needed.
- Built: `FONTS.numeral` in the `useFonts` map; `type.stat` numeral 28/30; new `type.statSmall` numeral 22/24 for `PlayerLine`'s `small` figures; `type.scoreLarge` numeral 44/46. Skeleton struts unchanged (none follow `stat`/`scoreLarge`).
- Beyond the proposal (**Ruling: accepted**, both keep an existing token promise): `layout.normalValue` 60 → 64 (tabular "17:05" is 62.8 dp at 28 px; clears Rust's track by ~10 dp), so `normalTrack`'s geometry test expects 180/88/42 instead of 184/92/47 (same three cases); `layout.scoreMaxScale` 1.3 → 1.2 so the plate's "137" stays ≤ 79 dp at font scale 2 (its promise: two 3-digit scores on a 360 dp phone).
- Measured (tabular, 22 → 28 condensed): "30/33" 62.6 → 64.6, ".926" 45.9 → 48.8, "143" 39.6 → 42.0, "17:05" 59.1 → 62.8, "OTL" 44.2 → 37.1; goalie gaps 44.2 → 42.2 (412), 16.6 → 14.6 (320); the plate "137" 61.2 → 66.0; the face has `tnum` ("111" = "000" = 42.0); overflow identical everywhere; only the five pre-existing goalie wraps at 320 zoom 1.3; upcoming, empty-past, api-down, settings, install byte-identical; 18 key shots changed.

**Elements changed:** `type.numeral`, `type.stat`, `type.stat-small`, `type.score-large`, `layout.normal-value`, `layout.score-max-scale`. **Tests:** `normalTrack`'s three expected values (above). **Selectors:** none.

**Blind judging.** After set: fresh `pnpm screenshots` at `331bd64`. Judge 1 (pair 1): **B** (modest) — the player's line reads as one numeral block, the game header looks like a scoreboard, identity without logos, tidier comparison rows, dark equally good; the loser had one numeral style everywhere (B's header/grid/table scores stay regular), a quieter season block, and calmer W/OTL in the DEC column. Judge 2 (pair 2): **A** — the player's line is the biggest, darkest thing in the card, the plate has a focal point, figures set apart from labels, a consistent two-level rule (condensed headlines, regular tables), identity; the loser was calmer in one family, without the rough joins (condensed "1" beside "2.5×", W/OTL in DEC, tall "0"/"6" beside the boxed L in Search) and more compact (night-mixed shows one more grid row). **Coin flip (read after both verdicts): `before-is-A`** → pair 1 B = after, pair 2 A = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

Costs named by the judges, for the polish rounds: condensed capitals ("W", "OTL") in the DEC tile look heavy; the condensed value beside a regular-face ratio ("2.5×") or the boxed W/L tag in Search; the season grid competes with Last game; a few dp of height on night-mixed.

### Round 51 — critique (polish after the won breakthrough)

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, light-game-hockey, dark-game-basketball, light-player-skater, light-player-goalie, dark-player-basketball, light/dark search-results; Settings at 320 and Sun Mar 15 (dark) live. Flows: Mar 16 → PIT–COL → Silovs star/Hide/Unhide; Search "lov" ("W 25 SV · Mar 16, 2026" live); dark + reduced motion Jan 17 and Mar 16 → Sun 15 (0 animations); overflow at 412 and 320, and 320 zoom 1.3 on CBJ@PIT and GS–DAL; one Mobbin query. Overflow at 412/320: only accepted items. Browser reset, zoom cleared, localStorage `{}`. No stray files. Round 50 holds up at normal sizes; its costs break only at large font.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Game plate at 320 zoom 1.3 (`type.score-large`; new reason: measured collision from round 50) | GS–DAL: "137" ends at x=122, "Final/OT" starts at 120; "131" starts at 198, the status ends at 200 — reads "137Final/OT131" ([Apple News](https://mobbin.com/screens/8e94abb0-4fcc-46e0-b00d-b09952fb826f), [Apple Sports](https://mobbin.com/screens/953205ab-e643-42d3-a03f-4b177ec74396)). → Measure the score row; when the scores, status and gaps don't fit, move "Final/OT · NBA" to the line under the scores beside the date (scores stay 44); or step the scores to `type.stat`. Check: the plate leaves the overflow list, no intersection. |
| 2 | medium | Goalie line at 320 zoom 1.3 (Today and game; never logged) | "30/33" wraps to "30/3" over "3", "23/26" to "23/2" over "6"; DEC an orphan row — a wrong figure. → Tile values never wrap (`numberOfLines={1}`); when a column is narrower than the value needs, that line uses `type.statSmall`; or a 2×2 goalie layout. Check: one line box per value. |
| 3 | polish | DEC tile (judges' cost) | "W"/"OTL" in the condensed numeral face read as heavy pseudo-numbers; the W repeats the header's tag. → Non-numeric tile values in the text face (Instrument Sans Bold) at the same size and baseline; cheap to skip. |
| 4 | polish | Player Last game row (judges' cost) | 12 px regular "2.5×" against a 28 px condensed "1". → Move the ratio under the delta as a muted "2.5× avg"; cheap to skip. |

Seen, not counted: the season grid vs Last game (hierarchy holds); the boxed tag beside the Search value (fine at 412); the 14 dp goalie gap at plain 320 (unchanged); a brief blank on a fresh dark web load (round 50's named font cost); web hover leftovers. Zoom 1.3 on web also narrows the layout, so findings 1–2 may be milder on a phone at font scale 1.3.

**Keep:** round 50's numerals at normal sizes; round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock and round 31's summary; round 26's player page, round 22's grid and round 11's cards; amber only for "yours".

**Implementer (opus):** commit `c627f2e` "style(s18): round 51 — plate status under the scores when they don't fit, one-line tile values". 83 files / 2243 tests green, token grep empty, no server/shared diff; shots pass.
- 1 done (scores stay 44): pure `plateFits(row, center, sides, gap)` in `lib/game-page.ts` (test first, 5): when 2 × the widest side + the status + two gaps doesn't fit, "Final/OT · NBA · <date>" goes on one line under the scores (status bold). GS–DAL at 320 zoom 1.3 (190 dp row, needs 209): intersections 4 → 0, no overflow; the date can wrap to a third line (the dot line's usual wrap). Plain 320 still fits (264 ≥ 209).
- 2 done (`type.statSmall`, not 2×2: less code, goalie columns stay aligned with skaters'): every tile value `numberOfLines={1}`; pure `tilesFit(width, spans, n, pad, needs)` in `lib/stat-table.ts` (test first, 5): when any value at `type.stat` is wider than its column, the whole line drops to `statSmall`. CBJ@PIT at 320 zoom 1.3: "30/33", "23/26" one line at 22 px (50.7 dp); no wrapped or clipped value in 21 page × width runs. Widths measured with BoxName's hidden full-width copy, moved into a shared `components/measure.tsx` (BoxName unchanged in behaviour; Android squeezes visible text, so the hidden copy is needed).
- 3 done: an all-capitals tile value (W/L/OTL/SO) uses Instrument Sans Bold at the same size and line height; "OTL" 56.2 dp (fits at 412; the fit check covers narrow widths).
- 4 done: "2.5× avg" as a muted label line under the delta; the delta column gets a minimum width instead of a fixed one (47.3 vs 48 dp); Rust's G row ~4 dp taller.
- Shots at 412: 8 of 28 key shots changed (light/dark game-hockey, night-mixed, night-busy: DEC letters; light/dark player-skater: the ratio); the other 20 byte-identical, including the plates.

**Elements changed:** `game.plate.status-wrap`, `tile.value.fit`, `tile.value.one-line`, `tile.value.letter-face`, `player.normal-rows.ratio`, `dot-line.lead`, `measure` (refactor). **Tests:** new, red first: `plateFits` (5), `tilesFit` (5). **Selectors:** none. Left: Android at large font; a value that can't fit even at `statSmall` now ends in "…"; a hidden measuring copy per tile line. Outcome: kept.

### Round 52 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-game-hockey, dark-game-basketball, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, dark-settings, light-empty-past. Flows (live clock): Mar 16 → PIT–COL → Silovs star/Hide/Unhide; Search "ins" at 412/320; Settings at 412/320; dark + reduced motion Jan 17 → Sun 18, Other games toggle (0 animations); 320 zoom 1.3 on CBJ@PIT, GS–DAL, Rust; one Mobbin query. Overflow: only accepted items; round 51's fixes work at zoom 1.3. Browser reset, zoom cleared, localStorage `{}`. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Tile lines at large font (the orphan part of round 51's finding 2) | When `tileColumns` gives fewer columns than tiles, the last tile sits alone: at 320 zoom 1.3 Porzingis "22 PTS / 7 REB / 5 AST" over a lone "29 MIN", goalies "W DEC" alone; by the code, a 360 dp phone at font scale 1.3 gives 3 columns, so basketball/goalie lines are 3 + 1 and skaters 3 + 2 ([NBA](https://mobbin.com/screens/2a85cf45-0207-498a-afe1-65473c8d3bae), [NFL](https://mobbin.com/screens/12c02185-8ba4-4254-83c0-f480dc5b7994)). → Balanced rows: below the full count, `n = ceil(tiles / ceil(tiles / n))` (4 → 2 × 2, 5 → 3 + 2); pure `balancedColumns(tiles, n)` red first: (4,3) → 2, (5,4) → 3, (5,3) → 3, (4,4) → 4; `tileSpans`/`tilesFit` run on the new `n`. Check: 2 × 2 at 320 zoom 1.3; 412 shots byte-identical. |
| 2 | polish | Wrapped `DotLine` (plate status, player hero) | A wrapped line ends in a stray "·" ("Final/OT · NBA ·", "Age 34 ·"). → Hide a part's dot when the next part starts on a lower row (`onLayout` y); or, for the plate only, always put the date on its own line in the stacked form; cheap to skip. |

Seen, not counted: "OTL" in the text face is the widest value (round 51, no new reason); Rust's "+0.60" centred as a pair with "2.5× avg" (round 51); Flagg has no flag (seed); web hover leftovers; logged items.

**Keep:** round 50's numerals with round 51's fixes; round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock and round 31's summary; round 26's player page, round 22's grid and round 11's cards; amber only for "yours"; reduced motion still.

**Implementer (opus):** commit `f9164cf` "style(s18): round 52 — balanced tile rows, no stray dot on a wrapped dot line". 84 files / 2257 tests green, token grep empty, no server/shared diff; all 102 shots byte-identical to round 51's at 412.
- 1 done: pure `balancedColumns(kind, tiles, n)` in `lib/stat-table.ts` (red first, 9 failing then green): below the sport's full column count `ceil(tiles / ceil(tiles / n))`, at full width the sport's columns (it takes `kind` so Rust's 7-tile season grid keeps 5 columns at 412 under the last game). `TileGrid` runs `tileColumns` then `balancedColumns`; `tileSpans`/`tilesFit` use the new `n`. At 320 zoom 1.3 on seven pages: basketball and goalie lines 2 + 2, skaters 3 + 2, no wrap, clip or overflow. At plain 320, skater lines now 3 + 2 instead of 4 + 1.
- 2 done: `DotLine` records each part's box; pure `keepsDot(boxes, i)` in `lib/dot-line.ts` (5 tests, red first) hides a part's dot (opacity 0, room kept so the line can't flip) when the next part starts ≥ half a part-height lower. The kept room put a wrapped centred plate line 4.7 px off-centre, so the stacked plate now puts "Final/OT · NBA" on one line and the date on its own line (the inline plate at 412 unchanged). Rust's hero ends "Age 33", "FG 8–13 · 3PT 1–5" wraps without a dot; checked at 246, 320, 412.

**Elements changed:** `tile.columns.balanced`, `dot-line.wrap-dot`, `game.plate.stacked-date-line`. **Tests:** new `balancedColumns` and `keepsDot` suites; none edited. Left: 7-tile season grids at 320 zoom 1.3 go 3 + 3 + 1 (unavoidable at 3 columns); Android at large font. Outcome: kept.

### Round 53 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-game-hockey, dark-game-basketball, light-player-skater, light-player-goalie, dark-player-basketball, light/dark search-results, dark-settings, light-empty-past. Flows (live clock): Mar 16 → PIT–COL (whole box) → Silovs star/Hide/Unhide; dark + reduced motion: dock Mon 16 → Tue 17 → "Next game day", Other games toggle (0 animations); Search "ins" at 412/320; Settings at 412/320; CBJ@PIT, Merzlikins, Flagg, Rust at 320; Today at 320/360/412 with zoom 1.3; CBJ@PIT at 1280; one Mobbin query. Overflow: only accepted items. Browser reset, zoom cleared, localStorage `{}`. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | Today side-card header at large font (`today.plate.status-stack`; new reason: never checked at large font) | At 360 zoom 1.3 the GS card's "Final / NBA" drops to its own row under the W tag, right-aligned in a narrow box, while the PIT card below stays inline; at 320 zoom 1.3 the matchup breaks inside the score ("GS 125–117 @" / "WSH") (`flexWrap` + `space-between` in `game-card.tsx`) ([NFL](https://mobbin.com/screens/dc9dadc9-0b16-408f-92dd-64dcc0bdd018), [DAZN](https://mobbin.com/screens/c201be8a-81f9-4fea-a217-6d85da18e938)). → When the header row doesn't fit (measure, or reuse `plateFits`), the status as one muted `DotLine` "Final · NBA" under the matchup at its left edge; the inline stack when it fits; "GS 137–131 OT" and "@ DAL" each unbreakable. Check: 360/320 zoom 1.3; 412 shots byte-identical. |
| 2 | medium (phone check) | Game and player page bottoms on Android | The stack screens' scroll content pads only with the gutter, no `insets.bottom` (controller confirmed by grep: only `(tabs)/_layout.tsx` uses the insets); Android is edge-to-edge, so the last box row or the oldest Recent games row can sit under the nav bar. → `paddingBottom: gutter + insets.bottom` on the game page, player page and their not-found/error variants; pin it in a test beside `tab-insets.test.ts`. |
| 3 | polish | Wrapped `DotLine` after a width change (`dot-line.wrap-dot`; new reason: the hidden dot goes stale) | After wrapping at 320 zoom 1.3 and widening to 380, the parts share one row but the dot stays hidden (RN-web's `onLayout` reports size, not position). → Decide dots from widths: the part widths and the line width into a pure line-filling function; `keepsDot` reads it; test first ([59, 68, 70], gap 21: width 300 one row, width 200 hides the second dot). |

Seen, not counted: the back arrow at 1280 (round 6, skipped); the 14 dp goalie gap; the no-games line (round 42); Flagg's seed data; web hover leftovers; the font first paint (round 50's cost).

**Keep:** round 50's numerals with rounds 51–52's fixes; round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock and round 31's summary; reduced motion; round 26's player page, round 22's grid and round 11's cards; amber only for "yours".

**Implementer (opus):** commit `1990eeb` "style(s18): round 53 — status under the matchup when a Today header is full, bottom inset on stack pages, dots from widths". 85 files / 2266 tests green, token grep empty, no server/shared diff; all 103 shots byte-identical to round 52's at 412; a foreground check printed "ALL CHECKS PASS".
- 1 done: the card measures the matchup, the status stack and the header (`Measure`); pure `lineRows([lead, status], space.md, width)` decides (not `plateFits`: its two-equal-sides shape doesn't fit); when full, "Final · NBA" is one muted `DotLine` under the matchup at its left edge (a card without a W/L tag gets the status as the bold lead, as on the plate); "GS 137–131 OT" and "@ DAL" held together with non-breaking spaces. Mar 23/Mar 16 at 360 and 320 zoom 1.3: stacked where needed (PIT inline at 360), status x = matchup x (96.1), breaks only before "@". The team stripe now runs beside both lines.
- 2 done: game and player scroll content `paddingBottom: gutter + insets.bottom`; `PageMessage`/`ErrorPage` take an optional `bottom` the stack pages pass (tab screens 0).
- 3 done: `DotLine` stores part widths and the line width; `keepsDot(rows, i)` reads `lineRows`; Rust's facts at 320 zoom 1.3 → no dot after "Age 33"; widened to 380 → the dot shows again.

**Elements changed:** `today.card.status-wrap`, `today.card.matchup-nobreak`, `stack.bottom-inset`, `dot-line.wrap-dot` (width-based). **Tests:** `dot-line.test.ts` rewritten for the new signature (6 `lineRows` incl. the spec case, 5 `keepsDot`); new `stack-insets.test.ts` (3); all seen failing first. **Ruling:** round 52's "taller lead part on the baseline" case removed with the height logic it tested (added on this branch, now gone); coverage of the dot rule moves to `lineRows`/`keepsDot`. Left: Android checks of the bottom inset and the stacked header at font scale 1.3; the loading skeleton has no bottom inset; web whole-pixel rounding (`shortcut:` comment in `lib/dot-line.ts`). Outcome: kept.

### Round 54 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-game-hockey, dark-game-basketball, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, dark-settings, light-empty-past, light-upcoming, dark-api-down. Flows (live clock): Mar 16 → PIT–COL → Silovs star/Hide/Unhide; Search "ins" at 412/320; Settings at 412/320; Mar 16 → Tue 17; dark + reduced motion Jan 17 → Sun 18 (0 animations, 0 transitions); 360 zoom 1.3 on CBJ@PIT and Flagg; 320 zoom 1.3 Today Mar 16 dark (round 53's stacking works); Mar 16 at 1280; one Mobbin query (none better). Overflow: only accepted items. The usage limit stopped it partway; resumed in a fresh browser context. Browser reset, zoom cleared, localStorage `{}`. No stray files.

**No major or medium findings.** Rounds 51–53's large-font fixes hold up live.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Today day title (never logged) | The title can wrap between month and day, leaving the number alone ("Monday, March / 16" at 320 zoom 1.3; by width also "Wednesday, September 30" at plain 320). → A non-breaking space between month and day; 412 shots byte-identical; cheap to skip. |

Seen, not counted: the font first paint (round 50's cost); "played." wrapping at 320 zoom 1.3 (natural); box header rows scroll away (round 19 L4, skipped); accepted ellipses; seed data; the no-games line (round 42); web hover leftovers; dock game-day marks need an API change (`/v1` has only `prevGameDate`/`nextGameDate`).

**Keep:** round 50's numerals with rounds 51–53's large-font fixes; round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome` and round 36's dock; round 31's summary and ★; round 26's player page, round 22's grid and round 11's cards; reduced motion.

**Controller:** round 54 is clean, so round 55 is a full set; if clean too, round 56 is a breakthrough.

**Implementer (opus):** commit `d818c1d`. 85 files / 2266 tests green, token grep empty, no server/shared diff; all shots byte-identical. `dayTitle()` in `lib/format.ts` puts a no-break space between month and day (reads as a space). **Elements changed:** `today.header.title-nobreak`. **Tests:** the `dayTitle` test expects the no-break space (stricter, same coverage). **Selectors:** none (Playwright treats it as whitespace). Outcome: kept.

### Round 55 — critique, full set (light and dark halves)

**Critic, light half** (fresh). Looked at all 51 `light-*.png`. Flows (live clock): Search "rust", star → Oct 16 → PIT@COL → Rust Hide/Unhide; Mar 16 → Sun 15; Mar 23 → GS–DAL; Search "ins" at 412/320; Settings at 412, 320, 320 zoom 1.3; 320 zoom 1.3 on Today Mar 23, Flagg, GS–DAL, CBJ@PIT; dark + reduced motion Other games toggle (0 animations); one Mobbin query. Overflow: only accepted items (plus the web search input's intrinsic width at 320 zoom 1.3). Browser reset, localStorage `{}`. No stray files.

**Critic, dark half** (fresh). Looked at all 51 `dark-*.png`. Flows in dark + reduced motion: Mar 16 → PIT–COL (to the page bottom) → Silovs star/Hide/Unhide; Search "ins" at 412, "ber" at 320; Settings at 412/320; Jan 17, CBJ@PIT, Rust at 320; 320 zoom 1.3 and 360 at zoom 1.0/1.15/1.3 on GS–DAL and CBJ@PIT; Other games toggle (0 animations), Mon 16 → Tue 17; one Mobbin query. Overflow: only accepted items; the By period scroller measured separately (the check skips horizontal scrollers). Browser reset, localStorage `{}`. No stray files. Dark-specific: nothing new.

**Merged findings:**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium (both halves) | Game "By period" at large font (`period-table.tsx`; never measured at large font) | Team column 48 × fontScale and cells ≥ 36 × fontScale in one horizontal scroller with no hint: an OT/SO game needs 264 × fontScale (343 dp at 1.3 vs 304 on a 360 dp phone), so **T is scrolled off**; CBJ@PIT reads "1 2 3 OT" as if tied, GS–DAL loses OT and T; a 5-cell game clips at 320 from 1.15 ([Apple News](https://mobbin.com/screens/2e83247d-f86d-4f35-be3f-af3ee4d4d09b), [X](https://mobbin.com/screens/5e88f2d2-87f8-4cfc-bce6-a32555eabaf8), [NFL](https://mobbin.com/screens/a03f0f32-294b-47d3-9585-84be42411bc1), [NBA](https://mobbin.com/screens/7e5b2f79-c2bd-4685-bb53-7a62e70673e6), [Fixtured](https://mobbin.com/screens/f38fb580-c136-492b-9f76-141acbcd67fb)). → Pin the team column left and T (with its hairline) right outside the scroller, only the period cells scroll; reuse the box score's edge fade / › hint when they scroll (a cheaper step: content-sized cells ~28 × fontScale). Check: T visible at font scale 1.3 at 360 and 320 for OT/SO and regulation games; 412 shots byte-identical. |
| 2 | polish (light) | Settings country meta at large font | "NHL 6, NBA / 1" leaves the count alone. → A no-break space between league and count; cheap to skip. |
| 3 | polish (dark) | Basketball season grid order | GP, MIN, PTS, REB / AST, FG%… while every other basketball line reads PTS, REB, AST, MIN. → GP, PTS, REB, AST, MIN, FG%, 3P%, FT% (display order only, still 4 + 4); cheap to skip. |

Seen, not counted (both): settled, seed and clock items; accepted ellipses and bleed; Hide/Unhide not restoring a star (round 2's design); the Favorites aside during Undo; web hover leftovers; the amber dark switch track (round 4); Settings' lists without the column (round 45).

**Keep (both):** round 50's numerals with rounds 51–53's large-font fixes; round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome` and round 36's dock; round 26's player page and round 31's summary; round 22's grid and round 11's cards; amber only for "yours"; reduced motion.

**Controller:** not clean (one medium), so polish continues; round 56 is a critique round.

**Implementer (opus):** commit `65fbf94` "style(s18): round 55 — …". 85 files / 2267 tests green, token grep empty, no server/shared diff; of 102 shots only light/dark player-basketball changed (finding 3); a first run had a blank box stats pane on dark-game-ot (a timing flake; the rerun matched round 54 exactly). A foreground check printed "ALL CHECKS PASS".
- 1 done: `period-table.tsx` is one accessible row in three parts: a fixed team column, a horizontal period scroller (flex = number of periods, snapping to cells), and T with its hairline (flex 1, ≥ one cell). When the periods fit, cells are as wide as before (412 unchanged); when they overflow, the existing `cutMask` covers cut periods and the box score's › (pulled out as an exported `MoreHint`, the box score unchanged) sits in the header. One screen-reader stop with the full `periodTableLabel`. At 360@1.3 (277 px) and 320@1.3 (246 px): CBJ@PIT, GS–DAL and PIT–COL all show T on screen (ends at x=249/277, 218/246); PIT–COL at 246 px is 2 px short so period 3 sits under the › (web zoom also scales the gutters).
- 2 done: the Settings country meta joins league and count with a no-break space. 3 done: basketball season tiles GP, PTS, REB, AST, MIN, FG%, 3P%, FT% (4 + 4).

**Elements changed:** `game.period-table.pinned-team`, `game.period-table.pinned-total`, `game.period-table.scroll-hint`, `stat-table.more-hint` (refactor), `settings.country-meta.nobreak`, `player.season-grid.order`. **Tests:** three `seasonCells` basketball cases changed on purpose (MIN after AST, same coverage); a new `cutMask` case for gapless cells. **Selectors:** none. Left: Android at font scale 1.3 (snapping, the T column's min width); the box stats pane can be blank in a shot before it's measured. Outcome: kept.

### Round 56 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-game-hockey, light-game-regulation, light-game-ot, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings, light-empty-past. Flows (live clock): Mar 16 → PIT @ COL → Silovs star/Hide/Unhide; Search "ins" at 412/320; Settings at 412/320; CBJ@PIT, GS–DAL, Merzlikins, Today Mar 16 at 320; dark + reduced motion Jan 17 → Sun 18 (0 animations, 0 transitions); one Mobbin query. Overflow: only accepted items; the By period scroller measured separately. Browser reset, localStorage `{}`. No stray files.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | medium | By period when the periods fit exactly (`game.period-table.pinned-total`; new reason: measured sub-pixel false overflow from round 55) | T's `borderLeftWidth: hairline` counts in its flex basis, so the periods pane gets ~0.83 px less than its cells' minimum; at plain 320 the pane is 179.17 vs 180 needed and `cutMask` hides the last period behind ›: CBJ@PIT "1 2 3 OT ›" (SO hidden, CBJ sums 3 vs T 4), GS–DAL loses OT (126 vs 137–131). By arithmetic also 360 dp at font scale 1.15 (304 inner: periods get 206.5 vs 207). Before round 55 these fit ([Apple News](https://mobbin.com/screens/2e83247d-f86d-4f35-be3f-af3ee4d4d09b), [X](https://mobbin.com/screens/5e88f2d2-87f8-4cfc-bce6-a32555eabaf8), [Fixtured](https://mobbin.com/screens/f38fb580-c136-492b-9f76-141acbcd67fb)). → Keep the hairline out of the flex share (an absolute rule at T's left edge, or `marginLeft: -hairline`), or let the fit allow one hairline (`cutMask` 0 when overflow ≤ `hairline`); a pure check test first: inner 264 (320 plain) and 304 at 1.15 with 5 periods → no mask; 1 px narrower still masks. Check: CBJ@PIT and GS–DAL at plain 320 show SO/OT and T with no ›; 412 shots byte-identical. |

Seen, not counted: your-player box rows wrapping at 320 (intended); the NHL-standard goalie season order; period spacing at 412 and T's x by period count (pre-round-55); web hover leftovers; Jan 17's per-side cards (round 11); seed data; Hide/Unhide and the star (round 2).

**Keep:** round 50's numerals with rounds 51–53's fixes; round 55's pinned columns once the hairline no longer costs a column; round 45's Search column with rounds 46–47's fixes; round 40's night scheme, round 41's `chrome`, round 36's dock; round 26's player page, round 31's summary, round 22's grid and round 11's cards; amber only for "yours".

**Implementer (opus):** commit `1c29d09` "style(s18): round 56 — By period periods that fit but for T's hairline show whole, no ›". 85 files / 2269 tests green, token grep empty, no server/shared diff; all 103 shots byte-identical to round 55. `cutMask` (`lib/stat-table.ts`) returns 0 when the last column ends within `layout.hairline` of the pane edge (chosen over moving T's hairline out of the flex share, which would shift the 412 cells by sub-pixels; the box score shares the tolerance, no shot changed). Test first (`it.each`, both cases failing before): 5 periods in inner 264 (plain 320) and 304 (360 at 1.15) → no mask; 263 and 303 still mask. Measured: plain 320 CBJ@PIT and GS–DAL (pane 179.17 / 180) show every period and T, no ›; at 360/320 zoom 1.3 T stays on screen (x 213–249/277, 182–218/246) and › shows only on real overflow (PIT–COL at 320 zoom 1.3 overflows 2.25 px, still masks). The scroller can still move < 1 px at exact fit (invisible).

**Elements changed:** `stat-table.cut-mask.tolerance`. **Tests:** one new `it.each`. Left: font scale 1.15 can't be emulated on web (pure test only); Android at large font. Outcome: kept.

### Round 57 — critique

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-game-hockey, light-game-ot, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings, light-empty-past, dark-api-down. Flows (live clock): Mar 23 → GS–DAL (whole box) → Porzingis star/Hide/Unhide; CBJ@PIT at 320 (round 56's fix holds: SO and T, no ›) and at 360 zoom 1.3 ("1 2 3 › T" as designed); Today Mar 16, Search "ins", Settings, Merzlikins at 320; dark + reduced motion Jan 17 → Sun 18 and the Other games toggle (0 animations); 412 zoom 1.3 dark on GS–DAL and Today; one Mobbin query. Overflow: only accepted items. Browser reset, zoom cleared, localStorage `{}`. No stray files.

**No major or medium findings.** Rounds 50–56 hold up live.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Game page scrolled into the box score (`game.header`; round 20 left it empty, never judged against scrolling) | Deep in the box nothing on screen says the score; the bar beside ← is an empty 64 dp strip ([NBA](https://mobbin.com/screens/cebf4f9b-db58-46a7-840f-cff431fb1cfc), [Apple Sports](https://mobbin.com/screens/31114dc5-2276-4382-9724-5eec2c8b237b), [FotMob](https://mobbin.com/screens/6b4079e1-8bdc-4bb1-b2ee-763cf985b190), [theScore](https://mobbin.com/screens/87e55e08-fe57-4d67-bce5-415ed2912fe0)). → Once the plate's bottom passes under the header, a compact "GS 137–131 DAL" (winner in ink, loser muted), no fade under reduced motion, `aria-hidden`; empty before, so seed shots stay byte-identical; cheap to skip. |

Seen, not counted: seed and clock items; web hover leftovers; the font first paint; the "Did not play" divider; box names wrapping at zoom 1.3 (intended); round 26's comparison rows; round 2's star on Hide.

**Keep:** round 50's numerals with rounds 51–53's fixes; round 55's By period with round 56's tolerance; round 45's Search column with rounds 46–47's fixes; round 40's night scheme, round 41's `chrome`, round 36's dock; round 26's player page, round 31's summary, round 22's grid and round 11's cards; amber only for "yours".

**Controller:** round 57 is clean, so round 58 is a full set; if clean, round 59 is a breakthrough.

**Implementer (opus):** commit `e8f6568` "style(s18): round 57 — game header shows a compact score once the plate scrolls under it". 85 files / 2276 tests green, token grep empty, no server/shared diff; all 102 shots byte-identical. Once the plate's bottom (its `onLayout`) passes under the header (`onScroll`, state flips only on change), `headerTitle` shows "GS 137–131 DAL": winner `type.headingBold` in `text`, loser and dash `type.heading` in `textMuted` (a tie both bright; no scores → nothing); fades over `motion.expand`, instant under reduced motion; `aria-hidden`, `pointerEvents: 'none'`; the web tab title unchanged. Pure `compactScore` (4) and `pastPlate` (3), red first. A foreground check on GS–DAL, light/dark × 412/320 × reduced motion on/off: all 8 pass (empty at the top and after 20 px, score past the plate, back to empty at the top). Left: Android (native-stack title fade, `aria-hidden`); a cut-off end at large font (`numberOfLines`); the store shot of game-basketball (scrolled to Draymond Green) will show the compact score.

**Elements changed:** `game.header.compact-score`. **Tests:** new `compactScore`, `pastPlate`. Outcome: kept.

### Round 58 — critique, full set (light and dark halves)

**Critic, light half** (fresh). Looked at all 51 `light-*.png`. Flows (live clock): Mar 23 → GS–DAL (round 57's compact header shows past the plate) → Flagg star/Hide/Unhide; Search "ins" at 412/320; Settings at 412/320; Jan 17 at 320 zoom 1.3; GS–DAL at 360 zoom 1.3; CBJ@PIT and Merzlikins at 320; dark + reduced motion Mar 16 Other games toggle (0 animations, 0 transitions) and Mon 16 → Sun 15; one Mobbin query. Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Search/Favorites captions, the folded Search line, the Other games league caption (`text.dot-joins`; new reason: rounds 22 and 45 added plain-string joins) | Round 8 ruled every " · " join goes through `DotLine` (Instrument Sans's space makes " · " hyphen-narrow); `player-item.tsx` (from `search-line.ts`) and `other-games.tsx` (from `score-grid.ts`) still use plain strings: " · " measured 6.5 px at 13 px. → Render these three captions with `DotLine` (helpers keep returning strings; the league caption keeps its label; the Search caption stays aria-hidden); right edges still at x=324; cheap to skip. |

**Critic, dark half** (fresh). Looked at all 51 `dark-*.png`. Flows in dark + reduced motion (live clock): Mar 23 → GS–DAL box (compact header, no fade) → Flagg star → Today ("Plus 1 favorite") → Hide/Unhide; Mar 16 → Tue 17 (0 animations); Search "ins" at 412, "ber" at 320; Settings at 412/320; Jan 17, CBJ@PIT, Merzlikins at 320; zoom 1.3 GS–DAL at 320 and Today at 360; one Mobbin query (none better). Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files.

**Findings: none.** Seen, not counted: the compact header without "OT" (round 57, no new reason); settled, seed and clock items.

**Keep (both):** round 50's numerals with rounds 51–53's fixes; round 55's By period with round 56's tolerance and round 57's compact header; round 45's Search column with rounds 46–47's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock, round 31's summary, round 26's player page, round 22's grid, round 11's cards; amber only for "yours"; reduced motion.

**Controller: converged** (round 57 clean, round 58 clean as a full set). Round 58's implementer takes the polish item; round 59 is a breakthrough (breakthroughs not won in a row: 0).

**Implementer (opus):** commit `85c7159` "style(s18): round 58 — last-game, folded Search and league captions join through DotLine". 85 files / 2278 tests green, token grep empty, no server/shared diff; 14 shots changed (light/dark search-results, search-favorites, search-fallback, flow-favorite, flow-hidden, night-busy, night-mixed), 88 byte-identical. The Search/Favorites caption (`LastColumn`, still aria-hidden), the folded Search line (beside the tag, `flexShrink: 1`) and the Other games league caption (now a `View` with a `DotLine`; keeps `accessibilityRole="header"`, `aria-level` 3, label "NBA, Final", `accessible` for one Android stop; a lone "Final" hidden with `no-hide-descendants`) all go through `DotLine`. Needed fix: web's whole-px `onLayout` rounding dropped the dot on hugging captions ("PTS · Mar 16"), so `lineRows` now lets a part overrun by (parts on the row + 1) × 0.5 px (the round 53 `shortcut:` comment replaced by the why); 2 tests red first. Right edges at x=324 at 412; dots in all rows; at 320 "W 30 SV · Jan 17, 2026".

**Elements changed:** `text.dot-joins`, `search.last-caption`, `search.folded-line`, `today.other-games.league-caption`, `dot-line.wrap-dot` (rounding tolerance). **Tests:** 2 new `lineRows`. **Selectors:** none. Left: Android one-stop check of the header View; the tolerance also loosens the Today header fit by ≤ 1.5 px. Outcome: kept.

### Round 59 — breakthrough, lens "the evening before: who plays tonight"

**Before set:** HEAD code `85c7159`, fresh capture, 28 key shots in `.superpowers/s18-staging/round-59/before/`.

**Critic** (fresh, breakthrough). Looked at the judged light key screens plus dark-upcoming, dark-night-busy, dark-api-down, dark-game-basketball; read the whole log and VISION §1–4. Flows (live clock): Today Mar 23 and Oct 16; the scheduled `/game/nhl-2026020119`; CBJ@PIT, Rust, Silovs, Search "ins", Settings; Oct 16 dark + reduced motion (0 animations); read-only GETs (`/v1/meta`, `/v1/days/2026-03-24`, `/v1/days/2026-10-16`, `/v1/players/<id>` for Rust and Silovs); an in-memory DOM prototype (`.playwright-mcp/r59-proto-upcoming.png`); one Mobbin query. Overflow: only accepted items; one new item outside the proposal: at 360 zoom 1.3 the live 12-hour "Sat 5:00 AM" ellipsizes Oct 16's scheduled Other games tile abbreviations to "B." / "A." (live clock only; for a polish round). Browser reset, zoom cleared, localStorage `{}`.

**Proposal (major): "form going in".** Upcoming is the only judged Today state where your players have no numbers (two bare names, ~300 dp of empty background); the scheduled game page's "Your players" is as empty ([NFL preview](https://mobbin.com/screens/ed7c6f14-5982-4edf-b2b2-aa9af12fdd7c), [MLS](https://mobbin.com/screens/d0b09f63-cdb4-4c2f-b80f-cee37b89086a), [Fixtured](https://mobbin.com/screens/06db1f19-64ef-4134-b29d-0b14c48fe83a), [X](https://mobbin.com/screens/c48a180f-b4b2-4b73-aa0e-c8f7cc4d8bbf)). → (1) An `upcoming` row in a `SCHEDULED`/`LIVE` game (Today and the game page's "Your players") gets its season under the name; waiting, DNP and not-in-lineup rows unchanged. (2) A muted `meta` `DotLine` "Regular season 2025–26 · 72 GP" (`seasonHeading` + GP), then a `TileGrid` at `small` (22 px condensed, the player page's season style). (3) Four tiles, a subset of `seasonCells`: skater G · A · PTS · +/−; goalie W · GAA · SV% · SO; basketball PTS · REB · AST · MIN per game; no W/L tag. (4) The newest season's REG entry; none → name only. (5) `useQueries` over `playerQuery(id)` (cache shared with the player page), only when the day has ≤ `LAST_GAMES_MAX` (8) upcoming rows. (6) Static placeholder bars while loading (`usePulse`); name only on error/offline. (7) The row label gains the season (reusing the season grid's spoken form). (8) Harness: `upcoming` and `game-upcoming` also wait for "Regular season 2025–26". Pure `upcomingCells(entry)` test first. Changes 4 of 28 judged images (light/dark upcoming). Costs: each upcoming row ~70 dp taller; up to 8 requests; early in a season the caption names last season; season numbers on Today may read as mixed meanings (mitigated by the caption, 22 px, no tag).

**Implementer (opus):** commit `cef9854` "style(s18): round 59 — upcoming rows show the season going in (breakthrough)". 86 files / 2293 tests green, token grep empty, no server/shared diff; 26 of 28 judged key shots byte-identical (only light/dark upcoming changed).
- Built: `lib/season-preview.ts`: `seasonPreview(seasons)` (newest REG entry with games; 0 GP or playoffs only → null; caption "Regular season 2025–26 · 72 GP", four cells from `seasonCells`, the label), `previewIds(games)` (`upcoming` rows in SCHEDULED/LIVE games, none when the day has > `LAST_GAMES_MAX`), `previewState(q)`; 15 tests red first. `useSeasonPreviews(ids)` reuses round 45's `useLastGames` (shared `['player', id]` cache); Today and the game page call it before any early return (the game page's `upcoming`/`yours` moved above `if (g)`). `PlayerLine` `season` prop: a muted `meta` `DotLine` under the name and a `TileGrid` at `small`; two pulsing placeholder bars while loading (`usePulse`, aria-hidden); nothing extra on error/offline; the season appended to the row label. The skeleton's bar exported as `Bar` (used by `Skeleton`, Search's `LastColumn` and the new placeholder).
- Measured: Rust "Regular season 2025–26 · 72 GP" 29/36/65/0; Silovs 39 GP 19/3.07/.888/2; Oct 16 makes 2 player requests, a tap on Rust 0; a day rewritten in the browser to 9 upcoming rows makes 0; no overflow at 412, 320, 320/360 zoom 1.3; tiles 2 + 2 at zoom 1.3, no wrap, clip or stray dot.

**Elements changed:** `today.upcoming.season-preview`, `game.your-players.season-preview`, `upcoming-row.label`, `upcoming-row.season-preview.skeleton`, `skeleton.bar` (refactor). **Tests:** new `season-preview.test.ts` (15). **Selectors:** `upcoming` waits for `^Bryan Rust, .*Regular season` and `^Arturs Silovs, .*Regular season`; `game-upcoming` for Silovs's. Left: "+/−" with a Unicode minus in the label; last season's caption early in a season; the placeholder sits in the tile area, so the caption moves up slightly on load; Android at large font.

**Blind judging.** After set: fresh `pnpm screenshots` at `cef9854`. Judge 1 (pair 1): **A** (clearly, not by much) — tells the fan what to expect from each player, the card body balances the header, reuses the stat-cell pattern and the player page's season wording, season numerals smaller with a caption above (pre-game context stays secondary), dark holds up; the loser was shorter and calmer, didn't repeat the season caption per player, and can't be misread as a result. Judge 2 (pair 2): **B** — the card has a purpose, role-matched stats, consistent with the player screens, dark as good as light, better use of space; the loser can't be read as a result (season totals in bold condensed numerals close to the game line's), keeps the matchup and time as the focal point, and has no stale data at season start. **Coin flip (read after both verdicts): `before-is-B`** → pair 1 A = after, pair 2 B = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

Costs named by the judges, for round 60: the season caption repeated per player in one card; season numerals close enough to a game line to be misread; last season's totals in October.

### Round 60 — critique (the last round under the cap)

**Critic** (fresh, critique). Looked at: light/dark upcoming, light/dark game-upcoming, light-night-mixed, dark-today, light-scheduled-night, light-waiting, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, dark-settings, light-empty-past. Flows (live clock, 12-hour times): Oct 16 → the scheduled PIT @ COL; Rust starred (the scheduled game's "Your players" shows both previews); Mar 16 → PIT–COL → Rust Hide/Unhide; Oct 16 → Sat 17; dark + reduced motion Oct 16 (0 animations); Mar 25; Search "ins" at 320; Settings at 412/320; one read-only GET (Porzingis has `seasonStats: []` in the seed, so name only is right); one Mobbin query. Overflow: only accepted items; the scheduled game empty at 320 and 320 zoom 1.3. Browser reset, localStorage `{}`. No stray files.

**No major or medium findings.** Round 59's preview holds at 412, 320 and 320 zoom 1.3, in light and dark.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Upcoming caption (`today.upcoming.season-preview`; new reason: the judges' caption costs measured) | "Regular season 2025–26" twice in one card; on Oct 16 it doesn't say it's last season. → "Last season · 72 GP" when the preview's season is earlier than the game's (shared season math); later rows with the same season in one card show only "39 GP"; pure helper test first; cheap to skip. |
| 2 | polish | Preview in a LIVE game (from the code) | Under a live score, ".888 SV%" in the result's face and place reads as tonight's line. → `previewIds` takes `SCHEDULED` only; one test case; cheap to skip. |
| 3 | polish | Preview tiles at large font (`player-line.tsx`) | `tileColumns` uses `statTile` (60, sized for 28 px) even when `small`, so a 360 dp phone at 1.3 goes 2 × 2 and two previews fill the screen. → When `small`, the column minimum scales by `statSmall/stat` (~47), `tilesFit` still guards; pure test (304, 1.3, small → 4); check Rust's season grid stays 5 columns at 412; cheap to skip. |
| 4 | polish | Other games scheduled tile, 12-hour time (round 59's critic item) | The names column is `flex: 1` (basis 0), so a wide status squeezes the abbreviation ("B."/"A."); on native `room` reserves the slot, so it's mostly a CSS-zoom effect, but real for web text-only scaling. → The abbreviation never shrinks (`flexShrink: 0`), the inline status shrinks/wraps at its weekday; retire the `shortcut:` comment; cheap to skip. |

Seen, not counted: Porzingis's name-only row (seed); the summary over a scheduled Oct 16 game (live clock past the seed); the placeholder-to-caption shift; round 23's lone tile; the live-clock aside; web hover, bleed, measurers. Risk noted: CSS zoom isn't a faithful stand-in for font scale on arithmetic-sized layouts.

**Keep:** round 59's previews; round 50's numerals with rounds 51–53's fixes; round 55's By period with round 56's tolerance and round 57's compact header; round 45's Search column with rounds 46–47's and 58's fixes; round 40's night scheme with round 41's `chrome`; round 36's dock, round 31's summary, round 26's player page, round 22's grid, round 11's cards; amber only for "yours"; reduced motion.

**Implementer (opus):** commit `31a27ee` "style(s18): round 60 — upcoming captions say "Last season", previews only before puck drop, abbreviations never squeezed". 86 files / 2303 tests green, token grep empty, no server/shared diff; shots pass.
- 1 done: pure `cardPreviews(gameDate, previews)` (uses `seasonOf` from `lib/search-line.ts`, now exported): the season before the game's → "Last season · 72 GP"; a later row in the same card with a season already headed → "39 GP"; the current season, or two or more back, keeps the full heading. `SeasonPreview` gains `season`, `heading`, `gp`; used by `GameCard` and the game page's side cards. **Ruling: accepted** — each row's label stands alone ("…, Last season, 39 GP, …") since a screen reader reads one row at a time. Oct 16 at 412 and 320: Rust "Last season · 72 GP", Silovs "39 GP", no overflow.
- 2 done: `previewIds` takes SCHEDULED only (new test; two tests that used a LIVE game now use SCHEDULED — a behaviour change, not a weakening).
- 3 done: pure `tileMin(base, fontScale, ratio)` (304, 1.3, small → 4 columns vs 2); `TileGrid` at `small` scales the column minimum by `statSmall/stat` (~47); the small grid measures its values at the small size and falls back to the wider columns if one doesn't fit. Rust's season grid 5 + 2 at 412 (byte-identical), 4 + 3 at 320.
- 4 done: `TeamLine`'s abbreviation `flexShrink: 0`, the names column `flexGrow: 1`, the status `flexShrink: 1` (wraps after the weekday); the `shortcut:` comment replaced by the why. At 360 zoom 1.3, seed and live clock: "BOS"/"ANA" whole, "Sat / 5:00 AM" wraps.
- Shots: visible changes only in light/dark upcoming and game-upcoming; 20 Today shots with Other games differ by one antialiased pixel (8/255); the rest byte-identical.

**Elements changed:** `today.upcoming.caption-last-season`, `game.your-players.caption-last-season`, `season-preview.scheduled-only`, `tile.columns.small-min`, `other-games.abbrev-noshrink`. **Tests:** new `cardPreviews`, `previewIds` (live excluded), `tileMin` tests; two `previewIds` cases moved from LIVE to SCHEDULED on purpose. **Selectors:** `upcoming` and `game-upcoming` wait for "…Last season" labels. Left: item 3 has no effect on web (`fontScale` 1), phone check only; the small grid's hidden measuring copy can show the scaled column count for a first frame at narrow widths. Outcome: kept.

## Stop at the cap (round 60)

The loop stopped at the raised cap of 60 rounds (owner, 2026-11-26). Since the cap was raised: round 41 polish, 42 polish, 43–44 breakthroughs not won (reverted), 45 won, 46–49 polish (converged at 49), 50 won, 51–58 polish (converged at 58), 59 won, 60 polish (clean).

**Breakthroughs over the whole loop: 12, of which 9 won** (rounds 11, 22, 26, 31, 36, 40, 45, 50, 59) **and 3 not won** (35, 43, 44, reverted). The controller's chat updates after rounds 50 and 59 overcounted the wins by one ("9" and "10"); this tally is the corrected one.

Next: the final review by the `reviewer` agent over the whole branch, then the after-loop steps (full `pnpm screenshots`, the `after/` key shots, `pnpm screenshots --store`, `store-graphics`) and the owner's phone and desktop check.

## Final review and after-loop steps

**Final review** (`reviewer`, fresh, whole branch, this log as the ledger): approve-with-fixes. Fixed rules hold (no server/shared diff, the token grep empty, no named colours, contrast test green), verify green (86 files / 2303 tests), no Critical. **Important (fixed, `ebdbcb5`):** `nightSummary`'s "of N" counted hidden players with a hand-written copy of the selection rule's league and country clauses (architecture rule 7); it now calls `isShown` with no favorites and nothing hidden, and the row-level hidden filter is commented as a placeholder-day guard. Minor fixed with it: this log's "Libraries added" / "Tests changed" summaries and a stale harness comment. Minor not done (parked): a 429 retry guard for Search's fan-out (rare: up to 8 requests per settled term); the summary's "played" far east of the US (follows round 1's ruling). Questions for the owner: the round 25 country order; the stop at the raised cap.

**After the loop:** a full `pnpm screenshots` (102 shots); `docs/superpowers/specs/s18-shots/after/` with the same 28 key screens as `before/`; `pnpm screenshots --store` rewrote the four Play screenshots; `store-graphics` produced a pixel-identical icon (only its compressed bytes differed, so the committed file was kept) and an unchanged feature graphic.

## Owner check: Search's last-game column removed

The owner's desktop check (2026-11-27): "basically everything is great", except Search's last-game column — "it shows the last game W or L + some random number … It seems really weird and i was really confused … so i would say that the W/L whole thing shouldnt be there." Removed in `0cc0927`: the tag, value, caption, loading bars and narrow fold on Search results and Favorites, and ", last game: …" from the row label (back to "Open <name>"). Kept: the no-match fallback (round 46), the team fill from the last game ("CBJ, Goalie", via `useLastTeams` on the shared `['player', id]` cache, ≤ 8), "last played for" (47), the dated days (47–48), the season preview (59–60). Dead code deleted with its tests (`searchLine`, `lastGameState` and their helpers; `ResultTag`'s `quiet`); a new `lastTeam(p)` with a 5-case table. 86 files / 2291 tests. The `after/` search-results shots are refreshed.

## Owner phone check (2026-11-27)

Everything checked on the phone except TalkBack (still to do). Two problems and one choice:
- **Upcoming rows with no season** (Porzingis): `19ac169`. `previewState` returns `'none'` once the player has loaded with no usable season; the row shows a muted "No season stats yet" (the player page's wording) and its label gains ", no season stats yet"; loading and error/offline unchanged. 2 `previewState` cases added red first; a `cardPreviews` test includes `'none'`. light/dark scheduled-night changed.
- **Column labels repeated in Recent games after a DNP**: `19ac169`. Root cause: `todayGroups` (`lib/stat-table.ts`) started a new group (and so a new header) at every change of kind, and a text row's kind is `null`; text rows now stay in their run (leading ones take the next stat kind), so a log is one table under one header. `StatTable` keeps a text row in place inside a stat table in the narrow layout (date and result in the name column, text across the stat columns, the cut-mask clear on that row); text-only tables (box-score groups) unchanged. The `todayGroups` test that pinned the split at a DNP rewritten with stat rows only, on purpose; 4 cases added, red first. No seeded log has a DNP between stat rows (checked with an uncommitted mock).
- **Settings country order**: the owner asked for what apps usually do; country pickers sort by name, so the rest of the list sorts by display name again (`fix(s18): Settings countries sort by name again`), the owner's S17 choice; round 25's by-code order reverted. Four order tests follow on purpose. **`settings.country-order` is frozen** (set back to an earlier state).
- `.claude/settings.local.json`: the owner deletes it later.

86 files / 2297 tests.

## Cap raised to 80 (owner, 2026-11-27)

"raise the cap to 80 and continue the loop after that." The loop continues under the same rules from round 61 (a critique round; full sets every fifth round, at 65, 70, 75, 80, and after a clean round). Frozen since: `settings.country-order`. Owner decisions to respect: Search has no last-game column (owner removed it; don't propose it back).

### Round 61 — critique (first round after the cap was raised to 80)

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, dark-night-busy, light-game-hockey, dark-game-basketball, light-player-skater, light-player-goalie, dark-player-basketball, light-search-results, light-search-favorites, dark-search-fallback, dark-settings, light-scheduled-night, dark-upcoming, light-dnp, light-empty-past. Flows (live clock): Mar 16 → PIT @ COL → Rust star/Hide/Unhide; Search "ins" at 412/320; Settings at 412/320 with "Show all"; CBJ@PIT, Merzlikins at 320; Rust at 360 zoom 1.3 (Recent games); Leons's page (DNP last game, "No season stats yet", one header); dark + reduced motion Oct 16 (Other games toggle, 0 animations), the scheduled PIT @ COL, Mar 16 → Tue 17; one read-only search GET; one Mobbin query (none beats the current Search row). Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files. The owner's changes read as designed (Search rows clean; "No season stats yet"; one Recent games header at 412 and 360 zoom 1.3).

**Findings: none.** Seen, not counted: the font first paint; live-clock and seed items; web hover leftovers; `MoreHint`'s "…" beside a log row's chevron (deliberate); Favorites' › vs results' star (each fits its list).

**Keep:** rounds 59–60's previews with the owner's no-season line; round 50's numerals with rounds 51–53's fixes; round 55's By period with round 56's tolerance and round 57's compact header; round 40's night scheme, round 41's `chrome`, round 36's dock; round 26's player page, round 22's grid, round 11's cards; amber only for "yours"; reduced motion.

**Implementer:** none (no findings, nothing to build; no commit). **Controller:** round 61 is clean, so round 62 is a full set; if clean too, round 63 is a breakthrough.

### Round 62 — critique, full set (light and dark halves)

**Critic, light half** (fresh). Looked at all 51 `light-*.png`. Flows (live clock): Mar 16 → Silovs star/Hide/Unhide; CBJ@PIT to the goalies (compact header); Search "ber"; Settings at 412/320; Today Mar 16, Merzlikins, Mar 23 → GS–DAL at 320; zoom 1.3 on Oct 16 (360), CBJ@PIT and Flagg (320); dark + reduced motion Other games toggle (0 animations), Mon 16 → Tue 17; one Mobbin query (none beats the Other games grid). Overflow: only accepted items. Browser reset, localStorage `{}`. No stray files.

**No major or medium findings.**

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | polish | Player hero role line at large font (never logged) | At 320 zoom 1.3 "#32 Forward, last played for" / "DAL" leaves the code alone. → A no-break space between "for" and the team code in `playerRole` (as rounds 54–55); 412 byte-identical; cheap to skip. |

**Critic, dark half** (fresh). Looked at all 51 `dark-*.png`. Flows in dark + reduced motion (live clock): Mar 23, Mar 16 → PIT @ COL to the goalies (compact header) → Silovs star/Hide/Unhide; Other games toggle (0 animations); Mar 16 → Tue 17; Search "ber" at 412/320; Settings at 320; zoom 1.3 on Oct 16 (360), Flagg (360), CBJ@PIT (320, "1 2 › T"); one Mobbin query (none better). Overflow: only accepted items; scrollers measured separately. Browser reset, localStorage `{}`. No stray files.

**Findings: none.** Dark-specific: nothing new.

**Keep (both):** rounds 59–60's previews with the owner's no-season line; round 50's numerals with rounds 51–53 and 60's fixes; round 55's By period with round 56's tolerance and round 57's compact header; round 40's night scheme with round 41's `chrome` and round 36's dock; round 26's player page, round 22's grid, round 11's cards; amber only for "yours".

**Controller: converged** (round 61 clean, round 62 clean as a full set). Round 62's implementer takes the polish item; round 63 is a breakthrough (breakthroughs not won in a row: 0).

**Implementer (opus):** commit `a847fc8` "style(s18): round 62 — keep the team code with 'last played for'". 86 files / 2297 tests green, token grep empty, no server/shared diff; 102 of 103 shots byte-identical to HEAD before (the one difference, light-game-regulation, was the HEAD run's box-score timing flake: blank scrolling stat columns). `playerRole` joins "for" and the code with a no-break space. **Elements changed:** `player.hero.role-nobreak`. **Tests:** the `playerRole` no-current-team case pins the no-break space (stricter, same coverage). Outcome: kept. **Controller note:** the box-score pane flake (also round 55) can bias blind judging, so breakthrough before/after sets are captured twice and the game shots compared.

### Round 63 — breakthrough, lens "the once-a-day app: what earns a permanent place on screen"

**Before set:** HEAD code `a847fc8`, captured twice (the game shots matched byte for byte: no box-pane flake), 28 key shots in `.superpowers/s18-staging/round-63/before/`.

**Critic** (fresh, breakthrough). Looked at the judged light key screens plus dark today and night-busy. Flows (live clock): Mar 23 → GS–DAL → Porzingis star/Hide/Unhide; Search and Settings through the tab bar; Mar 16, GS–DAL, Rust at 320; dark + reduced motion Mar 16 → Tue 17 (0 animations); Mar 23 at 320 zoom 1.3 (header and chrome measured); two Mobbin queries. Overflow: only accepted items. Browser reset, localStorage `{}`.

**Proposal (major): one page, no tab bar.** The dock (49 dp) plus the tab bar (54 dp) take 104 dp, 11.4% of the screen at 412 (~15% at 320 zoom 1.3); the bar's three destinations are one daily page and two rare ones; its amber Today pill stacks a second "selected" mark under the dock's amber day; its "Today" label contradicts the page title on every other day ([Apple Sports](https://mobbin.com/screens/ca47e978-21c7-4144-9a16-a10d5dae51e4): one scores page, search and settings in a top-right menu, [menu](https://mobbin.com/screens/091de765-7541-411b-806d-2cf17eeb703a)). → (1) Remove the tab bar; `(tabs)` becomes a stack with Today as root and `/search`, `/settings` pushed (same URLs). (2) The dock becomes the only bottom bar, padding `insets.bottom` (pinned in a test); api-down shows no bar. (3) Two ≥ 48 dp icon buttons (magnifier "Search players", sliders "Settings", the tab glyphs, `textMuted`) at the top right of Today's eyebrow line, scrolling away with the header; tab order h1 → chip → Search → Settings → dock → content; the header keeps its height (≤ 16 dp growth if needed). (4) Search pushed: back + autofocused field in one row, a screen-reader-only h1; Back from a deep link replaces to `/`. (5) Settings pushed: the game/player back header, h1 under it; Install still pushed from Settings. (6) Today keeps its day and scroll under a pushed page. Shows in 18 of 28 judged images (game, player, install unchanged). Costs: rare actions move to the top (a scroll-up on a long night); loses Android's standard bottom nav (discoverability); two entries to Settings; harness clicks on tabs and `tab-insets.test.ts` change (ruling needed); one judge may prefer a visible labelled nav (as round 35 split on consistency).

**Controller:** a navigation change; if it wins, it goes to the owner's decision explicitly (keep or drop) along with the rest.

**Implementer (opus):** commit `618395a` "style(s18): round 63 — one page, no tab bar (breakthrough)". 86 files / 2301 tests green, token grep empty, no server/shared diff; game, player and install key shots byte-identical; a foreground check printed "ALL CHECKS PASS" (no `role=tablist`; the dock at y 866–915; header buttons 48×48 clear of the eyebrow and h1 at 412, 320, 320/360 zoom 1.3; keyboard order chip → Search players → Settings → day → first card; Search focused on open, rows from y 290, Back keeps the day and scroll; deep links then Back land on `/`; Settings → Install → Back → Back; no overflow).
- Built: the three screens moved from `src/app/(tabs)/` to `src/app/` (`(tabs)/_layout.tsx` deleted); the root Stack lists `index` and `search` headerless and `settings` with the default back bar (`headerTitle: ''`); anchor `'index'`; Today's `<Head>` moved into Today; `animation: reduced ? 'none' : 'default'`. Header buttons (`search-outline` "Search players", `options-outline` "Settings", `icon.bar`, `textMuted`, 48×48, `pressTint`) absolutely positioned last in the header's tree (reading order h1 → chip → Search → Settings), `router.navigate` (no double push); the eyebrow line `minHeight: target − space.lg` (20 → 32, **+12 dp**) with a right margin. `DayStrip` pads `insets.bottom`; Today's list pads it when there's no dock. Search: Back ("Go back", `router.back()` or replace to `/`) + the field (`autoFocus`) in one row, a screen-reader-only h1, content `gutter + insets.bottom`; the term now clears by the stack pop (the `useSegments` effect removed). Settings: no `insets.top`, `gutter + insets.bottom`.
- Changed from the proposal: +12 dp header; screens flattened into the root stack (Settings gets the game/player back bar exactly; one anchor).

**Elements changed:** `nav.tab-bar` (removed), `nav.stack-root`, `nav.reduced-motion-push`, `today.header.actions`, `today.header.eyebrow-height`, `today.head-title`, `dock.bottom-inset`, `today.list.bottom-inset-no-dock`, `search.header`, `search.clear-on-leave`, `search.bottom-inset`, `settings.header`, `settings.bottom-inset`. **Tests:** **Ruling: accepted** — `tab-insets.test.ts` replaced by `screen-insets.test.ts` (git rename): with no tab bar each screen clears the nav bar itself; it keeps the top-inset pins at the new paths and adds the dock, no-dock, Search and Settings bottom pins and Settings' no-top pin (red against the old tree, 7 failures). **Selectors:** `tab()`/`switchTo()` click the header buttons ("Today" = Back); a `back()` helper with `.last()`; `search()` targets the textbox by role; `flow-hidden` searches "silovs" again after returning to Search. Left: Android (dock inset, autofocus keyboard on push, push/back animation, system Back from a deep link); TalkBack order and the hidden h1; an empty web back-bar heading before Settings' h1 (as on game/player); now-unused tokens (`layout.tabItemPadding`, `layout.tabIconSlot`, maybe `accentWash`) and tab-bar comments in `tokens.ts`.

**Blind judging.** After set: two fresh `pnpm screenshots` runs at `618395a`; the judged game shots matched the before set (the box-pane flake hit only the unjudged game-ot/game-regulation). Judge 1 (pair 1): **A** — more recap visible (night-mixed shows PHX–BOS whole; night-busy and dnp the whole grid), a calmer bottom edge with one amber mark, one navigation model everywhere (back arrows), the tab bar does little in a single-purpose app; the loser had labelled tabs (sliders may read as "filter"), a tighter header on days without an eyebrow (B's icons alone on a row push the title ~24 px), and the same strip window in both schemes (night-busy: light Mon 16–Sun 22, dark Fri 13–Thu 19). Judge 2 (pair 2): **B** — less bottom chrome (~110 px back), one focal point, less template-like than a stock Material bar, Search better as a pushed screen, the error state stays usable; the loser had labels, header rhythm on days without an eyebrow, ~128 px of empty space above Settings' title in B, and the consistent strip window. **Coin flip (read after both verdicts): `before-is-B`** → pair 1 A = after, pair 2 B = after. **Both judges picked the new version: WIN — kept.** Breakthroughs not won in a row: 0.

Costs named by the judges, for round 64: unlabelled icons (sliders may read as "filter"); the icons alone on the eyebrow row on days without an eyebrow push the title down; empty space above Settings' title under the back bar; night-busy's strip window differs between light and dark (check whether it's a capture artifact or a real scroll bug). **Owner flag:** a navigation change — present it explicitly in the owner's decision.

## Paused after round 63 (owner, 2026-11-27)

The owner asked to pause after round 63 to use tokens elsewhere; resume on their word with round 64 (a critique round after the won breakthrough).

## Resumed (owner, 2026-11-28)

"Continue, and also at some point try to add swiping on main screen to change days. like right side is next day leeft side is yesterday." Owner request: a horizontal swipe on Today changes the day (swipe left → the next day from the right; swipe right → the previous day). Built in round 64 with React Native's own `PanResponder` (no new library; neither gesture-handler nor reanimated is installed).

### Round 64 — critique (after the won breakthrough) + the owner's day swipe

**Critic** (fresh, critique). Looked at: light/dark today, light-night-mixed, light/dark night-busy, light-upcoming, light-empty-past, dark-api-down, light-game-hockey, dark-game-basketball, light-player-skater, dark-player-basketball, light-search-results, light-search-empty, light/dark settings. Flows (live clock): Mar 16 → Search button → "ber" → Back (day kept) → Settings → Back; PIT @ COL → Silovs star/Hide/Unhide; deep links; Search "ins" at 320, 360, 360 zoom 1.3; Settings "lat" at 320; dark + reduced motion Mar 16 → Tue 17 (scroll 600 → 0, URL replaced, 0 animations); the strip's scroll measured in both schemes, on reload and resize; one Mobbin query. Overflow: new items (finding 1); else accepted only. Browser reset, localStorage `{}`. No stray files. **Round 63's night-busy strip window:** not reproducible live (`scrollLeft` 541 in both schemes; fresh shots agree, Fri 13–Thu 19) — a capture artifact of the first-paint estimate the `shortcut:` in `day-strip.tsx` names.

| # | Sev | Screen | Finding → change |
|---|---|---|---|
| 1 | major | Search header at 320 / large font; Settings' country field at 320 (`search.header`, new reason: measured clipping) | `search-field.tsx`'s `TextInput` has `flex: 1` but no `minWidth: 0`; on web the input keeps ~203 px, so with Back in the row the × sits at x 304–326 at 320 (half off-screen) and fully off at 360 zoom 1.3; Settings "lat" at 320: × 7 px past the border. → `minWidth: 0` on the input; check at 320, 360 zoom 1.3, 412 on Search and Settings; 412 byte-identical. |
| 2 | medium | Today, the owner's swipe | Conflicts to design out: (a) the dock scrolls horizontally — attach the swipe to the list only; (b) a direction lock (\|dx\| > 2·\|dy\|, dx > ~48 dp or a fling) and `touch-action: pan-y` on web; (c) a horizontal drag over a card mustn't fire its press; (d) Android's edge-back gesture — ignore edge starts; (e) web: touch/pen only, not mouse; (f) reduce motion: an instant swap, as the dock step; (g) TalkBack owns one-finger swipes — the dock's radios stay the accessible path. → Build on `onGo(stripStep(...))` (URL replaced, scroll reset, strip centring). Check: a ~20° vertical drift doesn't change the day; the dock scrolls; a drag over a card doesn't open it. |
| 3 | polish | Settings icon (judges' cost) | The sliders glyph reads as "filter" beside a filter-like chip. → `settings-outline` (gear); cheap to skip. |
| 4 | polish | Search, first keystrokes | "Type at least 2 letters…" lags 300 ms behind the debounce and contradicts "ber". → Base the hint on the raw query; cheap to skip. |
| 5 | polish | Settings header (judges' cost) | An empty 64 dp back bar above a 32 px title; Search puts Back and field in one row. → "Settings" in the back bar beside the arrow ([MLS](https://mobbin.com/screens/2c4464bc-04f9-4f22-a3e1-36b9233e4d73)), drop the large title, keep an h1 for screen readers; game/player unchanged; cheap to skip. |

Seen, not counted: the icons alone on the eyebrow row (the title sits at the same y on both kinds of day, so the header doesn't jump — keep); Back as a link vs a button (both "Go back"); empty days (swiping steps through them, as asked); accepted bleed; Mobbin's Premier League and NBA put back and field in one row (Search holds up).

**Keep:** round 63's one-page structure; the day-step path (scroll to top, URL replaced, no animation under reduce motion) — build the swipe on it; rounds 59–60's previews, round 50's numerals with their fixes, round 55's By period, round 57's compact header; round 40's night scheme, round 41's `chrome`, round 36's dock; round 26's player page, round 22's grid, round 11's cards; amber only for "yours".

**Implementer (opus):** commit `413a90b` "feat(s18): round 64 — swipe on Today to change day (owner request), field, gear, hint, Settings title". 87 files / 2311 tests green, token grep empty, no server/shared diff; shots pass. A foreground check (Playwright `hasTouch`, CDP touch events) printed "ALL CHECKS PASS".
- **The owner's swipe (`today.swipe`):** a `PanResponder` on a `flex: 1` wrapper around Today's list only (not the dock or the header chips; the header's empty areas pass touches through). It never takes the initial touch (taps reach the cards) and claims a drag in the capture phase when |dx| > 2·|dy|, |dx| ≥ `layout.swipeSlop` (10 dp) and the start is not within `layout.swipeEdge` (32 dp) of either edge (Android's back gesture). On release it steps if still mostly sideways and |dx| ≥ `layout.swipeDistance` (48 dp) or the fling ≥ `layout.swipeFling` (0.5 dp/ms) that way: left → next day, right → previous, through `go(stripStep(shownDay, key))` (URL replaced, scroll reset, strip re-centred); ignored while a step is pending. Measured from the touch start (PanResponder resets dx/dy on claim). Web: touch events only (mouse ignored), `touchAction: 'pan-y pinch-zoom'` on the list, PanResponder's `onClickCapture` cancels a card's click after a claim. No slide animation (instant in both modes). No screen-reader change: the dock's radios stay the accessible path. Pure `swipeClaims`/`swipeStep` in `lib/day-swipe.ts`, 10 tests red first. Checked: left/right swipes on Mar 16 → Tue 17 / Sun 15 (history unchanged, scroll to 0, strip centred); a 20° vertical drift scrolls without a step; the dock scrolls without a step; a drag starting on a card steps without opening it; a tap still opens it; mouse drags and edge starts don't step; 0 animations under reduce motion.
- 1 done: `minWidth: 0` on `SearchField`'s input (at 320 the × ends at 294 inside a 308 edge; 412 Search shots byte-identical). 3 done: the Settings button uses `settings-outline` (label unchanged). 4 done: the hint from the raw query (gone within 80 ms at "ber"; the spinner covers the debounce). 5 done: Settings' title is the back bar's `headerTitle` (`Text`, `accessibilityRole="header"`, `type.heading`; one h1 on web); the large title gone; game/player unchanged.
- Shots: Today shots change only at the gear; Settings shots (title in the bar, content up); Search, player and install byte-identical; unrelated diffs are the known box-pane flake and an intermediate render in two flow shots.

**Elements changed:** `today.swipe`, `search-field.min-width`, `today.header.settings-icon`, `search.hint-raw`, `settings.header-title`. **Tokens added:** `layout.swipeSlop`, `swipeDistance`, `swipeFling`, `swipeEdge`. **Tests:** new `day-swipe.test.ts`; none changed. **Selectors:** none. Left for the owner's phone: the swipe's feel (thresholds), the edge zone vs the back gesture, the native ScrollView/press cancel on claim, pull-to-refresh, TalkBack (swipes stay TalkBack's; Settings' title read as a heading). Outcome: kept.
