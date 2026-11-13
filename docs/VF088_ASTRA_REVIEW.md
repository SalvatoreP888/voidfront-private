# Independent Astra performance review

At the user's request, Astra independently reviewed the current corrected
product `fff0b8c8bed36e1bc81252b78b7e1f9037168f11`, the preceding experiments,
and fresh 1,024-ship profiles. This review changes no production simulation.
Raw sources, profiles, trace analysis, private prototypes and 18 independently
verified evidence hashes are retained under `verification/astra-review` in the
VF-088 package. New projectile-channel work remains a separate experiment.

## Largest measured work

The fresh legacy and asset runs execute 30 paid ticks with publication on every
tick. Their final complete-save digests match; repeated publication leaves each
capture unchanged. These are instrumented diagnostics, not adoption comparisons.

| Diagnostic | Legacy | Assets |
| --- | ---: | ---: |
| Codec/transport sampled self share | 42.15% | 38.02% |
| Source-read median | 6.4 ms | 6.2 ms |
| Encode median | 198.9 ms | 129.7 ms |
| Encode p95 | 302.6 ms | 306.0 ms |

Recursive `visit` accounts for 39.42% of legacy samples. The asset path still
spends 14.07% in scanning, 10.24% in encoding, 3.72% in numeric lanes and 2.88%
in collection. Source-position attribution also locates generic field loads
and collection work; those callsite counts are not additive phase timings.
Publication is the main priority. The different medians do not qualify a win,
and the asset p95 is slightly higher. Simulation remains a separate cost floor.

The final asset snapshot reads 363,641 hot fields. Residual projectile records
account for 61,588 visits (16.94%); actor residuals add 36,904 (10.15%). Cold
assets publish on 17 of 30 frames; final hot plus cold ownership is 77,172 nodes.
Moving records to a cold namespace does not eliminate their storage or churn.
A numeric-lane-only rewrite targets too small a share of the current cost.

The recommended larger experiment is an explicit projectile-record channel
that actually removes those records from generic scanning and collection.
It must preserve every consumer field, alias, terminal lifetime, mixed value,
property order and generation. Adding a duplicate channel alongside the same
active graph would not establish the intended improvement.

## Simulation candidate

The simulation-only profile identifies incoming-ordnance refresh at 4.92%
sampled self-time. A private guard skips `Math.hypot(vx,vy)<1550` only when both
numeric components lie strictly inside (-1024,1024). Such speed is below 1449;
all boundary, outside, nonfinite and other inputs retain the old expression.
No target, projectile write, rebuild, order, resource or solver step is removed.

A Chrome 156 differential passes 100,400 synthetic cases, including full ordered
target lists and projectile values/property order. The synthetic interior rate
is not a live combat hit rate. Full-game continuation, live hit-rate and paired
performance gates remain pending; the guard is not adopted. Removing the second
ordnance rebuild would be unsafe because weapons and guidance run between them.

The first launcher attempt lacked `CHROME_BIN` and exited before launching a
browser. That failure and the explicit-path passing rerun are retained.

## Measurement weaknesses and diagnostic

The existing benchmark's single short calibration runs on the main page, with
one discarded warm call and one 3M-iteration sample before and after. It cannot
separate compiler tiering, GC, scheduling, frequency or worker conditions.
Existing failed timing results remain failed; no outlier or threshold is removed.

A separate live diagnostic uses fixed six 30M warmups and three before/three
after probes in both the main page and its authoritative paused worker. CDP
runs the worker probes without a new production command. Both complete capture
barriers remain exact. The 12 measured probes span 78.8–117.9 ms, median 91.35
ms; 42.8% spread still exceeds the unchanged 18% gate.

Marked thread-CPU and wall intervals are close for most probes. The slowest has
118.103 ms marked wall and 112.527 ms thread CPU. This run's variance is mostly
CPU execution time rather than descheduling. No probe-thread GC appears inside
measured markers. Tier-transition events occur in 11/12 probes, but their small
durations and absent function identity do not explain the full variation.
Compiler tier, frequency and microarchitectural contention remain hypotheses.

The calibration diagnostic records Chrome, flags, fixture and hashed scripts,
but does not capture the complete inline source/worker-runtime manifest used by
the production evidence tools. Product sources remained frozen during the run;
that is not represented as an independent pre-run provenance capture. This is
an additional limit on using this diagnostic as whole-game evidence.

A future unprofiled protocol should predetermine longer probes and repeated
samples in both threads, preserve every warmup/sample and keep the same 18%
max-minus-min/median gate. Its design must precede candidate timing. Instrumented
trace diagnostics cannot retrospectively rescue preceding comparisons.

## Correctness review and limits

Astra found no demonstrated parity bug in asset admission, preceding-reference
retention, shared-child lifetime or reset. It cautions against interning
separately owned but equal-looking definitions, freezing mutable models/material,
or assuming that a skipped cold publication means lower whole-game cost.

The original immutable-root contract must remain valid or gain explicit revision
handling when future mutators change it. No reference-device, CPU-budget, memory
or 60 FPS qualification follows from this review. See
[VF-088 implementation and verification](VF088_ASSET_CHANNEL.md).

## Maintainer follow-up: benchmark references

The [Google Benchmark guide](https://github.com/google/benchmark/blob/main/docs/user_guide.md)
documents explicit warmup, repetitions, machine metadata and the distinction
between main-thread CPU time, process CPU time and wall time for threaded work.
It also identifies frequency scaling as a measurement-noise source. These are
method references; no host power settings are changed.

The authors' [warmup experiment repository](https://github.com/softdevteam/warmup_experiment)
links *Virtual Machine Warmup Blows Hot and Cold*,
[arXiv:1602.00602](https://arxiv.org/abs/1602.00602), and separates instrumented
trace benchmarks from timing benchmarks. Its linked
[Krun implementation](https://github.com/softdevteam/krun) describes controlled
machines and raw repeated observations. This older Python-2 experiment is not
installed or treated as a modern Chrome guarantee. Direct arXiv access remains
blocked; the retrieved author material is reviewed, not inaccessible paper text.
All three source retrievals and hashes are in the research evidence index.
