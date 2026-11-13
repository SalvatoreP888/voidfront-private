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
port; the bundler must not synthesize a separate private owner. The global engine
variable and export descriptors retain their historical behavior.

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
