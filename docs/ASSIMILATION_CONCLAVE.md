# Assimilation Conclave

Current V3 fighter deployments use one slower, lower-damage blaster; the original
faction weapon systems remain on larger classes and in historical saves. See
[fighter balance](FIGHTER_BLASTER_BALANCE.md) for the physical refit and activation.

The Conclave fights as a slow, shielded grappling line. Its graphite citadels
have offset faceted bodies, attached service arms and genuine empty lattice
wells. Emerald conduits expose the physical emitter locations. The eight
assemblies are separately authored; this fleet uses neither cube silhouettes
nor the existing Machine Intelligence's hulls or foundry doctrine.

| Class | Original ship | Role |
| --- | --- | --- |
| Fighter | Facet mote | Tiny energy-armed interceptor; the carrier's actual production blueprint |
| Bomber | Splinter vessel | Finite nanite-pod delivery around an enemy's shielded face |
| Frigate | Offset custodian | Shielded escort with a breakable tractor arm |
| Destroyer | Vector reliquary | Twin frequency emitters and a short grappling lane |
| Cruiser | Helical archive | Separated tractor mounts and sustained local disabling |
| Battleship | Canted bastion | Deliberate armored citadel with drone launch and two shield generators |
| Carrier | Open Matrix cradle | Two real hangars, two finite drone launchers and open internal wells |
| Flagship | Interlock sovereign | Asymmetric command citadel with multiple independent shear and boarding mounts |

Every hull contains real connected material, reactors sufficient for installed
draw, forward thrusters, maneuver jets, warp drive, batteries and magazines.
Carriers and flagships contain physical hangars. Larger ships carry vulnerable
repair and shield components. Empty wells provide no invisible armor.

| Signature component | Physical behavior | Counterplay |
| --- | --- | --- |
| Tractor Conduit | An interceptable anchor attaches to an actual unshielded surviving cell. A powered line applies equal opposite impulses at target contact and firing mount for at most eight seconds. | Shields, interception, obstructing terrain/hulls, cutting the anchor or emitter, power exhaustion, warp, range and expiry end the line. Heavy hull inertia limits its acceleration. |
| Frequency Shear Beam | An energy-funded, physically occluded ray. A surviving emitter also operates limited adaptive defense against weapon categories that actually hit its hull. | Occlusion and emitter loss stop it. Alternate damage categories, exhaust power, overwhelm cooling or stop firing long enough to expire memory. |
| Nanite Breach Pod | An interceptable finite pod starts gradual boarding at a real material contact on a hull below 60% integrity. Progress requires continuing source power, magazine supply and line of sight. | Intact shields stop delivery. Restoring shields/integrity, operating repair workshops or scramming the victim regress progress. Severing the anchor/emitter, warp, withdrawal or exhausting supply ends the attempt. |
| Lattice Drone Launcher | Six actual magazine units and ten energy units produce an actual Conclave fighter under ordinary production governors. Healthy owners launch interceptors; damaged owners launch repair drones that physically approach their surviving damaged hull. | Exhaust magazines, deny local wreck access, obstruct the working drone, disable its emitter/power or break the owner launcher. Drones remain physical, damageable craft. No deleted hull cell is rebuilt by salvage repair. |

Adaptive defense remembers at most four recent weapon categories: kinetic,
energy, thermal, ion, corrosion and explosives. Each hostile impact can add
3.5 percentage points of paid adaptation to its category, up to **45%**. A
memory expires 22 simulation seconds after its last qualifying hit. Learning
costs actual reactor energy; mitigation costs energy proportional to prevented
damage. Saved heat disables adaptation under sustained pressure and cools over
time. Friendly, self and unattributed environmental damage never train it.
This system never grants immunity or protects a hull whose supporting emitter
has been severed.

Nanite boarding requires at least 30 simulation seconds, increasing with the
actual surviving cell count. One four-unit magazine pod carries a finite
16-unit payload; progress consumes it at 0.15 units per second, as well as
source ammunition and energy. Multiple deliveries can replenish an existing
attempt, with an 80-unit payload limit. A healthy capital cannot be flipped by
an instant effect. Successful conversion changes allegiance through the
authoritative host while retaining the same surviving geometry, component
damage, mass and stores. Repair workshops must be disabled or deprived of
power before a boarding attempt can advance.

Delivery spends the actual launched projectile's remaining paid budget
exactly once, including blocked shield or invalid-surface contacts. A later
penetration or duplicate contact notification cannot add more nanites or
renew a tractor from that same round. A partial paid budget deposits only its
proportional payload; missing, nonfinite and excessive budgets cannot attach.
In-flight ordnance retains its actual launch team if its firing ship changes
allegiance. The paid budget is still consumed once, but continuing tractor or
boarding effects cannot attach when the current owner and launch team differ.
Ordinary impact damage, projectile velocity and physical contacts remain
unchanged. A newly fired round uses the converted ship's current team.

Each active launcher holds at most 180 units of material recovered from real
nearby wrecks. A repair drone must physically approach a damaged surviving
cell on its owner using ordinary thrust and collision-safe steering. Once a
second, one supported repair drone per launcher may recover up to three units
and spend up to two on repair. Both wreck consumption and hull repair are
restricted to actual cells within **60 world units of the working drone**.
The drone also needs clear line of sight, matching allegiance, its own live
frequency emitter, and continuing power in both its hull and its owner.
There is no remote repair operation at the owner's launcher.

Recovery physically consumes wreck material and density; repair only raises
HP and restores paid density on cells whose material still exists. The same
material is never also left in the wreck. Scrap must still be alive under the
player's selected debris cleanup lifetime; the default short lifetime can
expire before a drone completes a long approach. The launcher starts with no free
repair stock and stops harvesting when its owner has no damaged surviving
cells. Healthy owners retain the interceptor role; below 98% hull integrity,
new launches automatically take the repair role. Existing saved interceptor
roles stay interceptors. Explicit commands to a repair drone suspend its
automatic movement and work; a manually held owner can still receive repairs.

Repair approach goals refresh at most once a second in the drone's existing
saved pilot memory, so loading mid-approach reproduces its committed goal.
Cutting the drone emitter, losing power, adding physical cover, moving beyond
tool range or changing ownership stops work. Drones expire after 30 simulation
seconds or owner-launcher loss. Expiration physically retires the actual
auxiliary craft; it does not perform a return flight or add an explosion.
Fighter geometry, finite production costs and ordinary combat remain physical.
Successful launches inherit the actual mount's world velocity, including its
owner's rotation. After the child body's mass is finalized, its full world
momentum produces one equal opposite impulse on the owner at the child body's
actual world center of mass. This changes both recoil and torque; blocked or unpaid
production applies no impulse.

The Convergent Grapple doctrine uses only the locally supplied observed
contact and allies. Capitals hold a short firing line; escorts stay clear of
the tractor lane; strike craft make breach passes and clear the firing lane.
Manual orders, withdrawal and legal transit always take priority.
Frigates consume the ordered local-contact iterator and stop at the first
eligible allied capital, without requiring array-only iterator helpers.

The separate `conclave-v1` rule saves ordered tractor anchors, exact cell/body
generations, boarding progress and resource budgets, adaptation categories and
expiry/heat, real drone references, salvaged material, timers and attribution
counters. Its pure validator rejects unknown fields, future versions,
nonfinite values, duplicate identities and excessive resource/memory values
before replacing state. Host and worker share the same serialized validator.

The targeted pure gate is `node tools/regress_conclave.cjs`. It exercises all
eight actual component hulls, paired tractor impulses and counterplay, finite
adaptation/heat, gradual boarding and conservation, actual governed drones,
wreck-funded surviving-cell repair, strict host/worker rejection, fracture
transfer and exact mid-operation save/resume. Application-wide browser,
compatibility and performance qualification belongs to the VF065 integration
report; passing this isolated gate alone makes no frame-rate claim.

For integration, `create(host)` advances only on the authoritative fixed tick.
`onHit(event)` receives actual hostile contacts; `mitigate(body, category,
amount, point)` runs before physical damage; `activate({ship, partIndex,
target, paid, role})` requests a physical drone through the host's atomic production
gate. The host supplies world/voxel references, point conversion, mount
support, occlusion, directional shields, actual integrity, power/ammo
consumption and point impulses. `droneGoal(body)` supplies a physical steering
goal and uses `dronePilot(body)` to retain the existing saved navigation fields.
`salvage(wreck, budget, {point, radius})` and
`repairSurviving(body, budget, {point, radius})` return the numeric material quantity actually
consumed, using the same units and never exceeding the budget. Snapshot,
restore and rendering neither fire weapons nor advance simulation timers.
Delivered tractor and nanite events must carry the actual mutable
`round.conclave` record with its paid `budget`, weapon kind and source/mount
identity. Delivery zeroes that remaining budget before contact resolution.
