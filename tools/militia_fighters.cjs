'use strict';
// Militia fighter squadron book: civilian/commercial conversions, grown from
// pixelship shape masks with role kits, validated through the real analyzer.
// Grown masks come out nose-up from vendor shape.js and are rotated 90°
// clockwise so the finished blueprint follows the game's rule: nose = +x.
// Output: modular/js/22d-militia-fighters.js (pure data, NOT wired into the
// game or build manifest) + _scratch/shots/militia-squadron.png preview.
// Deterministic: fixed seeds, same file every run.
const path = require('node:path'), fs = require('node:fs');
const VENDOR = path.join(__dirname, '..', 'modular', 'js', 'vendor-pixelship');
const shape = require(path.join(VENDOR, 'shape.js'));
const C = require('../modular/js/10-component-core.js');

const W = 14, H = 12;
function footprint(kind, rotation) {
  const s = C.catalog[kind]; if (!s) return null;
  return (rotation % 2) ? { w: s.h, h: s.w } : { w: s.w, h: s.h };
}
// Role kit: [kind, rotation, targetX, targetY, required]. Targets are authored
// nose-up (nose = low-y, matching the vendor mask) and rotated a quarter-turn
// clockwise at placement time into the game's convention (nose = high-x).
const ROLES = [
  { id: 'tug', name: 'Tug', lore: 'Harbor tow rig; kept her grapples, gained a cannon.', kit: [['reactor', 0, .5, .55, 1], ['bridge', 0, .5, .3, 1], ['thruster', 0, .42, .9, 1], ['thruster', 0, .58, .9, 1], ['cannon', 0, .5, .08, 1], ['ammo', 0, .5, .2, 0], ['maneuver', 0, .2, .5, 0], ['maneuver', 0, .8, .5, 0], ['sensor', 0, .5, .15, 0], ['warp', 0, .5, .75, 0], ['crew', 0, .35, .45, 0]] },
  { id: 'duster', name: 'Crop Duster', lore: 'Agri sprayer; the chem tanks now feed the gun.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .3, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .35, .2, 0], ['ammo', 0, .65, .2, 0], ['maneuver', 0, .2, .55, 0], ['maneuver', 0, .8, .55, 0], ['sensor', 0, .5, .15, 0], ['warp', 0, .5, .75, 0], ['crew', 0, .5, .45, 0]] },
  { id: 'courier', name: 'Courier', lore: 'Mail runner; outruns everything, stings a little.', kit: [['reactor', 0, .5, .55, 1], ['bridge', 0, .5, .28, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['laser', 0, .5, .06, 1], ['maneuver', 0, .15, .5, 0], ['maneuver', 0, .85, .5, 0], ['maneuver', 0, .5, .7, 0], ['sensor', 0, .5, .16, 0], ['warp', 0, .5, .72, 0], ['crew', 0, .4, .45, 0]] },
  { id: 'racer', name: 'Racing Yacht', lore: 'Gentleman\'s racer, stripped and over-engined.', kit: [['reactor', 0, .5, .55, 1], ['bridge', 0, .5, .3, 1], ['thruster', 0, .35, .9, 1], ['thruster', 0, .65, .9, 1], ['laser', 0, .5, .06, 1], ['maneuver', 0, .15, .45, 0], ['maneuver', 0, .85, .45, 0], ['sensor', 0, .5, .16, 0], ['warp', 0, .5, .7, 0], ['crew', 0, .5, .48, 0]] },
  { id: 'miner', name: 'Mining Skiff', lore: 'Belt claim skiff; the cutting rail still cuts.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .32, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['railgun', 0, .5, .1, 1], ['cannon', 0, .3, .1, 0], ['ammo', 0, .5, .25, 0], ['maneuver', 0, .2, .55, 0], ['maneuver', 0, .8, .55, 0], ['sensor', 0, .7, .2, 0], ['warp', 0, .5, .75, 0], ['cargo', 0, .5, .5, 0]] },
  { id: 'shuttle', name: 'Passenger Shuttle', lore: 'Orbital ferry; seats full of volunteers.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .28, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .5, .2, 0], ['crew', 0, .35, .45, 0], ['crew', 0, .65, .45, 0], ['maneuver', 0, .2, .55, 0], ['maneuver', 0, .8, .55, 0], ['sensor', 0, .5, .15, 0], ['warp', 0, .5, .78, 0]] },
  { id: 'tanker', name: 'Fuel Tender', lore: 'Volatile tender; flies like a bomb because it is one.', kit: [['reactor', 0, .5, .55, 1], ['bridge', 0, .5, .25, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .5, .2, 0], ['cargo', 0, .35, .55, 0], ['cargo', 0, .65, .55, 0], ['maneuver', 0, .2, .5, 0], ['maneuver', 0, .8, .5, 0], ['sensor', 0, .5, .14, 0], ['warp', 0, .5, .78, 0]] },
  { id: 'salvage', name: 'Salvage Scow', lore: 'Wreck-picker; the workshop fixes friends mid-fight.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .3, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .4, .2, 0], ['repair', 0, .6, .5, 0], ['maneuver', 0, .2, .55, 0], ['maneuver', 0, .8, .55, 0], ['sensor', 0, .5, .15, 0], ['warp', 0, .5, .78, 0], ['crew', 0, .5, .45, 0]] },
  { id: 'rescue', name: 'Rescue Cutter', lore: 'Disaster-response cutter; shields up, guns polite.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .28, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .5, .2, 0], ['shield', 0, .5, .55, 0], ['maneuver', 0, .2, .5, 0], ['maneuver', 0, .8, .5, 0], ['sensor', 0, .5, .15, 0], ['warp', 0, .5, .78, 0], ['crew', 0, .5, .42, 0]] },
  { id: 'prospector', name: 'Prospector', lore: 'Deep-range surveyor; sees everything first.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .3, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .4, .2, 0], ['sensor', 0, .6, .12, 0], ['sensor', 0, .4, .12, 0], ['maneuver', 0, .2, .55, 0], ['maneuver', 0, .8, .55, 0], ['warp', 0, .5, .75, 0], ['crew', 0, .5, .45, 0]] },
  { id: 'ferry', name: 'Belter Ferry', lore: 'Rock-hopper transport; armored like a habit.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .28, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .5, .2, 0], ['crew', 0, .35, .45, 0], ['maneuver', 0, .2, .55, 0], ['maneuver', 0, .8, .55, 0], ['shield', 0, .5, .6, 0], ['sensor', 0, .5, .15, 0], ['warp', 0, .5, .78, 0]] },
  { id: 'icehauler', name: 'Ice Hauler', lore: 'Comet-water hauler; slow, cold, and armed.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .28, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['cannon', 0, .5, .06, 1], ['ammo', 0, .5, .2, 0], ['cargo', 0, .5, .55, 0], ['maneuver', 0, .2, .5, 0], ['maneuver', 0, .8, .5, 0], ['sensor', 0, .3, .15, 0], ['warp', 0, .5, .78, 0], ['crew', 0, .4, .45, 0]] },
  { id: 'fireboat', name: 'Fireboat', lore: 'Dock fire suppressor; flak was made for debris.', kit: [['reactor', 0, .5, .6, 1], ['bridge', 0, .5, .3, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['flak', 0, .5, .08, 1], ['ammo', 0, .4, .22, 0], ['ammo', 0, .6, .22, 0], ['maneuver', 0, .2, .55, 0], ['maneuver', 0, .8, .55, 0], ['sensor', 0, .5, .16, 0], ['warp', 0, .5, .75, 0], ['crew', 0, .5, .45, 0]] },
  { id: 'yacht', name: 'Custom Yacht', lore: 'Executive toy with a military laser "for pirates".', kit: [['reactor', 0, .5, .55, 1], ['bridge', 0, .5, .3, 1], ['thruster', 0, .42, .92, 1], ['thruster', 0, .58, .92, 1], ['laser', 0, .5, .06, 1], ['maneuver', 0, .15, .4, 0], ['maneuver', 0, .85, .4, 0], ['maneuver', 0, .5, .65, 0], ['sensor', 0, .5, .16, 0], ['warp', 0, .5, .72, 0], ['crew', 0, .5, .45, 0]] },
];

function growHull(mask, W, H, role) {
  const occ = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
  let sx = 0, sy = 0, n = 0, x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!mask[y * W + x]) continue;
    sx += x + .5; sy += y + .5; n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (!n) return { error: 'empty mask' };
  const reserved = new Uint8Array(W * H), parts = [], skipped = [];
  const fits = (kind, rotation, x, y) => {
    const f = footprint(kind, rotation); if (!f) return false;
    if (x < 0 || y < 0 || x + f.w > W || y + f.h > H) return false;
    for (let yy = y; yy < y + f.h; yy++) for (let xx = x; xx < x + f.w; xx++)
      if (!occ(xx, yy) || reserved[yy * W + xx]) return false;
    return true;
  };
  const claim = (kind, rotation, tx, ty, required) => {
    const f = footprint(kind, rotation); if (!f) { skipped.push(kind); return null; }
    let best = null, bestD = Infinity;
    for (let y = 0; y <= H - f.h; y++) for (let x = 0; x <= W - f.w; x++) {
      if (!fits(kind, rotation, x, y)) continue;
      const d = (x + f.w / 2 - tx) ** 2 + (y + f.h / 2 - ty) ** 2;
      if (d < bestD) { bestD = d; best = { kind, x, y, rotation }; }
    }
    if (!best) { skipped.push(kind); if (required) throw new Error('no room for ' + kind); return null; }
    parts.push(best);
    for (let y = best.y; y < best.y + f.h; y++) for (let x = best.x; x < best.x + f.w; x++) reserved[y * W + x] = 1;
    return best;
  };
  try {
    for (const [kind, rot, fx, fy, req] of role.kit) {
      // Rotate the authored nose-up target 90° clockwise into the game frame.
      const tx = x0 + (1 - fy) * (x1 - x0 + 1), ty = y0 + fx * (y1 - y0 + 1);
      claim(kind, rot, tx, ty, req);
    }
  } catch (e) { return { error: e.message, parts, skipped }; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!occ(x, y) || reserved[y * W + x]) continue;
    const edge = !occ(x - 1, y) || !occ(x + 1, y) || !occ(x, y - 1) || !occ(x, y + 1);
    parts.push({ kind: edge ? 'armor' : 'frame', x, y, rotation: 0 });
    reserved[y * W + x] = 1;
  }
  return { blueprint: { magic: 'VF-SHIP', version: 1, name: 'Militia ' + role.name, faction: 'militia', shipClass: 'fighter', width: W, height: H, parts }, skipped };
}

const ships = [];
let fail = 0;
ROLES.forEach((role, i) => {
  const seeds = [7000 + i * 131, 7100 + i * 131, 7200 + i * 131, 7300 + i * 131, 7400 + i * 131, 7500 + i * 131, 7600 + i * 131, 7700 + i * 131];
  let best = null; const errs = [];
  for (const seed of seeds) {
    const res0 = shape.generateMask(shape.makeShapeRng(1), { width: H, height: W, seed });
    if (res0.W !== H || res0.H !== W) { errs.push(seed + ':mask-dims:' + res0.W + 'x' + res0.H); continue; }
    // Rotate the grown portrait mask 90° clockwise: nose (old y=0) to +x.
    const mask = new Uint8Array(W * H);
    for (let y = 0; y < res0.H; y++) for (let x = 0; x < res0.W; x++) mask[x * W + (W - 1 - y)] = res0.mask[y * res0.W + x];
    let grown;
    try { grown = growHull(mask, W, H, role); }
    catch (e) { errs.push(seed + ':grow:' + (e && e.message)); continue; }
    if (grown.error) { errs.push(seed + ':placer:' + grown.error); continue; }
    let report;
    try { report = C.analyze(C.normalize(grown.blueprint)); }
    catch (e) { errs.push(seed + ':analyze:' + (e && e.message)); continue; }
    if (!report.valid) { errs.push(seed + ':invalid:' + report.errors.join(';')); continue; }
    best = { grown, report, seed };
    if (!report.warnings.length) break;
  }
  if (!best) { console.log('FAIL ' + role.id + ': no clean hull [' + errs.join(' | ') + ']'); fail++; return; }
  const { grown, report, seed } = best;
  console.log((report.valid ? 'PASS' : 'FAIL') + ' ' + role.id + ' seed=' + seed + ' parts=' + report.parts + ' power=' + report.generation + '/' + report.power + ' errors=' + JSON.stringify(report.errors) + ' warnings=' + JSON.stringify(report.warnings) + ' skipped=' + grown.skipped.join(','));
  if (!report.valid || report.warnings.length) { fail++; return; }
  ships.push({ id: role.id, name: role.name, lore: role.lore, grid: { w: W, h: H }, parts: grown.blueprint.parts.map(p => ({ kind: p.kind, x: p.x, y: p.y, rotation: p.rotation })) });
});
console.log('valid: ' + ships.length + '/' + ROLES.length);

const out = '/* Militia fighter squadron — civilian/commercial conversions.\n * Generated by tools/militia_fighters.cjs (fixed seeds); pure data, NOT wired\n * into the game or build manifest. Each entry round-trips C.normalize +\n * C.analyze valid. Regenerate, never hand-edit. */\n(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.VFMilitiaFighters=api;})(typeof globalThis==="object"?globalThis:this,function(){\n"use strict";\nconst VERSION=1;\nconst SHIPS=' + JSON.stringify(ships) + ';\nreturn{VERSION,SHIPS};\n});\n';
fs.writeFileSync('C:/Users/sal/Documents/voidfront-private/modular/js/22d-militia-fighters.js', out);
console.log('wrote 22d-militia-fighters.js bytes=' + out.length + ' ships=' + ships.length);
if (fail || !ships.length) process.exitCode = 2;
