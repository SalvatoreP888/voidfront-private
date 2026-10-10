# Electron development wrapper

This directory runs the same `modular/` web build in a desktop window. The
wrapper changes no simulation path and makes no speed claim. Benchmark the
packaged runtime separately from the browser before advertising performance.

## Install, run, and package locally

Node 22.12.0 or newer is required. The package and lockfile pin Electron
44.7.0 and electron-builder 26.15.3; use the local binaries, not global installs.
From the repository root:

```sh
npm ci --prefix electron
npm run test:policy --prefix electron
npm start --prefix electron
npm run package --prefix electron
npm run package:archive --prefix electron
```

`package` produces an unsigned unpacked application under ignored `electron/dist/`.
`package:archive` produces a local Linux tar.gz or Windows/macOS zip for the current
host. Both commands disable publishing. The modular files are copied into
`resources/modular/`; packaging uses the checksum-verified local Electron
distribution installed by `postinstall`. There is no signing, notarization,
installer, update channel, or distribution configuration. Test each intended OS
before distributing an artifact; successful Linux packaging does not validate
Windows or macOS.

For managed cloud machines with a read-only home and an inherited HTTP proxy:

```sh
electron_config_cache=/tmp/voidfront-electron-cache ELECTRON_GET_USE_PROXY=1 \
  npm --cache /tmp/voidfront-electron-npm ci --prefix electron
ELECTRON_BUILDER_CACHE=/tmp/voidfront-electron-builder-cache \
  npm --cache /tmp/voidfront-electron-npm run package --prefix electron
```

Keep the inherited CA/proxy configuration and Electron's package-provided
checksums enabled. The `global-agent` override pins 4.1.3 to remove the old
proxy logger's vulnerable dependency chain; the builder's `bootstrap()` API
remains available. The lockfile fixes the complete dependency graph.

## Host security and fallback

The renderer uses context isolation, Chromium sandboxing and no Node
integration. In-app navigation permits only the exact bundled `index.html`
file URL and optional fragments. Other local files, query variants, custom
protocols, HTTP and credential-bearing URLs are denied. HTTPS links open in
the system browser; new Electron windows are always denied. Subframe
navigation outside the game is blocked. External-browser, load and startup
failures are handled explicitly.

`preload.js` exposes only a version tag. The existing browser save/load flow
does not need a native filesystem bridge; any future bridge needs an explicit
IPC contract and validation.

The file origin does not establish WebGPU adapter availability. The existing
CPU/Canvas fallback keeps the game playable when WebGPU is unavailable;
check the displayed backend and record actual hardware evidence separately.
Do not disable the sandbox or alter Chromium GPU security flags to claim
readiness. Desktop launch requires a graphical session and working Chromium
sandbox support. A GUI-free container can validate host policy and packaging
without proving interactive startup.

On the managed Linux worker, a sandboxed launch attempt failed before loading
the game: Chromium reported that the SUID sandbox helper must be owned by root
with mode 4755. The downloaded `chrome-sandbox` is owned by the ordinary worker
user with mode 0755. A supported host sandbox setup and graphical session are
still required for desktop launch validation. The sandbox was kept enabled.

## Validation

`test:policy` uses the actual host source with Electron mocks. It verifies the
exact development and packaged paths, renderer security defaults, main-frame
and subframe navigation, redirects, HTTPS-only external opening, denied popup
creation and handled asynchronous/synchronous failures. Run the game's
both-entrypoint, save-continuation and gameplay gates separately as documented
in `docs/RELEASING.md`; host policy tests do not establish engine fidelity or
real GPU support.
