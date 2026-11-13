# VF-076 retained publication

This is an experimental publication continuation of main `85fc0d2`, not a
completed engine overhaul. Combat correctness remains pinned to
`aeb706cfe7e7d76f2c8e523bd017262df9c926ba`. The numerical kernel and pinned
Rapier solver are unchanged. Legacy transport is still the production default.

## Problem and implementation

Ordinary snapshots were walking rich actor graphs and allocating publication
containers even when most references were unchanged. `?transport=retained-v1`
uses a canonical active-record list, cached child references, revisioned static
records, Float64 scalar caches and an explicit projectile field program. It
retains the existing packet decoder and view consumers during comparison.
Publication containers have their own lifetime; they never become simulation
scratch or detach authoritative buffers. Detached cycles are collected as a
graph. Cold saves and selected-system inspection remain acknowledged RPCs.

The old packet mount shortcut treated current occupancy as a layout promise.
Adding a mount to a previously empty slot could therefore leave the view stale.
`regress_mount_schemas.cjs` first reproduces that defect against `85fc0d2`, then
checks blueprint-derived programs containing every possible weapon slot.
Refitting and incomplete layouts invalidate/revoke programs; unknown arrays
use the general path. Pooled generations, optional projectile fields, health
revisions and repair retain their visible semantics.

The roster oracle previously passed the selected transport only to the page,
without explicitly forwarding it when constructing its independent worker.
It now forwards the query and asserts the worker's reported transport identity.
Previous correctness evidence remains unchanged; it is not relabeled as having
exercised the new worker transport.

An additional boundary regression reproduced stale optional world fields after
replacement in the default legacy transport. The worker now drops root keys
which the current core no longer publishes. Legacy, packet and retained paths
share this fix; deleted fields disappear without changing authoritative state.

## Research applied

- [Flecs cached queries](https://github.com/SanderMertens/flecs/blob/master/docs/Queries.md)
  informs separation of structure, values and invalidation.
- [bitECS](https://github.com/NateTheGreatt/bitECS) informs ordered active data;
  actor order and stable identities take precedence over framework adoption.
- [Comlink](https://github.com/GoogleChromeLabs/comlink/blob/main/src/comlink.ts)
  informs explicit ownership and RPC lifetime.
- [PixiJS 8.23 batching](https://github.com/pixijs/pixijs/blob/v8.23.0/src/rendering/batcher/shared/Batcher.ts)
  supports reusable storage. Its separate renderer experiment remains gated.
- [Brax, arXiv:2106.13281](https://arxiv.org/abs/2106.13281) and
  [DiffTaichi, arXiv:1910.00935](https://arxiv.org/abs/1910.00935) were checked
  through their [author](https://github.com/google/brax)
  [repositories](https://github.com/taichi-dev/difftaichi). Solver/precision and
  accelerator changes conflict with this pass's exact-state contract.

Direct arXiv access is blocked by the current cloud network policy. The author
implementations were inspected; full paper text was not reviewed. Hashes and raw
source copies remain in VF-075 evidence. These references do not prove that
Voidfront meets any performance target.

## Initial rejected timing comparison

Five paired unprofiled 1,024-ship runs used one fresh page/worker per arm, the
same paid combat checkpoint, rotated order and bracketing arithmetic calibration.
Every complete saved future matched. Initial aggregate publication median/p95
was 222.5/399.4 ms for legacy and 251.8/925.2 ms for retained. Calibration spread
was 108.1%, above the fixed 18% tolerance. Timing is unusable for a speedup claim,
and the initial path was not promoted. Raw data are retained at
`_scratch/vf076/paired-retained/paired.json`.

A subsequent instrumented investigation, after container and edge reuse but
before the fixed projectile program, measured encode median 164.8 ms and p95
342 ms. These values are diagnostic, not paired optimization evidence. Its CPU
profile still attributed substantial time to generic scanning and graph work.
No 1 ms publication or 60 FPS claim follows from those results.

## Reproduction

```sh
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm run test:engine --prefix tools
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=retained-v1 \
  node tools/regress_engine_oracle.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=retained-v1 \
  node tools/profile_presentation_worker.mjs
CHROME_BIN=/usr/bin/chromium VF_PAIR_CASES=legacy,retained VF_PAIR_RUNS=5 \
  VF_PAIR_TICKS=30 VF_FLEET_SHIPS=1024 node tools/benchmark_engine_pairs.mjs
```

Run one suite at a time. Keep instrumented and unprofiled evidence separate.
Select `?transport=legacy` to roll back the experimental publication path.
Reference Core i5/Iris Xe qualification, the strict internal simulation-module
migration and the complete render/CPU/GPU/memory performance gates remain open.
