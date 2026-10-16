# Fidelity contract (non-negotiable, applies to every item)

VF069 is a behavior-preserving engine optimization against merged VF068.
Ordered bucket views retain the flat query's row/cell/insertion encounter order
and candidate accounting. Dominion's class views observe ordinary assignments,
invalidate on membership/class changes and retain live team, position, health,
warp and transit checks, including changes after a generator yields. Rebuilding
a grid releases its old class membership immediately.
Projectile row caches reset collectively when a pruned spatial Map is replaced;
unqueried live buckets retain no chain of retired maps. A real garbage-collection
oracle covers map replacement both within and between projectile phases.

Projectile bucket bounds exist only inside a synchronous search batch. Damage,
impulses and ordinary payloads preserve hull origins/radii during that phase;
actual origin writers invalidate bounds before moving, and grid build/insert
changes invalidate membership. An instrumented real-battle audit rejects any
unannounced transform write after a bounds read. The host closes the batch
before deferred damage flush and on exceptions.
Uncertain/nonfinite bounds use the original traversal. Retained buckets run the
original live per-hull and physical narrowphase checks, in the original order.
Destruction ordering is reused only while every encountered body/reference key
is unchanged; equal keys retain stable source order. Force allocation keeps all
four passes, original arithmetic order, live power and surviving mount geometry.
No new save marker, gameplay rule, cadence, cap, balance value or presentation
change accompanies this slice. Complete current and historical state/RNG/pixels
remain required gates; timing gains alone cannot qualify it.

VF068 allocator version 2 saves the fighter production count from its last
scheduled poll. It restores that count independently of the real unit roster,
preserving carrier launches and RNG across a mid-poll checkpoint. Production
governors and the existing 10-tick poll cadence are unchanged. Allocator
version-1 archives retain their original loader behavior and captures; an old
reader rejects version 2 rather than silently discarding the stored count.

From master plan §2, condensed as the working gate list:

VF-045 applies the user's requested heavy-impact correction to V2 only:
contact damage uses the actual swept voxel, and overmatching energy expands
the physical damage footprint (see `docs/V2_PREVIEW.md`). V2 outcomes are
intentionally different from `ef13d8e`; V1 must preserve its complete ordered
state against that accepted baseline. The original historical golden remains
untouched; its already documented baseline mismatch is not a new regression.

VF-047 corrects the V2 strike-craft half-strength damage cliff: the shock
footprint grows continuously between half and full rated hull strength.
Ricochet chips and internal burn/corrosion remain local on fighters/bombers.
Direct heavy hits, near explosions, V1, capital hulls and weapon stats retain
their accepted behavior. V2 battles intentionally change in this damage band;
implementation fidelity compares the same corrected damage rules.

VF-048 adds the user-requested component-grid fleet as an explicit new battle
rule. Its new geometry and component failures intentionally change outcomes
when enabled. Ordinary V1/V2 preserve full state and pixels against the accepted
references. V2 outcome-sensitive gates now pin VF-047; the original VF-045
geometry/steering oracles and accepted V1 reference remain independent. Custom
ships may coexist with native hulls and use distinct blueprint template keys.
No fighter governors, AI cadences, ordered impact paths or performance kernels
are replaced. See `docs/COMPONENT-SHIPYARD.md` for compatibility and rollback.

VF-049 applies the user's explicit V3 request: component ships are the only
new stock designs, with unique faction construction and original faction
paint. This supersedes the VF-048 optional-mode and new-battle V1/V2 preservation
requirement. Geometry, support locations and resulting new-fleet outcomes are
intentional changes; native weapon values, AI/physics rules, ordered arithmetic,
production governors and simulation cadences remain. V3 also fixes idle-wing
coordination taking over guard/escort formations and transfer goals, and keeps
fighter cover with withdrawing wing leaders. Explicit commands and active
combat keep their priorities. Archived V1/V2 retain their
original coordination behavior. Saved physical templates
continue against frozen VF-048, including legacy custom-stat normalization.
V3 native/JS gates compare identical new content and complete state/pixels.
Historical golden files and prior evidence are unchanged.
Compact hull deltas compare complete canonical metadata values so recreated
templates do not duplicate identical fields after loading. Changed nested
data and typed-array bytes remain exact; the physical simulation is unchanged.

VF-050 implements the requested positional thruster physics for new V3 battles.
Mounted force vectors, real mass/center/inertia and bounded jet allocation
replace scalar velocity steering and instant heading changes in that rule.
New movement and consequent combat outcomes intentionally change; weapon
values, impact rules, faction geometry/paint, timestep, subsystem cadences,
production limits and ordered event handling remain. The rule and angular
velocity are saved. Older archives retain their original movement exactly;
reset starts a new V3 battle. Component movement is host-owned on the compute
path, with device shield/contact work retained and recovery integrating once.
Performance comparisons to VF-049 disable only the new movement rule on both
sides, retaining complete state and rendered pixels as the correctness gate.
New-physics native/JavaScript comparisons use identical content and movement.
No actors, projectiles, contacts or wreck lifetimes are cut for performance.

VF-052 applies the user's explicit slow-battleship pacing and warp-anchor
request. New V3 battles use the saved `heavy-v1` rule: class-dependent lower
speed/acceleration/turn rates, real increased capital hull strength, steady
low-speed capital heading control, slower ballistic/guided ordnance and longer
flight lifetimes that preserve useful range. Main battery recovery is slower;
beam and point-defense recovery, physical hit damage, shields, faction designs
and component failures remain. The five transit sites become unarmed capture,
supply/refit and owner-controlled warp anchors. Ordinary outposts retain their
batteries. Arrivals still cross adjacent systems and use collision-safe slots;
losing an anchor during transit redirects to the ordinary lane. These new
combat/capture outcomes are intentional, authorized changes. Older battles
without the pacing marker retain their exact original rules and continuation
against frozen VF-051; reset starts a new paced V3 battle. Performance/correctness
comparisons use the same paced content with native and complete JavaScript
paths. No actors, projectiles, debris lifetimes, contact passes, fixed timesteps,
AI cadences, production governors or unrelated features are removed.

VF-053 implements the user's requested capital survivability and fighter
avoidance correction under the separate saved `warship-v1` combat marker.
New heavy hull ratings increase by class; construction-scale craters, conserved
fractional cell wear, reinforced module/structural casings and a second physical
bridge prevent tiny beam ticks or one exposed control room from melting a
warship. Backup bridges replace existing structural cells inside the same
outline. Native weapon, propulsion, shield and hangar placements, faction paint,
weapon damage/cycles, slow pacing, directional shields, real connected breakup
and lethal fighter hits remain. Attack-pass thresholds clear the existing
avoidance boundary. A swept projectile field lets tactical agile fighters
commit to physical evasive thrust without scanning every shot per fighter;
explicit hold, damage, contact, timestep and AI cadence rules remain. New combat
outcomes are intentionally changed. Archives lacking the new marker retain
VF-052 heavy-v1 or their older rules and exact continuation. Native/JS gates
compare identical new combat content; old goldens and evidence remain intact.

VF-054 adds the requested Veyra Visitors faction: eight original V3 saucer
assemblies and three physical energy-fed emitter components. Limited disc
convergence changes only new disc velocities; ordered swept contacts, shields,
interception, damage, crew, repair, warp and connected breakup remain. Stock
saucers use their fitted emitters rather than invisible generic batteries or
the human flagship nuclear ability. The existing 138 designs, paint, weapon
values, physics, AI cadences, governors and archives remain unchanged against
frozen VF-053. New emitters are available in custom Shipyard designs on either
side. New faction saves require VF-054; old saves retain full continuation.
Historical goldens and evidence remain untouched. Local target acquisition
uses the existing tactical grid at five Hz, including cached empty scans;
guidance uses one retained target without a global projectile/ship scan.

VF-055 applies the user's explicit request for both fleets and their fighters
to commit to the front. New V3 battles save the `frontline-v1` rule. Autonomous
unengaged ships advance toward opposing local fleets; fighters use individual
approach lanes and moving patrols, and active fighters prioritize their own
attack passes over passive bomber-cover positions and Machine foundry parking.
Larger Machine escorts retain their foundry screen; interceptors retain vector
breaks. Uncontested rear guards
are reassigned to the front. These AI decisions and consequent new battle
outcomes intentionally change. Manual commands, sensor/firing limits, actual
thrust, collision, evasion, bomber windows, carrier-loss regroup, staging,
repair withdrawals and legal warp travel remain. Strategic contacts share
the existing tactical spatial grid at five Hz; the chosen IDs and empty
contacts are saved as committed AI memory and isolated from compute probes.
Older live archives retain their original AI and exact continuation against
frozen VF-054 and earlier references. Implementation comparisons use identical
frontline content and complete state/pixels. All 146 ship assemblies, paint,
weapon values, physical rules, cadences, production governors, historical
goldens and prior evidence remain unchanged. No actor, projectile, contact or
debris budget is reduced.

VF-056 implements the user's requested wider fronts and stronger faction
behavior under the separately saved `doctrine-v1` rule. Deterministic wing
cells distribute strategic contacts; Militia uses broad flanks, Veyra paired
convergence, Machines cell focus preferences, and human capitals aligned
firing circles. Local target scoring has a soft per-cell preference; original
sensor eligibility, class/threat/reservation priorities, physical firing,
attack/evasion passes, broadside geometry, bomber windows, staging, withdrawal,
manual orders and legal warp remain. These intentional AI changes affect new
battle outcomes. Complete ordered contact portfolios and cached empty decisions
are saved and isolated from compute probes. Archives without the marker retain
VF-055 and earlier AI exactly. No stock hull, paint, weapon value, timestep,
subsystem cadence, production governor, actor/contact/projectile budget or
debris lifetime changes.

Implementation optimizations preserve ordered arithmetic and original tests:
projectile query caches retain only ordered numeric membership, never chosen
threats; every query evaluates live velocities, lifetime and interception.
Each build invalidates membership while numeric buffers may be reused.
Sparse projectile fields keep the original ordered traversal. Sensor scans
consume ordered bucket views with the same live checks, target reservations
and interception accounting; no contacts are omitted.
Conservative steering circle rejection removes only noncontributing candidates.
Static sweep skipping requires a revisioned, radius-specific empty rectangle
containing the whole center segment; cold, stale or nonempty regions use full
original sweeps, without creating a new certificate in the movement stage.
Arsenal arrays compact stably; repeated eligibility is reused only before a
target can change. Performance comparisons against VF-055 disable only the new
doctrine on both sides and require complete state and battle/minimap pixels.
Default new-AI comparisons use identical doctrine content and native/JS paths.
Historical goldens and prior evidence remain unchanged.

VF-065 implements the user's six-faction military expansion after the merged
Frontier slice: five additive fleets, forty physical hulls and twenty mounted
systems bring the registry to 25 factions and 218 ships. New `sci-fi-v1`
battles use the authored doctrines and finite physical payloads, charge,
shield-fed attacks, disruption, infection, tethers, adaptation, boarding,
decoys and salvage/repair drones. Their outcomes intentionally differ from
VF-064. Actual surviving geometry, power, ammunition, occlusion, thrust,
material damage, fractures and player commands remain authoritative.
Conversion changes control without replacing a surviving hull. Repair spends
nearby real wreck material on existing cells, bounded by pristine density.

VF-065 also contains the user's fighter-magazine correction under the separate
`fighter-safety-v1` marker. Fresh compact fighters consume a failing store once,
damage only its own surviving ammunition cells and emit no cookoff projectile,
collateral blast or cookoff recoil. Small local rendering cues remain cosmetic.
Historical unmarked saves, bomber/capital hazards, ordinary fragments and
normal ammunition logistics retain their recorded behavior.

The exact twenty VF-064 identities and 178 designs, their native/refit compiled
volumes and metadata, and historical save continuation are preservation gates.
Native/ordered-JS comparisons use identical new content and full state/pixels.
Retained performance comparisons load the same actual archived checkpoint on
both sides after preparing the same seeded procedural backdrop; no canvas area
is cropped or masked. Projectile pooling clears payload/guidance ownership
between generations. No timestep, cadence, contact, production governor,
actor/projectile budget or debris lifetime is reduced for this expansion.
Qualification evidence and platform limitations belong to
[the VF065 verification record](VF065_EXPANSION_VERIFICATION.md).

VF-066 applies the explicit all-25-faction hull redesign and larger Shipyard
request under the separate `fleet-hulls-v1` rule. All 218 new-battle stock
outlines, room positions and load-bearing paths intentionally change. Fitted
system counts, weapon values, physical costs, class/world scale, saved fighter
blaster and containment rules, doctrines, actor limits and fixed cadences remain.
Stock grid allocations do not increase. Archives without the marker retain
their original complete physical templates and future production designs.
The earlier VF064/065 preset preservation gates continue to exercise the
historical preset API; new-fleet gates exercise the explicitly versioned rebuild.
Player blueprints are not reauthored. Shipyard construction space increases to
128 cells per side, with the existing physical radius bound and no cropping.
Standalone remains generated from modular source. See VF066_FLEET_REBUILD.md.

VF-067 implements the requested open-space elimination mode and closer capital
engagement under explicit arena state and `capital-line-v1`. Capital goal
postprocessing retains faction phase/memory and physical motion; an absent
marker preserves archived tactics. `spent-hulks-v1` conservatively retires
irrecoverable hulls, preserves pending hazards and finite salvage claims, and
fixes inert charged engines blocking wreck expiry. Historical continuation
keeps its original lifecycle until an explicit player opt-in. These are
authorized gameplay changes, distinct from the escort-query optimization,
which must retain complete ordered state and pixels. Timestep, actor budgets,
weapon values and propulsion rates are unchanged. See
[VF067 lifecycle and qualification](VF067_BATTLE_LIFECYCLE.md).

VF-068 implements the user's larger, more distant warp-in armadas, manual
reinforcements and ongoing carrier launches under arena version 3. Default stock
instance counts and opening geometry intentionally change. Authored scene/roster
counts remain exact. Local arrivals reuse real ships, finite saved stabilization
clocks and existing procedural warp rendering; they are not system travel.
Carrier production uses the existing powered hangars, queues, periods and
500/1,000 fighter governors. No automatic site/home waves or Machine construction
are enabled. Older arena versions retain their exact future and blocked placement.
Weapon values, all 218 designs, miniature blaster fighters, physics, material
breakup, ordnance, shields, actor budgets and 1/60 time are unchanged. See
[VF068 player guide](VF068_OPEN_SPACE_ARMADAS.md).

1. Fixed `1/60` timestep and current subsystem cadences. Render
   interpolation may change presentation, never authoritative combat state.
2. Preserve factions, weapon behavior, directional shields, shield surges,
   nuclear strikes, voxel-supported mounts, connected-component breakup,
   wreck interactions, crew accounting, production, refitting, legal warp
   travel, and manual/sandbox controls.
3. Preserve off-screen battles. Camera/zoom must not change damage,
   collision outcomes, production, targeting cadence, or survival.
4. No silent caps: never drop ships, projectiles, impacts, or destruction
   for speed. Exhausted resources grow/chunk storage, drain work, use a
   correct fallback, or pause with an explicit diagnostic.
5. Balance values stay: the 500/1,000 fighter checks are existing production
   governors. Consolidate into documented config without changing values;
   raising them is a separate balance/scenario change (see
   `docs/LARGE_BATTLE_GATES.md`).
6. No automatic hits, no ignored friendly obstruction, no shortened debris
   life, no undocumented contact-iteration reduction.
7. Ordered gameplay is behavior: CPU iteration order, target reservations,
   RNG consumption, spawn timing, shield depletion, interception, and
   penetration order.
8. Keep a runnable pinned reference + independently switchable backends. A
   failed candidate must not invalidate the stable release.
9. Projectiles: stable compaction only (no blind swap-remove); no globally
   time-sorted solver; no readback removal before consumers migrate; GPU
   impacts need an ordered, revisioned, overflow-handled protocol.

Enforcement: golden fingerprint `a80212f3…4ca4d0`
(`tools/golden/rounds_cpu.json`) bit-identical at every commit; the 8
regression suites green with 0 fail / 0 skip.
