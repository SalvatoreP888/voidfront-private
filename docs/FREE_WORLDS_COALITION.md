# Free Worlds Coalition

Current V3 fighter deployments use one slower, lower-damage blaster; the original
faction weapon systems remain on larger classes and in historical saves. See
[fighter balance](FIGHTER_BLASTER_BALANCE.md) for the physical refit and activation.

The Coalition adds eight separately authored component ships and four mounted
systems to the V3 sandbox. Its identity is original: narrow utility keels,
offset engine pods, open cargo bridges and mobile launch decks, with warm
off-white armor, orange hardware and teal instrumentation. The physical bays
and gaps are empty grid cells, rather than painted holes. Cutting their real
bridges can sever pods and weapon support.

| Class | Ship | Role and construction |
| --- | --- | --- |
| Fighter | Lantern interceptor | Tiny compact keel, staggered aft pods, rapid dart cannon and physical decoy ejector |
| Bomber | Lockpick ion bomber | Offset lower service pod, forward ion torpedo cradle and defensive dart cannon |
| Frigate | Patchwake picket | Narrow upper keel and long lower utility bridge, paired darts and a decoy mount |
| Destroyer | Switchback raider | Stepped upper drive deck, lower ammunition bridge, ion torpedoes and pass-only rockets |
| Cruiser | Crosswind strike cruiser | Separated upper torpedo shelf and aft-linked lower rocket deck, paired dart mounts |
| Battleship | Gatherlight battleship | Broad service center connecting unequal drive and ordnance pods, paired ion torpedoes and three real ammo stores |
| Carrier | Hearthspan mobile carrier | Open middle bay, long lower launch deck with two real hangars, defensive darts and ion torpedoes |
| Flagship | Many Roads command ship | Offset command keel, separated forward service shelves and one real launch bay, paired ion torpedoes and rocket pods |

Each ship has a connected occupied mask, actual reactors supplying its fitted
systems, batteries, cooling, mounted forward thrust, maneuver jets, crew,
sensors, warp hardware and finite ammunition. Light hulls use ordinary armor;
the fleet depends on movement rather than extra heavy casings. Fighters retain
the tiny V3 strike-craft scale. Capitals retain the existing slow class pacing.
The carrier builds the Coalition's own Lantern fighter through the existing
physical hangar and production governors.

## Four-beat raiding wings

Tactical pilots approach the side of a locally observed target, commit a short
strike, escape along that side and regroup beside a locally seen ally. Without
an observed ally they reform around their own withdrawal position. Another
pass alternates the approach side. Explicit player orders, withdrawal, transit
and warp take priority. Classic pilots and disabled faction tactics retain
their selected behavior.

The phases, committed anchor, target ID, bearing and phase expiry use the
existing saved pilot record. The controller does not ask a global fleet scan
to choose an unseen ally. Small craft and light warships use the same four
beats with different commitment durations; capitals keep their real mass and
turn limits while following their slower maneuver plan.

## Arsenal and counterplay

All four components are available in Shipyard's full catalogue, including
custom factions. Ordnance, recoil, material contacts, cover, directional
shields and point defense remain physical. Losing a mount's surviving support,
bridge or power prevents firing.

| Component | Actual behavior | Counterplay |
| --- | --- | --- |
| Ion Breach Torpedo | One interceptable torpedo spends 10 firing energy and two ammo units. Its hit shield bank takes ion pressure and a bounded recharge interruption. An unshielded contact with an actual surviving reactor reduces **that reactor's** generation by at most 35% for 2.4 seconds. Plating contacts do not disable an entire ship. | Intercept the casing, evade the torpedo, protect exposed reactors behind real material or restore the directional shield bank. Other reactors retain their generation; repeated hits cannot stack to total shutdown. |
| Sting Dart Cannon | One small physical dart every 0.22 seconds; each spends one energy and one ammo unit and causes real recoil. | Armor and shields absorb the small hits. Force the gun to lose its firing solution or exhaust its finite magazine. |
| Ambush Rocket Pod | Four individually powered and paid physical rockets, 0.10 seconds apart, during a committed strike or an explicit attack order. Ending the pass, changing the tracked contact or losing support cancels remaining shots and pays the normal recovery time. | Break the attack pass, cut the mount, intercept the rockets, or use cover and evasive thrust. The pod cannot launch salvos freely while regrouping. |
| Decoy Scatter Emitter | One destructible physical body, supplied by 12 firing energy and two ammo units, with an eight-second base recovery. It inherits launch motion and recoil, can be targeted and struck, and expires after six simulated seconds. | Destroy the decoy or keep a firing solution on the warship. It grants no immunity, shield, invisibility or guaranteed retarget. Cutting the ejector, losing its owner or leaving the scene also ends the decoy. |

The initial catalogue damage values are 22 per ion torpedo, seven per dart and
28 per ambush rocket. Stock capitals use the existing class rating with a
Coalition cap of three times catalogue damage; edited/custom designs retain
catalogue damage. These are an initial calibration rather than equal-win-rate
claims. Shield pressure cannot plant reactor disruption through a live shield.

## Physical ownership, saves and performance

`freeworlds-v1` identifies the separately versioned controller state. Decoy
records hold the IDs and generations of **real saved world bodies**; importing
them does not create replacement hulls. Reactor records hold the exact target
body, contacted part, expiry, bounded strength and source attribution. Timers
advance only with the authoritative fixed simulation clock. Rendering does not
advance mechanics or consume RNG.

Expiry and cleanup retain stable record order. There is no hidden runtime
decoy cap or ship/projectile budget reduction. Target acquisition remains in
the host's local contact indices; idle mounts do not query contacts while
recovering, and an empty mechanic controller does no body indexing. Import
validation rejects future versions, malformed references, duplicate bodies,
nonfinite timers and excessive mitigation before replacing live state.

`node tools/regress_freeworlds.cjs` checks original assembled hull integrity,
finite firing gates, pass cancellation, real-body lifetime/reference handling,
shield and actual reactor contact requirements, bounded generation loss,
mid-decoy/mid-ion continuation, canonical worker validation and four-phase
local doctrine. Whole-build browser/save/render and historical compatibility
qualification are owned by the expansion's integration gates; a pure Node
controller check alone does not establish full gameplay or 60 FPS.

For rollback, revert this faction's module and its registry/integration changes
together and regenerate the standalone application. Older saves remain
supported. Preserve backups of new Coalition scenes and live saves: earlier
releases do not understand its parts or `freeworlds-v1` mechanics.
