# Dependency audit (VF-030)

Date: 2026-10-03. Scope: everything bundled into or required to build/test
the game. No license has been chosen yet — obligations below are conditional
on the owner's choice (see `LICENSE_DEFERRED.md`).

## Runtime (shipped to players)

| Dependency | Where | License / terms | Obligation |
|---|---|---|---|
| None (stdlib-only) | `modular/` game, `modular/launcher.py`, `tools/build_monolith.py` | — | The game and both entrypoints have zero runtime dependencies. |

The monolith builder inlines only first-party `modular/css/*.css` and
`modular/js/*.js`. No vendored libraries, fonts, or binary assets are bundled.

## Test / tooling (not shipped)

| Dependency | Where | License | Note |
|---|---|---|---|
| `puppeteer-core` ^25.12.0 | `tools/package.json` (+ lockfile) | Apache-2.0 | Drives local Chrome only; never bundled. Permissive; keep the lockfile pinned. |
| Chrome/Edge browser | local machine (`CHROME_BIN`) | Proprietary (Google/Microsoft) | Test driver only, not distributed. |
| Python 3 (stdlib) | builder, launcher | PSF | Not distributed. |
| Node.js | `tools/serve.mjs`, suites | MIT | Not distributed. |

`tools/package.json` declares `"license": "ISC"` — a placeholder for the
harness package, **not** the game's license. Align or remove it when the owner
chooses the project license; until then it must not be read as a decision.

## Flags before publication

- [ ] Re-run this audit at publication time (`npm ls`, lockfile diff).
- [ ] Confirm no new bundled dependency slipped in (builder INPUTS table is
      the allow-list: 2 CSS + 3 JS, all first-party).
- [ ] Resolve the `tools/package.json` license placeholder.
- [ ] Electron scaffold (`electron/`) adds **zero** runtime dependencies by
      design; if a packager adds any later, record it here first.
