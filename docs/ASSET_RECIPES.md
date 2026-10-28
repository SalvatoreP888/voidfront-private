# Asset Recipe Authoring Pack — ships, weapons, effects

Source of truth is `modular/` (`modular/js/*.js`). The generated file
`Voidfront_Ancients_Ascendant.html` builds **only** via
`python tools/build_monolith.py` (`--check` verifies). All art is procedural —
no image assets. Spectacle lives in `modular/js/21-combat-presentation.js`
(deterministic, budgeted, RNG-free). Factions/palettes go through `Components`
+ `paletteFor`. Recipe data lives in `modular/js/22-asset-recipes.js`
(assembler prototype), `22a-starter-recipes.js` (2 hand recipes),
`22b-faction-recipes.js` (full 218-ship generated roster — do not hand-edit,
regenerate via the dump script).

## 1. Required reads (in this order)

1. `tools/build_monolith.py` — INPUTS table is the script/CSS inline order.
2. `modular/js/21-combat-presentation.js` — the full spectacle contract.
3. `tools/regress_spectacle_effects.cjs` — frozen default-trace digest.
4. `modular/js/10-component-core.js` — catalog / normalize / analyze / preset.
5. `modular/js/07-v2-assets.js` — faction registry + allowed classes.
6. `modular/js/38-fleet-hulls.js` — hull silhouette geometry pattern.
7. `modular/js/03-main.js` § `updateRounds / pooledRound / Grid` (read-only).
8. `tools/test-manifest.mjs` + `tools/regress_asset_recipes.cjs` — what pins you.

## 2. Recipe formats

- **Ship recipe** (`22a` shape): `{version, faction, class, name, grid:{w,h},
  pieces:[{kind,x,y,w,h}], palette}`. Convert piece→part via footprint rule
  (rotation odd swaps w/h); must pass `C.normalize` + `C.analyze` with
  `valid:true` (bridge + reactor + rotation-0 thruster, single connected
  component, generation >= demand).
- **Roster book** (`22b` shape): `{faction, shipClass, name, width, height,
  parts:[{kind,x,y,rotation}]}` generated from live `Components.preset()`.
  Regenerate, never hand-edit.
- **Effect tuning**: one frozen row in `spectacleWeaponStyle` —
  `{halo, core, spark, haloAlpha, glow, glowAlpha, coreWidth}`. Scalars on the
  existing bounded passes only. Unknown kinds fall back to legacy numbers.

## 3. Hard constraints (never violate)

- Never touch `updateRounds`, round pooling, `Grid` traversal, weapon stats.
- Spectacle branches only. Default (`spectacle:false`) path byte-identical.
- Respect `reducedFlash` + `detail` on every new pass.
- `enabled=false` draws nothing from every entry point.
- Procedural only. No image files. No new save markers. No RNG in art.

## 4. Budgets (per frame, reset in `draw()`)

`BLOOM=520`, `TRAIL=200`, `SPARK=520`, events ring 800, glow cache 48 tints,
beam segs 2..26. Premium tracers capped at 200/frame. Full pool stays bounded.

## 5. Verification before merge

1. `node tools/regress_asset_recipes.cjs` — roster round-trips valid.
2. `node tools/regress_pixelship_bridge.cjs` — license present, 226 ships compose, mounts detected.
3. `node tools/regress_spectacle_effects.cjs` — default digest unchanged.
4. `node tools/regress_art_pipeline.cjs` — pipeline deterministic, bounded, gated.
5. `node tools/run_tests.mjs core` — full gate.
6. Projectile + `render_parity` on both builds for anything touching draw.
7. Monolith via builder only, `--check` clean.
8. Militia squadron hook: `spawnSquadron` present in `03-main.js`, guarded
   (try/catch, fail-closed `null`, writes no options/sim state) — pinned by
   `regress_asset_recipes.cjs`.
9. Militia squadron book: all 14 `22d-militia-fighters.js` entries round-trip
   `C.normalize` + `C.analyze` with `valid:true`, zero errors, zero warnings —
   pinned by the same suite. Regenerate via `tools/militia_fighters.cjs`,
   never hand-edit. Roster sidebar: `docs/MILITIA_SQUADRON.md`.
