# Historical remaining-work handoff (2026-10-03)

**Archived planning snapshot, not the current work queue.** The text below
records `main` at `65e67e4` after VF-001–VF-009. Later work implemented shared GPU
ownership, atlas pinning, compact bridging, SaveCodec, component fleets and many
other items; its “not started” rows and next-assignment recommendation are no
longer current.

Start with [Current status](VF_STATUS.md), [Architecture](ARCHITECTURE.md),
[latest verification](VF059_VERIFICATION.md) and [the current test commands](../README.md#test).
Consult per-item verification documents for implementation/qualification evidence;
do not infer today's readiness from this historical green battery or historical
software performance. The original master plan remains useful as a design
contract, with current source and source-bound evidence taking precedence for
what has actually shipped.

---

# VOIDFRONT — Continuation Handoff: Remaining Work

**For:** the next coding agent / session working on Voidfront
**Date:** 2026-10-03 (afternoon EDT)
**Current `main`:** `65e67e4` (all work below merged + pushed)
**Read together with:** `docs/VOIDFRONT_MASTER_PLAN.md` (the 34-item plan, now in-repo) and `docs/VOIDFRONT_AGENT_HANDOFF.md` (the original first-assignment handoff, now in-repo).

> **TL;DR:** 9 of 34 work items are done and verified (VF-001 → VF-009, two full assignments). Everything is merged to `main`, pushed, and covered by 8 automated suites that are all green. The **next assignment is VF-010 + VF-011** (shared GPU context; atlas pinning), followed by the render path VF-012 → VF-015. The shipping track (VF-030+) can start any time but needs two owner decisions (license; hardware-GPU machines for real perf runs). All performance evidence so far is **software (SwiftShader)** — hardware-GPU verification is still outstanding and must stay labeled as such.

---

## 1. Where the project stands

### 1.1 Completed and verified (VF-001 → VF-009)

| Item | What shipped | Gate suite | Status |
|---|---|---|---|
| VF-001 | Baseline + fidelity inventory (`docs/BASELINE_INVENTORY.md`) | — | ✅ verified |
| VF-002 | Portable honest regression runner (`tools/harness.mjs`; `CHROME_BIN`/`VF_BASE_URL`; actual-backend assertions) | suite headers | ✅ verified |
| VF-003 | Bounded perf recorder + 5 fixtures (`__test.perf`, `tools/perf_fixtures.mjs`, evidence JSONs) | fixtures exit 0 | ✅ verified |
| VF-004 | Isolated auto-probes + stale-result handling (`probeIsolation`, epoch guards, `__test.autoTrial`) | `regress_probe.mjs` | ✅ verified |
| VF-005 | Roster counters replace full-fleet scans (9 discard sites handled, `__test.rosterAudit`) | `regress_roster.mjs` | ✅ verified |
| VF-006 | Reusable compute staging + 9 dedicated scratch buffers + forced-recovery hook | `regress_recovery.mjs` | ✅ verified |
| VF-007 | Stable projectile compaction (tombstones + one stable pass) | `regress_rounds.mjs` | ✅ verified |
| VF-008 | Generation-safe projectile pool (quarantine + 74-key scrub + `m.targetGen` guards) | `regress_pool.mjs` | ✅ verified |
| VF-009 | Revisioned static-obstacle uploads (`rockUploads` counters; skip byte-identical rewrites) | `regress_obstacles.mjs` | ✅ verified |

**Behavior gate (must stay green forever):** golden fingerprint `a80212f3907adca4b8972b58666e7c5f7ec482a518ce158d2196152674dca4d0` — a deterministic forced-CPU scenario hashed in `tools/golden/rounds_cpu.json`. It has been bit-identical at every commit from `acd1cb8` through `65e67e4`. Any change that alters it is a fidelity break until proven otherwise.

**Frozen-tree battery (final, `main` @ `65e67e4`):** all 8 suites exit 0 with **0 fail / 0 skip** —
`regress_alpha` · `regress_imperium` · `regress_probe` · `regress_rounds` · `regress_roster` · `regress_recovery` · `regress_pool` · `regress_obstacles`.

### 1.2 Commit / branch / tag map

```
65e67e4  docs: mark both perf assignments merged to main          ← main & origin/main
4b4f766  evidence(vf005-vf009): post-change fixtures + status doc
1be8a64  perf(vf009): revisioned static-obstacle uploads
8acbbc5  perf(vf008): generation-safe projectile pool
d72fc10  perf(vf005): shared roster/production counters
940ae74  perf(vf006): reusable compute staging + scratch buffers
fbd9568  perf(vf007): stable projectile compaction
b055f30  test(vf007): rounds equivalence suite + golden fingerprint
92a2630  evidence(vf005): pre-change baseline
acd1cb8  docs(vf003): fixtures verified            ← perf/vf001-vf004-foundation
438a811  perf(vf001-vf004): foundation package
9a48df5  (pre-program main; tags: baseline-65d0735, pre-vf005)
```

- Branch backups still on GitHub: `perf/vf001-vf004-foundation`, `perf/vf005-vf009-lowrisk` (same tree as main).
- The 40K/faction work (commits `f4780e1`, `0f0af11`, `b68d8b6`, `9a48df5`) predates the perf program and is also on `main`.

### 1.3 Standing caveats (carry these forward honestly)

- **All perf evidence is SwiftShader software rendering** (headless Chrome 154, `--enable-unsafe-swiftshader`). No hardware-GPU numbers exist. Fixture stage medians are near-flat because these fixtures are render-bound; the structural wins are proven by their targeted gates instead (upload skip ≈455 KiB/s avoided at 60 Hz; 21,720 pooled-round reuses in the warmed scenario; full-fleet scans removed from per-tick paths).
- The `regress_obstacles` / `regress_recovery` suites DO attach a live WebGPU engine (SwiftShader-backed, adapter string `rdna-3`), so engine-level plumbing is exercised — but still not on hardware.
- Known intentional design notes: pool quarantine is ~1 sim-second (conservative); `roundsRetired`/`roundPool` are not cleared on world reset (documented); `m.targetGen` guards are behavioral no-ops pre-pooling; `ComputeEngine.selfTest` is the only non-revisioned `motion()` caller (single upload per engine lifecycle — documented in the VF-009 draft).
- The fixture/evidence JSONs under `tools/perf_evidence/` are the raw data; the readable summaries live in `docs/VF_STATUS.md` and `docs/VF005_VF009_STATUS.md`.

---

## 2. Tooling you inherit (use it; don't rebuild it)

### 2.1 The regression suites

```bash
# one static server for all suites (keep it up while testing):
node tools/serve.mjs 8742          # serves modular/ with no-store

# suites — run FOREGROUND, one at a time (see rules below):
node tools/regress_alpha.mjs       # 25-check core invariants
node tools/regress_imperium.mjs    # faction armament/hulls
node tools/regress_probe.mjs       # probe isolation + stale results (VF-004)
node tools/regress_rounds.mjs      # projectile ordering + golden fingerprint (VF-007)
node tools/regress_roster.mjs      # roster parity + ≤3-bastion rule (VF-005)
node tools/regress_recovery.mjs    # forced-failure recovery (VF-006)
node tools/regress_pool.mjs        # pool reuse + golden + warmed-pool self-consistency (VF-008)
node tools/regress_obstacles.mjs   # revisioned uploads: idle-frozen + reset-upload (VF-009)
```

**Rules that were learned the hard way (do not re-learn them):**
1. **Run suites in the foreground.** Launching a suite as a background process on Windows can fail with `stdin is not a tty` and exit 1 before starting. Split long batches to stay under the 600s foreground cap; always check the exit code.
2. **One browser job at a time.** Suites are performance-measured in places; never run two suites or a suite + fixtures concurrently.
3. **Kill the server when done** (`Get-NetTCPConnection -LocalPort 8742 | Stop-Process`) so reruns get a clean port.
4. **Pause-then-step pattern:** suites freeze the RAF loop via `__test.pause(true)` and drive determinism with `__test.step(n)` / `__compute.step(n)` — never trust timers.

### 2.2 Golden fingerprint harness

```bash
node tools/golden_rounds.mjs > tools/golden/rounds_cpu.json   # capture (pre-change)
node tools/golden_rounds.mjs --expect tools/golden/rounds_cpu.json  # compare, exit 0/1
node tools/golden_rounds.mjs --repeat    # determinism proof (two runs, same session)
```
The scenario + fingerprint recipe live in ONE module; suites import it so they cannot drift. **Any refactor of projectile/reuse/compaction paths must reproduce this fingerprint** — it is the strongest behavioral net in the repo.

### 2.3 Performance fixtures + evidence

```bash
node tools/perf_fixtures.mjs opening | dense-fleet | projectile-heavy | machine-production | destruction
```
Each run appends a JSON to `tools/perf_evidence/` (commit: hash, browser, viewport, backends, seed, settings, populations, raw samples, `stageStats` rings). Compare pre/post by commit suffix; the recorder is opt-in and zero-cost when off. `__test.perf(on)` toggles it manually.

### 2.4 Other entrypoints

- `python tools/build_monolith.py` — regenerates `Voidfront_Ancients_Ascendant.html`. **Never hand-edit the monolith.**
- `Voidfront.cmd` → `modular/launcher.py` — the player-facing launcher (loopback, ports 8099–8110, no-store). Keep this working; it is the release front door.
- `modular/launcher.py` / `index.html` — the game itself.
- `_scratch/` (local only, gitignored) — drafts, apply scripts, inbox copies of the original plan docs.

### 2.5 Reusable working method (proven twice this program)

1. One work item per branch/commit series; shared `03-main.js` edits are **applied serially** to avoid clobbering.
2. Drafts are byte-exact hunks with `grep -c -F == 1` uniqueness proofs; assemble a scratch copy + `node --check` before touching the real file; write an applier script that asserts counts. (Applier patterns: `_scratch/apply_vf005.py` ... `_scratch/apply_vf009.py`.)
3. Suite-first: write the gate suite, run it RED, apply the change, run it GREEN, only then commit.
4. Per-item commit includes: source + rebuilt monolith + suite + CHANGELOG entry. Evidence JSONs committed with the item's `evidence(...)` commit.
5. Keep `CHANGELOG.md` updated in the same pass (user requirement).
6. Report honestly: software vs hardware, skips vs fails, what was NOT tested.

---

## 3. What remains — the 25 open items (VF-010 → VF-034)

Dependencies marked **[✓]** are already satisfied. Everything below is **not started**.

### Phase B (boundaries) — the recommended NEXT assignment is VF-010 + VF-011

| ID | Work item | Deps | Gate / completion evidence | First files & steps |
|---|---|---|---|---|
| **VF-010** | **Shared GPU context and device lifetime** | VF-002 [✓] | All supported graphics/simulation combinations work; switching one backend does not destroy the other's device; injected device loss does not create a reset loop. | `01-compute.js`: `ComputeEngine.create()/dispose()/ensureMotion()`; `02-renderer.js`: `GPUCanvas2D.create()/dispose()`; `03-main.js`: `selectSimulation`/`selectRenderer`/loss paths. Introduce a `GpuContext` (owns adapter, device, feature negotiation, loss handler, resource lifecycle); both engines take an injected context via a compatibility factory; `dispose()` releases own resources without destroying a borrowed device. Loss injection hooks exist: `__compute.loseDevice()` (compute) — add/verify the renderer equivalent. |
| **VF-011** | **Atlas pinning and texture-version tests** | VF-003 [✓] | Over-capacity atlas reproducer fixed; close/mid/far screenshot checks, camera sweeps, blend ordering, fallback all pass. | `02-renderer.js`: `texture()`, `newPage()`, `beginFrame()`, `endFrame()`. **Known source-level bug (R3):** `texture()` recycles the LRU atlas page without excluding pages already used by the current unsubmitted frame — queued geometry can point at overwritten texels under pressure. Build an oversubscribed-atlas reproducer FIRST, then add page pinning for the current frame + safe submission boundaries; evict only reclaimable pages; version mutable images explicitly. |
| VF-012 | WGSL extraction and layout tests | VF-010 | Generated code/layout equivalence and shader tests. | Extract embedded `MOTION`/`TOPOLOGY` WGSL from `01-compute.js` to `.wgsl` files with a build step; add layout/fixture tests. |
| VF-013 | Instanced small-craft rendering | VF-010, VF-011 | Art/damage parity; measured render-prep reduction. | `02-renderer.js` + `renderScene`/`shipArt`: shared quad/mesh + per-instance transform/UV/color; **damage-state variants must be preserved** (no single undamaged sprite shortcut). |
| VF-014 | Projectile/effect mass rendering | VF-013 | Layer/blend and visibility tests. | Instance records for simple projectiles/fragments/effects; preserve layer order, premultiplied alpha, blend semantics — partition by safe layers, don't sort everything. |
| VF-015 | Conservative visibility lists / GPU culling trial | VF-013 | Off-screen emitter/beam and selection cases. | Cull with full rendered extent (hull+shield+engines+turret reach+beams+trails); cameras sweeps as tests. |

### Phase D (spatial / collision scaling)

| ID | Work item | Deps | Gate | Notes |
|---|---|---|---|---|
| VF-016 | GPU static broadphase | VF-012 | No missed reference candidates (grazing hits, fast sweeps, giant bodies, boundaries, warp arrivals). | WGSL `static_hit`/`route_goal` scan the static list; add static grid/cell ranges/BVH built once per geometry revision; large planets in all relevant cells; conservative swept bounds; preserve nearest-hit tie rules. |
| VF-017 | Dynamic grid comparison | VF-003 [✓], VF-012 | Dense/sparse candidate + end-to-end results. | Benchmark current generation-stamped grid vs compact count/prefix-sum/scatter grid at representative densities; separate size classes; never truncate neighbors; expose max occupancy. |
| VF-018 | Contact-island safety repair | VF-017 | Complete-island correctness + lower repair cost. | Instrument `validateCommittedMotion`/`separateShips` cost first; expand repair to a full unresolved-contact island or don't ship it; test dense piles, capital/fighter interfaces, zero-distance overlaps. |

### Phase E (progressive state ownership)

| ID | Work item | Deps | Gate | Notes |
|---|---|---|---|---|
| VF-019 | Extract pure engine/state/command interfaces | VF-004–009 [✓] | No behavior change; no DOM dependency in extracted core. | First TS boundaries at command/snapshot/resource interfaces; keep entrypoint as compatibility facade; export `__test` hooks must keep working for the suites. |
| VF-020 | Save format, committed snapshots, journal | VF-019 | Round-trip, malformed input, migration tests. | `SaveCodec`: schema/game versions, seed/RNG, factions, sites, timers, stable IDs+generations, ships, shields, voxel changes, projectiles, wrecks, orders, pending actions; capture at a committed tick; reconstruct derived indices. |
| VF-021 | Compact motion bridge | VF-010, VF-019 | Explicit CPU consumer coverage; lower transport. | Keep GPU buffers across ticks; upload dirty/sparse data; return only fields the still-authoritative host phases need at existing cadence; readback ring for telemetry only; audit every consumer. |
| VF-022 | Resident render state | VF-013, VF-021 | No pose copy required for mass rendering. | Bind persistent sim buffers to the render path or emit a compact render-view buffer. |
| VF-023 | Ordered impact protocol + overflow replay | VF-008 [✓], VF-019, VF-020 | Exactly-once commit; safe overflow fixtures. | Compatibility ordering key (phase, projectile ordinal, contact ordinal); event schema in plan §10 F3; overflow = chunk/replay, never drop; no double damage/energy/kills. |
| VF-024 | GPU ballistic candidate vertical slice | VF-016, VF-023 | Detailed CPU impact equivalence in fixtures. | GPU integration/candidate generation for plain rounds only; host keeps `rayShield`/`traceHullWide`/`impactProjectile`/`damageHull`/`detonate` semantics until equivalence proven. |
| VF-025 | Weapon-family expansion | VF-024 | Separate per-family parity reports. | Plain rounds → shields → hull candidates → penetration/ricochet → PD → seekers → biters/drones → specials. One family per patch. |
| VF-026 | Topology job routing + damage-bake pipeline | VF-003 [✓], VF-019 | Components, damage visuals, full-step timing. | Keep GPU `components()` + CPU references; cache by occupancy/topology revision; never show undamaged hull while a bake is pending. |

### Phase F/G (worker, resident simulation, recovery)

| ID | Work item | Deps | Gate | Notes |
|---|---|---|---|---|
| VF-027 | Engine worker / main-thread fallback | VF-010, VF-019 | UI latency + worker/runtime matrix. | Remove DOM from engine first; OffscreenCanvas path; shared GPU ownership stays together; main-thread fallback preserved; workers are scheduling isolation, NOT throughput magic. |
| VF-028 | GPU-resident simulation graduation | VF-021–025 | All CPU dependencies covered; no stale mirrors. | Graduate one verifiable vertical slice at a time; unsupported cases stay on correct fallback. |
| VF-029 | Device-loss reconstruction qualification | VF-020, VF-028 | Restore committed state; no silent rollback. | CPU checkpoints + command/event journal + validated reconstruction; if exact recovery is not proven, resident mode stays experimental and says so. |

### Shipping track (parallel from now on)

| ID | Work item | Deps | Gate | Notes |
|---|---|---|---|---|
| VF-030 | Docs, license, assets, dependency audit | VF-001 [✓] | Public-source readiness checklist. | README/LICENSE/.github/issue templates/docs; review history for credentials/private URLs/personal data; **owner must choose a license (MIT vs GPLv3 proposed) — do not pick unilaterally.** |
| VF-031 | Reproducible web/monolith releases | VF-002 [✓], VF-030 | Clean-build artifact parity + checksums. | Reproducibility/check mode for `build_monolith.py`; both entrypoints pass same fixtures. |
| VF-032 | Thin desktop package + save integration | VF-020, VF-031 | Install/start/update/fallback tests. | Electron as *packaging only*, not a speed claim; follow Electron security guidance; don't design around unsaved state. |
| VF-033 | Stable alpha qualification | VF-004–009 [✓], VF-020, VF-030–032 | Published measured envelope; no release blockers. | Needs hardware-GPU run + save/load + docs. |
| VF-034 | Large-battle default promotion | VF-013–029 as applicable | Hardware perf, fidelity, recovery, soak gates. | Last item; raising the 500/1000 fighter governors is a **separate balance decision**. |

---

## 4. Recommended sequencing & suggested assignments

1. **Assignment 3 (next): VF-010 + VF-011.** Both are prerequisites for everything render-side and are explicitly named as the next step by the master plan (§16: "Shared GPU context and atlas safety follow; instancing can then proceed without waiting for full resident combat"). Branch suggestion: `perf/vf010-vf011-gpu-boundary`. New gates needed: a backend-combination/loss suite (compute loss via `__compute.loseDevice()`; renderer equivalent) and an atlas-overflow reproducer suite.
2. **Assignment 4: VF-012 → VF-013 → (VF-014, VF-015).** WGSL extraction first (VF-010 must be in), then instancing; keep capital-art paths intact; screenshot checks at close/mid/far become part of the gate set.
3. **Assignment 5: VF-016 → VF-017 → VF-018.** Spatial/collision scaling; needs VF-012.
4. **Then:** VF-019 → VF-022 (boundaries/save/bridge/resident render state); VF-023 → VF-026 (ordered impact protocol etc. — VF-023's dependency on VF-008 is already satisfied); VF-027 → VF-029 last.
5. **Shipping track in parallel:** VF-030 can begin immediately (it only needs VF-001), but its license step is an owner decision. VF-031 anytime after VF-030's tooling audit. VF-033/034 wait for hardware verification.

**Owner decisions needed before certain items:**
- **License choice** (MIT vs GPLv3 per plan §14) — needed for VF-030 completion.
- **Hardware-GPU machines** for real performance numbers (plan §4.3 lists the Windows RTX 5070 machine, the AMD mini PC, an Apple Silicon Mac; add a low-end target before broad support claims).
- **Open-source publication authorization** — separate from merge authorization; do not publish or rewrite history without explicit instruction.

---

## 5. Standing constraints (apply to every future item)

From the master plan's fidelity contract (§2) — these do NOT expire:

1. Fixed 1/60 timestep and current subsystem cadences; render interpolation may change presentation only.
2. Preserve factions, weapons, directional shields, nukes, voxel breakup, wreck interactions, production, refit, warp rules, manual/sandbox controls, and off-screen battles (camera/zoom must never change outcomes).
3. No silent caps; no reduced spawn rates, weapon output, wreck lifetime, collision fidelity, neighbor coverage, or visible damage detail for speed.
4. No automated hits, no skipping collision, no undocumented contact-iteration reduction.
5. Ordered gameplay: CPU iteration order, reservations, RNG consumption, spawn timing, shield/interception/penetration order are behavior.
6. Keep a runnable pinned reference + independently switchable backends; a failed candidate must not invalidate stable defaults.
7. Don't blindly swap-remove projectiles or time-sort the solver; don't remove readback before consumers have valid alternatives; don't send GPU impacts CPU-side without an ordered, revisioned, overflow-handled protocol.
8. Software-vs-hardware honesty in every artifact; performance defaults stay gated until hardware-verified.

Process rules: work on branches; merge only verified work (the owner authorized merging completed assignments to `main` on 2026-10-03 — keep that precedent: verify, then merge); never force-push, never rewrite history, never change licensing without instruction; never hand-edit `Voidfront_Ancients_Ascendant.html`; keep `CHANGELOG.md` current; leave `_scratch/` out of commits.

### Definition of done for every performance PR (plan §15)

A change has: a narrowly stated bottleneck; baseline + candidate commit IDs; identical fixture/hardware/settings; raw measurements; required correctness/visual tests; no unexplained fallback; no hidden balance/fidelity changes; a rollback plan; documented untested combinations. Reject PRs that claim success from FPS alone while actual simulation speed falls.

---

## 6. Quick reference

- **Start a session:** `cd` repo → start `node tools/serve.mjs 8742` → `node tools/regress_alpha.mjs` to confirm the baseline is green before touching anything.
- **Evidence format:** commit hash + fixture + raw JSON + readable summary in docs + CHANGELOG line.
- **Key IDs:** golden fingerprint `a80212f3…`; tags `baseline-65d0735`, `pre-vf005`; final `main` `65e67e4`.
- **User-facing launch:** double-click `Voidfront.cmd` (or `python modular/launcher.py`).

*This handoff was written from the repository state at `65e67e4`. Verify symbol names against the live tree before editing — line numbers drift; symbol names are the durable anchors.*
