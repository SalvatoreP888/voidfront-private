# VF-059 verification

VF-059 addresses the October 10 codebase review: Help input isolation, damaged
Shipyard storage, malformed development-server requests, bounded/cancellable
battle imports, input and HUD boundaries, honest FPS and GPU reporting, Electron
policy/packaging, current documentation and mobile setup actions.

Base: `7d2386123a6cacc7b1ee6e3ec15b7e760589e057` (VF-058 main).
Implementation branch: `perf/vf059-review-hardening`.
The implementation is a working-tree change; the base commit alone does not
identify the tested candidate.

## Source identity

The generated standalone is rebuilt by `tools/build_monolith.py`, never edited
directly. It has 24 inputs: the HTML shell, four stylesheets and nineteen script
modules. Final SHA-256:
`c154ab3608a6632c9e1f224887ff2f90e8099fe1c639ce29359a0e664f498a2a`.
The embedded steering WASM is unchanged; its reproducibility check passes.
Runtime inputs remain frozen throughout the release run.

The interrupted diagnostic release source map is
`_scratch/vf059/release-source-hashes.json` (138 files;
fingerprint `36f06b7322972d75d5cf80dd81707c900d1fcfe1b1d87f7744f5467f8ab55b74`).
The final source map is `_scratch/vf059/final-source-hashes.json` (139 files;
fingerprint `51af25b3c0c409edd29a9414468acd01749e23bed35be50971643a16bbd8a21d`). The release
runner also captures runtime, standalone, manifest, lockfile and historical
golden hashes in its `run.json`. These ignored local artifacts accompany the
recorded commands; they are not published repository fixtures.

Before final qualification, the runner was refined to wait for test log
descriptors to close before resolving child results. Direct WGSL checks now
honor GPU-required mode and close their browser. These changes affect tooling,
not application inputs or historical fixtures. The final source map and clean
release run include them and the new stock-model cache regression.

## Result

The final clean release run completed on October 10, 2026, from
12:52:45.567 to 13:29:21.594 UTC. **All 88 required test steps passed.** The
separate historical VF-048 audit reproduced its documented baseline mismatch;
the runner exited 0 with
`required-gates-passed-with-historical-audit-failure`, not an all-passed label.
Evidence: `_scratch/vf059/test-runs/2026-10-10T12-52-45-567Z-21389/run.json`
and `_scratch/vf059/release-qualified.log`.

The release profile ran 24 build/pure/tooling steps and 65 browser steps
serially. Its three explicit capability skips were the alpha WebGPU-compute
assertion and the modular/standalone WebGPU damage-rendering assertions. Actual
execution was CPU/Canvas. The default `npm test` core profile also passed all
24 steps. Named profile sizes are core 24, smoke 32, compatibility 28 and
release 89; GPU-required mode adds its capability gate to browser profiles.

Coverage includes both modular and generated standalone builds, desktop/mobile
Help focus and input routing, damaged storage recovery, bounded/cancelled
imports, stock-rule cache switches, normal workspace/Shipyard/save behavior,
historical compatibility, armaments, collision/movement, telemetry, native/JS
parity and sustained battles. Help passed 148 focused assertions in each build;
storage recovery passed 52 in each build; cache transitions passed 17 in each.
Native/JS and unchanged VF-056/VF-055 scale suites passed exact complete-state
and battlefield/minimap pixel comparisons at both 1,000 and 2,000 ships.
All five 3,600-tick sustained scenarios passed: mixed, militia, capital, machine
and Veyra. The host bridge preserved every ordered reference input byte.

The real animation-frame soak began with 2,000 ships, production and relief
enabled across all three systems. It completed **900.105 actual wall seconds**
and 384.417 simulated seconds / 23,065 ticks. All 30 windows passed finite
physics, exact rosters and native-kernel checks. The relief-wave counter reached
nine. It ended with 923 live ships (541 surviving newly produced ships) and reported
zero failures, skips or browser errors. Reset and reload both released native
steering capacity and memory to zero.

Immediate complete-state restoration and the subsequent 120-tick ordered replay
matched exactly, including tactical minimap pixels. The continuation hash is
`1a9b125b3d1203216a0c8c2e83e968870318505b1c6c635b344c20b6257d1689`;
only the existing derived `_staticMark` field is excluded. The battlefield
pixel diagnostic differed after replay. The existing portable format omits
transient particles/presentation clocks, and the unchanged soak test records
that diagnostic separately from its complete-state/minimap gate.
Raw soak report: `battle-soak-vf_soak_output.json` in the final run directory.
Evolving-workload timing/heap samples do not establish a paired performance
verdict or prove absence of a leak.

A focused replay probe reproduced the battlefield diagnostic on unchanged
parent `7d23861` and the final candidate. It used 2,000 mixed ships, three
systems, seed 79321, production/relief enabled, shakes disabled, 600 fixed setup
ticks and the unchanged reset/load/120-tick continuation. **All 14 assertions
passed, with zero failures or skips.** Parent/candidate checkpoint restoration,
complete continuation state and minimap pixels match exactly. Their uninterrupted
battlefield images match each other, and their resumed battlefield images also
match each other. Both builds reproduce the same control/replay difference:
39 RGB pixels out of 928 × 634 (0.00663%). This is a preexisting portable
presentation limitation, not a new visual regression. The rendering/flash/blast
functions and omission/clear-on-load behavior are unchanged. Evidence:
`_scratch/vf059/soak-pixel-diagnostics/results.json`, its four control/replay
PNGs, and `_scratch/vf059/soak-pixel-diagnostics.log`.

All 139 files in the final source map were rehashed after the run with **zero
drift**. `git diff --check` passed, and all 65 local links across the nine changed
Markdown files resolve. The interrupted diagnostic run is retained as evidence
of the cache defect; the clean final run supersedes it for qualification.

## Behavior and preservation

Help is a modal input boundary with an accessible name, contained Tab/Shift-Tab
focus, Escape dismissal and focus restoration. Background elements preserve
their original inert state. Held movement and pointer actions are cleared when
Help opens. Gameplay pause policy remains explicit.

Shipyard readers distinguish draft objects from blueprint lists and validate
individual entries. Healthy saved designs and stock designs remain accessible.
Malformed raw values remain untouched during normal reads and automatic writes;
explicit recovery first saves the exact original value under a recovery key.
If backup fails, replacement is refused.

Battle import defaults allow 256 MiB input, 512 MiB expanded JSON, 512 MiB total
decoded typed-array data, 64 million structural nodes and one million entity
records. The largest historical save measured during review was 118,910,410
bytes. Developers can configure a trusted larger archive through
`root.__v2UI.importLimits(overrides)` while idle, or preconfigure
`root.__v2ImportLimits` before UI initialization. There is no player-facing
limit editor.
These are import resource budgets, not live battle or reinforcement caps.
Plain/gzip reads stop at their byte budgets, worker parsing and structural
validation share the codec factory, and the existing semantic validation runs
before the synchronous atomic commit. Cancel/close terminates the import worker
and rejects pending work. A failed transferred-buffer operation is not retried
with detached data; the next operation starts a fresh worker. When workers are
unavailable, the bounded fallback parses synchronously on the UI thread.

Input and HUD measurement helpers now have explicit boundaries. The main module
still owns authoritative simulation state and remains large; this is an
incremental extraction. Tick order, RNG order, ordered physical arithmetic,
weapon rules, content and the 1/60-second timestep are unchanged. FPS uses raw
visible-frame time, while the simulation/camera delta retains its existing
clamp. Hidden frames are excluded and visibility changes reset measurement.

Release qualification exposed a preexisting stock-model cache defect. Its key
included faction/class/team but omitted combat and arsenal variants. Resetting
from a refitted battle to classic rules reused models with refitted weapons even
though the saved rules no longer enabled that arsenal. Both VF-056 and VF-055
comparison failures reproduced on unchanged parent `7d23861`. The initial review
candidate matched that parent exactly at 1,000 and 2,000 ships, including full
state and battle/minimap pixels. Starting with fresh classic rules produced
identical parent/VF-056 captures at setup and ticks one/two, isolating the cause
to cache reuse. The final cache key includes both missing variants, retaining
reuse for ordinary same-rule resets. Physics, constructors and historical
assertions remain unchanged. Diagnostic evidence is beneath
`_scratch/vf059/scale-diagnostics/`.

The focused cache regression passes 17 checks in each build, covering both
arsenal-switch directions, returning to cached same-rule models, an ordinary
reset after classic combat/arsenal configuration, finite physics/rosters and five
exact complete-state save continuations. After the fix, unchanged VF-056 and
VF-055 historical suites match full state and actual battlefield/minimap pixels
at both 1,000 and 2,000 ships. Fresh latest-rule battles also match the original
checkout exactly at both sizes. Follow-up evidence is beneath
`_scratch/vf059/cache-fix-diagnostics/`.

The narrow-screen setup keeps its primary action visible outside the scrolling
form body. Desktop controls, seed, factions and advanced settings remain usable.

The server returns HTTP 400 for malformed encodings/NULs and continues serving
subsequent requests. It binds explicitly to loopback, supports ephemeral ports
and reports startup errors. Named tests reuse existing assertions and frozen
reference commits, run browser jobs serially, preserve child failures and keep
historical audit failures separate from passing required gates.

Electron allows only the exact canonical bundled page (plus fragments) for
in-app navigation. External opening accepts HTTPS URLs without credentials;
local/custom schemes and untrusted frames/popups are blocked. Sandbox,
context isolation and disabled Node integration remain enabled. Electron is
pinned to 44.7.0 and electron-builder to 26.15.3, with a lockfile and explicit
checksum-verified binary installation. Packaging is local, unsigned and does
not publish artifacts.

The frozen Electron installation completed and `npm audit` reported zero
vulnerabilities. Its eight policy tests passed. Both the unpacked Linux build
and the final archive contain byte-identical copies of all 30 modular files and
both host files. Archive gzip integrity and the packaged ASAR were verified.
The final `electron/dist/voidfront-desktop-0.1.0.tar.gz` is 126,177,158 bytes;
SHA-256: `6d1320f4dde32cdbfd7465a538d87f802252e987d8f5babe1987c7cdc22e5908`.
Packaging evidence: `_scratch/onboarding/electron-final-packaging.log`.

The direct WGSL check passed 43 assertions with two optional capability skips
on this software worker. Running it with `VF_REQUIRE_GPU=1` and no `--browser`
flag still attempts capability verification and exits 1 when no adapter is
available; the missing adapter is a failure rather than a skip. The strict
capability probe also fails here. These negative checks are evidence that
GPU-required mode cannot silently qualify CPU fallback, not hardware coverage.
Logs are in `_scratch/vf059/cache-fix-diagnostics/wgsl-*.log` and
`_scratch/vf059/gpu-required.log`.

## Reproduce

```bash
npm ci --prefix tools
python3 tools/build_monolith.py --check
node tools/build_steering_wasm.mjs --check
npm --prefix tools test
npm --prefix tools run test:smoke
npm --prefix tools run test:compatibility
npm --prefix tools run test:release
# Real GPU hosts: fail rather than accept missing GPU capability.
VF_REQUIRE_GPU=1 npm --prefix tools run test:smoke
# Optional desktop install/policy/unsigned Linux archive.
npm ci --prefix electron
npm --prefix electron run test:policy
npm --prefix electron run package:archive
```

Set `CHROME_BIN` if Chrome/Chromium is not in the runner's known locations.
Compatibility/release need repository history for the eight pinned reference
commits. The release profile includes a real 900-second battle soak; shorter
profiles cannot substitute for it. Evidence is written beneath
`_scratch/vf059/test-runs/`.

## Environment limits

This worker uses Node 24.19.0, npm 11.9.0, Python 3.12.14 and Chromium
154.0.8037.57. Browser execution uses CPU/Canvas fallback; Chromium exposes no
WebGPU adapter. The explicit GPU-required probe fails for that missing
capability. Software execution cannot qualify hardware GPU behavior or speed.

The sandboxed Electron launch fails before application load because the worker
does not provide the required root-owned, mode-4755 SUID sandbox helper. No
sandbox bypass was added. Policy, frozen installation and unsigned Linux
packaging can be checked here; actual desktop interaction, signed distribution,
Windows/macOS artifacts and real GPU execution need suitable hosts.

Passing the recorded gates establishes no detected regressions in their covered
paths. It is not proof that every branch or platform is defect-free. Historical
golden datasets are preserved rather than rewritten to hide mismatches.

The historical VF-048 golden audit reproduces the baseline mismatch already
documented in [VF-057 verification](VF057_VERIFICATION.md). It serves the frozen
VF-048 implementation, not the VF-059 candidate, and remains an explicit failed
audit, following the existing CI policy. Expected fingerprint:
`a80212f3907adca4b8972b58666e7c5f7ec482a518ce158d2196152674dca4d0`;
actual fingerprint:
`bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5`.
It is excluded from passing required-gate totals.
