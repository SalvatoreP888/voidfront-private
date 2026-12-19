# VF-054 verification

VF-054 adds the Veyra Visitors, an original alien faction with eight connected
V3 saucer assemblies and three real Shipyard weapon components. The existing
fifteen factions keep their designs, paint, weapons and combat behavior.

Application freeze: `a6f1dad341718f922912cefe78309517f4ce0672`.
Final harness: `10ee8fc5ff8e9b7cc16054635a172dc4d07bbd9e`, with identical
application inputs. Frozen VF-053 reference:
`708066d6b377f99e7ce08312dbcd62a113902bcb`.
The standalone uses nineteen inputs and builder `vf054-1`; its SHA-256 is
`4fa54d9cea62ee6259ff69d7a3cf7cd566ecb1fd53e4d7d18bd83a2cbffa6439`.
Documentation and evidence commits leave those game inputs unchanged.

## Play and build

In V3 Battle, select **Veyra Visitors** for either fleet, including a mirror
battle. The **First contact · Veyra versus Aegis** saved setup provides a seeded
three-system encounter with production and both reinforcement controls enabled.
Shipyard includes editable copies of all eight saucers; the new emitters can
also be fitted to other factions' custom designs.

| Class | Design | Construction character |
|---|---|---|
| Fighter | Glimmer scout | Compact disc with a pulse projector |
| Bomber | Eclipse bomber | Four-lobed disc with a convergence chamber |
| Frigate | Orbit surveyor | Paired lens emitters and a pulse projector |
| Destroyer | Umbra sentinel | Six-lobed perimeter and paired emitters |
| Cruiser | Parallax cruiser | Broad silver disc and violet command dome |
| Battleship | Syzygy battlesaucer | Paired emitters, heavy chamber and pulse screen |
| Carrier | Cradle carrier | Open lens apertures and two physical hangars |
| Flagship | First Contact mothership | Eight-lobed rim and connected nested apertures |

The silver hulls use mint lens rings and violet domes. Engines, reactors,
bridges, sensors, warp drives, crew rooms, shields and guns occupy real grid
parts. Larger ships retain physically separated backup bridges. Four fitted
maneuvering jets supply actual forces and torque. Saucer silhouettes and
mount placement are distinct from the original 138 designs.

## Lensing arsenal

| Component | Behavior | Base volley damage | Range | Paced muzzle speed | Charge |
|---|---|---:|---:|---:|---:|
| Lens emitter | Two outward-fanning discs curve toward one retained target | 96 | 1,800 | 330 | 0.45 s |
| Convergence chamber | Three slower discs, capital target filter and local splash | 250 | 2,400 | 260 | 1.25 s |
| Pulse projector | Rapid unguided bolts prefer hostile fighters and bombers | 18 | 850 | 700 | None |

The damage column is total launch energy for an undamaged, powered custom
component, split across its pellets. Stock saucers scale emitter energy to
their class's native battery rating; actual health and available power scale
both. Existing physical shields, interception, armor and contact effects
determine applied damage. Pulse projectors target ships rather than providing
automatic ordnance interception.

Emitters consume real stored energy, cool down and accumulate heat. A lost
reactor, bridge, mount, target or obstructed lane prevents launch. Cutting a
charging emitter cancels its charge; supplied repair restores operation.
These energy-fed guns do not require an ammunition store. Stock saucers fire
their fitted components; they receive neither generic invisible batteries nor
the human flagship's automatic nuclear ability.

Disc guidance preserves velocity magnitude, including inherited ship motion,
and limits angular velocity and guidance duration. It never moves a projectile
directly, chooses a replacement target or guarantees a hit. Close-range spreads
narrow and converge sooner so an emitter can hit a nearby narrow hull.
Friendly and terrain obstruction, swept contacts, shields, point defense,
damage, impulses and connected breakup use the existing ordered engine.

Target acquisition uses the existing tactical spatial grid at five Hz, with
cached empty scans and immediate invalid-lock recovery. Guidance follows one
retained lock without a full fleet scan. Existing actor, round and debris
budgets and lifetimes are retained. Round pooling clears every new alien field
before reusing an object for an ordinary shell.

## Save and faction compatibility

Two live armed archives captured from frozen VF-053, Aegis versus Xenohive and
Machine versus Militia, reproduce the complete saved graph and both painted
canvases after 120 more ticks. Both builds initialize the same faction/seed
presentation before capture; the existing unsaved background-star cache is
held equal rather than omitted from the painted-pixel comparison.

A damaged custom ship, active emitter charge and two in-flight discs also
resume the entire saved graph exactly. Invalid new charge and guidance values
reject atomically. New-faction saves require a release that understands Veyra;
older battle formats and combat-rule markers retain their existing behavior.

The pure faction gate compares all 138 original blueprints, compiled hulls,
functional outputs and default paint against frozen VF-053, rather than
replacing historical expectations. All eight new assemblies are connected,
fully powered and equipped with engines, control and their own mounted guns.
The existing 138-entry pre-V3 component-reference archive stays historical;
it does not acquire invented pre-V3 data for the new faction.

## Qualification

All **48 final local runs pass**: 35 primary checks and 13
sustained, scale, host-bridge and standalone checks. They record
3,817 passing assertion lines and
1 expected unavailable-WebGPU-adapter skip in the
Alpha hardware probe. The release report preserves the actual source stamp of
each run and proves that all nineteen application inputs match the frozen
candidate. It binds 33 raw reports to those inputs.

The original 405 golden/evidence files remain byte-identical.
Twenty-four movement, contact, shield, projectile-impact, physical-thruster,
targeting, piloting, repair, wreck, production, capture and supply function
bodies remain identical to VF-053. Nine complete engine, renderer, codec,
physics, performance and Shipyard modules also remain identical. The pure
faction gate additionally preserves all 138 original compiled assemblies and
paint. No actor, projectile, offscreen battle, debris lifetime, contact pass,
fixed timestep, AI cadence or production governor is removed.

Visible faction selection on either side, mirror setup, the seeded First
Contact preset, all eight Shipyard designs, custom deployment and mounted
arsenal readouts pass on desktop and narrow screens. Screenshots were inspected
at 1,280×800 and 390×844. All 146 designs fire and render on both sides, covering
292 actual V3 assemblies. The three new weapons fire real volleys, drain
directional shields and damage hulls; charge interruption, fighter-priority
screening, ammunition independence, friendly obstruction, finite flight,
object reuse and active portable saves pass in modular and standalone builds.
Fully armed saucer capitals also run against Aegis, Imperium and each other
for up to 120 simulated seconds; the raw faction reports retain their complete
observed traces. These checks establish functioning physical combat rather
than equal win rates across faction matchups.

Five three-system battles run 3,600 ticks (60 simulated seconds) with actual
production, relief, destruction and 30-second debris. All state/roster checks
pass. Every complete 120-tick portable continuation matches uninterrupted
combat, including the new Veyra scenario.

| Scenario | Initial ships | Final live ships | Peak sampled rounds | Peak sampled wrecks | Continuation |
|---|---:|---:|---:|---:|---|
| Mixed | 1000 | 905 | 1839 | 498 | Exact |
| Militia | 600 | 359 | 1494 | 609 | Exact |
| Capital | 180 | 1704 | 2325 | 257 | Exact |
| Machine | 1000 | 1219 | 712 | 1546 | Exact |
| Veyra | 1000 | 695 | 2114 | 883 | Exact |

The 1,000-, 2,000- and 5,000-ship comparisons pair frozen VF-053 with this
release using the same native/CPU backend, content, seed, settings and software
browser. Each size uses three alternating pairs, 180 warmup ticks, 180 measured
ticks and 60 rendered frames at a 1,280×800 viewport/DPR 1. All nine complete
state, painted battle and painted minimap pairs match. The largest checkpoint
retains 4,938 engaged, live ships. The following values are the median of three
per-sample mean timings; the raw report retains every measurement and backend.

| Initial ships | VF-053 simulation, ms/tick | VF-054 simulation, ms/tick | VF-053 render, ms/frame | VF-054 render, ms/frame |
|---|---:|---:|---:|---:|
| 1000 | 14.87 | 14.51 | 9.54 | 10.28 |
| 2000 | 26.82 | 28.05 | 11.47 | 12.86 |
| 5000 | 62.67 | 62.12 | 18.95 | 20.12 |

This faction addition is not a claim of a new general performance gain. The
comparison checks retained behavior and records local CPU/Canvas timing. The
compiled host steering, packet preparation and mocked recovery checks also pass.
The existing capital-durability, fighter-dodging, pacing, anchors, thruster,
contact, voxel-impact, faction, pilot, formation, sandbox, specialist, save,
spatial, roster, telemetry and Alpha gates remain successful. Browser and
console checks are clear.

Reports: `tools/perf_evidence/vf054-veyra-modular.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf054-veyra-standalone.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf054-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), and
`tools/perf_evidence/vf054-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

Measurements use local Chromium 151 with software SwiftShader and CPU
simulation. An unavailable hardware WebGPU adapter is reported as a skip;
hardware GPU FPS is not qualified. These observations do not cover hours-long
memory behavior, every faction pair/seed, every user construction or every
historical save. Local results do not establish remote GitHub Actions status.

## Reproduce and rollback

The `tools/perf_evidence/vf054-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
contains every command, environment, output and raw report hash. The existing
Chromium/Puppeteer harness is used because the browser plugin is unavailable.
Serve the modular app, generated standalone and pinned references separately,
then run one browser suite at a time. Representative commands:

```sh
node tools/regress_veyra.cjs
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:53051/ VF_VEYRA_REFERENCE_URL=http://127.0.0.1:53053/ node tools/regress_veyra.mjs
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:53051/ VF_COMPONENTS=1 VF_EDITION=v3 VF_SUSTAINED_TICKS=3600 VF_SUSTAINED_KINDS=mixed,militia,capital,machine,veyra VF_EVIDENCE_NAME=vf054-sustained-rerun.json node tools/regress_v2_sustained.mjs
python tools/build_monolith.py --check
```

CI includes the new pure, modular and standalone faction gates, the frozen
VF-053 reference and the new sustained saucer battle. The harness installs
with `npm ci` in `tools`, which contains the existing committed lockfile.

For rollback, revert the VF-054 commits in reverse order on a normal branch,
rebuild and qualify the restored VF-053 release, then merge normally. Do not
rewrite main. Keep saves and custom blueprints containing Veyra or the new
emitter components with a release that understands them.
