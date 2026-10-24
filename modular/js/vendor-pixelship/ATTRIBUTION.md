# Vendored pixelship engine — attribution

All `lab/*.js` files in this directory are verbatim copies from
**stmn/pixelship** (https://github.com/stmn/pixelship),
a procedural pixel-art spaceship generator.

- **Generator code (MIT):** see `LICENSE-pixelship`
  (Copyright (c) 2026 stmn). The MIT notice is preserved here as the
  licence requires; these files remain MIT-licensed.
- **Sprites made with the tool (CC0 1.0):** any PNG renders we bake from
  this engine into our docs/previews are public-domain outputs — no
  attribution required, though we credit stmn here anyway.

What we use it for (see `tools/pixelship_bridge.cjs`):
our component-grid blueprints enter their pipeline as hand-drawn masks
(`composeShip` `opts.mask`), and we reuse their shading (chamfer distance
transform → height field → lambert + rim + spec − AO → dithered ramps),
palette ramps, mount detection, and node PNG writer.

Do not fork these files — re-copy upstream to update.
