# Architecture (current source, 2026-10-16)

The source of truth is `modular/`. `tools/build_monolith.py` generates
`Voidfront_Ancients_Ascendant.html` in the ordered `INPUTS` list and records
input/output SHA-256 values in `tools/build_manifest.json`. Never edit the
standalone artifact by hand. [Current status](VF_STATUS.md) separates source
capabilities from qualification; [VF-061 verification](VF061_VERIFICATION.md)
records destruction and faction expansion checks.

VF065's source registry contains 25 factions and 218 stock assemblies. The five
new eight-ship modules and 20 mounted systems complete the six-faction content
inventory alongside Frontier; its required software qualification is complete.
See [VF065 verification](VF065_EXPANSION_VERIFICATION.md) for source freezes,
completed observations and platform limitations. VF069 engine qualification is
tracked separately in [the current verification record](VF069_VERIFICATION.md).

## Runtime modules

Scripts are classic scripts loaded in shell/builder order, not numeric filename
order. Shared modules expose explicit APIs; `03-main.js` remains the authoritative
world and compatibility facade.

| File | Responsibility |
|---|---|
| `modular/js/01-compute.js` | `GpuContext` lifecycle; `ComputeEngine` motion, contact and topology passes; full/compact readback and CPU topology reference |
| `modular/js/02-renderer.js` | `GPUCanvas2D`, batched WebGPU drawing, texture atlas pin/reclaim/version handling and renderer resources |
| `modular/js/04-engine-core.js` | DOM-free command validation, snapshot and resource contracts; does not run a second simulation |
| `modular/js/06-v2-core.js` | Deterministic topology/query/typed-data kernels and compression-worker source |
| `modular/js/05-save-codec.js` | Versioned full/compact snapshots, validation, migration and restore contracts |
| `modular/js/07-v2-assets.js` | Faction/class identity and historical-save asset identifiers |
| `modular/js/09-performance-core.js` | Ordered query/contact/steering acceleration; embedded Float64 WebAssembly and JS fallback |
| `modular/js/10-component-core.js` | Blueprints, connected stock assemblies, physical support/output, mounted thruster analysis and arsenal definitions |
| `modular/js/12-battle-pacing.js` | Versioned speed, acceleration and durability calibration |
| `modular/js/13-combat-refinement.js` | Warship durability and ordered physical projectile-threat navigation |
| `modular/js/14-veyra.js` | Saucer fleet, native weapons and lens-disc guidance |
| `modular/js/15-frontline.js` | Versioned strategic navigation and distributed approach lanes |
| `modular/js/16-damage-presentation.js` | Read-only damage cues derived from actual component/voxel state |
| `modular/js/17-fleet-teamwork.js` | Fleet support/commitment decisions using observed local contacts |
| `modular/js/18-input-controller.js` | Keyboard routing, Help focus containment/restoration and modal shortcut isolation |
| `modular/js/19-hud-metrics.js` | Raw visible-frame timing and bounded frame-time statistics |
| `modular/js/20-custom-factions.js` | Portable faction schema, stable roster identities/history, validation and local storage |
| `modular/js/21-combat-presentation.js` | Read-only procedural effects, actual-thruster presentation, pose interpolation and the versioned flight-controller calculation |
| `modular/js/22-fleet-studio-ui.js` | Faction/roster editing, scene composition/packages and ship-trial controls |
| `modular/js/23-destruction-core.js` | Versioned reactor failures, finite magazine/engine reserves, fragment hazard transfer and physical wreck contacts |
| `modular/js/24-faction-expansion.js` | Three faction identities, 24 authored blueprints and exotic weapon/safety component definitions |
| `modular/js/25-exotic-arsenal.js` | Material anchors, conductive paths, tethers, stress and claims on existing wrecks; persisted physical weapon state |
| `modular/js/26-catastrophe-presentation.js` | Bounded read-only hazard/effect rendering, editor risk inspection and causal timeline presentation |
| `modular/js/27-frontier-fleet.js` | Frontier identity, eight authored assemblies, four finite mounted kinetic systems and local combined-arms doctrine; `frontier-v1` |
| `modular/js/28-prismatic-synod.js` | Eight open ceramic assemblies, four physical shield/energy systems and local shield-first advance/withdrawal; `synod-v1` |
| `modular/js/29-obsidian-dominion.js` | Eight broad casemate assemblies, four slow naval systems and local capital wall/screen doctrine; `dominion-v1` |
| `modular/js/30-free-worlds.js` | Eight utility assemblies, four raiding systems, real decoy references and contacted-reactor disruption; `freeworlds-v1` |
| `modular/js/31-sporehost-communion.js` | Eight hollow graft assemblies, four physical systems and finite contact infection, local corrosion and powered tendons; `sporehost-v1` |
| `modular/js/32-assimilation-conclave.js` | Eight asymmetric polyhedral assemblies, four systems and bounded adaptation, boarding, grappling and material-fed drones; `conclave-v1` |
| `modular/js/33-sci-fi-fleets.js` | Additive five-fleet catalogue/identity/doctrine registration, exact canonical worker validators and `sci-fi-v1` snapshot boundary |
| `modular/js/34-sci-fi-arsenal.js` | Stable fixed-tick dispatch to the three stateful controllers; transactional validation/restore and read-only local status |
| `modular/js/35-sci-fi-presentation.js` | Read-only procedural weapon, charge, contact and persistent-state cues; reduced-motion/flash support |
| `modular/js/36-sci-fi-resource-host.js` | Real power/ammo spending, ownership transactions, governed physical decoys/drones, finite wreck salvage and surviving-cell repair; `sci-fi-resources-v1` |
| `modular/js/37-sci-fi-inspector.js` | Pure selected-body arsenal and counterplay rows derived from actual mount, shield and controller resources; no simulation writes |
| `modular/js/38-fleet-hulls.js` | Versioned physical stock hull profiles and connected component placement for all 25 fleets; `fleet-hulls-v1` |
| `modular/js/39-capital-tactics.js` | Pure contact-relative capital station tightening and mounted-weapon facing, preserving faction phases and physical motion; `capital-line-v1` |
| `modular/js/40-arena-armadas.js` | Pure ordered stock-armada planning, physical opposite-edge packing and collision-safe local reinforcement slots; arena version 3 |
| `modular/js/03-main.js` | Authoritative state, fixed tick orchestration, combat/damage, production/campaign, scene/HUD/audio and test/restore hooks |
| `modular/js/08-v2-ui.js` | V3 Battle workspace, persistence/import/export and responsive setup controls |
| `modular/js/11-shipyard-ui.js` | Component editor, blueprint storage/import/export and deployment |
| `modular/index.html` + `modular/css/` | Shell, accessible controls and six stylesheets |
| `modular/launcher.py` + `Voidfront.cmd` | Loopback launcher, Chromium discovery, ports 8099–8110 and no-store serving |

`modular/js/shaders/{motion,topology,bridge}.wgsl` contain the extracted shader
sources. `01-compute.js` embeds their runtime strings; `tools/regress_wgsl.mjs`
checks motion/topology source/string/layout consistency, while bridge contracts
are covered by their compute suites. The monolith embeds the classic JS
modules, so the browser does not fetch the WGSL or compiler toolchain at runtime.

## GPU and host boundaries

- **Shared GPU ownership is implemented.** `VoidfrontCompute.GpuContext` owns
  adapter/device negotiation and device-loss listeners. Compute and rendering
  accept an injected context; disposing a borrower releases its resources
  without destroying the shared device. Factories retain standalone ownership
  paths. The host coordinates backend switches, loss, recovery and CPU/Canvas
  fallback; selecting a backend is not evidence that it actually ran.
- **Compact motion bridging is implemented.** GPU motion uses 96 Float32 values
  per actor (384 bytes), while `motionCompact()` projects 25 values (100 bytes)
  per actor into persistent view/readback buffers. `VIEW`, `VIEW_SRC` and
  `CONSUMERS` declare the host consumer contract; full-motion readback remains a
  fallback and comparison path. This reduces motion result transport; host
  gameplay authority and uploads still exist.
- The host remains authoritative for target/weapon decisions, ordered physical
  impacts, component/voxel damage, construction, campaign travel and wrecks.
  Cached/native kernels accelerate ordered work without changing its iteration,
  RNG or fixed `1/60`-second tick semantics. Keep one authoritative world.
- Renderer atlas pages used by an unsubmitted frame are pinned. Submission and
  reclaim boundaries protect queued geometry; mutable art has explicit versions.
  This source capability does not establish hardware performance or universal
  visual correctness.

## State, saves and derived data

`unitRoster` maintains per-team fighter counts and bastion sets transactionally.
Projectiles use stable tombstone compaction and a generation-safe pool; retained
targets carry generation guards. Static obstacle uploads are revisioned.

VF069's ordered bucket views and Dominion class-query groups are disposable
engine data. They preserve row/cell/insertion order and live target eligibility;
grid rebuilds release old class views. Empty retained cells bypass projectile
bound construction, and Map replacement resets row caches collectively so live
buckets retain no chain of retired Maps. A real GC oracle verifies release.
Projectile bounds are scoped to the
fixed-geometry projectile phase. Damage and impulses do not move hull origins
during that phase; actual origin writers invalidate bounds, as do spatial
build/insert changes. The batch closes before deferred damage and on exceptions.
The mutation audit exercises warm bounds, invalid writes and real guarded motion.
Destruction-controller body ordering is reused only while full source membership
and reference keys remain unchanged. None of these caches enters a save.

The save codec captures committed snapshots, stable IDs/generations, physical
hulls, projectiles, damage, orders, RNG and versioned rules. Restoring reconstructs
derived indices/caches through the host facade. Current V3 fleets use connected
component assemblies; old battles retain stored geometry/loadouts and recorded
rules. Rejected imports must leave the live battle intact. Import byte/entity
budgets are separate from physical-shape and prototype-key validation.

`catastrophe-v1` and `exotic-v1` rules opt battles into the expansion. Their
snapshots preserve finite stores, active fuses, surviving protection, material
anchors and wreck identities. Markerless archives retain their recorded combat.
The controllers operate on host-owned bodies and route damage and point impulses
through the existing combat paths. Presentation consumes those observations
without advancing simulation or consuming its RNG.

### VF065 state and physical resource boundary

Fresh V3 battles store matching `sciFi: 'sci-fi-v1'` markers in their rules and
authoritative save extras. `sciFiState` contains the top-level version and the
independently versioned Free Worlds, Sporehost and Conclave controller stores.
Synod and Dominion retain their bounded charge/burst state on the ordinary
physical mount records. Their module versions identify their definitions;
they do not introduce a second world or timestep.

| Controller store | Committed data and consequences |
| --- | --- |
| `freeworlds-v1` | Actual decoy body IDs/generations and expiry; contacted reactor part IDs, bounded disruption and attribution. |
| `sporehost-v1` | Surviving contact cells, paid deposited budgets, consumed biomass, elapsed/required conversion work, finite corrosion and tendon rest lengths/support. |
| `conclave-v1` | Actual tractor/boarding cells, finite pod payload, progress, bounded category memory/expiry/heat, real drone IDs and consumed salvage/repair stores. |

The host observes real swept contacts and supplies the actual mutable paid
projectile to the appropriate controller. Shield contacts prevent planting,
including the hit that exhausts a bank. A delivered payload zeroes its remaining
contact budget, so penetration or repeated notifications cannot spend it twice.
Missing material, destroyed supports, occlusion, restored shields, power loss,
scram, transit and range have mechanic-specific cleanup or regression effects.

`36-sci-fi-resource-host.js` changes existing bodies through host callbacks.
Salvage removes real wreck material priced by its component density; repair
spends the same units to raise HP only on surviving material, never rebuilds
deleted cells and has no initial free reserve. Ownership conversion updates
team/roster/obsolete orders while keeping the same damaged hull, mass, inertia,
components and magazine inventory. Decoys and drones are actual registered
bodies with governed production, saved identities and physical lifetimes.

Pure module factories serialize the same validators into the save worker.
Validation checks exact versions, bounded numbers and cross-references to
saved bodies, generations, installed mounts and live cells before applying a
world. Historical VF064 battles lack these markers and retain their original
continuation; loading them does not add a controller, new loadout or doctrine.
The preservation oracle is the actual merged VF064 source, all 20 identities
and 178 blueprints/refits/physical outputs, rather than a regenerated golden.

The independent `fighterSafety: 'fighter-safety-v1'` marker enables local
fighter-ammunition failure containment in fresh V3 battles. It is checked
separately from `sciFi`; unmarked saves keep their historical magazine behavior.
The [fighter correction report](VF065_FIGHTER_COMBAT_FIX.md) records its
published-engine reproduction and targeted evidence.

Presentation reads committed controller `renderData()` and body-local `status()`.
Transient cues may be culled or reduced for drawing; physical actors, ordnance,
contacts, lifetime, damage and resource work are never dropped for performance.

The steering/contact WebAssembly is compiled from first-party
`tools/steering-kernel.ts` with pinned AssemblyScript; `--check` in
`tools/build_steering_wasm.mjs` verifies the embedded bytes. Compilation keeps
Float64 arithmetic and disables fast math. The corresponding JS path is retained
for exact parity and fallback checks.

## Extension and validation boundaries

Input and HUD timing are extracted responsibilities; they do not transfer world
state or advance combat. Additional extractions should preserve state, fixed tick
order, RNG consumption and the `root.__test`, `root.__compute`, `root.__v2` and
`root.__shipyard` compatibility surfaces. Complete snapshot continuation and
native/JS state/pixel checks are stronger gates than isolated helper tests.

Use the named serial profiles in [README](../README.md#test). CPU/Canvas,
software WebGPU, unavailable GPU checks and real hardware results are distinct.
Historical performance documents describe their pinned implementation only.
The proposed `src/engine/...` tree in [the master plan](VOIDFRONT_MASTER_PLAN.md)
is a roadmap, not this repository's module map.
