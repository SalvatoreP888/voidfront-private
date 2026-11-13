# VF-085 rejected combat-packing experiment

This is outside the shipping dependency graph. It only changes Float64 element
address calculation in the JS bridge to the unchanged historical WASM binary.
No input reads, guards, candidate order or physical arithmetic are changed.

From the repository root, run one command at a time:

```sh
node tools/experiments/vf085-combat-pack/prepare.mjs
node tools/experiments/vf085-combat-pack/differential.cjs
CHROME_BIN=/usr/bin/chromium node tools/experiments/vf085-combat-pack/benchmark.mjs
CHROME_BIN=/usr/bin/chromium node tools/experiments/vf085-combat-pack/benchmark-long.mjs
```

The differential captures real pinned WASM arguments, active input/output bytes,
winners, getter read order, counters and memory-growth behavior. Benchmarks use
fresh actual Chrome workers, five alternating pairs, fixed seeds and checksums.
`benchmark.mjs` is the original short-window attempt. `benchmark-long.mjs` is a
separate predeclared protocol with 16,384 warm queries, 65,536 measured queries,
and 300-million-iteration arithmetic calibration before/after each arm. Both
keep the original 18% calibration tolerance and retain all query outliers.

Both attempts fail their timing-calibration gate. The modest median differences
do not establish an end-to-end benefit. The candidate is not enabled in the
game. Raw measurements, rejected attempts and runtime identity are retained in
the VF-085 evidence package. No FPS or reference-hardware claim is made.
