# Dependency inventory (2026-10-10)

Scope: the browser/standalone runtime, development/build/test tools and optional
Electron desktop workflow. This inventory is derived from the committed
`tools/build_monolith.py` input list and npm v3 lockfiles; it is not a vulnerability
scan or a legal clearance. The owner's game-license decision remains recorded in
[LICENSE_DEFERRED.md](../LICENSE_DEFERRED.md).

## Browser and standalone artifacts

The game loads first-party JS/WGSL and browser APIs. It imports no npm runtime
package and fetches no third-party fonts, libraries or binary assets. The build
input allowlist currently contains **nine CSS and 65 JS files**, plus
`modular/index.html`: **75 browser-entry inputs** among the **133 manifest
inputs**. Their individual SHA-256 values and
the standalone output checksum are generated in `tools/build_manifest.json`.
The current module map is [Architecture](ARCHITECTURE.md).

`modular/js/09-performance-core.js` also embeds a WebAssembly kernel built from
the first-party Rust workspace in `rust/`: `cargo` compiles the `vf-wasm` crate
for `wasm32-unknown-unknown`, and `rust/Cargo.lock` pins no third-party crate.
The kernel is part of the shipped runtime, although the Rust toolchain is not
shipped with the browser game. Keep applicable generated-runtime/upstream
license and notice obligations in distribution review; a first-party source input
does not by itself resolve every compiler/runtime obligation. No additional
compiler download is needed by players, including standalone/offline play.

Pinned AssemblyScript no longer builds any shipped bytes. It compiles the frozen
reference kernel that the parity gates
(`tools/regress_rust_kernels.mjs`, `tools/regress_contact_packets.mjs`) compare
the Rust artifact against, so it remains a development-only dependency.

`modular/launcher.py` and `tools/build_monolith.py` use Python standard-library
APIs. Chrome/Edge, Python and Node.js are prerequisites on the developer/player
machine as applicable; rebuilding the embedded kernel additionally needs Rust
with the `wasm32-unknown-unknown` target. This repository does not redistribute
them with the browser source/standalone artifact.

## Direct npm requirements

| Package | Declared requirement | Locked version | Metadata license | Role |
|---|---|---|---|---|
| `puppeteer-core` | `^25.12.0` | 25.12.0 | Apache-2.0 | Browser test driver; uses an installed Chromium/Chrome |
| `assemblyscript` | `0.28.20` | 0.28.20 | Apache-2.0 | Builds the frozen parity oracle; ships no bytes |
| `electron` | `44.7.0` | 44.7.0 | MIT | Optional desktop runtime; includes upstream Chromium/Node notices |
| `electron-builder` | `26.15.3` | 26.15.3 | MIT | Optional local desktop packaging tool |

Use `npm ci --prefix tools` and, when developing the desktop wrapper,
`npm ci --prefix electron`. The desktop manifest overrides `global-agent` to
`4.1.3` to remove the obsolete vulnerable proxy-logger dependency chain. Its
explicit `install-electron` postinstall invokes the supported Electron 44 binary
installer; package integrity and upstream binary SHA-256 verification remain
required. Preserve registry integrity checks, package-lock
pinning and upstream notices. The harness manifest's `"license": "ISC"` is a
historical package placeholder; it is not the owner's game-license selection.

## Generated tools lockfile inventory

The table below contains all **28 non-root lockfile package entries** from
`tools/package-lock.json`. Nested duplicate package versions count as separate
entries because their resolved path is part of npm's dependency graph. License
strings are upstream lockfile metadata, not a substituted project license.

| Resolved package path (without leading `node_modules/`) | Locked version | Metadata license |
|---|---|---|
| `@puppeteer/browsers` | 3.2.3 | Apache-2.0 |
| `ansi-regex` | 6.4.0 | MIT |
| `ansi-styles` | 6.2.3 | MIT |
| `assemblyscript` | 0.28.20 | Apache-2.0 |
| `binaryen` | 131.0.0-nightly.20260721 | Apache-2.0 |
| `chromium-bidi` | 17.0.2 | Apache-2.0 |
| `cliui` | 9.0.1 | ISC |
| `cliui/node_modules/string-width` | 7.2.0 | MIT |
| `devtools-protocol` | 0.0.1687809 | BSD-3-Clause |
| `emoji-regex` | 10.6.0 | MIT |
| `escalade` | 3.2.0 | MIT |
| `get-caller-file` | 2.0.5 | ISC |
| `get-east-asian-width` | 1.7.0 | MIT |
| `long` | 5.3.2 | Apache-2.0 |
| `mitt` | 3.0.1 | MIT |
| `modern-tar` | 0.8.5 | MIT |
| `puppeteer-core` | 25.12.0 | Apache-2.0 |
| `string-width` | 8.3.0 | MIT |
| `strip-ansi` | 7.2.0 | MIT |
| `typed-query-selector` | 2.12.3 | MIT |
| `webdriver-bidi-protocol` | 0.4.3 | Apache-2.0 |
| `wrap-ansi` | 9.0.2 | MIT |
| `wrap-ansi/node_modules/string-width` | 7.2.0 | MIT |
| `ws` | 8.22.0 | MIT |
| `y18n` | 5.0.8 | ISC |
| `yargs` | 18.2.0 | MIT |
| `yargs-parser` | 22.0.0 | ISC |
| `zod` | 3.25.76 | MIT |

## Generated desktop lockfile inventory summary

`electron/package-lock.json` records **277 non-root package entries** for the
pinned runtime and packager, including optional/platform entries. The complete
resolved paths, versions, download URLs and integrity checksums are in that
lockfile; the generated license-count summary is:

| Metadata license expression | Lockfile entries |
|---|---:|
| (MIT OR CC0-1.0) | 1 |
| (WTFPL OR MIT) | 1 |
| 0BSD | 1 |
| Apache-2.0 | 6 |
| BSD-2-Clause | 6 |
| BSD-3-Clause | 7 |
| BlueOak-1.0.0 | 8 |
| ISC | 35 |
| MIT | 209 |
| Python-2.0 | 1 |
| WTFPL | 1 |
| WTFPL OR ISC | 1 |

Desktop packaging is dependency-bearing: Electron is a shipped runtime, unlike
the browser game's tool-only npm packages. Preserve Electron's bundled
`LICENSE`, Chromium `LICENSES.chromium.html` and other upstream notices in any
archive. `electron-builder` is a build dependency. npm metadata and an unsigned
local archive do not qualify signing, notarization, distribution, updates,
third-party vulnerability status or gameplay performance. See
[desktop setup](../electron/README.md) and [Releasing](RELEASING.md).

## Vendored art tooling

- `modular/js/vendor-pixelship/*` — **stmn/pixelship**, MIT, Copyright (c) 2026
  stmn. Notice preserved at `modular/js/vendor-pixelship/LICENSE-pixelship`.
  Not bundled into `Voidfront_Ancients_Ascendant.html`.

## Recheck on dependency or build-input changes

```bash
npm ls --prefix tools --all
npm ls --prefix electron --all            # optional installed desktop workflow
node tools/build_rust_wasm.mjs --check    # rebuilds the Rust kernel, proves the embed is current
python tools/build_monolith.py --check
python tools/build_monolith.py --manifest tools/build_manifest.json
```

The manifest-writing command intentionally regenerates the tracked release
record. Review its diff together with source/build changes. Count runtime inputs
from the builder/manifest rather than copying a previous audit's count. Generate
npm inventories from each lockfile's nonempty `packages` entries; verify declared
and locked direct versions separately. npm `ls` validates the installed graph,
while lockfile inventory also includes uninstalled optional/platform packages.

Before publication, review dependency changes, upstream license/NOTICE files,
applicable generated-runtime terms, security scan results and the owner's game
license. This document reports the current graph; it grants no publication or
redistribution authorization.
