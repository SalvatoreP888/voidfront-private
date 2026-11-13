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

The current Brax README says that only its training library is actively
maintained and directs physics users to MJX/MuJoCo Warp. Follow-up inspection
covered [MuJoCo Warp](https://github.com/google-deepmind/mujoco_warp),
[NVIDIA Warp](https://github.com/NVIDIA/warp), and the current
[MuJoCo Playground](https://github.com/google-deepmind/mujoco_playground).
MuJoCo Warp documents NVIDIA GPU requirements for fast simulation, CPU
development support, event tracing and nightly per-scene benchmarks. Warp's
typed-array kernel interfaces and reusable resources are useful architecture
references. Playground explicitly distinguishes its current framework from
the RSS 2025 JAX/MJX suite. These are research references, not proposed engine
dependencies: changing solver/backend would violate the pinned combat contract.
Parallel-world training or batch-render throughput cannot establish the latency
of one interacting fleet battle on Iris Xe. Retrieved source bytes and SHA-256
records are retained under `_scratch/vf076/research`.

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

## Final comparison and adoption decision

Five fresh-page unprofiled pairs on implementation `505d487` again produced one
identical complete saved future across all ten arms. Each arm measured 30 paid
simulation ticks and 16 further paid step/publication pairs. The raw checkpoint,
browser/build/host identity, heap readings and all samples are preserved in
`_scratch/vf076/paired-final/paired.json`.

| Diagnostic | Legacy | Retained |
| --- | ---: | ---: |
| Snapshot round trip median / p95 | 223.2 / 839.8 ms | 163.5 / 592.2 ms |
| Paid step + snapshot median / p95 | 393.2 / 1089.7 ms | 287.7 / 698.3 ms |
| Worker V8 used heap after GC | 98.75–98.81 MiB | 122.51–122.95 MiB |

These observed values **do not establish a validated speedup**. Bracketing
calibration spread reached 206.6%, above the unchanged 18% tolerance. Even the
lower observed snapshot times are far above the publication budget, and the
retained graph costs about 24 MiB more worker V8 heap. Worker `usedSize` does not
cover the entire game's external buffers, main-thread storage or GPU memory;
it cannot qualify the complete memory contract. Legacy remains the default.
The later root-key ownership fix is correctness work, not another measured
performance candidate. No timing result is relabeled to the later source.

## Correctness and lifecycle

The final engine profile passes all 32 checks, including portable standalone,
worker/fallback image identity, turret tracking, ordered commands, exact saves,
schema validation, the frozen roster and optional-root-field replacement.
The numerical kernel remains SHA-256
`8c7ca4e7e4d1b3acaa07ad729ce58dc13141aaae476c93cf9f55e13ce65dc114`.
The final source's explicitly selected retained worker also matches all 26
factions, 226 stock designs and two custom designs against the frozen complete
save/RNG/solver oracle, including damage, manual orders and restored futures.

Core verification passes 77 of 78 steps. The inherited Rust rebuild check still
rejects changed custom metadata. An independent read-only comparison confirms
that all nine historical embeds remain byte-identical to the frozen oracle and
all rebuilt non-custom executable sections match. No historical binary or
golden was repinned. The profiling-storage check also passes.

Both retained-path lifecycle runs complete 20 start/load/refit/trial/disposal
cycles with no browser errors and zero MemLab retained leak clusters. Worker
execution retains exactly one worker; fallback retains none. In worker mode,
main V8 used heap is 13.74 → 14.15 MiB and 13.97 MiB after reset. In fallback,
it is 27.64 → 27.03 MiB and 26.22 MiB after reset. These bounded small-fixture
checks do not establish the 1,024-ship whole-game memory gate. Raw snapshots,
per-cycle readings and retainer analysis are preserved with the evidence.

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
