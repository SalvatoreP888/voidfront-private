# Fighter ammunition failure containment

The October 11 fighter recording showed small hulls shedding white material and orange salvos around dying craft. The published VF064 engine was reproduced against actual `main` commit `d1dde3d3cfb0baed398844268aa12c0560b295a0`: damage to a fighter's finite ammunition component starts the same repeated magazine cookoff used by capital ships. After the fighter loses its core, physical fragmentation transfers its surviving ammunition and fuse into wreck sections. A clear outlet on one of those sections launches friendly-fire `catastrophe-shrapnel` rounds. Thus a dead fighter can appear to keep shooting even though its weapon AI has stopped.

The targeted browser fixture disabled every fighter weapon subsystem, damaged actual ammunition cells to start a fuse, and damaged actual core cells until normal destruction fractured the ship. Published code emitted four positive-damage shrapnel rounds from fighter wrecks at ticks 65 and 98. This establishes an engine path for the unwanted salvos; the video alone cannot identify every individual incoming hit or casualty. White chips remain real damaged material, and ordinary enemy fire can still destroy fighters.

Fresh V3 battles now opt into `fighter-safety-v1` through matching `fighterSafety` markers in their rules and authoritative save extras. A failing fighter ammunition store consumes its remaining finite inventory once and damages only its own surviving ammunition cells. It produces no cookoff projectile, blast against another body, or cookoff recoil. Detached fighter stores follow the same rule and preserve their actual inventory share. Healthy magazine capacity and normal weapon logistics remain unchanged.

The effect uses a short hull-sized local burst instead of a capital magazine fan. Rendering remains independent of damage, inventory, simulation RNG and the fixed 1/60-second tick. Ordinary physical fragments and their collisions remain authoritative.

Unmarked historical saves retain their original cookoff mechanics and exact continuation. Bomber and capital magazines also retain their existing finite salvos and physical consequences. Save validation rejects unknown, disagreeing or incompatible safety markers before applying a world.

## Targeted evidence

- `tools/regress_fighter_combat_safety.cjs`: eleven contracts cover finite consumption, actual ammunition-cell removal, all vent orientations, empty/expended stores, fracture conservation, exact live-fuse continuation, historical/capital behavior, bounded local rendering, and two host/import-worker marker contracts that reject incompatible imports atomically.
- `tools/regress_fighter_combat_safety.mjs`: actual published before/after browser reproduction, source hashes, complete historical and marked checkpoint graphs and 180-tick futures, physical wreck ordnance, CPU/Canvas backend readback and runtime errors. Run against both modular and generated standalone builds using `VF_FIGHTER_SAFETY_REFERENCE_URL` to serve the actual VF064 application.
- The published baseline fails the two new-rule expectations while retaining its exact historical checkpoint and future. The deterministic published scenario is included in both isolated before/after reports.
- Existing destruction contracts: 48 passed. Existing catastrophe presentation contracts: 20 passed, including historical drawing-command comparisons.

The isolated twenty-faction modular and generated standalone applications each passed all eight browser checks: the published scenario emitted four wreck rounds, the contained scenario emitted zero, both historical and new complete 180-tick futures matched exactly, both save markers agreed, and neither build produced a browser runtime error. Both served source inventories remained frozen during their runs. Complete raw reports and logs are retained in [the qualification evidence](../tools/perf_evidence/vf065-fighter-safety-qualification.json); [the verification report](VF065_FIGHTER_SAFETY_VERIFICATION.md) records the exact source, commands and limitations.

These targeted results must be included in the final release qualification for the final source revision. They do not establish hardware GPU performance or a massive-battle FPS claim.
