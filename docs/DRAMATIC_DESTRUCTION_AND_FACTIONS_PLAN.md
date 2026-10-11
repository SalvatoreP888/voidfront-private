# Dramatic destruction and three original factions

Status: proposed design and implementation plan; gameplay implementation has not started.
Baseline: `4bbac6c` — Fleet Studio and sandbox combat improvements.

## Experience to build

A fight should produce a sequence the player can follow: a flank is exposed,
an engine pod is cut away, the ship slews into a bad firing angle, its magazine
vents, and a wounded escort narrowly escapes the final reactor failure. Those
events must come from the ship the player built and the hits it actually took.

The reward is both spectacle and discovery: “I can move that magazine, protect
that strut, space my fleet out, or use the wreck as cover next time.”

Originality here means new mechanics, silhouettes, procedural art, sounds and
faction identities developed for Voidfront. Each proposed weapon needs a
distinct behavior against the existing arsenal, not just a new name, color,
damage value or projectile shape. Names are working creative concepts, not
claims of worldwide name or trademark exclusivity.

## What already exists

- Connected voxel hulls split into real wreck sections in `splitHull` and
  `makeFragment`. Fragments retain component mass and inherit local motion.
- `finishDamage` currently destroys a ship immediately when too little
  structure remains or core output falls below its existing threshold.
- `explodeWreck` partitions surviving physical material into wrecks. Its
  death flash does not currently provide the proposed component-driven
  reactor hazard or magazine chain-reaction system.
- Projectiles already have ordered swept impacts, armor penetration, shields,
  local damage, impulse and blast paths. Existing projectile blasts exclude
  friendly ships; physical catastrophe hazards need an explicit new policy.
- Wrecks already obstruct weapon paths and collide with static obstacles.
  Sustained ship–wreck and wreck–wreck collision damage needs dedicated work.
- Damaged systems, local fire/corrosion, breach rims, weapon sounds, the
  Director, ship trials and custom faction packages already exist.
- The catalogue already includes ion disruption, plasma fire, cutting beams,
  penetrators, fragmentation and converging phase discs. God mode already has
  EMP and a radial gravity well. The new faction weapons must go beyond these.

## Destruction rules

### 1. Visible component failure

Give hazardous components explicit states: stable, compromised, failing, and
spent/safe. Readouts, sound and effects use these actual states. A damaged
engine produces asymmetric motion; a ruined bridge loses commanded control;
weapons on a detached section stop receiving the parent ship's power/ammo.

Use a short readable warning before a secondary catastrophe. Initial tuning
targets are 1.5–3 simulated seconds for reactor failure and 0.4–1.2 seconds
between magazine bursts. These are starting values for playtesting.

Reactor health, connected generation, stored energy, cooling and further hits
determine escalation. Thresholds use hysteresis so one damaged component does
not alternate between failing and safe every tick. A bridge loss alone is not
a reactor explosion. A hull shattered beyond survival still becomes a wreck
immediately; hazardous pieces can continue their finite failure sequence.

### 2. Reactor failures with different outcomes

- **Safe blackout:** a controlled shutdown leaves a coasting, powerless hull.
  A healthy second attached reactor can keep surviving systems working.
- **Containment breach:** local damage opens the reactor compartment and
  ejects hot physical sections rather than destroying every remaining plate.
- **Meltdown:** a failing energized core discharges a finite blast and impulse
  from its real location, potentially harming nearby ships and wrecks.

Working cooling and isolation can stop escalation before the terminal stage.
A “scram reactor” order trades that reactor's power for a chance to preserve
the hull; automatic scram is a selectable safety policy, with defaults that
let autonomous fleets handle danger without required micromanagement.
Actual repair requires the game's existing supplied repair conditions.

Destroyed and detached reactor components retain their own event state.
Reactor loss must not first trigger the old whole-ship explosion and then
trigger a second death through the new system. Casualties and ship kills are
committed once. A chain reaction carries the original attacker/cause through
subsequent hazards; collateral losses are recorded separately from enemy kills.

### 3. Directional magazine cookoffs

An ammo component takes hits, becomes unstable, then emits a small sequence
of physical fragments or ordnance along its configured vent direction. A
nearby magazine can be ignited by those real hits. Empty stores cannot erupt.

The current ammo component supplies weapons by surviving output rather than
having the proposed per-store finite inventory. Add saved magazine reserves
under the new rules: capacity per store, weapon-family consumption, initial
load, and supplied replenishment. Partition remaining reserves when a store
fractures; never duplicate a payload into every fragment. Cookoff spends that
same remaining inventory. Stock hull capacities need balance qualification.

Give Shipyard three new supporting components: an **isolation bus** that
limits electrical propagation, a **blast bulkhead** that protects adjacent
compartments, and a rotated **vent panel** that biases pressure outward.
Each has real footprint, mass, health and tradeoffs. Backed-up vents lose
effectiveness when real hull blocks their exit. Normal armor still matters.

### 4. Dangerous, useful wreck sections

Large wrecks retain their physical outline, mass, spin, component remnants,
hazards and attacker attribution. A severed engine pod can briefly finish
spending its reserved energy; it cannot keep thrusting on imaginary power.

Resolve ship–wreck and wreck–wreck contacts in deterministic pair order with
equal-and-opposite impulses, contact-point torque and local damage tied to
relative collision energy. Resting overlaps and low-speed bumps should not
cause recurring explosive damage. Fast sections can hit shields, crush
exposed cells or break apart again. Healthy live ships also need a modest
avoidance response to large visible debris; player orders remain authoritative.

Wrecks remain useful weapon cover. Parent material, mass, angular momentum and
finite explosive/drive energy are accounted for during detachment. Separation
impulses need a matching reaction rather than manufacturing motion for every
piece. Active hazard bodies remain until their finite hazard resolves; safe
pieces then follow the existing debris-lifetime policy and inherited age.

### 5. A readable destruction sequence

Render a component-specific sequence: small warning glow and venting, a brief
localized flash, expanding pressure art, tumbling actual hull sections, then
cooling edges and fading smoke. Electrical failures use branching arcs;
magazines use directional streaks; reactors use a broader luminous discharge.

The drawn shockwave is presentation. Damage uses the authoritative blast
contract, exposed target geometry, shields and occlusion. Review line-of-sight
for catastrophic blasts rather than relying on the current static-only blast
helper to imply that intervening hulls or wrecks provide cover.

Make these physical hazards affect either side. Ordinary weapons retain their
recorded friendly-fire rules. Battle setup explains catastrophe collateral;
the inspector identifies the failing component and danger area. Spacing and
vent orientation become deliberate design decisions.

### 6. Help the spectator catch the moment

The Director can prioritize an impending failure, a large section detachment,
a near miss or a recorded chain reaction. It uses observed world events and
respects manual follow. Optional cinematic slowdown changes the global
timescale, preserves fixed-tick rules and restores the player's prior speed.

Keep explosions localized so they do not hide the surviving ships. A reduced
flash setting retains the arc path, warning outline and impact shape with
lower peak brightness and fewer pulses. Reuse the current capped audio voice
pool for charge crackle, structural creaks, pressure impacts and cooling tails.

Extend trial results with a causal timeline: “Starboard magazine hit → vent
blocked → engine detached → reactor containment failed.” Mark the affected
parts in the tested blueprint and provide the existing edit/retry handoff.
Full rewind/replay is a later feature, outside this first destruction release.

## Three faction concepts

All three factions are available on either side. All nine new weapons and
supporting parts are available in the full custom-builder catalogue, including
mixed-faction designs. A faction's silhouette and default doctrine express its
identity; ownership never gives its weapon an invisible damage multiplier.

### Stormglass Assembly — lightning and conduction

**Fantasy:** capacitor warships build a storm across the enemy formation.
They reward careful relay placement and clustered contacts, while their own
stored charge makes bad reactor/magazine placement dangerous.

**Appearance:** black ceramic armor, warm copper conductors and electric-blue
charge. Connected forked bows, aft crosspieces, upright electrode teeth and
clearly visible capacitor compartments. Geometry reads as engineered ceramic
and copper, rather than crystal shards, cathedral wings or flying saucers.

**Doctrine:** relay craft open conductive paths; escorts attack exposed seeds;
heavy hulls commit a burst, then withdraw while recharging. Their own formation
maintains gaps between capacitor-heavy ships.

| Weapon | Mechanically distinct behavior | Counterplay |
|---|---|---|
| **Arc-Fork Projector** | A short plasma leader meets the first physical surface. On a valid conducting hit, one finite discharge can jump through up to three eligible nearby contacts, losing energy at every jump. Each segment checks real obstruction; a contact cannot be struck twice by the same discharge. | Spread ships out, obstruct jump paths and use working shield banks or isolation components. |
| **Stormseed Launcher** | Interceptable ceramic darts attach conducting seeds to the surface they actually hit. Seeds create temporary relay endpoints for other Stormglass weapons; they expire, detach with their real section, or can be destroyed. A seed is not a free repeating damage source. | Point defense, destroy the seeded plate, or move relay endpoints beyond their link range. A shield hit spends the dart against that bank and does not plant a seed beneath it. |
| **Corona Cage** | A heavy two-electrode mount must establish two live seed anchors on the same target. It charges a visible circuit between those points, then delivers a local pulse along the connected surviving material. Its reachable path has limited length and energy; severing it cancels the pulse. | Break an anchor, sever the path, interrupt the mount or escape its maintenance range during the charge window. |

Conduction is a new saved/query contract, not an automatic hull-wide EMP.
Surface contact, connected material, insulating parts and current shield state
determine its path. The fictional plasma leader provides a visible route
through space; the lightning art does not authorize a hit through an obstacle.
Brownouts affect the components actually reached and have bounded duration;
repeat pulses cannot permanently stun a whole ship for negligible energy.

**Weakness:** short effective chain range, long recovery after heavy discharge,
vulnerable capacitor compartments, and poor value against dispersed targets.

**Signature moment:** a seeded escort drifts toward its flagship; the next fork
crosses the gap, ignites the escort's magazine and forces the flagship to scram.

### Meridian Loom — filaments, tension and severing

**Fantasy:** precision ships turn the spaces between moving hulls into cutting
tools. Their attacks reward angles, anchor placement and relative motion.

**Appearance:** vermilion hulls, bone-white winch housings and dark flexible
spines. Connected open trestles, asymmetric spool pods and narrow loom-like
bows. Filaments appear as taut lines and moving highlights, not beam flashes.

**Doctrine:** fast cutters flank and set anchors while heavy looms maintain
crossing angles. They struggle in a head-on slugging match with thick armor.

| Weapon | Mechanically distinct behavior | Counterplay |
|---|---|---|
| **Keelhook Winch** | An interceptable hook attaches to the first exposed material it hits. A powered tether applies capped tension at that contact point, producing torque and stressing nearby real cells. The firing ship receives the opposite reaction. | Break the anchor or winch, force the cable into an obstacle, exceed its payout length, or overpower it with mass and thrust. |
| **Cross-Stitch Array** | Two physical anchors suspend a finite-duration cutting filament. A hull crossing its swept segment takes damage at the actual intersection; no crossing means no cut. Movement and changing anchor angles create the attack. | Destroy an endpoint, avoid the visible line, keep shields covering the crossing, or obstruct it with expendable cover. |
| **Ripcord Shear** | A heavy mount reels in an established hostile anchor. If tension and local damage overcome the real connected support cells, those cells break and the existing topology solver detaches the section. It never selects an arbitrary rectangular chunk to delete. | Reinforce narrow necks, reduce relative motion, damage the mount, or break the tether before the visible tension peak. |

Tension damage uses a small arcade stress model tied to load, contact cells and
structural health. It is not a full finite-element simulation. Lines check
their swept movement so fast ships cannot tunnel through them. Cables collide
with or break against intervening material; they do not conduct lightning
unless their explicit component/material properties permit it.

**Weakness:** fragile anchor equipment, setup time, short cable reach and recoil
against much heavier targets. Separated hooks become spent debris when links end.

**Signature moment:** two cutters stretch a line across a carrier's route,
catch its damaged hangar neck and tear the bay away as it turns.

### Inertial Court — momentum, counterweights and wreck manipulation

**Fantasy:** deliberate heavy ships weaponize motion already present in a
battle. They expose targets by changing their orientation and turn wreckage
into dangerous physical payloads.

**Appearance:** slate armor, deep plum recesses and amber instrument rings.
Off-center counterweight blocks, stepped keels and gimballed mass-driver
cradles. No saucer discs or monumental diamond arches; the shape visibly
expresses balance and leverage.

**Doctrine:** heavy hulls fight from stable lines; small ships expose contact
points; wreck manipulators exploit the debris created by the first engagement.
Their tools are local and powered, with observable charge and recovery.

| Weapon | Mechanically distinct behavior | Counterplay |
|---|---|---|
| **Vector Brake** | A charged directional pulse meets the first valid surface and applies a bounded opposing impulse at that point. An off-center hit can yaw a ship away from its firing solution; the pulse trades direct damage for control. | Heavy mass, balanced maneuver jets, shields, obstruction and attacking during recharge. Large targets resist rather than receiving the same velocity change as fighters. |
| **Tidal Yoke** | Two interceptable mass tags on separated exposed sections let a powered mount apply opposed point forces. Stress concentrates on their real surviving connection; structural damage and existing topology decide whether it breaks. | Destroy a tag, interrupt the emitter, reinforce the connection or leave range. One missing tag ends the yoke. |
| **Periapsis Cradle** | Captures one eligible unoccupied wreck section within a local cradle, accelerates it along a visible powered arc, then releases that same body. Its real shape, mass and velocity determine the resulting collision. | Destroy the cradle, break line of control, intercept the slow setup, or maneuver around the visible launch arc. Debris-poor battles limit ammunition. |

These are point impulses, paired structural loading and single-body wreck
launches. They do not duplicate the existing God-mode radial pull-and-crush
well. Cradles consume power, have a maximum safe payload mass, exert reaction
on their host, and cannot teleport, create or duplicate material. Claimed wrecks
retain one owner/controller at a time and release safely when support fails.

**Weakness:** slow hulls, energy demand, obvious windups and dependence on
positioning. A payload can strike friendly hulls, and very massive targets
resist control tools. The faction does not receive immunity to its own debris.

**Signature moment:** a dreadnought brakes an enemy broadside into a bad angle
while a cradle launches the torn-off engine section back across its path.

## Initial roster: 24 authored ships

Each faction ships with eight connected editable designs. Every class gets a
distinct assembly and tested power, supply, propulsion and weapon support.
Carriers have real hangars and an explicit assigned fighter design. All ships
must fight with their supported installed mounts on either side; faction art
cannot conceal a generic fallback arsenal.

| Class | Stormglass Assembly | Meridian Loom | Inertial Court |
|---|---|---|---|
| Fighter | **Spark** — compact fork and light arc mount | **Shuttle** — narrow hook craft | **Measure** — counterweighted brake skiff |
| Bomber | **Needlestorm** — seed-laying twin pods | **Bodkin** — anchor placement specialist | **Plummet** — paired mass-tag striker |
| Frigate | **Relay** — protected seed support | **Weft** — crossing-line escort | **Plumbline** — directional braking escort |
| Destroyer | **Arcwarden** — sustained fork combat | **Hemcutter** — fast flanking shear | **Moment** — focused control battery |
| Cruiser | **Stormfront** — first corona-cage hull | **Selvedge** — reinforced dual loom | **Fulcrum** — protected tidal-yoke ship |
| Battleship | **Fulminant** — isolated heavy capacitor banks | **Unraveler** — armored ripcord platform | **Counterpoise** — heavy yoke and brake line |
| Carrier | **Thunderhead** — separated launch bays | **Spindle** — deployed anchor-craft carrier | **Ballast** — screened strike-craft cradles |
| Flagship | **Tempest Crown** — storm coordination keel | **Grand Loom** — multiple protected winches | **Stillpoint** — command hull with wreck cradle |

Weapon availability remains module-driven. Custom factions can mix Arc-Forks,
filaments and cradles, provided they supply power, space and safe geometry.
The editor keeps its persistent **FRONT →** marker, adds cable/vent/mount
orientation previews, and reports the risks of hazardous component adjacency.

## Implementation sequence and release boundaries

| Phase | Deliverable | Acceptance requirement |
|---|---|---|
| 1. Failure foundation | Component event identities, finite hazard stores, ordered catastrophe processing, save contracts and a small trial scene | One damaged magazine/reactor produces one reproducible failure sequence, with correct attribution and no duplicate death. |
| 2. Destruction slice | Reactor outcomes, directional cookoffs, ship–wreck contacts, supporting parts, Director cues and causal trial report | A vulnerable design and a protected redesign show an understandable difference against the same seeded attack. |
| 3. Lightning faction | Stormglass's three weapons, eight ships, original procedural effects/sound, AI and sandbox presets | Relay placement changes actual hits; spacing/isolation counter it; all mounts work in stock and mixed custom ships. |
| 4. Filament faction | Loom's three weapons, eight ships, tension support and AI | Anchors, occlusion and relative motion control real severing; unconnected or broken anchors cannot keep damaging. |
| 5. Inertia faction | Court's three weapons, eight ships, finite wreck control and AI | Impulses account for mass and torque; a launched wreck is the original body; losses of control release it safely. |
| 6. Combined qualification | All-faction battles, mixed custom builds, saved scenes, trials and long soak | New hazards/weapons continue exactly through saves, archived battles preserve prior rules, and performance evidence covers debris-heavy fights. |

Finish and qualify each phase before adding another new gameplay system. The
first playable release is destruction plus Stormglass; the final planned scope
is all three factions. Do not label that first slice as the completed expansion.

## Engineering contracts

- Keep the existing authoritative fixed-tick world. New pure modules own
  failure/weapon calculations; the host commits damage, contact impulses,
  topology changes, kills and production through its established boundaries.
- Record a new versioned destruction rule and new arsenal/faction identifiers
  in battles, saved scenes and packages. Markerless archives continue their
  previous death, ammo and collision behavior. Unknown identifiers reject
  transactionally before replacing the current battle or editor draft.
- Separate saved gameplay state from presentation: component identities,
  reserves, fuses, relay/anchor links, cable payout, wreck claims and pending
  catastrophe events are gameplay; sparks, flash tessellation and smoke are art.
- Detaching a section transfers hazard state and its share of finite stores
  with surviving physical material. Refracture must not reset a fuse or duplicate
  charge, ammo, attacker credit, mass or controlled-wreck ownership.
- Use stable event IDs and deterministic ordering. Secondary explosions enqueue
  work rather than recursively calling destruction. Do not drop gameplay events
  when the decorative effect ring is full. Budget the resolution of simultaneous
  hazards explicitly and save pending work when it spans committed ticks.
- Query spatial indices and cache connectivity by topology revision. No scan of
  every ship for every relay hop, no full conductor graph rebuild every frame,
  and no all-pairs gravity solve. Bounded hops/link range/payload mass are
  published weapon rules, independent of render quality or machine speed.
- Do not add a gameplay wreck cap that silently removes dangerous bodies.
  Bound decorative particles separately; physical cleanup obeys saved lifetime
  and hazard state. Rebuild derived links/indices safely after reset and restore.
- New mounts require actual surviving power, supply and support. Extend both
  stock native firing and custom mounts so the new catalogue behaves consistently.
- Keep the procedural Canvas and WebGPU presentation paths coherent. Rebuild
  the standalone through the normal builder, then check desktop package parity.

## Qualification and fun checks

**Focused physics and lifecycle checks:** nonexplosive blackout; healthy
secondary reactor; blocked/open magazine vent; empty magazine; repeated hits
on one failing component; fracture during charge; failure after ship death;
explosion behind cover; allied collateral; one casualty record; equal-and-opposite
collision impulses; finite forces; no perpetual contact damage or stun loop.

**Weapon contracts:** shield/obstacle blocking, power/ammo loss, destroyed mounts,
expired seeds, three-hop energy budget, broken circuits, severed anchors, fast
crossings, mass resistance, valid controlled wrecks and reaction forces.
Inspect actual damage/impulses/material and inventory changes, not screenshots
alone. Every new weapon needs one scenario demonstrating its unique mechanic
and one demonstrating the intended counterplay.

**Integration:** every new faction/class on both sides, mirror matches,
production and carrier assignments, full-catalogue mixed designs, mobile/editor
controls, imports, scenes and trial returns. Save during an active meltdown,
seed circuit, tensioned cable and wreck launch; compare full committed state
and at least 120 uninterrupted/resumed ticks. Preserve independent archived
references and distinguish deliberate new-rule balance changes from regressions.

**Scale:** qualify 1,000/2,000-ship fights plus a debris-dense case, simultaneous
failures, sustained production and the existing 15-minute live soak. Record
actual actor/hazard/link counts, tick/render timings, memory, pending-event
latency and errors. Measure original versus candidate on unchanged rules for
regression checks; new destruction workloads are separate diagnostics. Hardware
GPU results require an available hardware adapter, not software-browser timing.

**Playtest questions:** can a viewer identify why the ship failed; can they
predict the next catastrophe; does changing the blueprint improve the same
matchup; do all three factions look and fight differently without labels; do
players voluntarily retry a design; do large battles remain readable?

Tune from repeated seed sets and paired protected/exposed builds. Prefer
occasional earned chain reactions, narrow escapes and recognizable ship losses
over constant explosions that make every battle resolve the same way.

## First showcase scenes

1. **Bad Magazine Placement:** two otherwise matched cruisers, one with an
   exposed central store and one with isolated outward venting. Compare the
   failure timeline, surviving systems and collateral.
2. **Storm Crossing:** Stormglass relay craft seed a tight fleet; retry with
   greater spacing and protected power paths.
3. **Cut the Hangar:** Loom cutters attempt to sever a carrier's vulnerable
   bay neck; retry the same carrier with stronger structural connections.
4. **Return to Sender:** Court hulls turn a newly detached engine block into a
   visible launched hazard; show how maneuvering and cover can defeat it.
5. **Three-Way Laboratory:** selectable pairwise scenes among the three new
   factions plus existing stock opponents. The current two-team battle model
   remains the scope; this is not a promise of three simultaneous teams.
