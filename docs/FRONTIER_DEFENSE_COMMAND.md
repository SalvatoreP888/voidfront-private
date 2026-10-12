# Frontier Defense Command — V3 phase 1

Current V3 fighter deployments use one slower, lower-damage blaster; the original
faction weapon systems remain on larger classes and in historical saves. See
[fighter balance](FIGHTER_BLASTER_BALANCE.md) for the physical refit and activation.

Issue [#2](https://github.com/SalvatoreP888/voidfront-private/issues/2) is the
first vertical slice of [#1](https://github.com/SalvatoreP888/voidfront-private/issues/1).
This slice adds one faction: **20 factions / 178 designs**, including all
19 previous factions and 170 previous designs. The five remaining factions
require subsequent reviewed phases; they are not implemented here.

## Fleet and identity

Frontier hulls use slate armor, pale blue instrumentation, stepped service
decks, staggered engine pods and exposed forward accelerator cradles. All
eight masks and loadouts are independently authored occupied grids. Open
service channels remain empty physical space; support failures can fracture
them. These are original procedural assemblies and assets.

| Class | Ship | Physical role |
| --- | --- | --- |
| Fighter | Kestrel interceptor | Tiny gauss craft; committed independent attack passes |
| Bomber | Breachfin bomber | Twin utility pods, torpedo strikes and gauss support |
| Frigate | Palisade escort | Gauss and paired flak screen |
| Destroyer | Anvil destroyer | One forward mass driver, torpedo and escort batteries |
| Cruiser | Longwatch cruiser | Two forward drivers and open service racks |
| Battleship | Iron Meridian battleship | Separated heavy accelerator cradles, paired torpedoes and gauss banks |
| Carrier | Depot carrier | Two real hangars, four flak mounts and defensive gauss |
| Flagship | Resolute command ship | Three forward accelerators, screened decks and a real launch bay |

Fighters retain the compact V3 scale. Capitals retain deliberate class speeds;
Frontier destroyer and larger hulls use 90% base speed/acceleration and 85%
base turn rate before the existing pacing rules. Carrier governors and
production cadence remain unchanged: 500 defender / 1,000 attacker fighters.

## Arsenal and counterplay

Every part is available in the full Shipyard catalogue, including empty custom
factions. Each projectile inherits its actual rotating muzzle velocity and
causes recoil from its initialized world momentum. Material, shield-bank,
cover, lifetime and point-defense contacts use the existing swept solver.

| Part | Distinct behavior | Counterplay |
| --- | --- | --- |
| Spinal Mass Driver | 1.6-second aligned powered charge; heavy penetrator; 7.2-second base recovery | Flank the narrow forward arc, break alignment, cut its cradle or shut down its reactor/bridge |
| Siege Kinetic Torpedo | Slow unguided armor breacher, confined 28-unit blast, four magazine units per shot | Intercept its real casing, evade its firing lane or use directional shields |
| Interceptor Flak Ring | 650-unit local defense, three physical canister pellets, three magazine units per salvo | Attack beyond its range, use cover or force ammunition depletion; beams are not interceptable |
| Burst Gauss Battery | Three separate powered shots at 0.12-second spacing; per-shot ammo and recoil | Break the tracked firing solution or destroy its physical mount; an aborted burst still pays recovery |

Catalogue damage is 180 / 90 / 54 total per flak salvo / 18 per gauss shot.
Native capital batteries use their class rating, capped at four times catalogue
damage; edited/custom designs retain catalogue damage. Installed component
health and available power scale actual delivered energy. These values are an
initial balance, not a claim of equal matchup win rates.

The combined-arms doctrine puts escorts ahead and to the sides of locally
observed heavy hulls, leaves their forward firing lanes open, sends bombers
around screen edges and holds capitals bow-on while firing. Fighters use the
existing compact attack-pass controller. Manual orders, withdrawal and travel
retain priority. Classic pilots and disabled faction tactics retain their
selected behavior.

## Test it

Choose **Frontier Defense Command** on either side of **V3 Battle**, including
mirror battles. Load any of its eight ships in **Shipyard**, use **Hull / Systems**
and the **FRONT →** cue, edit it, deploy it or use **Test ship**. Fleet Studio
supports Frontier stock ships in scenes, trials, custom rosters and rematches.
The selected-ship arsenal panel displays real mount readiness, charge, pending
burst fire, depleted ammunition and insufficient firing energy.

The standalone application is generated from modular source using
`python3 tools/build_monolith.py --manifest tools/build_manifest.json`.
See [verification](VF064_VERIFICATION.md) for measured results and limitations.

![Eight Frontier component assemblies with distant silhouettes](images/vf064-frontier-roster.png)

Each preview fits its own blueprint; the 48-pixel thumbnails show the distinct
outlines. In combat, fighters retain their tiny size relative to capitals.

## Performance scope

Frontier targeting uses the existing local contact buckets and shared incoming
ordnance grid. Only escorts query nearby capital support; fighters do not scan
the fleet for leaders. Recovering mounts advance their real timers without
contact queries or muzzle geometry work. Rotating batteries reacquire and aim
when ready; active charges and bursts continue validating their live firing
solution. No actor, projectile, production, collision or damage caps are added.
Measured CPU/Canvas results and their limits are in the verification report.

## Phase 0 integration map and rollback

- `27-frontier-fleet.js` owns original identity, eight assembly plans, four part
  IDs, pure mount timing/validation and role-specific doctrine calculations.
  It loads before assets/components in both build paths. Existing expansion
  data and historical component reference tables remain intact.
- `07-v2-assets.js` and `10-component-core.js` register its metadata, catalogue,
  presets and physical glyphs. `03-main.js` supplies authoritative power/ammo,
  local contact indices, real projectiles/recoil, AI, native production and
  selected-ship presentation. Existing UI registries expose the added content.
- `frontier-v1` is present only in battles using the faction or its parts.
  Existing per-mount records persist charge, burst remainder/timer and target
  identity; there is no second global Frontier simulation. The host and import
  worker reject missing/future markers and corrupt mount state before commit.
- `regress_frontier.cjs` compares all 170 previous blueprints, complete voxel
  models and outputs to published `169e760`. Existing 146/24 contracts retain
  their original counts and fingerprints. Added checks live in dedicated
  Frontier suites; old inventory tests explicitly scope the prior inventory.
- Roll back by reverting the VF064 feature commits together and regenerating
  the standalone. Older saves remain supported. Back up new Frontier saves:
  the older application correctly cannot resume unsupported new parts/rules.

No main merge, license change or repository publication is part of this phase.
The owner reviews this draft PR before Phase 2 begins.
