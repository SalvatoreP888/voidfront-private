# VOIDFRONT — Performance, Architecture & Open-Source Master Plan

**Working title:** Voidfront Performance V3  
**Prepared for:** Sal Pistorio  
**Date:** October 3, 2026  
**Repository reviewed:** `SalvatoreP888/voidfront-private`  
**Pinned baseline:** `65d0735a5d78f7a268c27199197bde023feae407` on `main`  
**Status:** Source-reviewed engineering plan. No implementation, hardware benchmark, new test execution, or repository mutation was performed for this plan.

## Executive decision

**Keep Voidfront's web technology and existing game. Build a measured, data-oriented, progressively GPU-resident engine underneath it. Ship a stable release before the entire long-term architecture is finished.**

The proposed stack is JavaScript with incremental TypeScript boundaries, WebGPU, a shared GPU context, specialized instanced rendering, and eventually an engine worker. Keep the CPU reference and Canvas compatibility paths. Use a thin Electron package for the first desktop delivery if packaged testing confirms it behaves well; do not treat Electron as a speed upgrade. Do not undertake a Godot, Unity, Unreal, Rust, or C++ rewrite as the first performance project.

There are two tracks:

- **Shipping track:** reliable benchmarks, targeted optimizations, portable tests, build tooling, saves, user-facing diagnostics, documentation, licensing, and tested release packages.
- **Scale track:** shared GPU resources, mass rendering, compact state transport, spatial kernels, persistent state, and an ordered GPU/CPU combat protocol.

The shipping track must not depend on completing the scale track. Experimental performance paths stay behind independent flags until their correctness, recovery, and end-to-end performance gates pass.

---

## 1. What the source establishes—and what remains unmeasured

The repository ref and complete tree were inspected at the pinned commit. The principal files are `modular/js/01-compute.js`, `modular/js/02-renderer.js`, and an approximately 500 KB `modular/js/03-main.js`. The tree includes a launcher, a generated monolith, a monolith builder, an Alpha regression harness, and a long-run script. It does not contain root `README.md`, `LICENSE`, `package.json`, or `.github` workflow files at this commit. [R1]

The current compute path uploads packed fleet state, runs motion/contact/shield work, and reads the complete packed result back before host-side gameplay proceeds. `STRIDE=96` means 384 bytes per actor. Compute and rendering independently call `requestDevice()`. The graphics backend is a custom Canvas-like WebGPU renderer that generates and uploads triangle vertices from JavaScript. [R2][R3]

The host remains authoritative for significant gameplay: target selection, weapons, projectile impacts, hull damage, construction, campaign logic, and wreck contacts. Voxel connectivity **already has a GPU implementation**, plus a CPU reference. This is not an untouched HTML prototype and the plan must not recommend re-adding capabilities it already has. [R2][R4]

The October 2 changelog reports a completed 27-item bug-fix pass and Alpha-triad regression checks. Those are repository-reported historical results, not new results from this review. Do not reopen the entire historical bug list as though all entries are still unresolved. [R5]

### Evidence classification

| Classification | Meaning in this plan |
|---|---|
| Observed implementation | Directly visible in inspected source at the pinned commit. |
| Source-level correctness risk | A problematic execution path follows from the source, but has not been reproduced in a new live run here. |
| Performance candidate | Work that plausibly limits scale; priority must be confirmed by end-to-end measurements. |
| Proposed design/target | A recommendation, not an existing feature or measured capability. |

**No FPS multiplier or maximum supported battle size is established by this review.** The full-state roundtrip, CPU projectile work, render preparation, static-obstacle scans, and dense-contact repair are candidates, not a measured ranking.

---

## 2. Non-negotiable fidelity contract

The optimization project preserves the game rather than quietly simplifying it.

1. Preserve the fixed `1/60` simulation timestep and current subsystem cadences in the fidelity-preserving track. Render interpolation may change presentation, not authoritative combat state.
2. Preserve factions, weapon behavior, directional shields, shield surges, nuclear strikes, voxel-supported mounts, connected-component breakup, wreck interactions, crew accounting, production, refitting, legal warp travel, and manual/sandbox controls.
3. Preserve off-screen battles. Camera position and zoom must not change damage, collision outcomes, production, targeting cadence, or survival.
4. Do not introduce performance caps that silently remove ships, projectiles, impacts, or destruction. When resources run out, grow or chunk storage, drain work, use a correct fallback, or pause with an explicit diagnostic.
5. Preserve existing balance rules. The inspected production code contains 500/1,000 fighter-count checks; these are **existing production governors**, not proof of an unlimited engine. Consolidate them into documented configuration without silently changing values. Raising them is a separate balance/scenario change. [R4]
6. Do not replace collision with automatic hits, ignore friendly obstruction, remove physical wrecks, shorten debris lifetime, or reduce contact iterations as an undocumented optimization.
7. Preserve ordered gameplay. CPU iteration order, target reservations, RNG consumption, spawn timing, shield depletion, interception, and penetration can affect outcomes.
8. Keep a runnable pinned reference and independently switchable candidate backends. A failed candidate must not invalidate the stable release.

### Corrections to the earlier high-level advice

**Do not blindly swap-remove projectiles.** `updateRounds()` processes a fixed initial count in reverse order, while impacts can append fragments and mutate other projectiles. Use stable compaction or a separate stable processing-order list. Preserve when newly spawned rounds become eligible. [R4]

**Do not reduce remote-system simulation to 1 Hz by default.** That changes combat. First optimize scheduling, batching, culling, and data access at the existing cadence. Any approximate strategic mode is a separately named future gameplay mode, not this performance fix.

**Do not remove full readbacks before migrating their consumers.** Host weapon, shield, targeting, selection, and damage code needs current state. A compact per-tick bridge is a valid intermediate architecture; sparse telemetry alone is not a replacement for authoritative combat data.

**Do not assume GPU impacts are cheap to send to the CPU.** Event volume can become enormous, and many impacts are causally dependent. The bridge requires ordering, revisions, overflow handling, and continuation—not merely an array of unordered hit notifications.

**Do not label GPU rendering as zero CPU cost.** The existing renderer already batches; the proposed win is less per-object JavaScript geometry generation and better state sharing, not a claim that the current renderer uses one GPU draw call for every ship.

---

## 3. Define “huge” with testable workloads

Use these as **proposed benchmark tiers**, not advertised support claims or runtime caps.

| Tier | Ship actors | Ordnance | Intended use |
|---|---:|---:|---|
| Baseline | Opening campaign and current representative mid-battle saves | Natural load | Ensure small battles do not regress. |
| Release candidate | 1,000 | 5,000 | Initial sustained full-combat target. |
| Large | 5,000 | 25,000 | Main architecture stress milestone. |
| Extreme | 10,000 | 50,000 | GPU-residency and combat-bridge milestone. |
| Exploration | 25,000+ | Explicitly reported | Find limits; no release promise. |

Biters, ram drones, seekers, and ordinary rounds need separate counters. Some swarm entities are stored as ordnance rather than ship actors. A “10,000-unit battle” label must explain what is actually simulated and how many are engaged, visible, colliding, and taking damage.

For each size, include open-space transit, a dense central furball, constrained gate arrival, projectile-heavy combat, sustained shield fire, a destructive capital engagement, simultaneous combat in all three systems, and maximum-density zoomed-out rendering.

### Initial release acceptance targets

Select the release tier and hardware profile after the first measurements. A reasonable provisional 60-FPS profile is:

- Sustained actual simulation speed at least 0.98× at requested 1× during the defined benchmark window.
- Approximately 60 presented frames/second; provisional p95 frame interval no worse than 20 ms and p99 no worse than 40 ms, with loading/compilation measured separately rather than hidden.
- No persistent simulation backlog, unexplained actor loss, invalid state, sustained clipping beyond the approved reference tolerance, or event-buffer drops.
- No repeatable end-to-end regression above 5% in a supported scenario without explicit review; noise must be characterized before enforcing the threshold.
- No unbounded memory trend in repeatable spawn/destruction/reset cycles; retain documented reusable capacity rather than requiring memory to return to zero.

These numbers are planning targets, not results. Track a separate 30-FPS profile if that is the honest outcome for lower-power hardware; do not lower simulation fidelity to meet it silently.

At `DT=1/60`, 30× requires 1,800 simulated ticks per real second. Treat this as a throughput request. Do not skip collision ticks to make the speed control look successful.

### Why the current transport matters

For 10,000 actors, one 96-float state image is 3.84 MB. Uploading and reading it back 60 times/second implies **460.8 MB/s of logical payload**, before extra copies, packing, GPU-internal passes, or rendering traffic. This is arithmetic from the source layout, not a measured bus transfer or a claim that unified-memory systems behave like discrete GPUs. Synchronization and host processing may matter more than raw bandwidth. [R2]

---

## 4. Benchmarking and correctness infrastructure first

### 4.1 Repair the existing harness

`tools/regress_alpha.mjs` hardcodes a Windows Chrome location and a localhost port, permits SwiftShader, waits a fixed four seconds for GPU activation, and calls a result successful based on no exception plus finite state. It does not make that result sufficient evidence of physical-GPU performance. [R6]

Parameterize the browser executable and base URL. Replace fixed waits with readiness predicates. Assert the requested simulation and renderer backends independently. Record adapter information, fallback status where exposed, browser version, viewport, DPR, graphics settings, seed, scenario, and exact commit.

Create separate modes:

- **Functional CI:** software rendering is permitted when clearly labeled; tests unsupported on that runner are explicitly skipped or failed, never disguised as hardware tests.
- **Physical-GPU performance:** verify the actual device/runtime, omit software-fallback-enabling flags, reject software-renderer runs from performance baselines, and record uncertainty when the platform does not disclose enough adapter information.

Keep the currently working Puppeteer approach initially. Do not replace the test framework merely for fashion.

### 4.2 Timing instrumentation

Add fixed-capacity histograms or ring buffers around:

`frame`, `step`, `computeTick`, `prepareComputeRecord`, `packComputeRecords`, `ComputeEngine.motion`, `ComputeEngine.read`, `applyComputeResult`, `validateCommittedMotion`, `separateShips`, `updateRounds`, `flushDamage`, `flushComputeTopology`, `updateWrecks`, `renderScene`, `GPUCanvas2D.endFrame`, and `updateHUD`.

Report p50/p95/p99 and maximum values alongside total workload. Separate CPU preparation, queue submission, asynchronous waiting, GPU timestamp duration when supported, and host application. The current `dispatchMs` includes work through readback; it is not a pure shader timer. Mapping waits for readable contents, and a mapped buffer cannot be used by GPU commands. [R2][W2]

Count:

- Live ships, projectiles, Biters, drones, missiles, wrecks, and dirty voxel volumes.
- Spatial candidates visited, contacts found, maximum cell occupancy, and CPU safety repairs.
- Upload bytes, readback bytes, event count, event overflows, and queue/backlog depth.
- Render vertices, instances, batches, texture uploads, atlas pages, and texture churn.
- JS allocations where available, GC pauses, estimated GPU resource bytes, and peak capacity.
- Requested speed versus actual simulation speed.

Do not add synchronous GPU waits solely to make every-frame charts available. Resolve timing queries asynchronously and keep telemetry overhead measurable.

### 4.3 Benchmark protocol

Use a versioned fixture with seed, population mix, map, orders, settings, and a command schedule. Warm up code and shaders; measure a fixed-duration interval; repeat at least five times, alternating reference and candidate where feasible. Include sustained load to expose heat/power effects. Save raw samples and manifests locally before generating summaries.

Start with the available Windows RTX 5070 machine, the AMD 128 GB mini PC, and an Apple Silicon Mac. The AMD machine's RAM capacity is not a performance guarantee. Add an ordinary lower-end/integrated-GPU target before declaring broad support. Record exact tested specifications rather than inventing minimum requirements.

### 4.4 Correctness levels

**Exact where deterministic:** unchanged CPU mechanics, stable event order, RNG state, counts, ownership, cooldown state, queued actions, and deterministic voxel components.

**Numerical tolerance:** isolated CPU/GPU motion fixtures with explicit absolute/relative tolerances and contact constraints. Existing sequential CPU and parallel GPU solvers should not be presumed bit-identical.

**System invariants:** no NaNs, identity aliasing, illegal warps, stale handles, dropped commands, double kills, reused live slots, or omitted damage events.

**Campaign behavior:** repeated-seed distributions and feature-specific checks supplement exact tests; they do not replace them. “Both factions still win sometimes” is not enough to validate shields or penetration.

**Visual/input checks:** close/mid/far zoom, DPR variants, rapid camera movement, selection, clipping, shield overlays, damage-state art, controls, screenshots, and GPU/Canvas switching.

---

## 5. Phase A — Low-risk wins in the current architecture

### A1. Make automatic performance probes side-effect-free

**Current functions:** `maybeReprobeGPU`, `prepareComputeRecord`, `benchmarkReferenceMotion`, `finishAutoTrial` in `03-main.js`.

**Observed issue:** `maybeReprobeGPU()` prepares jobs from live ships. Preparation advances scan timers, hull effects, and transfer-related state. The benchmark's restoration happens after that preparation and covers a narrower movement/shield field set. A timing operation should not perform extra live gameplay updates. This is a source-level correctness risk, not a newly reproduced user-visible bug. [R4]

Split `advanceHostPreMotion()` from a pure `writeMotionSnapshot()`. Probe an isolated fixture or complete copied state, including RNG, counters, orders, damage queues, and pending spawns. Do not use partial movement snapshots as a complete world rollback. Invalidate stale probe results on reset, faction change, backend replacement, or disposal.

Auto-selection must compare the end-to-end motion path: preparation, packing, GPU work/readback, applying results, and safety repair—not only dispatch plus transport. Use warm-up, multiple samples, minimum dwell time, and hysteresis to avoid switching back and forth.

**Gate:** with simulation otherwise paused, a probe leaves a canonical world snapshot unchanged. During play, a stale asynchronous probe cannot change the current epoch or backend.

### A2. Remove full-fleet scans from per-ship production

**Current functions:** `machineConstruction`, `countFighters`, `campaignProduction`, `moveShip`, `finishComputeRecord`.

Maintain a revisioned roster index by team/type/system. Update it transactionally on spawn, death, refit/type change, and reset. Replace repeated bastion-count filtering inside `machineConstruction()` with this index. Preserve exactly when a new bastion becomes visible to later ships in the same tick; a stale once-per-tick cache can violate the existing three-bastion rule.

Consolidate duplicated production logic between CPU and GPU paths into a shared host phase **without changing call order**. Keep balance values in a separate configuration module.

**Gate:** reference and candidate construction decisions, launch timing, RNG state, and pending-spawn counts match in controlled Machine and carrier fixtures.

### A3. Reuse compute staging storage safely

**Current functions:** `shieldSnapshot`, `prepareComputeRecord`, `packComputeRecords`, `applyComputeResult`.

Replace fresh jobs, shield clones, goal objects, and finite-field test arrays with reusable typed storage or reusable records. Separate immutable ship definition data from dynamic state. Keep fallback snapshots immutable until the corresponding transaction commits or fails; object reuse must not destroy recovery data.

Update static obstacle buffers by world revision rather than uploading unchanged obstacles every motion tick. Define revisions for station/world geometry changes and reset. Do not assume array identity alone proves content immutability.

**Gate:** fewer allocations and upload bytes, identical controlled gameplay output, and successful forced-failure recovery.

### A4. Stable projectile compaction and pooling

**Current functions:** `initRound`, `updateRounds`, `fire`, `emitFragments`, `detonate`, interception handlers.

First retain JavaScript projectile objects and remove dead entries with stable compaction after processing. Preserve the original reverse iteration over the tick-start population, immediate `_gone`/interception visibility, and the treatment of fragments appended during the tick. Audit code that reads `rounds.length` or directly scans the array before replacing `splice` with tombstones.

Only then add a reusable pool with stable handles. A slot cannot be reused until all references and in-flight work from its prior generation are retired. Keep processing order independent of pool storage order.

**Gate:** shields depleted by simultaneous shots, interception races, piercing rounds, ricochets, and fragment birth all match the reference fixtures.

### A5. Scratch buffers and HUD aggregation

Give nested spatial-query consumers their own scratch buffers. Do not share one array across a caller and a callee that both reset it. Prefer iterator/query callbacks where their ordering is explicit.

Build one reusable HUD summary per existing refresh interval. Avoid repeated roster filters for every panel. Move status text updates behind value changes, but preserve visibility and accessibility states.

**Gate:** allocation/DOM work decreases without stale counters or selection regressions.

---

## 6. Phase B — Establish clean boundaries, not a big-bang rewrite

Introduce modules incrementally. Each extraction is behavior-only and independently reviewable. Keep the old entrypoint as a compatibility facade while callers migrate.

Proposed destination structure:

```text
src/
  app/bootstrap.ts
  engine/
    clock/FixedStepClock.ts
    diagnostics/PerfRecorder.ts
    state/EntityRegistry.ts
    state/WorldSnapshot.ts
    state/CommandQueue.ts
    gpu/GpuContext.ts
    gpu/BufferArena.ts
    gpu/ReadbackRing.ts
    gpu/ComputeBackend.ts
    gpu/shaders/*.wgsl
    spatial/ShipGrid.ts
    spatial/StaticObstacleIndex.ts
    rendering/RenderBackend.ts
    rendering/LegacyCanvasAdapter.ts
    rendering/MassSpriteRenderer.ts
    rendering/AtlasManager.ts
    rendering/VisibilitySystem.ts
    workers/engine.worker.ts
  game/
    campaign/ThreeSystemCampaign.ts
    factions/definitions.ts
    balance/production.ts
    fleets/ProductionSystem.ts
    combat/OrderedCombat.ts
    combat/ProjectileStore.ts
    combat/ShieldSystem.ts
    combat/ImpactProtocol.ts
    destruction/VoxelTopology.ts
    destruction/WreckSystem.ts
    persistence/SaveCodec.ts
  ui/
    Commands.ts
    HudPresenter.ts
    CameraController.ts
tests/{unit,regression,visual,performance}/
benchmarks/{scenarios,manifests}/
docs/{ARCHITECTURE,PERFORMANCE,FIDELITY,RELEASING}.md
```

These are proposed files, not existing repo paths. Use TypeScript first at command/snapshot/resource interfaces; retain existing JS via a staged migration. Formatting, type adoption, extraction, and performance changes should not be bundled into one enormous diff.

### Shared GPU device is an early prerequisite

Change `ComputeEngine.create()` and `GPUCanvas2D.create()` to accept a shared `GpuContext`, with a compatibility factory if necessary. The context owns the adapter/device, feature negotiation, loss handler, and resource lifecycle. Existing `dispose()` methods must release their own resources without destroying a borrowed device. [R2][R3]

WebGPU resources are associated with the device that creates them; the shared-buffer path must use a compatible common device. Compute dispatches are individual usage scopes; do not assume a separate compute pass is automatically required for every dispatch. Prototype pass batching with validation and equivalent results, but treat it as a later measured optimization rather than the main project. [W1]

**Gate:** all supported graphics/simulation combinations work, switching one backend does not destroy the other's device, and injected loss does not create a reset loop.

---

## 7. Phase C — A mass-rendering path that keeps the artwork

### What stays

Retain `GPUCanvas2D` and Canvas rendering for compatibility, rich capital art, dynamic hull textures, shields, overlays, and unusual geometry. Do not convert capital ships into generic dots at close zoom or lose damage silhouettes.

### What changes

Add a specialized instanced path for common small craft, simple projectiles, Biters, ram drones, and suitable effects. A shared quad or mesh plus per-instance transform, sprite/UV identity, color, and flags replaces repeated Canvas-like geometry building. The official WebGPU samples demonstrate instancing and compute-driven rendering as mechanisms, not evidence of Voidfront-scale combat performance. [W3]

Initially build instance records from the current host state. This separates rendering improvements from simulation ownership. Later, bind persistent simulation buffers directly or emit a compact render-view buffer on the GPU.

**Preserve damaged variants.** Instances must refer to the correct damage-state sprite or a damage representation that reproduces the current look. Sharing one undamaged sprite across every fighter is not a valid shortcut.

### Culling and detail

Replace `renderScene()`'s broad host traversal with conservative visibility lists. Cull using the full rendered extent: hull, shield, engines, turret reach, beams, and trails. A beam whose emitter is off-screen may still cross the viewport.

Keep individual simulation regardless of representation. At tiny projected size, markers are appropriate if they preserve current readability. Squadron symbols may be an optional tactical overlay with inspectable counts; they are not a replacement for physical craft.

Preserve layer order, premultiplied alpha, and blend semantics when batching. Global texture sorting may alter overlap and transparency. Partition by safe layers rather than indiscriminately sorting all draws.

### Atlas safety and churn

`GPUCanvas2D.texture()` can recycle the least-recently-used atlas page without excluding pages already used by the current unsubmitted frame. Under atlas pressure, queued geometry can point at overwritten texels. Treat this as a source-level rendering risk that needs an oversubscribed-atlas reproducer. [R3]

Add page pinning for the current frame and safe submission boundaries. Evict only reclaimable pages; otherwise use a temporary resource or a correct ordered flush. Version mutable images explicitly. Profile hull-sprite rebakes and text churn. Bound caches without recycling resources still referenced by in-flight work.

**Gate:** close/mid/far screenshot checks, camera sweeps, selection, atlas overflow, damage-state textures, blend ordering, and graphics fallback all pass; CPU render preparation and total frame time improve in the intended scenarios.

---

## 8. Phase D — Spatial and collision scaling

### D1. Static obstacles on the GPU

The WGSL `static_hit`, `route_goal`, and obstacle-steering code scan the static obstacle list. Several calls can occur for each actor/step. Add a static grid, compact cell-range structure, or BVH appropriate to the measured workload. [R2]

Build once per geometry revision. Insert large planets/stations into all relevant cells or use a hierarchy; indexing only their centers misses collisions. Use conservative swept bounds and deduplicate repeated obstacle references. Preserve nearest-hit selection and tie rules. Do not remove large-radius obstacles or narrow query reach to make the benchmark faster.

**Gate:** candidate coverage has no false negatives relative to the reference, including grazing hits, fast sweeps, giant bodies, boundaries, and warp arrival areas.

### D2. Dynamic spatial layout

Retain the current generation-stamped grid as the baseline. Benchmark it against a compact count/prefix-sum/scatter grid or sorted-cell layout at representative densities. Linked lists, contention, and oversized candidate searches may matter more in a dense furball than a uniformly spread benchmark suggests.

Use separate size classes for small craft, capitals, projectiles, and wrecks where that reduces irrelevant candidates. Query every interacting class; “separate grids” must not mean “no cross-class collisions.” Preserve neighbor ordering where it influences force accumulation or reservations.

Expose maximum occupancy and candidate counts. Do not truncate neighbors under load. Capacity overflow triggers another chunk/pass or correct fallback.

### D3. CPU safety repair

`validateCommittedMotion()` can run host overlap scans and call `separateShips()` after GPU contact work. Instrument the actual repair cost and frequency. [R4]

Replace global repair with an **expanded unresolved contact island** only when that island includes every interacting neighbor needed for a correct solve. Fixing just the original two ships can push them into ships outside the pair. Test dense piles, capital/fighter interfaces, stations, zero-distance overlaps, and repeated corrections.

Do not simply remove the safety net or lower its frequency. Keep the existing contact/pass policy until a replacement passes the same-or-stronger overlap tests.

---

## 9. Phase E — Move state ownership progressively

### E1. Inventory every CPU reader and writer

For position, velocity, shield banks, targets, route state, hull integrity, and entity lifetime, list all consumers and their required tick. Relevant functions include `scanTarget`, `goalFor`, `prepareComputeRecord`, `finishComputeRecord`, `updateHumanArsenals`, `updateFlagshipNukes`, `updateEscalationArsenals`, `updateAncients`, `updateRounds`, `siteThreats`, selection helpers, and save/export code.

Each field has one authoritative writer per phase. A CPU mirror needs an explicit version/tick and cannot quietly overwrite newer GPU state.

### E2. Compact the bridge before removing it

Keep GPU buffers allocated across ticks. Upload dirty definitions and sparse commands, not unchanged full definitions. Initially return only fields actually needed by the still-authoritative host phases, **at the existing correct cadence**. This may still require a per-tick pose/shield readback. That is a meaningful intermediate improvement, not failure.

Use a readback ring for independent telemetry and snapshots, but do not pretend double buffering removes dependencies when the next authoritative tick needs the result. There is no license to use stale collision or shield state merely because the UI is smooth.

### E3. Split hot state by use

Proposed layouts:

| Store | Contents | Intended owner |
|---|---|---|
| Identity/lifecycle | Stable ID, slot, generation, team, type, alive flags | Transactional registry |
| Kinematics | Position, velocity, angle, radius, movement state | Motion backend |
| Steering | Goal, group, route, cadence, desired velocity | Steering backend |
| Shields | Four banks, timing, focus, faction modifier | Explicit combat/shield phase |
| Projectile state | Pose, energy, source/target handles, lifetime, continuation | Projectile backend |
| Hull state | Material, topology revision, systems, mounts | Initially host destruction system |
| Render view | Transform/identity and visual state references | Derived, never gameplay-authoritative |

Do not over-split into so many buffers that binding limits or extra passes erase the benefit. Benchmark small structure-of-arrays/array-of-structures-of-arrays variants.

Use integer handles and generations. The current all-float record and packed grid index have representation limits: a 20-bit grid index is not unlimited, and float32 IDs do not represent every integer beyond 2^24. Add explicit guards now and a wider/chunked design before claiming extreme capacity. [R2]

### E4. Graduate subsystems, not arbitrary percentages

A population becomes GPU-resident only after its steering, targeting, weapon interaction, collision, lifecycle, and readback needs have an explicit interface. Migrate one verifiable vertical slice at a time; keep unsupported weapon/entity cases on a correct fallback without omitting their interactions.

Long-term, move frequent target tests, simple weapon logic, and high-volume physical interactions near the resident state. The host can retain campaign decisions and complex destruction, but those decisions need exact summaries/queries at their established cadence.

**Gate:** no stale-state use, no lost commands, no reintroduced full-fleet copies hidden in HUD/selection, and measured reduction in transport and host processing at the intended tier.

---

## 10. Phase F — Ordered projectile and destruction protocol

### F1. Preserve the event model before accelerating it

The reference uses reverse projectile processing, nearest contact within each round's remaining timestep, immediate shield/material mutations, and bounded contact continuation. Do not silently replace that with a globally time-sorted solver; a new order can change combat. [R4]

Define a compatibility ordering key that represents the current system phase, projectile processing ordinal, and contact ordinal. Record physical time-of-impact separately. Freeze which newly created projectiles run this tick versus next tick.

### F2. GPU candidate generation—not speculative final damage

Begin with GPU integration/candidate generation for plain ballistic rounds against versioned conservative hull and shield bounds. Return candidate sets or a replayable query description, not a single nearest coarse hull presented as a final impact.

The host retains `rayShield`, `traceHullWide`, `impactProjectile`, `damageHull`, `detonate`, `absorbBank`, and related detailed semantics until equivalent accelerated implementations are validated.

A coarse hit on a destructible ship can pass through a hole. Rejecting the coarse candidate must not lose the true hit farther along the ray. Penetration, ricochet, and interception may alter the rest of the tick; resume the remaining segment against the relevant current revisions.

### F3. Event schema

A proposed event record includes:

```text
worldEpoch, tick, phase, processingOrdinal, contactOrdinal
projectileId, projectileGeneration
candidateId, candidateGeneration
hullRevision, shieldRevision
segmentStart, segmentEnd, remainingDt, timeOfImpact
weaponKind, energy, flags
```

Apply events once, in the defined compatible order. Reject stale epochs and handles. Changed hull/shield geometry invalidates affected speculative work; recompute locally or route that interaction back to the reference. A nuclear blast or shield collapse may invalidate many candidates.

### F4. Overflow and backpressure

Track produced count, committed count, capacity, and overflow. Overflow cannot mean “drop later hits.” Use count/scan/allocate, bounded chunks with continuation, or a replay of the uncommitted tick from immutable pre-step state with a larger buffer or reference backend. Retry must not duplicate damage, spend energy twice, or increment kills twice.

Rendering may display the last committed state while the engine drains a heavy tick. Authoritative ticks may not overtake unresolved required impacts. Even a compact event queue can be expensive in a furball; measure it before promoting the path.

### F5. Escalate by weapon family

Migrate plain rounds first, then shield interactions, detailed hull candidates, penetration/ricochet continuation, point defense, seekers, Biters/ram drones, and finally special weapons. Each family gets dedicated fixtures. Do not batch dozens of weapon migrations into one unreviewable patch.

### F6. Voxel connectivity and damaged art

Retain both current GPU `components()` and CPU `referenceComponents`/`gridComponents`. The existing GPU shader assigns one invocation to each volume; whether it helps depends on volume count, size, transfers, and readback. [R2]

Benchmark job-shape routing. Cache by occupancy/topology revision where valid; distinguish occupied-material connectivity changes from ordinary HP changes. Preserve connected-component ordering, detached mass, mount failures, crew events, and wreck creation timing. Do not defer gameplay-affecting fractures solely for visual smoothness.

Worker-side sprite baking or incremental texture updates may reduce hitches, but collision and visible damage must remain consistent. Keep a correct damage presentation while a bake is pending rather than briefly showing an undamaged hull.

---

## 11. Phase G — Threading, clock, persistence, and recovery

### Engine worker ownership

First remove DOM access from the engine. Then move GPU command encoding, shared compute/render device ownership, and appropriate host simulation work together into one engine worker using an OffscreenCanvas path that is verified on supported runtimes. Keep DOM, input capture, accessibility, and audio control on the main thread.

Do not put compute in one JavaScript context and rendering in another while assuming live GPU objects can simply be passed between them. Keep shared GPU ownership together; use explicit messages for commands and compact UI results. Auxiliary workers may handle isolated CPU jobs using transferred buffers, without cloning a complete object graph every frame.

The current renderer creates canvases through `document`; introduce a surface/font/asset provider before moving it. Preserve a main-thread compatibility engine when worker rendering is unsupported.

Workers improve scheduling isolation; they are not a guarantee of more simulation throughput. GPU computation and rendering also compete for the same device budget. Profile both together. Electron's own performance guidance likewise prioritizes avoiding renderer-thread blocking rather than promising that packaging makes code faster. [W4]

### Clock and presentation

Extract `frame` and `computePump` into a clock with explicit requested rate, accumulated work, committed tick, presentation tick, and backlog. Preserve pause, hidden-tab policy, speed changes, and the current fixed-step behavior during extraction.

Interpolate between complete states when suitable. Do not render partially applied host/GPU transactions. Bound queued GPU work so rapid simulation does not create unbounded input latency. Show honest actual speed and the measured bottleneck; do not label every slow GPU or readback scenario “CPU-limited.”

### Save/load

Design `SaveCodec` early, before persistent GPU ownership becomes widespread. Include schema and game versions, seed/RNG state, factions, campaign sites, timers, stable IDs/generations, ships, shield banks, voxel changes, projectiles, wreck state, orders, and pending actions required for correct continuation. Define which purely visual transients are omitted.

Capture at a committed tick. Test save-load-save equivalence, old-version migration, corrupt input handling, and loading on CPU/graphics fallback. Reconstruct derived indices rather than serializing temporary grid implementation details.

### Device-loss constraint

A GPU-only world cannot promise seamless recovery from a lost device using an old CPU mirror. Keep the stable hybrid path as the default until recovery is proven.

For resident mode, implement CPU checkpoints plus a command/event journal and validated reconstruction to the committed tick. Record any nondeterministic decisions required for exact replay, or retain an authoritative mirror for state that cannot be reconstructed. Do not assume identical RNG seeds make parallel GPU contact results reproducible.

If exact committed-state recovery is not established, the resident path remains experimental and clearly reports that limitation. Never silently rewind a battle, restart the world, or claim that no state was lost. A device-loss gate is required before it replaces the stable default.

---

## 12. File-by-file implementation map

| Existing file / symbols | Proposed change | First gate |
|---|---|---|
| `03-main.js`: `maybeReprobeGPU`, `prepareComputeRecord`, `benchmarkReferenceMotion`, `finishAutoTrial` | Separate pure snapshots from simulation updates; isolate probes; compare full path; reject stale results. | Probe does not mutate world/RNG/queues. |
| `03-main.js`: `frame`, `computePump`, `step`, `computeTick` | Instrument first; extract clock and explicit phases later. | Same tick/command behavior and honest actual speed. |
| `03-main.js`: `machineConstruction`, `countFighters`, production code | Transactional roster counters and shared production phases. | Construction/launch decisions preserved. |
| `03-main.js`: `shieldSnapshot`, `packComputeRecords`, `applyComputeResult` | Reusable staging, immutable fallback snapshots, compact dynamic bridge. | Recovery and controlled state parity. |
| `03-main.js`: `updateRounds`, `initRound`, `emitFragments`, `detonate` | Stable compaction, generation-safe pool, then ordered GPU candidates. | Simultaneous-impact and fragment-order fixtures. |
| `03-main.js`: `Grid`, `StaticGrid`, `scanTarget`, `steeringVelocity` | Query instrumentation, nested-safe scratch storage, conservative indices. | No missing candidates; explicit order parity. |
| `03-main.js`: `validateCommittedMotion`, `separateShips` | Count repair cost; prototype complete contact-island repair. | No added clipping or missed neighbors. |
| `03-main.js`: `renderScene`, `shipArt`, `drawOrdnance`, `drawMap`, `updateHUD` | Visibility lists, mass render adapter, shared HUD summaries. | Screenshot/input checks and lower prep cost. |
| `03-main.js`: `flushDamage`, `flushComputeTopology`, `gridComponents`, `updateWrecks` | Preserve event order; revisioned topology dispatch; later isolated worker jobs. | Components, mounts, mass, crew, and wreck interactions preserved. |
| `01-compute.js`: `ComputeEngine.create`, `dispose`, `ensureMotion` | Inject shared device; explicit resource ownership; capacity guards. | Switching/loss/growth without cross-backend destruction. |
| `01-compute.js`: `motion`, `read`, `components` | Honest timing, dirty uploads, compact readbacks, persistent buffers and event protocol in stages. | Full-step perf plus correctness; no unsupported no-readback claim. |
| `01-compute.js`: embedded `MOTION`, `TOPOLOGY` | Extract WGSL; static broadphase; measured dynamic grid alternatives. | Shader validation and numerical fixtures. |
| `02-renderer.js`: `GPUCanvas2D.create`, `dispose` | Shared context and surface provider; worker-compatible ownership. | Renderer and simulation remain independently switchable. |
| `02-renderer.js`: `texture`, `newPage`, `beginFrame`, `endFrame` | Atlas pinning, safe retirement, instanced fast path, resource accounting. | Atlas stress, blend parity, reduced render preparation. |
| `modular/index.html`, CSS files | Keep existing controls; add clear diagnostics and data-driven status. | Desktop, touch, zoom, accessibility, trial controls. |
| `modular/launcher.py`, `Voidfront.cmd` | Preserve loopback launcher; improve discoverability/errors; test clean-machine use. | Starts reliably without developer environment assumptions. |
| `tools/regress_alpha.mjs`, `tools/longrun_alpha.mjs` | Portable configuration; explicit GPU/backend assertions; fixture runner. | Repeatable cross-platform functional results. |
| `tools/build_monolith.py` | Preserve generated artifact; add reproducibility/check mode and later bundled-module inputs. | Both entrypoints pass the same functional fixtures. |
| `CHANGELOG.md`, `docs/BUGS.md` | Separate historical fixed issues, current risks, and new verified results. | No stale bug claims or unsupported benchmark claims. |

Symbols are the durable navigation anchors. Any later agent must resolve their current definitions and call sites rather than blindly editing line numbers from this snapshot.

---

## 13. Sequenced implementation backlog

These are proposed work items, not issues already created on GitHub. Each should be a narrow branch/PR with a rollback switch where relevant.

| ID | Work item | Depends on | Completion evidence |
|---|---|---|---|
| VF-001 | Freeze baseline and feature/fidelity inventory | — | Pinned reference, known issues, seed/settings manifest. |
| VF-002 | Portable regression runner and backend assertions | VF-001 | Clean setup; explicit actual backends. |
| VF-003 | Perf recorder and benchmark fixtures | VF-002 | Raw samples, workload counts, stage percentiles. |
| VF-004 | Isolated auto-probe and stale-result handling | VF-003 | No-mutation fixture; reset-during-probe passes. |
| VF-005 | Shared roster/production counters | VF-003 | Machine/carrier decisions and timing match. |
| VF-006 | Reusable staging and safe scratch arrays | VF-003 | Allocation reduction; forced-recovery fixtures. |
| VF-007 | Stable projectile compaction | VF-003 | Ordering, fragments, interception checks. |
| VF-008 | Generation-safe projectile pool | VF-007 | No stale references after reuse/growth. |
| VF-009 | Static-obstacle revisioned uploads | VF-003 | Fewer bytes; reset/geometry mutation correct. |
| VF-010 | Shared GPU context and device lifetime | VF-002 | All backend combinations and teardown checks. |
| VF-011 | Atlas pinning and texture-version tests | VF-003 | Over-capacity atlas reproducer fixed. |
| VF-012 | WGSL extraction and layout tests | VF-010 | Generated code/layout equivalence and shader tests. |
| VF-013 | Instanced small-craft rendering | VF-010, VF-011 | Art/damage parity; measured prep reduction. |
| VF-014 | Projectile/effect mass rendering | VF-013 | Layer/blend and visibility tests. |
| VF-015 | Conservative visibility lists / GPU culling trial | VF-013 | Off-screen emitter/beam and selection cases. |
| VF-016 | GPU static broadphase | VF-012 | No missed reference candidates. |
| VF-017 | Dynamic grid comparison | VF-003, VF-012 | Dense/sparse candidate and end-to-end results. |
| VF-018 | Contact-island safety repair | VF-017 | Complete-island correctness and lower repair cost. |
| VF-019 | Extract pure engine/state/command interfaces | VF-004 through VF-009 | No behavior change; no DOM dependency in extracted core. |
| VF-020 | Save format, committed snapshots, journal | VF-019 | Round-trip, malformed input, migration tests. |
| VF-021 | Compact motion bridge | VF-010, VF-019 | Explicit CPU consumer coverage and lower transport. |
| VF-022 | Resident render state | VF-013, VF-021 | No pose copy required for mass rendering. |
| VF-023 | Ordered impact protocol and overflow replay | VF-008, VF-019, VF-020 | Exactly-once commit and safe overflow fixtures. |
| VF-024 | GPU ballistic candidate vertical slice | VF-016, VF-023 | Detailed CPU impact equivalence in fixtures. |
| VF-025 | Weapon-family expansion | VF-024 | Separate per-family parity reports. |
| VF-026 | Topology job routing and damage-bake pipeline | VF-003, VF-019 | Components, damage visuals, and full-step timing. |
| VF-027 | Engine worker / main-thread fallback | VF-010, VF-019 | UI latency and worker/runtime matrix. |
| VF-028 | GPU-resident simulation graduation | VF-021 through VF-025 | All CPU dependencies covered; no stale mirrors. |
| VF-029 | Device-loss reconstruction qualification | VF-020, VF-028 | Restore committed state, no silent rollback. |
| VF-030 | Docs, license, assets, dependency audit | VF-001 | Public-source readiness checklist. |
| VF-031 | Reproducible web/monolith releases | VF-002, VF-030 | Clean-build artifact parity and checksums. |
| VF-032 | Thin desktop package and save integration | VF-020, VF-031 | Install/start/update/fallback tests. |
| VF-033 | Stable alpha qualification | VF-004 through VF-009, VF-020, VF-030 through VF-032 | Published measured envelope and no release blockers. |
| VF-034 | Large-battle default promotion | VF-013 through VF-029 as applicable | Hardware perf, fidelity, recovery, and soak gates. |

The alpha can ship with only the performance changes that pass. It need not wait for VF-028 or VF-034. Reorder performance candidates after measurements; do not reorder correctness prerequisites away.

---

## 14. Release and open-source plan

### First playable release scope

Stabilize the current three-system campaign, existing factions, battle observation/commands, destruction, scenario trials, and sandbox. Add a clear start screen, short controls guide, settings persistence, save/load, pause/reset clarity, and diagnostic export where they are not already complete. Inventory existing UI before replacing it.

Keep experimental GPU choices understandable: “stable/reference,” “validated GPU,” and “experimental resident” should reflect real capability. The selected label must match the backend actually running.

### Build and launch

The current Python launcher binds loopback and discovers a Chromium-family browser, while the monolith builder inlines the two CSS files and three scripts. Preserve these working entrypoints during migration. [R7][R8]

Add a small pinned package/tooling manifest and lockfile for tests and builds. A Vite-based setup is a proposed convenience for module development, not a prerequisite for the first optimization. Define future scripts for dev, build, functional tests, GPU tests, performance capture, and monolith verification. Document that these scripts do not exist yet.

For a desktop release, package the same game with minimal wrapper-specific code. Benchmark the packaged runtime separately from the browser. Follow Electron's security guidance: context isolation, sandboxing, restricted navigation, limited IPC, no exposed arbitrary filesystem bridge, and no production `--no-sandbox` shortcut. [W5]

Ship only tested operating-system packages. Code-sign/notarize where appropriate for distribution and label unsigned previews honestly. Do not assume browser success establishes installer/update success.

### Public repository readiness

Add `README.md`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, architecture and performance docs, issue templates, and a release checklist. Explain run/build/test commands and unsupported combinations. Preserve attribution and asset provenance. Review history for credentials, private URLs, personal data, and redistributability before changing visibility; do not publish or rewrite history without explicit authorization.

Use an explicit approved open-source license. **MIT** is the proposed simple permissive default, but it permits closed-source redistribution; **GPLv3** is a different choice for requiring source availability when distributing covered derivatives. The owner should choose deliberately before release. Record separate asset/documentation licenses and dependency obligations. [W6]

### Distribution stages

**Preview:** stable functionality, documented hardware-tested envelope, diagnostics, saves, and known issues. Source release can precede full desktop packaging once public-source gates pass.

**Alpha:** reliable clean installation, repeatable build, functional CI, regression fixtures, versioned saves, and enough sustained combat testing for the advertised tier.

**Beta:** qualified large-battle backend, longer campaign/thermal tests, migration stability, actionable issue reports, and packaging/update tests.

**1.0:** a frozen advertised support envelope, no blocking corruption or disappearing-unit issues, documented recovery behavior, maintainable contribution workflow, and complete core gameplay/tutorial experience.

Do not make multiplayer, Steam integration, a mod scripting engine, a mobile port, or a new campaign generator prerequisites for the first release. Add data-driven faction/scenario extensibility after definitions are separated; multiplayer remains a separate architecture project.

---

## 15. Risk register and go/no-go rules

| Risk | Early warning | Required response |
|---|---|---|
| Benchmark affects gameplay | State/RNG changes when probing | Isolate fixture; reject the probe implementation. |
| Optimization changes projectile order | Shield/penetration differences | Preserve compatibility order; separate storage from execution. |
| Faster render, slower whole game | Lower prep time but worse frame/tick time | Measure combined GPU contention; revert or retune. |
| Dense cell becomes near-all-pairs | Candidate count spikes | Profile grid layout and spatial density; do not discard neighbors. |
| GPU path falls back silently | “GPU passed” without active backend | Assert backend/adapter and report fallback explicitly. |
| Atlas corruption | Wrong/damaged textures during camera sweeps | Pin in-frame resources and version uploads. |
| Stale IDs after pooling | Hits on reused slots | Stable IDs plus generations and retirement fences. |
| Event overflow | Produced count exceeds capacity | Replay/chunk before commit; no dropped hits. |
| Full CPU readback sneaks back in | O(N) transport from HUD/picking | Audit consumer manifest; use compact/versioned queries. |
| Device loss loses resident state | No verified reconstruction to committed tick | Keep hybrid default; resident path stays experimental. |
| Architecture work delays launch | Release depends on every shader rewrite | Ship stable track independently. |
| Open-source release lacks permissions | Unlicensed assets/dependencies | Resolve provenance/license blockers before publication. |

### Definition of done for every performance PR

A change has: a narrowly stated bottleneck; baseline and candidate commit IDs; identical fixture/hardware/settings; raw measurements; required correctness/visual tests; no unexplained fallback; no hidden balance/fidelity changes; a rollback plan; and documentation of remaining untested combinations.

Reject a PR that claims success from FPS alone while actual simulation speed falls, that changes settings between comparisons, or that removes gameplay work to improve the score.

---

## 16. First implementation assignment

Implement **VF-001 through VF-004 only** as the first assignment:

- Preserve the current reference and inventory backend/feature behavior.
- Make the existing harness portable and prove which backend actually ran.
- Add bounded per-stage timing and representative deterministic fixtures.
- Isolate automatic performance probes and test no live-state mutation.

Do not alter weapon balance, production governors, timestep, AI cadence, shader math, renderer output, or projectile ordering in that assignment. Produce a before/after evidence package and an updated priority ranking. Only then begin the measured low-risk wins.

The next assignment is VF-005 through VF-009, split into individually reviewable changes. Shared GPU context and atlas safety follow; instancing can then proceed without waiting for full resident combat.

**The target is not a giant rewrite. It is a sequence of safe, measurable changes that makes the same Voidfront battle run better—and leaves a shippable game after each milestone.**

---

## 17. Sources and audit anchors

Repository sources are private and require access. Links are pinned to the reviewed commit so future changes do not alter this plan's evidence. Statements about runtime speed remain hypotheses unless explicitly described as source arithmetic or repository-reported historical results.

[R1]: https://github.com/SalvatoreP888/voidfront-private/tree/65d0735a5d78f7a268c27199197bde023feae407 "Pinned repository tree; reviewed through connected GitHub tree/ref endpoints"
[R2]: https://github.com/SalvatoreP888/voidfront-private/blob/65d0735a5d78f7a268c27199197bde023feae407/modular/js/01-compute.js "ComputeEngine, motion/read, shaders, STRIDE, topology"
[R3]: https://github.com/SalvatoreP888/voidfront-private/blob/65d0735a5d78f7a268c27199197bde023feae407/modular/js/02-renderer.js "GPUCanvas2D device, atlas, geometry, submission and lifecycle"
[R4]: https://github.com/SalvatoreP888/voidfront-private/blob/65d0735a5d78f7a268c27199197bde023feae407/modular/js/03-main.js "Host/gameplay integration, probes, staging, production, projectiles and safety repair"
[R5]: https://github.com/SalvatoreP888/voidfront-private/blob/65d0735a5d78f7a268c27199197bde023feae407/CHANGELOG.md "Historical October 2 fixes and reported regression results"
[R6]: https://github.com/SalvatoreP888/voidfront-private/blob/65d0735a5d78f7a268c27199197bde023feae407/tools/regress_alpha.mjs "Current regression runner assumptions and assertions"
[R7]: https://github.com/SalvatoreP888/voidfront-private/blob/65d0735a5d78f7a268c27199197bde023feae407/modular/launcher.py "Loopback launcher and browser discovery"
[R8]: https://github.com/SalvatoreP888/voidfront-private/blob/65d0735a5d78f7a268c27199197bde023feae407/tools/build_monolith.py "Current generated single-file artifact builder"
[W1]: https://gpuweb.github.io/gpuweb/ "WebGPU specification; resource/device association and synchronization usage scopes"
[W2]: https://developer.mozilla.org/en-US/docs/Web/API/GPUBuffer/mapAsync "GPUBuffer mapping lifecycle"
[W3]: https://webgpu.github.io/webgpu-samples/ "Official WebGPU examples: instancing, compute boids, particles, timing and workers"
[W4]: https://www.electronjs.org/docs/latest/tutorial/performance "Electron performance guidance"
[W5]: https://www.electronjs.org/docs/latest/tutorial/security "Electron production security guidance"
[W6]: https://choosealicense.com/ "GitHub's license-selection guidance; MIT versus GPLv3 objectives"
