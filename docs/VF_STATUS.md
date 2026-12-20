# Voidfront current status

Updated 2026-12-19. This is the current navigation/index document. Source
capabilities below are verified against the present modules; completed test
results belong to the pinned verification reports, not this overview.

## Update 2026-12-19 — MIT license

The project now uses the standard MIT License in root `LICENSE` (Copyright (c)
2026 Salvatore Pistorio). `LICENSE_DEFERRED.md` is removed and package metadata,
notices and release/status docs are updated.

## Update 2026-12-19 — living motion polish

Fleet Warfare now uses a deterministic draw-only motion layer: pulsing
projectiles with additive nose glints, flickering multi-layer engine plumes,
twinkling stars and occasional shooting stars, plus lighter feed/tip/button
motion in the UI. It is disabled when reduced motion is requested or
`VFCinematicEngine.motionFx` is false, and legacy/historical pixel paths remain
unchanged when disabled.

## Update 2026-12-19 — hardening and test unification

CI now delegates to the shared manifest runner (`tools/run_tests.mjs`); all
239 regression suites are classified (225 wired, 14 explicit manual). The
modular page carries a CSP meta policy, the monolith build injects per-script
hashes, Electron rejects unexpected permission requests, and the launcher
validates its inputs and outputs. The Rust toolchain is pinned and the contact
semantics kernel tests are wired. The local core profile passes all 90 steps.
Engine Canvas-handoff pixel checks fail identically on the unmodified baseline
under Chrome 159 software WebGPU (environment drift, owner triage), and the
engine-oracle camera-zoom check is intermittently flaky across identical runs.

## Update 2026-11-26 — VF-095 and VF-087–VF-094

VF-087 through VF-094 are merged: publication research, optional asset and
projectile-visual presentation channels, prepared propulsion, an ordered
spatial core extraction and a native headless host. They are opt-in and claim
no speedup (timing calibrations failed; structural/ownership checks passed).
See their dated verification documents and [VF-095](VF095_GRAND_ARMADA.md).

The next qualification target is **30 FPS presented** (p95 frame interval
<=33.333 ms) with **60 committed simulation ticks/s** at 30× on the reference
Core i5-1135G7 / Iris Xe / 16 GB laptop; 60 FPS is the stretch goal. VF-095
cloud software pairs moved Grand Armada committed ticks/s from 7.04 to 11.51
in the opening 10 s, still short of real time; hardware remains unqualified.

**Current update: Fleet Warfare.** Fresh format-3 battles use a canonical
headless simulation in a dedicated Blob worker, ordered material damage,
disconnect-only breakup, shared expansion tuning and coordinated autonomous
fleets. Stances, current decisions and equipment condition are exposed in the
existing battle setup and Systems inspector. The portable standalone includes
the worker and WASM and retains a main-thread execution fallback. Saved formats
1 and 2 retain their original rules. See [Fleet Warfare](FLEET_WARFARE.md) and
its [verification record](FLEET_WARFARE_VERIFICATION.md), and [Living Fleets](LIVING_FLEETS.md) for the
preceding foundation.

The current viewing baseline is **slow naval time at 1× and cinematic combat
at 30×**. Mission clock, speed reporting, interpolation, worker and main host
share that scale. Heavier acceleration/turning, stable firing stations and
concentrated paid salvos replace the preview's floaty motion and constant fire.
Projectile caliber mass replaces damage-derived hull kickback.

The current bundle also fixes Custom battle rejecting expansion settings and
fixed barrel artwork appearing beneath live turrets. Actual desktop/mobile
launches, reusable presets and both distributions are covered in the
[bug-fix verification](VF073_BATTLE_FIXES.md).

The [VF-075 engine continuation](VF075_ENGINE_CONTINUATION.md) adds typed worker
orchestration, explicit core/host lifetime, settled RPC failures, acknowledged
tick queries and corrected in-place equipment-health publication. All 26 engine
suites pass; experimental snapshot paths remain opt-in. The numerical kernel,
Rapier representation, combat outcomes and historical goldens are preserved.
Full-overhaul and hardware performance gates remain open; the release record
separates completed checks, rejected timing attempts and measured limits.

The [recent engine milestones](VF086_VIEW_PROGRAMS.md) add strict numeric
subsystem ports, actual browser/V8 provenance, bounded default snapshot storage
and inspector request ownership. Default publication retains 12 MiB less worker
backing storage in its paired workload. The separate optional presentation
program experiment retains 1.665–1.955 MiB less main-thread heap against the
generic packed-view control. These savings are scoped to different comparisons
and are not added together. CPU timings fail calibration; the new decoder stays
opt-in and the compatibility-graph consumer migration remains incomplete.

The 1,024 ships at real-time 60 Hz / 60 FPS reference-laptop goal remains
**unqualified**. Cloud software measurements exceed the simulation budget and
cannot qualify an i5-1135G7 / Iris Xe / 16 GB laptop. Rendering completed states
smoothly while simulation falls behind does not satisfy that goal.

**VF069 source: GPU-resident simulation implemented; measured on real hardware;
Large tier NOT promoted.**
Steps 0-10 ran on an actual adapter (`amd/rdna-3`, non-fallback, Chrome 155
headless with `VF_HARDWARE=1`) instead of SwiftShader.
[VF-069 verification](VF069_RESIDENT_VERIFICATION.md) records the outcome
plainly: the Large-tier battery (5,000 ships / 25,000 ordnance) misses Gate 1 on
all eight scenarios (Gate 1 needs sim >=0.98x, p95 <=20 ms, p99 <=40 ms;
measured sim 0.10-0.22x and p95 67-117 ms), so it is **NOT PROMOTED to Large**.
It also corrects the older claim that no hardware-GPU numbers exist at all: they
exist for this one machine class, and for nothing wider.

**Hull broadphase whole-cell skip (2026-10-23).**
`Grid.nearHull` answered ~1,600 queries/tick by opening every cell in a box padded to
the largest hull in the world and then rejecting 99.5% of what it found. Each bucket now
carries `maxHull` — maintained by `build` and `insert`, the only two write paths — so a
cell whose nearest possible distance still exceeds `maxHull*1.25 + reach` is dropped
unopened. Whole cells are discarded rather than re-sorted, so the candidate enumeration
order that `updateRounds`' strict `t < best` comparison turns into a hit is preserved by
construction, and that claim is now measured instead of argued. The order pin
(`tools/golden/broadphase_order.json`, `tools/regress_broadphase_order.mjs`) was captured
from **unmodified code first**: 1,059,196 queries, 10,383 of them order-decisive. A
separate probe then compared skip-rule and shipped candidate lists element-by-element on
433,372 queries — zero mismatches — and after the edit every digest and every counter
matched, as did the `rounds_cpu`, `rounds_seekers` and `rounds_ricochet` goldens.
Measured at 1,000 ships with the rotating single-page rig — one page alive per measurement,
arms alternating, 20 replicates plus an identical-build control: `nearHull` self time
**−38.3% median, improved in 20/20 replicates** (−37.5% control-corrected), total tick
**≈0.27 ms/tick** of a ~11–14.5 ms tick (17/20 replicates), hull inspections per tick −90.2%.
An earlier version of this entry quoted `nearHull` 1.607 → 1.017 ms/tick and a −2.15 ms/tick tick
total; that pair came from a rig with both arms alive in one browser, whose own null control
reported −2.243 ms/tick on identical code. The percentage survived re-measurement, the tick total
did not. What is left of the old 2.0 ms is the cell
walk (~23k probes/tick, mostly `Map.get`), not the per-hull tests. New step
`broadphase-order` is part of `projectile`, therefore of `compatibility`. Monolith
regenerated `b45569f5…` → `ef90404e…` with the manifest refreshed. Evidence:
`perf_evidence/broadphase-hull-cell-skip-20261023.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

**Projectile golden gates repaired (2026-10-23).**
The net was not merely stale. The committed pin `a80212f390…` matched *neither*
the pinned vf048 build (`45faa3f3cd…`, today's tool run against a `git archive` of
`8269b4a2`) nor the candidate (`1f978df0ef…`), and five wing counters had been
pinned at zero for hundreds of commits. Those zeros are the shipped rule set, not
decay: interceptor seekers exist only on non-blaster human fighters, and the
arsenal refit re-arms `cannon` as `burstCannon`, which carries `ricochet:false` —
so the default scenario structurally could not fire either subsystem it claimed to
cover. `tools/golden_rounds.mjs` now runs rule-set **variants** (`default`,
`seekers`, `ricochet`) with **coverage floors** enforced in every mode including
capture; `--capture` refuses to write a baseline unless two runs agree; and the
wing payload records `seekerLaunches`/`dronesLaunched`, so a zero now means "never
fired" instead of "fired and missed". Four goldens are pinned, including
`rounds_cpu_vf048.json`, which lets `historical-golden` audit the build it names.
`regress_rounds` pins the shipped zeros in C2 and covers both subsystems in the new
C4/C5 runs; with `regress_pool` and `regress_impact` they form the new `projectile`
profile — 6 steps, passed, and part of `compatibility`. Ram-drone launches stay
uncovered: `dronesLaunched` is 0 in every variant because no scenario enables that
sandbox option. Evidence: `perf_evidence/golden-drift-20261023.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

**Projectile cost attribution (2026-10-23).**
An external review ranked projectile work with hull-angle trigonometry reuse
first, explosion scans next and spatial-index replacement last. Measurement
inverts that order. At 1,000 ships all of `traceHullWide` is 0.083 ms/tick and
`rayShield`, `detonate` and `emitFragments` never register on the sampling
profiler, while `Grid.nearHull` costs 2.0 ms/tick and answers 1,328 queries/tick
that inspect 52,464 hulls to return 274 candidates: a 0.5% accept rate, because
every query radius is padded by `MAX_R*1.3`, the largest hull in the world.
Rewriting `Math.hypot` as `sqrt(x*x+y*y)` is worth 12 microseconds per tick, not
milliseconds. No physics was changed on the strength of this note; counters and
matched runs are in
`perf_evidence/projectile-attribution-20261023.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
That audit also found the projectile regression net broken — `historical-golden`
red at committed `HEAD`, and `regress_rounds`/`regress_pool`/`regress_impact`
failing while belonging to no manifest profile. The entry above records the repair,
so a projectile performance change can be held against a gate that actually runs.

**Projectile attribution, corrected (2026-10-23).**
The same audit's largest line — `updateRounds` "inline loop body 3.400 ms/tick" —
was a function-granularity residual, not inline code. Line-level profiling
(`tools/profile_lines.mjs`) puts `updateRounds` at **1.07–1.15 ms/tick self against
3.26–3.35 ms/tick inclusive** at ~1,600 rounds: most of what had been grouped under
it was already in named callees. The hottest line the profiler named, the round-pool
compaction pass at `03-main.js:3591` (0.156–0.178 ms/tick), was then priced directly
by repeating provably idempotent work: after the real pass every entry has `_gone`
falsy, so extra passes can only copy elements onto the indices they already occupy,
`rounds_cpu` still reproduces golden `1f978df0ef…`, and the arms differ only by
`?dup=N`. Twelve extra passes cost +0.288 ms/tick and 48 cost +0.766, i.e.
**≈0.016 ms/tick per pass — ~10 ns per round**, roughly **11× less than attributed**.
Per-line positions are smeared by inlining, so line numbers are hints about regions
and must not drive restructuring; nothing in `modular/` was changed on the strength
of this note. Two code facts did survive: the intercepted-round pass (`:3589`) cannot
be folded into the loop above it, because `_intercepted` is set from other rounds'
hit resolution (`:6642`, `:6838`) including already-visited rounds.
The measurement method changed too, and it matters more than any single number:
**two candidate pages must never be alive in one browser while being compared.** An
identical-build control measured that way reported −2.243 ms/tick and −14.8%, and the
bias followed the page rather than the measurement slot, so position balancing could
not cancel it. `tools/ab_rotate.mjs` replaces that method — one page alive per
measurement, alternating arms, an in-page CPU calibration that marks a run unusable
when the box is busy, and incremental writes — and is now the only rig on this host
whose wall-clock numbers are quoted. Evidence:
`perf_evidence/projectile-line-attribution-20261023.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

**Presentation motion time base (2026-10-23).**
Wrecks, debris chips and particles now draw at the same interpolated instant as
hulls instead of up to one tick ahead of them, and camera shake follows
simulation time, so a paused battle stops wobbling and keeps the shake it had
pending. Interpolation only: no presented frame can show a position past the
newest committed tick. [Presentation motion time base](MOTION_PRESENTATION.md)
holds the contract, the per-class time bases, why ordnance deliberately stays on
the committed tick, and new hardware crossover numbers: real-time holds at 100
requested ships and is already lost by 150, while `renderScene` is 14-19% of
frame time. Two browser suites still fail exactly as before this change:
`open-space`, because `tools/regress_open_space.mjs` still calls the `__origins`
namespace VF-069 deleted, and `fighter_cinematics`, whose two capture-stability
checks produce byte-identical digests before and after. Clean `HEAD` fails four
suites; the two manifest-parity failures are repaired here.

**VF068 source: full armadas and carrier launches implemented; required software gates verified.**
Default open-space fleets warp in at opposite ends with a 6,400-unit clear
approach corridor. Manual warp reinforcements and continuous powered carrier
launches are available until completion. Both-build focused checks and exact
native/ordered-JavaScript arena continuation pass. See [arena guide](VF068_OPEN_SPACE_ARMADAS.md)
and [draft PR #8](https://github.com/SalvatoreP888/voidfront-private/pull/8).
All 163 required gates are verified through the complete release and archive
follow-up, including two actual 900-second, 2,000-ship endurance passes. The
[verification record](VF068_VERIFICATION.md) retains all failed attempts and
format-comparison corrections. GitHub's Windows job did not start because of
an account billing/spending-limit error. Release-wide hardware 60 FPS remains
unqualified; the measurements that do exist for one device class are linked
below and in [VF-069](VF069_RESIDENT_VERIFICATION.md).

**VF067 source: required software qualification complete; merged.**
The final `fa6f06e` runtime passes 157 required release suites, both actual
900-second 2,000-ship soaks and a 368-check source-matched CPU matrix. The
[VF067 verification](VF067_VERIFICATION.md) separates the historical Linux
audit failure, adverse timings, nonportable transient pixels and hardware limits.

**VF065 expansion status: required software qualification complete; merged.**
Source registers 25 factions and 218 stock designs. Core 55, smoke 73, compatibility
37 and release 143 required suites pass, with two actual 900-second soaks.
The [verification record](VF065_EXPANSION_VERIFICATION.md) separates the known
archived Linux golden failure, unavailable GPU checks, performance costs and
short balance diagnostics. Hardware 60 FPS and broader balancing remain pending.

## Implemented source capabilities

- The Grave Tide necromancer faction: eight reliquary hulls, the Requiem Lash
  wreck-raising rite with ghost puppets, Graveflare Mortar, Censer Tether and
  the passive Soulthief Bell, save-coded state and the Graveyard Rite studio
  showcase. See [GRAVE_TIDE](GRAVE_TIDE.md).
- VF068 adds full legal opening armadas, real saved warp arrivals, manual
  reinforcement placement and sustained powered carrier launches. Older arenas
  retain their original fleet, production and placement rules; explicit scenes
  retain the player's chosen composition.
- VF067 adds a compact open-space elimination map, closer capital firing stations,
  exact escort-query filtering and conservative spent-hull retirement/fading.
  Current archives preserve their marked rules; old battles can explicitly enable
  lifecycle cleanup. Required software qualification is complete. See
  [battle lifecycle](VF067_BATTLE_LIFECYCLE.md) for behavior and measured limits.
- V3 component fleets: 26 factions and 226 legal stock designs, original physical
  weapons, mounted thrusters and component/voxel damage. Existing archives retain
  their stored geometry/loadouts and versioned behavior.
- Five additional source fleets join the reviewed Frontier slice: Prismatic
  Synod, Obsidian Dominion, Free Worlds Coalition, Sporehost Communion and
  Assimilation Conclave. Their 40 authored hulls and 20 mounted systems bring
  the six-faction program to 48 ships and 24 signature systems. Each has its
  own local doctrine, actual carrier fighter and physical counterplay. See
  [V3 fleets](V3_FACTIONS.md) and [expansion design](VF065_EXPANSION_DESIGN.md).
- `sci-fi-v1` saves real decoy/drone identities, reactor disruption, infection,
  tethers, boarding, adaptive category memory and finite salvage/repair stores.
  Conversion preserves surviving geometry, damage, mass and ammunition.
  Older live saves gain none of these rules on load. The merged VF064 roster's
  20 identities and 178 physical blueprints are the preservation reference.
- Fleet Studio: empty custom factions with the full parts catalogue, roster
  variants/history, portable definitions, two-sided seeded scenes, rematches
  and repeatable ship trials with battle return checkpoints.
- Versioned procedural combat effects, mounted exhaust/maneuver jets, optional
  inertial maneuvering and a persistent editor FRONT arrow. See the
  [Fleet Studio guide](FLEET_STUDIO.md).
- New V3 fighters use 55% of their former physical dimensions, coherent
  mass/inertia, committed firing passes and local-only reactor failures.
  Small fighter death bursts replace oversized reactor blast chains. System
  warps have staged effects, fleet framing and preserved simulation speed.
  See [the sandbox spectacle guide](SANDBOX_SPECTACLE.md).
- The separately versioned `fighter-safety-v1` correction contains failing
  fighter magazines to their actual ammunition cells, including detached
  fighter wreck stores. This addresses dead-fighter cookoff salvos independently
  of the new factions; historical, bomber and capital behavior remain versioned.
  See [fighter ammunition containment](VF065_FIGHTER_COMBAT_FIX.md).
- Dramatic reactor/magazine failures, scram controls, physical safety parts,
  powered wreck hazards and nine original exotic weapons across three earlier
  factions. Five seeded showcases and causal trial timelines support testing
  layouts. See [the expansion guide](DRAMATIC_DESTRUCTION.md) and
  [VF-061 qualification](VF061_VERIFICATION.md).
- Shared `GpuContext` ownership, renderer atlas pinning/reclaim, extracted WGSL,
  compact 25-value motion readback and full-motion fallback/comparison.
- Pure command/snapshot contracts, full/compact SaveCodec, Battle workspace,
  IndexedDB slots, portable saves and Shipyard blueprints.
- Ordered JS/Float64 WebAssembly acceleration, physical impacts, campaign travel,
  production, versioned faction tactics/teamwork and read-only damage presentation.
- Input/modal routing and HUD frame-time measurement are separate modules; one
  authoritative world and the fixed tick/compatibility hooks remain in the host.
- Named core/smoke/compatibility/release test profiles reuse existing suites and
  pinned historical references, run browser jobs serially and retain source-bound
  evidence. See [README](../README.md#test).

The modular build and standalone artifact use the same ordered inputs. Current
source/module responsibilities are documented in [Architecture](ARCHITECTURE.md);
[Dependency audit](DEPENDENCY_AUDIT.md) covers the committed toolchain/runtime
inventory. Electron is an optional local desktop workflow; signing, distribution,
auto-update and hardware qualification remain separate work.

## Verification and promotion limits

- [VF-069 resident verification](VF069_RESIDENT_VERIFICATION.md): GPU-resident
  simulation measured on `amd/rdna-3` hardware, the Large-tier battery result
  and the promotion refusal that follows from it.
- [Presentation motion time base](MOTION_PRESENTATION.md): which instant a
  rendered frame draws, the per-class interpolation rule, shake on simulation
  time, and measured presentation cost on hardware.
- [VF-065 expansion verification](VF065_EXPANSION_VERIFICATION.md): implementation
  inventory, exact preservation baseline, completed required software profiles,
  both-build counterplay and two 900-second soaks, with complete decodable raw
  evidence. Historical/GPU and measured performance/balance limits remain explicit.
- [VF-065 fighter correction](VF065_FIGHTER_COMBAT_FIX.md): independently
  reproduced ammunition failure containment with both-build targeted evidence.
  The final-source release includes the independent fighter correction.
- [VF-064 Frontier slice](FRONTIER_DEFENSE_COMMAND.md): the merged first phase,
  eight hulls and four physical weapons; its pinned qualification remains in
  [VF064 verification](VF064_VERIFICATION.md).

- [VF-063 verification](VF063_VERIFICATION.md): compact fighter geometry,
  local reactor failures, conserved debris, committed passes and cinematic
  transfers, with both-build and published-save compatibility checks.
- [VF-065 next performance plan](VF065_NEXT_PERFORMANCE_PLAN.md): actual new-fleet
  stage costs, retained-scene overhead and physical-preserving profiling order,
  with explicit real-time simulation and hardware full-frame 60 FPS gates.
- [VF-062 performance plan](VF062_PERFORMANCE_PLAN.md): planned movement,
  targeting, contact and presentation work, with explicit hardware 60 FPS gates.
  These are future targets, not implemented or qualified gains.
- [VF-061 verification](VF061_VERIFICATION.md): staged destruction, exotic
  factions, physical weapon state and preserved legacy behavior. All 110
  required release gates passed; the known historical audit is separate.
  Measured software-host massive-battle performance remains below 60 FPS.
- [VF-060 verification](VF060_VERIFICATION.md): Fleet Studio and combat upgrade
  gates and qualification limits.
- [VF-059 verification](VF059_VERIFICATION.md): earlier review fixes and their
  source-specific regression coverage.
- [VF-058 verification](VF058_VERIFICATION.md): historical arsenal/source freeze,
  preserved archives, scale/sustained CPU/Canvas checks and qualification limits.
- [VF-057 verification](VF057_VERIFICATION.md): historical damage/teamwork and
  movement checks. Earlier per-item verification documents remain historical
  evidence tied to their stated source/harness freezes.
- [Fidelity](FIDELITY.md), [Performance](PERFORMANCE.md),
  [Alpha envelope](ALPHA_ENVELOPE.md) and
  [large-battle gates](LARGE_BATTLE_GATES.md): contracts and promotion criteria,
  not automatic claims about current hardware support.

CPU/Canvas and SwiftShader measurements do not qualify real hardware GPU
performance. Real hardware measurements do exist for one device class
(`amd/rdna-3`) in [VF-069](VF069_RESIDENT_VERIFICATION.md) and
[MOTION_PRESENTATION.md](MOTION_PRESENTATION.md); they qualify that device and no
other. Adapter absence/skips must be explicit; `VF_REQUIRE_GPU=1` rejects
missing requested GPU coverage. A passing software or shortened soak profile
cannot replace the required hardware/long-run release evidence. The project is
licensed under the MIT License ([LICENSE](../LICENSE)); release/signing decisions
remain outstanding as documented in [Releasing](RELEASING.md).

## Historical VF-001–VF-004 report

The following report is preserved as a record of the first assignment on
2026-10-03. Its branch/commit, worktree wording, counts, next steps and execution
results describe that historical snapshot. In particular, its statement that
VF-005 and later work had not started is superseded by the current source and
verification links above.

---

# VF-001 – VF-004 — FINAL status (master-plan work items)

Written 2026-10-03 ~08:42 EDT · Repo `C:/Users/sal/Desktop/New folder` · Branch `perf/vf001-vf004-foundation` · HEAD `9a48df5` (9 commits ahead of reviewed baseline `65d0735`).

**Tree state (updated 2026-10-03):** all VF-001–VF-004 changes are committed (`438a811` + `acd1cb8` on `perf/vf001-vf004-foundation`), pushed, and fast-forward merged into `main` together with the second assignment (`perf/vf005-vf009-lowrisk`, head `4b4f766`). The original "uncommitted worktree state" note this document carried is superseded.
**Scope:** this document covers the first assignment (VF-001–004). VF-005–VF-009 completed afterward — see `docs/VF005_VF009_STATUS.md`.
**Environment honesty:** all live runs are headless Chrome 154 with `--no-sandbox --disable-gpu-sandbox --enable-unsafe-swiftshader` (SwiftShader) — **software rendering/compute**. The adapter string "rdna-3" is what SwiftShader reports; every suite header prints "software … NOT hardware GPU". **No hardware-GPU performance exists in this evidence set; all perf numbers are software-relative, and performance-based default changes remain gated.**
Context: `_scratch/vf_status.md` is the earlier pre-fix grading snapshot; the VF-002/VF-004 gaps it lists were closed and re-verified (evidence below).

## Work-item status

| Work item | Status | Evidence now on the worktree | Gaps / limits |
|---|---|---|---|
| **VF-001 — Baseline & fidelity inventory** | **Verified** (docs-only) | `docs/BASELINE_INVENTORY.md` (369 lines, new/untracked): pins baseline `65d0735` → HEAD `9a48df5` + all 9 commits; `file:line` citations for factions / weapons (`WEAPONS`, `IMPERIUM_WEAPONS`, `ESC_GUNS`) / 4-bank shields / voxel destruction / production governors / three-system travel / controls / prefs-only persistence / backend combinations; fixture manifest + known-issues. Citations re-checked against the current tree (CHANGELOG.md entry). | Docs-only, no runtime evidence needed. Uncommitted. |
| **VF-002 — Portable & honest regression runner** | **Verified** (live runs on current tree) | `tools/harness.mjs` (new): `CHROME_BIN` / `VF_BASE_URL` / `VF_PORT`, readiness predicates (`waitAppReady`/`waitForComputeIdle`), separate ACTUAL compute-vs-render backend reads, adapter probe, software-vs-hardware labeling. `tools/serve.mjs`: `VF_PORT` + `cache-control: no-store`. Ported suites `tools/regress_alpha.mjs`, `tools/regress_imperium.mjs`. Runs: `_scratch/final_alpha.md` — **25 PASS / 0 fail / 0 skip, exit 0** (run twice; log `_scratch/final_alpha.log`); `_scratch/final_imperium.md` — **18 PASS / 0 fail / 0 skip, exit 0**. Earlier reports: `_scratch/run_alpha.md`, `_scratch/run_imperium.md` + `_scratch/run_imperium_rerun.log`. | Software runs are labeled, never passed off as hardware; skips cannot mask a hardware claim. Uncommitted. Residual (cleanup): legacy `tools/perf_bench.mjs` (committed earlier) still hardcodes its Chrome path/URL — superseded for evidence by `perf_fixtures.mjs`; see `_scratch/rev_perf.md` §4. |
| **VF-003 — Bounded perf recorder + fixtures** | **Verified — all 5 fixtures run** | `perfRecorder` + `__test.perf(on)` in `modular/js/03-main.js`: opt-in, fixed-capacity 512-sample rings, p50/p95/p99/max per stage over `step`, `frameSteps`, `computeTick`, `hostPrepare`, `pack`, `motionAwait`, `apply`, `validate`, `flushTopology`, `flushDamage`, `updateRounds`, `updateWrecks`, `renderScene`, `endFrame`, `updateHUD` + `safetyRepair` counter. `modular/js/01-compute.js`: honest `motionSubmitMs`/`motionWaitMs`/`topologySubmitMs`/`topologyWaitMs` split (`dispatchMs`/`readbackMs` kept, now labeled not-pure-GPU). Fixtures `tools/perf_fixtures.mjs` + `tools/README_FIXTURES.md`. Evidence — opening `20261003-123944`, dense-fleet `20261003-124338`, projectile-heavy `20261003-124353`, machine-production `20261003-124403`, destruction `20261003-124413` — every one exit 0, 0 backend errors, **`stageStats.<fixture>.enabled=true` with populated rings** (5 stages recorded per fixture: step/renderScene/updateHUD/updateRounds/updateWrecks); logs `_scratch/fixture_*.log`; summary `_scratch/final_fixtures_all.md`. | Fixture headline stats are min/median/max over 3 samples (never p99); p50/p95/p99 come only from recorder rings. All numbers software-only (SwiftShader). |
| **VF-004 — Isolated auto-probes + stale handling** | **Verified** (live re-run after fixes) | Both runner-discovered gaps fixed and re-verified: **(1) suite pause ordering** — `tools/regress_probe.mjs` now waits for the boot auto-trial to settle *before* pausing (in-file comment "VF-004 suite fix"); **(2) prepare/scan churn** — `maybeReprobeGPU` snapshots the 24 per-ship fields **before** prepare and restores synchronously before the GPU await (real ticks during the await are never reverted), plus `seed`/`claims`/`warCounters` restore, epoch guard on stale async results, `resetAutoTrial()` on reset/select/dispose, and `probeIsolation` guards on warp transfers + hull damage. Re-run `_scratch/final_probe_rerun.log`: **all checks PASS, `probe regress: 0 fail, 0 skip`, exit 0** — incl. `PASS paused-world probe leaves state unchanged — 923 ships, rng+counters identical`. First-run diagnosis of both gaps: `_scratch/run_probe.md`. | Hardware GPU unverified (protocol allows; stays gated). Suite = 8 `check()` sites + a 3-label skip fallback (not triggered in the final run). Re-timing hysteresis = one re-timing per fleet-growth band. Uncommitted. |

**Nothing is blocked.** The only environment-caused gap is hardware-GPU performance (SwiftShader-only host), which the handoff explicitly permits provided numbers are labeled unverified and defaults stay gated.

**VF-005 and later work items: not started** — deliberate scope boundary per the handoff ("Finish this assignment before starting VF-005. The intended result is a trustworthy measurement and regression foundation, not a new game disguised as an optimization.").

## Changed files on the worktree (vs HEAD `9a48df5`), grouped by work item

**VF-001 — docs only**
- `docs/BASELINE_INVENTORY.md` (new/untracked) — pinned baseline/HEAD, fidelity inventory with `file:line` citations.

**VF-002 — portable runner (tooling/test only)**
- `tools/harness.mjs` (new) — shared launch / readiness / backend-read / honesty harness.
- `tools/serve.mjs` (modified) — `VF_PORT` (argv overrides env, default 8742) + `cache-control: no-store`.
- `tools/regress_alpha.mjs`, `tools/regress_imperium.mjs` (modified) — ported to harness: no fixed 4 s sleep, no hardcoded Chrome path/port, separate backend asserts, software-labeled skips.

**VF-003 — instrumentation + fixtures**
- `modular/js/03-main.js` (modified) — `perfRecorder`, `__test.perf(on)`, stage records + `safetyRepair` counter. *(shared with VF-004)*
- `modular/js/01-compute.js` (modified) — compute submit/wait timing split.
- `tools/perf_fixtures.mjs` (new), `tools/README_FIXTURES.md` (new).
- `tools/perf_evidence/` (new) — evidence JSONs: `20261003-123013-9a48df5.json` (pre-stageStats smoke) and `20261003-123944-9a48df5.json` (with `stageStats`).

**VF-004 — probe isolation**
- `modular/js/03-main.js` (modified) — `probeIsolation`, pre-prepare snapshot/restore, epoch guard, `resetAutoTrial()`, `__test` probe hooks (`runReprobe`, `setTrialDecision`, `autoTrial`, `rngState`). *(shared with VF-003)*
- `tools/regress_probe.mjs` (new) — probe suite incl. the suite pause-ordering fix.

**Shared**
- `Voidfront_Ancients_Ascendant.html` (modified) — monolith rebuilt from `modular/` so it carries the VF-003 + VF-004 game-code changes; rebuild command: `python tools/build_monolith.py`.
- `CHANGELOG.md` (modified) — VF-001–VF-004 entry (uncommitted).

## Exact working commands (verified on this tree)

Run from the repo root (`cd "C:/Users/sal/Desktop/New folder"`); a static server must be up.

```
node tools/serve.mjs                  # default port 8742 → http://127.0.0.1:8742/
                                      #   (port via `node tools/serve.mjs <port>` or VF_PORT env; argv overrides env)
node tools/regress_alpha.mjs          # 25 PASS / 0 fail / 0 skip — exit 0
node tools/regress_imperium.mjs       # 18 PASS / 0 fail / 0 skip — exit 0
node tools/regress_probe.mjs          # all checks PASS / 0 fail / 0 skip — exit 0
node tools/perf_fixtures.mjs opening  # fixture ∈ opening|dense-fleet|projectile-heavy|machine-production|destruction|all
                                      #   optional --repeat=N (default 3)
```

Env knobs: `CHROME_BIN` (browser executable), `VF_BASE_URL` / `VF_PORT` (suite target; keep in sync with the server).
Monolith rebuild (repo root): `python tools/build_monolith.py`.

## Rollback path

- Branch: `perf/vf001-vf004-foundation` (created at `9a48df5`, head `acd1cb8`). All changes committed + pushed, fast-forward merged into `main` (2026-10-03); no performance-based default changes were made — rollback is behavior-neutral.
- Roll back = `git revert` the relevant commits (or reset `main` to `9a48df5`). The 9 pre-existing commits above baseline are unaffected.

## Recommended next measured bottleneck (next measurement target — not a ranking)

**Full-state transport** — the per-tick host↔GPU roundtrip (host prepare → pack → submit → wait/readback → apply). Pick it as the next *measurement target* because the VF-003 instrumentation was built precisely to decompose it (`hostPrepare` / `pack` / `motionAwait` / `apply` rings + the `motionSubmitMs`/`motionWaitMs` split), and it gates every later GPU-path decision: without its cost profile at scale, backend auto-flip and the follow-on work items are measuring blind. Concrete next run: `node tools/perf_fixtures.mjs dense-fleet` (plus `projectile-heavy` for the CPU-side contrast) with the recorder armed, raw `stageStats` preserved.

The plan's other candidates — CPU projectile work, render preparation, dense-contact repair — remain **unranked**: "The full-state roundtrip, CPU projectile work, render preparation, … dense-contact repair are candidates, not a measured ranking" (master plan §1). No candidate has been benchmarked yet; this document deliberately does not rank them.

## Limitations (explicit)

- **Software only:** headless Chrome + SwiftShader. Hardware-GPU rendering/compute performance is **unverified**; all perf numbers are relative software evidence; performance-based default changes stay gated.
- VF-003 fixture coverage: 1 of 5 fixtures has produced evidence (`opening`); the other four are implemented but not yet run.
- All VF work is uncommitted on the branch (commit step pending).
- Suite runs require the local server (`tools/serve.mjs`) and a Chrome binary (`CHROME_BIN` if not on the default path).
