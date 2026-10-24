'use strict';
// Bridge: our component blueprints -> pixelship pipeline (vendored MIT engine).
// Blueprint parts become a hand-drawn mask (composeShip opts.mask); the engine
// returns mounts, shaded material grids, palette ramps and renderable frames.
// Nothing here touches the game: pure data in, data out, no RNG of our own.
const path = require('node:path');
const VENDOR = path.join(__dirname, '..', 'modular', 'js', 'vendor-pixelship');
const compose = require(path.join(VENDOR, 'compose.js'));
const shading = require(path.join(VENDOR, 'shading.js'));
const palette = require(path.join(VENDOR, 'palette.js'));
const C = require('../modular/js/10-component-core.js');

const GUN_KINDS = new Set(['cannon', 'laser', 'railgun', 'missile', 'flak', 'lens', 'convergence', 'pulse', 'fighterBlaster', 'burstCannon', 'flechette', 'ion', 'plasma', 'spinalMassDriver', 'siegeKineticTorpedo', 'burstGaussBattery']);
// pixelship material ids (local copies of their contract)
const M = { EMPTY: 0, HULL: 1, OUTLINE: 4, COCKPIT: 5, ACCENT: 6, NOZZLE: 7, GUN: 8, LAMP: 9 };
function materialFor(kind) {
  if (GUN_KINDS.has(kind)) return M.GUN;
  if (kind === 'thruster') return M.NOZZLE;
  if (kind === 'bridge') return M.COCKPIT;
  if (kind === 'shield' || kind === 'warp' || kind === 'hangar') return M.ACCENT;
  if (kind === 'reactor' || kind === 'sensor' || kind === 'ammo') return M.LAMP;
  return M.HULL;
}
function footprint(kind, rotation) {
  const s = C.catalog[kind]; if (!s) return null;
  return rotation % 2 ? { w: s.h, h: s.w } : { w: s.w, h: s.h };
}
// Silhouette occupancy from real part footprints.
function blueprintToMask(bp) {
  const W = bp.width, H = bp.height, mask = new Uint8Array(W * H);
  for (const p of bp.parts) {
    const f = footprint(p.kind, p.rotation || 0); if (!f) continue;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) mask[(p.y + y) * W + (p.x + x)] = 1;
  }
  return { data: mask, W, H };
}
// Full material grid: our kinds -> their material ids (for stampMounts/shading input).
function blueprintToMaterials(bp) {
  const W = bp.width, H = bp.height, mats = new Uint8Array(W * H);
  for (const p of bp.parts) {
    const f = footprint(p.kind, p.rotation || 0); if (!f) continue;
    const m = materialFor(p.kind);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) mats[(p.y + y) * W + (p.x + x)] = m;
  }
  return { data: mats, W, H };
}
function hexHue(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null;
  const n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const lab = palette.rgb2lab ? palette.rgb2lab([r * 255, g * 255, b * 255]) : null;
  void lab;
  const hsl = palette.rgb2hsl([r * 255, g * 255, b * 255]);
  return hsl ? hsl[0] : null;
}
// Compose one of OUR ships through THEIR pipeline. seed pins every stage;
// accentHex (our faction accent) hue-rotates their ramp to our faction.
function composeBlueprint(bp, seed, accentHex, rampName) {
  const mask = blueprintToMask(bp);
  const hue = hexHue(accentHex);
  const palOpts = {};
  if (rampName) palOpts.rampName = rampName;
  if (hue != null) palOpts.hueRotation = (hue - 210 + 360) % 360;
  const ship = compose.composeShip(seed | 0, 64, {
    mask, palette: palOpts,
  });
  return ship;
}
// Render ship pixels to RGBA via their colorFor. scale = px per cell.
function renderShip(ship, scale) {
  const W = ship.W * scale, H = ship.H * scale, rgba = Buffer.alloc(W * H * 4);
  const C2 = compose;
  for (let y = 0; y < ship.H; y++) for (let x = 0; x < ship.W; x++) {
    const i = y * ship.W + x, mat = ship.mats[i];
    let rgb;
    if (!mat || mat === M.EMPTY) { rgb = [4, 7, 12, 0]; }
    else rgb = C2.colorFor(mat === M.OUTLINE ? 4 : mat, ship.steps[i], ship.pal, ship.rampSteps).concat([255]);
    for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
      const o = ((y * scale + sy) * W + (x * scale + sx)) * 4;
      rgba[o] = rgb[0]; rgba[o + 1] = rgb[1]; rgba[o + 2] = rgb[2]; rgba[o + 3] = rgb[3];
    }
  }
  return { W, H, rgba };
}
module.exports = { VENDOR, compose, shading, palette, materialFor, footprint, blueprintToMask, blueprintToMaterials, composeBlueprint, renderShip, hexHue };
