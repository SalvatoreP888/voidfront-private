# Voidfront — Perf status: second assignment (VF-005 – VF-009)

Branch `perf/vf005-vf009-lowrisk` · pre-change baseline `acd1cb8` (tag `pre-vf005`) → final `1be8a64`
· all changes committed + pushed, **not merged to main** (awaiting authorization).
Behavior gate throughout: `regress_rounds` golden fingerprint `a80212f3907adca4b8972b58666e7c5f7ec482a518ce158d2196152674dca4d0` — identical at `acd1cb8`, `d72fc10`, `940ae74`, `fbd9568`, `8acbbc5`, `1be8a64` (CPU-forced, deterministic scenario).

## Work-item status

| Item | Status | Change summary | Gate suite (final tree) |
|---|---|---|---|
| VF-005 shared roster counters | Implemented + verified (software env) | `unitRoster` (fighters per team + alive-bastion Sets); `countFighters()` O(1); `machineConstruction()` bastion cap + near scan read roster; roster cleared at all 9 fleet-discard sites | `regress_roster.mjs` — 10/10, 3300 ticks + machine scenario, ≤3-bastion rule held |
| VF-006 reusable staging + scratch | Implemented + verified | `computeJobPool` recycling behind inFlight settle gates; in-place shield snapshots; per-job `goalSlot`; `COMPUTE_FINITE_FIELDS` loop; 9 dedicated scratch buffers (fresh `[]` sinks removed); forced-recovery hook | `regress_recovery.mjs` — 7/7 (`cpuRecoveryTicks 0→1`, fallback error recorded, no reset) |
| VF-007 stable projectile compaction | Implemented + verified | 3 `rounds.splice` sites → `_gone` tombstones + one stable compaction; `emitFragments` 96-cap count tombstone-aware | `regress_rounds.mjs` — 12/12 incl. golden match |
| VF-008 generation-safe pool | Implemented + verified | `roundsRetired` quarantine (~1 sim-s) → `roundPool` (cap 4096); 13 creation sites wrapped; 74-key scrub + `physical/mass/bounces`; `m.targetGen` guards on the 3 mount-target holders | `regress_pool.mjs` — 12/12 (2,303 reuses / 1500-tick battle; 21,720 reuses across C3/C3b; golden + warmed-pool self-consistency identical) |
| VF-009 revisioned obstacle uploads | Implemented + verified | `motion()` skips rockBuffer upload on `(rockRevision,length)` match; `rockUploads/rockUploadBytes` counters; host bumps `simulation.rockRev` per repack, passed at both call sites | `regress_obstacles.mjs` — 10/10 (RED first: 4 fail; GREEN: 720 GPU ticks → 2 uploads, 600 idle ticks frozen, reset re-upload 2→3 at identical count) |

## Final frozen-tree battery (commit `1be8a64`)

All suites 0 fail / 0 skip / exit 0, run sequentially against `node tools/serve.mjs 8742`:

| Suite | Result | Notes |
|---|---|---|
| `regress_alpha.mjs` | 0 fail, 0 skip | 25 checks — core invariants |
| `regress_imperium.mjs` | 0 fail, 0 skip | 18 checks — faction armament |
| `regress_probe.mjs` | 0 fail, 0 skip | 8 checks — probe isolation |
| `regress_rounds.mjs` | 0 fail, 0 skip | golden fingerprint match |
| `regress_roster.mjs` | 0 fail, 0 skip | VF-005 gate |
| `regress_recovery.mjs` | 0 fail, 0 skip | VF-006 gate |
| `regress_pool.mjs` | 0 fail, 0 skip | VF-008 gate |
| `regress_obstacles.mjs` | 0 fail, 0 skip | VF-009 gate |

## Before / after fixture evidence (raw: `tools/perf_evidence/`)

Pre-change set @ `acd1cb8`: `20261003-124933/41/52/5003/5018-acd1cb8.json`
Post-change set @ `1be8a64`: `20261003-133128/34/42/50/56-1be8a64.json`

`stageStats` p50 of the `step` stage (ms), same method, 3 samples each:

| Fixture | pre | post |
|---|---|---|
| opening | 1.4 | 1.3 |
| dense-fleet | 1.5 | 1.6 |
| projectile-heavy | 0.2 | 0.2 |
| machine-production | 0.3 | 0.2 |
| destruction | 1.1 | 1.0 |

**Honest reading:** these fixtures are render/canvas-dominated (SwiftShader software rendering) and their stage medians are near-flat — they are functional smoke evidence, NOT a hardware performance claim. The wins this assignment targets are structural and are measured by their gates instead:
- VF-009: one full obstacle upload (7,792 bytes) per motion call eliminated during steady state — at 60 Hz ≈ 455 KiB/s not written (gated: 600 idle ticks, zero re-uploads).
- VF-008: 21,720 projectile-object reuses in the warmed scenario pair (gated: fingerprint identical with a warmed pool).
- VF-005/007: full-fleet scans removed from per-tick paths (gated by parity audits + golden fingerprint).

## Environment (exact)

- Windows 11 host; headless Google Chrome 154.0.8037.93; `--no-sandbox --disable-gpu-sandbox --enable-unsafe-swiftshader`.
- Fixtures + alpha/imperium/probe/rounds/pool/roster ran with **actual compute backend `cpu`**, render `canvas` (SwiftShader).
- `regress_obstacles` + `regress_recovery` additionally exercised the live **WebGPU engine (SwiftShader-backed, adapter `rdna-3`)** — 720 GPU ticks + one forced recovery transaction.
- **Hardware GPU: NOT verified** (standing limitation of this environment — never pass these numbers off as hardware GPU performance).

## Limitations / open items

- Pool quarantine is ~1 simulated second (≈60 ticks) — deliberately conservative; tighten to `DT` only if desired later.
- `roundsRetired`/`roundPool` are not cleared on world reset (intentional minimal diff; safety does not depend on it).
- Fixture headline numbers are min/median/max over 3 samples; p50/p95/p99 only from recorder rings.
- The three `m.targetGen` guards are behavioral no-ops pre-pooling; covered by golden parity but worth a look during any future mount-system changes.

## Rollback

Per-item commits (`d72fc10` VF-005, `940ae74` VF-006, `fbd9568`+`b055f30` VF-007, `8acbbc5` VF-008, `1be8a64` VF-009) — revert any individually; branch is independent of `main`.

## Recommended next steps

1. Run the same battery on a **hardware-GPU** host before merge decisions (carried over from the first assignment).
2. Proceed with the master plan's next range (rendering-side items: shared GPU context + atlas safety, then instancing) when authorized.
3. Consider capturing a second golden pair with the machine faction for broader behavioral coverage.
