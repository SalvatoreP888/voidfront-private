# VOIDFRONT — Coding-Agent Handoff

Use together with `VOIDFRONT_MASTER_PLAN.md`.

## Mission

Improve Voidfront's performance and prepare it for an eventual open-source release, preserving the actual game. Execute the master plan in small, measured, reversible changes. Do not attempt all 34 work items in one patch.

Reviewed repository: `SalvatoreP888/voidfront-private`  
Reviewed baseline: `65d0735a5d78f7a268c27199197bde023feae407`  
Review date: October 3, 2026

The master plan is a source review, not a benchmark report. Its numerical workload tiers and frame targets are proposed acceptance targets, not measured capabilities.

## First assignment: VF-001 through VF-004

Inspect the actual checkout and compare its HEAD with the reviewed baseline. Preserve uncommitted work. Do not reset the user's branch, force-push, publish the private repository, change licensing, or rewrite history. Use a new branch for implementation when repository editing is authorized; do not merge without authorization.

Read the master plan and relevant call sites. Start from:

- `modular/js/03-main.js`: `frame`, `step`, `computeTick`, `computePump`, `prepareComputeRecord`, `benchmarkReferenceMotion`, `maybeReprobeGPU`, `finishAutoTrial`, and diagnostics/test hooks.
- `modular/js/01-compute.js`: `ComputeEngine.motion`, `read`, metrics, and readiness/fallback paths.
- `tools/regress_alpha.mjs`, `tools/longrun_alpha.mjs`, `tools/build_monolith.py`, and `modular/launcher.py`.
- `CHANGELOG.md` and the fix-status material in `docs/BUGS.md`.

Do not reopen historical fixed bugs solely because their original descriptions remain in `docs/BUGS.md`.

### 1. Baseline and fidelity inventory

Create a reproducible reference revision and fixture manifest. Inventory current factions, weapons, shields, voxel destruction, production governors, three-system travel, manual controls, save/export behavior, and actual backend combinations.

Keep existing production checks and faction rules unchanged. Source comments that say “no cap” are not sufficient evidence of unlimited spawning. Benchmark fixtures may deliberately instantiate larger populations, but must not silently modify the normal campaign.

### 2. Portable and honest regression runner

Parameterize the browser executable and server/base URL instead of depending on one Windows path and fixed port. Preserve working existing tests. Wait for actual readiness rather than a fixed four-second timeout.

For each GPU test, assert the actual compute backend and the actual rendering backend separately. Capture adapter information and fallback status where available. An API being present, a Promise resolving, or finite state does not prove that hardware GPU computation ran.

Keep functional/software-GPU tests distinct from physical-GPU performance tests. Do not pass software results off as hardware performance. Clearly record unsupported or skipped combinations.

### 3. Bounded performance instrumentation

Add opt-in, low-overhead timing and counters for host preparation, packing, GPU submission/wait/readback, result application, collision safety repair, projectiles, damage/topology, wrecks, render preparation, submission, HUD, and actual simulation speed.

Use fixed-capacity sample storage. Report p50/p95/p99, workload counts, upload/readback bytes, and correction/overflow counts. Do not call an end-to-end async duration pure GPU execution time. Avoid extra synchronization solely for diagnostics.

Capture an opening fixture, a dense fleet fixture, a projectile-heavy fixture, a Machine-production fixture, and a destruction fixture. Make seed, commands, population mix, settings, viewport, DPR, browser/device, and commit explicit. Warm up and repeat measurements. Preserve raw evidence.

### 4. Isolate automatic performance probes

The reviewed `maybeReprobeGPU()` calls `prepareComputeRecord()` on live ships. Preparation mutates scan timers and other gameplay state before the narrower benchmark restoration occurs.

Separate host advancement from pure snapshot writing. Run probes on isolated state, not live mutable objects. Include RNG, counters, orders, transfers, damage queues, pending spawns, and all relevant state in isolation tests. Guard async results with world and device epochs. Reset/faction/backend changes must invalidate stale results.

Compare the full equivalent motion path, including host apply and safety correction, when selecting a backend. Add warm-up and switching hysteresis; do not turn the probe itself into a recurring heavy workload.

Required tests: a paused-world probe changes no authoritative state; probe cancellation/reset leaves the new world unchanged; failed GPU probes retain a working stable path; full-path timing labels are accurate.

## Hard constraints

Keep the fixed timestep and current AI cadences. Camera/zoom cannot change gameplay. Do not lower spawn rates, weapon output, wreck lifetime, collision fidelity, neighbor coverage, or visible damage detail to improve performance numbers.

Do not blindly swap-remove projectiles. Preserve reverse tick-start processing order, RNG consumption, shield/material mutation order, interception visibility, and fragment eligibility. Do not remove readback until every CPU consumer has a valid alternative.

Do not add a game engine rewrite, WASM rewrite, worker migration, instanced renderer, shader redesign, GPU-resident world, or desktop wrapper in this first assignment. Those are later, independently gated work items.

Do not disable production security to make the app start. Do not claim “no regressions” from a successful build or one screenshot. Do not claim a maximum battle size without sustained full-combat measurements.

## Expected deliverables

Provide the changed-file list and precise purpose of each change; the portable commands that actually work; before/after raw data plus a readable summary; explicit test pass/fail/skip results; the exact tested hardware/runtime/backends; and any limitations.

Include a feature/fidelity comparison, probe-isolation evidence, and a rollback path. Update the master-plan work-item status to implemented, verified, blocked, or not started. Recommend the next measured bottleneck, not the next fashionable technology.

Run the same fixtures before and after. Where an execution environment lacks a physical GPU, complete source changes and functional validation honestly, label hardware performance unverified, and leave performance-based default changes gated.

Finish this assignment before starting VF-005. The intended result is a trustworthy measurement and regression foundation, not a new game disguised as an optimization.
