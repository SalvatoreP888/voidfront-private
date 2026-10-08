# VOIDFRONT V3 — Component Fleets

A browser-based fleet battle sandbox across three systems and 21 connected
strongholds. Choose either fleet and watch their ships fight. Fixed-step simulation (`1/60` s tick),
CPU reference path plus WebGPU-accelerated motion/contact paths, Canvas 2D
fallback renderer, deterministic regression fixtures.

> **Status (2026-10-07):** private pre-release. Performance evidence uses
> **CPU/Canvas or software rendering (SwiftShader)** — no hardware-GPU
> numbers exist yet. Do not quote FPS or battle-size support claims beyond
> `docs/ALPHA_ENVELOPE.md`. No open-source license has been chosen yet; see
> `LICENSE_DEFERRED.md` — **do not redistribute** until the owner picks one.

## Run

Double-click `Voidfront.cmd` (or `python modular/launcher.py`). It serves
`modular/` over loopback (ports 8099–8110) and opens it in Chromium/Edge.
Loopback is required: WebGPU only initializes in a secure context, so opening
`index.html` directly falls back to Canvas 2D.

**V3 starts by default.** All ships in new fleets, waves and carrier production
are connected component assemblies. Old hull generators and version selectors
have been removed. Every faction has its own ships, layout and original paint;
all 146 legal faction/class designs have distinct physical outlines. The
**Modern UI** header switch changes the interface without replacing the battle.

Open **V3 Battle** to choose both factions, seeds, reinforcement switches and
pilots. Save slots, portable exports/imports, camera bookmarks and contributor
follow buttons remain available. Existing V1/V2 battle saves retain their stored
physical hulls and damage; starting or resetting a battle creates V3 ships.

**New fleets include the arsenal refit.** All 146 stock designs receive faction-specific weapon components while retaining their shapes, paint, armor, propulsion and room layouts. Twelve new Shipyard weapons add ion shield disruption, local plasma fires and corrosion, penetrators, physical scatter, breaching torpedoes and phase emitters. Human fighters retain beams and Kestrel missiles alongside their charged primary refit. Existing battle saves keep their recorded weapons; **Reset sector** starts the latest fleet. See [arsenal verification](docs/VF058_VERIFICATION.md) for weapon behavior, compatibility and test results.

Open **Shipyard** to customize any stock design or build a new connected ship.
**Hull** shows faction-painted armor; **Systems** reveals the parts underneath.
Save/export blueprints and deploy them on either side. Engines, power, sensors,
shields, ammo and connections take real damage. Main engines apply force at
their mounted positions; maneuver jets counter rotation and provide braking
and lateral control. Damaged drives can produce drift. The Shipyard flight
check reports engine balance; Systems view marks the center of mass.
Wounded ships now show breaches at exposed armor cells, flickering damaged
systems and venting at surviving damaged engines. Emergency-power readouts
reflect real component output; refits clear the damage cues. These visuals
consume no fuel or power and do not change the simulation.
Older saved battles retain their original movement and presentation.
**New V3 battle** opens setup.
See the [V3 faction guide](docs/V3_FACTIONS.md) and
[component shipyard guide](docs/COMPONENT-SHIPYARD.md).

All **16 factions can fight on either side**, including mirror battles. Choose
them in **Command → Defender faction / Attacker faction**. Changing either
faction starts a new battle.

Choose **Aurora Covenant** for an ivory-and-violet
escort fleet with split-wing hulls, deeper shields, and shield-focused Lumen
ion weapons.

Choose **The Militia** for a civilian swarm: Firefly shuttles, Powderkeg haulers, Latchkey tugs, Junkyard cutters and Hearth mining cruisers. Their scrapshot, salvage coilguns, bottle rockets and repurposed quarry cutters defend shallow-shielded civilian hulls. Shipyards and relief convoys reinforce volunteer wings; capital ships are unavailable.

Choose **Machine Intelligence** for connected graphite lattice hulls with teal
cores: Vector needles, Link escorts, Array siege cruisers and Anchor foundries.
Axiom gauss slugs, Clockwork interceptors and Breach induction pods travel and
hit physically. Foundries assemble support and reclaim wreck mass; individual
interceptors protect them while siege hulls share detected targets within their
own sensors. Machine hulls have no shields.

Choose **Veyra Visitors** for silver flying saucers with mint lens rings and
violet command domes, from Glimmer scouts to the First Contact mothership.
Paired lens discs curve toward their targets; convergence chambers fire heavy
triple-disc salvos, and pulse projectors screen against strike craft. All eight
designs and three weapons are editable in Shipyard. The **First contact** battle
setup starts a seeded Veyra encounter against Aegis. See
[VF-054 verification](docs/VF054_VERIFICATION.md) for compatibility and battle checks.

**Command** has independent defender and attacker reinforcement switches.
These pause home waves and shipyard relief; carrier hangars remain controlled
by **Systems → Production**. Capturing supplied, uncontested **Concord** opens
forward warp arrivals for its owner. Select a fleet and use **Send selected
fleet to Concord**. Existing transfers finish their committed journeys if
control changes.

**Systems → Fleet behavior & view** offers agile fighters, squadron coordination,
selected-fleet combat guides and faction engine/sound signatures. Agile fighters
accelerate and turn faster while retaining their top speed and physical aiming.
New battles commit both fleets to the active front. Fighters approach through
individual lanes, acquire their own targets and keep making attack passes;
they sweep a clear front rather than parking in square grids behind the gates.
Bombers share strike windows, fighters prioritize threats to their wing, and
surviving wings regroup after carrier loss. Your orders and repair withdrawals
still take priority. Loading an older live battle retains its recorded rules;
start a new battle to use the latest faction tactics. Wings now spread across
local opposing contacts and approach through wider lanes. Militia uses broad
flanks, Veyra pairs converge, Machine cells coordinate focus preferences within
each ship's sensors, and human capitals maintain firing lines. Fighters keep
their attack and evasion passes; your orders still take priority.
New fleets also share contacts actually observed by local allies. Wings exploit
lighter approach lanes, rear wings commit to pressured fronts, and escorts
attack the pursuers of damaged capitals. Fighters keep aggressive passes;
support does not supply healing or additional sensor range. Select a ship to
see its current decision. Manual reinforcement placement now has an explicit
**Cancel placement** button; Escape also works from the class and count fields,
and changing command panels cancels placement without clearing selection.
See [VF-057 verification](docs/VF057_VERIFICATION.md) for component damage,
fleet teamwork, save compatibility and measured large-battle optimizations.
Enable Sound to hear faction signatures. **Overview → Battle chronicle** tracks
actual hull damage, losses, Concord captures and standout ships.

Ships use **Individual pilots** by default: persistent targets, committed
attack passes, stable firing lanes, and smoother arrivals. Select a vessel to
see its role and current reasoning. **Systems → Ship intelligence → Classic
steering** restores the reference behavior without restarting. Manual orders
take priority in either mode. UX v2 and ship intelligence are independent.

Large battles use exact batched contact resolution while retaining the existing
physics and all battle features. See [VF-051 verification](docs/VF051_VERIFICATION.md)
for paired measurements, regression coverage and limits.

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
node tools/regress_militia.mjs     # legal civilian fleet, weapons, production, save/load
node tools/regress_sandbox.mjs     # both sides, waves, Concord, agile wings, Machine kits
node tools/regress_specialist_save.mjs # restored Ancient emitters, Biters and ram drones
node tools/regress_v2_core.cjs     # exact kernels, typed data and 138 connected hull designs
node tools/regress_v2_save.cjs     # compact pages, sharing and invalid-save rejection
node tools/regress_v2.mjs          # player workspace, exact continuation, slots and mobile UI
node tools/regress_components.cjs # 138 connected presets, physical support, malformed blueprints
node tools/regress_shipyard.mjs   # build/import/deploy, real parts/weapons, mass and exact restore
node tools/regress_thrusters.cjs  # mounted force/torque, all 138 designs and damage/power bounds
node tools/regress_thrusters.mjs  # real flight, saved spin, archive compatibility and editor balance
node tools/regress_thruster_bridge.mjs # mock full/compact compute recovery; host coverage only
```

Install the harness dependencies with `npm ci --prefix tools`; its lockfile is committed. The Node server resolves `modular/` relative to its own file on Windows and Linux. `VF_SERVE_ROOT` can point to a separate baseline checkout. On Linux, set the Chromium path and server URL before running suites. For example, with `node tools/serve.mjs 8742`:

```bash
export VF_BASE_URL=http://127.0.0.1:8742/
export CHROME_BIN=/usr/bin/chromium
node tools/regress_pilots.mjs
```

The historical golden scenario selects Classic steering explicitly; tactical
battle fixtures opt in with `captureScenario(..., {pilots: 'tactical'})`.

Rules: run suites **foreground, one at a time** (background launch on Windows
can fail with `stdin is not a tty`); kill the server when done. Software flags
are on by default — label every run **software (SwiftShader)**, never hardware.

Behavior gate: golden fingerprint `a80212f3…4ca4d0`
(`tools/golden/rounds_cpu.json`) must stay bit-identical across every change. The accepted V1 baseline already differs from that historical file (see CHANGELOG). CI retains the historical audit and separately blocks on Classic parity and complete battle-state parity against `65394667862d3e2902cd180d34242e3c6c3d2770` on the same runner; it never regenerates the historical golden.

For paired large-battle measurements, serve that baseline separately, set `VF_BASELINE_URL`, then run `node tools/regress_battle_perf.mjs`. It alternates five samples per build and writes raw evidence under `tools/perf_evidence/`. See [VF-036 performance evidence](docs/VF036_PERFORMANCE.md).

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

- [VF-050 verification](docs/VF050_VERIFICATION.md) — mounted thrusters, archive compatibility and sustained performance measurements
- `docs/V2_PREVIEW.md` — playable V2, measured texture savings and promotion gates
- `docs/VOIDFRONT_MASTER_PLAN.md` — the 34-item plan (VF-001 → VF-034)
- `docs/ARCHITECTURE.md` — module map and backend boundaries
- `docs/PERFORMANCE.md` — how to measure (fixtures, recorder, protocol)
- `docs/FIDELITY.md` — the non-negotiable fidelity contract
- `docs/RELEASING.md` — release checklist and distribution stages
- `docs/ALPHA_ENVELOPE.md` — measured stable-alpha envelope (VF-033)
- `docs/LARGE_BATTLE_GATES.md` — large-battle promotion gates (VF-034)
- `LICENSE_DEFERRED.md` — license decision the owner still has to make
- `CONTRIBUTING.md`, `SECURITY.md` — workflow and reporting policy
