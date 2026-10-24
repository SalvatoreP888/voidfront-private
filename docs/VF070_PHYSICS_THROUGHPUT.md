# VF-070 Physics & Throughput — external plan audit, P0–P3 execution

Date: 2026-10-23. Branch `perf/vf070-physics-throughput`, baseline commit `88e671d`.
Box: AMD Ryzen AI MAX+ 395, Chrome/155.0.8059.85 headless, viewport 800x600 DPR 1,
adapter label `rdna-3`. **Every wall-clock number in this document is a software claim**:
the harness launches Chrome with `--enable-unsafe-swiftshader`, so raster and compute run
in SwiftShader. The hardware-only tools (`tools/resident_step10_battery.mjs`,
`tools/resident_step5_check.mjs`) refuse to run under SwiftShader flags, which is why
nothing here is a hardware measurement. Counts, fingerprints and decisions are exact and
do not depend on the renderer.

Scope: an outside "VOIDFRONT Physics & Performance Improvement Plan" was audited against
this repository, and its corrected priority list executed. Definition of Done per
`AGENTS.md`: named bottleneck, baseline and candidate commits, identical fixture, raw
measurements, rollback plan.

## 1. Plan audit — what held and what did not

| Plan claim | Verdict | Evidence |
| --- | --- | --- |
| Readback stalls the tick; delete the readbacks | **Wrong tier.** On the measured tier the host JS is ~96% of the tick and readback ~4%; `FIDELITY.md:71-74` already forbids removing a readback before its consumers are migrated | P0 stage table below; `updateRounds` (the stage that owns the impacts readback) is 0.7% of the tick |
| WASM-ify thruster integration | **Already tried and rejected.** `docs/PERF.md:44-48` records the port as slower than the JS it replaced | `docs/PERF.md:44-48` |
| "25,000 live ordnance" large tier is the operating point | **Never observed.** Census of every committed large-battle evidence file: highest live ordnance ever sampled is **957** | §3, `node tools/resident_step10_battery.mjs --census-only` |
| Bound the quadratic shadow sweep | **Correct — shipped here** (§4). It is O(shots x census) and was measured at 33.6M pair tests in 900 ticks | §4 |
| Reduce contact solver iterations; swap-remove projectiles; cap or drop shield passes | **Out of scope by rule.** `FIDELITY.md` fixes the 1/60 timestep, subsystem cadences, ordered iteration, contact-iteration count, and forbids projectile swap-remove and silent caps | `FIDELITY.md:40-100` |

The plan's own framing ("physics is slow because of GPU round-trips") is what led it to
the wrong bottleneck; the profile below is why VF-070 did not touch the readback path.

## 2. P0 — where the tick actually goes (measured)

Fixture `massive-5000` (5,000 ships), GPU impact candidates **OFF** (the shipped default),
120 ticks, instrumented via `__test.perf(true)` stages. Raw line:
`%TEMP%\vf070_profile_stages.txt`. Command:
`$env:VF_PROFILE_CASES='massive-5000'; node tools/profile_massive_battle.mjs`.

| `step()` stage | totalMs | ms/tick | share of step | p50 / p95 ms |
| --- | --- | --- | --- | --- |
| `movement` | 4757.6 | 39.65 | 57.9% | 38.8 / 54.8 |
| `arsenals` | 1509.9 | 12.58 | 18.4% | 11.6 / 24.9 |
| `shipContacts` | 1237.9 | 10.32 | 15.1% | 9.8 / 15.9 |
| `updateRounds` | 57.1 | 0.48 | 0.69% | 0.4 / 1.4 |
| `updateWrecks` | 1.5 | 0.01 | 0.02% | 0.0 / 0.1 |
| **`step` total** | **8222.0** | **68.52** | 100% | 67.1 / 100.8 |

~8% of `step` is uninstrumented housekeeping between stages. Same run uninstrumented:
60.43 ms/tick; actors at sample time 5,000 ships, 0 wrecks, **74 rounds**.

CDP self-time hotspots (same run): `moveShip` 696 ms (inclusive 4,359),
`integrateThrusters` 636, `wasm-function[3]` 588, `chooseEscalationTarget` 391,
`step` self 349, `wasm-function[5]` 307, `step(23-destruction-core)` 263,
`prepareAll` 220 (inclusive 406), `updateComponentWeapons` 169, `compactFighterGoal` 154,
`steeringVelocity` 143 (inclusive 1,395).

Read: **movement + AI + weapon selection is the large-tier bottleneck**, not ordnance and
not the GPU transport. `updateRounds` is 0.7% of the tick *because this fixture only ever
carried 74 live rounds* — see §3. That is also why the ordnance-side work in this branch
is bounded-proof and census honesty rather than a speculative rewrite.

## 3. P0 — the ordnance census (honesty fix, now automated)

`tools/resident_step10_battery.mjs` now samples live ordnance from every large-battle
evidence file it reads, prints a `warn:` line per leg, and can gate on a floor:
`VF_REQUIRE_ORDNANCE=N` (default **0**, which cannot flip any historical verdict). A
browser-free `--census-only` mode reports the whole ledger:

```
census: 19 legs across 11 evidence files; highest live ordnance ever sampled = 957; legs at or above the 25000 claim = 0
```

| leg | regime | live rounds peak | wrecks peak | ships median | ticks | shortfall vs 25,000 |
| --- | --- | --- | --- | --- | --- | --- |
| `projectile` OFF | light | 83 | 16 | 4,999 | 423 | 24,917 |
| `projectile` ON | light | 75 | 7 | 4,999 | 337 | 24,925 |
| `capital` / `furball` / `gate-arrival` / `shield-fire` / `three-system` / `transit` / `zoomed-out` (OFF and ON) | none | 0 | 0 | 5,000 | 455–875 | 25,000 |
| `soak-a-2000ship-900s` | light | 685 | 201 | 1,990 | 702 | 24,315 |
| `soak-b-2000ship-900s` | light | 658 | 163 | 1,995 | 664 | 24,342 |
| `soak-c-5000ship-1800s` | light | **957** | 235 | 4,997 | 959 | 24,043 |

14 of the 16 gate-matrix legs carried **zero** live rounds. Docs corrected accordingly:
`docs/LARGE_BATTLE_GATES.md` (measured-ordnance paragraph), `docs/VF069_RESIDENT_VERIFICATION.md`
(CORRECTION block), `docs/FIDELITY.md:255` (three live golden digests replace a stale one).

Consequence for future perf work: any claim of the form "at 25,000 ordnance this costs X"
is arithmetic, not measurement. A hard census default would have retroactively failed
committed gates, so the floor ships at 0 and needs owner sign-off to raise.

## 4. P0b — bounding the quadratic impact-shadow sweep (the shipped throughput fix)

`modular/js/03-main.js` `updateRounds()` VF-023 Step 5 parity hook used to walk, for every
live plain-ballistic round, the **entire** slot list `gpuImpactsPack()` builds — statics +
alive non-transit ships + aging wrecks — running the bound test and the exact
`rayShield`/`traceHullWide`/`segCircle` probe on each pair. That is O(shots x census).

Now: three per-family grids (`gpuShadowShipGrid` 220, `gpuShadowRockGrid` 360,
`gpuShadowWreckGrid` 220) built each tick from exactly the census the slot list used,
queried at `shipR*1.25 + 8 + travel/2 + p.r`, `rockR + travel/2 + p.r`,
`wreckR + 8 + travel/2 + p.r` — radii that provably contain every actor the **unchanged**
bound and exact tests can accept. The per-pair filters are untouched, and the census
filters are inherited verbatim from `gpuImpactsPack()` (`!s.alive||s.warp>0||s.transit`,
`!f.alive||f.age<.10`, `a.x===undefined`), which is what makes the accounting below exact
rather than approximate. Shadow grids are separate instances, so gameplay broadphase
candidate counters are unaffected.

**Proof, not reasoning** — `tools/ab_shadow_sweep.mjs` adds a verification-only switch
(`gpuShadowExhaustiveSweep`, default `false`, exposed as
`__test.ballistic.setShadowExhaustive`) that makes the same three loops walk their census
lists directly, i.e. the historical exhaustive form over the identical candidate universe.
One page load therefore produces both arms on one build.
`node tools/ab_shadow_sweep.mjs 900 6 60 2400` → **0 fail, 0 skip** (raw:
`%TEMP%\vf070_ab_shadow3.txt`, `vf070_ab_shadow4.txt`):

| counter over 900 ticks (default golden battle, census 976) | exhaustive | bounded |
| --- | --- | --- |
| pair tests executed (`parityChecks`) | 33,612,489 | **210,610** (0.63%, **159.6x fewer**) |
| provably-outside skips (`paritySkipped`, new) | 0 | 33,401,879 |
| `parityChecks + paritySkipped` | 33,612,489 | **33,612,489 (identical)** |
| `validated` | 140 | **140 (identical)** |
| `parityMismatches` | 18,525,822 | 38,107 |
| scenario fingerprint | `112e46d6…25784` | `112e46d6…25784` |

- `validated` equal means the bound loses no hit.
- `parityChecks + paritySkipped` equal to the exhaustive total means every pair of the old
  universe is classified exactly once.
- `parityMismatches` is **not and cannot be 0**: it counts pairs whose conservative bound
  passed and whose exact probe then hit nothing (a host-MISS, never applied). Only the rock
  family ever incremented it, because only the rock walk had no bound test. Bounding can
  only *remove* such pairs — 18,487,715 far-rock host-MISS pairs stopped being counted,
  which is the intentional metric change, documented at `modular/js/03-main.js:3506-3509`.
- Phase A2: bounded at the pinned 2,400-tick fixture reproduces
  `tools/golden/rounds_cpu.json` = `1f978df0efeb…6c0ce256` **with GPU impact candidates live**.

**Timing.** Whole-tick A/B on this box cannot resolve the change (§5), so the timing arm
alternates 6 x 60-tick blocks between the two forms inside one page and times each block in
the page. Two independent runs: bounded 2.787 vs exhaustive 4.665 ms/tick (**40.3%**) and
bounded 3.342 vs exhaustive 7.482 ms/tick (**55.3%**). Fixture at sample time: 137 rounds,
486 rocks, 454 ships, 13 wrecks.

**Honest scope.** The sweep only runs while GPU impact candidates are live
(`gpuImpactsAvailable()`), so this quadratic lived in the promotion/verification tier, not
in the shipped default path — the default path is unaffected either way. What VF-070 buys
is a verification mode that scales with the roster instead of against it, at 159.6x fewer
family tests with bit-identical decisions.

## 5. P1 — host-cost reduction that is provably outcome-identical

No behaviour was traded for speed. Changes, all in code paths that cannot reorder or
re-round anything:

`modular/js/09-performance-core.js`
1. `memoryView(Ctor, base, length, slot)` — caches WASM `TypedArray` views and rebuilds one
   only when the backing `memory.buffer` identity changes (i.e. `memory.grow` detached it),
   or the base/length differ. Replaces three fresh views per solve: the static `Float64Array`
   in `prepareAll`, and the grid `Int32Array` table + `next` arrays in `publishGrids`. The
   packed bytes are exactly what a fresh view would read or write; only the allocation goes away.
2. `prepareAll` input validation: the bounds clause re-tested `q.x`/`q.y` finiteness that the
   outer clause had already proved for the same untouched operands; only `q.r` needs its own
   test there. Same predicate, same result, four fewer `Number.isFinite` per ship.

`modular/js/03-main.js`
3. Four `terranIncoming.near(...)` call sites that passed a **fresh array literal** on every
   query (`L803`, `L877`, `L966`, `L5238`) now use dedicated scratch arrays
   (`pointDefenseScratch`, `flakMountScratch`, `componentPdScratch`, `escalationPdScratch`),
   consistent with the 17 scratch arrays the file already used. No site shares an array with
   another live iteration.

Cost effect: **below this box's resolution**, and the profile says why. `prepareAll` is
2.74–2.85% of instrumented step time on the candidate and 2.95–3.19% on baseline — the
direction is consistent across all five samples but the spreads overlap, so the claim is
"removes allocation, provably identical output", not "faster by X%".

## 6. Noise, and why there is no end-to-end percentage

Same fixture, same box, same build, repeated (`uninstrumentedTick.msPerTick`):

| arm | sample | ms/tick | raw file |
| --- | --- | --- | --- |
| baseline `88e671d` | 1 | 67.58 | `%TEMP%\vf070_profile_5000.txt` |
| baseline `88e671d` | 2 | 57.26 | `%TEMP%\vf070_profile_baseline2.txt` |
| candidate | 1 | 46.97 | `%TEMP%\vf070_profile_candidate.txt` |
| candidate | 2 | 100.44 | `%TEMP%\vf070_profile_candidate2.txt` |
| candidate | 3 | 60.43 | `%TEMP%\vf070_profile_stages.txt` |

Baseline spans 10.3 ms/tick; candidate spans 53.5 ms/tick; identical code produced 46.97,
60.43 and 100.44. The distributions overlap completely, so **no end-to-end ms/tick claim is
made for anything in this branch**. Methodology consequence, now baked into the tools: measure
either noise-free counts (pair counts, census, fingerprints) or interleaved arms inside one
process (`tools/ab_shadow_sweep.mjs` Phase B). `tools/ab_rotate.mjs` exists for the same reason.

## 7. P2 — deferred, with reasons (not forgotten)

Three resident-path host costs were identified and deliberately **not** changed here,
because none can be measured on this box and each would need hardware evidence to justify:

1. `data.fill(0)` on the resident upload path every tick (zeroing bytes the kernel then
   overwrites for live slots).
2. Dense upload where a sparse upload would do when occupancy is low.
3. The advisory nature of the compute `await` (a stalled await cannot be proven absent
   without hardware timeline capture).

`tools/resident_step10_battery.mjs` refuses SwiftShader, so any change to these would be an
unmeasurable guess on a software tier. They stay on the list for the next hardware window;
see `docs/VF069_RESIDENT_VERIFICATION.md` for the hardware baseline to compare against.

## 8. P3 — physics insurance (two new guards, four recorded divergences)

**`tools/regress_physics_parity.mjs`** (pure Node, no browser) ties each shared quantity to
its JS and WGSL source text so a one-sided edit fails the gate: 12 quantities PASS —
contact slop 1.2, push coefficient 0.985, inverse-mass structure blend 0.25/0.75, degenerate
overlap threshold 1e-7, approach-velocity gate 0, `segCircle` entry tolerance -1e-7, route
abort radius 25, route repair clamp margin 30 (plus route blend 1.8, rock 230, 0.18/0.82 and
flame 0.12/1). Default exit 0; `--strict` exits 1 on the four divergences below.

**`tools/regress_physics_invariants.mjs`** asserts behaviour rather than constants — an edit
that keeps both copies of a literal in sync but breaks conservation passes the parity table
and fails here. It plants one overlapping pair in the emptiest part of the arena (7:1 cloned
effective-mass ratio, normal exactly (1,0)) and calls `vf().__spatial.separateShips()`:

| invariant | measured |
| --- | --- |
| I3 no non-finite state after 240 ticks | pass (`{"finite":true,…,"ships":323}`) |
| I0 every live definition heavier than the kernel floor | pass — min 0.2178 (`Vanguard interceptor`/`Fighter`), so the missing host floor is **latent**, not reachable from shipped classes |
| V1 fixture isolation | pass — exactly 2 ships changed velocity (kernel active=false, `jsCalls=241`) |
| V2a momentum `mass*(0.25+0.75*structure)*v` conserved | pass — 78.408000 before, 78.408000 after, relative error 0.00e+0 |
| V2b restitution is 0 along the normal | pass — `v_n` −120 → 0 (the shipped impulse `j = -v_n/sum` carries no `(1+e)` factor) |
| V2c overlap resolved, finite | pass — distance 3.63 → 7.25 (contact triggers at 7.25) |
| I2 near-zero-mass contact stays finite | **KNOWN DEFECT** — with `mass = 0` the host computes `wa = Infinity`, `wa/sum = NaN` and calls `moveSafe` with NaN: `a=(94500,null) finite=false` |

Reported, not failed, by default; `--strict` fails it (`1 fail`, exit 1).

Four divergences are recorded as `divergent` entries needing an owner decision. None was
silently "fixed", because each one changes an observable outcome and `FIDELITY.md` requires a
versioned save-rule flag plus authorization for that:

| id | class | description |
| --- | --- | --- |
| `contact_inverse_mass_floor` | correctness | WGSL floors actor mass (`max(0.001, mass)`), host JS does not → NaN on host where the kernel is safe (reproduced as I2 above) |
| `contact_degenerate_direction` | correctness | exact-overlap push direction differs between host and kernel |
| `flame_zero_acceleration_guard` | cosmetic | flame meter divides by `(max \|\| 1)` in JS vs `max(1e-8, limit)` in WGSL |
| `contact_iteration_order` | inherent | host resolves contacts sequentially (Gauss-Seidel), kernel simultaneously (Jacobi) |

## 9. Verification matrix (all re-run on the final tree)

| command | result |
| --- | --- |
| `node tools/regress_rounds.mjs` | **0 fail, 0 skip**; goldens bit-identical: `1f978df0efeb…6c0ce256`, `cabf9cb5…c3d352`, `aac6676d…370c68` |
| `node tools/regress_gpu_impacts.mjs` | **0 fail, 4 skip** (the 4 pre-existing async-shadow skips); CPU-vs-GPU fingerprints agree and equal the golden |
| `node tools/ab_shadow_sweep.mjs 900 6 60 2400` | **0 fail, 0 skip** x2 (§4) |
| `node tools/regress_physics_parity.mjs` / `--strict` | 0 fail / exit 1 on the 4 divergences |
| `node tools/regress_physics_invariants.mjs` / `--strict` | 0 fail, 0 skip, 1 known defect / 1 fail |
| `node tools/resident_step10_battery.mjs --census-only` | 19 legs, max 957, 0 legs at the claim |
| `node --check` on every touched `.js` / `.mjs` | clean; `__test.ballistic` hook scan: 20 keys, no duplicates |

## 10. Rollback

Each change is independently revertable, and none touches saved games:

- Shadow bounding + knob + `paritySkipped`: revert `modular/js/03-main.js` hunks at
  `L3012-3044`, `L3491-3550`, `L7893`. No data migration; the sweep is a verification path.
- P1 host-cost edits: revert `memoryView`/`prepareAll`/`publishGrids` in
  `modular/js/09-performance-core.js` and the four scratch-array sites plus the declaration at
  `L420` in `modular/js/03-main.js`.
- Census/gate in `tools/resident_step10_battery.mjs`: `VF_REQUIRE_ORDNANCE` defaults to 0, so
  the gate is inert without an env var; reverting the tool changes no verdict.
- Whole branch: `git revert` the VF-070 commits, or `git checkout master`; goldens were not
  re-pinned, so a rollback needs no fixture work.
- The monolith is generated: `python tools/build_monolith.py` after any revert.

## 11. What this branch does not claim

- No end-to-end ms/tick improvement (§6); no hardware numbers at all (§ header).
- No change to the shipped default path's physics: candidates OFF is the default, and the
  three goldens plus the GPU-impacts OFF/ON fingerprints are bit-identical to baseline.
- No fix to the four recorded divergences or the NaN defect — those need an owner decision
  with a versioned save rule, not a performance branch.
- No new tier is qualified: the 25,000-ordnance Large tier has never been reached (§3), and
  raising `VF_REQUIRE_ORDNANCE` to make it real is an owner decision.
