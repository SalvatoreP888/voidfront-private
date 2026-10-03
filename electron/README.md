# Electron wrapper (VF-032 scaffold — packaging only)

This directory wraps the **same** `modular/` web build in a desktop window.
It contains no game code, changes no simulation path, and makes **no speed
claim**: Electron's own performance guidance only prioritizes avoiding
renderer-thread blocking. Benchmark the packaged runtime separately from the
browser before saying anything about its speed.

## Files

- `package.json` — private package, no runtime dependencies by design.
- `main.js` — window host. Production-safe defaults: `contextIsolation`,
  `sandbox`, no Node integration, no remote module, navigation restricted to
  the bundled game, external links handed to the OS browser.
- `preload.js` — the only bridge. Exposes a version tag and nothing else.

## Save integration (pending VF-020)

No filesystem bridge is exposed until `SaveCodec` lands (schema + game
versions, seed/RNG, stable IDs/generations, migration, corrupt-input tests).
Until then the package must not design around unsaved state, and install /
start / update / fallback tests run against session-only play.

## Before shipping any OS package

1. Both-entrypoints gate green (`docs/RELEASING.md`) — browser parity first.
2. Install/start/update/fallback tested on each shipped OS; failures in the
   packaged runtime are packaging bugs until proven otherwise.
3. Code-sign/notarize where appropriate; label unsigned previews honestly.
4. Record the packaged runtime's own benchmark separately (device, OS,
   versions) — never reuse browser numbers.
