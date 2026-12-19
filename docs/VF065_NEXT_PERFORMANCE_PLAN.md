# VF065 next performance plan

The next pass targets sustained 60 FPS during large physical battles. Use the
measured VF065 candidate as the reference, profile the actual hot paths, and
make one reviewable optimization at a time while preserving complete behavior.

[Verification](VF065_EXPANSION_VERIFICATION.md) records the implementation and
test scope. The `tools/perf_evidence/vf065-release-qualification-index.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
preserve full reports, logs, source hashes and failed development context.

## Measured software baseline

Candidate: `25c97573e6da7ca6e54652ac0e9903ce1d0c41c1`.
Application SHA-256: `6d8285d78978ef1366f9413113c38053c7b951f596b4512aa96d9d8e847843fc`.
The paired performance report contains 48 samples and 288 passing assertions.
All 24 complete saved-state/minimap and 24 uncropped battle-pixel pairs match,
including six retained Frontier/Machine pairs against VF064. Twelve initial
archive state/pixel checks also match; rendered/controller sources stay frozen.

Actual computation is CPU and rendering is Canvas. Thirty samples prove WASM
steering/contact execution; eighteen disabled samples use ordered JavaScript.
Enabled mode still uses the complete sparse JavaScript steering path. This
establishes exact arithmetic/physical preservation, not GPU or hardware FPS.

The table shows medians of three WASM-enabled runs at 2,000 starting actors.
Stage means are medians of each run's `totalMs/count`; render time is a separate
20-render burst. Production, reinforcement and physical deaths remain active.

| Scene | Final live actors | Tick ms | Render ms | Movement mean ms | Arsenal mean ms | Rounds mean ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Synod / Dominion | 1,992 | 65.309 | 12.140 | 38.965 | 13.701 | 5.298 |
| Free Worlds / Sporehost | 2,056 | 38.959 | 14.205 | 18.409 | 9.820 | 3.728 |
| Conclave / Synod | 1,959 | 51.525 | 14.525 | 20.705 | 10.481 | 9.075 |

The retained identical Frontier/Machine scene has these observed short costs:

| Starting actors | VF064 tick ms | VF065 tick ms | Tick change | VF064 render ms | VF065 render ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 20.775 | 22.647 | +9.0% | 8.325 | 8.370 |
| 2,000 | 41.847 | 43.507 | +4.0% | 13.965 | 13.835 |

These observations do not demonstrate a throughput improvement. Three repeats
and overlapping timings do not establish a cause or statistical confidence.
Keep this final-source result; the earlier failed Windows run's different timing
direction cannot substitute for a matched comparison on this host.

The fixture uses 60 warm-up ticks, 120 measured ticks and 20 paused render calls.
Actors occupy three systems and only part of the battle is visible. It measures
short costs, not full-frame p95, sustained presentation or late-battle peaks.
Do not add stage p95s or convert tick-plus-render means into claimed FPS.

## Profiling and implementation order

1. Repeat the retained old-fleet trace with identical initial/future state and
   pixels. Profile host/query preparation, allocations and round-pool metadata
   writes as hypotheses for the observed overhead. Keep the correctness cleanup;
   do not remove tag clearing or weaken reuse tests to reduce a timing number.
2. Profile movement first: neighbor/formation/target/thrust work, candidate
   density, packing, cache hits and WASM/sparse-JavaScript dispatch. Reuse exact
   derived membership/buffers only with live eligibility and original ordering.
3. Profile arsenals next: physical mount solutions, support checks, occluding
   beams, voxel mutations and allocations. Free Worlds/Sporehost arsenal p95 is
   62.9–64.8 ms versus a 9.820 ms mean; trace those bursts before choosing a fix.
   Timers, power/ammo/shields and recoil must remain live within firing order.
4. Profile Conclave/Synod rounds and contacts, then rendering/HUD/GC. Preserve
   ordered interception, penetration, friendly obstruction, real payloads and
   stable compaction. Reuse unchanged geometry and retired-object storage without
   reducing visible effects or authoritative off-screen combat.

Choose the specific function from a trace, not a stage label. Alternate repeated
baseline/candidate measurements on the same hardware, source, saved checkpoint,
seed, content and backend. Serialize browser workloads; record counter deltas,
allocation/GC costs and cold/warm distributions. Keep each optimization separate
and reversible, with a pinned reference and explicit rollback details.

## Physical correctness and release contract

Preserve the authoritative 1/60 timestep, AI/subsystem cadence, actors, projectiles,
contacts, RNG/order, finite resources, production governors and debris/effect
lifetimes. Preserve supported mounts, recoil/thrust, directional shields, damage,
fracture, conversion geometry/ownership, repair/salvage budgets and player commands.
No silent caps, dropped work, shortened life or reduced simulation rate.

Invalidate derived caches at the actual phase of movement, spawning, death, warp,
conversion, fracture and geometry change. Require exact complete saved state,
minimap and uncropped pixels, including initial archive preconditions and active
controller/resource futures. Generate standalone from modular source. Run required
core, smoke, compatibility and release gates; record historical audits separately.
Rollback changes that alter ordered outcomes or lack a repeated matched benefit.

## Hardware qualification target

Target actual **full-frame p95 ≤ 16.67 ms** while simulation keeps real-time pace.
Measure all fixed ticks, contacts/controllers, rendering, HUD and bookkeeping in
each frame; report p50/p99, over-budget frames, RAF/presentation intervals and
simulation seconds per wall second. Smooth display with slowed physics fails.

The current report uses managed Linux, AMD EPYC 9V74 processor model, five logical
CPUs and 35,743,784,960 bytes of memory, with Chromium 154.0.8037.57. A separate environment probe
reports available parallelism four. This is not an 80-core allocation or a
consumer-hardware 60 FPS result. WASM is CPU execution, not a hardware GPU pass.

Qualify documented consumer hardware with actual adapter/device/backend readbacks,
1,000/2,000 actors, dense and distributed fronts, distant/close views, production,
reinforcement and late damaged fleets. Include 15-minute real-wall-clock battles
and sustained fixtures. Report exact tested scope and unavailable GPU capability.
Hardware GPU and sustained 60 FPS are not established by the current evidence.

Keep faction tuning separate: held duels and mirrored fighter differences are
actual limits of the short balance matrix. Longer autonomous mixed-fleet matchups
need their own evidence; no universal 25-faction balance claim follows here.
