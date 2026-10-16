# VF069 engine throughput

Baseline: merged VF068, `db27ba8234ef04832a5e94d0d8e3efa91b683525`.
Requested target: improve battle performance by 50% where feasible while
preserving the simulation and visual output. A 50% time reduction means twice
the throughput; a 50% throughput gain means one third less time. Both metrics
are reported separately. Paired benchmark and required
software release/endurance qualification are complete, with platform and
historical limits recorded separately.
The [verification record](VF069_VERIFICATION.md) pins the runtime and records
development failures separately from final qualification.

## Engine changes

- Return ordered live spatial buckets from the existing rectangle cache instead
  of flattening the entire candidate neighborhood into a new array.
- Reuse class membership for Dominion's every-tick capital-screen queries.
  Observe plain class assignments without adding enumerable saved fields;
  retain source-order continuation after live iterator mutations. Sparse users
  keep their original traversal, and grid rebuilds release old membership.
- Skip retained empty grid cells before deriving projectile bounds.
- Cache conservative projectile-bucket boxes within the fixed-geometry
  projectile phase. Damage and impulses leave hull origins/radii in place;
  actual origin writers and spatial membership changes invalidate the boxes.
  Reset row caches collectively on spatial Map replacement, so reused live
  buckets do not keep retired maps alive. Close the batch before deferred damage
  and on exceptions. Boxes only discard buckets that cannot pass the original per-hull predicate. Physical shield,
  voxel, penetration, recoil and ordered impact paths remain authoritative.
- Avoid sorting the entire destruction-controller roster on every fixed tick.
  Check full membership, encounter order and reference keys each tick; rebuild
  stable ordering after births, removals, identity changes, reset or restore.
- Reuse force-solver scalar loads while retaining four bounded allocation passes,
  Float64 arithmetic order and every actual actuator and power limit.
- Record optional `frameWork` alongside stage timings. This covers synchronous
  application frame work, including due ticks, camera, rendering and HUD; it
  does not include browser composition or asynchronous GPU completion.

These changes preserve 25 factions, 218 stock designs, tiny blaster fighters,
physical thrust/damage/fractures, shields, ammunition, carrier governors and
warp behavior. There is no physics/balance retuning or new save format.

## Measured results

Final runtime: `2ea1bbb944d263b38084fcbce2d8582996c8f76d`; standalone SHA-256
`e893ba498e7e8caba29e27a36c2255ddb6a8cb7044e9c32379e523285f040040`.
The managed Linux host reports five logical CPUs, AMD EPYC 9V74. These are
CPU/Canvas observations with separately verified native CPU/WASM and ordered
JavaScript paths. The physical-adapter probe found no native WebGPU adapter.

The strongest native fresh-battle physics result is **32.75% less CPU time per
tick, or 48.70% greater throughput**. The JavaScript fallback reaches 52.17%
greater throughput in one case. These gains do not apply uniformly: several
cases are nearly unchanged and the table retains adverse results. The requested
50% improvement is approached or reached for selected physics workloads;
a 50% overall CPU-time reduction or frame-rate gain is not established.

Each value below is the median of five per-run batch means. Positive reduction
means less time; negative reduction means more time. They are not individual
tick percentiles. Pairs alternate reference/candidate order. Raw distributions,
source hashes and every adverse pair are retained in the evidence.

### Native CPU / WASM

| Battle | Tick ms, reference → candidate | Less CPU time | More throughput | Faster pairs |
| --- | ---: | ---: | ---: | ---: |
| Synod / Dominion (1,000) | 33.38 → 24.46 | +26.73% | +36.47% | 5/5 |
| Synod / Dominion (2,000) | 58.46 → 39.32 | +32.75% | +48.70% | 5/5 |
| Free Worlds / Sporehost (1,000) | 21.53 → 21.47 | +0.29% | +0.29% | 4/5 |
| Free Worlds / Sporehost (2,000) | 37.04 → 36.54 | +1.33% | +1.35% | 4/5 |
| Conclave / Synod (1,000) | 34.07 → 32.79 | +3.75% | +3.90% | 3/5 |
| Conclave / Synod (2,000) | 53.99 → 54.09 | -0.19% | -0.19% | 3/5 |

### Ordered JavaScript fallback

| Battle | Tick ms, reference → candidate | Less CPU time | More throughput | Faster pairs |
| --- | ---: | ---: | ---: | ---: |
| Synod / Dominion (1,000) | 37.01 → 24.32 | +34.28% | +52.17% | 5/5 |
| Synod / Dominion (2,000) | 64.03 → 42.59 | +33.48% | +50.34% | 5/5 |
| Free Worlds / Sporehost (1,000) | 22.65 → 23.15 | -2.22% | -2.17% | 3/5 |
| Free Worlds / Sporehost (2,000) | 39.94 → 38.43 | +3.78% | +3.93% | 4/5 |
| Conclave / Synod (1,000) | 33.28 → 32.97 | +0.92% | +0.93% | 4/5 |
| Conclave / Synod (2,000) | 58.34 → 56.72 | +2.78% | +2.86% | 4/5 |

### Developed battles

The reference advances 1,200 fixed ticks before capturing the shared checkpoint.
Both measured applications then advance the same additional 480 ticks. All 95
checks pass, including complete ordered state/RNG and full battlefield/minimap
pixels. Surviving actor, wreck and round counts are identical in every pair.

| Initial battle | Tick ms, reference → candidate | Less CPU time | More throughput | Final actors / wrecks / rounds |
| --- | ---: | ---: | ---: | ---: |
| Synod / Dominion (2,000) | 70.07 → 56.39 | +19.53% | +24.26% | 1682 / 221 / 1065 |
| Free Worlds / Sporehost (2,000) | 44.88 → 43.93 | +2.12% | +2.17% | 1809 / 133 / 583 |
| Conclave / Synod (2,000) | 61.14 → 56.73 | +7.20% | +7.76% | 1413 / 379 / 1608 |

### Normal-speed live frames

Five alternating pairs per case observe six-second wall windows at requested
1x speed after the identical warm checkpoint. Frame distributions pool the
actual observed frames; simulation rate is the median of the five actual
simulated-seconds/wall-second observations. All 125 checks pass.

| Initial battle | p95 synchronous frame work, ms | p95 RAF interval, ms | Actual simulation rate, reference → candidate |
| --- | ---: | ---: | ---: |
| Synod / Dominion (2,000) | 103.7 → 69.8 | 116.7 → 83.4 | 0.1822 → 0.2363 |
| Free Worlds / Sporehost (2,000) | 69.1 → 66.2 | 83.4 → 83.4 | 0.2553 → 0.2658 |
| Conclave / Synod (2,000) | 106.7 → 90.6 | 116.7 → 100.0 | 0.1951 → 0.2054 |

In Synod/Dominion, mean synchronous frame work falls about 28.2% and p95 work
falls 32.7%; median simulation progress per wall second rises about 29.7%.
This host still runs these massive battles below real-time speed. Synchronous
CPU work excludes browser composition and asynchronous GPU completion.
Live variants progress different numbers of physical ticks in the same wall
window, so their final actor/round/wreck loads differ; the raw reports retain
those counts. The exact same-tick state/pixel comparisons occur before the
live observation. No tick/render burst is converted into a hardware FPS claim.

Across the four final matrices, **596 checks pass with zero failures**. The
separate diagnostic profile passes 23 checks; its instrumented times do not
count as throughput evidence. Required release/endurance qualification is
recorded separately in [verification](VF069_VERIFICATION.md).

## Reproduction

Use the committed tools dependencies, Chromium (`CHROME_BIN`) and the existing
loopback server from `node tools/serve.mjs`. Extract the baseline without a
second checkout, generate the candidate from source, and run serial workloads:

```bash
mkdir -p _scratch/vf069/reference
git archive db27ba8234ef04832a5e94d0d8e3efa91b683525 modular Voidfront_Ancients_Ascendant.html tools/build_manifest.json | tar -x -C _scratch/vf069/reference
python tools/build_monolith.py --manifest tools/build_manifest.json
CHROME_BIN=/usr/bin/chromium VF_ENGINE_REFERENCE=_scratch/vf069/reference node tools/benchmark_engine.mjs
```

The default matrix has six current-rule battle fixtures: Synod/Dominion,
Free Worlds/Sporehost and Conclave/Synod, each at 1,000 and 2,000 actors.
The fixtures are fighter-heavy component fleets with heavy escorts; they do not
represent every possible capital-heavy or custom fleet. The viewport is
1,280 × 800 at DPR 1, with a fixed populated front, shake/director disabled,
production and relief enabled. Each has five alternating pairs. Both builds
prepare the same seeded backdrop, then load the same actual reference checkpoint. Independent full-state/RNG and
uncropped battlefield/minimap hashes must match before and after the timing
workload. The unchanged `__test.bench` method times actual simulation loops,
rendering and HUD work separately on both builds. Each call first performs 120
untimed warmup ticks. The first batch then measures 60 ticks; the second call
warms another 120 and measures 180 ticks. Each also measures 40 paused renders
and 20 HUD updates separately. Reports retain the actual timed tick ranges,
batch means, heap observations, executed kernel counters and errors. Quantiles
of batch means are not individual tick/frame quantiles. Source, generated
artifact, served response and harness hashes are bound to each report.
Checkpoints are losslessly compressed beside the report.

Use `VF_ENGINE_JS=1` for the ordered JavaScript fallback. `VF_ENGINE_MODE=live`
adds normal 1x RAF observation, complete synchronous callback timings, raw
frame intervals and simulation-seconds/wall-second evidence; it does not turn
isolated tick/render timings into FPS. `VF_ENGINE_MODE=profile` records separate
CDP profiles; instrumented timings are diagnostic only. Cases, pair count and
workload sizes have explicit `VF_ENGINE_*` overrides in the runner.
`VF_ENGINE_PREPARE_TICKS=1200` captures an actual post-engagement reference
checkpoint before either measured variant starts. Preparation is not timed and
does not substitute for the real-duration endurance gates.

## Qualification boundaries

Independent pure query/physics oracles and the existing mount, movement and
spatial/contact gates run during development. Final qualification requires the
complete release profile, historical compatibility, both generated/modular
builds and both actual 900-second 2,000-actor endurance/replay runs. All 168
required suites and both real-duration soaks pass on the frozen runtime. The known
historical Linux golden audit remains a separate result. CPU/Canvas evidence
from the managed host cannot qualify consumer-hardware 60 FPS or WebGPU speed.

Development prototypes and adverse pairs are retained under `_scratch/vf069`.
The original per-tick debug-hook measurements refreshed the HUD every tick;
they remain as legacy debug-plus-HUD observations, not pure physics timings.
The corrected schema-2 runner uses the existing raw-loop timing API without
changing either measured application's code. Normal RAF frame probes supply
real per-frame distributions separately.
An unrestricted class-observer prototype made sparse Conclave searches slower;
the final source restricts that index to the measured frequent Dominion path.
The initial new unit oracle also exposed a cross-realm array comparison in its
test harness; the corrected assertion compares each actual actor identity and
position, preserving a stronger ordering check.

The separate CDP diagnostics still show physical movement (`moveShip`,
`integrateThrusters`), nearest-neighbor searches (`nearest`, `near`) and weapon
updates among the remaining costs. The next pass should measure those shared
paths across the weaker matchups before choosing further changes. No broader
50% gain is inferred from the Dominion query improvement.

Rollback the VF069 change as a unit, including matching test/manifest updates,
regenerate the standalone from the restored modular source and run its release
profile. Saves require no migration because this slice changes only derived
work and instrumentation.
