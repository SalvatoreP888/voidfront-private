# Voidfront — Performance Ledger

Gate for every entry: `node tools/perf_bench.mjs` (no metric worse than baseline) AND
`node tools/regress_alpha.mjs` (18/18 PASS) AND `python tools/build_monolith.py` clean.

## Instrument (Phase 0, done)

- `tools/serve.mjs` — static server on 8742 (required by both harnesses).
- `tools/perf_bench.mjs` — timing gate; `__test.bench()` added at `03-main.js:4652`.
- `tools/perf_baseline.json` — captured pre-optimization.
- Static server must be running: `node tools/serve.mjs 8742` (background).

## Pre-existing failures

None. `tools/regress_alpha.mjs` passes 18/18 against HEAD `15ddb32` with zero console
errors, on both the CPU and WebGPU compute backends.

## Noise floor

`--repeat 7`, estimator = min-of-7. Ship count is deterministic at **367** after
pause→reset→720 ticks, which is what makes the comparison meaningful: an earlier harness
version let the RAF loop consume ticks between `reset` and the measurement and produced
368/370 alternating, invalidating the baseline.

| Metric | Baseline (ms) | Observed spread (max−min)/min | Gate tolerance |
|--------|---------------|------------------------------|----------------|
| `simMsPerTick`   | 1.0443 | 7.7–13.5 % | 6 % |
| `renderMsPerFrame` | 0.7745 | 67–75 % | 8 % |
| `hudMsPerCall`   | 0.3200 | 45–98 % | 12 % |

Raw spread is large because a single browser tab on a shared Windows box is noisy, but
the **min estimator is reproducible**: a back-to-back re-run of the gate reproduced
`simMsPerTick` to −0.2 %, `renderMsPerFrame` +4.4 %, `hudMsPerCall` +1.6 %. Conclusion:
`simMsPerTick` is the trustworthy gate; `renderMsPerFrame` and `hudMsPerCall` can catch a
large regression but cannot certify a small win. Improvements are therefore confirmed by
`simMsPerTick` plus repeat runs, never by a single render/HUD number.

Headless Chrome runs `--enable-unsafe-swiftshader`, so WebGPU paths render on the CPU.
WebGPU-renderer findings are gated on allocation counts and `simMsPerTick`, not on
`renderMsPerFrame`.

## Findings

| # | Location | Cost measured | Proposed change | Risk | Status |
|---|----------|---------------|-----------------|------|--------|

## Rejected

| Finding | Why rejected |
|---------|--------------|