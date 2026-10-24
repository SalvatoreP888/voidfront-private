'use strict';
// Preview: every faction's signature ship through the pixelship pipeline.
const fs = require('node:fs'), path = require('node:path');
const B = require('./pixelship_bridge.cjs');
const sheet = require(path.join(B.VENDOR, 'sheet.js'));
const Book = require('../modular/js/22b-faction-recipes.js');
const C = require('../modular/js/10-component-core.js');
const OUT = path.join(__dirname, '..', '_scratch', 'shots');
fs.mkdirSync(OUT, { recursive: true });

const picks = [];
for (const r of Book.RECIPES) {
  if (r.shipClass !== 'frigate' && r.shipClass !== 'cruiser') continue;
  if (picks.some(p => p.faction === r.faction)) continue;
  picks.push(r);
}
picks.sort((a, b) => a.faction < b.faction ? -1 : 1);
console.log('ships:', picks.length);

const CELL = 4, PAD = 10, COLS = 5, ROWH = 150;
const cellW = 152, W = COLS * cellW, H = Math.ceil(picks.length / COLS) * ROWH;
const buf = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) { buf[i * 4] = 4; buf[i * 4 + 1] = 7; buf[i * 4 + 2] = 13; buf[i * 4 + 3] = 255; }
function put(x, y, rgb, a) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 4, k = (a == null ? 255 : a) / 255;
  buf[o] = rgb[0] * k + buf[o] * (1 - k); buf[o + 1] = rgb[1] * k + buf[o + 1] * (1 - k); buf[o + 2] = rgb[2] * k + buf[o + 2] * (1 - k);
}
picks.forEach((r, i) => {
  const bp = C.normalize({ magic: 'VF-SHIP', version: 1, name: r.name, faction: r.faction, shipClass: r.shipClass, width: r.width, height: r.height, parts: r.parts });
  const accents = { aegis: '#d29b57', martian: '#c46a4a', helios: '#e8b93e', nomad: '#7fb5a3', imperium: '#c9a227', aurora: '#9fd8e8', militia: '#8a9a5b', federation: '#6a9ae0', xenohive: '#a4d65e', machine: '#9aa4b5', reavers: '#c45a3c', choir: '#b48ae0', crystal: '#7fe8e0', pirates: '#d08a3c', ancients: '#e8c85a', veyra: '#b9a1ff', frontier: '#7fd0c0', synod: '#c09aff', dominion: '#8a9ae0', freeworlds: '#7fc46a', sporehost: '#a4d65e', conclave: '#e08ab5', stormglass: '#8ad0e0', loom: '#d0a0e0', inertial: '#a0b5d0' };
  const ship = B.composeBlueprint(bp, 1234, accents[r.faction] || '#d29b57');
  const out = B.renderShip(ship, CELL);
  // crop to content bbox
  let x0 = out.W, y0 = out.H, x1 = -1, y1 = -1;
  for (let y = 0; y < out.H; y++) for (let x = 0; x < out.W; x++) if (out.rgba[(y * out.W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const ox = (i % COLS) * cellW + Math.max(2, (cellW - bw) / 2), oy = Math.floor(i / COLS) * ROWH + Math.max(2, (ROWH - bh) / 2);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const o = ((y0 + y) * out.W + (x0 + x)) * 4, a = out.rgba[o + 3];
    if (a > 0) put(Math.round(ox + x), Math.round(oy + y), [out.rgba[o], out.rgba[o + 1], out.rgba[o + 2]], a);
  }
});
sheet.writePNG(path.join(OUT, 'roster-pixelship.png'), W, H, buf);
console.log('wrote roster-pixelship.png', W + 'x' + H);

// Deluxe roster cards (OPT-IN shaded previews): same picks through the pixelship
// pipeline with a fixed seed per blueprint id (no RNG, no save markers),
// faction-hued via bridge renderShip, cached per blueprint id.
const ACCENTS = { aegis: '#d29b57', martian: '#c46a4a', helios: '#e8b93e', nomad: '#7fb5a3', imperium: '#c9a227', aurora: '#9fd8e8', militia: '#8a9a5b', federation: '#6a9ae0', xenohive: '#a4d65e', machine: '#9aa4b5', reavers: '#c45a3c', choir: '#b48ae0', crystal: '#7fe8e0', pirates: '#d08a3c', ancients: '#e8c85a', veyra: '#b9a1ff', frontier: '#7fd0c0', synod: '#c09aff', dominion: '#8a9ae0', freeworlds: '#7fc46a', sporehost: '#a4d65e', conclave: '#e08ab5', stormglass: '#8ad0e0', loom: '#d0a0e0', inertial: '#a0b5d0' };
function deluxeSeed(bp) {
  const s = String((bp && bp.id) || (bp && bp.name) || 'ship');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const deluxeCache = new Map();
function deluxeShip(bp, accentHex) {
  const key = bp && bp.id;
  if (key && deluxeCache.has(key)) return deluxeCache.get(key);
  const ship = B.composeBlueprint(bp, deluxeSeed(bp), accentHex);
  if (key) {
    deluxeCache.set(key, ship);
    if (deluxeCache.size > 128) deluxeCache.delete(deluxeCache.keys().next().value);
  }
  return ship;
}
const buf2 = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) { buf2[i * 4] = 4; buf2[i * 4 + 1] = 7; buf2[i * 4 + 2] = 13; buf2[i * 4 + 3] = 255; }
function put2(x, y, rgb, a) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 4, k = (a == null ? 255 : a) / 255;
  buf2[o] = rgb[0] * k + buf2[o] * (1 - k); buf2[o + 1] = rgb[1] * k + buf2[o + 1] * (1 - k); buf2[o + 2] = rgb[2] * k + buf2[o + 2] * (1 - k);
}
picks.forEach((r, i) => {
  const bp = C.normalize({ magic: 'VF-SHIP', version: 1, name: r.name, faction: r.faction, shipClass: r.shipClass, width: r.width, height: r.height, parts: r.parts });
  const ship = deluxeShip(bp, ACCENTS[r.faction] || '#d29b57');
  const out = B.renderShip(ship, CELL);
  let x0 = out.W, y0 = out.H, x1 = -1, y1 = -1;
  for (let y = 0; y < out.H; y++) for (let x = 0; x < out.W; x++) if (out.rgba[(y * out.W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const ox = (i % COLS) * cellW + Math.max(2, (cellW - bw) / 2), oy = Math.floor(i / COLS) * ROWH + Math.max(2, (ROWH - bh) / 2);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const o = ((y0 + y) * out.W + (x0 + x)) * 4, a = out.rgba[o + 3];
    if (a > 0) put2(Math.round(ox + x), Math.round(oy + y), [out.rgba[o], out.rgba[o + 1], out.rgba[o + 2]], a);
  }
});
sheet.writePNG(path.join(OUT, 'roster-pixelship-deluxe.png'), W, H, buf2);
console.log('wrote roster-pixelship-deluxe.png', W + 'x' + H);
module.exports = { deluxeSeed, deluxeCache, deluxeShip, ACCENTS };
