# Graphics Next — reversible presentation rebuild

## Goal

Replace Voidfront V3's visual *production system* without replacing the battle simulation. The final target is a high-density, readable fleet battle that still looks like real authored ships: distinct silhouettes, physical turrets, lighting, shield banks, hull breaches, engine plumes, wreckage and impressive sustained ordnance. The original source and 25 factions / 218 designs are the canonical inputs. The existing WebGPU rendering backend and Canvas fallback are preserved until qualified replacements exist.

**Status: experimental Phase 1. This is a real, working integration, not a complete new graphics backend, a performance qualification, or a new commercial art package.**

## What is in this branch

- `modular/js/42-graphics-next.js`: separate, presentation-only module, no network calls or external assets.
- In **Graphics backend → Graphics style**, select **Next Graphics · experimental**. Default remains **Classic**. This is independent of **Renderer** (WebGPU or Canvas 2D), and can be switched in the current battle.
- New procedural hull rasterizer, using the *current* material/health/occupancy grid. A ship that loses cells has literal holes. High/low material surfaces receive directional highlights, hard shadow faces, panel breaks, part-specific details and charred damage. Faction paint is supplied by the existing palette catalogue.
- Original model scale and world-space sprite coordinates are retained. Rebuilding and switching a cached hull increments the canvas atlas version so WebGPU can refresh the texture.
- New seeded, cached deep-space nebula and star clusters, decoupled from simulation RNG and camera movement.
- Additional limited glows for active engines, weapon fire and moving rounds, using a cached texture; effects are read-only and bounded at 120 ship cues / 180 rounds per frame. **The underlying actors and rounds are never capped or culled from the simulation.**
- Same existing renderer, orders, saves, physics, gameplay, UI interaction, damage/turrets, cinematic camera, GPU fallback and old graphics option.
- Updated standalone single-file `Voidfront_Ancients_Ascendant.html` and reproducibility manifest.

The new painter replaces the *art recipe for hulls and background* in experimental mode. It does **not** yet replace the GPU rasterizer, all particle/beam routines, the UI, or the component model. These remain shared during staged rollout. Performance claims must not be made from the introduction of this module.

## Scene and GPU architecture for Phase 2+

Use an explicit read-only rendering snapshot that separates these layers:

1. **Background:** cached and optionally parallax nebula, volumetric dust, distant stars, stars as anti-aliased subpixel points.
2. **Structures:** physically occupied sites, bases, asteroids and destroyed hull sections, each with authored material families.
3. **Hull surfaces:** batched image atlas draw with live per-ship region, correct transform and precise damage invalidation; no generic impostor rectangle substitutions.
4. **Propulsion/weapon mounts:** actual turret mount positions, weapon recoil and thruster state from authoritative simulation, not decorative invented positions.
5. **Weapons/effects:** separate layers for projectiles, trails, shield impacts, beams, flashes, explosions and drifting wreck material; cap only nonessential presentation pixels.
6. **Tactical overlays:** selections, orders, contact indicators and readable ship names, independent of cinematic effects.
7. **Post pass:** optional bloom/exposure/color calibration with reduced-motion and low-end fallbacks. UI composited on top, readable at all scales.

An efficient future WebGPU path should batch by atlas/material and compositing order, expose texture UVs on ship-instance data, avoid per-frame resource churn and upload only dirty sprites. Never replace true hull textures with approximate solid quads (the VF-021 experiment already showed why). Add render profiling *before* changing data layouts or thread ownership. The existing GPU simulation and fixed 1/60-step source of truth must remain independent from this renderer.

## Test and acceptance contract

**Phase 1 automated check:** `node tools/regress_graphics_next.cjs` (also in the normal core profile).

It checks stable procedural values, intact/removed cells, material-driven sprites, non-mutation of input arrays, component metadata, cutaways, background creation, and bounded cosmetic effects at large counts. The experimental painter must never invoke `Math.random` or advance a battle tick. It must not attach a new field to serialized game state.

**Still required before enabling by default:**

- Test Canvas and actual WebGPU browsers at low/high DPI with manual ship selection, camera motion, X-ray/interior mode, live damage, repairs, projectile collisions, warp, device loss and style switching.
- Screenshot and state-hash comparisons: Classic before/after and Next with identical battle seeds; switching visual style must not change the authoritative world hash or saved battle content. Preserve existing classic pixel golden fixtures.
- Separate software adapter tests from real hardware benchmarks, profiling frame cost, memory, atlas invalidation, upload count and time-base interpolation; qualify high actor/round density without altering simulation cadence or offscreen physics.
- Compare readability at full-fleet view and shipyard zoom; distinct silhouettes, faction colors and weapon glows must remain readable even when bloom is disabled.
- Audit all 25 factions, old saves, physical wreck states, and 218 authored silhouettes. Stress effect budgets, chromatic contrast, accessibility and signed desktop packaging.
- Measure full performance and memory after integrating true batched UV instancing; do not claim 60 FPS, 2,000-ship real time, or hardware GPU qualification until measured on named devices.

## Rollback and compatibility

Choose **Classic · current visuals** to return to the original visual recipes immediately. The experimental selector intentionally does not enter save-format rules. The original WebGPU / Canvas renderer preference and recoverability remain separate from the art choice. The single-file build works without external downloads and includes the new optional module.

This work does not select a license or authorize public redistribution.
