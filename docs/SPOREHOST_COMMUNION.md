# Sporehost Communion

Current V3 fighter deployments use one slower, lower-damage blaster; the original
faction weapon systems remain on larger classes and in historical saves. See
[fighter balance](FIGHTER_BLASTER_BALANCE.md) for the physical refit and activation.

The Communion fights through exposed material. Its crooked living scaffolds carry grafted plates, open structural bays and offset roots. Each of its eight hulls has an individually authored connected component plan; the openings are real empty cells. This faction uses Voidfront's ordinary reactor, crew, directional shield, magazine, thruster, damage and fracture systems.

| Class | Stock hull | Role |
| --- | --- | --- |
| Fighter | Mote skirmisher | Tiny short-range bone scatter craft. |
| Bomber | Pollen breachcraft | Delivers physical infection pods through gaps in the screen. |
| Frigate | Graftroot frigate | Caustic surface attrition and breakable tendon support. |
| Destroyer | Hookbough destroyer | Pod delivery backed by corrosion and grappling. |
| Cruiser | Hollow Mycelium cruiser | Four-system attrition hull with genuine scaffold openings. |
| Battleship | Rotgarden battleship | Deliberate corrosion line with protected finite magazines. |
| Carrier | Nursery Husk carrier | Two real hangar bays supporting the Communion's own Mote fighter. |
| Flagship | Old Growth flagship | Open graft citadel carrying two pod organs and one physical hangar. |

## Signature systems

| Component | Physical behavior | Cost and counterplay |
| --- | --- | --- |
| Breach Spore Pod | An interceptable projectile deposits an infection anchor at the surviving material cell it actually contacts. | Eight power and six magazine units per pod. A shield contact prevents planting even when the same hit exhausts that bank. Cut the anchor, restore shielding, repair its contact surface or withdraw beyond support range. |
| Caustic Bloom | A half-second charged physical globule leaves a bounded local residue. At most 18 damage is delivered over six seconds at that contact cell. | Twelve power and two magazine units. Real obstruction stops the projectile; removing the cell, restoring its shield or losing the organ's power stops the residue. |
| Tendon Harpoon | An interceptable hook establishes a powered tendon from its actual gun mount to its actual material contact. Paired point impulses pull both bodies; offset contacts produce physical torque. | Six launch power, three magazine units and 0.8 power per second. The tendon has at most 12 seconds of deposited budget and a bounded 80-unit tension force. Cut the hook, kill the organ, put real cover through the line, restore a shield or separate beyond its reach. |
| Brood Shrapnel | Two individually powered bursts, spaced 0.15 seconds apart, each fire three short-range physical bone flechettes. | Four power and three magazine units per burst. Material and directional shields stop actual pellets; destroying support or losing the target cancels the remaining burst. |

## Contested conversion

The separately saved rule is `sporehost-v1`. A pod's six consumed magazine units become exactly six units of deposited biomass; a missed or intercepted pod provides none. Deposits do not create ships, restore cells, add components, refill magazines or heal the target.

Infection spends at most **0.30 deposited biomass per second** while the source organ remains powered and within 1,250 units of the target. A surviving unshielded anchor and a clear physical line are required. The initial conversion requirement is **the greater of four biomass units or 3.5% of the target's actual physical mass**. Several valid pods may replenish the same contest. Deposited resources cannot be spent twice.

Conversion also needs at least **30 seconds of valid progress** and either a command-bridge condition below 25% or surviving hull integrity below 35%. A healthy capital ship therefore remains under its original control. Even a disabled target with insufficient biomass cannot convert. Restored shields, repaired contact material, scram and source power loss halt progress and reduce its accumulated time; severed anchors, lost support and departure remove the contest.

At completion the host changes the surviving actor's ownership and roster accounting. The actor retains its actual hull geometry, missing material, damage, component health, mass, inertia, installed weapons and ammunition. Fractured wrecks receive no infection progress or free conversion. Their physical residue and tendon anchors may move through the ordinary cell remapping path.

Launched pods, globules and harpoons retain their actual launch allegiance if
their firing ship is converted while they are in flight. Delivery consumes
the paid payload once, then rejects a continuing owned effect when the
current source team differs from `round.team`. The same old round cannot
infect a former ally for its newly captured owner, or deliver again if that
owner changes back. Ordinary impact damage, velocity and physical contacts
are unchanged; newly fired rounds use the owner's current team.

The controller supports optional physical salvage through the host's existing wreck-material operation. Only the mass that the host actually removes from a nearby unobstructed wreck is added to a contest's resource budget. There is no starting biomass pool, automatic repair or free replication. The runtime must provide this callback to enable harvesting; pod-fed conversion works independently of it.

## Doctrine and controls

The Communion's local doctrine is **Disable, breach, cultivate**. It holds an attrition lane against observed shielded contacts, takes bomber side approaches and closes toward observed disabled survivors to maintain pod and tendon support. Tiny fighters retain the game's ordinary attack passes. Explicit player orders, withdrawal and legal warp travel retain priority.

Source mount IDs and generations, target IDs and generations, anchor cells, budgets, spent material, progress times, expiry times, tendon rest lengths and counters are saved. Corrupt or future schemas reject before replacing the live controller. Rendering reads the committed contacts and never advances conversion or consumes simulation randomness.

## Verification and limits

`tools/regress_sporehost.cjs` covers all eight physical layouts, generation and installed systems, carrier bays, four catalogue IDs, shield-gated contacts, minimum conversion time, healthy-capital resistance, exhausted resources, preserved survivor material, repair/scram/withdrawal counterplay, local corrosion conservation, paired tendon impulses, real salvage accounting, fracture remapping, exact mid-effect save/resume and canonical worker rejection.

The production catalogue run `flock /tmp/voidfront-vf065-tests.lock node tools/regress_sporehost.cjs` passed **15/15 contracts** during this slice's development. Repeated notifications for the same physical payload cannot deposit its consumed magazine budget twice, including a contact that exhausts a shield bank.

These are targeted construction/controller checks. They do not establish expansion-wide faction balance, native-GPU fidelity or a 60 FPS claim. The integration owner records production-runtime, browser, compatibility, release and performance evidence separately.
