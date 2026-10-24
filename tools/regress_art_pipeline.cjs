'use strict';
// Art pipeline contracts: gated off draws nothing; on is deterministic,
// bounded, tier-scaled, RNG-free and non-finite safe.
const assert = require('node:assert/strict');
const A = require('../modular/js/23-art-pipeline.js');
let checks = 0; const check = (name, fn) => { fn(); checks++; console.log('PASS ' + name); };
function recorder() {
  const rows = [], stack = [], state = { globalAlpha: 1 };
  const g = new Proxy({ save() { stack.push({ ...state }); rows.push(['save']); }, restore() { assert(stack.length); Object.assign(state, stack.pop()); rows.push(['restore']); } },
    { set(_t, k, v) { if (typeof v === 'number') assert(Number.isFinite(v), 'non-finite ' + k); state[k] = v; rows.push([k, v]); return true; },
      get(t, k) { if (k in t) return t[k]; if (k in state) return state[k]; return (...a) => { assert(a.every(v => typeof v !== 'number' || Number.isFinite(v))); rows.push([String(k), ...a]); }; } });
  return { g, rows };
}
const digest = rows => require('node:crypto').createHash('sha256').update(JSON.stringify(rows)).digest('hex');
check('disabled pipeline draws nothing from every entry point', () => {
  A.enabled = false;
  const c = recorder();
  assert.equal(A.detail(c.g, 'reactor', 2, 2, 4, '#d8a446', 7), 0);
  assert.equal(A.head(c.g, 'rail', 3, '#b7e2ff'), 0);
  assert.deepEqual(A.play(c.g, 10, 10, 30, .2, 'fury', 5), { ops: 0, trauma: 0 });
  assert.equal(c.rows.length, 0); A.enabled = true;
});
check('component detail is deterministic, bounded and kind-varied', () => {
  A.enabled = true;
  const draw = (kind) => { const c = recorder(); const n = A.detail(c.g, kind, 2, 2, 4, '#888888', A.detailKind(kind)); return { n, d: digest(c.rows) }; };
  const a = draw('reactor'), b = draw('reactor'), c = draw('bridge');
  assert.equal(a.d, b.d); assert(a.n > 0 && a.n <= 14);
  assert.notEqual(a.d, c.d, 'kinds differ');
  assert.equal(draw('mystery-kind').n > 0, true, 'unknown kinds fall back');
});
check('projectile heads are deterministic with legacy fallback', () => {
  A.enabled = true;
  const draw = (kind) => { const c = recorder(); A.head(c.g, kind, 3, '#fff'); return digest(c.rows); };
  assert.equal(draw('rail'), draw('rail'));
  assert.notEqual(draw('rail'), draw('bioplasma'));
  assert.deepEqual(A.styleFor('mystery'), { head: 'dart', tail: 1, fringe: false });
});
check('timelines scale by tier and return to rest', () => {
  A.enabled = true;
  const run = (tier) => { const c = recorder(); return A.play(c.g, 0, 0, 30, .2, tier, 11); };
  const pop = run('pop'), fury = run('fury'), cat = run('cataclysm');
  assert(pop.ops < fury.ops && fury.ops <= cat.ops, JSON.stringify([pop.ops, fury.ops, cat.ops]));
  assert(pop.trauma < cat.trauma);
  const c = recorder();
  assert.deepEqual(A.play(c.g, 0, 0, 30, 99, 'fury', 1), { ops: 0, trauma: 0 }, 'expired draws nothing');
  assert.deepEqual(A.play(c.g, 0, 0, 30, .2, 'nope', 1).ops > 0, true, 'unknown tier falls back');
});
check('pipeline never reads RNG and rejects non-finite input', () => {
  A.enabled = true; const old = Math.random; Math.random = () => { throw Error('no RNG'); };
  try {
    const c = recorder();
    assert.equal(A.detail(c.g, 'reactor', 2, 2, 4, '#888', 7) > 0, true);
    A.head(c.g, 'rail', 3, '#fff'); A.play(c.g, 0, 0, 30, .2, 'fury', 3);
    assert.equal(A.detail(c.g, 'reactor', 2, 2, NaN, '#888', 7), 0);
    assert.equal(A.head(c.g, 'rail', Infinity, '#fff'), 0);
    assert.deepEqual(A.play(c.g, NaN, 0, 30, .2, 'fury', 1), { ops: 0, trauma: 0 });
  } finally { Math.random = old; }
});
check('mount readout finds guns, thrusters and lights with facing', () => {
  A.enabled = true;
  const C = require('../modular/js/10-component-core.js');
  const R = require('../modular/js/22b-faction-recipes.js').RECIPES.find(r => r.faction === 'aegis' && r.shipClass === 'frigate');
  const sizeOf = (kind) => { const s = C.catalog[kind]; if (!s) return null; return { w: s.w, h: s.h }; };
  const m = A.mounts(R.parts, sizeOf);
  assert(m.guns.length >= 2 && m.thrusters.length >= 2 && m.lights.length >= 2, JSON.stringify([m.guns.length, m.thrusters.length, m.lights.length]));
  assert(m.guns.every(gn => Number.isFinite(gn.x + gn.y + gn.dx + gn.dy)));
  assert.deepEqual(A.mounts([], sizeOf), { guns: [], thrusters: [], lights: [] });
  assert.equal(A.mounts([{ kind: 'nope', x: 0, y: 0 }], sizeOf).guns.length, 0, 'unknown kinds skipped');
});
check('variants are stable per seed and distinct across indices', () => {
  A.enabled = true;
  assert.equal(A.variantSeed('aegis', 'frigate', 12), A.variantSeed('aegis', 'frigate', 12));
  assert.notEqual(A.variantSeed('aegis', 'frigate', 12), A.variantSeed('aegis', 'frigate', 13));
  assert.notEqual(A.variantSeed('aegis', 'frigate', 0), A.variantSeed('martian', 'frigate', 0));
});
check('shading darkens notches, rims edges, bounds work and is deterministic', () => {
  A.enabled = true;
  const solid = (x, y) => x >= 2 && x <= 5 && y >= 2 && y <= 5 && !(x === 5 && y === 2);
  const run = () => { const c = recorder(); const ops = A.shade(c.g, 8, 8, 4, solid); return { ops, d: digest(c.rows) }; };
  const a = run(), b = run();
  assert.equal(a.d, b.d); assert(a.ops > 10 && a.ops <= 512, 'ops ' + a.ops);
  const flat = (() => { const c = recorder(); const ops = A.shade(c.g, 4, 4, 4, () => true); return ops; })();
  assert(flat > 0 && flat < a.ops, 'notch adds AO work');
  const c = recorder(); assert.equal(A.shade(c.g, 0, 8, 4, solid), 0); assert.equal(c.rows.length, 0);
});
check('motifs are stable per faction and bounded', () => {
  A.enabled = true;
  assert.equal(A.motifFor('aegis'), A.motifFor('aegis'));
  const kinds = new Set(['stripe', 'chevron', 'ring', 'diamond', 'jag', 'twin']);
  assert(kinds.has(A.motifFor('whatever')), 'known motif id');
  const draw = (f) => { const c = recorder(); A.motif(c.g, f, 20, 14, 3, '#d29b57', 7); return digest(c.rows); };
  assert.equal(draw('aegis'), draw('aegis'));
  const c = recorder(); A.motif(c.g, 'x', 0, 5, 3, '#fff', 1); assert.equal(c.rows.length, 0);
});
check('exhaust loops every 3 frames and scales with throttle', () => {
  A.enabled = true;
  const draw = (t, th) => { const c = recorder(); A.exhaust(c.g, 0, 0, 30, 6, '#67d5ea', t, th, 3); return digest(c.rows); };
  assert.equal(draw(1.0, 1), draw(1.0 + 3 / 12, 1), 'loops by construction');
  assert.notEqual(draw(1.0, 1), draw(1.09, 1), 'flickers between frames');
  assert.notEqual(draw(1.0, 1), draw(1.0, 0), 'throttle changes output');
  const c = recorder(); assert.equal(A.exhaust(c.g, 0, 0, 30, 6, '#fff', NaN, 1, 1), 0);
});
A.enabled = false;
console.log(JSON.stringify({ ok: true, checks }));
