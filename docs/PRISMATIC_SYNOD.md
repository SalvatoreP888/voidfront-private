# Prismatic Synod

Current V3 fighter deployments use one slower, lower-damage blaster; the original
faction weapon systems remain on larger classes and in historical saves. See
[fighter balance](FIGHTER_BLASTER_BALANCE.md) for the physical refit and activation.

The Synod commits behind directional shields, spends the same live reserve on
charged attacks, and pulls back when depleted. Pale ceramic arc shells surround
indigo channels and genuine open bays. This is an original fleet; its outlines,
names, colors and procedural effects are authored for Voidfront.

| Class | Authored hull | Physical arrangement |
| --- | --- | --- |
| Fighter | Votive skimmer | Tiny swept crescent with separate upper and lower petals; one plasma mount and a small shield module. |
| Bomber | Petalstrike bomber | Open fork with staggered petal tips; finite needle magazine and a lower plasma mount. |
| Frigate | Arcveil frigate | Tall protective arc with offset lance and plasma prongs; two fragile shield generators. |
| Destroyer | Oriel destroyer | Nested open shells with paired lance cradles and an inner service deck. |
| Cruiser | Vesper halo cruiser | Wide hollow halo, elevated lance petal and asymmetric lower firing platform; central overcharger. |
| Battleship | Reliquary battleship | Dual ceramic crescents around separate overcharger cradles, backed by three shield generators. |
| Carrier | Censer carrier | Long open petal bays, two real hangars and separate forward screening emitters; produces Votive fighters. |
| Flagship | Manyfold sanctuary | Nested sanctuary arcs, staggered external lance tips and one integrated hangar; four shield generators support two charged cradles. |

Each design has its own occupied mask and component placements. Engines,
reactors, batteries, cooling, shields and weapon cradles are physical components.
The fighter uses the existing compact-fighter scaling. Capital movement retains
the existing deliberate pacing, with slightly less hull endurance than ordinary
ships of its class. Protect the shield emitters and energy supply.

| Signature system | Mechanic | Counterplay |
| --- | --- | --- |
| Plasma Cascade | Three separately powered heated bolts, spaced 0.16 seconds apart. Guidance is bounded; bolts travel through the world and may be intercepted. Actual exposed material receives the existing finite local burn. | Intercept the slow bolts, move across their steering limit, block with cover, or sever the firing mount during the cascade. |
| Halo Lance | An occluded mounted beam puts 2.4× pressure on the shield bank its ray hits and postpones that bank’s recharge by 2.6 seconds. | Present another bank, obstruct the narrow forward ray, flank its restricted arc, or destroy its fragile support and power. |
| Needle Bloom | Seven physical crystal darts with a narrow fan and real material penetration. Each salvo spends seven finite magazine units. | Armor, separation, cover and interception reduce the hit; the battery eventually runs out of ammunition. |
| Sacrificial Overcharger | Requires 1.2 seconds of uninterrupted readiness and at least 36% live shield reserve. A successful heavy burst spends real power and 24% of installed shield capacity; damage rises by a bounded 48%. | Deplete its shield reserve during the visible charge, break alignment, deny power, sever the mount, or attack immediately after the reserve is spent. |

The `synod-v1` rule identifies the arsenal and doctrine. Only saved, bounded
mount charge/cascade timers advance; presentation never changes combat state.
Plasma burn uses the existing saved `dotHits` path. No shield reserve, ammunition,
mass or energy is conjured. A failed shot consumes no shield resource.

Autonomous ships commit at healthy reserve, withdraw below 28%, and resume only
after regenerating to 66%. They may shelter behind a shielded capital hull they
observe locally. Manual orders, legal warp travel and retreat take priority.
Bombers make a finite strike-and-break pass; tiny fighters retain the existing
attack/evasion controller while depleted fighters may withdraw for shields.

The focused pure contract is `node tools/regress_synod.cjs`. It covers authored
connected hulls, live power and shield support, finite ammunition, charged shield
cost, cancellation, mount save continuation and local shield-first decisions.
Root integration separately qualifies actual guidance, bank occlusion, battle
selection, Fleet Studio, Shipyard, carrier production and historical save
continuation in both modular and generated standalone applications.
