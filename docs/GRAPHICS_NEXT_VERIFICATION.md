# Graphics Next hardening — November 1, 2026

Validated implementation commit: `957733894e488a40d28ca6154328c8cf8031f506`.
Verification run: https://github.com/SalvatoreP888/voidfront-private/actions/runs/41307705377

## Implemented and checked

Graphics Next 0.2 remains a separate, opt-in art style; the renderer backend is a separate setting. The existing WebGPU sprite atlas and Canvas renderer remain in place. This is not a claim that the entire GPU rasterizer or HUD has been rewritten.

- All **26 factions / 226 stock designs** were painted through real Chromium Canvas in both hull and interior views. Every grid-cell center was checked: empty physical columns remain transparent and occupied columns remain visible.
- Hull paint no longer displaces cells vertically or paints bevels across physical holes. Damage is shaded relative to the original cell's hit points, not a universal 110-HP threshold that incorrectly burned pristine low-HP components.
- The painter uses the authoritative component palette, including expansion and custom factions.
- Removed invented muzzle/engine lights based on bounding radius. Existing real component-mounted exhaust and muzzle effects remain. Additional light uses real hit cues and live projectiles, skips retired/intercepted rounds and respects reduced-flash preferences.
- Twenty Classic/Next switches leave the captured world and RNG unchanged. The next 120 physics ticks are identical under the two graphic styles.
- Browser integration emitted no runtime errors. Cached generated backgrounds, effect budgets and pure unit tests passed. Standalone generation and build parity passed.
- CI ran the complete Frontier integration, including the historical VF063 archive, against commit `169e760e208667c52d5ed3dc73c4dce761238bb3`.

## Existing failures repaired, not hidden

Comparing unchanged main `ae67941ac1c1d11d266e6fe4bcb1b7a15614efd2` with the original graphics branch showed identical current-battle state. Both failed the old archive comparison for exactly one field: the newer default `globals.options.spectacle=true` was being added to a save in which that field never existed. SaveCodec now preserves its absence. Immediate old-save round trips and the full subsequent 120-tick future match the historical build exactly.

The Frontier catalogue assertion still expected 25 factions after Grave Tide was added. It now explicitly requires 26, requires Grave Tide to be present, and keeps all original Frontier hull/weapon/physical-ammunition assertions.

## Scope and remaining qualification

These are software Canvas functionality and save-continuation results, not FPS, latency or large-fleet performance ratings. Real-hardware WebGPU appearance/device-loss testing, broader art direction and a complete GPU backend replacement are not claimed. Classic remains selectable. No simulation rule was changed by this graphics PR.

The temporary source-editing workflow was removed after its successful bounded branch commit. The retained `graphics-next` workflow is read-only and reruns native Canvas integration on pull requests and main.
