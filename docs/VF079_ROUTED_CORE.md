# VF-079 strict connected-room simulation module

The connected-room subsystem now has one strict TypeScript implementation in
`engine/simulation/routed-systems.ts`, with explicit design, state and host ports
in `routed-types.ts`. This migrates power, finite ammunition access, topology,
stock service refits and drive allocation. The dedicated ES2022-only project
checks it without DOM or Node types. It uses standard JavaScript builtins;
UI, timers and RNG are supplied by callers or absent from this subsystem.

This is a source/ownership migration. It changes no combat rules, phase order,
resource accounting, floating-point precision or solver configuration. The
frozen combat oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
The preceding release `ea5d7ed71ea101494aea37ccf6f7de759f026865` supplies the
actual pre-extraction module for expression and performance comparisons.

## Preservation checks

The source gate runs the pinned TypeScript compiler, erases only types, and
compares complete runtime syntax trees against the prior production factory.
All expressions, statements, getters, mutations, property names and iteration
order must match. Strict ESM semantics replace the redundant factory directive;
the generated compatibility host separately verifies its explicit strictness.
The canonical runtime AST hash is
`e2854e65a606a2c5bc8f721a7122f9873e45869b735a0f0ea6cb233e48590e8b`.

The entry gate loads the actual emitted code in browser/worker-like VMs and
CommonJS. It compares public API descriptors and global ownership against the
preceding build, verifies the outer CommonJS owner, checks source-map alignment
and proves that type-only ports participate in provenance. Real worker saves,
RNG, solver continuation, full-image handoff, manual orders, fallback and offline
standalone execution also pass the targeted checks. The existing 29 connected
power/physics checks pass without changing their assertions.

## Build and lifecycle

One pinned esbuild invocation now emits both `60-engine.js` and
`47-routed-systems.js`. Tiny compatibility entries keep existing callers while
ES modules own implementation. The CommonJS module owner is an explicit outer
port; the bundler must not synthesize a separate private owner. The engine
variable retains its embedding scope: browser globals and function-local script
callers receive the same API. Export descriptors retain their historical
behavior. A first profile exposed a global-only assignment that broke function
hosts; that attempt was interrupted and retained, the adapter was corrected,
and the unchanged historical mount/lane assertions pass.

The build records every strict-project TypeScript/JSON input, including erased
type-only imports. It emits external source maps and bundles both outputs into
the portable HTML. `47-routed-systems.js`, its map, `60-engine.js` and the
standalone HTML are generated artifacts. Edit the TypeScript source and rebuild
with `python3 tools/build_monolith.py --manifest tools/build_manifest.json`.
The maintained kernel hash remains unchanged at
`8c7ca4e7e4d1b3acaa07ad729ce58dc13141aaae476c93cf9f55e13ce65dc114`.

The existing ownership and invalidation model is preserved: network/geometry
caches follow model/material identity and revisions, persistent stores belong to
parts, and world reset follows the existing host lifecycle. This migration does
not add a per-tick resource cache or defer store invalidation.

## Performance and remaining scope

The benchmark retains the frozen oracle and adds an explicitly named predecessor
control, verified from its actual commit, source hashes and standalone build.
This separates an architectural migration from earlier allocation improvements.
All arms use one fresh game page and one worker at a time, the same paid
checkpoint, five rotated runs, and declared steady/catch-up windows. Browser and
both static-server owners are disposed on failure as well as success.

This migration makes no speedup or reference-hardware claim. The named Core i5 /
Iris Xe device remains unavailable. Compatibility graph publication, the rest of
the strict simulation-core extraction and the simulation/rendering budgets remain
open. The full overhaul is not complete.

The clean engine profile passes all 45 checks. A separate packed-channel oracle
matches 26 factions, 226 stock designs and two custom designs through full state,
RNG, solver and restore continuation. Twenty lifecycle cycles per execution path
complete with zero MemLab leak clusters. Raw heaps and post-reset samples remain
separate from complete game-owned memory. Run paths and source hashes are indexed
in [`VF079_CORE_RESULTS.json`](evidence/VF079_CORE_RESULTS.json).

## Diagnostic comparison

The `a3bff64` comparison completed five runs of each arm. All 20 complete saved
futures match. The frozen baseline and exact `ea5d7ed` source/standalone archive
are independently verified; each arm has one game page and one worker.

| Diagnostic | Frozen | Preceding legacy | Typed-core legacy | Typed-core packed |
| --- | ---: | ---: | ---: | ---: |
| Step median / p95 | 135.2 / 235.1 ms | 128.6 / 257.8 ms | 127.6 / 258.6 ms | 142.5 / 306.0 ms |
| Snapshot median / p95 | 238.5 / 627.7 ms | 227.0 / 467.0 ms | 237.7 / 1197.4 ms | 155.5 / 412.6 ms |
| Step + snapshot median / p95 | 395.1 / 988.2 ms | 378.9 / 700.2 ms | 374.8 / 1458.2 ms | 294.1 / 864.5 ms |
| Worker V8 after GC | 98.69–98.73 MiB | 94.07–94.18 MiB | 94.11–94.12 MiB | 98.60–99.82 MiB |
| Main V8 after GC | 48.52–48.54 MiB | 48.42–48.65 MiB | 48.42–48.66 MiB | 42.29–42.39 MiB |

Calibration spread is 216.1%, above the unchanged 18% tolerance.
Timing evidence fails its gate. Neither speedup nor a bounded timing regression
can be established from this cloud run. The large tail samples remain visible
in the table and raw data. Legacy heap ranges overlap the predecessor. Main V8
includes the paused source world and decoded view; these scopes exclude full
external and GPU storage and do not qualify the complete memory budget.

Raw samples, cold catch-up, hardware/browser identity and the predecessor source
remain in `_scratch/vf079/paired`. The timing run predates the function-host
adapter correction. Its source remains `a3bff64`; those measurements are not relabeled to the corrected release. The
core expression tree remains unchanged. A harness-only ownership correction
also moves provenance checks before opening runtime owners. The extraction is
adopted for its verified module boundary and runtime preservation, with no performance qualification implied.

The final core profile passes 77 of 78 checks. Its sole failure is the inherited
Rust custom-name metadata mismatch. All nine frozen embeds and rebuilt noncustom
executable sections match; historical goldens are unchanged. Performance-tool
regressions pass. This clears the module's correctness gate while leaving the
full overhaul and reference-device performance goals open.

## Reproduction

```sh
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/regress_routed_source.mjs
node tools/regress_engine_entries.cjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 \
  VF_PAIR_PREDECESSOR=ea5d7ed71ea101494aea37ccf6f7de759f026865 \
  VF_PAIR_CASES=baseline,predecessor,legacy,packed VF_PAIR_RUNS=5 \
  VF_PAIR_TICKS=30 VF_PAIR_METHOD=steady-v2 \
  node tools/benchmark_engine_pairs.mjs
```

Run suites sequentially. For comparison, the predecessor source is archived with
its benchmark; the frozen oracle remains separately pinned. No historical golden
or WASM embed is repinned by this migration.
