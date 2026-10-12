# VF065 expansion design

Five original factions complete the military-archetype expansion alongside
Frontier Defense Command. Each uses eight separately authored component decks,
real weapon and propulsion mounts, actual hangars and finite power or supplies.
The new identities use different occupied geometry, doctrine and counterplay.
The historical twenty-faction roster remains the preservation reference.

| Faction | Distant-zoom identity | Military doctrine | Primary weaknesses |
| --- | --- | --- | --- |
| Prismatic Synod | Pale ceramic crescents, nested protective petals, indigo channels and genuinely empty central bays. | Commit behind live directional shields; spend reserve on charged volleys; withdraw until shield recovery. | Fragile emitters, energy exhaustion, restricted lance arcs and post-overcharge exposure. |
| Obsidian Dominion | Broad stepped charcoal casemates, transverse white armor bands, red command lights and split gantries. | A deliberate capital gunnery wall with forward siege wind-up, observed escort stations and tiny screening fighters. | Slow traverse and maneuvering, long siege charges, vulnerable flanks and finite missile supply. |
| Free Worlds Coalition | Lean warm-white utility keels, asymmetric teal drive pods and open orange service/hangar bridges. | Locally observed flank, strike, evade and regroup phases, coordinated strike craft and temporary physical decoys. | Light protection, short firing windows, finite ammunition and targetable decoys that expire. |
| Sporehost Communion | Irregular hollow graft scaffolds, mismatched salvaged plates and uneven ochre/green tendrils. | Disable, deliver physical pods through a real breach, maintain contact, then spend finite biomass over time. | Intact shields, screening, long range, cut anchors, repair and reactor scram prevent or stop conversion. |
| Assimilation Conclave | Asymmetric graphite lattice citadels, offset polyhedral segments and subdued emerald conduits. | Grapple, disable and apply bounded category adaptation; physical drones support interception and salvage-fed repair. | Power interruption, heat, alternating weapon categories, severed anchors and exhausted material/payload supply. |

The designs avoid recognizable franchise outlines. Dominion capitals use broad
casemates rather than a uniform wedge. Coalition fighters use offset utility
bridges rather than crossed wings. Conclave hulls are open, asymmetric
polyhedral scaffolds rather than solid cubes. Synod arcs contain real empty
space; Sporehost grafts retain an irregular, connected physical skeleton.

Every class adds its own physical decks and mount positions. Fighters remain
tiny through the existing compact-fighter rule. Bombers make finite committed
passes. Frigates and destroyers cover local contacts and firing lanes. Cruisers
and battleships visibly carry heavier mount architecture. Carriers launch their
own physically authored fighter class from actual supported hangars. Flagships
combine separately placed command, heavy weapons and launch bays; they are
not uniformly scaled battleships.

| Faction | Four mounted signatures | Mechanical distinction |
| --- | --- | --- |
| Synod | Plasma Cascade, Halo Lance, Needle Bloom, Sacrificial Overcharger | Interceptable guided heated bolts and local burn; occluded directional shield-bank pressure; finite physical penetration darts; charged attacks spend live shields. |
| Dominion | Solar Turbolance, Siege Column Emitter, Needle Interceptor Laser, Order Barrage Rack | Tracked heavy traveling energy bolts; long forward beam charge; short-range energy-fed physical-contact defense; simultaneous finite interceptable missile waves. |
| Coalition | Ion Breach Torpedo, Sting Dart Cannon, Ambush Rocket Pod, Decoy Scatter Emitter | Actual hit-bank pressure and surviving-reactor disruption; rapid recoiling kinetic darts; pass-gated finite rocket bursts; destructible physical bodies that misdirect targeting. |
| Sporehost | Breach Spore Pod, Caustic Bloom, Tendon Harpoon, Brood Shrapnel | Finite breach-gated infection anchors; bounded local corrosion; powered breakable equal/opposite tethers; short-range finite biological scatter. |
| Conclave | Tractor Conduit, Frequency Shear Beam, Nanite Breach Pod, Lattice Drone Launcher | Occluded breakable paired impulses; power/heat-fed category feedback; interceptable shield-gated finite boarding; registered physical drones and conserved salvage-fed repair. |

Ownership conversion keeps the target’s actual surviving hull, components,
damage, mass and supplies. A successful conversion changes control, not
geometry. Progress requires sustained surviving contact, time and real
resources; shields and local defenses block progression. Adaptation remains a
limited memory of weapon categories with expiry, capped mitigation, real power
cost and heat. Alternating attack families and damaging the frequency emitter
remain useful counters. No controller grants total immunity or free material.

The authoritative engine retains fixed `1/60` timing, ordered impacts, material
damage, fractures, directional shields, production limits and mounted thrust.
The versioned faction/controllers save all timers, resource stores, anchors,
memory and pending ownership work. Old battles use their saved rules rather
than inheriting new doctrine or systems. New modules register through one
additive boundary and remain independently reviewable.

## Procedural presentation contract

`VFSciFiPresentation.create(options)` returns `note(event)`, `clear()`,
`draw(ctx,params)` and `drawCharge(ctx,args)`. It is a lightweight cosmetic
reader. Events originate in successful mounted shots or actual engine
contacts; persistent cues originate in controller `renderData()`. Rendering
never advances infection, adaptation, recoil, damage, charge or resources and
never consumes world RNG. The transient pool holds at most 384 cosmetic rows,
independent of physical ships and projectiles. Culling and detail reduction
affect only drawing.

```js
const art = VFSciFiPresentation.create({
  enabled: () => combatPresentation,
  reducedMotion: () => warpCalm(),
  reducedFlash: () => catastrophePrefs.reducedFlash,
  time: () => sim
});
art.note({kind: part.kind, fleet: kit.fleet, phase: 'shot',
  x: muzzle.x, y: muzzle.y, angle: mount.angle, radius: model.cs * 2,
  time: sim});
// Existing drawOrdnance context is already transformed to world coordinates.
art.draw(ctx, {time: sim, scale: base * camera.z, visible,
  states: sciFi.renderData(), bodies: shipsById});
art.drawCharge(ctx, {ship, mount, part, kit, pose,
  time: sim, scale: base * camera.z, visible});
```

For a separate screen-coordinate overlay context, pass
`worldToScreen: p => screen(p.x,p.y)` to `draw`, and the same transform as
`screen` to `drawCharge`. Do not pass these transforms while the context is
already in world space. `bodies` is an ID lookup map; an optional `body(id)`
callback serves the same purpose. Both are read-only. Options may be booleans
or live callbacks, and effects obey the player’s reduced motion and reduced
flash settings. Call `clear()` when resetting, restoring or leaving a trial so
effects from an earlier scene or simulation clock do not linger. For a real
beam, a shot note may include its traced `points`; only that supplied physical
segment receives the faction line cue, with no invented extension.

Synod shots have compact prismatic facets and inward-facing charge petals.
Dominion siege mounts have long parallel wind-up bars and compact rectangular
volley glints. Coalition fire uses sparse orange/teal streaks; physical decoys
receive small open utility brackets rather than a false shield bubble.
Sporehost cues stay at real infection/corrosion anchors and live tendons.
Conclave draws only actual tractor lines, local boarding markers and small
category-memory ticks inside the surviving hull. No faction cue paints a
whole-screen flash, a giant fighter reactor halo, an invented chain reaction or
an invisible protective area.

Existing projectile trails, contact art and weapon audio remain available;
these additional cues communicate the real state without replacing physical
systems. New application screenshots, deterministic replay/import checks and
release/performance qualification are recorded by the integration owner after
the modular and generated standalone builds contain every slice.
