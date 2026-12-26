---
paths:
  - "apps/server/src/sources/**"
  - "packages/shared/src/countries.ts"
  - "packages/shared/src/season.ts"
---

# Adapter rules

- Layout per source: `client.ts` (URL builders + fetching through the injected polite client), `schemas.ts` (raw zod schemas: only fields we use, unknown fields allowed), the mappers (`games.ts`, `boxscore.ts`, `map-*.ts`, …: pure functions raw → normalized model), `index.ts` (the adapter's public surface).
- Mappers are pure and synchronous: no fetching, no DB, no clock reads (pass "now" in when needed).
- Units: box-score TOI and minutes → integer seconds, but the NBA box score keeps ESPN's whole minutes (`minutes`, VISION §8 basketball payload); season stats keep the source's values (e.g. a float TOI per game — rule 5, D-035); percentages → numbers from 0 to 1; dates → the `YYYY-MM-DD` game day plus UTC ISO timestamps.
- Statuses, seasons and positions map through explicit tables with a test per row. An unknown value throws with source, endpoint and value, so upstream changes surface immediately — except where D-035 skips one item with a returned warning (NHL game schedule states, birth countries).
- ESPN box scores: map stats by `labels`, never by array position; parse "8-15" shooting splits into made/attempted.
- Country names and codes go through `packages/shared/src/countries.ts`; never inline a name → code mapping. NHL `birthCountry` is already alpha-3; ESPN `birthPlace.country` is a name ("Cameroon"; US-born players show "USA"), so its spellings are aliases there (England/Scotland/Wales → GBR). Unknown → `null` plus a warning, never a guess.
- NHL season IDs look like `20262027`; ESPN labels a season by its end year (`2027`). Store `"2026-27"`.
- Both APIs are unofficial and change without notice. When a re-recorded fixture breaks a test, fix the adapter, not the fixture.
- Every endpoint we use has a recorded fixture and a mapper test asserting specific, hand-read values. New fixtures come only from `pnpm fixtures:record`.
- When you learn something about an upstream API, update `docs/sources/<source>.md`.
