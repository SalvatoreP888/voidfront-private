# VOIDFRONT — Ancients Ascendant

A browser-based three-system fleet campaign: hold the inner system against the
swarm across 21 connected strongholds. Fixed-step simulation (`1/60` s tick),
CPU reference path plus WebGPU-accelerated motion/contact paths, Canvas 2D
fallback renderer, deterministic regression fixtures.

> **Status (2026-10-03):** private pre-release. All performance evidence so far
> was collected with **software rendering (SwiftShader)** — no hardware-GPU
> numbers exist yet. Do not quote FPS or battle-size support claims beyond
> `docs/ALPHA_ENVELOPE.md`. No open-source license has been chosen yet; see
> `LICENSE_DEFERRED.md` — **do not redistribute** until the owner picks one.

## Run

Double-click `Voidfront.cmd` (or `python modular/launcher.py`). It serves
`modular/` over loopback (ports 8099–8110) and opens it in Chromium/Edge.
Loopback is required: WebGPU only initializes in a secure context, so opening
`index.html` directly falls back to Canvas 2D.

The **UX v2** switch in the header enables the mission overview, live fleet
counts, and responsive command tabs. Switching interfaces keeps the current
battle; the preference is remembered on this browser.

Choose **Command → Defending faction → Aurora Covenant** for an ivory-and-violet
escort fleet with split-wing hulls, deeper shields, and shield-focused Lumen
ion weapons. Changing either faction restarts the sector.

Ships use **Individual pilots** by default: persistent targets, committed
attack passes, stable firing lanes, and smoother arrivals. Select a vessel to
see its role and current reasoning. **Systems → Ship intelligence → Classic
steering** restores the reference behavior without restarting. Manual orders
take priority in either mode. UX v2 and ship intelligence are independent.

## Build

`Voidfront_Ancients_Ascendant.html` is generated — **never hand-edit it**:

```bash
python tools/build_monolith.py            # rebuild (byte-identical output)
python tools/build_monolith.py --check    # CI gate: exit 1 if stale
python tools/build_monolith.py --manifest tools/build_manifest.json
```

The builder normalizes line endings (LF) so Windows and Unix checkouts produce
identical bytes. See `docs/RELEASING.md`.

## Test

```bash
node tools/serve.mjs 8742          # one static server for all suites
node tools/regress_alpha.mjs       # 25-check core invariants
node tools/regress_imperium.mjs    # faction armament/hulls
node tools/regress_probe.mjs       # probe isolation + stale results
node tools/regress_rounds.mjs      # projectile ordering + golden fingerprint
node tools/regress_roster.mjs      # roster parity + ≤3-bastion rule
node tools/regress_recovery.mjs    # forced-failure recovery
node tools/regress_pool.mjs        # pool reuse + golden re-check
node tools/regress_obstacles.mjs   # revisioned static-obstacle uploads
node tools/regress_pilots.mjs      # UX v2, Aurora, pilot tactics + save/load
```

On Linux, the Node server's root is currently a hard-coded Windows path. Use
`python modular/launcher.py --no-browser`, then set `VF_BASE_URL` to its printed
loopback origin and `CHROME_BIN` to the installed Chromium executable before
running suites. For example, with port 8099:

```bash
export VF_BASE_URL=http://127.0.0.1:8099/
export CHROME_BIN=/usr/bin/chromium
node tools/regress_pilots.mjs
```

The historical golden scenario selects Classic steering explicitly; tactical
battle fixtures opt in with `captureScenario(..., {pilots: 'tactical'})`.

Rules: run suites **foreground, one at a time** (background launch on Windows
can fail with `stdin is not a tty`); kill the server when done. Software flags
are on by default — label every run **software (SwiftShader)**, never hardware.

Behavior gate: golden fingerprint `a80212f3…4ca4d0`
(`tools/golden/rounds_cpu.json`) must stay bit-identical across every change.

## Repository map

| Path | What lives there |
|---|---|
| `modular/index.html`, `modular/js/`, `modular/css/` | The game (source of truth) |
| `modular/launcher.py`, `Voidfront.cmd` | Player-facing launcher |
| `Voidfront_Ancients_Ascendant.html` | Generated single-file artifact |
| `tools/` | Builder, harness, regression + perf fixtures |
| `docs/` | Architecture, performance, fidelity, release docs |
| `electron/` | Thin desktop-packaging scaffold (packaging only) |
| `CHANGELOG.md` | Per-change history (updated with every change) |
| `_scratch/` | Local drafts only — never committed |

## Docs

- `docs/VOIDFRONT_MASTER_PLAN.md` — the 34-item plan (VF-001 → VF-034)
- `docs/ARCHITECTURE.md` — module map and backend boundaries
- `docs/PERFORMANCE.md` — how to measure (fixtures, recorder, protocol)
- `docs/FIDELITY.md` — the non-negotiable fidelity contract
- `docs/RELEASING.md` — release checklist and distribution stages
- `docs/ALPHA_ENVELOPE.md` — measured stable-alpha envelope (VF-033)
- `docs/LARGE_BATTLE_GATES.md` — large-battle promotion gates (VF-034)
- `LICENSE_DEFERRED.md` — license decision the owner still has to make
- `CONTRIBUTING.md`, `SECURITY.md` — workflow and reporting policy
