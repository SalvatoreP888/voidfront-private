# V3 component shipyard — VF-050

Open **Shipyard** in the navigation beside the battle. Load any of the 146
legal faction/class designs, or choose **New** and paint your own connected
assembly. Select a part category, rotate a part, mirror it, inspect it, or
erase it. Undo and redo cover whole edits. New drafts have 48 × 32 construction space; Fit centers the entire grid and zoom reaches 800%. Click the grid dimensions to resize
without cropping existing parts. The editor pauses the battle while open.
Choose **Inspect** and drag to pan, including on touch screens. Use the zoom
buttons to reach distant parts on a larger grid. A mouse wheel pans, and
Ctrl+wheel zooms. Arrow keys move the grid cursor; Space/Enter edits; R rotates.

**Deploy ship** adds your blueprint to the current fight on either side, even
when its faction differs from that side's starting fleet. Batch deployment
accepts 1–100 ships per click; it does not impose a total battle limit. Pan to
clear space before deployment. If positions are obstructed, the result reports
the actual deployed count. Ships arrive through the existing warp-in effect.

**New V3 battle** opens battle setup. Every new fleet already uses component
ships, including reinforcement waves and carrier-built fighters. There is no
separate component checkbox or legacy hull selector. Starting a battle replaces
the current fight, as stated beside the button.

Every faction has a distinct connected hull family and its original colors.
**Hull** displays painted exterior plates. **Systems** exposes system colors
for editing; the same distinction is available in the ship interior viewer.
See [the faction construction guide](V3_FACTIONS.md).

Save blueprints in the browser, or export a `.vfship` JSON file to back up or
share them. Import validates the file before changing the draft. Browser-local
blueprints are separate from portable battle saves; the latter embed the
actual component templates, mount state, damage, and component fleet setting.

## Physical parts and systems

Each part occupies whole cells on a 6–128-cell grid. Multi-cell parts occupy
their full rotated rectangle. Each occupied cell contains three real voxel
layers. Parts cannot overlap. A deployable design has
one connected assembly, a bridge, a reactor, and a forward-facing main
thruster. Corridors and frames are real structural connections. Disconnected
sections become physical wrecks through the existing voxel topology solver.

| Group | Available parts | Effect |
| --- | --- | --- |
| Structure | Frame, armor, corridor, heavy armor | Hull strength, mass, protection, and connectivity |
| Power | Reactor, battery, heat sink | Generation, weapon energy storage, and cooling |
| Propulsion | Main thruster, maneuver jets | Acceleration, turning, and lateral control |
| Weapons | Cannon, laser, rail accelerator, missile rack, flak | Independent custom mount aim, cooldown, heat, energy, and real hits |
| Systems | Bridge, shields, sensors, warp drive | Command, bank regeneration, acquisition range, legal system travel |
| Support | Hangar, crew quarters, ammo store, cargo, repair workshop | Carrier production, complement, projectile supply, civilian structure, faster supplied refits |

The full catalogue also includes the arsenal refits and nine exotic weapons;
custom factions can combine them freely. Isolation buses, blast bulkheads and
vent panels protect actual surviving geometry. Part inspection shows mount and
vent directions, and layout checks identify nearby reactor/ammunition risks.
See [dramatic destruction](DRAMATIC_DESTRUCTION.md) for finite stores, reactor
safety, physical counterplay and showcase battles.

Destroying or damaging a part changes its output according to surviving
physical material and HP. Below 25% health a component is offline. Power is
shared by the attached assembly; demand beyond generation reduces output.
Losing one engine reduces acceleration; losing the sensor reduces acquisition
range; losing shields disables the banks. New battles allow reactor warnings,
scram, safe blackouts and stored-energy failures; structural hull loss still
ends the ship. Older saves retain their recorded core-failure destruction rule.

Every block contributes its component's mass. Surviving blocks determine the
center of mass and rotational inertia used for contact and recoil. Detached
pieces retain their block weights, including when wreckage breaks again.
Collision bounds cover the occupied grid and surviving component wrecks;
an empty editor margin does not enlarge every ship's broadphase query.

New V3 movement uses mounted engine forces. Main thrusters push along their
rotation: 0° forward, 90° starboard, 180° aft, 270° port. Maneuver modules have
opposed pairs for braking, strafing and torque correction. Their distance
from the surviving mass center determines turning authority; losing an engine
or jet can leave an imbalance that the remaining drives cannot fully correct.
Repair restores output. Unpowered ships coast with their remaining inertia.
Detached sections inherit drive rotation and local velocity about the mass center.
The controller uses existing class thrust/turn ratings to calibrate engine
strength; weapon and faction ratings are unchanged.

**Flight check → Engine balance** reports forward-thrust offset in grid cells.
**Systems** marks the mass center so engines and jets can be placed knowingly.
Empty editor margins do not change engine strength. Engine force allocation
uses a small cached matrix per hull revision and fixed 60 Hz integration.

Battle saves preserve drive angular velocity and the movement rule. Archives
without that rule keep their former motion. Reset/new battle uses new physics.
Component force integration remains on the host when GPU compute is selected;
GPU contacts and shields continue. This is an arcade fleet controller using
physical mounted forces, without exhaust-obstruction or fuel simulation.

Custom kinetic mounts need surviving ammo storage. Lasers use energy and are
blocked by real hulls, directional shields, terrain, wrecks, and Biters.
Railguns are fixed forward weapons; other custom turrets track independently.
Missiles are unguided demolition rockets. Flak has short-range proximity
bursts. Projectiles use the existing ordered swept-impact, penetration,
ricochet, shield-overflow, impulse, and blast paths.

Construction strengths and masses determine a custom ship's rating relative
to the corresponding faction/class preset. More hull increases mass; more
engines improve the thrust-to-mass ratio. Cell size is fixed by class rather
than shrinking the whole ship to fit a larger editor grid. A physical radius
of 420 remains the supported maximum; oversize imports are rejected before
deployment. This is a stated design bound, not dropped simulation work.

All fifteen faction styles have original connected grid presets. Their
existing class restrictions remain: Militia stops at cruiser, Federation
starts at frigate, and Ancients retains its existing major-hull roster.
Stock component fleets retain the game's distinctive faction weapon rules,
specialist variants, and batteries, now supported by destructible grid
systems. Custom designs use the eight explicit modular weapon families.
Native batteries bind to actual weapon-part cells and lose projectile supply
when their ammo stores fail. Ancient emitters bind to shield components.
Stock Machine designs use armor in place of shield modules, preserving their
shieldless faction kit. A player can add powered shields to a custom blueprint.
A custom ship with a hangar can launch its own faction's fighter design even
when deployed alongside another faction. The existing faction restrictions
and fighter production governors still apply.

This is a fleet-watching sandbox. There is no new crew pathfinding or crew
logistics simulation. Corridors provide structural/power connections; crew
quarters provide the custom ship's initial complement. Cargo is passive
structural payload. The casualty ledger retains its established whole-ship
counting rule.

## Performance and compatibility

Blueprints compile once per design and side into shared typed voxel arrays,
component maps, and support roles. Damage uses the existing copy-on-write hull
path. Component health/output recalculates on the hull's damage revision,
rather than scanning all parts every frame. Editor rendering runs only while
the dialog is open and an edit, resize, pan, or zoom invalidates it.

The release's same-build ordered-JavaScript/native comparisons used identical
component battles, Chromium, CPU/Canvas settings, seed and painted surfaces.
At 5,000 ships, three alternating pairs measured a median 81.85 ms/tick on the
full JavaScript path and 63.62 ms/tick with the retained Float64 kernel, about
22% less simulation time. All state and paired battle/minimap pixels matched.
The corresponding render medians were 19.61 and 20.74 ms/frame, with samples
overlapping; this is a simulation result, not a rendering speed claim.
`tools/perf_evidence/vf048-component-scale-certified.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
include individual samples and actual native/fallback call counts.

The fixed 1/60 simulation, ordered RNG, targeting cadences, physical contacts,
offscreen combat, production checks, and VF-046 Float64 steering kernel remain
in use. No ship or projectile sampling is introduced. The established 500/1000
fighter production governors remain unchanged. The builder embeds the same
component code and CSS into the standalone HTML.

Component mode deliberately has new geometry and component failure behavior.
It cannot have identical battle outcomes to ordinary V2. Ordinary V1/V2 use
their previous models and save keys, and omit the new rule when it is off.
The independent accepted ordinary-V2 comparison is VF-047
`7a719fd7f088e8a9f251fe6ae175027b4d7a7644`, which fixes the previously reported
fighter damage cliff. Historical geometry oracles and the accepted V1
reference remain pinned. The original historical golden is not overwritten.

## GitHub options reviewed

These repositories were fetched read-only and their READMEs/licenses reviewed.
No third-party engine, code, dependency, game art, or Cosmoteer asset was copied
into the game. The scope is these four relevant projects; it is not an
exhaustive search of all open-source software.

| Project | Reviewed commit | License | Assessment |
| --- | --- | --- | --- |
| [Matter.js](https://github.com/liabru/matter-js) | `b8ee71cd7f9b49f53639ddaedd6254f1929bcbe5` | MIT | Useful browser compound-body reference; replacing ordered contacts would change outcomes |
| [Planck](https://github.com/piqnt/planck.js) | `93dd64df0fd2e5388551b159bebc6306e7af580a` | MIT | Box2D-style JS/TS physics; same solver migration risk |
| [Rapier](https://github.com/dimforge/rapier) | `846c463e47ef654d6a6ce6fa0e455f3a1e98c2ec` | Apache-2.0 | Strong Rust/WASM option; bindings now live in the main repository; additional build/runtime boundary |
| [PixiJS](https://github.com/pixijs/pixijs) | `5b41ee37fd36c61e089113345a8f12cf1c3323cf` | MIT | Useful high-volume 2D rendering option; current Canvas/WebGPU backends already own rendering |

The implementation uses a small original compiler and Canvas editor to fit
the current solver, save format, and portable single-file distribution.
Cosmoteer's grid/component construction is the requested design inspiration;
this is an original implementation for Voidfront's fleet sandbox.

## Verification and rollback

`regress_components.cjs` checks every legal preset, connectivity, occupancy,
part support, reactor output, rotation, and malformed inputs.
`regress_shipyard.mjs` exercises the visible build/save/import/export/deploy
flow on desktop/mobile, all custom weapon families, real part destruction,
physical fragments, distinct custom bases of one class, malformed-save
transactionality, exact portable continuation, and an analytic unequal-mass
two-block body's center of mass and inertia.

The existing physical-impact and all-faction suites accept `VF_COMPONENTS=1`
to run their unchanged combat assertions against component hulls. The same
switch in the sustained suite covers normal reinforcements/production and
complete save continuation during three-system fights.

V3 compares complete state and painted pixels between the native steering
kernel and the same build's ordered JS path. Archived battles also compare
120 committed ticks against frozen VF-048 physical templates. New stock
geometry intentionally changes battle outcomes. Software Chromium timings do
not establish hardware GPU throughput or promise a device's FPS.

Old battle saves still embed their own physical hulls, component health and
mount state. Their hull damage is never regenerated from a new stock design.
Custom saves retain their original mass/output basis, so updated stock presets
do not silently change a saved custom ship's statistics. Starting or resetting
an archived battle creates new V3 fleets. Browser-local blueprints and battle
slots keep their existing storage keys.

For a release rollback, restore commit `8269b4a` (VF-048) and rebuild its
standalone file. Export newer saves before returning to an earlier executable;
that executable does not understand the V3 edition flag. A rollback removes
the new fleet defaults and V3 designs, while preserving the separate VF-047
fighter impact correction.

## Veyra Visitors (VF-054)

Choose **Veyra Visitors** in either faction selector in **V3 Battle**. The
**First contact** setup under reusable battle setups pits the Visitors against
Terran Aegis. Shipyard's **Load design** library includes all eight saucers,
from the Glimmer scout to the First Contact mothership. Their silver hulls,
mint lens rings and violet centers are painted connected components.

The weapon palette adds **Lens emitter**, **Convergence chamber** and **Pulse
projector**. Lens emitters charge paired discs that fan outward and converge
on one retained target. Convergence chambers charge slow triple-disc salvos
for larger vessels. Pulse projectors prioritize fighters and bombers; they
fire physical bolts rather than intercepting ordnance. All three need power
and intact mounts, and can be fitted to custom designs of any faction.
Damage, friendly hull obstruction, shields, terrain and point-defense still
apply. Guidance does not grant another target after losing its original lock.

New Veyra saves include charge, cooldown, mount health and in-flight disc
guidance. Earlier executables cannot load this new faction. VF-054 continues
existing faction saves without regenerating their designs or changing their
combat rules.

Frontier Defense Command adds eight editable stock hulls and four physical kinetic mounts to the full catalogue. The [Frontier guide](FRONTIER_DEFENSE_COMMAND.md) explains their charge, finite ammunition, recoil and counterplay.
