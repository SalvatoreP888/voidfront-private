# VF-062 — massive-battle optimization plan

Status: planned, not implemented or performance-qualified. Written October 11,
2026 against shipped runtime `1920b688a9fd18c264d39c22f623e550c873d1b6`.
The [VF-061 report](VF061_VERIFICATION.md) and its linked raw evidence are the
baseline. This document defines the next engineering work and acceptance gates.

## Goal and hardware

Make representative 2,000-ship battles run at 60 presented frames per second
while the authoritative fixed 60 Hz simulation advances at normal 1× speed.
Keep complete ships, all combat mechanics, current weapon timing, physical
destruction, shield behavior and save compatibility.

The provisional player profile is 1920×1080, DPR 1, on a physical gaming PC.
CPU, GPU, RAM, operating system, display refresh and browser still need to be
recorded for that machine. Hardware qualification remains pending until that
environment is available. Continue software comparisons at the existing
1280×800/DPR 1 cloud configuration; do not combine the two results.

The starting scope is the existing mixed ordinary fleet and representative
fleets using the new weapons. Benchmark recipes must publish faction and class
mix, component/voxel counts, active shield banks, production settings and
ordnance/hazard populations. A ship count alone is not a workload definition.

## Measured starting point

| Existing software fixture | RAF rate | p95 callback interval | Actual simulation speed |
| --- | ---: | ---: | ---: |
| 2,000 ordinary ships | 24.801 | 50.1 ms | 0.415× |
| 1,000 Stormglass/Loom ships | 22.401 | 83.3 ms | 0.398× |

These existing headless samples measure RAF intervals and authoritative tick
progress. They are not physical-display presentation measurements; the future
hardware acceptance gate below requires that additional evidence.

The ordinary live profile reports 26.9 ms median per simulation tick and 4.5 ms
for drawing. Movement is 14.4 ms, contacts 3.9 ms and weapons 5.2 ms at their
individual medians. Exotic weapon work reaches 46.3 ms at p95. Stage quantiles
are diagnostic and must not be added together as a measured complete frame.

The planning budget is roughly 10–11 ms simulation, 4 ms rendering and the
remaining frame time for browser/UI overhead. These are engineering targets,
not predicted gains. The current software simulation needs roughly 55% less
time, plus headroom, to approach 16.7 ms complete frames.

Steering and contacts already use ordered Float64 WebAssembly. In the separate
120-tick sample, complete steering preparation costs about 0.67 ms/tick,
`solvePropulsion` 0.52 ms, `pilotCombatGoal` 0.55 ms, `rememberDrive` 0.33 ms and
`goalFor` 0.42 ms. Even removing all of those costs would not close the gap.
Inclusive profile samples are not additional costs on top of their parent stages.

## Work sequence

### 0. Lock reproducible baselines and the performance contract

- Retain the VF-061 baseline and exact rules, seeds, actor order and source hashes.
- Extend the live profiler to capture complete frames, authoritative tick
  progress, simulation debt, long tasks, allocations and actual work counts.
  Use instrumented captures for diagnosis and separate uninstrumented captures
  for performance claims.
- Keep ordinary-2,000, Stormglass/Loom-1,000 and blackout-1,000 continuity cases.
  Add versioned 2,000-ship Stormglass/Loom and Inertial/Stormglass cases, plus
  seeded overlapping reactor/magazine failures, shield impacts and production.
  Their baseline costs are currently unmeasured; report them before setting
  expectations for gains.
- Establish a physical-machine baseline with the same recipes and document
  actual backends. A missing requested GPU adapter fails hardware qualification.

Deliverable: source-bound baseline captures and a repeatable player-machine
benchmark command. Existing short live profiles remain historical evidence.

### 1. Optimize the complete movement pipeline

This is the first implementation priority. Start at `moveShip`, steering
preparation and `integrateThrusters` in `03-main.js`, and `SteeringKernel` in
`09-performance-core.js`.

- Prototype persistent Float64 actor records and compiled immutable propulsion
  metadata, with bounded storage and explicit birth, damage, repair, fracture,
  transit, reset and load invalidation.
- Reduce repeated object lookups, record packing, host/native crossings and
  publication across steering, neighbor processing, thrust allocation and
  integration. Measure the entire movement stage, not just the small solver.
- Preserve the existing sequential observations: later actors can see earlier
  movement, recoil, spawns and state changes. Publish mutations at the original
  observable boundaries; do not precompute all actors from a stale snapshot.
- Retain surviving center of mass, all four thrust-allocation passes, static
  sweeps, AI transitions, transfer rules, angular motion and launch inheritance.
  Keep Float64 arithmetic and reduction order; the current object/save API stays
  the compatibility boundary.

Gate: independently match all 170 designs and the existing 16,370 movement
steps, steering/contact behavior and complete battle futures. Retain the
prototype only if full-battle timings show a repeatable gain beyond baseline
variation, with no unexplained frame-spike regression. If packing/publication
cost erases the gain, revise the boundary before expanding the migration.

### 2. Reduce weapon-targeting spikes

This can develop alongside movement after ownership of the shared host file is
assigned. Start with `saucerMountTarget`, component targeting and exotic queries.

- Build ordered numeric candidate views and apply conservative axis rejection
  before the existing exact distance tests.
- Reuse geometric calculations only while all source and target coordinates
  match. Cache immutable mount offsets and angle-dependent trigonometry with
  precise geometry/angle invalidation.
- Read eligibility, HP, claims, shield/resource state and projectile generations
  live between mounts. Preserve preferred-target weights, strict tie order,
  charge resets, scan cadence, volley timing and initialized projectile recoil.
- Optimize the broader ordered target-processing path after measuring the
  narrow changes. The sampled exotic saucer target work is about 2.38 ms/tick;
  it is useful work but does not explain the whole worst-case weapon spike.

Gate: mount/target, recoil, resource and all nine exotic-weapon contracts pass;
full state/RNG and future outcomes remain exact. Both median cost and p95/p99
weapon/frame spikes are reported for dense mixed and exotic fleets.

### 3. Reduce contact overhead and allocation stalls

- Reuse validated static packets and immutable metadata; reduce redundant
  host/native copying around the existing contact kernel.
- Preserve every collision pass, ordered pair response, static sweep tie,
  live wreck, actor and established fallback. Parallel pair resolution is not
  compatible with the existing sequential response contract.
- Measure bounded steering-packet reuse, shield bookkeeping without temporary
  arrays, zero-COM fast paths and hazard membership indexing as smaller follow-ups.
  Maintain exact NaN/signed-zero behavior and reset/load cleanup where relevant.
- Require storage to return to a stable envelope across repeated fleet creation,
  destruction and resets; track JS heap and native/renderer allocations.

Gate: contact, conservation, lifecycle and sustained-save checks pass, and
measured improvement survives full-battle integration. Small cleanup remains
subordinate to movement and targeting.

### 4. Optimize presentation and evaluate worker isolation

- Profile the existing native GPU renderer on actual hardware first. Reduce
  redundant state changes and batch compatible draws while retaining draw order,
  clipping, blending, all firing/shield/damage art and the existing Canvas path.
- Keep exact uncropped RGBA comparisons for optimizations within the existing
  renderer. Cross-backend visual comparisons need declared antialiasing
  tolerances and reviewed differences; they do not replace the exact CPU oracle.
- Consider simulation-worker isolation only after the synchronous simulation
  budget and ownership boundary are understood. A worker may improve input and
  drawing responsiveness; it cannot make a 25 ms simulation tick run at 60 Hz.
- If a worker is justified, require ordered tick-stamped commands, bounded
  snapshot transport and freshness, deterministic pause/resume, editor handoff,
  active-hazard saves and error recovery. Measure transfer/copy costs before
  promoting it. Keep simulation state independent of renderer resources.

Gate: full rendering/HUD/input checks pass and actual complete frames improve.
GPU simulation expansion is a separate decision; Float32 or reordered physics
cannot silently replace the existing compatibility contract.

## Definition of successful 60 FPS qualification

These are proposed stricter VF-062 gates, not a claim that the current build
passes them. They refine the older provisional [measurement protocol](PERFORMANCE.md).

- Name the physical machine, browser, renderer/compute backends, viewport/DPR,
  display refresh, settings, exact commit, seed and fixture recipe.
- After a declared warmup, require at least 59.5 presented Hz, p95 frame interval
  at most 18 ms and p99 at most 33.4 ms. Authoritative simulation/wall progress
  must remain within 0.98–1.02× in every 10-second window at requested 1×.
- Measure actual presentation with browser tracing or equivalent frame evidence;
  RAF callbacks alone cannot prove that frames were presented. Report repeated
  snapshots, long tasks and missed frames rather than hiding them in averages.
- Bound simulation debt and, if workers are used, snapshot age: provisional
  p99 at most two fixed ticks and maximum 100 ms. Catch-up or repeated rendering
  of old state cannot qualify a slow simulation.
- Run three independent live trials per target recipe, including at least
  120 seconds of recorded foreground play after warmup. Report fixed-window
  actor/ordnance/hazard counts and peak combat bursts. If attrition removes the
  requested massive workload, that period cannot establish 2,000-live-ship
  capacity; retain it as evolving-battle evidence and improve the fixture.
- Complete a 900-wall-second production/destruction/relief soak with unchanged
  resources, spawning, debris lifetime, effects and physics. Record actual
  simulation progress separately and apply the frame/speed gates throughout.

## Regression and promotion policy

Each implementation slice gets focused independent correctness checks and at
least five alternating reference/candidate performance pairs. Keep exact actor
order, simulation/RNG state, resources, chronicle/history, saves and render
oracles. Never compare different gameplay rules as an optimization A/B pair.

The final integrated candidate must pass the current 110 required release
gates, both actual builds' five 3,600 + 120-tick endurance cases, both uncropped
render-parity suites and the complete performance/soak matrix. Preserve and
report the separate known historical audit mismatch and explicit capability
skips. Run the full release after integration, not after every small patch.

Use separately reviewable commits and keep the prior exact implementation as a
reference until each replacement is qualified. Assign movement/core, targeting,
presentation and verification owners; serialize edits to shared host sections
and serialize timing/browser qualification so parallel work cannot contaminate
the measurements. No unrelated gameplay expansion belongs in this pass.

First milestone: deliver and measure the movement-pipeline prototype and target
spike reductions against VF-061. Then use those results to decide whether contact,
rendering or worker work offers the largest remaining gain. No speed multiplier
or completion estimate is promised before those measurements.
