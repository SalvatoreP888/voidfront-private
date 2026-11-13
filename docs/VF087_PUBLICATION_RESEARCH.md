# VF-087 publication research and rejected prototypes

Both presentation-bookkeeping prototypes are rejected. All 123 production
inputs, the standalone build, combat, saves, rules, physics and default paths
match verified main `5b8cfc3fffa0a6a6986096ba429df0273468df4d` exactly. The
correctness oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
[Indexed results](evidence/VF087_PUBLICATION_RESULTS.json) retain the raw
comparisons, source hashes and explicit evidence reuse. No optimization or
hardware qualification is adopted here.

## Measured work

The instrumented packed-publication profile used actual 1,024-ship paid combat.
Its last snapshot read 366,190 fields and retained 76,861 presentation nodes.
Generic scanning and graph bookkeeping dominated numeric lanes. Source maps
and V8 position ticks locate the costs in the shipping codec; instrumented
self-time, including attribution at call sites, is diagnostic rather than an
unprofiled speed result. The original source, maps, profiler and resolved output
remain reproducible through the archived predecessor.

The direct-link prototype replaces private numeric child IDs with row references
and deduplicates enqueueing. It preserves 2,408 complete packet bytes, getter
reads, decoded aliases, material, generations and reset across four codec
settings. Its synthetic retained cases remove about 190,000 Map lookups over
602 frames. Five real 1,024-ship pairs preserve identical full saved futures,
RNG and solver. Raw snapshot median is 147.2 ms for the control and 164.6 ms
for the candidate; combined p95 is 486.2 and 562.2 ms. Four raw pair medians
are worse. Calibration spread is 82.2% against the unchanged 18% tolerance.
There is no speedup, causal-regression or repeatable memory-gain claim. The
prototype remains at `bf406c52b1e2485e58eeb48d2f918ac3ee7df43a` and outside
production under `tools/experiments/vf087-graph-links`.

The immutable-reachability prototype caches explicitly immutable asset closure
membership, follows mutable boundaries normally and invalidates after member
edge changes. It preserves 2,408 packet/getter comparisons, explicit asset
revisions and all five 64-ship decoded graphs, property order and descriptors.
Actual runtime cache builds and reuse are checked. Five further 1,024-ship
pairs preserve one exact full saved future. Raw snapshot median is 196.4 ms
for the control and 200.5 ms for the candidate; combined p95 is 598.5 and
1,416.9 ms. Three raw pair medians are worse; worker retained heap is higher
in all five pairs by 197,128–1,337,072 bytes. Calibration spread is 1,490.4%
against 18%. All outliers remain in the data. The prototype and its transport
option are absent from production; the pinned implementation remains at
`cd119772d63f79fec74c4467a9e0e6dbdc11fed8` and the reproduction tools under
`tools/experiments/vf087-immutable-reach`.

Operation-count reductions did not establish an end-to-end win. The evidence
supports replacing the compatibility graph with explicit presentation data;
it does not qualify either bookkeeping shortcut.

## Actor-read audit

The corrected audit rendered every one of the 226 stock designs in 13 faction
pairs, using three interpolation fractions for each camera focus. Instrumented
and ordinary full images match and authoritative worker captures remain
unchanged. It observes 75 owned actor field names, reads 37 of those and probes
seven absent names. Conservative static readers leave too few safely removable
fields for a broad cut. No actor field was removed. The first audit's failed
save assertion included intentional camera-overlay changes; that attempt is
retained separately from the corrected authoritative-worker comparison.

The complete VF-086 60-step engine, 77/78 core and 2/2 performance-tool results
remain valid because every production source hash and standalone byte matches.
They are carried forward, not claimed as fresh runs. The inherited Rust custom
metadata failure remains separate; all nine executable WASM sections and
historical embeds retain the verified identity. Prior lifecycle heaps are in
the VF-086 package and are not claimed as newly rerun or repackaged here.

## Research and reproduction

The [GitHub/arXiv research](VF075_ENGINE_RESEARCH.md) and
[VF-086 primary-source review](VF086_VIEW_PROGRAMS.md#research) informed these
experiments. Copies of the already retrieved V8/Flecs sources and retrieval
hashes are carried forward, not represented as new downloads. Direct arXiv
access remains blocked with proxy HTTP 403; no unavailable full text is claimed
as reviewed. No third-party code, private V8 intrinsic or new combat math is used.

Run the frozen codec experiments from a private clone with history:

```sh
node tools/experiments/vf087-graph-links/differential.cjs
node tools/experiments/vf087-immutable-reach/differential.cjs
```

Full worker comparisons require the exact prototype commits and their pinned
builders, manifests and paired runners. Sources, raw comparisons, CPU profile,
resolved positions and actor-read instrumentation are included in the package.
The archive has no credentials or Git history; use the private repository for
Git-based comparisons. Run one benchmark/suite at a time. Cloud software does
not qualify the Core i5/Iris Xe/native-1080p performance contract. The full
transport, internal core/data, rendering and reference-device gates remain open.
