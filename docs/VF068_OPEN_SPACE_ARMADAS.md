# VF068 — Opposite-edge armadas and warp reinforcements

Open **V3 Battle → New battle**, enable **Open space · Last fleet standing**,
choose both factions and select **Start new battle**. Default stock fleets now
arrive at opposite ends of a clear arena, with a **6,400-unit approach corridor**
between their frontmost hulls. Fighters screen the main warship line; carriers
start behind it. The existing physical thrust, slow capital pacing, faction
maneuvers, sensors, guns and collision rules handle the approach and battle.

Every ship in the default opening enters through the procedural warp portal, wake and hull
stretch effects. Arrival runs on simulation time: small craft stabilize in
1.7 seconds, normal capitals in 2.5, and flagships/bastions in 3.2. They cannot
fire or propel themselves during stabilization. Reduced-motion/flash settings
continue to reduce the presentation. The ships have actual component hulls,
power, ammunition, directional shields and crew throughout the battle.

## Opening fleet

These are numbers of real instances, not new blueprints or a weapon balance change.
Each side receives the classes its selected faction actually supports.

| Class | Ships per side |
| --- | ---: |
| Fighter | 96 |
| Bomber | 24 |
| Frigate | 12 |
| Destroyer | 10 |
| Cruiser | 8 |
| Battleship | 6 |
| Carrier | 4 |
| Flagship | 2 |

An eight-class faction fields 162 ships. Legal bastions and spears add their own smaller groups. Capital-only fleets retain that doctrine;
Militia does not acquire capital ships. Custom factions retain their authored
roster counts. Explicit Fleet Studio scenes retain the exact selected counts,
formation and separation, beginning directly in their authored poses rather
than replacing the player's composition with the default opening.

## Carriers

Leave **Carrier production** enabled. Healthy, powered hangars continue launching
their faction's real fighters into the arena. Existing launch periods, hangar
queues, supported components and the original 500/1,000 fighter production governors
remain. Losing actual hangar material or power stops launches. Capital-only fleets
that have no fighters retain their existing restrictions. Carrier fighters leave
the ship normally; manual reinforcements arrive by warp.

Automatic home waves, capture-site shipyards, Machine construction and inter-system
travel remain off. Carrier production is a separate control and can be switched
off for an authored matchup. Finite paid weapon drones retain their own mechanics.

## Place reinforcements

1. Open **Command**.
2. Select the defending or attacking side, a class or **Combined task force**,
   and the number of groups/ships.
3. Click **Place reinforcements**, then click clear space inside the arena.
   Shift-click keeps placement active; Escape cancels it.

A fighter group has 12 craft; a bomber group has 6. A task force includes legal
strike craft and warships. Placement reserves each real physical hull immediately,
uses nearby clear slots and reports the actual placed/requested counts. It never
materializes overlapping ships, silently queues impossible arrivals or places
outside the arena. Shipyard designs can also deploy as warp reinforcements in
this current mode. The existing separate ram-drone placement remains unavailable
in arenas; finite mounted drone weapons continue to work.

Reinforcements are available until the battle completes. An arriving survivor
keeps the result unresolved until stabilization finishes. Victory still waits
for launched ordnance, pending damage, finite physical controllers and wrecks
to settle; the spent-hull cleanup from VF067 remains active.

## Saved battles and builds

New arenas use **version 3**. It permits bounded, saved local arrival phases and
carrier production while retaining physical aftermath resolution. Host and import
worker validate the same phase clock and reject malformed or completed arrivals
before changing the live world. Existing version-1 and version-2 arenas keep their
original outcomes, blocked manual reinforcement and production behavior. Loading
an old save does not enlarge its fleet or change its subsequent battle.

Fresh saves also use allocator version 2 to preserve the fighter count from its
last scheduled production poll. Loading a current battle no longer recomputes
that count early and changes a carrier launch at the governor. Older allocator
version-1 exports retain their original loader behavior. Keep current exports
for a current reader; older builds reject the new allocator version.

The source is `modular/`, including the pure `40-arena-armadas.js` planner.
`python3 tools/build_monolith.py --manifest tools/build_manifest.json` generates
the standalone HTML. No generated HTML is edited manually. The registry remains
25 factions and 218 physical stock designs; fighter size, blaster balance,
component damage, ship fractures, ammunition, shields and 1/60 simulation stay.

Qualification results and environment limits are recorded in
[VF068 verification](VF068_VERIFICATION.md); all 163 required gates are verified across the full run and its archive
follow-up. The reviewed [opening](images/vf068-arena-opening.png),
[reinforcement arrival](images/vf068-arena-arrival.png) and
[physical engagement](images/vf068-arena-engagement.png) captures come from
the final runtime's full release run.
Software CPU/Canvas verification does not establish gaming-hardware 60 FPS.
Rollback uses the complete source and standalone at `56f3435`, preserving new
version-3 exports for a compatible loader.
