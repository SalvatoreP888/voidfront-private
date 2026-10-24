'use strict';
// Deterministic cosmetic variant generator for ship recipes.
//
// Re-skins ONLY structural infill (armor/frame/corridor/heavyArmor 1x1 cells;
// cargo 2x2 cells are visited but kept as cargo since no footprint-identical
// 2x2 structural alternative exists) and never touches functional parts
// (reactor/bridge/warp/thruster/weapons/systems). Every swap keeps the exact
// footprint, position, and rotation, and every infill kind has power 0,
// generation 0, and anchor support in both the asset-recipe catalog
// (modular/js/22-asset-recipes.js) and the Component catalog
// (modular/js/10-component-core.js), so power/connectivity/validation are
// preserved by construction. Pure CommonJS, no game wiring, no RNG imports.
//
// Usage: const { variantBlueprint } = require('./variant_recipes.cjs');
const assert = require('node:assert/strict');

// All four are 1x1, power 0, generation 0, anchor support in both catalogs.
const INFILL_1X1 = Object.freeze(['frame', 'armor', 'corridor', 'heavyArmor']);
// Cargo (2x2, power 0, anchor) is in reskin scope but has no
// footprint-identical structural alternative, so it is preserved as-is.
const INFILL_KINDS = Object.freeze(new Set([...INFILL_1X1, 'cargo']));

function hashSeed(seed) {
  // FNV-1a over the canonical string form: identical input => identical hash.
  const s = typeof seed === 'string' ? seed : JSON.stringify(seed);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  let t = a >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let z = Math.imul(t ^ (t >>> 15), t | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic cosmetic reskin. Never mutates its input; returns a new array
// in the same order with identical positions/rotations. Only 1x1 structural
// infill kinds may change (to another 1x1 structural kind); everything else
// — including cargo — is copied unchanged, so footprints are identical.
function variantBlueprint(baseParts, width, height, seed) {
  if (!Array.isArray(baseParts)) throw Error('Use a parts array.');
  if (![width, height].every(n => Number.isInteger(n) && n >= 6 && n <= 128)) {
    throw Error('Use a grid between 6 and 128 cells on each side.');
  }
  const rand = mulberry32(hashSeed(seed));
  return baseParts.map(p => {
    if (!p || typeof p.kind !== 'string') throw Error('A part has an invalid type.');
    if (INFILL_KINDS.has(p.kind) && p.kind !== 'cargo') {
      const pick = INFILL_1X1[Math.floor(rand() * INFILL_1X1.length)];
      return { kind: pick, x: p.x, y: p.y, rotation: p.rotation };
    }
    return { kind: p.kind, x: p.x, y: p.y, rotation: p.rotation };
  });
}

function functionalCounts(parts) {
  const counts = {};
  for (const p of parts) {
    if (INFILL_KINDS.has(p.kind)) continue;
    counts[p.kind] = (counts[p.kind] || 0) + 1;
  }
  return counts;
}

function infillSignature(parts) {
  return parts.filter(p => INFILL_KINDS.has(p.kind) && p.kind !== 'cargo').map(p => p.kind).join(',');
}

if (require.main === module) {
  const C = require('../modular/js/10-component-core.js');
  const Book = require('../modular/js/22b-faction-recipes.js');
  let checks = 0;
  const check = (name, fn) => { fn(); checks++; console.log('PASS ' + name); };

  for (const shipClass of ['frigate', 'battleship']) {
    const base = Book.RECIPES.find(r => r.faction === 'aegis' && r.shipClass === shipClass);
    assert(base, 'missing aegis/' + shipClass);
    const seeds = [7, 42, 1337];
    const variants = seeds.map(s => variantBlueprint(base.parts, base.width, base.height, s));

    check(`aegis ${shipClass}: does not mutate the base recipe`, () => {
      const snap = JSON.stringify(base.parts);
      variantBlueprint(base.parts, base.width, base.height, 7);
      assert.equal(JSON.stringify(base.parts), snap);
    });

    check(`aegis ${shipClass}: deterministic for identical inputs`, () => {
      for (const s of seeds) {
        assert.deepEqual(
          variantBlueprint(base.parts, base.width, base.height, s),
          variantBlueprint(base.parts, base.width, base.height, s));
      }
    });

    check(`aegis ${shipClass}: different seeds yield different infill`, () => {
      const sigs = variants.map(infillSignature);
      assert(sigs[0].length > 0, 'no reskinnable infill found');
      assert(new Set(sigs).size === sigs.length, 'seed collision: ' + sigs.map(s => s.slice(0, 48)).join(' | '));
    });

    seeds.forEach((s, i) => {
      check(`aegis ${shipClass} seed ${s}: valid with identical functional multiset`, () => {
        const v = variants[i];
        assert.equal(v.length, base.parts.length);
        // Identical geometry: every position/rotation untouched.
        for (let k = 0; k < v.length; k++) {
          assert.equal(v[k].x, base.parts[k].x, `part ${k} x moved`);
          assert.equal(v[k].y, base.parts[k].y, `part ${k} y moved`);
          assert.equal(v[k].rotation, base.parts[k].rotation, `part ${k} rotation changed`);
        }
        // Functional parts element-wise identical; infill swaps stay in scope.
        for (let k = 0; k < v.length; k++) {
          if (INFILL_KINDS.has(base.parts[k].kind)) {
            assert(INFILL_KINDS.has(v[k].kind), `part ${k} left infill scope: ${v[k].kind}`);
          } else {
            assert.equal(v[k].kind, base.parts[k].kind, `functional part ${k} changed`);
          }
        }
        assert.deepEqual(functionalCounts(v), functionalCounts(base.parts));
        const norm = C.normalize({
          magic: 'VF-SHIP', version: 1, name: base.name,
          faction: base.faction, shipClass: base.shipClass,
          width: base.width, height: base.height, parts: v,
        });
        const a = C.analyze(norm);
        assert.equal(a.valid, true, JSON.stringify(a.errors));
        assert.deepEqual(a.errors, []);
      });
    });
  }

  console.log(JSON.stringify({ ok: true, checks }));
}

module.exports = { variantBlueprint, functionalCounts, INFILL_1X1, INFILL_KINDS };
