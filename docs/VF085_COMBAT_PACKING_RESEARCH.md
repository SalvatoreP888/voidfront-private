# VF-085 combat-packing investigation

Production remains the exact VF-084 tree: all 122 production inputs and the
standalone output are unchanged. Baseline is
`5591df0ee894448fe5b1a502c8900ee1a11337d8`; the frozen combat oracle remains
`aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.

The instrumented VF-083 sample attributed 276 ms of self-time to threat-scan
packing across 30 ticks. Guards and repeated Float64 writes were prominent.
Topology lookup was already a small revision-checked hit. Caching projectile
values across a tick was rejected as a design approach because the public
threat field must observe live mutations between queries.

The retained experiment changes byte-offset division to direct Float64 element
indexing. It does not alter candidate traversal, source getters, scalar
arithmetic, WASM arguments or the historical binary. Differential instrumentation
compares 1,402 real WASM calls and 40,757,080 active input bytes, outputs, winners,
getter order and counters. It exercises both arena growth and an explicit
subsequent memory growth; all comparisons are exact with zero fallbacks.

Two separate five-pair, unprofiled Chrome-worker attempts remain in the record:

| Protocol | Baseline median per 512 queries | Candidate | Calibration spread | Decision |
| --- | ---: | ---: | ---: | --- |
| Original short windows | 6.8 ms | 6.5 ms | 187.3% | Timing rejected |
| Longer warmup/windows/calibration | 6.4 ms | 6.0 ms | 28.0% | Timing rejected |

The unchanged tolerance is 18%. The longer protocol was declared before it ran,
with 16,384 warm and 65,536 measured queries per arm and fixed 300-million-loop
arithmetic calibration. It retains the original attempt and every outlier.
In the longer run, one candidate pair was slower and candidate p99 was worse;
the apparent gain is too small to establish an end-to-end improvement here.
There is no shipping optimization or new CPU/FPS claim. Full-game comparisons
were not run for a candidate that failed its isolated timing gate.

Reproduction lives in [the experiment directory](../tools/experiments/vf085-combat-pack/README.md).
Sources and raw results are indexed by the accompanying evidence JSON. Existing
53-check engine, 77/78 core (inherited metadata failure), archive and populated
inspector-lifetime verification remain applicable because every production hash
is identical to VF-084. The VF-084 package contains the complete prior heaps.
No golden, solver, tuning, actor coverage or simulation arithmetic is changed.

The full engine overhaul remains incomplete. Minimal presentation publication,
remaining core/data migration, further measured simulation/render work and
qualification on the named Core i5 / Iris Xe hardware are still open.
