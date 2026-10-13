# VF066 — Larger Shipyard and rebuilt fleets

The Shipyard accepts **6–128 cells per axis**, with **48 × 32** space for new drafts, an explicit **Fit** control, and zoom up to 800%. Resizing retains all parts, supports undo/redo, and rejects cropping. The FRONT → indicator remains visible. The grid is construction space: class cell size still controls physical dimensions, and deployment retains the documented 420-unit physical radius bound.

All **25 factions / 218 stock ships** now have rebuilt physical architecture. Original component catalogues, mounted system counts and their update order are retained; real placement, armored outlines, empty bays, support connections, center of mass and inertia change. New combat outcomes are intentional. This uses no franchise artwork or copied ship templates.

The silhouettes follow each fleet’s visual language, with class proportions and role-specific construction. The six military inspirations emphasize industrial slabs and axial accelerators (Frontier), swept ceramic crescents (Synod), parasitic grafts and tendrils (Sporehost), broad angular siege shoulders (Dominion), compact interceptors and modular utility capitals (Free Worlds), and faceted modular citadels with recessed wells (Conclave). The other fleets retain their original identities with stronger architecture. See the complete rendered roster below.

![Every rebuilt stock hull](images/vf066-faction-hulls.png)

## Physical behavior and compatibility

- Stock grid dimensions and allocated voxel counts remain unchanged. The enlarged editor does not multiply stock fleet volume allocations.
- Fitted reactors, shields, propulsion, ammunition, hangars, cooling and weapon components remain physical and destructible. Structural cells and support paths are rebuilt; this changes damage exposure and fractures.
- Fighter engine bays are reserved before room packing to keep their forward thrust balanced. Fighters retain their compact world scale and one four-damage blaster every 0.60 seconds. Energy-only historical layouts have real structural space for the required magazine refit. Fighter reactor/magazine containment remains active.
- Fresh V3 battles save `fleet-hulls-v1` in player rules and V3 extras. Unknown, mismatched or incompatible markers are rejected before committing a load.
- Archives without this marker keep their saved physical geometry **and the old presets for future production/reinforcements**. Reset starts the current design version. Player-authored custom blueprints are not rebuilt.
- New-hull science-fiction mounts wait for alignment appropriate to the target’s angular size. This fixes off-axis misses without forcing contacts or bypassing material damage.
- Fleet Studio, Shipyard and V3 Battle share the same stock preset path. The historical `VFComponents.preset` API remains the frozen geometry source; `redesign` is the explicit pure construction operation.

## Verification

The [final VF067 release](VF067_VERIFICATION.md) qualifies the integrated fleet/editor source at `fa6f06e`: all 157 required gates and both 900-second soaks pass. Targeted results include 2,205 pure checks across 218 ships; both-build current and historical exact 120-tick save continuations, all actual stock spawns, blaster fighters and editor resizing. The browser screenshots use the same physical part renderer as the game. Blueprint gallery thumbnails fit their panels; battle retains compact fighter/world proportions. CPU/Canvas evidence does not qualify native WebGPU throughput or 60 FPS on gaming hardware.

## Rollback

Keep an exported battle save before changing versions. To review the prior release, use commit `54626a079817853fd0228ffbd40ed90d490e8114` (fighter blasters included). Restore that complete source/build revision to roll back the VF066 editor, presets and follow-up fixes; save copies containing 128-cell blueprints require VF066. Do not delete the saved hull marker to rewrite a live battle: physical templates and definitions must remain paired. No licensing, production governors, timestep or combat backend changes are part of VF066.
