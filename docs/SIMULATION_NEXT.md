# Simulation Next v1 — CPU preview

## Play and rollback

Open **V3 Battle**, select **Simulation Next · CPU preview**, then **Start new battle**. Save the existing fight first. The choice requires component ships, physical thrusters and tactical pilots. Graphics are independent: use **Graphics Backend → Graphics style → Next Graphics** for the new art.

The new simulation deliberately runs on the CPU. WebGPU rendering remains available; selecting WebGPU *compute* reports the CPU-preview limitation instead of silently mixing different collision rules. An unchecked new battle returns to legacy behavior. Historical saves without the new rule marker never acquire it merely by loading.

## Actual implemented scope

| System | New implementation | Preserved systems |
| --- | --- | --- |
| Combat aiming | Stable quadratic intercept; uses actual muzzle point velocity including rotation; rejects impossible future intercepts | Physical projectile sweeps, weapon families, arcs, finite ammunition, damage and shields |
| Flight | Bounded acceleration response and stopping-rate angular control using actual inertia and remaining mounted-thruster authority | Existing component propulsion allocation, fixed 1/60-second integration and damage-derived outputs |
| Tactical AI | Closing-speed/range and exposed-facing target weighting; bounded shield-flank goals and damaged-weapon repositioning | Sensor gates, player orders, faction-specific doctrines, existing fighter passes, fleet teamwork |
| Ship contacts | Surviving-hull convex envelope, separating-axis narrowphase, mass/inertia-aware off-center normal and friction impulses | Spatial candidate grid, original static/wreck special cases, projectile material contact |
| Saves | Explicit `simulation-next-v1` marker in both authoritative rules and snapshot metadata; atomic validation | Unmarked historical behavior and all existing component/faction formats |

`modular/js/43-simulation-next.js` is the separate pure numeric module. It has no renderer, wall clock, network, random source or unrecorded pilot memory. The host owns state writes. Disposable geometry caches invalidate on material revision/count changes and reset on imports.

The new point-impulse rule preserves angular momentum instead of applying legacy artificial spin caps. Flight must spend available physical torque to counter that spin. Impulse conservation checks do not imply perfect numerical conservation for every constraint, collision correction, propulsion or specialized weapon in the entire game.

## Verification recorded November 1, 2026

Integrated build commit: `2c8efdce9d62ef7ff0c9d65326560c42befa811e`.
GitHub integration run: https://github.com/SalvatoreP888/voidfront-private/actions/runs/41308885066

The runner passed official standalone regeneration/check, JavaScript syntax, pure graphics tests, all new simulation numeric tests, native Chromium Canvas integration, all 26 factions, and the Frontier physical/save suite against historical VF063 commit `169e760e208667c52d5ed3dc73c4dce761238bb3`.

Numerical tests include **3,615 equalities** and **1,200 asymmetric impulse conservation/energy cases**, plus interception, bounded acceleration, angular stopping, containment/separation, damage-invalidated geometry and immutable/manual-order AI guards.

Browser tests verify actual execution, not module presence: flight/aim/tactical counters, fired rounds and real hits in a controlled cruiser duel; a live overlapping-hull contact and 600 further finite ticks; exact save/load and 180-tick continuation; atomic rejection of unsupported rules; explicit CPU backend; legacy defaults. The player-facing checkbox is tested through real UI actions, with a separate screenshot and rollback check.

Local comparisons against unchanged main also retained identical complete default-battle state. Historical VF063 snapshots and their subsequent 120 ticks compare exactly after the independent Graphics Next optional-field SaveCodec fix. **These targeted results are not a claim that the entire repository's historical regression suite is green.** A separate arena-v2 archived-continuation failure is under investigation and blocks unconditional release qualification.

## Not finished or claimed

This is an integrated preview of a rebuilt numeric core, **not a wholesale replacement of the entire combat/AI engine**. Convex hull contacts are conservative envelopes, not exact concave material meshes or a new continuous body collision solver. Specialized wreck/static interactions and faction abilities remain shared. It adds no new campaign, crew, sensor-occlusion, subsystem-order UI, behavior-tree framework or complete multithreaded architecture.

No real-hardware GPU compute qualification, frame-rate gain, 5,000-ship throughput, balance matrix or long-duration production soak is claimed for the new mode. It must remain opt-in until those are measured. Rendering can drop cosmetic work; simulation cannot delete actors, suppress impacts, lower physical detail offscreen or skip fixed ticks to manufacture a benchmark.

## Next acceptance work

Keep the existing reference mode intact. First qualify asymmetric damaged ships and dense contact islands, then profile the new core separately from presentation. Optimize only measured costs, preserving seeded decisions and saved future state. A GPU implementation needs equivalent versioned contact/flight/aim semantics, ordered collision commits, recovery and source-bound paired evidence before it can be selected for this mode. Broad faction balance, long combat soaks and real hardware are separate promotion gates.
