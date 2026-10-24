'use strict';
// THROWAWAY RESEARCH PROTOTYPE — not wired into the game, not referenced by
// modular/index.html or tools/build_monolith.py. Do not promote without review.
//
// Question: can NEW playable hulls be grown from pixelship shape.js masks?
// Pipeline per seed:
//   1. shape.js generateMask()  -> binary hull mask (nose = row 0, stern = last row)
//   2. greedy part-placer        -> component blueprint on the mask's cells
//   3. C.normalize + C.analyze   -> valid / errors / warnings
//   4. mounts.js detectMounts() -> vendored-engine mount report on the raw mask
//
// Orientation convention: blueprint grid == mask grid (no rotation). Prow is
// low-y (mask row 0), stern is high-y. A rotation-0 thruster pushes +x, so on
// these vertical hulls it is a lateral engine that only satisfies the
// "forward-facing main thruster" validity gate — see verdict improvement (1).
const path = require('node:path');
const VENDOR = path.join(__dirname, '..', 'modular', 'js', 'vendor-pixelship');
const shape = require(path.join(VENDOR, 'shape.js'));
const mounts = require(path.join(VENDOR, 'mounts.js'));
const C = require(path.join('..', 'modular', 'js', '10-component-core.js'));

// ---------------------------------------------------------------- config ---
const SEEDS = [1337, 4242, 9001]; // fixed: every run reproduces bit-for-bit
const MASK_W = 24, MASK_H = 18;   // ~24x18 sprite cells
const FACTION = 'proto';          // /^[a-z]+$/ passes C.normalize
const SHIP_CLASS = 'frigate';     // any of C.classes; dims are NOT enforced

function footprint(kind, rotation) {
  const s = C.catalog[kind];
  return (rotation % 2) ? { w: s.h, h: s.w } : { w: s.w, h: s.h };
}

// ------------------------------------------------------- greedy placer ---
// Places largest functional rooms first (nearest free fit to a semantic
// target), then fills every leftover hull cell with 1x1 structure. Because
// functional parts only sit on mask cells and infill covers the rest, the
// assembly is connected iff the mask is connected.
function growHull(mask, W, H, tag) {
  const occ = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
  const reserved = new Uint8Array(W * H);
  const parts = [];
  const skipped = [];
  // Center of mass + bbox landmarks of the mask.
  let sx = 0, sy = 0, n = 0, x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!mask[y * W + x]) continue;
    sx += x + 0.5; sy += y + 0.5; n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const cx = sx / n, cy = sy / n;
  const fits = (kind, rotation, x, y) => {
    const f = footprint(kind, rotation);
    if (x < 0 || y < 0 || x + f.w > W || y + f.h > H) return false;
    for (let yy = y; yy < y + f.h; yy++)
      for (let xx = x; xx < x + f.w; xx++)
        if (!occ(xx, yy) || reserved[yy * W + xx]) return false;
    return true;
  };
  const claim = (kind, rotation, tx, ty, required) => {
    const f = footprint(kind, rotation);
    let best = null, bestD = Infinity;
    for (let y = 0; y <= H - f.h; y++) for (let x = 0; x <= W - f.w; x++) {
      if (!fits(kind, rotation, x, y)) continue;
      const d = (x + f.w / 2 - tx) ** 2 + (y + f.h / 2 - ty) ** 2;
      if (d < bestD) { bestD = d; best = { kind, x, y, rotation }; }
    }
    if (!best) { skipped.push(kind); if (required) throw new Error('no room for ' + kind); return null; }
    parts.push(best);
    for (let y = best.y; y < best.y + f.h; y++)
      for (let x = best.x; x < best.x + f.w; x++) reserved[y * W + x] = 1;
    return best;
  };
  const prowY = y0 + 0.5, sternY = y1 - 0.5, midY = (y0 + y1 + 1) / 2;
  const order = [
    ['reactor', 0, cx, cy, true],            // power core at the mass center
    ['bridge', 0, cx, y0 + (y1 - y0) * 0.25, true], // command forward (nose side)
    ['thruster', 0, cx - 2, sternY, true],    // main engine, stern, rotation 0
    ['thruster', 0, cx + 2, sternY, false],  // opposed offset pair (turns better)
    ['cannon', 0, cx, prowY, true],           // prow gun
    ['laser', 0, cx, prowY + 1, false],       // second gun if the nose is wide
    ['ammo', 0, cx, prowY + 2, false],        // feed the projectile gun
    ['shield', 0, cx, midY, false],           // mid-hull protection
    ['maneuver', 0, cx - 3, midY, false],
    ['maneuver', 0, cx + 3, midY, false],
    ['sensor', 0, cx, prowY + 1, false],
    ['warp', 0, cx, sternY - 2, false],
  ];
  for (const [kind, rot, tx, ty, req] of order) {
    try { claim(kind, rot, tx, ty, req); }
    catch (e) { return { error: e.message, parts, skipped }; }
  }
  // Structural infill: boundary cells get armor, interior spine gets frame.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!occ(x, y) || reserved[y * W + x]) continue;
    const edge = !occ(x - 1, y) || !occ(x + 1, y) || !occ(x, y - 1) || !occ(x, y + 1);
    parts.push({ kind: edge ? 'armor' : 'frame', x, y, rotation: 0 });
    reserved[y * W + x] = 1;
  }
  return {
    blueprint: {
      magic: 'VF-SHIP', version: 1, name: 'grown hull ' + tag,
      faction: FACTION, shipClass: SHIP_CLASS, width: W, height: H, parts,
    },
    skipped, cx, cy, bbox: { x0, x1, y0, y1, cells: n },
  };
}

function asciiMask(mask, W, H) {
  const rows = [];
  for (let y = 0; y < H; y++) {
    let s = '';
    for (let x = 0; x < W; x++) s += mask[y * W + x] ? '#' : '.';
    rows.push(s);
  }
  return rows.join('\n');
}

// ------------------------------------------------------------------ run ---
let validCount = 0;
const warnKinds = {};
SEEDS.forEach((seed, i) => {
  console.log('=== seed ' + seed + ' ===');
  const res = shape.generateMask(shape.makeShapeRng(1), { width: MASK_W, height: MASK_H, seed });
  const { mask, W, H, meta } = res;
  console.log('mask ' + W + 'x' + H + ' mass=' + meta.mass +
    ' (' + (100 * meta.massFraction).toFixed(1) + '%) envelope=' + meta.envelope +
    ' symmetry=' + meta.symmetry + ' polarityW=' + meta.polarityWidthRatio.toFixed(2) +
    ' bbox=' + meta.bbox.w + 'x' + meta.bbox.h);
  console.log(asciiMask(mask, W, H));
  // Vendored-engine mounts on the RAW mask (nose-up orientation).
  const m = mounts.detectMounts(mask, W, H);
  console.log('mounts: engines=' + m.engines.length + ' guns=' + m.guns.length +
    ' cockpit=' + (m.cockpit ? 'yes' : 'no') + ' lamps=' + m.lamps.length +
    ' fallback=' + m.meta.engineFallback +
    (m.meta.skipped.guns ? ' guns-skipped(minSize)' : '') +
    (m.meta.skipped.lamps ? ' lamps-skipped(minSize)' : '') +
    (m.meta.symmetryBroken ? ' SYMMETRY-BROKEN' : ''));
  // Grow + validate.
  const grown = growHull(mask, W, H, '#' + (i + 1) + '/seed-' + seed);
  if (grown.error) {
    console.log('PLACER FAILED: ' + grown.error + ' (skipped: ' + grown.skipped.join(',') + ')');
    console.log('');
    return;
  }
  let report;
  try {
    report = C.analyze(C.normalize(grown.blueprint));
  } catch (e) {
    console.log('ANALYZE THREW: ' + e.message);
    console.log('');
    return;
  }
  console.log('placer skipped (no fit): ' + (grown.skipped.join(',') || 'none') +
    ' parts=' + report.parts + ' power=' + report.generation + '/' + report.power +
    ' thrust0=' + report.blueprint.parts.filter(p => p.kind === 'thruster' && p.rotation === 0).length);
  console.log('valid=' + report.valid +
    ' errors=[' + report.errors.join('; ') + ']' +
    ' warnings=[' + report.warnings.join('; ') + ']');
  for (const w of report.warnings) warnKinds[w] = (warnKinds[w] || 0) + 1;
  if (report.valid) validCount++;
  console.log('');
});

// --------------------------------------------------------------- verdict ---
console.log('=== VERDICT ===');
console.log('valid hulls: ' + validCount + '/' + SEEDS.length +
  ' (' + Math.round(100 * validCount / SEEDS.length) + '%)');
console.log('warning histogram: ' + JSON.stringify(warnKinds));
console.log('Placer improvements that would raise the yield:');
console.log(' 1. Rotate the mask 90 deg (nose -> +x) so rotation-0 thrusters at the');
console.log('    stern genuinely push the ship forward instead of laterally.');
console.log(' 2. Backtracking search (try gun/shield/warp placements, undo on');
console.log('    failure) instead of greedy nearest-fit; greedy order already drops');
console.log('    optional rooms, but a failed REQUIRED room aborts the whole hull.');
console.log(' 3. Width-aware shopping list: skip 2x2 rooms (shield/warp/bridge) when');
console.log('    the local mask station is 1 cell wide; fall back to 1-wide kits.');
console.log(' 4. Place guns where mounts.js predicts muzzles so art mounts and');
console.log('    functional weapons agree; at 24x18 mounts.js skips guns+lamps');
console.log('    (minSize 24 gates) — grow at >=24 min-dimension for full mounts.');
console.log(' 5. Mirror placements about the CA symmetry axis for symmetric masks,');
console.log('    and enforce the power budget (generation>=demand) before adding');
console.log('    energy hogs so grown hulls ship warning-free.');
