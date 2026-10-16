# VF069 engine throughput

Baseline: merged VF068, `db27ba8234ef04832a5e94d0d8e3efa91b683525`.
Target: reduce measured battle CPU cost by 50% where feasible, while preserving
the simulation and visual output. A 50% reduction means twice the throughput;
percentage throughput gains and percentage time reductions are reported
separately. Qualification is in progress; this document does not yet claim a
release pass or the target gain.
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
  and on exceptions. Boxes only discard
  buckets that cannot pass the original per-hull predicate. Physical shield,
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
Each has five alternating pairs. Both builds prepare the same seeded backdrop,
then load the same actual reference checkpoint. Independent full-state/RNG and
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
builds and both actual 900-second 2,000-actor endurance/replay runs. The known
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

Rollback: revert the VF069 runtime commit(s), regenerate the standalone from
the reverted modular source and run the release checks. Saves require no
migration because this slice changes only derived work and instrumentation.
