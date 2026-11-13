# VF-094: native headless worker and portable host

The real game worker can now run directly in a Node worker thread, with the
shipping simulation, RPC client, snapshot decoder and transferable buffers.
The simulation host supplies an inert interaction record when neither
OffscreenCanvas nor a document exists. Its original browser surface branches
remain unchanged. A startup-only source-provider callback lets other hosts
supply the same bundled worker code; the callback stays outside RPC arguments
and retained frame options.

This adds a supported development and verification path. It does not change
combat, physics, rules, saves, tuning, naval time or rendering. It is not a
30/60 FPS result. The complete engine overhaul remains unfinished.

## Ownership and interfaces

`tools/headless_engine.mjs` adapts native Node worker threads to the existing
browser client bridge. It assembles the actual worker catalogue, reuses
`EngineHost` operations, and records controller/authority/bootstrap hashes and
Node/V8 identity. Immutable controller libraries are cached by their actual
build hashes. Async disposal waits for worker termination.

The Node tooling adds a cold fixture adapter through the core's existing call
port and the same ordered command queue. Fixture evaluation requires a paused
world. This adapter is absent from game builds. It lets existing paid-combat
fixtures run without a browser or a second simulation implementation.

The frozen Node control receives only an interaction-surface adapter because
its old host required a browser surface. Its authoritative modules remain
byte-identical to Git commit `e3a7d43`. The index records that adapter separately.

## Correctness and compatibility

The focused profile covers native-host source contracts, actual native worker
execution, the CLI, browser workers without OffscreenCanvas, normal hosted views
and portable offline execution. Native comparisons cover both legacy transport
and the explicit projectile channel with 1,024 ships, paid firing, mid-battle
load, commands, inspection, atomic load rejection, FIFO barriers and disposal.

All 26 factions and 226 stock designs, plus two player designs, are compared
against the frozen engine on the same Node/V8 runtime. Format-3 continuation
matches the uninterrupted control. Selected legacy formats use their original
behavior. Node results do not replace the existing browser oracle or establish
cross-V8 numerical equivalence.

A format-2 loaded-versus-uninterrupted difference was found in the first native
run. Two instances of the unchanged frozen engine reproduce it. The new host
matches the frozen restored counterpart; the original mismatch and the
independent frozen self-comparison are retained. No float tolerance, physics
fix or historical-golden repin conceals that inherited behavior.

The browser test disables OffscreenCanvas in a real worker and checks full
saved futures against a normal worker through 120 ticks, in both distributions.
The standalone case runs offline. Worker fallback is never used to fill that
check. Source checks also preserve the original OffscreenCanvas/DOM paths and
existing decoder/buffer-ownership code around the new startup port.

Final counts, hashes and raw report scopes are in
[evidence/VF094_NATIVE_RESULTS.json](evidence/VF094_NATIVE_RESULTS.json).
All nine focused checks pass across the profile and targeted recheck. The first
profile supplied format 2 to the format-3 browser fixture; its failed report is
retained alongside the corrected runner setting and successful browser recheck.

## Reproduction

```bash
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm --prefix tools run test:native-host
node tools/headless_battle.mjs --ships 1024 --ticks 120 --kind mixed --out _scratch/my-native-run
```

The native CLI needs Node and the pinned repository build, with no browser.
It records actual fixture/workload counts, complete initial/future saves,
committed ticks, source/runtime identity and separate simulation/publication
RPC wall times. It fast-forwards fixed physical ticks; it has no renderer and
cannot qualify presented frames, real-time browser progress or the named laptop.
Use fresh evidence directories and run one suite or benchmark at a time.

Native sources and full-history Git objects are required for frozen comparisons.
Both game distributions remain offline-capable Blob-worker builds with embedded
WASM; no new service, SharedArrayBuffer or special headers are required.
