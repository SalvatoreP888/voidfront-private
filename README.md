# VOIDFRONT — Fleet Warfare

A browser-based fleet battle sandbox across three systems and 21 connected
strongholds. Stage faction clashes, follow fighter wings and capital ships, and
watch physical weapons, shields and destruction change the battle. Fleet Studio
also supports custom rosters and repeatable matchups. Fixed-step simulation (`1/60` model-second tick),
Rapier2D rigid physics for new battles, archived CPU/WebGPU motion paths, Canvas 2D
fallback renderer, deterministic regression fixtures.

## Play it

The current Fleet Warfare update is bundled in `Voidfront_Ancients_Ascendant.html`.
Open that single file in a browser, or regenerate it from source with
`python tools/build_monolith.py` (see Build below for the rebuild check).
The bundle contains its worker, engine and WASM and needs no server or special
cross-origin headers. A main-thread host runs the same simulation when workers
are unavailable.

The current bundle includes fixes for Custom battle launch/setup saving and
fixed barrels appearing under live turrets. See [the bug-fix verification](docs/VF073_BATTLE_FIXES.md).

**Naval time:** First contact and other new encounters launch at **30×**, the
normal cinematic viewing pace. **1×** unfolds slowly in mission time. At 30×,
one wall minute advances half an hour on the mission clock; heavy hulls build
momentum, fighters cross the battle line, and primary batteries reload between
salvos. The speed meter reports actual progress. Frame qualification still
requires 60 complete physical ticks per wall second at this viewing pace.

Root folder map: `Voidfront_Ancients_Ascendant.html` is the game; `modular/`
is the source; `tools/` holds the builder, harness and gates; `docs/` holds
reference docs and dated verification records. Curated verification records and
selected result JSON files are tracked under `docs/evidence/`; bulk historical
performance evidence ships in the Release asset
`perf-evidence-removed-2026-10-24.tar.gz` (see
[archived evidence](docs/RELEASING.md#archived-evidence)).

> **Status (2026-11-26, VF-095):** private pre-release. Fleet Warfare's 1,024 ships at
> real-time 60 Hz remain **unqualified** on the reference Core i5-1135G7 / Iris Xe / 16 GB
> laptop. The next gate is a **30 FPS presented frame** (p95 ≤33.333 ms) with 60 committed
> ticks/s; 60 FPS is the stretch goal. VF-095 Grand Armada cloud software pairs improved
> committed ticks/s from 7.04 to 11.51 (opening 10 s), still below 60 Hz, and did not
> qualify hardware. Performance evidence uses **CPU/Canvas or software rendering
> (SwiftShader)**, and most suites still run that way. Real hardware-GPU numbers exist for
> one machine class (`amd/rdna-3`, non-fallback) in
> `docs/VF069_RESIDENT_VERIFICATION.md` and `docs/MOTION_PRESENTATION.md`; they qualify
> that device, not a release. See [VF-095](docs/VF095_GRAND_ARMADA.md). Do not quote FPS or
> battle-size support claims beyond `docs/ALPHA_ENVELOPE.md`. No open-source license has been chosen yet; see
> `LICENSE_DEFERRED.md` — **do not redistribute** until the owner picks one.

Current implementation and qualification limits: [current status](docs/VF_STATUS.md).
Current expansion, controls and verification: [Fleet Warfare](docs/FLEET_WARFARE.md).
Measured results and remaining limits: [Fleet Warfare verification](docs/FLEET_WARFARE_VERIFICATION.md).
Fleet creation, battle composition and trials: [Fleet Studio guide](docs/FLEET_STUDIO.md).
Destruction and new factions: [expansion guide](docs/DRAMATIC_DESTRUCTION.md).
Small fighters and cinematic jumps: [sandbox spectacle guide](docs/SANDBOX_SPECTACLE.md).
Frontier slice qualification: [VF-064 verification](docs/VF064_VERIFICATION.md).
Five-fleet expansion software qualification: [VF065 verification](docs/VF065_EXPANSION_VERIFICATION.md)
and [faction guides](docs/V3_FACTIONS.md).
Separate fighter ammunition correction: [reproduction and containment](docs/VF065_FIGHTER_COMBAT_FIX.md).
Compact-fighter upgrade: [VF-063 verification](docs/VF063_VERIFICATION.md).
Destruction/faction qualification: [VF-061 verification](docs/VF061_VERIFICATION.md).
Confirmed bug fixes: [code review](docs/VF061_CODE_REVIEW.md).
Faction calibration and battle observations: [balance pass](docs/VF061_FACTION_BALANCE.md).
Next gameplay ideas: [Steam inspiration and fun roadmap](docs/STEAM_INSPIRATION_AND_FUN_ROADMAP.md).
Earlier review fixes: [VF-059 verification](docs/VF059_VERIFICATION.md).

## Run

Double-click `Voidfront.cmd` (or `python modular/launcher.py`). It serves
`modular/` over loopback (ports 8099–8110) and opens it in Chromium/Edge.
Loopback is required: WebGPU only initializes in a secure context, so opening
`index.html` directly falls back to Canvas 2D.

**V3 starts by default.** All ships in new fleets, waves and carrier production
are connected component assemblies. Old hull generators and version selectors
have been removed. Every faction has its own ships, layout and original paint;
the current source registry contains **26 factions and 226 stock designs**. The
**Modern UI** header switch changes the interface without replacing the battle.

**Stage a battle** opens the Encounter Archive: four authored, finite
open-space matchups with actual ship previews and repeatable seeds. Launch
**Grand armada** (1,024 ships), **First contact**, **Against the swarm**, or
**Scrap & steel**, then let the
director take you into the fight. Launch offers **Cinema view** and **Battle
audio**. The watch panel offers **Director**, **Close-up** and **Fleet view**
framing; **Show panel** restores the tools after launch. Finished encounters
show the real outcome and offer same-seed replay.
**Custom battle**, Shipyard and Fleet Studio remain available for your own
setups and designs. See [the observatory](docs/OBSERVATORY.md).

**Fleet Warfare makes those battles physical and coordinated.** Impacts spend
one finite budget on actual armor and internal material. Disconnected sections
retain motion, mass, stores and active failures; connected wrecks stay whole.
Fleets keep formation slots, firing lanes and committed targets, infer roles
from installed equipment, and disengage when damaged. Choose **Balanced,
Aggressive or Defensive** stances during setup or from **Fleet orders**.
**Systems** shows a ship's current role, decision, equipment condition and power.
Manual orders take priority. Stock layouts receive separated backup systems;
player construction stays as built. Auto quality adjusts decorative detail and
resolution while physical simulation and resource accounting continue unchanged.
Fresh battles use rules format 3, `fleet-warfare-v1`, and a dedicated simulation
worker. Saved formats 1 and 2 keep their recorded simulation and tuning.

**Living Fleets adds physical construction and systems.** Real hull contacts,
continuous collision detection, mass/inertia and powered mounted thrusters
replace the old contact/integration path in new battles. Power, stored energy
and ammunition follow actual floor networks. Zooming in reveals working rooms,
doors, equipment, sampled crew and animated turrets. Select attackers and use
**Systems** to aim at weapons, engines, power, or a specific component. Shipyard
shows service paths and mass/thrust. New schema-3 saves retain the exact solver;
older saves continue with legacy rules. Earlier fixed-tick 1,024- and 2,048-ship foundation tests established finite
combat; current frame and stability results are in the Fleet Warfare report.
Smooth hardware playback at those loads remains unqualified.
See [the update, measurements and compatibility](docs/LIVING_FLEETS.md).

**Engine headroom foundations (VF-074)** add a maintained simulation boundary,
typed host/transport contracts, reusable storage and reproducible profiling.
The exact-state checks pass, but the complete performance overhaul remains
unfinished. Packet v3 is opt-in and Pixi is excluded from the production build.
See [measurements, failed gates and remaining work](docs/VF074_ENGINE_HEADROOM.md).

**Engine continuation (VF-075)** adds strict worker orchestration, exclusive
core ownership, complete RPC failure settlement, committed-tick queries and
equipment-damage publication fixes. All 26 engine suites pass. The full
performance contract remains unmet; legacy transport stays the default and
new snapshot paths remain experimental. See
[verified changes and limits](docs/VF075_ENGINE_CONTINUATION.md) and
[implementation research](docs/VF075_ENGINE_RESEARCH.md).

**Recent engine milestones (VF-081–086)** add strict numeric subsystem modules,
actual browser/V8 provenance, bounded legacy snapshot storage and inspection
request ownership. Five paired 1,024-ship comparisons retain exactly 12 MiB less
worker backing storage. A separate opt-in presentation program experiment retains
1.665–1.955 MiB less main-thread heap against the generic packed-view control.
CPU timing comparisons fail calibration; no speedup or hardware qualification
follows from these scoped memory results. The inspector refreshes after paused
commands and ignores obsolete world replies. The full transport/core migration
and reference-hardware 60 FPS qualification remain unfinished. See
[presentation programs and current evidence](docs/VF086_VIEW_PROGRAMS.md),
[publication ownership](docs/VF083_PUBLICATION_OWNERSHIP.md),
[inspector ownership](docs/VF084_INSPECTION_OWNERSHIP.md),
[strict numeric boundaries](docs/VF081_NUMERIC_CORE_PORTS.md) and
[runtime provenance](docs/VF082_RUNTIME_PROVENANCE.md).

**The Cinematic Update rebuilds the battle presentation.** Ships have layered
armor and faction-specific finishes clipped to their surviving physical hulls.
Distinct cached projectile sprites, localized impacts, staged explosions and
mounted-thruster plumes accompany layered stereo combat audio and deep-space
scenery. Living Fleets retains this presentation layer and adds versioned simulation.
See [the earlier presentation verification](docs/CINEMATIC_UPDATE.md).

**VF065 completed required software qualification and is merged.**
Its five additional fleets, 40 authored ships and 20 mounted systems pass the
core, smoke, compatibility and release checks, including two actual 15-minute
2,000-ship soaks. The [verification record](docs/VF065_EXPANSION_VERIFICATION.md)
records historical audit/GPU skips, performance and balance limits. Hardware
60 FPS remains unqualified; see the [next performance plan](docs/VF065_NEXT_PERFORMANCE_PLAN.md).

Open **V3 Battle** to choose both factions, seeds, reinforcement switches and
pilots. Save slots, portable exports/imports, camera bookmarks and contributor
follow buttons remain available. Existing V1/V2 battle saves retain their stored
physical hulls and damage; starting or resetting a battle creates V3 ships.

**New fleets include the arsenal refit.** All 146 legacy stock designs receive faction-specific weapon components while retaining their shapes, paint, armor, propulsion and room layouts. Twelve Shipyard weapons add ion shield disruption, local plasma fires and corrosion, penetrators, physical scatter, breaching torpedoes and phase emitters. Human fighters retain beams and Kestrel missiles alongside their charged primary refit. The 24 expansion designs retain their authored exotic arsenals. Existing battle saves keep their recorded weapons; **Reset sector** starts the latest fleet. See [arsenal verification](docs/VF058_VERIFICATION.md) for weapon behavior, compatibility and test results.

**The earlier format-2 fighter refit uses one slower, weaker blaster.** Its Coalition-style orange
bolts deal 4 damage every 0.60 seconds; fighters carry no beams or missiles.
Those archived battles retain that rule. Fleet Warfare uses its shared expansion
tuning for stock and automatically refitted fighters, and preserves player-built
weapon layouts.
See [fighter balance](docs/FIGHTER_BLASTER_BALANCE.md).

**New V3 fighters are physically smaller.** Their hulls, collision geometry and
mounts use 55% of the previous dimensions. Agile pilots commit to firing passes
and carry speed into breakaway turns. Fighter reactor failures stay inside their
own reactor cells, with small death bursts that cannot start reactor blast chains
in nearby wings. Failing fighter magazines also remain local and emit no wreck-fired cookoff
salvos. Capital reactors retain their destructive failures. System jumps
have staged departure/arrival effects and fleet framing; **Follow a warp** keeps
your chosen simulation speed. Start a new battle or reset the sector to apply the
new fighter rules; existing live saves retain their recorded rules.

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

The source exposes **26 factions on either side**, including mirror battles. Choose
them in **Command → Defender faction / Attacker faction**. Changing either
faction starts a new battle.

The six-faction expansion now includes **Frontier Defense Command**, **Prismatic
Synod**, **Obsidian Dominion**, **Free Worlds Coalition**, **Sporehost Communion**
and **Assimilation Conclave**: 48 separately authored ships and 24 signature
systems across these fleets. Synod spends live directional shields on charged
attacks; Dominion commits a slow capital firing wall; Coalition flanks, strikes,
evades and regroups; Sporehost infects physically breached survivors; Conclave
grapples and pays for bounded adaptation. Their carrier bays launch their own
tiny fighter blueprints. All parts remain available in the full Shipyard
catalogue. See [fleet identities and counterplay](docs/V3_FACTIONS.md).

Infection and boarding need a real surviving contact, time and finite supplies.
Conversion changes ownership while retaining the actual damaged hull, mass,
components and ammunition. Real wreck material funds surviving-cell repair;
deleted hull cells are never recreated. Adaptive defense consumes power, builds
heat, expires and remains vulnerable to other weapon categories. Decoys are
destructible physical bodies rather than protection or invisibility.

The existing 20 factions and 178 blueprints remain the preservation reference.
Older saves keep their own geometry, loadouts and recorded behavior and acquire
none of these mechanics when loaded. Reset or start a new V3 battle to use the
latest registry. The separate `fighter-safety-v1` change also prevents failing
fighter magazines and detached fighter stores from firing cookoff rounds at
nearby wings; older unmarked saves retain their historical behavior.

The **Stormglass Assembly** uses lightning chains, planted relay darts and
charged circuits. **Meridian Loom** fights with physical hooks, crossing cutting
lines and tension that can tear real hull connections. The **Inertial Court**
brakes moving contacts, stresses tagged hull sections and throws actual wrecks.
Each adds eight authored ships. All nine weapons and the isolation bus, blast
bulkhead and vent panel are available to custom factions in the full catalogue.

New battles also include staged reactor failures, scram controls, finite magazine
cookoffs and dangerous powered wreck sections. Use **Fleet Studio → Battle
builder → Destruction showcase → Prepare showcase → Watch this battle** to try
five repeatable scenes. Shipyard shows FRONT, mount/vent direction and component
layout risks; ship trials record what failed and let you return to that layout.
Older saves retain their recorded destruction and weapon rules.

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

The simulation kernels are Rust compiled to WebAssembly and embedded in
`modular/js/09-performance-core.js` (steering and contacts),
`modular/js/06-v2-core.js` (voxel topology, target leading, fighter turns,
compact codecs), `modular/js/10-component-core.js` (component health,
doctrine outputs, mass geometry, drive build and the per-tick throttle solve),
as one shared artifact embedded twice in `modular/js/12-battle-pacing.js`
plus `modular/js/39-capital-tactics.js` (heavy-hull pacing steering and the
capital line tactics), again as one shared artifact embedded twice in
`modular/js/15-frontline.js` plus `modular/js/17-fleet-teamwork.js`
(frontline navigation and fleet teamwork), and in
`modular/js/13-combat-refinement.js` (threat forecast, threat-field scan,
evasion turn and bridge-redundancy search), and in
`modular/js/03-main.js` (the tick core's rock scan, shield ellipse, voxel
hull trace and flight-integration numerics), so rebuilding them is a separate step that must run
**before** the single-file build:

```bash
rustup target add wasm32-unknown-unknown   # once, needs Rust with the wasm target
node tools/build_rust_wasm.mjs             # host tests, rebuild, verify, embed all seven
node tools/build_rust_wasm.mjs --check     # CI gate: exit 1 if any embed is stale
```

Never hand-edit between the `BEGIN/END GENERATED STEERING WASM`,
`BEGIN/END GENERATED V2 WASM`, `BEGIN/END GENERATED DRIVE WASM`,
`BEGIN/END GENERATED PACING WASM`, `BEGIN/END GENERATED CAPITAL WASM`,
`BEGIN/END GENERATED FRONTLINE WASM`, `BEGIN/END GENERATED TEAMWORK WASM`,
`BEGIN/END GENERATED COMBAT WASM` or `BEGIN/END GENERATED TICK WASM` markers.
[Rust migration](docs/RUST_MIGRATION.md) documents the port map, parity gates,
measured throughput and the remaining non-Rust modules.

## Test

Install the committed harness/toolchain lockfile, then use the named profiles:

```bash
npm ci --prefix tools
npm --prefix tools test                   # default: core, no browser required
npm --prefix tools run test:core          # pure contracts, kernels and tooling
npm --prefix tools run test:smoke         # core plus focused browser/player flows
npm --prefix tools run test:compatibility # archived continuation + standalone
npm --prefix tools run test:release       # full software battery + 900-second soak
node tools/run_tests.mjs release --list   # list commands/settings without running
```

The runner prepares loopback servers and pinned reference archives, runs child
suites **one at a time**, and retains logs, exact commands/settings and evidence
under ignored `_scratch/vf059/test-runs/<runId>/`. Use the existing checkout in a cloud
task; reference snapshots are archives, and do not require a new Git worktree.
For Linux browser profiles, select an installed Chromium/Chrome explicitly:

```bash
export CHROME_BIN=/usr/bin/chromium
npm --prefix tools run test:smoke
VF_REQUIRE_GPU=1 npm --prefix tools run test:smoke
```

`VF_REQUIRE_GPU=1` rejects a missing adapter, inactive requested GPU backend or
GPU-related skip in browser profiles; the pure core profile rejects this mode.
It proves requested GPU coverage, not hardware performance.
Default browser flags enable software SwiftShader; a GPU adapter under these
flags is still software. CPU/Canvas fallback and skipped GPU checks are reported
separately. Real hardware qualification uses `tools/benchmark_hardware.mjs` on an
appropriate machine and remains distinct from these software profiles.

The release profile is intentionally long: it includes frozen-reference
state/pixel gates and the 900-second real-time soak. A shorter smoke run cannot
replace it. Listing a profile does not run or qualify its checks. Exact completed
gates and any limitations are recorded in the corresponding verification report.

Individual suites remain available for diagnosis:

```bash
node tools/serve.mjs 8742
# In a second terminal, with CHROME_BIN set when needed:
VF_BASE_URL=http://127.0.0.1:8742/ node tools/regress_alpha.mjs
VF_REQUIRE_KERNEL_REFERENCE=1 node tools/regress_rust_kernels.mjs  # Rust kernel bit-parity
node tools/regress_rust_v2_kernels.mjs                             # Rust V2 kernel bit-parity
node tools/regress_rust_drive_kernels.mjs                          # Rust drive kernel bit-parity
node tools/regress_rust_doctrine_kernels.mjs                       # Rust doctrine kernel bit-parity
node tools/regress_rust_frontline_kernels.mjs                      # Rust frontline/teamwork bit-parity
node tools/regress_rust_combat_kernels.mjs                         # Rust combat (threat/evasion/redundancy) bit-parity
node tools/perf_kernels.mjs --repeat 11 --runs 5                   # Rust vs frozen reference
```

`regress_rust_kernels.mjs`, `regress_rust_v2_kernels.mjs`,
`regress_rust_drive_kernels.mjs`, `regress_rust_doctrine_kernels.mjs`,
`regress_rust_frontline_kernels.mjs` and
`regress_rust_combat_kernels.mjs` need
no server or browser; with `VF_REQUIRE_KERNEL_REFERENCE=1` the first refuses to
pass while skipping the frozen reference cross-check, and the other five
compare the embedded Rust against the shipped JavaScript reference in one
process.

The server resolves `modular/` relative to its own file; `VF_SERVE_ROOT` selects
another root when needed. Run browser jobs in the foreground, serially, and stop
manually started servers when done. The runner manages its own servers.

Standalone gates add `VF_APP_PATH=Voidfront_Ancients_Ascendant.html`. Every
shader, including the VF-023 impacts kernel, is embedded in that build, so it
plays from any root when the browser permits direct `file://` navigation. The managed
Chromium harness blocks direct `file://` navigation (see `docs/FLEET_WARFARE.md`);
use the launcher or a localhost server there. A wrong root still only surfaces as
a timeout waiting for `vf()`.

Historical golden datasets are preserved; do not regenerate them to make a
comparison pass. The old `a80212f3…4ca4d0` rounds fingerprint describes its frozen
implementation, and current V3 ships/rules intentionally differ. Current
compatibility gates compare complete saved physical state and rendered pixels
against the actual pinned archive implementations, with explicit rule/version
settings in the shared test manifest. Native/ordered-JS parity remains a separate
gate. See [fidelity](docs/FIDELITY.md) and the profile command list.

For paired large-battle measurements, serve the documented baseline separately,
set `VF_BASELINE_URL`, then run `node tools/regress_battle_perf.mjs`. It alternates
five samples per build and writes raw evidence under `tools/perf_evidence/`.
See [VF-036 performance evidence](docs/VF036_PERFORMANCE.md) for that historical
protocol and [current status](docs/VF_STATUS.md) for current qualification limits.

The optional desktop wrapper has its own pinned install and policy checks; see
[electron/README.md](electron/README.md). Browser test success does not qualify
an unsigned desktop archive, signing, distribution or packaged performance.

## Repository map

| Path | What lives there |
|---|---|
| `modular/index.html`, `modular/js/`, `modular/css/` | The game (source of truth) |
| `modular/launcher.py`, `Voidfront.cmd` | Player-facing launcher |
| `Voidfront_Ancients_Ascendant.html` | Generated single-file artifact |
| `tools/` | Builder, harness, regression + perf fixtures |
| `rust/` | Rust simulation kernels (compiled to WebAssembly) and host tests |
| `docs/` | Architecture, performance, fidelity, release docs |
| `electron/` | Thin desktop-packaging scaffold (packaging only) |
| `CHANGELOG.md` | Per-change history (updated with every change) |
| `_scratch/` | Local drafts only — never committed |

## Docs

- [Current status](docs/VF_STATUS.md) — implemented capabilities and qualification limits
- [VF065 expansion verification](docs/VF065_EXPANSION_VERIFICATION.md) — 25-faction source inventory and completed software qualification
- [V3 faction fleets](docs/V3_FACTIONS.md) — six expansion rosters, doctrines and weapon counterplay
- [Fighter ammunition containment](docs/VF065_FIGHTER_COMBAT_FIX.md) — separately versioned reproduced bug correction
- [VF067 verification](docs/VF067_VERIFICATION.md) — final release, long battles, measured CPU gains and adverse results
- [Next performance slice](docs/VF067_NEXT_PERFORMANCE_PLAN.md) — remaining traversal, propulsion and full-frame qualification
- [VF-062 performance plan](docs/VF062_PERFORMANCE_PLAN.md) — next movement, targeting and 60 FPS qualification work
- [VF-061 verification](docs/VF061_VERIFICATION.md) — destruction, factions, physics, shields and measured performance
- [VF-061 code review](docs/VF061_CODE_REVIEW.md) — confirmed bugs and coverage
- [VF-059 verification](docs/VF059_VERIFICATION.md) — earlier review fixes and regression evidence
- [Architecture](docs/ARCHITECTURE.md) — current modules, shared GPU ownership and compact bridge
- [Rust migration](docs/RUST_MIGRATION.md) — Rust simulation kernels: port map, bit-exact gates, measured throughput, what is still JavaScript
- [Dependency inventory](docs/DEPENDENCY_AUDIT.md) — build inputs, embedded WASM and both lockfiles
- [Historical remaining-work handoff](docs/VOIDFRONT_REMAINING_WORK_HANDOFF.md) — archived 2026-10-03 planning snapshot
- [VF-050 verification](docs/VF050_VERIFICATION.md) — mounted thrusters, archive compatibility and sustained performance measurements
- `docs/V2_PREVIEW.md` — playable V2, measured texture savings and promotion gates
- `docs/VOIDFRONT_MASTER_PLAN.md` — the 34-item plan (VF-001 → VF-034)
- `docs/PERFORMANCE.md` — how to measure (fixtures, recorder, protocol)
- `docs/FIDELITY.md` — the non-negotiable fidelity contract
- `docs/RELEASING.md` — release checklist and distribution stages
- `docs/ALPHA_ENVELOPE.md` — measured stable-alpha envelope (VF-033)
- `docs/LARGE_BATTLE_GATES.md` — large-battle promotion gates (VF-034)
- `LICENSE_DEFERRED.md` — license decision the owner still has to make
- `CONTRIBUTING.md`, `SECURITY.md` — workflow and reporting policy

The [VF066 fleet rebuild](docs/VF066_FLEET_REBUILD.md) expands Shipyard to 128 × 128 and rebuilds all 25 fleets under a separate saved design version. Existing saves retain their physical ships.

The [VF067 battle lifecycle changes](docs/VF067_BATTLE_LIFECYCLE.md) add **Open space · Last fleet standing** to V3 Battle and Fleet Studio, bring capital firing stations forward, and retire irrecoverable hull remnants into fading physical wrecks. New battles enable cleanup automatically. For an older saved battle, enable **Retire spent hulls** under Debris Cleanup; recoverable ships and pending hazards remain protected. Required software qualification passes all 157 release gates and both 900-second soaks; see [exact results and limits](docs/VF067_VERIFICATION.md).

[VF068 open-space armadas](docs/VF068_OPEN_SPACE_ARMADAS.md) start with complete fleets warping in at opposite ends. Use Command to place further warp reinforcements; working carriers keep launching fighters. Older arenas keep their saved rules.
