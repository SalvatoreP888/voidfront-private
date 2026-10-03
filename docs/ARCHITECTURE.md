# Architecture (as built, 2026-10-03)

Source of truth: `modular/`. Generated artifact:
`Voidfront_Ancients_Ascendant.html` (via `tools/build_monolith.py`).

## Modules

| File | Owns |
|---|---|
| `modular/js/01-compute.js` | `ComputeEngine`: packed fleet upload, MOTION/TOPOLOGY GPU passes, full-state readback, CPU `referenceComponents`. `STRIDE=96` (384 B/actor). `__compute` test hooks (`step`, `loseDevice`). |
| `modular/js/02-renderer.js` | `GPUCanvas2D`: Canvas-like WebGPU renderer, texture atlas, batched submission. Canvas 2D fallback path. |
| `modular/js/03-main.js` | Host authority: fixed-step loop, targeting/weapons/projectiles/shields/damage, production, campaign, wrecks, voxel host logic, HUD, `__test` hooks. |
| `modular/index.html` + `css/` | Shell, controls, diagnostics UI. |
| `modular/launcher.py` (`Voidfront.cmd`) | Loopback static server + Chromium discovery (ports 8099–8110, `no-store`). |

## Backend boundaries

- Compute and rendering negotiate **separate** GPU devices today (shared
  `GpuContext` is VF-010, not yet built). Each has its own `create/dispose`;
  switching one backend must not destroy the other's device.
- The host is authoritative for gameplay: target selection, weapons,
  projectile impacts, hull damage, construction, campaign, wreck contacts.
  GPU motion/contact results come back through a full-state readback before
  host phases proceed (compact bridge is VF-021, not yet built).
- Deterministic hooks (`__test.pause/step/state/invariants`,
  `__test.perf`, `__compute.step`) exist for suites and fixtures only.

## Data layout (current)

- Packed fleet record: 96 floats/actor (see §E3 of the master plan for the
  float32 ID / 20-bit grid-index representation limits that later work must
  guard before claiming extreme capacity).
- `unitRoster` (VF-005): alive fighter counts + bastion sets per team,
  maintained transactionally, cleared at all 9 fleet-discard sites.
- Projectiles: stable tombstone compaction (VF-007) + generation-safe pool
  with ~1 s quarantine (VF-008); holders carry `m.targetGen` guards.
- Static obstacles: revisioned uploads by `rockRevision` (VF-009).

See `docs/VOIDFRONT_MASTER_PLAN.md` §§5–11 for the staged target architecture
(`src/engine/...` module map is a proposal, not the current tree).
