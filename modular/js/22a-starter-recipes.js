/* VF starter ship recipes — pure data, NOT wired into the game.
 * This file is intentionally referenced by NEITHER modular/index.html NOR
 * tools/build_monolith.py (INPUTS table), so the generated monolith
 * Voidfront_Ancients_Ascendant.html is unchanged. No engine code is touched.
 *
 * Blueprint conventions (see modular/js/10-component-core.js):
 * - Catalog: `specs` table (~line 14) -> `catalog` (id -> {w,h}). Every
 *   `kind` below exists there; footprints below match the catalog exactly.
 * - Blueprint part: {kind,x,y,rotation} (normalize, ~line 128). Rotation only
 *   swaps w/h via size(): rotation odd => {w:c.h,h:c.w}. All multi-cell
 *   pieces below use rotation 0 (w=c.w,h=c.h); 1x1 pieces are rotation-free.
 *   The per-piece comments give the exact blueprint counterpart.
 * - Grids: canonical class widths `widths` (frigate:20, destroyer:24);
 *   heights follow the aegis aspect .76 (frigate 20x15, destroyer 24x18).
 *   Same functional coordinates as Components.preset('aegis', …) functional
 *   cores (verified against the live generator); structural filler is a
 *   hand-authored minimal connector set instead of the full preset filler.
 * - Validity (analyze, ~line 141): single connected component, one bridge,
 *   one reactor, one rotation-0 thruster; power (67) <= generation (80), and
 *   ammo/maneuver/sensor/warp all present, so zero errors AND zero warnings.
 *   Verified with C.normalize + C.analyze before check-in.
 *
 * Recipe shape: {version, faction, class, name, grid, pieces, palette}.
 * Piece shape: {kind, x, y, w, h} (footprint in grid cells, origin top-left).
 * Palette: the aegis ten-color faction palette (modular/js/03-main.js, the
 * aegis roster entry) as passed to setPalette(faction, colors).
 */
(function (root) {
  'use strict';
  // Aegis ten-color palette: [0..9] -> hull #1, shadow #2, weapon #3,
  // engine #4, core #5, dark #6, window #7, accent #8, bright/trim #9.
  const AEGIS_PALETTE = Object.freeze([
    '#000000', '#899baa', '#384d5c', '#bd7853', '#7dd8f3',
    '#d59b58', '#172a35', '#adc9d0', '#697f90', '#d8e2e4'
  ]);
  const api = {
    version: 1,
    recipes: Object.freeze([
      Object.freeze({
        version: 1,
        faction: 'aegis',
        class: 'frigate',
        name: 'Ward frigate',
        grid: Object.freeze({ w: 20, h: 15 }),
        palette: AEGIS_PALETTE,
        pieces: Object.freeze([
          // -- Functional core (aegis frigate preset coordinates) --
          { kind: 'reactor', x: 8, y: 6, w: 2, h: 2 }, // bp {reactor,8,6,r0} 2x2 power core
          { kind: 'bridge', x: 12, y: 6, w: 2, h: 2 }, // bp {bridge,12,6,r0} 2x2 command (required)
          { kind: 'warp', x: 5, y: 6, w: 2, h: 2 }, // bp {warp,5,6,r0} 2x2 drive
          { kind: 'thruster', x: 2, y: 4, w: 1, h: 2 }, // bp {thruster,2,4,r0} forward-facing (required)
          { kind: 'thruster', x: 2, y: 9, w: 1, h: 2 }, // bp {thruster,2,9,r0} aft pair
          { kind: 'cannon', x: 15, y: 7, w: 2, h: 1 }, // bp {cannon,15,7,r0} primary bow gun
          { kind: 'cannon', x: 8, y: 4, w: 2, h: 1 }, // bp {cannon,8,4,r0} dorsal gun
          { kind: 'shield', x: 8, y: 9, w: 2, h: 2 }, // bp {shield,8,9,r0} 2x2 bank
          { kind: 'battery', x: 7, y: 4, w: 1, h: 2 }, // bp {battery,7,4,r0} burst store
          { kind: 'cooler', x: 5, y: 9, w: 1, h: 2 }, // bp {cooler,5,9,r0} heat sink
          { kind: 'repair', x: 3, y: 7, w: 2, h: 1 }, // bp {repair,3,7,r0} refit shop
          { kind: 'flak', x: 7, y: 10, w: 1, h: 1 }, // bp {flak,7,10,r0} point defense
          { kind: 'crew', x: 10, y: 9, w: 2, h: 1 }, // bp {crew,10,9,r0} complement
          { kind: 'ammo', x: 14, y: 7, w: 1, h: 2 }, // bp {ammo,14,7,r0} feeds cannon+flak
          { kind: 'maneuver', x: 6, y: 4, w: 1, h: 1 }, // bp {maneuver,6,4,r0} jets
          { kind: 'maneuver', x: 6, y: 10, w: 1, h: 1 }, // bp {maneuver,6,10,r2} (1x1: r2 == r0)
          { kind: 'sensor', x: 14, y: 6, w: 1, h: 1 }, // bp {sensor,14,6,r0} acquisition
          // -- Structural connectors (hand-authored; preset filler replaced) --
          { kind: 'frame', x: 3, y: 4, w: 1, h: 1 }, // bp {frame,3,4,r0} dorsal spine
          { kind: 'frame', x: 4, y: 4, w: 1, h: 1 }, // bp {frame,4,4,r0} dorsal spine
          { kind: 'frame', x: 5, y: 4, w: 1, h: 1 }, // bp {frame,5,4,r0} dorsal spine
          { kind: 'corridor', x: 8, y: 5, w: 1, h: 1 }, // bp {corridor,8,5,r0} gun->reactor riser
          { kind: 'corridor', x: 9, y: 5, w: 1, h: 1 }, // bp {corridor,9,5,r0} gun->reactor riser
          { kind: 'frame', x: 3, y: 5, w: 1, h: 1 }, // bp {frame,3,5,r0} port link
          { kind: 'corridor', x: 4, y: 5, w: 1, h: 1 }, // bp {corridor,4,5,r0} port link
          { kind: 'corridor', x: 4, y: 6, w: 1, h: 1 }, // bp {corridor,4,6,r0} port link
          { kind: 'corridor', x: 7, y: 6, w: 1, h: 1 }, // bp {corridor,7,6,r0} warp->reactor bridge
          { kind: 'corridor', x: 7, y: 7, w: 1, h: 1 }, // bp {corridor,7,7,r0} warp->reactor bridge
          { kind: 'corridor', x: 10, y: 6, w: 1, h: 1 }, // bp {corridor,10,6,r0} reactor->bridge deck
          { kind: 'corridor', x: 11, y: 6, w: 1, h: 1 }, // bp {corridor,11,6,r0} reactor->bridge deck
          { kind: 'corridor', x: 10, y: 7, w: 1, h: 1 }, // bp {corridor,10,7,r0} reactor->bridge deck
          { kind: 'corridor', x: 11, y: 7, w: 1, h: 1 }, // bp {corridor,11,7,r0} reactor->bridge deck
          { kind: 'corridor', x: 12, y: 8, w: 1, h: 1 }, // bp {corridor,12,8,r0} bridge->crew drop
          { kind: 'corridor', x: 13, y: 8, w: 1, h: 1 }, // bp {corridor,13,8,r0} bridge->ammo drop
          { kind: 'frame', x: 12, y: 9, w: 1, h: 1 }, // bp {frame,12,9,r0} crew tie
          { kind: 'frame', x: 13, y: 9, w: 1, h: 1 }, // bp {frame,13,9,r0} crew tie
          { kind: 'corridor', x: 5, y: 8, w: 1, h: 1 }, // bp {corridor,5,8,r0} warp->cooler drop
          { kind: 'corridor', x: 6, y: 8, w: 1, h: 1 }, // bp {corridor,6,8,r0} warp->cooler drop
          { kind: 'corridor', x: 3, y: 8, w: 1, h: 1 }, // bp {corridor,3,8,r0} repair->stern drop
          { kind: 'corridor', x: 4, y: 8, w: 1, h: 1 }, // bp {corridor,4,8,r0} repair->stern drop
          { kind: 'frame', x: 3, y: 9, w: 1, h: 1 }, // bp {frame,3,9,r0} stern link
          { kind: 'frame', x: 4, y: 9, w: 1, h: 1 }, // bp {frame,4,9,r0} stern link
          { kind: 'frame', x: 3, y: 10, w: 1, h: 1 }, // bp {frame,3,10,r0} stern sill
          { kind: 'frame', x: 4, y: 10, w: 1, h: 1 }, // bp {frame,4,10,r0} stern sill
          { kind: 'armor', x: 17, y: 7, w: 1, h: 1 }, // bp {armor,17,7,r0} bow tip
          { kind: 'armor', x: 10, y: 4, w: 1, h: 1 }, // bp {armor,10,4,r0} dorsal block
          { kind: 'frame', x: 10, y: 5, w: 1, h: 1 }, // bp {frame,10,5,r0} dorsal block
          { kind: 'corridor', x: 11, y: 8, w: 1, h: 1 }, // bp {corridor,11,8,r0} crew riser
          { kind: 'corridor', x: 10, y: 8, w: 1, h: 1 } // bp {corridor,10,8,r0} crew riser
        ])
      }),
      Object.freeze({
        version: 1,
        faction: 'aegis',
        class: 'destroyer',
        name: 'Bulwark destroyer',
        grid: Object.freeze({ w: 24, h: 18 }),
        palette: AEGIS_PALETTE,
        pieces: Object.freeze([
          // -- Functional core (aegis destroyer preset coordinates) --
          { kind: 'reactor', x: 9, y: 8, w: 2, h: 2 }, // bp {reactor,9,8,r0} 2x2 power core
          { kind: 'bridge', x: 15, y: 8, w: 2, h: 2 }, // bp {bridge,15,8,r0} 2x2 command (required)
          { kind: 'warp', x: 6, y: 8, w: 2, h: 2 }, // bp {warp,6,8,r0} 2x2 drive
          { kind: 'thruster', x: 3, y: 5, w: 1, h: 2 }, // bp {thruster,3,5,r0} forward-facing (required)
          { kind: 'thruster', x: 3, y: 11, w: 1, h: 2 }, // bp {thruster,3,11,r0} aft pair
          { kind: 'cannon', x: 19, y: 8, w: 2, h: 1 }, // bp {cannon,19,8,r0} primary bow gun
          { kind: 'cannon', x: 10, y: 4, w: 2, h: 1 }, // bp {cannon,10,4,r0} dorsal gun
          { kind: 'shield', x: 11, y: 11, w: 2, h: 2 }, // bp {shield,11,11,r0} 2x2 bank
          { kind: 'battery', x: 8, y: 4, w: 1, h: 2 }, // bp {battery,8,4,r0} burst store
          { kind: 'cooler', x: 6, y: 11, w: 1, h: 2 }, // bp {cooler,6,11,r0} heat sink
          { kind: 'repair', x: 4, y: 8, w: 2, h: 1 }, // bp {repair,4,8,r0} refit shop
          { kind: 'flak', x: 10, y: 13, w: 1, h: 1 }, // bp {flak,10,13,r0} point defense
          { kind: 'crew', x: 12, y: 10, w: 2, h: 1 }, // bp {crew,12,10,r0} complement
          { kind: 'ammo', x: 14, y: 10, w: 1, h: 2 }, // bp {ammo,14,10,r0} feeds cannon+flak
          { kind: 'maneuver', x: 7, y: 4, w: 1, h: 1 }, // bp {maneuver,7,4,r0} jets
          { kind: 'maneuver', x: 7, y: 13, w: 1, h: 1 }, // bp {maneuver,7,13,r2} (1x1: r2 == r0)
          { kind: 'sensor', x: 17, y: 7, w: 1, h: 1 }, // bp {sensor,17,7,r0} acquisition
          // -- Structural connectors (hand-authored; preset filler replaced) --
          { kind: 'frame', x: 4, y: 4, w: 1, h: 1 }, // bp {frame,4,4,r0} dorsal spine
          { kind: 'frame', x: 5, y: 4, w: 1, h: 1 }, // bp {frame,5,4,r0} dorsal spine
          { kind: 'frame', x: 6, y: 4, w: 1, h: 1 }, // bp {frame,6,4,r0} dorsal spine
          { kind: 'armor', x: 9, y: 4, w: 1, h: 1 }, // bp {armor,9,4,r0} gun block
          { kind: 'frame', x: 4, y: 5, w: 1, h: 1 }, // bp {frame,4,5,r0} port link
          { kind: 'frame', x: 5, y: 5, w: 1, h: 1 }, // bp {frame,5,5,r0} port link
          { kind: 'frame', x: 6, y: 5, w: 1, h: 1 }, // bp {frame,6,5,r0} port link
          { kind: 'frame', x: 4, y: 6, w: 1, h: 1 }, // bp {frame,4,6,r0} port drop
          { kind: 'frame', x: 5, y: 6, w: 1, h: 1 }, // bp {frame,5,6,r0} port drop
          { kind: 'frame', x: 6, y: 6, w: 1, h: 1 }, // bp {frame,6,6,r0} port drop
          { kind: 'corridor', x: 6, y: 7, w: 1, h: 1 }, // bp {corridor,6,7,r0} warp riser
          { kind: 'corridor', x: 7, y: 7, w: 1, h: 1 }, // bp {corridor,7,7,r0} warp riser
          { kind: 'frame', x: 3, y: 7, w: 1, h: 1 }, // bp {frame,3,7,r0} stern link
          { kind: 'corridor', x: 3, y: 8, w: 1, h: 1 }, // bp {corridor,3,8,r0} repair tie
          { kind: 'corridor', x: 4, y: 7, w: 1, h: 1 }, // bp {corridor,4,7,r0} repair riser
          { kind: 'corridor', x: 5, y: 7, w: 1, h: 1 }, // bp {corridor,5,7,r0} repair riser
          { kind: 'corridor', x: 8, y: 6, w: 1, h: 1 }, // bp {corridor,8,6,r0} power run
          { kind: 'corridor', x: 9, y: 6, w: 1, h: 1 }, // bp {corridor,9,6,r0} power run
          { kind: 'corridor', x: 8, y: 7, w: 1, h: 1 }, // bp {corridor,8,7,r0} power run
          { kind: 'corridor', x: 9, y: 7, w: 1, h: 1 }, // bp {corridor,9,7,r0} power run
          { kind: 'corridor', x: 8, y: 8, w: 1, h: 1 }, // bp {corridor,8,8,r0} reactor tie
          { kind: 'corridor', x: 8, y: 9, w: 1, h: 1 }, // bp {corridor,8,9,r0} reactor tie
          { kind: 'corridor', x: 11, y: 8, w: 1, h: 1 }, // bp {corridor,11,8,r0} mid deck
          { kind: 'corridor', x: 12, y: 8, w: 1, h: 1 }, // bp {corridor,12,8,r0} mid deck
          { kind: 'corridor', x: 13, y: 8, w: 1, h: 1 }, // bp {corridor,13,8,r0} mid deck
          { kind: 'corridor', x: 14, y: 8, w: 1, h: 1 }, // bp {corridor,14,8,r0} mid deck
          { kind: 'corridor', x: 11, y: 9, w: 1, h: 1 }, // bp {corridor,11,9,r0} mid deck
          { kind: 'corridor', x: 12, y: 9, w: 1, h: 1 }, // bp {corridor,12,9,r0} mid deck
          { kind: 'corridor', x: 13, y: 9, w: 1, h: 1 }, // bp {corridor,13,9,r0} mid deck
          { kind: 'corridor', x: 14, y: 9, w: 1, h: 1 }, // bp {corridor,14,9,r0} ammo riser
          { kind: 'frame', x: 16, y: 7, w: 1, h: 1 }, // bp {frame,16,7,r0} sensor tie
          { kind: 'frame', x: 17, y: 8, w: 1, h: 1 }, // bp {frame,17,8,r0} sensor drop
          { kind: 'frame', x: 18, y: 8, w: 1, h: 1 }, // bp {frame,18,8,r0} bow link
          { kind: 'armor', x: 21, y: 8, w: 1, h: 1 }, // bp {armor,21,8,r0} bow tip
          { kind: 'corridor', x: 6, y: 10, w: 1, h: 1 }, // bp {corridor,6,10,r0} lower deck
          { kind: 'corridor', x: 7, y: 10, w: 1, h: 1 }, // bp {corridor,7,10,r0} lower deck
          { kind: 'corridor', x: 8, y: 10, w: 1, h: 1 }, // bp {corridor,8,10,r0} lower deck
          { kind: 'frame', x: 9, y: 10, w: 1, h: 1 }, // bp {frame,9,10,r0} lower deck
          { kind: 'frame', x: 10, y: 10, w: 1, h: 1 }, // bp {frame,10,10,r0} lower deck
          { kind: 'corridor', x: 11, y: 10, w: 1, h: 1 }, // bp {corridor,11,10,r0} shield riser
          { kind: 'frame', x: 3, y: 9, w: 1, h: 1 }, // bp {frame,3,9,r0} stern drop
          { kind: 'frame', x: 3, y: 10, w: 1, h: 1 }, // bp {frame,3,10,r0} stern drop
          { kind: 'corridor', x: 4, y: 9, w: 1, h: 1 }, // bp {corridor,4,9,r0} stern deck
          { kind: 'corridor', x: 5, y: 9, w: 1, h: 1 }, // bp {corridor,5,9,r0} stern deck
          { kind: 'corridor', x: 4, y: 10, w: 1, h: 1 }, // bp {corridor,4,10,r0} stern deck
          { kind: 'corridor', x: 5, y: 10, w: 1, h: 1 }, // bp {corridor,5,10,r0} stern deck
          { kind: 'corridor', x: 4, y: 11, w: 1, h: 1 }, // bp {corridor,4,11,r0} cooler tie
          { kind: 'corridor', x: 5, y: 11, w: 1, h: 1 }, // bp {corridor,5,11,r0} cooler tie
          { kind: 'frame', x: 4, y: 12, w: 1, h: 1 }, // bp {frame,4,12,r0} stern sill
          { kind: 'frame', x: 5, y: 12, w: 1, h: 1 }, // bp {frame,5,12,r0} stern sill
          { kind: 'frame', x: 7, y: 12, w: 1, h: 1 }, // bp {frame,7,12,r0} jet tie
          { kind: 'frame', x: 10, y: 12, w: 1, h: 1 }, // bp {frame,10,12,r0} flak tie
          { kind: 'frame', x: 6, y: 13, w: 1, h: 1 }, // bp {frame,6,13,r0} stern sill
          { kind: 'frame', x: 8, y: 13, w: 1, h: 1 }, // bp {frame,8,13,r0} stern sill
          { kind: 'frame', x: 9, y: 13, w: 1, h: 1 }, // bp {frame,9,13,r0} stern sill
          { kind: 'frame', x: 11, y: 13, w: 1, h: 1 } // bp {frame,11,13,r0} shield sill
        ])
      })
    ])
  };
  Object.freeze(api.recipes);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VFStarterRecipes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
