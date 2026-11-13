# VF-081 strict numeric subsystem ports

The existing Rapier integration, ordered material response, fleet planner and
expansion tuning/refits now have strict TypeScript modules. They join the
connected-room systems extracted in VF-079. This is an architecture/parity
milestone; it introduces no combat mechanics, tuning or claimed speedup.

Correctness remains pinned to `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
The immediate extraction control is main
`ebd58871e60ec6d9c870a844b27af3e5ffd7e40b`.

## Boundaries and preservation

| Module | Explicit inputs and ownership |
| --- | --- |
| `physics.ts` | Pinned Rapier runtime, physical bodies, hull data and damage/metrics host callbacks. Owns the world, handles, contacts and solver snapshot. |
| `layered-damage.ts` | Occupied material, existing wear and a finite impact budget. Returns ordered losses/rays; the host commits damage. |
| `fleet-tactics.ts` | Observed ships, sensor/availability callbacks and existing weapon ratings. Owns planner state, slots, contacts and save validation. |
| `fleet-balance.ts` | Existing immutable definitions, tuning and component/refit operations. Owns existing weak caches; changes no tuning value. |
| `routed-systems.ts` | Existing equipment, topology, power, ammunition and drive host ports, preserved from VF-079. |

`tsconfig.numeric.json` checks all five modules with only ES2022 libraries and
no ambient DOM types. Physics declares its existing portable runtime, clock and
base64 dependencies. It does not acquire a document/window dependency.

`regress_core_ports_source.mjs` erases types using the pinned TypeScript compiler
and compares every statement/expression of each new factory with the actual
previous production factory. It also requires identical free dependencies.
The comparison covers constants, iteration, floating-point accumulation, RNG
call sites, solver configuration/calls, collider order, contact sorting,
material traversal, refits and planner validation. Non-null type assertions
encode existing construction/contact guards; they add no runtime coercion.
The retained main kernel remains unchanged at SHA-256
`8c7ca4e7e4d1b3acaa07ad729ce58dc13141aaae476c93cf9f55e13ce65dc114`.

## Build and compatibility

One pinned esbuild invocation produces six entries: the engine, connected-room
systems and the four newly extracted modules. Type-only Rapier imports use the
existing pinned dependency; they do not bundle a second solver. All script
compatibility owners stay outside esbuild's CommonJS inference. Source maps
account for the outer wrapper and include the exact maintained TypeScript.
The Python builder produces the standalone and tracks every type/config input.

Browser/worker-like and CommonJS entry tests compare export descriptors,
function names/arity, global ownership and source maps against production.
The tuning module's `workerSource()` still creates a self-contained factory;
its constants and rated-definition output are compared by actually evaluating
both factories. Existing portable save validation also exercises its rebuilt
worker constructor. Save schemas, rules marker, the offline distribution,
Rapier 0.21.0 and default legacy transport are unchanged.

## Targeted evidence

All four complete factory bodies and their free dependencies match the
preceding build after strict type erasure. Existing targeted checks pass:
29 rigid-body/routed-system checks, 830 material-budget/obstruction/failure
checks, 93 planner/manual-order/withdrawal/balance checks and 480 salvo/save
validation bounds.

## Final verification

The 47-step engine inventory passes on implementation
`3952285d47ab74ba54a678d00145afa39bbf92bf`. The default and explicitly selected
packed workers match the frozen roster: 26 factions, 226 stock designs and two
custom designs, including complete saved futures, solver state and RNG.
Historical schema-3 rigid and schema-2 legacy archives preserve full load,
continuation, RNG and rendered pixels in both distributions.

Both default-transport lifecycle runs finish 20 start/load/refit/trial/disposal
cycles with zero MemLab leak clusters and no browser errors. Worker execution
retains one worker; fallback retains none. Main V8 used heap after GC is
13.81 → 14.53 MiB (14.12 after reset) for worker execution and
22.56 → 23.71 MiB (22.13 after reset) for fallback. These small-fixture values
exclude complete external buffer/WASM storage and textures.

The first engine attempt hit the unchanged 90-second navigation timeout when
starting the offline standalone fallback. Its other standalone case passed.
The identical portable test passed in isolation, then all 47 checks passed in
a complete repeat with identical production inputs. No timeout, quality or
source change was used to obtain the pass. The initial failed profile remains
in the package; no reproducible application failure was established.

Core verification passes 77 of 78 checks, with only the inherited Rust custom
metadata mismatch. All nine historical embeds remain unchanged and rebuilt
executable sections match. No binary or historical golden was repinned.
Trace/profiling storage checks pass. Exact hashes, commands, attempts and
results are in [VF081_CORE_RESULTS.json](evidence/VF081_CORE_RESULTS.json).

## Limits

The remaining historical kernel is still behind the existing facade. This
extraction does not complete the entire strict core/component-store migration,
minimal presentation-channel migration or renderer/performance gates. The
reference Core i5-1135G7/Iris Xe device is unavailable. This work does not qualify
1,024 ships at 60 FPS, a 1 ms publisher, an 8 ms simulation or complete memory
budgets. No timing from a previous source is relabeled to this build.

The implementation follows the explicit ownership and structure/value
separation documented in [VF-075 research](VF075_ENGINE_RESEARCH.md) and
[VF-076 follow-up](VF076_RETAINED_PUBLICATION.md#research-applied). It does not
adopt a replacement solver, general ECS framework or CUDA execution path.

## Reproduction

```sh
npm run typecheck --prefix tools
node tools/regress_core_ports_source.mjs
python3 tools/build_monolith.py --manifest tools/build_manifest.json
VF_EVIDENCE_DIR=_scratch/vf081/reproduced-entries node tools/regress_engine_entries.cjs
node tools/regress_living_core.mjs
node tools/regress_layered_damage.cjs
node tools/regress_fleet_tactics.cjs
node tools/regress_fleet_save_timing.cjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs engine
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=packed-v1 \
  VF_EVIDENCE_DIR=_scratch/vf081/reproduced-oracle node tools/regress_engine_oracle.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=legacy \
  VF_EVIDENCE_DIR=_scratch/vf081/reproduced-worker node tools/regress_engine_lifecycle.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=legacy \
  VF_LIFECYCLE_EXECUTION=main VF_EVIDENCE_DIR=_scratch/vf081/reproduced-main \
  node tools/regress_engine_lifecycle.mjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs core
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs performanceTools
```

Direct browser scripts use the modular server (`node tools/serve.mjs 8742`).
For the archive comparison, run `VF_TEST_EXECUTION=sync node
tools/regress_clean_archives.mjs`; standalone uses a root server
(`VF_SERVE_ROOT=. node tools/serve.mjs 8745`) and
`VF_BASE_URL=http://127.0.0.1:8745/ VF_APP_PATH=Voidfront_Ancients_Ascendant.html
VF_TEST_EXECUTION=sync node tools/regress_clean_archives.mjs`. Start servers
in separate terminals. Full profiles own their servers automatically.

Run one suite at a time. Generated scripts, maps and standalone are rebuilt
from maintained sources. Reverting this milestone restores the preceding
production modules; no save/rules migration is needed.
