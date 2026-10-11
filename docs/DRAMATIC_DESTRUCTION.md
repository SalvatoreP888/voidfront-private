# Dramatic destruction and three new factions

Start a new V3 battle or reset the sector to use the expansion. Existing saves
keep their recorded rules. All factions remain freely selectable on either side.

## Try it

Open Fleet Studio, choose Battle builder, then prepare one of the five
Destruction showcases and select Watch this battle:

- **Bad Magazine Placement:** compare exposed and protected reactor/ammunition
  layouts, with the same seed and opposing hulls.
- **Storm Crossing:** watch planted Stormglass relays and lightning circuits.
- **Cut the Hangar:** test Loom hooks and cuts against physical carrier sections.
- **Return to Sender:** let the Court use wreck mass as ammunition.
- **Three-faction Lab:** choose repeatable pairings of the new factions.

Shipyard offers every weapon and safety component to custom faction rosters.
FRONT points right at zero rotation. Part inspection shows mount direction and
vent direction. Layout warnings describe nearby hazards and obstructed vents;
they do not replace the actual damage simulation.

Use **Perf** in the header while a battle runs at **1×** to inspect FPS,
frame-time spikes, actual simulation speed, live ship/projectile counts and the
active rendering backend. A sustained 60 FPS battle needs frames around
16.7 ms and actual simulation speed near 1×. Qualification measurements and
their tested hardware limits are recorded in [VF-061](VF061_VERIFICATION.md).

## Build for a dramatic fight

Reactors can enter a warning window before breaching or melting down. Select a
ship and use SCRAM REACTORS, or use the safety controls in Fleet Studio's Ship
trials. Automatic safety attempts to arrest supported failures. Manual control
allows an intervention window. Scramming sacrifices reactor output: a surviving
secondary reactor can keep the ship fighting; a safe blackout leaves it drifting.
Supplied refits can restore stopped reactors and replenish safe magazines.

Magazine reserves are finite. Empty stores cannot cook off. Damaged stores can
spend their remaining ammunition in a limited series of bursts. A clear outward
vent directs the discharge; an obstructed vent damages its own hull. Blast
bulkheads attenuate local pressure, and isolation buses interrupt conduction.
Protection remains attached to its actual surviving cells after fracture.

Detached sections keep their mass, movement, remaining stores and active fuses.
Surviving engines can thrust using a finite residual charge. Fast wreck contacts
use swept material checks and apply opposing point impulses; resting overlap
does not repeatedly manufacture impact damage. AI can avoid nearby wrecks while
manual orders keep priority.

Expansion fractures inherit live spin and velocity at the section's real center
of mass. Wreck rotation and static contact impulses use that same center. New
penetration and shield impacts transfer the momentum actually removed from a
surviving round; shields slow partially absorbed shots and intercept allied
cookoff shrapnel. Native, custom and exotic projectile launches inherit live
muzzle motion and apply the opposite initialized round momentum at the mount.
Paired volleys share the pre-volley motion. Markerless archives retain their
original physics.

Directional shields show contact ripples, remaining reserve, failed sectors,
hit delays, reboot, recharge, lost power and lost emitters. Select a ship to see
its four bank states and choose a recharge priority. Reduced flashes retain
sector outlines and recovery information. Shield art reads the real bank state
and never changes battle time, energy or random outcomes.

Ship trials list the causal failure timeline, including later failures in
detached sections after the original ship leaves the battle. Edit the trial ship to return to
the offending part, retry with the same seed, or return to the prior battle.
Reduced flashes keep hazard outlines and weapon paths visible. Cinematic
slowdown is optional and bounded; selecting a speed manually takes priority.

## New factions

| Faction | Ships, from fighter to flagship | Weapon behavior |
| --- | --- | --- |
| Stormglass Assembly | Spark, Needlestorm, Relay, Arcwarden, Stormfront, Fulminant, Thunderhead, Tempest Crown | Arc-Fork uses a finite lightning chain. Stormseed plants interceptable relays on actual material. Corona Cage needs two distinct surviving seeds and a conducting hull path. |
| Meridian Loom | Shuttle, Bodkin, Weft, Hemcutter, Selvedge, Unraveler, Spindle, Grand Loom | Keelhook pulls both connected bodies. Cross-Stitch cuts material crossing its swept filament. Ripcord stresses a real supporting connection, making exposed pods vulnerable. |
| Inertial Court | Measure, Plummet, Plumbline, Moment, Fulcrum, Counterpoise, Ballast, Stillpoint | Vector Brake opposes contact motion according to mass. Tidal Yoke applies opposing forces through two material tags. Periapsis captures, accelerates and releases an existing wreck. |

Shields and intervening material block applicable contact weapons. Cutting
anchors, losing mounting support, breaking conducting paths and removing available
wrecks provide physical counterplay. The Court cannot create phantom ammunition
on a debris-free battlefield.

The portable save includes stores, fuses, attribution, planted anchors, charged
links, captured wreck identities and temporary cinematic speed restoration.
Malformed expansion state rejects before replacing the running battle.
Verification and its platform limits are recorded in [VF-061](VF061_VERIFICATION.md).
