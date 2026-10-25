# Militia fighter facing fix — design (short)

Date: 2026-10-25. Size: small change. Approved by owner in conversation.

## Intent and the why

Militia fighters spawn from the auto-generated squadron book
(`modular/js/22d-militia-fighters.js`) and fly **sideways**: the ship's art is a
quarter-turn off its direction of travel. The owner wants the sideways flying
fixed and the generated tug/shuttle look kept.

## Root cause (verified)

Three conventions disagree:

- The game renders component blueprints with **nose = +x (right of the grid)**.
  Every faction layout in `10-component-core.js` puts bridge/guns at high x and
  engines at low x; spawns start at `angle: 0` facing right.
- The vendor mask generator (`modular/js/vendor-pixelship/shape.js`) grows
  silhouettes **nose = top** ("v = 0 at the nose (top) .. 1 at the tail").
- `tools/militia_fighters.cjs` wrote its role kits against that nose-up rule
  (comment: "nose = low-y"; guns at fy≈.06, thrusters at fy≈.92).

Result: silhouettes and all part placements are rotated 90° from the game's
convention. `_scratch/shots/militia-squadron.png` confirms: all 14 ships face
up with engine flames at the bottom.

## Goals

- Militia squadron fighters fly nose-first in the same 14×12-wide footprint.
- Engine flames, cockpit and guns point along the direction of travel.
- Keep it deterministic (fixed seeds) and validated by the existing analyzer.

## Non-goals

- No change to the generated look, roster, lore, stats philosophy, or any
  non-militia ship. No renderer or sim changes.

## Approaches considered

1. **Fix at the generator (chosen).** Rotate the grown mask and the kit targets
   90° clockwise inside `tools/militia_fighters.cjs`, regenerate the book.
   Fixes every consumer (game, shipyard, preview) at the source; no special
   cases anywhere else.
2. Rotate these blueprints at render time — rejected: adds a per-blueprint art
   hack to shared rendering; data stays wrong.
3. Rotate the finished part grid post-hoc (swapping grid to 12×14) — rejected:
   makes fighters taller than wide, unlike every stock ship, and still leaves
   the generator's rule wrong for future ships.

## The how (decided)

In `tools/militia_fighters.cjs` only:

1. Generate the mask portrait (`generateMask({ width: H, height: W })`, i.e.
   12 wide × 14 tall) so hull *length* ends up along the x axis, then rotate
   the mask 90° clockwise → nose points right, footprint stays 14 wide × 12
   tall (same as today, same as stock fighters).
2. Apply the matching target transform to every role-kit placement:
   `(fx, fy) → (1 − fy, fx)` — nose targets (fy≈.06) move to the right edge,
   thrusters (fy≈.92) to the left edge, side jets to top/bottom.
3. Part `rotation` fields stay 0 — that is already the game's "forward" rule.
4. Same fixed seed lists; if a role no longer yields a warning-free ship across
   its 8 seeds, extend that role's seed list (still fixed/deterministic).
5. Regenerate `modular/js/22d-militia-fighters.js` (never hand-edit).

## Verification

- Generator itself proves 14/14 ships pass `C.normalize + C.analyze` valid,
  zero warnings (it exits non-zero otherwise).
- `node tools/regress_asset_recipes.cjs` — squadron book gates (14 ships,
  valid, warning-free, spawn rotation intact).
- Regenerate preview `node tools/militia_squadron_preview.cjs`; ships must
  visibly face right.
- Rebuild monolith `python tools/build_monolith.py` and refresh
  `tools/build_manifest.json` (it pins `22d-militia-fighters.js` by hash).
- Golden CPU fingerprint is militia-independent (default scenario), but run
  `regress_rounds` once as the standing behavioral net; suites foreground,
  one at a time, per repo rules.

## Left to the builder

- Exact seed-list extensions if any role regrows warning-laden (owner-neutral,
  must stay deterministic and warning-free).
- Commit split (generator+data vs evidence/monolith) per repo convention.
