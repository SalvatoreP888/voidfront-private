'use strict';
// pixelship bridge contracts: license present, every roster ship composes
// deterministically through the vendored engine, mounts detected, PNG out.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('./pixelship_bridge.cjs');
const Book = require('../modular/js/22b-faction-recipes.js');
const C = require('../modular/js/10-component-core.js');
let checks = 0; const check = (name, fn) => { fn(); checks++; console.log('PASS ' + name); };
check('vendored engine carries its MIT license and attribution', () => {
  const lic = fs.readFileSync(path.join(B.VENDOR, 'LICENSE-pixelship'), 'utf8');
  assert(lic.includes('MIT License') && lic.includes('stmn'), 'MIT notice preserved');
  assert(fs.existsSync(path.join(B.VENDOR, 'ATTRIBUTION.md')), 'attribution present');
  for (const f of ['compose.js', 'shading.js', 'palette.js', 'mounts.js', 'shape.js', 'sprite.js', 'sheet.js']) assert(fs.existsSync(path.join(B.VENDOR, f)), f + ' vendored');
});
check('blueprint masks cover real parts and materials map kinds', () => {
  const r = Book.RECIPES.find(r => r.faction === 'aegis' && r.shipClass === 'frigate');
  const bp = C.normalize({ magic: 'VF-SHIP', version: 1, name: r.name, faction: r.faction, shipClass: r.shipClass, width: r.width, height: r.height, parts: r.parts });
  const mask = B.blueprintToMask(bp);
  let filled = 0; for (const v of mask.data) filled += v ? 1 : 0;
  assert(filled > 40 && filled <= r.width * r.height, 'filled=' + filled);
  const mats = B.blueprintToMaterials(bp);
  assert(mats.data.includes(8), 'guns stamped');
  assert(mats.data.includes(7), 'nozzles stamped');
  assert(mats.data.includes(5), 'cockpit stamped');
});
check('every roster ship composes deterministically with mounts', () => {
  let guns = 0, nozzles = 0;
  for (const r of Book.RECIPES) {
    const bp = C.normalize({ magic: 'VF-SHIP', version: 1, name: r.name, faction: r.faction, shipClass: r.shipClass, width: r.width, height: r.height, parts: r.parts });
    const a = B.composeBlueprint(bp, 1234, '#d29b57'), b = B.composeBlueprint(bp, 1234, '#d29b57');
    assert.deepEqual(Array.from(a.mats), Array.from(b.mats), r.faction + '/' + r.shipClass + ' mats deterministic');
    assert.deepEqual(Array.from(a.steps), Array.from(b.steps), r.faction + '/' + r.shipClass + ' steps deterministic');
    assert(a.mounts && Array.isArray(a.mounts.guns) && Array.isArray(a.mounts.engines), 'mounts present');
    guns += a.mounts.guns.length; nozzles += a.mounts.engines.length;
  }
  assert(guns > 100 && nozzles > 100, 'fleet-wide mounts guns=' + guns + ' nozzles=' + nozzles);
});
check('renderShip paints bounded RGBA with transparent background', () => {
  const r = Book.RECIPES.find(r => r.faction === 'veyra' && r.shipClass === 'frigate');
  const bp = C.normalize({ magic: 'VF-SHIP', version: 1, name: r.name, faction: r.faction, shipClass: r.shipClass, width: r.width, height: r.height, parts: r.parts });
  const ship = B.composeBlueprint(bp, 7, '#b9a1ff');
  const out = B.renderShip(ship, 3);
  assert.equal(out.W, ship.W * 3); assert.equal(out.H, ship.H * 3);
  let opaque = 0, transparent = 0;
  for (let i = 3; i < out.rgba.length; i += 4) { if (out.rgba[i] > 0) opaque++; else transparent++; }
  assert(opaque > 100 && transparent > 100, 'opaque=' + opaque + ' transparent=' + transparent);
});
console.log(JSON.stringify({ ok: true, checks }));
