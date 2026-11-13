# VF-089 explicit presented-frame targets

The live fleet benchmark reports separate `frameTargets.fps30` and `fps60`
verdicts. The next target is 30 FPS; the original 60 FPS target stays visible.
Both require complete game-callback pacing and actual presented-frame feedback,
60 physical ticks/s within 1% of real time at cinematic 30x, native 1080p and
untruncated sampling. Missing, zero, nonfinite and invalid timing summaries fail.
These scoped budget flags do not certify the named reference hardware or the
remaining CPU/GPU/memory/stability requirements.

The legacy `callbackBudgetPass`, `presentedBudgetPass` and `performancePass`
fields retain the 60 Hz threshold. `performancePass` is tightened to require
complete game callbacks as well as compositor feedback; a smooth compositor
cannot qualify a stale game canvas. Archived reports and their thresholds are
unchanged. Harness provenance now hashes the frame-target helper explicitly.
No game, simulation, renderer, transport or standalone byte changes.

## Verification

Three performance-tool checks pass: streamed trace lifetime, frame-target
classification and actual browser runtime identity. Boundary, stale-callback,
missing-feedback, delayed simulation, non-native resolution, zero/invalid data
and truncated-sampling cases are covered.

A 64-ship, ten-second, native-canvas software integration emits both verdicts
and actual trace feedback. The final run has p95 game/presented intervals near
249.9 ms and approximately 24 physical ticks/s. Both targets correctly fail.
An earlier run was near 33.4 ms and 57.8 ticks/s and also failed. Both are
retained; their wide variation is not a capacity or comparative-speed result.
Neither qualifies 1,024 ships or the reference laptop.

All 125 production inputs and the standalone match verified main `f3afd7d`.
The 68 engine results are carried forward explicitly because the game and engine
profile inventory are unchanged. See [indexed results](evidence/VF089_FRAME_RESULTS.json),
[performance targets](PERFORMANCE_TARGETS.md) and [VF-088](VF088_ASSET_CHANNEL.md).

## Reproduction

After the usual pinned install/build, serve the modular game and run sequentially:

```sh
CHROME_BIN=/path/to/chrome node tools/run_tests.mjs performanceTools
CHROME_BIN=/path/to/chrome VF_RULES_FORMAT=3 VF_FLEET_SHIPS=64 VF_FLEET_SECONDS=10 VF_FLEET_TRACE=1 VF_FLEET_NATIVE_CANVAS=1 VF_EVIDENCE_DIR=_scratch/frame-report-check node tools/benchmark_fleet_warfare.mjs
```

The short software run checks report integration. Qualification requires the
named reference device, native rendering, fixed fixtures and sustained runs.
Use `VF_HARDWARE=1` only with an actual hardware adapter; record its identity.
The reporting change does not introduce a rendering-rate cap or alter playback.
