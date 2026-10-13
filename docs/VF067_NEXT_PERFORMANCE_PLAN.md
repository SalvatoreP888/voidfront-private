# Next performance slice: preserve the battle, reduce repeated work

Planning reference: `fa6f06e`, with 25 factions and 218 designs. This replaces the
old VF062 planning assumptions (1920b baseline / 170 designs). The [final verification](VF067_VERIFICATION.md) pins the standalone hash,
157 passing required release gates, both real 900-second soaks and the completed
368-check matrix. This document plans further work; those software checks do not
establish 60 FPS.

## Final measured starting point

The six-case final matrix has 60 samples and five alternating pairs per scene.
Synod/Dominion tick medians improve 25.38–28.03% across the tested layouts.
Free Worlds 1,000 dense is adverse (+5.21% median tick); Conclave/Synod is
+1.89% tick and +5.31% render. Other results and tails are mixed. Preserve these
measurements and all adverse pairs as the next reference. Both variants used the
same 8ba checkpoint with new gameplay flags absent, so reprofile freshly marked
battles and late wreck/controller workloads before selecting the next patch.

## What the existing measurements justify

The isolated escort predicate pushdown has a bounded mechanism: reject classes
that the calling faction already rejects before distance/system work and yielding.
It preserves accepted actor order and live eligibility. Its frozen report is
`_scratch/vf067/agents/perf_evidence/pushdown-final-ab/report.json`: five alternating
pairs per scene, 20 samples, 102 passing checks, 120 measured ticks and 40 render
calls. These are short managed Linux CPU/Canvas measurements against the frozen
8ba562c parent, separate from the integrated final matrix and presented-frame timing.
All paired timings, including neutral or adverse scenes, are retained in the
final summary. Do not transfer a predecessor experiment's percentage to this one.

The preceding raw 8ba562c profile explains where to investigate next. Dense
Synod/Dominion recorded frontierLocalEscorts self 2448.182 ms / inclusive
3595.914 ms, dist 861.305 ms, Dominion goal 745.066 ms, systemOf 278.885 ms,
and GC 256.119 ms. Free Worlds/Sporehost had a different distribution:
moveShip 321.277 ms, integrateThrusters 219.788 ms, scanTarget 103.127 ms,
solvePropulsion 70.644 ms. These are instrumented accumulated samples, not
per-frame budgets. Reprofile the final source before choosing a patch.

## Three bounded candidates, in order

1. **Reduce residual escort traversal.** Measure eligible versus visited actors
   after pushdown, per caller, dense and distributed fronts. If traversal still
   dominates, prototype stable class membership views within existing ordered
   team/system buckets. Preserve original bucket and within-bucket ordering;
   concatenating class lists changes tie-breaking. Update membership on spawn,
   death, conversion, team/type/system changes and restore. Recheck position,
   warp, transit, alive and distance when consumed: earlier actors can change
   later actors' decisions in the same fixed tick. Do not cache whole goals or
   freeze an entire tick's eligibility. Compare with the current pushed-down
   generator, not the old unfiltered implementation.

2. **Reduce repeated propulsion preparation.** Profile integrateThrusters and
   solvePropulsion on final Free Worlds/Sporehost and a mixed capital/fighter
   fleet. Count repeated scans of unchanged component geometry and allocation
   sites. A candidate may cache immutable mount layout or derived geometry keyed
   by blueprint identity and the existing material/health revision. Recompute
   immediately after damage, fracture, repair, refit, blueprint replacement or
   restore. Energy, supported engines, current force requests, mass, angular
   state and recoil remain live in original sequential order. Reject a cache
   that merely makes a temporarily disabled engine look operational or skips
   same-tick support loss. First establish cache hit rate and actual scan cost;
   the profile does not establish the attainable saving.

3. **Measure rendering and allocation tails before another renderer patch.**
   The earlier render candidate had inconsistent Synod results and adverse
   tails; it was not suitable for global acceptance. Trace Canvas calls, hull
   geometry rebuilds, effects, HUD and GC separately with near/far views and
   late damaged fleets. Consider only a demonstrated repeated immutable draw
   preparation or allocation site. Invalidate geometry at material revisions,
   faction/style/art changes, damage presentation transitions and load. Keep
   draw order, opacity, all visible effects and uncropped output identical.
   Instrument spent-hull eligibility scans, wreck reservations and retained
   references during late battle as a diagnostic, not an excuse to shorten
   physical lifetimes or remove recoverable ships.

## Boundaries every candidate must preserve

Keep 1/60 authoritative time, RNG calls, actor/projectile ordering, firing and
collision sequence, resource budgets, player commands and native/ordered-JS
fallback parity. Keep the original faction phase machines before capital radial
adjustment. Preserve small fighter armaments and physical turn/thrust limits.
A new optimization must not undo versioned archive behavior: absent markers,
arena v1 and arena v2 each retain their documented futures.

Arena v2 finishes only after physical aftermath settles, including wreck motion,
finite links/claims/tendons and paid actors. Intrinsic wreck safety remains on
there even if live-hulk retirement is switched off. Preserve reactor fuses,
post-hazard fading, finite salvage reservations, generation checks, descendant
deadlines and dead retained projectile owners. Count these objects and memory
through long runs; do not bound performance by silently culling them. Explicit
player Clear remains its existing separate action.

## Acceptance and measurement sequence

Pin reference and candidate source/build/harness hashes and saved checkpoints.
Use one independent change per candidate, serial browser workloads, alternating
paired order and at least five repeats. Separate instrumented diagnosis from
uninstrumented timings. Report cold/warm means and p50/p95/p99, sample counts,
all adverse pairs, actors/rounds/wrecks/controller counts and heap/GC behavior.
Require exact initial and future saved-state fingerprints, minimap and uncropped
battle pixels; retain array ordering and compare backend execution counters.

Cover 1,000 and 2,000 actors, dense/distributed fronts, Synod/Dominion,
Free Worlds/Sporehost and a third controller-heavy matchup; include native CPU
kernels and forced ordered JavaScript, historical and newly marked battles.
Keep the 25-faction / 218-design content audit and all 157 required release checks.
Run both real 900-second 2,000-actor soaks to completion with the final artifacts;
an accelerated tick loop or partial first soak cannot replace either run.
Record the final release manifest and each soak outcome before qualification.
A faster isolated function is insufficient if frame tails, exact state or another
representative scene regress; retain or roll back according to measured evidence.

Hardware gate: on explicitly named consumer hardware and browser, measure whole
presented frames including every due fixed tick, physics/controllers, rendering,
HUD and bookkeeping. Target full-frame p95 <=16.67 ms while simulation advances
at real-time pace; also report p50/p99, over-budget frames, RAF/presentation
intervals and simulation seconds per wall second. Do not add independently
measured stage percentiles or convert tick/render bursts into FPS. Capture actual
adapter/backend readbacks; WASM is CPU execution and software fallback does not
qualify a hardware GPU. Include late-battle windows from both 15-minute runs.

## Evidence required for the next slice

- Final source and standalone hashes, backend readbacks and environment details.
- Integrated paired matrix with all exactness checks and timing distributions.
- 157-check release manifest and both completed 900-second soak reports.
- Hardware full-frame qualification, or an explicit pending status if unavailable.
