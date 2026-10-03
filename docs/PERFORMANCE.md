# Performance — how to measure (VF-003 protocol, still current)

## Recorder and fixtures

- Toggle: `__test.perf(on)` (opt-in, zero cost when off). Records bounded
  per-stage rings: `frame`, `step`, `computeTick`, `packComputeRecords`,
  `ComputeEngine.motion/read`, `applyComputeResult`, `updateRounds`,
  `flushDamage`, `updateWrecks`, `renderScene`, `GPUCanvas2D.endFrame`,
  `updateHUD`, and more. Reports p50/p95/p99/max + workload counts.
- Fixtures (`node tools/perf_fixtures.mjs <name>`): `opening`,
  `dense-fleet`, `projectile-heavy`, `machine-production`, `destruction`.
  Each run appends raw JSON to `tools/perf_evidence/` (commit, browser,
  viewport, backends, seed, settings, populations, samples, `stageStats`).

## Benchmark protocol (master plan §4.3)

Versioned fixture (seed, mix, map, orders, settings, command schedule).
Warm up code + shaders; measure a fixed window; repeat ≥5×, alternating
reference/candidate; include sustained load (heat/power). Save raw samples +
manifests before summarizing.

## What to report, honestly

- Requested vs actual simulation speed; no persistent backlog; no actor loss;
  no event-buffer drops; no unbounded memory trend across spawn/destroy/reset.
- Provisional 60-FPS profile: sim ≥0.98× at 1×, p95 frame ≤20 ms, p99 ≤40 ms
  (loading/compilation measured separately). These are planning targets, not
  results — track a 30-FPS profile instead if that is the honest outcome.
- Every number is labeled **software (SwiftShader)** or **hardware** with the
  exact device, browser, viewport, DPR, settings, seed, and commit. A
  SwiftShader-flagged run is never a hardware result. `dispatchMs` includes
  work through readback — it is not a pure shader timer.

## Current state (2026-10-03)

Fixture stage medians are near-flat because the fixtures are render-bound;
the VF-005→VF-009 structural wins are proven by their targeted gates instead
(upload skip ≈455 KiB/s avoided at 60 Hz; 21,720 pooled-round reuses in the
warmed scenario; full-fleet scans removed from per-tick paths). No hardware-GPU
numbers exist. Do not quote multipliers or maximum battle sizes.
