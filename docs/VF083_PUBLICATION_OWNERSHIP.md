# VF-083 default publication ownership

The correctness oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
The implementation commit is `f65fcd69909dd3acf9f8cdacb45adf6af9697a5b`,
compared with predecessor `900811ea7ab61a03f8c95dc90bccb68bbadf9437`.
All 50 engine checks, archived continuations in both distributions and both
20-cycle lifetime runs passed. [The complete evidence record](evidence/VF083_OWNERSHIP_RESULTS.json)
includes rejected timings, memory scope and the inherited Rust metadata failure.
Reference hardware qualification remains false.

## Change

Default legacy worker publication now reuses its own root, runtime/rules,
physics, execution and collection containers through the existing
`PublicationCache`. Actors, materials, stores and event inputs remain owned by
the simulation; the cache neither mutates those inputs nor transfers their
storage. Repeated mount owners keep distinct samples within one publication.
World replacement and disposal reset the cache and its weak owner maps.

The legacy encoder can bound reusable numeric buffers to recent payload demand.
A large registration no longer leaves the same oversized buffer in every later
small publication. Capacity grows as needed; after demand drops, excessively
large returned buffers are discarded. There are still at most three reusable
transport buffers. This changes unused capacity, not active numeric payload
bytes, command order, simulation progress or resource accounting.

`?publication=fresh` selects the preceding fresh-container and legacy buffer
policies for comparison. Metadata states the actual container/buffer policies,
created/removed record counts, active numeric bytes and transferred capacity.
The production transport remains legacy; experimental packet/lanes/packed paths
are still selectable. Combat, save rules, Rapier 0.21.0 and the numerical kernel
are unchanged.

## Evidence and limits

The initial instrumented 1,024-ship baseline attributed 39% of sampled worker
self-time to the legacy record visitor and 7.5% to garbage collection; idle time
is included in that denominator. Property scanning dominated immutable graph
traversal. This is a CPU diagnostic, not an unprofiled speedup result.

An isolated previous-value-array experiment removed 34,818 Map lookups from its
unchanged synthetic warm frame but was slower in all five browser pairs. It passed
4,808 exact active packet/decoded graph/getter-order comparisons, then was
rejected. Its code is absent from production. Raw sources and failed setup
attempts remain in the verification package.

The growth/shrink differential compares the actual predecessor wire with the
bounded pool for six cycles and 44 frames, including a late oversized return
after world reset. Every active numeric byte and ordered
graph operation matches; decoded aliases and material match; authoritative
arrays remain attached. Small-delta capacity falls from 4 MiB to 128 KiB. This
isolated capacity result does not qualify whole-game memory or FPS.

Five paired, unprofiled 1,024-ship comparisons completed 15 arms across the
frozen oracle, the same-build fresh control and the default candidate. All full
saved futures, RNG and solver state match. Each candidate/control pair retains
exactly 12 MiB less worker backing storage, with 80–150 KiB more retained JS.
The final sampled publication creates 1,991 records instead of 3,473 and has
4 MiB numeric capacity instead of 16 MiB. These are capacity/ownership results,
not claims that transferable storage is copied each frame.

CPU calibration spread was 569.4% against the unchanged 18% tolerance. Timings
are rejected as speed evidence. Raw pooled snapshot medians were 229.1 ms for
the oracle, 234.6 ms for the fresh control and 218.2 ms for the candidate; combined
p95 was 476.8, 1,047.5 and 948.5 ms, respectively. The candidate includes a
4,733.1 ms combined outlier. It remains in the data; no cause was established.
There is no FPS, CPU speedup or publication-budget pass.

Both 1,024-ship decoded graphs match at all five checkpoints, including aliases
and material. Mixed and heavy-ordnance pixel comparisons match across six live
checkpoints and five interpolation fractions each; actual active and consumed
projectiles are drawn. Rendering preserves complete authoritative captures.

All 26 factions, 226 stock designs and two player designs match the frozen
oracle through initial state, firing, controlled damage, publication and restore.
The offline standalone passes real worker and deliberate worker-unavailable
fallback execution, paused rendering and reduced effects. Schema-3 rigid and
schema-2 legacy archives preserve full loads, continuations, RNG and pixels in
both distributions. Managed Chrome still blocks direct `file://` navigation;
the same standalone is served over loopback and then tested offline.

Both execution modes completed 20 world/start/load/refit/trial/dispose cycles.
MemLab found zero main-heap leak clusters in either run. Worker execution kept
exactly one worker; deliberate fallback kept zero. Separate worker samples and
all baseline/target/final heaps remain in the package. This small mixed fixture
is a lifecycle check, not a whole-game 512 MiB qualification.

The engine profile passed 50/50 and reporting tools 2/2. Core checks passed
77/78; only the inherited Rust custom-metadata rebuild mismatch remains. All
nine historical embedded WASM binaries and all rebuilt non-custom sections
match the frozen oracle exactly. No golden, solver parameter or executable
binary was repinned.

Normal snapshot publication still walks a compatibility graph. This milestone
does not complete the minimal presentation transport or satisfy the 1 ms
publication budget. Remaining core, simulation, rendering and hardware gates
stay open.

## Research applied

[V8 15.6.75.27's JSON stringifier](https://github.com/v8/v8/blob/15.6.75.27/src/json/json-stringifier.cc)
uses descriptor-index fast iteration only under explicit layout conditions and
has a slow path for unsupported cases. It informed the measured, rejected
property-position experiment; no V8 code or private engine intrinsic is used.
[Flecs cached queries](https://github.com/SanderMertens/flecs/blob/master/docs/Queries.md)
make cache administration and memory costs explicit. Here the reusable cache
owns presentation containers and invalidates at world replacement; it does not
cache live ammunition or energy results.

The broader [GitHub/arXiv research](VF075_ENGINE_RESEARCH.md) and
[VF-076 follow-up](VF076_RETAINED_PUBLICATION.md#research-applied) remain relevant.
Direct arXiv access was checked again and rejected by the cloud network proxy
with HTTP 403. No blocked paper full text is claimed as reviewed. Retrieved
GitHub sources, hashes, URLs and the arXiv failure are retained in the package.

## Reproduction

Install pinned dependencies and build both distributions, then run one suite at
a time with `CHROME_BIN` set. Keep source/build files unchanged during a run.

```sh
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/serve.mjs 8742
```

In another terminal:

```sh
node tools/regress_publication_buffers.cjs
node tools/regress_publication_cache.cjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_PAIR_CASES=baseline,fresh,legacy VF_FLEET_SHIPS=1024 VF_PAIR_RUNS=5 VF_PAIR_TICKS=30 VF_EVIDENCE_DIR=_scratch/vf083/paired node tools/benchmark_engine_pairs.mjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs engine
```

The paired runner opens one fresh game page and worker per arm, reverses rotated
ordering, checks every full saved future and rejects timing claims when the
bracketing CPU calibration exceeds its recorded tolerance. Cloud software
results cannot qualify the named Core i5 / Iris Xe / native 1080p target.
