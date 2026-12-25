# Redesign notes

Working notes for both versions; the ideas are in DIRECTIONS.md.

- A lives on `redesign-a`, B on `redesign-b`, both from `main`. No PR, no merge, no deploy.
- See a build: `PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium pnpm screenshots --serve`, then http://localhost:8091 (seeded, clock 2026-03-24).
- Take shots: `pnpm screenshots --no-build --only game --sizes phone,desk --schemes light`. `--web <dir> --port 8092` shoots another build.
- API addition: `jersey` on day and game rows (optional), so a crowd's shirts have numbers without a request per player.
- New libraries: `react-native-svg` (shirts), two Google font packages. All in Expo Go.
- Kept: everything in `src/lib` and the server, except additions.
