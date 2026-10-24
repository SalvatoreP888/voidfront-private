'use strict';
const fs = require('node:fs'), path = require('node:path');
const B = require('./pixelship_bridge.cjs');
const sheet = require(path.join(B.VENDOR, 'sheet.js'));
const Sq = require('../modular/js/22d-militia-fighters.js');
const C = require('../modular/js/10-component-core.js');
const OUT = path.join(__dirname, '..', '_scratch', 'shots');
fs.mkdirSync(OUT, { recursive: true });
const CELL = 5, COLS = 5, ROWH = 150, cellW = 200;
const W = COLS * cellW, H = Math.ceil(Sq.SHIPS.length / COLS) * ROWH;
const buf = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) { buf[i * 4] = 4; buf[i * 4 + 1] = 7; buf[i * 4 + 2] = 13; buf[i * 4 + 3] = 255; }
function put(x, y, rgb, a) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 4, k = (a == null ? 255 : a) / 255;
  buf[o] = rgb[0] * k + buf[o] * (1 - k); buf[o + 1] = rgb[1] * k + buf[o + 1] * (1 - k); buf[o + 2] = rgb[2] * k + buf[o + 2] * (1 - k);
}
Sq.SHIPS.forEach((s, i) => {
  const bp = C.normalize({ magic: 'VF-SHIP', version: 1, name: 'Militia ' + s.name, faction: 'militia', shipClass: 'fighter', width: s.grid.w, height: s.grid.h, parts: s.parts });
  const ramps = ['oxide', 'gunmetal', 'brass', 'bone', 'oxide', 'gunmetal', 'verdigris', 'brass', 'oxide', 'bone', 'gunmetal', 'brass', 'oxide', 'verdigris'];
  const ship = B.composeBlueprint(bp, 4242 + i, '#c98a4b', ramps[i % ramps.length]);
  const out = B.renderShip(ship, CELL);
  let x0 = out.W, y0 = out.H, x1 = -1, y1 = -1;
  for (let y = 0; y < out.H; y++) for (let x = 0; x < out.W; x++) if (out.rgba[(y * out.W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const ox = (i % COLS) * cellW + Math.max(2, (cellW - (x1 - x0 + 1)) / 2), oy = Math.floor(i / COLS) * ROWH + 8;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = (y * out.W + x) * 4;
    if (out.rgba[o + 3] > 0) put(Math.round(ox + x - x0), Math.round(oy + y - y0), [out.rgba[o], out.rgba[o + 1], out.rgba[o + 2]], out.rgba[o + 3]);
  }
});
sheet.writePNG(path.join(OUT, 'militia-squadron.png'), W, H, buf);
console.log('wrote militia-squadron.png', W + 'x' + H, 'ships=' + Sq.SHIPS.length);
