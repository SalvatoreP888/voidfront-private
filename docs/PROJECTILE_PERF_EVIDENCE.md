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

## The hull broadphase change, shipped: whole-cell provability skip

The fix that satisfies the constraint above without needing a re-baseline: keep the
row-major cell walk and the per-hull limit test exactly as they are, and discard a
whole cell when *even its largest hull* cannot reach the query.

`Grid.build` and `Grid.insert` are the only ways into a bucket, so each bucket can carry
`maxHull` — the largest hull radius stored in that cell, `Infinity` if any member has a
non-finite radius, reset to 0 alongside the bucket contents by `build`. Hull centres are
quantised to their cell, so `|qx - x|` is at least the distance from `x` to that cell's
x-span. When that distance already exceeds `maxHull*1.25 + reach`, no member can pass
the same limit test the per-hull branch applies, and the cell is dropped unopened.
Discarding a whole cell cannot reorder what remains, which is exactly the property the
tie-breaking constraint demands — size-class grids do not have it for free.

Proven before it shipped, in this order:

1. **Order pin captured from unmodified code** (`01298b9`), so the baseline cannot be a
   fingerprint of the new behaviour. `tools/regress_broadphase_order.mjs` folds
   `(query geometry, candidate count, candidate ids in order)` over every `nearHull`
   call, plus `near()` on the hull grid instance adopted by identity.
2. **Element-by-element equivalence probe:** 433,372 queries, 1,049 ships, 400 ticks.
   The skip-rule list was compared to the shipped list on every single query —
   **0 mismatches**, accepted candidates unchanged at 235.5/tick, hull inspections
   45,172 → 4,410 per tick (**−90.2%**), and 89.9% of the non-empty cells visited are
   provably skippable.
3. **After the edit** all three order digests are identical *and* every counter is
   identical (golden 382,655 queries / 102,058 accepted / 7,156 multi-candidate;
   seekers 204,710 / 60,411 / 3,223; dense 471,831 / 111,644 / 4), and the
   `rounds_cpu`, `rounds_seekers` and `rounds_ricochet` fingerprints are unchanged.
   `projectile` (7 steps) and `core` (60 steps, 566 pass) both green.

Measured effect at 1,000 ships — six alternating matched pairs against a `git archive`
of `HEAD`, identical timing wrapper on both arms: `nearHull` self time
**1.607 → 1.017 ms/tick (median, −37%)**, all six round reductions negative (31–45%),
identical query counts per round. Total tick time 27.49 → 25.33 ms/tick median, which
is the weaker number on this host (two of six rounds were flat against ±20% noise).
Method, per-round rows and caveats:
[`broadphase-hull-cell-skip-20261023.json`](perf_evidence/broadphase-hull-cell-skip-20261023.json).

**What it does not remove.** The walk itself: the ~23k cell probes per tick stay, only
the per-hull tests inside them go. That residual ~1.0 ms/tick is now mostly `Map.get`.
Taking it down needs either the same provability argument one level up (a coarse
super-cell block, also order-preserving) or size-class grids — and those need per-cell
results merged by insertion sequence to keep the order this suite now pins.

## The regression net was broken — measured, then repaired

The review asserted that every projectile PR should pass `regress_rounds`,
`regress_pool`, `regress_impact`. All three failed on unmodified code and none
appeared in any profile in `tools/test-manifest.mjs`. Both open questions are now
answered with measurements instead of argument.

| Finding | Evidence |
| --- | --- |
| The committed pin matched **neither** build | `tools/perf_evidence/golden-drift-20261023.json`: the stored pin `a80212f390…` is not the pinned vf048 build (`45faa3f3cd…`, today's tool run against a `git archive` of `8269b4a2`) and not the candidate (`1f978df0ef…`). `historical-golden` was red before this change and would have stayed red for the next author too. |
| Wing counters are zero **by design**, not by decay | Only human-faction, non-militia `fighter` hulls get an interceptor (`initInterceptor`), and a blaster fighter never does — `regress_fighter_blasters.mjs` asserts exactly that. Blaster fighters are the v3 default (`reset(…, newBlasters=newCompact)`). With `setFighterBlasters(false)` applied *after* the reset, the same battle gives 35 interceptors, 30 seeker launches, 13 seeker hits, 16 shield hits. |
| Ricochets are off by default too, and also reachable | `weapon.ricochet` comes from a legacy kit (`WEAPONS[key]`) or `part.kind==='cannon'`; the arsenal refit re-arms `cannon` as `burstCannon`, and every refit-built weapon carries `ricochet:false` (`nativeWeapon` returns the base kit only for non-refit parts). Across `mixed`/`militia`/`capital`/`machine` at 400 ships and 420 ticks: 0 ricochets and 0 rounds carrying the flag, while penetration and spall work normally. |
| So the golden had been pinning "nothing happened" | Five wing counters sat at zero for hundreds of commits. A fingerprint over zeros cannot detect a seeker bug, which is precisely why nobody noticed the coverage disappearing. |

**Repair.**

- `tools/golden_rounds.mjs` gained rule-set **variants** (`default`, `seekers`,
  `ricochet`), each with a **coverage floor** enforced in every mode including
  capture: a scenario whose counters fall to zero now fails instead of being
  recorded as a baseline. The wing payload also gained `seekerLaunches` and
  `dronesLaunched`, so a zero distinguishes "never fired" from "fired and missed".
- `--capture <path>` replaces the shell redirect. It runs the scenario twice,
  refuses to write unless both runs agree, and refuses to write a scenario that
  missed a coverage floor. All four goldens were captured that way; the two variant
  fingerprints matched independent single runs byte for byte.
- Goldens: `rounds_cpu.json` (candidate, `1f978df0ef…`), `rounds_seekers.json`
  (`cabf9cb59e…`, 266 launches / 124 hits / 45 shield hits),
  `rounds_ricochet.json` (`aac6676d08…`, 2 ricochets), and `rounds_cpu_vf048.json`
  (`45faa3f3cd…`), which `historical-golden` now compares against the vf048 build
  it was actually captured from.
- `regress_rounds` keeps C2 honest about the shipped rule set — ricochets and
  seeker launches are now pinned *at zero*, so re-enabling either is noticed — and
  adds C4 seeker coverage and C5 ricochet coverage. `regress_rounds`,
  `regress_pool` and `regress_impact` each report 0 fail, 0 skip.
- `tools/test-manifest.mjs` gained the `projectile` profile: `rounds`, `pool`,
  `impact` plus one golden expect per variant, and `projectile` is part of
  `compatibility`.

One gap remains and is now visible instead of hidden: `dronesLaunched` is 0 in
every variant, because ram-drone launches belong to a sandbox option that no
scenario turns on. Recorded rather than papered over.

For the perf work that follows this matters: the default golden now pins the
candidate exactly, so a change that alters candidate enumeration order shows up as
a fingerprint mismatch on an otherwise green-to-green run — the gate the ordering
constraint above demands.

## Ordering that follows from this

1. **Gate repair, blocking — done above.** Goldens re-baselined per rule set with
   coverage floors, the wing-counter and ricochet questions answered with
   measurements, and `regress_rounds`/`regress_pool`/`regress_impact` wired into a
   `projectile` profile instead of being deleted.
2. **Broadphase query shape — done above.** The whole-cell provability skip shipped at
   −37% `nearHull` self time with the candidate sequence pinned before the edit. What
   is left of the 2.0 ms budget is the cell walk, with the two candidate attacks
   named there; the next one only starts from a pinned order digest.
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
