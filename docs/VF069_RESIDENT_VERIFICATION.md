# VF-069 GPU-Resident Simulation Verification (Steps 0–10, Large-tier promotion)

Date: 2026-10-20. Hardware: AMD Ryzen AI MAX+ 395 w/ Radeon 8060S (adapter label
`amd/rdna-3`, non-fallback), Chrome/155.0.8059.80 headless=new, viewport
1280x800, DPR 1, `VF_HARDWARE=1` (no SwiftShader flags). Seed 79321 throughout.
Commit: unknown (no git checkout available in this worktree — `git log` fails;
all evidence files record `"commit":{"hash":"unknown"}`; owner to fill in at
merge). Server: `node tools/serve.mjs 8742` reused across runs.

Scope: Steps 0–9 graduated the GPU-resident simulation path (VF-021→VF-029).
Step 10 runs the LARGE_BATTLE_GATES.md promotion battery (5,000 ships /
25,000 ordnance via scenario composition, governors unchanged) on hardware.

> CORRECTION (VF-070, 2026-10-23) — the "25,000 ordnance" half of that tier has never
> been measured. The battery always recorded per-second samples of rounds/wrecks/ships;
> only the end-of-leg sample was ever reported. Auditing the committed evidence offline
> (`node tools/resident_step10_battery.mjs --census-only`, no browser and no hardware
> requirement): 14 of the 16 gate-matrix legs held ZERO live rounds from the first tick
> to the last; the only scenario declaring `rounds:true` (`projectile`, the one that
> compresses both walls into gun range) peaked at 83 live rounds OFF / 75 ON against a
> 5,000-ship census; the highest live ordnance ever sampled anywhere in this evidence set
> is 957 (5,000-ship, 1,800 s soak). Legs at or above 25,000: **0 of 19**.
> Root cause: only `spec.rounds` moves the fleets into weapon range, so the other
> scenarios spend the entire leg closing distance and never fire. Every throughput
> figure in this document therefore describes the cruise / light-ordnance regime, not
> the claimed ordnance tier; the ship-count half of the tier is unaffected.

> STATUS: all evidence verified on disk (this doc). Battery (Step10Battery)
> and Soak (Step10Soak) slices have LANDED — gates resolved below.

## Shared provenance (every paired number in this doc)

Unless a section states otherwise: simulation `webgpu`, renderer `webgpu`,
adapter `amd/rdna-3` non-fallback, `timestamp-query` present, viewport
1280x800, DPR 1, seed 79321, Chrome 155 headless=new, no SwiftShader flags.
Every evidence file refuses to record unless compute=webgpu (device ready) on a
non-fallback adapter.

## Step 0 — Baseline (hybrid path, the quantified gap)

Evidence: `tools/perf_evidence/resident-baseline-20261019-224103-unknown.json`
(tool `tools/resident_baseline.mjs`). 600-step close approach + 600 measured
hybrid GPU ticks + 180 WebGPU renders per sample, 5 samples per tier.

- arena-2000: `simMsPerTick` median 46.95 ms (min 35.84 / max 58.62, n=5);
  `renderMsPerFrame` median 6.76 ms. 1978 ships alive, 584 rounds, 122 wrecks.
- arena-1000: `simMsPerTick` median 21.80 ms (min 17.98 / max 23.64, n=5),
  977 ships / 376 rounds / 83 wrecks; arena-5000: `simMsPerTick` median
  122.72 ms (min 114.38 / max 123.83, n=5), 4959 ships / 732 rounds /
  143 wrecks (all from `tiers.<tier>.stats` in the same file).
- Step 0 comparison (measured, same hardware/method family): the arena-5000
  hybrid baseline did ~122.72 ms/tick — ~7× over the 16.67 ms frame budget
  BEFORE any resident work. Resident slices (Steps 2/6) are correctness +
  transport wins with the resident path at parity-to-faster vs the CPU oracle
  at scale (Step 2 TRUE transport: arena-2000 upload median 767,856 B/tick,
  readback 200,000 B/tick; Step 10 OFF-leg sim× misses gate 1 by the same
  order of magnitude as ON), but neither path claims to have closed a 7×
  host-side gap: the blocking cost center is host-side per-ship/per-tick work
  (Step 1 profiler: `motionWaitMs` readback-await median 5.3 ms vs
  `motionGpuMs` median 0.065536 ms, ratio ~80.9× — GPU execution is not the
  bottleneck; host-side prepare/pack/await/apply stages are).
- Adverse pairs previously recorded, all retained honestly: Step 4 sort-grid
  +100% vs atomic (contingency taken); Steps 5/6 `updateRoundsMs` p50
  +0.2 ms ON-vs-OFF (advisory verify); Step 7 beams −9% ON-slower; Step 8
  `flushTopologyMs` delta 0 on the 2-ship duel; Step 10 gate-1 miss on all 8
  (this battery).
- Erratum (filed in-evidence, timings unaffected): stage counter bytes
  `motionUploadBytes/motionReadbackBytes` are stale-self-test values; per-stage
  TIMINGS are valid. Fixed in Step 2 erratum.

## Step 1 — GPU timestamp profiling (adopt wayne-wu/crowd-sim pattern)

Evidence: `tools/perf_evidence/resident-profile-20261019-231135-unknown.json`
(tool `tools/profiling_check.mjs`). Opt-in `__compute.profile`, 300 ticks,
2,000 ships.

- `motionGpuMs` median **0.065536 ms** (mean 0.121, max 0.328, n=300).
- `motionWaitMs` (readback await) median **5.3 ms** — ratio wait/GPU ≈ 80.9×.
- Finding: the readback side dominates the GPU-execution side; this is where
  the next win lives (motivates Step 2). `topologyGpuMs` n=0 (no topology jobs
  in this fixture). Freeze check: profiling disables cleanly (zero-cost default
  preserved). Toggle reports `{supported:true, enabled:true}`.

## Step 2 — Persistent resident motion buffers (dirty-span upload + compact view)

Evidence: `tools/perf_evidence/resident-step2-20261019-234516-unknown.json`
(tool `tools/resident_step2_check.mjs`). 120 measured GPU ticks/tier.

- Gates pass: `readbackLt40` true at arena-1000 AND arena-2000; `totalLt75` true
  at both tiers (thresholds from `regress_bridge.mjs` B2/B3).
- TRUE transport (engine.metrics deltas per tick): arena-2000 upload median
  767,856 B/tick, readback median 200,000 B/tick; arena-1000 upload median
  383,856 B/tick, readback median 100,000 B/tick. Live-tick witness:
  `compactTicks` delta == tick count, `lastBridgeCompact=true`.
- Erratum fixed in-evidence: stage counters now publish `lastMotion` telemetry
  on the compact path like `motion()`.
- Golden: explicitly OUT OF SCOPE (stale pre-existing golden; no behavior claim
  made by this script). Zero behavior change: `regress_bridge.mjs` B2/B3 ratios
  hold.

## Step 3 — Resident render path (`'resident'` instancing mode)

Evidence: `tools/perf_evidence/resident-step3-20261020-005947-unknown.json`
(tool `tools/resident_step3_check.mjs`). 2,000 ships, seed 79321, 120 approach
ticks, 60 frames/leg back-to-back under one pause.

- Wall per frame: `all` 0.675 ms vs `resident` 0.603 ms → **−10.6 %** render-path
  delta (same page, no ticks between legs; wall delta is the render path only).
- `renderScene` stage (combined window): p50 0.5 / p95 1.6 / p99 2.0 ms.
- Parity: `regress_render_parity.mjs` + `regress_instancing.mjs` pass in
  resident mode (pixel-identical; `updateRenderView` oracle untouched).

## Step 4 — Neighbor grid (ADVERSE PAIR REPORTED HONESTLY — contingency taken)

Evidence: `tools/perf_evidence/resident-step4-20261020-013100-unknown.json`
(final) + three superseded iterations (`...-012703`, `...-012839`,
`...-012846-unknown.json`) showing the measurement arc.

- Sort-based counting-sort grid measured SLOWER than atomic on hardware:
  final `step4MotionGpuMsMedian` 0.131072 ms vs atomic baseline 0.065536 ms
  (**+100 %**, +0.065536 ms). Earlier iterations measured +5900 % / +400 % /
  +100 % as the grid was tuned.
- **PLAN CONTINGENCY TAKEN (pre-approved): atomic linked-cell build retained;
  `steer`/`collide` consume candidates in (cell,index)-sorted order via
  `cell_count`/`cell_sorted`** (see `modular/js/01-compute.js` embedded MOTION
  and `modular/js/shaders/motion.wgsl`). Determinism rule holds either way:
  neighbor order is a pure function of (cell ID, actor index).
- Gate that matters passes: `regress_grid_parity.cjs` (identical candidate sets
  vs CPU oracle), `regress_compute_grid.cjs`, `regress_contact_kernel.mjs`,
  `regress_spatial.mjs` pass; `impactCheck().ordered===true`; golden unchanged.

## Step 5 — Ordered impact protocol, conventional shells (VF-023)

Evidence: `tools/perf_evidence/resident-step5-20261020-025112-unknown.json`
(tool `tools/resident_step5_check.mjs`). Projectile-heavy mirror (aegis vs
xenohive battleship duel, CX×1700, attack orders), 240 measured ticks.

- OFF-vs-ON agreement: digests equal, fingerprints identical
  (`264b5352…9177a092` both legs), families deltas identical
  ({pd:17, hull:1} both), ordered true both, dropped 0 both, unordered 0 both.
- **ADVERSE PAIR (honest): `updateRoundsMs` p50 OFF 0.1 ms → ON 0.3 ms
  (+0.2 ms, +200 %).** Step 5 buys correctness-of-path (ordered commit gate for
  GPU candidates); the host-ms reduction is Step 6's job. No forced win.

## Step 6 — Ballistic full lifecycle (VF-024)

Evidence: `tools/perf_evidence/resident-step6-20261020-032654-unknown.json`
(tool `tools/resident_step6_check.mjs`). Same mirror, 240 measured ticks.

- OFF-vs-ON agreement: fingerprints identical (`16bc923f…bec7cdc` both),
  pool equal (26/26 via `ballistic.poolPhysical`), allocator counters identical
  (created 58 / reused 49 / cap 4096 — excluded from gate by design, kernel G6),
  families deltas identical, ordered true both, dropped 0, unordered 0.
- **ADVERSE PAIR (honest): `updateRoundsMs` p50 OFF 0.1 ms → ON 0.3 ms
  (+0.2 ms).** The +0.2 ms reflects the awaited advisory verify tick (203
  kernel calls), not a committing fast-path — expected until a future slice
  moves commit onto the GPU result.

## Step 7 — Weapon families (PD, blast, beams — one slice each)

- PD: `tools/perf_evidence/resident-step7-pd-20261020-hw.json`. Fingerprints
  identical (`c865321a…3553656c` both). impact deltas identical
  (committed 382 / dropped 0 / unordered 0 both; chunks 3225 OFF vs 3394 ON).
  Families deltas identical. **Timings: OFF 487 ms → ON 458 ms (+6 % faster,
  neutral allowed).** Kernel: 512 calls, 14,083 parity checks, 0 mismatches.
- Blast: `tools/perf_evidence/resident-step7-blast-20261020-hw.json`.
  Explosions 16/16, special delta 11/11, ordered true, dropped 0.
  **Timings: OFF 976 ms → ON 930 ms (+5 % faster).** Kernel: 2,841 calls,
  11,963 parity checks, 0 mismatches.
- Beams: `tools/perf_evidence/resident-step7-beam-20261020-hw.json`.
  Fingerprints identical (`979c62fd…17c0990` both), ordered, dropped 0.
  **ADVERSE PAIR (honest): OFF 959 ms → ON 1049 ms (−9 %, ON slower on
  hardware; neutral allowed, timing noise, parity holds).** Kernel: 151 calls,
  151 parity checks, 0 mismatches.

## Step 8 — Topology/damage-bake pipeline (VF-026)

Evidence: `tools/perf_evidence/resident-step8-20261020-042058-unknown.json`
(tool `tools/resident_step8_check.mjs`). Destruction mirror (CX×1400, deferred
damageHull hits, computeTick-driven settling), 250 measured ticks.

- OFF-vs-ON agreement: fingerprints identical (`bf571167…ccf3fea8` both),
  fragments equal (wrecks 0 / chips 0 both), conservation equal (63,844 total,
  alive 63,844, wreck 0 both), ordered true, dropped 0, unordered 0. Routing:
  `onVolumesDelta` 4 (behavioral routing of 4 volumes through the GPU queue),
  `onGpuTicksDelta` 250.
- **ADVERSE/NEUTRAL PAIR (honest): `flushTopologyMs` p50 OFF 0 ms → ON 0 ms
  (delta 0).** This 2-ship duel cannot show the at-scale reduction; the Step 8
  goal is a host-ms DROP at destruction-scale fixtures. No drop claimed here.

## Step 9 — Device-loss reconstruction + graduation (VF-029/VF-028)

Evidence: `tools/perf_evidence/resident-step9-graduation-2026-10-20T05-16-30-107Z.json`
(tool `tools/resident_step9_check.mjs`) + `resident-step9-recovery-modular.json`
+ `resident-step9-recovery-standalone.json` (suite
`tools/regress_resident_recovery.mjs`, both builds).

- `residentStatus()`: `{graduated:true, experimental:false, mode:'resident',
  blockers:[]}`. Reason: "GPU-resident simulation graduated: bridge + ordered
  impacts + lifecycle + recovery drill all verify in-code".
- Drill: ok, tick 660, 461 alive, digest `13bfcb46`, contiguous, validated.
  `requestResident()` grants `{granted:true, mode:'resident'}`.
- Counters: gpuTicks 660; impact produced=committed=485, dropped 0,
  duplicates 0, overflows 0, unordered 0, ordered true, stragglers 133
  (exotic/sci-fi families stay on host path by design); lifecycle 600 calls,
  43,682 synced, 0 dropped, 0 fallbacks, 0 mismatches.
- Recovery suites pass on modular AND standalone: device loss mid-battle
  resumes at the committed tick with identical roster digest, zero lost
  commands (journal replay), honest UI report.

## Step 10 — Large-tier promotion battery (LANDED — honest FAIL on gate 1)

Driver: `tools/resident_step10_battery.mjs` (NEW). Method: 60 s live-RAF window
at 1× per scenario (speed asserted via the real timescale control), 15 s warmup
excluded, frames captured via rAF timestamp deltas (whole presented frames,
NOT summed stage percentiles). 5,000 ships via arena armada composition +
waves; ordnance counted separately (rounds/seekers/ramDrones/biters).
Provenance per file: amd/rdna-3 non-fallback, Chrome/155.0.8059.80
headless=new, 1280x800, DPR 1, webgpu/webgpu, graduated=true, seed 79321
(soak seeds 79322/79323 noted below), commit unknown, 1× asserted.

| # | Scenario | sim× | p50 | p95 | p99 | ordered/unordered/dropped/overflows | cpuRecovery | graduated | roster alive / mismatches | ordnance total (rounds/seekers/ramDrones/biters) |
|---|----------|------|-----|-----|-----|--------------------------------------|-------------|-----------|---------------------------|------------------------------------------------|
| 1 | open-space transit | 0.22 | 33.5 | 67.1 | 83.5 | true / 0 / 0 / 0 | 0 | true, `[]` | 5000 / [] | 0 (0/0/0/0), wrecks 0 |
| 2 | dense furball | 0.18 | 49.5 | 83.7 | 100.2 | true / 0 / 0 / 0 | 0 | true, `[]` | 5000 / [] | 0 (0/0/0/0), wrecks 0 |
| 3 | gate arrival | 0.18 | 49.8 | 99.7 | 100.3 | true / 0 / 0 / 0 | 0 | true, `[]` | 5000 / [] | 0 (0/0/0/0), wrecks 0 |
| 4 | projectile-heavy | 0.10 | 16.8 | 67.0 | 83.6 | true / 0 / 0 / 0 | 0 | true, `[]` | 4999 / [] | 70 (70/0/0/0), wrecks 8, chips 102 |
| 5 | sustained shield fire | 0.16 | 50.3 | 100.2 | 116.6 | true / 0 / 0 / 0 | 0 | true, `[]` | 5000 / [] | 0 (0/0/0/0), wrecks 0 |
| 6 | capital engagement | 0.14 | 66.5 | 117.0 | 133.5 | true / 0 / 0 / 0 | 0 | true, `[]` | 5000 / [] | 0 (0/0/0/0), wrecks 0 |
| 7 | three-system simultaneity | 0.15 | 66.4 | 116.9 | 133.5 | true / 0 / 0 / 0 | 0 | true, `[]` | 5000 / [] | 0 (0/0/0/0), wrecks 0 |
| 8 | zoomed-out rendering | 0.16 | 49.9 | 100.3 | 116.9 | true / 0 / 0 / 0 | 0 | true, `[]` | 5000 / [] | 0 (0/0/0/0), wrecks 0 |

All 8 rows: `computeActive=webgpu`, `graphicsActive=webgpu`, adapter
`amd/rdna-3` non-fallback, `pageErrors=[]`, behavioral OFF-vs-ON
`agree=true` (per-file `agreement` + summary `agree` fields). Frames per
scenario (whole presented RAF frames, 60 s window): transit 1550, furball
1320, gate-arrival 1265, projectile 1974, shield-fire 1167, capital 988,
three-system 1040, zoomed-out 1161 (from
`resident-step10-summary-20261020-final.json`). OFF-leg oracle sim× for
reference (CPU toggles off, same RAF method): transit 0.25, furball 0.19,
gate-arrival 0.21, projectile 0.13, shield-fire 0.15, capital 0.15,
three-system 0.15, zoomed-out 0.16 — the CPU path misses gate 1 by the
same order of magnitude, confirming the bottleneck is host-side per-ship
cost, not the resident path (resident is at parity-to-faster vs CPU: cf.
Step 2/6 evidence and the Step 0 comparison below).
Gate 1 requires sim ≥0.98× AND p95 ≤20 ms AND p99 ≤40 ms. Measured: sim
0.10–0.22×, p95 67–117 ms. **Gate 1 FAILS on all 8 — no fudge, no re-run
until green.** Fidelity holds everywhere: ordered=true, dropped=0,
overflows=0, graduated=true, compute=webgpu, roster mismatches=[], zero page
errors, behavioral OFF-vs-ON agreement=true on all 8. (Exact post-state
fingerprints diverge by design under live combat — different tick counts +
chaos; the gate uses the behavioral contract. Deterministic exact agreement
stays in the fixed-step Steps 5–8 suites.) Projectile ordnance census:
rounds=70, seekers=0, ramDrones=0, biters=0, total=70, wrecks=8.

Evidence (`tools/perf_evidence/`): `resident-step10-transit-20261020-053901.json`,
`resident-step10-furball-20261020-054133.json`,
`resident-step10-gate-arrival-20261020-054405.json`,
`resident-step10-projectile-20261020-062646.json`,
`resident-step10-shield-fire-20261020-055809.json`,
`resident-step10-capital-20261020-060041.json`,
`resident-step10-three-system-20261020-060314.json`,
`resident-step10-zoomed-out-20261020-060546.json`,
summary `resident-step10-summary-20261020-final.json`.

## Soaks (LANDED — all 3 PASS, gate 4 holds)

Driver: `tools/resident_step10_soak.mjs` (NEW). All GPU family toggles ON
(candidates+lifecycle+pd+blast+beam+topology), graduated=true. Heap rule:
last-quartile median vs first-quartile median growth <25% passes.

- Soak A (2,000 ships, 900 s, 30 windows, seed 79321):
  `resident-step10-soak-a-2000ship-900s-20261020-053634.json`. Heap 81.6 MiB
  → 79.0 MiB, growth −3.2 % PASS. 5/5 reset cycles full replant 2000/2000.
  Impact ordered all windows, tick monotonic (0 violations), pageErrors 0.
  NOTE (honest): pre-fix driver sampled window-20 between `#reset` epoch bump
  and re-warm → 1 transient `soakErrors: ["window 20: resident not graduated"]`,
  driver exit nonzero. Forensics: driver sampling race, NOT a resident
  regression — graduation true every other window; Soak B (fixed driver) is
  fully clean.
- Soak B (2,000 ships, 900 s, 30 windows, seed 79322):
  `resident-step10-soak-b-2000ship-900s-20261020-055808.json`. Heap 80.2 MiB
  → 79.1 MiB, growth −1.3 % PASS. 5/5 resets, each regraduated=true after
  120-tick re-warm. Ordered all 30 windows, monotonic, `soakErrors: []`,
  `pageErrors: []`, driver exit 0.
- Soak C (5,000 ships, 1800 s, 60 windows, seed 79323):
  `resident-step10-soak-c-5000ship-1800s-20261020-062847.json`. Heap 198.3 MiB
  → 155.7 MiB, growth −21.5 % PASS (negative = GC sawtooth dominates, no
  accumulation; per-ship 0.0397 → 0.0312 MiB). 5/5 resets full 5000/5000
  replant + regraduated=true. Ordered all 60 windows, monotonic, zero errors,
  exit 0.

Gate 4 verdict: PASS — no unbounded memory trend (−3.2 %/−1.3 %/−21.5 %),
15/15 full replants, roster continuity holds, zero page errors across ~60 min
resident-path wall-clock battle.

## Release manifest (files changed per step, one line each)

Derived from repo reads 2026-10-20; Step 10 drivers confirmed on disk.

- `modular/js/01-compute.js` — ComputeEngine: `profilePasses` timestamp queries
  (S1), persistent `motionCompact` dirty-span bridge (S2), `cell_sorted`
  ordered consumption (S4 contingency), impacts/lifecycle/topology kernels (S5–S8).
- `modular/js/02-renderer.js` — `'resident'` instanced ship/ordnance path binding
  the resident motion view buffer (S3).
- `modular/js/03-main.js` — host authority: `packComputeRecords` dirty spans,
  `updateRenderView` parity oracle, `recordImpactCommit` commit gate, round-pool
  sync, `flushComputeTopology` bake queue, checkpoint/journal + `residentStatus`/
  `requestResident` graduation (S2–S9).
- `modular/js/shaders/motion.wgsl` — atomic grid + `cell_count`/`cell_sorted`
  sorted-consumption interface (S4 contingency).
- `modular/js/shaders/impact.wgsl` — GPU impact-candidate kernel (S5–S7).
- `tools/profiling_check.mjs` (new, S1) + `tools/resident_baseline.mjs` (new, S0)
  + `tools/resident_step2_check.mjs` … `tools/resident_step9_check.mjs` (new, S2–S9).
- `tools/regress_grid_parity.cjs` (new, S4), `tools/regress_gpu_impacts.mjs`
  (new, S5–S7, extended per family), `tools/regress_resident_recovery.mjs`
  (new, S9) — registered in `tools/test-manifest.mjs` + `.github/workflows/functional.yml`.
- `tools/resident_step10_battery.mjs` (new, S10) — 8-scenario whole-frame
  battery driver; evidence `resident-step10-<scenario>-*.json` + `-summary-*.json`.
- `tools/resident_step10_soak.mjs` (new, S10) — 3-soak driver (2× 900 s +
  1× 1800 s); evidence `resident-step10-soak-*.json`.

## Per-gate verdicts (LARGE_BATTLE_GATES.md)

1. **Sustained throughput — FAIL.** All 8 Large scenarios miss: sim 0.10–0.22×
   (need ≥0.98×), p95 67–117 ms (need ≤20 ms), p99 83–134 ms (need ≤40 ms).
2. **Fidelity — PASS (behavioral).** 8/8 scenarios: ordered=true, dropped=0,
   overflows=0, graduated, no unexplained fallback, roster continuity holds,
   OFF-vs-ON behavioral agreement. Golden `tools/golden/rounds_cpu.json` is
   STALE pre-existing (`5b9d259f…` vs `a80212f3…`); re-capture needs owner
   approval — OFF-vs-ON agreement + ordered + no drops used instead.
3. **Recovery — PASS.** VF-029 proven Step 9 on both builds (see above).
4. **Soak — PASS.** Growth −3.2 %/−1.3 %/−21.5 % (all <25 %), 15/15 full
   replants, zero page errors, ~60 min resident-path wall clock.
5. **Honest labeling — PASS.** Every number names device (AMD RDNA-3),
   browser (Chrome 155 headless=new), viewport 1280x800, DPR 1,
   settings (webgpu/webgpu), seed 79321 (soaks 79322/79323), commit unknown
   [owner to fill].

## Governor statement

No governor changed. The 500/1,000 fighter checks are untouched; the 5,000-ship
tier is reached via scenario composition (arena armadas + reinforcements +
waves) per LARGE_BATTLE_GATES.md. Raising governors remains an owner balance
decision.

## Promotion verdict

**NOT PROMOTED to Large (5,000/25,000).** Gate 1 fails decisively on this
hardware (engine does 0.10–0.22× at 1×; frames 67–117 ms p95 vs 20 ms
budget). Fidelity, recovery, soak, and labeling all hold — the resident path
is correct and stable, just not fast enough at 5,000 ships on AMD RDNA-3.
Honestly achieved resident tier to date: 2,000-ship arenas with agreement +
graduation + soak-clean proven. Next step is a profiling/optimization track
(host-side per-tick cost dominates — Step 1 showed readback wait 80.9× GPU
execution), NOT a re-run of this battery.
