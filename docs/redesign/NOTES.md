# Redesign notes

Working notes for this version (B, "Overnight"). The ideas of both are in DIRECTIONS.md; A's notes are on its branch.

- A lives on `redesign-a`, B on `redesign-b`, both from `main`. No PR, no merge, no deploy.
- See a build: `PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium pnpm screenshots --serve`, then http://localhost:8091 (seeded, clock 2026-03-24).
- Take shots: `pnpm screenshots --no-build --only game --sizes phone,desk --schemes light`.
- New libraries: `react-native-svg` (stars, planets), `expo-linear-gradient` (horizons), the Jost font package. All in Expo Go.
- No API or server change. The existing helpers in `src/lib` are untouched but for a few added lines; new ones sit beside them.

How it is put together:
- `tokens.ts`: a set of inks per part of the sky (day, dusk, night, ground). A `Band` or a `Page tone` sets the part; everything in it calls `useColors()`.
- `lib/glow.ts`: how bright a star is, his night against his own season average. 0.5 is a usual night.
- Main page: `app/index.tsx` strings nights on as you scroll (21 at most, asked for a screen ahead). `ui/lights.tsx` is a night on a phone, `ui/panorama.tsx` the wide one; a crowd falls back to the first.
- `ui/capsule.tsx` is the navigation. On the main page its first part names the night on screen and opens the calendar.
- react-native-web measures only a view that was born with `onLayout`: give a view that replaces a loading one its own key.
