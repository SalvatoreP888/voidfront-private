# Obsidian Dominion

Current V3 fighter deployments use one slower, lower-damage blaster; the original
faction weapon systems remain on larger classes and in historical saves. See
[fighter balance](FIGHTER_BLASTER_BALANCE.md) for the physical refit and activation.

The Dominion is an original centralized naval faction for the expansion in
[Issue #1](https://github.com/SalvatoreP888/voidfront-private/issues/1).
Its fleet uses broad stepped casemates, transverse white armor bands, charcoal
plating, recessed red signals and tiny interceptor wings. The eight occupied
component outlines are independently authored. Open gantries and bow notches
are real gaps in the physical grid; no recognizable franchise hulls or assets
are used.

## Physical fleet

| Class | Original ship | Installed role |
| --- | --- | --- |
| Fighter | Cinder interceptor | Compact asymmetric hull; two energy-fed needle defense mounts |
| Bomber | Warrant bomber | Recessed barrage rack and needle defense; finite missile attack passes |
| Frigate | Bastille escort | Transverse armored spar; paired solar batteries and paired needle mounts |
| Destroyer | Edict line destroyer | Stepped casemate; one forward siege column, two solar batteries and a barrage rack |
| Cruiser | Tribunal cruiser | Open side gantries; central forward column, long-range solar fire and local defense |
| Battleship | Black Assize battleship | Broad reinforced casemate; two columns, three solar mounts and an ordered missile wave |
| Carrier | Mandate wing carrier | Three real hangars on open wing rails; solar, barrage and needle cover |
| Flagship | Iron Verdict command ship | Unequal split keels; three forward columns, two barrage racks and a real hangar |

Every ship includes a physical reactor, command bridge, warp drive, mounted
main thrust, maneuver jets, battery, cooler, crew and sensor. All non-fighter
hulls have ammunition stores. Destroyer and larger hulls add shields, repair
workshops, blast bulkheads, isolation buses and heavy edge armor. Additional
reactors occupy real material wherever installed draw requires more generation.
Carriers produce the faction's Cinder interceptor through existing hangar
production and supply rules.

Fighters retain the game's compact craft scale. Destroyer and larger class
definitions use 78% base speed, 74% acceleration and 68% turn rate before the
existing cinematic pacing rules. Frigates use 90% speed/acceleration and 86%
turn rate. This makes the capital wall a deliberate commitment rather than
an agile interceptor fleet. Its armor is actual installed heavy material.

## Arsenal and counterplay

All four parts are available through the full Shipyard catalogue, including
custom faction designs. Firing requires a surviving supported mount, a live
firing solution and actual power. Missile waves additionally require finite
physical magazine inventory. Cover, shields, material damage and destruction
remain simulation-owned.

| Component | Mechanic | Practical counter |
| --- | --- | --- |
| Solar Turbolance | Slow tracked energy bolts: 2,600-unit base range, 610-unit base projectile speed, 14 firing energy and 3.8-second recovery | Evade during travel, approach outside its slow traverse, or use real cover and directional shields |
| Siege Column Emitter | Narrow forward ray: 2.2-second continuous powered wind-up, 3,300-unit range, 60 firing energy and 10.5-second recovery; the first physical blocker occludes the ray | Break bow alignment during the visible charge, shut down power, sever the emitter, or exploit the long recovery window |
| Needle Interceptor Laser | Short 780-unit defense ray: incoming ordnance or strike craft, 5 energy and 0.42-second recovery; no magazine use | Fire from beyond its range, obstruct line of sight, exhaust the defender's energy or destroy the physical defense mount |
| Order Barrage Rack | Four simultaneous interceptable missiles, real angular spread, four magazine units and 12 energy per complete wave; 8.4-second recovery | Intercept the individual missiles, evade the spread, absorb them with live shields or force finite inventory depletion |

Catalogue damage is 62 per solar bolt, 190 per siege discharge, 22 per needle
ray and 132 total across one four-missile wave. Native capital mount damage
uses the existing class rating capped at four times catalogue damage. Edited
custom ships retain catalogue damage. Component health and real available
power affect delivered damage. These are initial balance values; they do not
imply equal win rates in every matchup.

Charging continuously checks the current target, support, power and aligned
solution. Losing one cancels the charge; a changed target starts a fresh
wind-up. A barrage is an atomic magazine purchase for a whole wave. Three
remaining ammunition units cannot create four missiles. Solar and needle
systems can still operate with empty magazines if they have sufficient power.

## Casemate battle wall

Heavy ships distribute slow bow-on stations across their locally observed
front. Nearby frigates cover capital flanks while leaving forward siege lanes
clear. Tiny fighters regroup ahead and to the sides of observed nearby
capitals, then retain the existing attack-pass and evasion controller for close
threats. Bombers make finite missile attack passes and withdraw from a close
approach before recommitting. Manual player orders, withdrawal and travel keep
priority. The doctrine never discovers a remote ally through a global fleet
scan: the host supplies its existing local contact query.

To challenge this fleet, separate the escorts from the wall, force the capitals
to turn and attack during the column recovery window. Sustained frontal fire
plays into its armor and gunnery concentration. Missile racks and defensive
lasers offer clear ammunition and energy depletion counters.

## Save and integration contract

`29-obsidian-dominion.js` owns identity, the eight assembly plans, component
records, pure mount decisions and local doctrine. The root engine owns actual
power withdrawal, ammunition conservation, occluding rays, projectile contacts,
recoil, physical damage, production, UI registration and the authoritative
`1/60`-second timestep. There is no second Dominion simulation or free-spawning
visual attack.

The explicit rule version is `dominion-v1`. Saved mount state contains bounded
charge time, a charging flag and target ID alongside existing angle, heat,
cooldown and beam data. A self-contained worker factory uses the same mount
validator as the host. Historical battles without the rule marker retain
their previous behavior; reset and new faction battles use the new registry.

## Verification and rollback

The focused command is:

```bash
flock /tmp/voidfront-vf065-tests.lock node tools/regress_dominion.cjs
```

Its twelve contracts cover connected deterministic hulls, distinct stock
silhouettes, installed power and propulsion, physical hangars and armor,
component support loss, the four mechanics, interrupted wind-up, atomic finite
waves, energy-only defense, exact pure mount save/resume, malformed timer
rejection, worker validator parity and locally observed naval decisions.
During parallel development it can evaluate the exact component engine with
only Dominion catalogue rows injected; it reports that mode explicitly.
An integrated catalogue run and browser contact, scene, save, standalone and
release gates are required before an expansion completion claim.

This pure gate does not establish GPU performance, complete battle balance or
60 FPS. Roll back the faction module and its shared registry, host, build and
UI changes together, then regenerate the standalone with the normal builder.
Back up Dominion-era saves before using an older application; unsupported
parts and rule versions must reject rather than silently change a saved battle.
