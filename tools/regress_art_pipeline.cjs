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
// ---- deluxe in-battle hull pass (10-component-core paintPart gate) ----
// Default OFF: the paintPart draw-command stream is digest-identical to the
// pre-deluxe module, even with the art pipeline itself enabled. ON (and ONLY
// ON) appends the pipeline detail + AO/rim pass for the part rect, with a
// tiny-part skip and a per-frame rect budget consumed in call order.
const C = require('../modular/js/10-component-core.js');
function paintRecorder() {
  const rows = [], stack = [], state = { globalAlpha: 1 };
  const grad = (...a) => { rows.push(['createLinearGradient', ...a]); return { addColorStop: (at, c) => rows.push(['gradStop', at, c]) }; };
  const g = new Proxy({ save() { stack.push({ ...state }); rows.push(['save']); }, restore() { assert(stack.length); Object.assign(state, stack.pop()); rows.push(['restore']); }, createLinearGradient: grad },
    { set(_t, k, v) { if (typeof v === 'number') assert(Number.isFinite(v), 'non-finite ' + k); state[k] = v; rows.push([k, typeof v === 'object' && v ? '<obj>' : v]); return true; },
      get(t, k) { if (k in t) return t[k]; if (k in state) return state[k]; return (...a) => { assert(a.every(v => typeof v !== 'number' || Number.isFinite(v))); rows.push([String(k), ...a.map(v => typeof v === 'object' && v ? '<obj>' : v)]); }; } });
  return { g, rows, balanced() { assert.equal(stack.length, 0); assert.equal(state.globalAlpha, 1); } };
}
const DELUXE_PARTS = [
  { kind: 'armor', x: 5, y: 5, rotation: 0 }, { kind: 'frame', x: 6, y: 5, rotation: 0 },
  { kind: 'reactor', x: 10, y: 10, rotation: 0 }, { kind: 'cannon', x: 12, y: 8, rotation: 0 },
  { kind: 'cannon', x: 12, y: 8, rotation: 1 }, { kind: 'laser', x: 14, y: 8, rotation: 2 },
  { kind: 'railgun', x: 16, y: 6, rotation: 0 }, { kind: 'thruster', x: 2, y: 20, rotation: 0 },
  { kind: 'maneuver', x: 3, y: 21, rotation: 1 }, { kind: 'bridge', x: 20, y: 10, rotation: 0 },
  { kind: 'shield', x: 22, y: 12, rotation: 0 }, { kind: 'lens', x: 24, y: 10, rotation: 0 },
  { kind: 'fighterBlaster', x: 1, y: 1, rotation: 3 }, { kind: 'heavyArmor', x: 7, y: 7, rotation: 0 },
  { kind: 'missile', x: 15, y: 15, rotation: 0 }, { kind: 'warp', x: 18, y: 18, rotation: 0 }
];
const DELUXE_BP = { width: 48, height: 32 };
function deluxeBattery() {
  const rows = [];
  for (const p of DELUXE_PARTS) { const c = paintRecorder(); C.paintPart(c.g, p, 100 + p.x * 12, 100 + p.y * 12, 12, 1, false, 'aegis', false, DELUXE_BP); c.balanced(); rows.push(...c.rows); }
  const variants = [
    [DELUXE_PARTS[2], 12, .1, false, 'aegis', false, DELUXE_BP],
    [DELUXE_PARTS[3], 12, 1, true, 'veyra', false, DELUXE_BP],
    [DELUXE_PARTS[9], 5, 1, false, 'aegis', true, undefined],
    [DELUXE_PARTS[0], 20, .5, false, 'martian', false, DELUXE_BP],
    [DELUXE_PARTS[11], 12, .8, false, 'aegis', true, DELUXE_BP]
  ];
  for (const [p, cell, health, sel, fac, cut, b] of variants) { const c = paintRecorder(); C.paintPart(c.g, p, 0, 0, cell, health, sel, fac, cut, b); c.balanced(); rows.push(...c.rows); }
  return rows;
}
// Frozen OFF trace of the pre-deluxe paintPart over deluxeBattery().
const DELUXE_OFF_DIGEST = 'cc73545f4fc4e2ce3fa296a64f089d46d06832652d7cafd6cc6f184871cd9fb2';
check('deluxeHull defaults off and follows the Visual.configure pattern', () => {
  C.configure({ deluxeHull: false }); C.resetDeluxeBudget();
  assert.equal(C.deluxeHull, false);
  assert.deepEqual(C.configure({}), { deluxeHull: false });
  assert.deepEqual(C.configure({ deluxeHull: true }), { deluxeHull: true });
  assert.equal(C.deluxeHull, true);
  assert.deepEqual(C.configure({}), { deluxeHull: true }, 'empty prefs leave the flag unchanged');
  assert.deepEqual(C.configure({ deluxeHull: 'yes' }), { deluxeHull: true }, 'non-boolean prefs are ignored');
  C.deluxeHull = false;
  assert.equal(C.deluxeHull, false);
  assert.equal(C.DELUXE_MIN_PX, 6);
  assert(C.DELUXE_RECT_BUDGET > 0);
  C.resetDeluxeBudget();
});
check('deluxe OFF paintPart stream is digest-identical to the pre-deluxe module', () => {
  C.configure({ deluxeHull: false }); C.resetDeluxeBudget(); A.enabled = true;
  assert.equal(digest(deluxeBattery()), DELUXE_OFF_DIGEST, 'pipeline enabled alone changes nothing');
  A.enabled = false;
  assert.equal(digest(deluxeBattery()), DELUXE_OFF_DIGEST);
  C.resetDeluxeBudget();
});
check('deluxe ON appends deterministic detail + AO/rim, RNG-free, only with the pipeline enabled', () => {
  C.configure({ deluxeHull: false }); C.resetDeluxeBudget(); A.enabled = true;
  const off = deluxeBattery();
  C.configure({ deluxeHull: true }); C.resetDeluxeBudget();
  const on = deluxeBattery();
  assert(on.length > off.length, 'ON appends draw work: ' + off.length + ' -> ' + on.length);
  assert.notEqual(digest(on), DELUXE_OFF_DIGEST);
  C.resetDeluxeBudget();
  assert.equal(digest(deluxeBattery()), digest(on), 'deterministic per frame');
  const old = Math.random; Math.random = () => { throw Error('no RNG'); };
  try { C.resetDeluxeBudget(); deluxeBattery(); } finally { Math.random = old; }
  A.enabled = false; C.resetDeluxeBudget();
  assert.equal(digest(deluxeBattery()), DELUXE_OFF_DIGEST, 'pipeline disabled falls back to the OFF stream');
  C.configure({ deluxeHull: false }); C.resetDeluxeBudget();
});
check('deluxe skips parts under 6px a side and consumes no budget', () => {
  A.enabled = true; C.configure({ deluxeHull: true }); C.resetDeluxeBudget();
  const p = { kind: 'armor', x: 0, y: 0, rotation: 0 };
  const tiny = paintRecorder(); C.paintPart(tiny.g, p, 0, 0, 2, 1, false, 'aegis', false, undefined); tiny.balanced();
  C.configure({ deluxeHull: false });
  const legacy = paintRecorder(); C.paintPart(legacy.g, p, 0, 0, 2, 1, false, 'aegis', false, undefined); legacy.balanced();
  assert.equal(digest(tiny.rows), digest(legacy.rows), 'tiny parts draw the OFF-identical stream');
  assert.equal(C.deluxeBudgetUsed(), 0, 'skipped parts consume no budget');
  C.resetDeluxeBudget(); A.enabled = false;
});
check('per-frame rect budget bounds dense battles in call order and resets per frame', () => {
  A.enabled = true; C.configure({ deluxeHull: true }); C.resetDeluxeBudget();
  const p = { kind: 'armor', x: 0, y: 0, rotation: 0 };
  const counts = [];
  for (let i = 0; i < 1000; i++) { const c = paintRecorder(); C.paintPart(c.g, p, i, i, 12, 1, false, 'aegis', false, undefined); c.balanced(); counts.push(c.rows.length); }
  assert(counts[0] > counts[999], 'early parts get detail, late parts fall back once exhausted');
  C.configure({ deluxeHull: false });
  const legacy = paintRecorder(); C.paintPart(legacy.g, p, 0, 0, 12, 1, false, 'aegis', false, undefined); legacy.balanced();
  assert.equal(counts[999], legacy.rows.length, 'exhausted budget draws the OFF-identical stream');
  assert(C.deluxeBudgetUsed() <= C.DELUXE_RECT_BUDGET, 'budget never overruns: ' + C.deluxeBudgetUsed());
  C.configure({ deluxeHull: true }); C.resetDeluxeBudget();
  const fresh = paintRecorder(); C.paintPart(fresh.g, p, 0, 0, 12, 1, false, 'aegis', false, undefined); fresh.balanced();
  assert.equal(fresh.rows.length, counts[0], 'reset restores detail for the next frame');
  C.configure({ deluxeHull: false }); C.resetDeluxeBudget(); A.enabled = false;
});
check('deluxeHull wiring follows spectacle && !reducedMotion in every Visual.configure site', () => {
  const fs = require('node:fs'), path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '../modular/js/03-main.js'), 'utf8');
  const visualSites = (src.match(/Visual\.configure\(\{(?:clean:cleanVisuals,)?spectacle:/g) || []).length;
  const deluxeSites = (src.match(/Components\.configure\(\{deluxeHull:/g) || []).length;
  assert.equal(visualSites, 5, 'expected 5 Visual.configure sites, found ' + visualSites);
  assert(deluxeSites >= visualSites, 'every Visual.configure site must thread deluxeHull (' + deluxeSites + ' < ' + visualSites + ')');
  assert(src.includes('options.spectacle&&!livingOptions.reduceMotion&&!catastrophePrefs.reducedFlash'), 'deluxeHull must be spectacle && !reduceMotion && !reducedFlash');
  const wired = (spectacle, reduceMotion, reducedFlash) => !!(spectacle && !reduceMotion && !reducedFlash);
  assert.equal(wired(true, false, false), true, 'spectacle on, no reduced motion => deluxe on');
  assert.equal(wired(true, true, false), false, 'reduceMotion disables deluxe');
  assert.equal(wired(true, false, true), false, 'reducedFlash disables deluxe');
  assert.equal(wired(false, false, false), false, 'spectacle off => deluxe off');
  C.configure({ deluxeHull: false }); C.resetDeluxeBudget();
  C.configure({ deluxeHull: wired(true, false, false) });
  assert.equal(C.deluxeHull, true);
  C.configure({ deluxeHull: wired(true, true, false) });
  assert.equal(C.deluxeHull, false, 'reduced motion disables deluxe via configure');
  C.configure({ deluxeHull: false }); C.resetDeluxeBudget();
});
A.enabled = false;
console.log(JSON.stringify({ ok: true, checks }));
