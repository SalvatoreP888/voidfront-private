# VF-077 numeric snapshot lanes

This is a verified transport experiment, not completion of the engine overhaul.
The frozen combat oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
Legacy remains the production default. No gameplay, physics configuration,
save format, actor coverage or historical golden is changed.

The default legacy publisher now creates field maps and child sets only when a
record needs them. A 1,001-snapshot differential, including reset, preserves every
packet byte against `0573ecf`; the eager control also matches that frozen codec.
On its synthetic churn fixture, recorded constructor calls are 62,997 → 50,975
for maps and 62,992 → 26,769 for sets. These are exact fixture counts, not a
whole-game speedup. `legacy-eager` keeps the former storage strategy selectable.
The packet publisher similarly shares empty edge/binding storage and avoids
empty per-record layouts and duplicate numeric caches in the lane path.

## Contract

`?transport=lanes-v1` selects presentation protocol 4. Numeric fields are grouped
into shared layouts of at most 32 slots. A record can use multiple blocks.
Changed numeric values retain Float64 precision; masks identify changes and
explicit deletions. Layout definitions are sent once per world generation.
The encoder's private layout arrays never alias returned packet metadata.

Ordinary numeric deltas no longer require a separate retained decoder binding
for every numeric field. References and nonnumeric type transitions retain the
existing graph path. Sparse material blocks, immutable assets, committed events,
selected inspection, save barriers, the three-buffer pool and fallback execution
keep their existing ownership and ordering. Protocol 4 is independent of combat
rules format 3. Saved battles have no new rule marker.

This is still a compatibility projection. The renderer and UI continue to read
published objects. Eliminating rich mirrored records and exporting only minimal
presentation channels remains unfinished; numeric batching alone does not meet
the publication budget.

## Verification

The lane codec runs the unchanged historical frame identity/material contract,
the generation/revision suite and the frozen inactive-mount reproduction. Its
1,600-frame differential compares complete decoded views against protocol 3,
including signed zero, NaN, infinities, masks using bit 31, missing/inherited
fields, mixed-type changes, sparse material, property churn and schema reset.
Invalid layouts, truncated blocks, overlapping/out-of-range masks and aliasing
of returned schema metadata are checked separately.

Real Blob-worker saves/RNG/solver continuation and full-image worker/fallback
handoff pass. A separate correctness-only 1,024-ship test compares the complete
decoded graph, including aliases, array holes and material bytes, after
0, 1, 19, 40 and 60 additional paid ticks. It excludes only the physics timing
diagnostic record from equality. Its simultaneous worlds are never used to
make a timing claim.

The final production sources pass all 37 checks in the engine profile. A prior
attempt passed 36 checks and timed out navigating the packet-worker test before
its assertions; both the isolated retry and the clean full run passed. The failed
attempt is retained in the verification package, alongside the clean result.

The final lane path also passes the full frozen-oracle comparison across 26
factions, 226 stock designs and two custom designs. Both standalone execution
paths pass offline. Twenty lifecycle cycles per execution path produced zero
MemLab leak clusters. Main V8 used heap after GC moved from
13.57 to 13.91 MiB (worker execution), and
25.86 to 25.68 MiB (fallback); reset and worker samples
are preserved separately. These bounded runs do not qualify the full memory
budget or prove that all leaks are absent.

## Measurements and decision

Implementation `01c5262` ran five rotated unprofiled pairs with a fresh page and
one worker per arm. The frozen oracle, current retained transport and numeric
lanes each used the same 1,024-ship paid-combat checkpoint. Every full saved
future matched across all 15 arms. Each arm measured 30 paid ticks followed by
16 paid step/snapshot pairs. Raw browser/build/host/fixture identity, samples and
worker heaps are preserved in `_scratch/vf077/paired-final/paired.json`.

| Diagnostic | Frozen oracle | Retained | Numeric lanes |
| --- | ---: | ---: | ---: |
| Snapshot median / p95 | 205.0 / 394.9 ms | 148.7 / 515.2 ms | 152.8 / 584.9 ms |
| Step + snapshot median / p95 | 331.1 / 502.2 ms | 280.8 / 659.0 ms | 271.5 / 678.4 ms |
| Worker V8 used heap after GC | 98.67–98.71 MiB | 122.50–122.75 MiB | 126.51–127.46 MiB |

Calibration spread was 64.0%, above the unchanged 18% tolerance. The timing
gate fails. The observations do not establish a speedup over retained transport,
and worker retained heap is higher. No default is promoted. V8 worker `usedSize`
does not qualify complete game-owned memory or texture allocation.

Investigation found that the first snapshot after the simulation-only window
is the largest publication sample in every arm: at tick 61 it has to catch up
30 previously unpublished ticks. That cost dominates the recorded publication
p95 and is retained in the raw data. The paired runner now declares its method:
`backlog-v1` reproduces that window; `steady-v2` records the catch-up publication
separately before measuring continuous paid step/publication pairs. It also
records post-GC main VM usage separately from worker usage. New-method runs are
not substituted for these earlier values, and cold spikes are not discarded.

The follow-up `steady-v2` run on `19bfbb0` completed five pairs for each of four
arms: frozen oracle, current eager control, optimized legacy and numeric lanes.
All 20 saved futures match, using the same checkpoint as the earlier comparison.

| Follow-up diagnostic | Frozen | Eager control | Optimized legacy | Numeric lanes |
| --- | ---: | ---: | ---: | ---: |
| Steady snapshot median / p95 | 208.7 / 572.2 ms | 187.8 / 745.9 ms | 186.0 / 386.7 ms | 144.7 / 215.4 ms |
| Worker V8 used after GC | 98.65–98.73 MiB | 98.75–98.84 MiB | 94.06–94.11 MiB | 102.24–103.65 MiB |
| Main V8 used after GC | 48.50–48.56 MiB | 48.54–48.63 MiB | 48.42–48.67 MiB | 42.64–42.78 MiB |

Worker heap for optimized legacy is about 4.7 MiB below the eager control,
larger than the observed per-arm heap spread. Byte-identical packet output and
constructor counts independently verify the allocation change. Numeric lanes
now retain substantially less worker heap than their earlier implementation
and fewer decoder bindings, while retaining more worker heap than legacy.
Main VM readings include the paused source world and decoded view; none of
these readings establishes the complete game-owned memory budget.

CPU calibration spread reached 2129.1%, so follow-up wall timings remain unusable
for a speedup claim. A workspace starting/ready event occurred during the run;
the processes and files persisted. The full data, cold catch-up samples and
failed calibration remain in `_scratch/vf077/paired-steady/paired.json`.
The backend stays legacy; numeric lanes are not promoted.

A separate instrumented 30-tick diagnostic on `f6850a0` measured publication
encode median 111.3 ms / p95 229.1 ms, with 1,043 ordinary scalar bindings and
110 numeric layouts at the final sample. These are diagnostic values on an
intermediate source, not paired performance evidence. Profiling still attributes
substantial time to generic scanning, record traversal and collection. Results
in other projects do not establish performance here.

The [Flecs cached-query](https://github.com/SanderMertens/flecs/blob/master/docs/Queries.md)
and [bitECS](https://github.com/NateTheGreatt/bitECS) separation of data layout
from iteration informed this experiment. Research source hashes and modern
MuJoCo/Warp follow-up remain in the VF-075/VF-076 verification packages.
Direct arXiv access was blocked; full paper text was not reviewed.

The core profile passes 77 of 78 checks. Its sole failure is the inherited Rust
custom-name metadata mismatch: all nine embedded WASM binaries remain identical
to the frozen oracle, and all rebuilt noncustom executable sections match.
Historical goldens are unchanged. Performance-tool regressions pass. Exact run
paths, source hashes and archived failure records are indexed in
[`VF077_PUBLICATION_RESULTS.json`](evidence/VF077_PUBLICATION_RESULTS.json).

## Reproduction

```sh
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm run test:engine --prefix tools
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 node tools/regress_lane_views.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=lanes-v1 \
  node tools/profile_presentation_worker.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 \
  VF_PAIR_CASES=baseline,retained,lanes VF_PAIR_RUNS=5 VF_PAIR_TICKS=30 \
  VF_PAIR_METHOD=backlog-v1 \
  node tools/benchmark_engine_pairs.mjs
```

Run one suite at a time. Use `?transport=legacy` to leave the experimental path.
The full strict internal-core migration, minimal presentation channels,
simulation integration work and reference-device performance gates remain open.
Cloud software results do not qualify the named Core i5/Iris Xe machine.
