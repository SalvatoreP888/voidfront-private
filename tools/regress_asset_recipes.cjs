'use strict';
// Recipe-book integrity: every roster + starter recipe round-trips through the
// live Component system (normalize + analyze => valid, no errors), and the
// assembler prototype accepts the roster shapes it claims to support.
const assert = require('node:assert/strict');
const C = require('../modular/js/10-component-core.js');
const R = require('../modular/js/22-asset-recipes.js');
const Starter = require('../modular/js/22a-starter-recipes.js');
const Book = require('../modular/js/22b-faction-recipes.js');
let checks = 0; const check = (name, fn) => { fn(); checks++; console.log('PASS ' + name); };

check('roster book covers every allowed faction/class with valid blueprints', () => {
  assert.equal(Book.VERSION, 1);
  assert(Book.RECIPES.length >= 200, 'roster has ' + Book.RECIPES.length);
  const seen = new Set();
  for (const r of Book.RECIPES) {
    seen.add(r.faction + ':' + r.shipClass);
    assert(r.width >= 6 && r.width <= 128 && r.height >= 6 && r.height <= 128);
    assert(Array.isArray(r.parts) && r.parts.length > 0 && r.parts.length <= r.width * r.height);
    const norm = C.normalize({ magic: 'VF-SHIP', version: 1, name: r.name, faction: r.faction, shipClass: r.shipClass, width: r.width, height: r.height, parts: r.parts });
    const a = C.analyze(norm);
    assert.equal(a.valid, true, r.faction + '/' + r.shipClass + ': ' + JSON.stringify(a.errors));
    assert.deepEqual(a.errors, []);
  }
  for (const key of ['aegis:frigate', 'aegis:battleship', 'aegis:carrier', 'veyra:flagship', 'frontier:frigate', 'militia:cruiser', 'ancients:flagship', 'synod:frigate']) assert(seen.has(key), 'missing ' + key);
});

check('starter recipes validate clean with zero warnings', () => {
  assert.equal(Starter.recipes.length, 2);
  for (const s of Starter.recipes) {
    const parts = s.pieces.map(p => ({ kind: p.kind, x: p.x, y: p.y, rotation: 0 }));
    const a = C.analyze(C.normalize({ magic: 'VF-SHIP', version: 1, name: s.name, faction: s.faction, shipClass: s.class, width: s.grid.w, height: s.grid.h, parts }));
    assert.equal(a.valid, true, s.name);
    assert.deepEqual(a.errors, []);
    assert.deepEqual(a.warnings, []);
  }
});

check('assembler prototype accepts roster-shaped recipes and rejects broken ones', () => {
  const r = Book.RECIPES.find(r => r.faction === 'aegis' && r.shipClass === 'frigate');
  const recipe = { version: 1, width: r.width, height: r.height, pieces: r.parts.filter(p => R.PIECE_CATALOG[p.kind]).map(p => ({ kind: p.kind, x: p.x, y: p.y, rotation: p.rotation || 0 })) };
  const v = R.validateRecipe(recipe);
  assert.equal(v.ok, true, JSON.stringify(v.errors).slice(0, 300));
  const bp = R.assembleBlueprint(recipe, C);
  assert.equal(bp.magic, 'VF-SHIP');
  assert.equal(R.validateRecipe(null).ok, false);
  assert.equal(R.validateRecipe({ version: 1, width: 20, height: 15, pieces: [{ kind: 'cannon', x: 0, y: 0, rotation: 0 }] }).ok, false, 'unpowered cannon must fail');
});
check('militia squadron hook is guarded and sim-defaults untouched', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'modular', 'js', '03-main.js'), 'utf8');
  const i = src.indexOf('spawnSquadron(index,team,x,y)');
  assert(i > 0, 'hook present');
  const body = src.slice(i, i + 900);
  assert(body.includes('try{') && body.includes('catch'), 'hook never throws');
  assert(body.includes('return null'), 'hook fails closed');
  assert(!/options\.\w+\s*=/.test(body), 'hook writes no options/sim state');
});
check('militia squadron book is valid, warned-free and stable', () => {
  const Sq = require('../modular/js/22d-militia-fighters.js');
  assert.equal(Sq.VERSION, 1);
  assert(Sq.SHIPS.length >= 14, 'squadron has ' + Sq.SHIPS.length);
  const ids = new Set();
  for (const s of Sq.SHIPS) {
    assert(!ids.has(s.id), 'duplicate ' + s.id); ids.add(s.id);
    assert(s.lore && s.lore.length > 10, s.id + ' needs backstory');
    const bp = C.normalize({ magic: 'VF-SHIP', version: 1, name: 'Militia ' + s.name, faction: 'militia', shipClass: 'fighter', width: s.grid.w, height: s.grid.h, parts: s.parts });
    const a = C.analyze(bp);
    assert.equal(a.valid, true, s.id);
    assert.deepEqual(a.errors, []);
    assert.deepEqual(a.warnings, [], s.id + ' must be warning-free');
  }
});

console.log(JSON.stringify({ ok: true, checks }));
