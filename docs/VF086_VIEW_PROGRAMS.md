# VF-086 optional presentation programs

The correctness oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
Implementation `4cd25cd805c289a732dbaf33b10d5173f9088743` is compared with
`7fe7c6955ac5c4b6c5c077996b644a49328d1eab`; harness corrections are in
`2599c41`. Production defaults remain legacy publication and the existing renderer. This
milestone addresses main-thread view allocation; it does not complete the
minimal transport/consumer migration or the full engine overhaul.

## Implementation

`?transport=packed-v1&view=schema-v1` enables generation-owned presentation
programs. Numeric layouts compile masked writers once. Large eligible ordinary
records use a shared object-literal factory with exactly the original property
insertion order and ordinary data descriptors. No getters, engine intrinsics or
authoritative typed-array views are introduced. Values, aliases, material,
32-slot masks, deletions and the derived hull-dirty side effect retain the
ordinary decoder semantics. Generated code is strict; frozen-view writes and
deletions preserve the ordinary errors.

Creation planning walks names only for newly created objects. Existing numeric
blocks need only their mask population count. Initial and steady-state costs
remain part of measured decoder time. Factory and writer caches are bounded at
128 and 256 entries and reset with world/disposal ownership. Failed compilation
clears executable caches and uses the generic decoder. Runtime metadata states
the actual selected/fallback decoder and cumulative use counters.

The packet versions, encoder, command order, captures, simulation kernel,
naval clock, historical rules and Rapier 0.21.0 remain unchanged. This is an
optional comparison path, not an enabled default or CPU-budget pass.

## Evidence

Five final paired comparisons completed ten fresh-page/worker arms at 1,024
ships. Every full saved future, including RNG and solver state, is identical.
The optional view retains 1,746,264–2,050,284 fewer main-thread heap bytes
(1.665–1.955 MiB), with 12 object factories and 121 numeric writers at the final
sample. This is a scoped post-GC main-VM observation, not the full CPU-memory
qualification. The main VM also retains a paused source world. Worker-heap
variation is reported separately; no worker-memory reduction follows from it.

CPU calibration spread is 1,175.6% against the unchanged 18% tolerance. All
wall-time comparisons are rejected as speed evidence. Raw snapshot round-trip
medians are 173.7 ms for the control and 160.1 ms for the candidate; combined
p95 is 583.6 and 452.1 ms. The candidate's RPC-step p95 is worse (665.4 versus
312.8 ms), with a 2,840.3 ms maximum. All samples/outliers remain in the raw
results; no cause is established. Decoder medians are worse in three pairs
and better in two. There is no CPU gain, publication-budget or FPS pass.

A preceding complete five-pair candidate retained less heap but showed mixed
and mostly worse raw decoder times. Review found that its creation planner
walked numeric fields on existing objects. The revised implementation counts
those mask bits without visiting names. The earlier run is preserved; these
separate noisy runs cannot establish the revision's wall-time effect. The first
attempt was interrupted after strict-function error review. A partial engine
suite was also stopped before the prepass revision. Neither interrupted run
is counted as a passed gate.

All 60 engine checks pass on the final production source hashes. The optional
view matches the complete 1,024-ship decoded graph at five checkpoints,
including aliases, material, property order and descriptors. Six mixed/ordnance
image checkpoints match at five interpolation fractions; actual active and
consumed projectiles are drawn, and rendering leaves full captures unchanged.
Real enforced no-eval CSP tests pass in both distributions with worker and
main execution, reporting the actual generic fallback. Offline standalone,
reduced effects, paused rendering, manual commands and save barriers pass.

The default and explicitly selected optional paths each preserve the frozen
full saves, RNG and solver state for all 26 factions, 226 stock designs and two
player designs. Schema-3 rigid and schema-2 legacy archives preserve full load,
continuation, RNG and pixels in both distributions. Archive settings preserve
the historical rules query instead of forcing expansion rules.

Both execution modes complete 20 measured world/load/battle/refit/trial/dispose
cycles with populated UI inspection reports. MemLab finds zero retained leak
clusters in either main-VM analysis; worker execution retains exactly one
worker and deliberate fallback zero. All baseline/target/final heap snapshots,
separate worker samples and raw traces remain in the package. This small mixed
fixture is a lifecycle gate, not the whole-game memory qualification.

Core checks pass 77/78; only the inherited Rust custom-metadata rebuild failure
remains. All nine historical WASM embeds and rebuilt executable sections match
the frozen oracle exactly. Performance reporting tools pass 2/2. No historical
golden, executable binary, solver parameter or combat rule was repinned.

[The indexed results](evidence/VF086_VIEW_PROGRAM_RESULTS.json) retain exact
commands, source hashes, failed attempts, raw timings and qualification limits.

The first complete 60-step attempt passed 58 steps and exposed two new harness
assumptions: the image bookmark read an unpacked terminal from a packed control,
and the optional portable entry inherited synchronous startup. The corrected
bookmark reads the last committed packed sample; the portable entry explicitly
selects worker execution. Original failures and the corrected slice results
remain in the evidence. Production inputs did not change for these corrections.

## Research

[V8's fast-properties implementation guide](https://github.com/v8/v8.dev/blob/main/src/blog/fast-properties.md)
explains the tradeoffs among object fields, descriptor-backed properties and
dictionaries. It motivated testing object construction and numeric write
dispatch separately. This older guide is a hypothesis source, not a guarantee
of Chrome 156 behavior. The pinned V8 15.6.75.27 JSON stringifier and
[Flecs query documentation](https://github.com/SanderMertens/flecs/blob/master/docs/Queries.md)
also informed explicit fallback, cache cost and bounded ownership. No code or
private intrinsic was copied from those projects.

The first five-pair shape-only probe reduced retained heap but did not improve
all update timings. Its allocation sampler omitted GC-collected objects, so
its sample totals represent live sampled bytes, not total allocations. A
separate four-arm probe included minor/major collected objects: compiled
writes plus literal shapes retained less heap and sampled far fewer
allocations. Its 83.3% calibration spread failed the unchanged 18% timing gate.
Neither synthetic experiment qualifies a game CPU or FPS target.

Retrieved GitHub source copies, URLs and SHA-256 hashes remain in the package.
Direct arXiv access was rechecked and rejected by the cloud proxy with HTTP
403. No blocked paper full text is claimed as reviewed; author-repository
research is indexed in [VF-075](VF075_ENGINE_RESEARCH.md).

## Reproduction

Install the pinned dependencies, build both distributions and serve the modular
app. Run one suite/benchmark at a time, with production sources unchanged.

```sh
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/serve.mjs 8742
```

In another terminal:

```sh
node tools/regress_view_programs.cjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_PAIR_CASES=packed,schema VF_FLEET_SHIPS=1024 VF_PAIR_RUNS=5 VF_PAIR_TICKS=30 VF_EVIDENCE_DIR=_scratch/vf086/paired-v3 node tools/benchmark_engine_pairs.mjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs engine
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=packed-v1 VF_APP_PATH='?transport=packed-v1&view=schema-v1' VF_LIFECYCLE_CACHED_INSPECTION=1 VF_EVIDENCE_DIR=_scratch/vf086/lifecycle-worker node tools/regress_engine_lifecycle.mjs
```

The main-thread lifecycle arm also sets `VF_LIFECYCLE_EXECUTION=main` and writes
a separate evidence directory. Full-save archives, raw comparisons, all heap
snapshots, enforced-CSP checks and source manifests remain separately indexed
in the verification package. The named Core i5/Iris Xe device is unavailable;
cloud results do not qualify it. The full transport, core/data and render
migrations and release performance/stability gates remain open.
