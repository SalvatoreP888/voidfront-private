# Next recommendation: projectile visuals owned by ViewStore

This is a proposed consumer migration, not another change to the current paired
run. Its representation need not preserve the rich simulation object graph.
Authoritative rounds, saves, RNG, solver order, physical actors and samples stay
unchanged. Only consumers and their readonly publication contract move.

The smallest credible domain is **all projectile presentation together**:
ordered active visuals, interpolation traces, guided paths, terminal visuals,
specialist drone/biter UI, and projectile counts. Migrating only the root round
records leaves the generic graph and its trace/alias dependencies in place.

## Evidence and size of the opportunity

Current assets profile (`_scratch/vf088/profile-assets/publication-profile.json`)
contains 2,386 projectile rows with 61,588 residual field slots and 2,398 sample
objects whose residual key is `points`. Numeric lanes are additional; these
counts are not CPU percentages. `TrajectoryFrameWriter` creates one live pair
array, sample object and Float64Array per active owner, plus terminal samples.
At that checkpoint the source structure therefore represents about 9,568
distinct generic nodes from round roots, live pairs, sample objects and typed
views alone, before path/specialist descendants. This is a source-derived
structural estimate, not an observed removal or speedup. The profile had 65,855
hot nodes. A measured graph census must verify the removed nodes and remaining
edges in the next prototype.

The present private channel still scans round fields and traces every outgoing
reference. It preserves rich compatibility while adding another collector and
decoder table. A compact consumer contract can eliminate those generic nodes
instead of relocating their scans.

## Concrete migration boundary

Add `ViewStore.projectileVisuals` containing ordered live and terminal rows,
generation-qualified visual keys, Float64 poses/ages/radii, exact optional visual
attributes, and flat Float64 arenas with offsets/counts for trace points and
guided paths. Preserve every current source sample and its order; introduce no
new limits or culling. Buffers belong to publication, never authority. Keep
previous/current stores until interpolation and terminal ownership release them.
Do not reconstruct a full round-shaped graph on the main thread.

Migrate these consumers as one reviewable slice:

1. `modular/js/03-main.js` ordnance reference/instanced/resident loops (4335,
   4412, 4443), `livingRoundView` (4440), and specialist draw helpers: saucer
   (4328), escalation (6107), seeker/path (6300), ram drone (7442), locator
   (7521), biter (7727), ancient spear (8134).
2. `modular/js/45-cinematic-engine.js:61` and
   `modular/js/21-combat-presentation.js:202`: consume explicit visual rows,
   retaining the existing draw expressions, order, colors, trails and blending.
3. Replace the main-side `combatSamples.importFrame/view/terminals` dependency
   (`modular/js/50-weapon-feel.js:37–41`) with ViewStore interpolation over the
   flat trace arena. Copy the interpolation arithmetic and naval clock order
   exactly; do not change authoritative sampling or terminal production.
4. HUD/status round counts (`03-main.js:1817`, 5366, 8902), drone focus and HUD
   (7502, 7517), biter counts (7751) read explicit counts/readonly specialist
   views. Drone focus also requires manual/id/systemId/pose data; drawing needs
   drone angle/blocks/manual and biter angle/id, so a plain-bullet-only schema
   would be incomplete.
5. `__simulationMirror.publish` (9046) stops installing authoritative `f.rounds`.
   Authoritative capture/save/inspection remains worker RPC. Audit remaining
   inspector/debug uses and route their rich queries on demand, not every frame.
   The current cinematic director primarily consumes actor views and committed
   events (6644 onward); preserve those event IDs/order, actor references and
   sound acknowledgments rather than publishing round internals for it.

## The necessary graph cut

Removing `view.rounds` alone is insufficient. `presentation.projectiles.rows`
currently points back to source round objects, and legacy mount targets can
retain pooled/retired rounds. Replace trace owners with visual keys and migrate
render-facing target/beam consumers to explicit keys or sampled endpoints.
Beam renderers already consume committed visual endpoints (for example
`drawTerranBeams`, 5739), which helps bound the cut. Do not mutate authoritative
mount targets. Keep actor-to-actor references where other consumers still need
them. The rest of the actor/terrain graph can remain the existing codec in this
first slice.

Use a private encoder assertion that rejects any authoritative projectile still
reachable from the generic publication graph. Every surviving edge must have a
named migrated consumer or an explicit cold query. Silent generic fallback
would conceal failure to remove the work. Inventory indirect helper reads,
custom faction/player visuals and all render backends before defining the final
visual field union; the source anchors above are a concrete starting inventory,
not a completed all-consumer proof.

## Gates appropriate to the new representation

Retain exact full authoritative saves/futures, RNG and solver checks. Replace
the raw DTO graph-equality gate for this migrated domain with consumer-visible
equivalence: ordered visual records/samples/events, exact interpolation values,
draw-operation traces and existing pixel checks at multiple render fractions,
all 26 factions/226 stock designs plus players, clean/non-clean modes and every
supported renderer. Include guided paths, specialty ordnance, terminal frames,
pause/load/reuse, drone focus/HUD and inspector queries. Tests should fail on
unmapped visual fields or lingering authoritative graph edges.

Measure complete worker publication plus transfer/decode/render cost and retained
heap against production, with graph node/edge/field counts proving the intended
cut. An extra typed packet is not itself success. Keep presented 30/60 FPS and
60 physical ticks/sec requirements separate; renderer-disabled diagnostics and
this structural estimate qualify neither target.
