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
