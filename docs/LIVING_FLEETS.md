# Voidfront — Living Fleets

The 2026-11-09 update takes the fleet sandbox toward ships whose construction
matters in combat: real hull contacts, mounted propulsion, local resources,
working interiors and deliberate component attacks. The art is original;
Cosmoteer is a reference for the experience, not an asset source. The shipped
build is still `Voidfront_Ancients_Ascendant.html`, with the same modular source.

## Playing the update

**Stage a battle** now includes **Grand armada**, a finite 1,024-ship encounter,
as well as the three smaller authored scenes. Use **Fleet view** for context,
then zoom toward a capital. **Auto interiors** opens its working rooms when a
construction cell reaches 5 screen pixels and closes them below 3.5 pixels.
You can choose **Armored exteriors** or **Open interiors** explicitly; the choice
is remembered. **Systems** in the cinema dock opens the physical layout.

Select attackers, inspect an enemy, then choose **Suppress weapons**, **Disable
engines**, **Disrupt power**, or a specific component. The guns aim at surviving
material in that system. Shields, intervening armor, range, traversal and actual
projectile travel still determine what gets hit. These are aiming orders, not
guaranteed component damage. Orders survive portable saves.

Shipyard now previews rooms, service networks and mass/thrust. All 226 stock
faction/class layouts have connected service paths. The fourteen automatic
Militia fighter conversions are checked after their blaster refit as well. Stock refits replace the
minimum obstructing armor on existing occupied cells with corridors; they do
not add hull cells. User-authored blueprints retain their construction and its
faults. A cut corridor can isolate weapons, drives, magazines or batteries.

## Simulation and systems

New battles record `physics: rigid-v2` and `systems: routed-v1`. Rapier2D **0.21.0**
is vendored with its WebAssembly and Apache-2.0 notice inside both distributions.
No CDN, network fetch, global installation or external WASM file is required.
`tools/build_rapier.mjs --check` verifies the pinned, reproducible vendor.

The simulation keeps the fixed 1/60-second step. The zero-gravity solver uses
six iterations, up to four CCD substeps, restitution 0.1 and friction 0.35.
Merged rectangles cover the exact occupied hull columns, including holes and
concavities. Damage changes collision geometry, mass, center of mass and polar
inertia. Ships and wrecks share the same contact world; terrain remains fixed.

Assisted flight asks for acceleration and heading, then allocates only the
forces and torques available from surviving, powered, mounted thrusters.
Braking spends thrust; it does not erase velocity. Point impulses cause recoil
and rotation. Projectile mass and launch recoil use velocity relative to the
rotating muzzle. Gentle hull contacts exchange motion. Contacts faster than
3 world units/second along the normal also deliver localized hull damage:
`0.02 × 0.5 × reducedMass × (closingSpeed² − 9) × (1 − 0.1²)`.
The incoming energy budget is shared between two movable bodies.

Power generation, finite stored energy and accessible ammunition belong to
connected surviving floor networks. A disconnected battery can keep its local
room alive until its real charge runs out. A magazine across a severed route
cannot feed the gun. Reconnecting the route restores access. Native faction
capacitors and reserve limits continue to apply alongside physical resources.
Crew movement samples real floor paths for presentation; individual crew
logistics and pathfinding are not simulated as gameplay agents.

## Rendering and engine boundaries

- `46-living-physics.js`: solver, hull colliders, impulses and restorable world.
- `47-routed-systems.js`: topology, local energy/ammunition, drive limits.
- `48-room-art.js`: original rooms, doors, equipment, turrets and sampled crew.
- `49-living-ui.js`: inspection, component orders and construction overlays.
- `45-cinematic-engine.js`: cached projectiles and batched Canvas transforms.

Close views show consoles, reactors, ammunition, bunks, drives, doors, powered
lights, crew paths, rotating turrets and timed recoil/charge. Actual removed
material is transparent in exterior, interior and distant hull views. Subpixel
hulls use small cached textures instead of rebaking invisible plating; tiny
nozzles and idle shield decoration yield to the fleet. Projectiles interpolate
for display and use cached sprites; physical rounds remain ordered and intact.
The Canvas path shares a world transform rather than saving/restoring state per
common round. The WebGPU renderer retains its direct textured-quad path.

Routed plans precompute equipment/storage indices; structural tiles are not
rescanned as active equipment each tick. Unchanged bodies avoid duplicate
shape/mass synchronization. The host retains AI, weapons, shields, damage,
production, warp, campaign and ordered projectile processing. The new physics
uses CPU/WASM; WebGPU rendering remains an independent option. Old WebGPU
motion/contact implementations remain available to archived battle rules.

Decoration is bounded: 256 sampled crew, 800 room lights, 96 projectile/effect
sprites, 1,000 effects per frame, and the existing 24-source audio budget.
**No ship, physical projectile, collision, ammunition or wreck-lifetime cap was
introduced.** Reduced motion/flash and crew preferences govern decoration.

## Saves and rollback

New physical worlds use forward-incompatible **save schema 3**. It records the
exact Rapier snapshot, runtime/rule versions, body/collider mappings, collision
history and per-part energy. Restoring the snapshot preserves solver contact
state rather than rebuilding an approximate world. Invalid versions, mappings,
resources and component orders are checked before the battle changes. A schema
3 payload cannot masquerade as schema 1 or 2. Older readers reject schema 3.

Schemas 1 and 2 retain their stored legacy rules and integration. Opening an old
save does not convert its fight. A new setup uses the updated defaults. For an
explicit historical-rule session, open `?legacy=1`; historical projectile golden
suites do this automatically. Keep a portable old save to return to that rule
set. A running rigid world cannot be downgraded by stripping its version marker.

## Verification and measured limits

The baseline repository commit is `ae67941ac1c1d11d266e6fe4bcb1b7a15614efd2`;
the candidate is the current worktree, identified by `tools/build_manifest.json`.
The preceding Cinematic Update was retained as a complete HTML baseline.
Historical golden expectations were not edited.

- Physics/system core: 21 checks for exact collider coverage, momentum/energy,
  hard/gentle and glancing impacts, insertion order, asymmetric inertial motion,
  high-speed CCD, torque, exact solver restore,
  severed routes, local battery depletion, reconnect and read-only inspection.
- Browser journey: stock connectivity/mask preservation, real weapon fire,
  interior rendering, full-save/RNG preservation, exact continued battle state,
  atomic malformed-import rejection, targeting, mobile/focus/pause behavior,
  construction overlays and all 1,024 physical actors. Modular and standalone
  distributions are tested separately.
- Legacy comparison: 48 ships, seed 54054, 720 fixed ticks, complete canonical
  save and RNG identical to the prior Cinematic build, with no excluded fields.
  Full-save SHA-256: `1b3b0654faf05befcacc3e3649c3b943a8169e05ef474f2ffcaa1c6f8ed43246`.
- Optimization comparison: same 48-ship fight for 360 ticks; complete save/RNG
  identical. A separate genuinely firing 1,024-ship fixture, with RAF disabled,
  120 warm-up + 120 measured ticks, also produces the same complete save:
  `f786dea2c8a0d53732ab778aac6b03d9eaa3f3442ac0bbd6288a9dc8a5775ecc`.

In the final controlled 1,024-ship comparison, median movement fell from
**27.0 to 17.8 ms**, and warmed fleet render from **86.5 to 58.8 ms**. Complete
tick median was **62.2 versus 53.5 ms**, and p95 was **108.4 versus 91.9 ms**.
These are one paired software measurement, not hardware GPU results or an
overall frame-rate qualification. Both builds include the same center-of-mass
and contact-manifold corrections. Raw measurements and profiles are in
`_scratch/living/corrected-paired-{before,after}/`; the earlier baseline and
candidate artifacts are retained alongside them.

The sustained 300-tick combat fixtures deployed 1,024 and 2,048 real ships.
Every ship fired, with peaks of **3,052** and **5,939** live paid projectiles.
Both kept finite state, exact rosters, zero projectile velocity drift and no
browser errors. They demonstrate simulation coverage at scale. **Hardware GPU,
60 FPS, and a long-duration qualification of the new solver remain unqualified.**
Earlier large-fleet soak evidence applies to earlier rules, not rigid-v2.

The final browser journey passes **29 checks in each distribution**. Component selection is checked against the actual rendered outline, including
canvas letterboxing. The
existing input journey passes all 148 checks in each distribution; cinematic
presentation/audio/replay passes 16 and encounter staging passes 42. The
physical render-parity fixture matches full pixels, HUD/ARIA, complete saves
and RNG at three zoom levels and three interpolation fractions, including
cutaway/reduced-flash mode, in modular and standalone builds. The legacy codec
journey passes byte-exact round-trip and continued-battle fingerprints. A real
schema-1 archive from the frozen VF048 build loads with and without its optional
player metadata, and stays on legacy physics; schema 2 does too.

The complete core workflow passes **72 of 73 gates**. The remaining Rust embed
reproducibility failure is the previously reproduced custom WASM name-metadata
mismatch; the executable-kernel parity gates pass. The historical projectile
golden also retains its known baseline failure: actual
`18505cf69efd321cc21ca60b764aaf2627b009136084338537ee859cee0bcf69`, pinned
`f315a2f517d735fd11c419225accb77de248f2912a1732fc77c46238e339eac9`.
That same actual fingerprint was measured on untouched HEAD and the preceding
build. Expectations were not repinned. Raw final logs and exit codes are under
`_scratch/living/final-gates/`; these failures are not reported as passing gates.
The isolated source-extraction fixtures were updated to declare legacy rule
flags and include the real refactored helpers; their assertions are preserved.

The review clip records actual live play and battle audio at 960×600, about
15 encoded frames/second, for 20.76 wall seconds. The simulation advances 20.72
seconds (0.998×); the conversion to MP4 preserves timing. It shows the real
48-ship encounter, a following interior view and the armored exterior. The
1,024-ship still is a separate, unmodified authored Grand armada after 360 ticks.
Recording receipts and original WebM are in `_scratch/living/media/`.

Fresh Steam/Cosmoteer reference pages were blocked by network policy. Design
used the repository's prior research and general familiarity; no fresh visual
comparison with those pages is claimed. The managed Chromium local-file policy
also blocks `file://`; the self-contained artifact is tested over loopback HTTP.

Run one suite at a time:

```bash
npm ci --prefix tools
node tools/build_rapier.mjs --check
node tools/regress_living_core.mjs
node tools/serve.mjs 8742
# In another terminal, with the server running:
CHROME_BIN=/usr/bin/chromium node tools/regress_living_update.mjs
CHROME_BIN=/usr/bin/chromium node tools/profile_living_fleets.mjs
python3 tools/build_monolith.py --check --manifest tools/build_manifest.json
```

The core and vendor gates are registered in `core`; the browser journey joins
`smoke` and standalone compatibility. No deployment or release publication is
part of this work.
