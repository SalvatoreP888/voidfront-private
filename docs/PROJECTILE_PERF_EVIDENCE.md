# Projectile Cost Attribution (2026-10-23)

An external performance review of the projectile path proposed a priority list:
reuse hull-angle trigonometry first, hoist sub-step fractions, then bound
fragment counting, then cache solid voxel indices for explosions, and only then
consider replacing the broadphase. Nothing in that review had been measured.
This document is the measurement. It refutes most of the list and confirms one
item, with a different fix.

No simulation source was modified to produce these numbers. Counter probes ran
on throwaway copies of the app under `_scratch/` (git-ignored); the two patched
copies served on their own ports and were shut down afterwards.

Machine-readable evidence:
[`tools/perf_evidence/projectile-attribution-20261023.json`](perf_evidence/projectile-attribution-20261023.json).

## Where projectile time actually goes

`tools/profile_v3.mjs`, sustained `mixed` fixture, 1,000 ships, autonomous
orders, 400 ticks, CPU compute, software raster. Self time is attributed to the
nearest tick-phase ancestor.

Stage p50: `step` 40.5 ms, `movement` 16.0, `updateRounds` 9.1, `arsenals` 7.0,
`shipContacts` 2.5, `updateWrecks` 0.3.

Inside `updateRounds` (7.63 ms/tick inclusive):

| ms/tick | Frame | Share |
| --- | --- | --- |
| 3.400 | `updateRounds` inline loop body | 45% |
| 2.008 | `Grid.nearHull` (hull broadphase query) | 26% |
| 0.713 | `Grid.near` (statics/debris queries) | 9% |
| 0.309 | `interceptCandidate` | 4% |
| 0.237 | `droneBlockContact` | 3% |
| 0.133 | `initRound` | 2% |
| 0.125 | `damageHull` | 2% |
| 0.099 | `impactNoteProjectile` | 1% |
| 0.083 | `traceHullWide` | 1% |
| <0.05 | `rayShield`, `detonate`, `emitFragments`, `slabTrace` | below sampling floor |

A second, different workload (sustained `machine`, 1,000 ships, 300 ticks)
reproduces the shape: `updateRounds` 3.00 ms/tick, inline self 1.382,
`nearHull` 0.774, `near` 0.294, and `traceHullWide`, `rayShield`, `detonate`,
`emitFragments` not sampled at all.

Absolute tick cost moves with machine load (the same build measured `step` p50
40.5 ms and 60-73 ms), so only within-run ratios are used here.

## Verdict on each proposed contribution

| Proposed | Measured ceiling | Verdict |
| --- | --- | --- |
| Trig reuse in `rayShield`/`traceHullWide` | <=0.10 ms/tick | Not worth a PR. Both functions together are ~1% of projectile time, ~0.25% of the tick. A `WeakMap` lookup is the same order as the `Math.cos`+`Math.sin` pair it saves (41 ns measured). |
| Hoist `t0`/`t1` in `updateRounds` | ~0 | Two divisions per hull candidate, and the loop sees ~120 hull candidates per tick. Free, meaningless. |
| Bounded fragment registry | <0.05 ms/tick | In both workloads average live fragments were 1.26 and `emitFragments` never appeared in a profile. Its `rounds.reduce` scan is real code, not a hot spot. |
| Solid-voxel index for `detonate` | <0.05 ms/tick | `detonate` never appeared in a profile at 1,000 ships in either fixture. |
| Swept/radius-aware hull broadphase | 2.0 ms/tick (26%) | Confirmed as the real target, with a cheaper fix than Flatbush. See below. |
| GPU candidate path as acceleration | unmeasured | The review's own caution is correct and matches this repository's rule: candidates must be proven loss-free before they can replace host work. |

`Math.hypot`, which this audit suspected instead of the review, is also dead:
11 call sites inside `updateRounds`, 2,321 calls/tick (1,462 per-sub-iteration
`travel`, 738 fragment rejects, 120 hull rejects), `Math.hypot` 13.45 ns versus
`sqrt(x*x+y*y)` 8.2 ns in-page. That is a 12 microsecond per tick ceiling. The
matched-pair A/B (2x baseline, 2x patched) moved `updateRounds` p50 by more than
that, but `movement` moved with it by a similar amount, so it was environment
noise. Hypot rewrites are rejected by measurement, not taste.

## The broadphase numbers

`sg.nearHull` has exactly one call site, `modular/js/03-main.js:3527`:

```
radius  = travel/2 + MAX_R*1.3 + 24      // MAX_R = 248, grid cell = 220
reach   = travel/2 + p.r + 8             // per-candidate limit uses q.r*1.25 + reach
```

Measured over 150 ticks at 1,000 ships:

| Counter | Value |
| --- | --- |
| queries/tick | 1,327.6 |
| query radius (avg / min / max px) | 351.8 / 346.4 / 361.1 |
| cells visited per query | 17.65 (max 25) |
| hulls inspected per query | 39.5 |
| candidates returned per query | **0.21** |
| accept rate | **0.53%** |
| cells visited per tick | 23,431 |
| hull distance-rejects per tick | **52,464** |

Every projectile query is widened to the largest hull the battle currently
contains (`MAX_R` is recomputed by `refreshHullReach`, line 214: 248 base, 420
on Ancient sides, plus the largest live component actor or dense wreck radius),
while nearly every candidate is a fighter whose own limit is ~28 px. In this
workload `MAX_R` sat at its 248 base, which is why the minimum measured radius
is exactly 346.4 px. The area ratio `(28/346)^2` predicts a 0.66% accept rate;
0.53% was measured. The query is doing 2 ms of work to find almost nothing, and
`Grid.nearHull` is already tight code, so the fix is the query shape, not the
loop.

The comment above `StaticGrid` (line 333) states this exact failure mode and how
static geometry escaped it: *"Radius-aware static broadphase: bodies occupy all
intersecting buckets, rather than enlarging every query to the diameter of the
largest planet."* The hull grid has not had that treatment.

**Hard constraint on any fix.** Candidate enumeration order feeds strict `t <
best` tie-breaking, so a multi-size-class hull index (`CompactGrid` exists for
exactly this reason) must reproduce the current candidate sequence exactly, or
the change is a behaviour change and belongs in its own correctness PR with a
re-baselined golden. Do not fold it into a "bit-identical perf" change.

## The regression net is currently broken

The review asserted that every projectile PR should pass `regress_rounds`,
`regress_pool`, `regress_impact`. Those files exist and all three fail today, on
unmodified code, and none of them appears in any profile in
`tools/test-manifest.mjs`:

| Gate | State |
| --- | --- |
| `historical-golden` (`tools/golden_rounds.mjs --expect tools/golden/rounds_cpu.json`, in compatibility and release) | FAIL on the working tree and FAIL at committed `HEAD`, byte-identical fingerprint `5b9d259f1c0d95...` against expected `a80212f3907adc...` |
| `tools/regress_rounds.mjs` | FAIL (2), in 0 profiles |
| `tools/regress_pool.mjs` | FAIL (1), in 0 profiles |
| `tools/regress_impact.mjs` | FAIL (2), in 0 profiles |

Most of the diff is ordinary scenario drift (ships 530 to 636, rounds 118 to
192, RNG state advanced). One part is not: the golden scenario's wing counters
collapse to zero against the recorded baseline, `proximityBursts` 17 to 0,
`seekerShieldHits` 17 to 0, `seekerHits` 258 to 0. That may be an intentional
weapon-family change or a genuine regression. Nothing tests it, which is exactly
why nobody knows.

Because `historical-golden` is red, there is presently no passing projectile
bit-identity gate. Any claim that a projectile performance change is
non-semantic would be unfalsifiable. Repair the net first.

## Ordering that follows from this

1. **Gate repair, blocking.** Re-baseline or explain `tools/golden/rounds_cpu.json`,
   decide the wing-counter question with evidence, then either wire
   `regress_rounds`/`regress_pool`/`regress_impact` into a manifest profile or
   delete them so nobody cites a suite that cannot pass.
2. **Broadphase query shape.** Attack the 0.53% accept rate: radius-aware hull
   queries, or a per-size-class index with the candidate order pinned by test.
   Budget: 2.0 ms/tick at 1,000 ships, `mixed`.
3. **Decompose the inline 3.4 ms.** Largest single item and still unexplained;
   the hypot theory is dead, so it needs the same counter treatment inside the
   swept loop before any restructuring is proposed.
4. **Explosion and fragment work only if a fixture produces them.** Both probes
   ran workloads with ~1 live fragment. If a catastrophe-style workload is a real
   target, profile it before writing a fragment registry.

Also recorded, because the review asked for a definition: `_impactId` identifies
a pool **slot**, not a launch, by design. It is deliberately persisted through
saves (`v2RoundRuntime` stores `_gen` and `_impactId` per pooled object) and is
only assigned when undefined. Launch identity is the pair `(slot, _gen)`. The
CPU exactly-once gate cannot be confused by slot reuse because `impactEventKey`
is `worldEpoch:tick:processingOrdinal:contactOrdinal:phase:seq` and `seq` is a
fresh counter per commit. A consequence worth knowing: that same `seq` makes the
duplicate counter structurally unable to fire, so `impactStats.duplicates` being
0 proves nothing.
