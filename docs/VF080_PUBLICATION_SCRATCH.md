# VF-080 publication scratch allocation

The numeric-lane publisher now reuses its residual key layout while the fixed
projectile schema remains active. Generic property lists are freshly owned
scratch, so numeric keys can be compacted in place. Schema transitions recompute
the residual list. The previous fixed schema is read from existing row state;
there is no extra retained per-record cache or authoritative mutation.

This preserves protocol 4, every packet byte, field order, actor/projectile
coverage, getter reads, save rules and the default legacy transport. It changes
no simulation arithmetic or resource accounting. The frozen combat oracle is
`aeb706cfe7e7d76f2c8e523bd017262df9c926ba`; the immediate production control is
`b4220b092f98324a2b71aee7599a9164a7b9c586`.

## Targeted evidence

A 1,282-frame differential compares complete transferred packets and decoded
views against the actual previous bundle. It covers fixed-to-generic-to-fixed
changes, changing own properties, mixed types, arrays, cycles, maps, sets,
material revisions, pool reuse and reset. An authoritative getter records reads;
its order matches exactly. A fixed 80-frame synthetic window records
56,560 → 0 calls to native Array.filter. That is an allocation mechanism count,
not a whole-game timing or memory qualification.

The unchanged historical lane suite, 1,024-ship graph differential and six
isolated full-image combat checkpoints pass targeted checks. New packets remain
byte-identical to the previous transport; no consumer migration or version bump
is needed for this internal change.

## Measurement and limits

The paired runner can explicitly select the predecessor's transport. This lets
both the previous and current builds use `packed-v1`, with the frozen legacy
oracle retained as an independent control. Archives verify their actual commit,
source and standalone output; results record the predecessor transport.

Five rotated runs per arm use the same paid checkpoint, one fresh page and one
worker at a time. Cold catch-up is recorded separately from continuous paid
publication. Timings must exceed the noise gate before supporting a speed claim.

The completed 15-arm run measured production commit
`265ebb146049561992198fea7704703f47ac369b`, with a clean working tree and source
hashes matching the release inputs. Every arm reached the same full saved future.
Snapshot median/p95 was 235.6/364.1 ms for the frozen control,
190.8/930.9 ms for previous packed publication and 175.2/1413.0 ms for the
candidate. Arithmetic calibration varied by 230.3%, exceeding the 18% tolerance.
Those timings are rejected evidence, including the apparent median improvement
and p95 regression; neither is established as a product effect. Raw samples and
calibration are retained. No default transport changes on this evidence.

The current 46-step engine profile passes. It includes byte-differential
transport checks, ordered commands, exact worker/fallback saves, full live
images, turret interpolation, the full frozen roster and portable offline
execution. The numerical kernel remains SHA-256
`8c7ca4e7e4d1b3acaa07ad729ce58dc13141aaae476c93cf9f55e13ce65dc114`.

The separately selected packed worker matches all 26 factions, 226 stock
designs and two custom designs against the frozen full-save/RNG/solver oracle.
Both packed lifecycle runs finish 20 start/load/refit/trial/disposal cycles with
zero MemLab leak clusters and no browser errors. Worker execution retains one
worker; fallback retains none. Main V8 used heap after GC is 13.53 → 13.93 MiB
(13.85 after reset) for worker execution and 25.91 → 25.67 MiB (24.78 after
reset) for fallback. These small-fixture values exclude complete external
buffer/texture storage and cannot qualify the whole-game memory budget.

Core verification passes 77 of 78 checks. The inherited Rust rebuild check
rejects a custom-metadata difference; a separate read-only comparison confirms
all nine embeds still match the frozen oracle and all rebuilt executable
sections match. No historical golden or binary was repinned. Trace/profiling
storage checks pass. The complete machine-readable report is
[VF080_PUBLICATION_RESULTS.json](evidence/VF080_PUBLICATION_RESULTS.json).

The GitHub/arXiv research and its limits are documented in
[VF-075](VF075_ENGINE_RESEARCH.md) and
[VF-076](VF076_RETAINED_PUBLICATION.md#research-applied). Source copies and
retrieval hashes are retained in this milestone's package. Direct arXiv access
was blocked by the environment network policy; author implementations were
read, and no claim of reviewing the full paper text is made.

This removes one recurring allocation path. Rich compatibility publication and
further simulation/data/rendering work remain open. The full overhaul and the
named Core i5/Iris Xe qualification are unfinished; cloud results cannot qualify
the 1,024-ship/60-FPS target.

## Reproduction

```sh
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/regress_publication_scratch.cjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 \
  VF_PAIR_PREDECESSOR=b4220b092f98324a2b71aee7599a9164a7b9c586 \
  VF_PAIR_PREDECESSOR_TRANSPORT=packed-v1 \
  VF_PAIR_CASES=baseline,predecessor,packed VF_PAIR_RUNS=5 VF_PAIR_TICKS=30 \
  VF_PAIR_METHOD=steady-v2 node tools/benchmark_engine_pairs.mjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs engine
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=packed-v1 \
  VF_EVIDENCE_DIR=_scratch/vf080/reproduced-oracle \
  node tools/regress_engine_oracle.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=packed-v1 \
  VF_EVIDENCE_DIR=_scratch/vf080/reproduced-worker-lifecycle \
  node tools/regress_engine_lifecycle.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=packed-v1 \
  VF_LIFECYCLE_EXECUTION=main \
  VF_EVIDENCE_DIR=_scratch/vf080/reproduced-main-lifecycle \
  node tools/regress_engine_lifecycle.mjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs core
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs performanceTools
```

Run suites sequentially. `?transport=legacy` leaves the experimental publisher.
