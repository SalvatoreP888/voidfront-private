// Bit-exact parity gate for the Rust warship-combat kernels (the threat
// forecast, evasion turn and bridge-redundancy search of
// 13-combat-refinement.js).
//
// The module carries the JavaScript reference bodies plus the embedded Rust
// WebAssembly. This gate drives its exported API twice — once with the kernel
// bridge active and once with `setEngine('js')` forcing the reference — and
// compares every produced value: `threatTime`'s hit triple (or its null
// sentinel) under `Object.is`, `ThreatField.nearest`'s winning projectile by
// object identity plus the hit triple, every `ThreatField` counter (`serial`,
// `candidates`, `queryHits`, `queryMisses`, `builds`) and the `radius` the
// build derived, `evade`'s `{vx,vy,active}` and every pilot mutation it makes
// (`evadeX`, `evadeY`, `evadeUntil`, `evasions`, `reason`), and
// `reinforceBlueprint`'s answer — the caller's own blueprint object when it
// declines to change one, and the normalized part list when it does.
//
// Both traversal representations are exercised: the sparse path
// (`rounds.length < 64`) and the dense path with its per-rectangle membership
// cache, including repeated queries (cache hits), moved query rectangles
// (misses) and a rebuild (invalidation). The host keeps the Map-of-buckets,
// the serial/dedup bookkeeping, the query cache, the counters and the pilot
// writes; the kernel only sees packed numbers in the host's traversal order,
// so the counters are part of the contract, not an implementation detail.
//
// The identity-keyed pieces stay JavaScript by design — the
// `compactDefinition`/`definition` WeakMap caches, the `hullFactors` tables
// and the `C.analyze`/`C.size`/`C.normalize` callbacks — so this gate covers
// the wrapped entry points: `threatTime`, `ThreatField.nearest`, `evade` and
// `reinforceBlueprint`.
//
// Delegation must be exact and must not count as a kernel fallback: a guard
// skip (same team, own shot, gone, intercepted), an empty field and a
// blueprint with two bridges or a light hull all take the reference path at
// both engines with the identical result. The final counters are part of the
// gate: kernel `calls > 2500` proves the kernel actually answered,
// `fallbacks === 0` proves no comparison passed because a bridge declined to
// run, and `arenaGrows === 0` proves the fixed scratch arena fitted every
// field the gate built.
//
// Usage: node tools/regress_rust_combat_kernels.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {evidencePath} from './evidence.mjs';

const require = createRequire(import.meta.url);
const C = require('../modular/js/13-combat-refinement.js');
assert.equal(C.kernels().engine, 'rust-wasm',
  'the combat kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first)');

// A deterministic LCG; the same generator style as the other kernel gates.
let randomSeed = 90553;
const random = () => ((randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = list => list[Math.floor(random() * list.length) % list.length];
const CORNERS = [NaN, Infinity, -Infinity, 0, -0, 5e-324, 1.7976931348623157e308,
  -1.7976931348623157e308, 1e-8, 12000, -12000];
const coord = () => (random() < 0.25 ? pick(CORNERS) : (random() - 0.5) * 26000);
const speed = () => (random() < 0.2 ? pick(CORNERS) : (random() - 0.5) * 1600);
const num = () => (random() < 0.2 ? pick(CORNERS) : (random() - 0.5) * 400);
const bool = () => random() < 0.25;

// Runs `body` once per engine of the module and hands back both results.
// Anything the body throws is captured as {error: message} so throws compare.
function both(body) {
  const run = () => {
    try {
      return {value: body()};
    } catch (error) {
      return {error: error.message};
    }
  };
  C.setEngine('wasm');
  const wasm = run();
  C.setEngine('js');
  const reference = run();
  C.setEngine('wasm');
  return {wasm, reference};
}
// A serializer that keeps NaN, null and -0 distinct and preserves key order.
const tag = v => JSON.stringify(v, (k, x) =>
  typeof x === 'number' ? (Object.is(x, -0) ? '-0' : Number.isNaN(x) ? 'NaN' : x) : x);
const ok = (res, label) => assert.deepEqual(res.wasm, res.reference, label);
const same = (a, b) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));
const results = {threatChecks: 0, fields: 0, nearestChecks: 0, evadeChecks: 0,
  reinforceChecks: 0, throws: 0, engineChecks: 0};

// ------------------------------------------------------------- threatTime ----
// Named cases cover every guard and every body branch, including the
// `hypot || 1` degeneracy, NaN/Infinity coordinates and a subnormal relative
// speed; then a hostile-number fuzz over the same shape.
const THREAT_CASES = [
  [{id: 4211, team: 0, x: 0, y: 0, vx: 10, vy: 10, r: 34}, {x: 100, y: 0, vx: -400, vy: 0, r: 4}],
  [{id: 4211, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 34}, {x: 100, y: 0, vx: 0.3, vy: 0.4}],
  [{id: 907, team: 1, x: 0, y: 0, vx: 0, vy: 0, r: 8}, {x: 3, y: 0, vx: -1000, vy: 0}],
  [{id: 907, team: 1, x: 0, y: 0, vx: 0, vy: 0, r: 8}, {x: -2000, y: 0, vx: -500, vy: 0}],
  [{id: 12, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {x: 100, y: 0, vx: -400, vy: 0, maxAge: 0.5, age: 0}],
  [{id: 12, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {x: 100, y: 0, vx: -400, vy: 0, age: 0.2}],
  [{id: 12, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: '20'}, {x: 100, y: 0, vx: -400, vy: 0, r: '4'}],
  [{id: 12, team: 0, x: NaN, y: 0, vx: 0, vy: 0, r: 20}, {x: 100, y: 0, vx: -400, vy: 0}],
  [{id: 12, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {x: 100, y: 0, vx: Infinity, vy: 0}],
  [{id: 12, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {x: 100, y: 0, vx: -1e-320, vy: -1e-320}],
];
for (const [s, p] of THREAT_CASES) {
  ok(both(() => C.threatTime(s, p)), 'threatTime named');
  results.threatChecks++;
}
for (const [s, p] of [
  [{id: 5, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {team: 0, x: 100, y: 0, vx: -400, vy: 0}], // same team
  [{id: 5, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {source: 5, x: 100, y: 0, vx: -400, vy: 0}], // own shot
  [{id: 5, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {_gone: 1, x: 100, y: 0, vx: -400, vy: 0}],
  [{id: 5, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20}, {_intercepted: true, x: 100, y: 0, vx: -400, vy: 0}],
]) {
  ok(both(() => C.threatTime(s, p)), 'threatTime guard');
  assert.equal(both(() => C.threatTime(s, p)).reference.value, null, 'a guard skip is the reference null');
  results.threatChecks++;
}
for (let caseIndex = 0; caseIndex < 2400; caseIndex++) {
  const s = {id: Math.floor(random() * 9000), team: pick([0, 1, 2, NaN, 'x']),
    x: coord(), y: coord(), vx: speed(), vy: speed(), r: num()};
  const p = {x: coord(), y: coord(), vx: speed(), vy: speed(),
    r: random() < 0.15 ? pick(CORNERS) : num(), blastRadius: random() < 0.15 ? pick(CORNERS) : num(),
    damage: random() < 0.2 ? pick(CORNERS) : Math.abs(num()),
    maxAge: bool() ? undefined : pick(CORNERS), age: bool() ? undefined : pick(CORNERS)};
  if (bool()) p.team = s.team;
  if (bool()) p.source = s.id;
  if (bool()) p._gone = 1;
  ok(both(() => C.threatTime(s, p)), `threatTime fuzz ${caseIndex}`);
  results.threatChecks++;
}

// ------------------------------------------------------------- ThreatField ---
// One field instance per engine per case, built from the *same* rounds array
// so the winning projectile can be compared by identity. `steps` is a list of
// `[s, cruise, label]` query plans; snapshots are taken after every query so
// one diverging counter cannot hide behind a later match.
const snap = f => ({serial: f.serial, candidates: f.candidates, queryHits: f.queryHits,
  queryMisses: f.queryMisses, builds: f.builds, radius: f.radius});
const runField = (rounds, cell, steps) => {
  const f = new C.ThreatField(cell);
  f.build(rounds);
  const seen = [];
  for (const [s, cruise] of steps) {
    const best = f.nearest(s, cruise);
    seen.push({p: best && best.p ? best.p._tag : null,
      time: best && best.time, x: best && best.x, y: best && best.y, ...snap(f)});
  }
  return {seen, counters: snap(f)};
};
const mkRound = (i, spread) => {
  // Positions, velocities and lifetimes stay in the range the live game
  // produces: the reference's swept-lane walk has no guard against a
  // non-finite endpoint or an astronomically large one, so the gate cannot
  // hand it one without hanging both engines identically.
  const p = {_tag: i, x: random() < 0.08 ? NaN : (random() - 0.5) * spread,
    y: (random() - 0.5) * spread,
    vx: random() < 0.05 ? NaN : (random() - 0.5) * 1600, vy: (random() - 0.5) * 1600,
    r: 2 + random() * 10,
    blastRadius: random() < 0.1 ? 20 + random() * 40 : 0,
    damage: random() < 0.2 ? pick(CORNERS) : Math.abs(num()),
    maxAge: random() < 0.2 ? pick([0.1, 0.5, 1, 2]) : 0.4 + random() * 2, age: random() * 0.3};
  if (random() < 0.1) p._gone = true;
  if (random() < 0.08) p._intercepted = true;
  return p;
};
const mkShip = (i, spread) => ({id: i, team: 0, r: 12 + random() * 70,
  x: (random() - 0.5) * spread, y: (random() - 0.5) * spread,
  vx: (random() - 0.5) * 1600, vy: (random() - 0.5) * 1600,
  d: {hp: random() < 0.2 ? pick(CORNERS) : 20 + random() * 400}});

for (let caseIndex = 0; caseIndex < 260; caseIndex++) {
  // Alternate the sparse and dense representations; the threshold is 64.
  const n = caseIndex % 3 === 0 ? 1 + Math.floor(random() * 63)
    : 64 + Math.floor(random() * 260);
  const spread = caseIndex % 5 === 0 ? 1200 : 16000;
  const rounds = Array.from({length: n}, (void0, i) => mkRound(i, spread));
  const cell = pick([64, 128, 256, 256, 512]);
  const steps = Array.from({length: 4}, (void0, i) => {
    const s = mkShip(caseIndex * 10 + i, spread);
    return [s, random() * 900];
  });
  // A repeated query exercises the dense cache hit; a moved ship exercises a
  // miss; a rebuild must invalidate the cached membership.
  if (caseIndex % 2 === 0) steps.push(steps[steps.length - 1]);
  // Guard skips are host-resolved, exactly as in `threatTime`: mark a slice
  // of the field friendly to the first ship, its own shots, gone and
  // intercepted rounds. Those must vanish from the packed rows without
  // disturbing the counters or the order of the survivors.
  for (const p of rounds) {
    const roll = random();
    if (roll < 0.14) p.team = steps[0][0].team;
    else if (roll < 0.2) p.source = steps[0][0].id;
    else if (roll < 0.26) p._gone = true;
    else if (roll < 0.32) p._intercepted = true;
  }
  const res = both(() => {
    const first = runField(rounds, cell, steps);
    // Rebuild with the same rounds and query again: the cache must be
    // invalidated by `builds`, and both engines must agree on the new state.
    const f = new C.ThreatField(cell);
    f.build(rounds);
    const best = f.nearest(steps[0][0], steps[0][1]);
    const rebuilt = {p: best && best.p ? best.p._tag : null,
      time: best && best.time, x: best && best.x, y: best && best.y, ...snap(f)};
    return {first, rebuilt};
  });
  ok(res, `ThreatField fuzz ${caseIndex} n=${n} cell=${cell}`);
  results.fields++;
  results.nearestChecks += steps.length + 1;
}
// Empty fields answer the reference null without traversing or touching a
// candidate counter; the counters themselves must still match.
{
  const res = both(() => {
    const f = new C.ThreatField(256);
    f.build([]);
    const best = f.nearest({id: 1, team: 0, r: 30, x: 0, y: 0, vx: 0, vy: 0, d: {hp: 100}}, 300);
    return {best, ...snap(f)};
  });
  ok(res, 'empty ThreatField');
  assert.equal(res.reference.value.best, null);
  results.fields++;
  results.nearestChecks++;
}

// ------------------------------------------------------------------ evade ---
// The threat branch and the no-threat path, with the commit window in both
// states, NaN speeds, the parity fallback (odd, even, NaN id) and both evade
// axes. Pilot objects start from a variety of prior states.
const EVADE_CASES = [
  [null, {id: 3, vx: 100, vy: 0}, {evadeUntil: 0}, 0, 0, 900, 10],
  [{p: {vx: 300, vy: 400}, x: 60, y: 80}, {id: 3, vx: 0, vy: 0}, {evadeUntil: 0}, 0, 0, 900, 10],
  [{p: {vx: 0, vy: 0}, x: 60, y: 80}, {id: 4, vx: 30, vy: 40}, {evadeUntil: 0}, 0, 0, 900, 10],
  [{p: {vx: NaN, vy: NaN}, x: 60, y: 80}, {id: 4, vx: 30, vy: 40}, {evadeUntil: 0}, 0, 0, 900, 10],
  [{p: {vx: 100, vy: 0}, x: 0, y: 0}, {id: 5, vx: 0, vy: 0}, {evadeUntil: 20, evadeX: 0, evadeY: 1}, 0, 0, 900, 10],
  [{p: {vx: 100, vy: 0}, x: 0, y: 0}, {id: 5, vx: 0, vy: 0}, {evadeUntil: 20, evadeX: 0, evadeY: -1}, 0, 0, 900, 10],
  [{p: {vx: 100, vy: 0}, x: 0, y: 0}, {id: 5, vx: 0, vy: 0}, {evadeUntil: 20, evadeX: NaN, evadeY: NaN}, 0, 0, 900, 10],
  [{p: {vx: 0, vy: -200}, x: 5, y: -60}, {id: NaN, vx: 0, vy: 0}, {evadeUntil: 0}, 0, 0, 900, 10],
];
for (const [threat, s, pilotInit, vx, vy, cruise, now] of EVADE_CASES) {
  const run = () => {
    const pilot = {...pilotInit};
    const out = C.evade(s, pilot, threat, vx, vy, cruise, now);
    return {out, pilot};
  };
  ok(both(run), 'evade named');
  results.evadeChecks++;
}
for (let caseIndex = 0; caseIndex < 1500; caseIndex++) {
  const s = {id: pick([1, 2, 5, 42, NaN, -3, 0.5]), vx: speed(), vy: speed()};
  const threat = random() < 0.2 ? null : {
    p: {vx: random() < 0.2 ? pick(CORNERS) : speed(), vy: random() < 0.2 ? pick(CORNERS) : speed()},
    x: num(), y: num(), time: num()};
  const pilotInit = {evadeUntil: random() < 0.4 ? pick(CORNERS) : random() * 20,
    evadeX: random() < 0.3 ? pick(CORNERS) : num(), evadeY: random() < 0.3 ? pick(CORNERS) : num()};
  if (random() < 0.3) pilotInit.evasions = Math.floor(random() * 5);
  const vx = speed(), vy = speed(), cruise = random() < 0.2 ? pick(CORNERS) : random() * 900;
  const now = random() < 0.2 ? pick(CORNERS) : random() * 25;
  const run = () => {
    const pilot = {...pilotInit};
    const out = C.evade(s, pilot, threat, vx, vy, cruise, now);
    return {out, pilot};
  };
  ok(both(run), `evade fuzz ${caseIndex}`);
  results.evadeChecks++;
}

// --------------------------------------------------- reinforceBlueprint -----
// A blueprint shaped like the shipyards' own: `width`×`height` cells, each
// holding the index of the part covering it (or -1). `C.analyze` returns the
// staged grid, `C.size` the footprint, `C.normalize` the call the reference
// makes only after it finds a slot.
function blueprintCase(w, h, fill) {
  const parts = [];
  const cells = new Int32Array(w * h).fill(-1);
  const add = (x, y, kind, pw = 1, ph = 1) => {
    const index = parts.length;
    parts.push({kind, x, y, rotation: 0, w: pw, h: ph});
    for (let yy = y; yy < y + ph; yy++) for (let xx = x; xx < x + pw; xx++)
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) cells[xx + yy * w] = index;
  };
  fill(add);
  const Cx = {
    analyze(bp) {
      const grid = new Int32Array(bp.width * bp.height).fill(-1);
      bp.parts.forEach((p, i) => {
        const {w: pw, h: ph} = Cx.size(p);
        for (let yy = p.y; yy < p.y + ph; yy++) for (let xx = p.x; xx < p.x + pw; xx++)
          if (xx >= 0 && yy >= 0 && xx < bp.width && yy < bp.height) grid[xx + yy * bp.width] = i;
      });
      return {cells: grid, width: bp.width, height: bp.height};
    },
    size(p) { return {w: p.w ?? 1, h: p.h ?? 1}; },
    normalize(bp) { return bp; },
  };
  return {bp: {shipClass: 'cruiser', width: w, height: h, parts}, C: Cx};
}
{
  // A dense hull with a single bridge, a 2×1 heavy piece and free slots.
  const dense = blueprintCase(30, 22, add => {
    for (let y = 3; y < 17; y++) for (let x = 4; x < 24; x++)
      add(x, y, (x * 7 + y * 13) % 11 === 0 ? 'armor' : 'frame');
    add(14, 9, 'bridge');
  });
  // Two bridges: the reference returns before the scan.
  const twoBridges = blueprintCase(20, 16, add => {
    for (let y = 2; y < 12; y++) for (let x = 2; x < 16; x++) add(x, y, 'frame');
    add(5, 5, 'bridge'); add(11, 9, 'bridge');
  });
  // An empty hull: no candidate slot, so the caller's blueprint is returned.
  const empty = blueprintCase(18, 14, () => {});
  // A light hull: the class factor gate returns before anything else.
  const frigate = blueprintCase(24, 18, add => {
    for (let y = 2; y < 14; y++) for (let x = 3; x < 18; x++) add(x, y, 'frame');
    add(9, 7, 'bridge');
  });
  frigate.bp.shipClass = 'frigate';
  // Zero bridges: `Math.min(...[])` is Infinity, so nothing is skipped.
  const bridgeLess = blueprintCase(26, 20, add => {
    for (let y = 3; y < 15; y++) for (let x = 4; x < 20; x++) add(x, y, 'frame');
  });
  // A hull whose only four-cell windows include a non-structural or 2×1 part.
  const mixed = blueprintCase(26, 20, add => {
    for (let y = 3; y < 15; y++) for (let x = 4; x < 20; x++)
      add(x, y, (x + y) % 9 === 0 ? 'weapon' : (x * y) % 13 === 0 ? 'engine' : 'heavyArmor');
    add(9, 8, 'bridge');
  });

  for (const [name, made] of [['dense', dense], ['two-bridges', twoBridges], ['empty', empty],
    ['frigate', frigate], ['bridge-less', bridgeLess], ['mixed', mixed]]) {
    for (const seed of [0, 1, 2]) {
      const run = () => {
        // `C.normalize` receives the rebuilt blueprint; return it so the gate
        // can compare the parts list and identity semantics.
        const normalized = [];
        const Cx = {...made.C, normalize(bp) { normalized.push(tag(bp.parts)); return bp; }};
        const out = C.reinforceBlueprint(made.bp, Cx);
        return {sameObject: out === made.bp,
          out: tag({shipClass: out.shipClass, width: out.width, height: out.height, parts: out.parts}),
          normalized};
      };
      const res = both(run);
      ok(res, `reinforceBlueprint ${name} ${seed}`);
      results.reinforceChecks++;
    }
  }
}
// Hostile fuzz over the bp/C surface: every dimension and part kind, grids
// with holes, shared indices, out-of-range indices and a bridge on a cell.
for (let caseIndex = 0; caseIndex < 180; caseIndex++) {
  const w = 6 + Math.floor(random() * 30), h = 6 + Math.floor(random() * 22);
  const made = blueprintCase(w, h, add => {
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const roll = random();
      if (roll < 0.16) continue;
      add(x, y, roll < 0.62 ? pick(['frame', 'armor', 'heavyArmor', 'corridor'])
        : roll < 0.9 ? pick(['weapon', 'engine', 'shield', 'hangar'])
        : pick(['bridge', 'structure', 'frame']), roll < 0.35 ? 2 : 1, roll < 0.18 ? 2 : 1);
    }
    if (random() < 0.6) add(1 + Math.floor(random() * (w - 2)), 1 + Math.floor(random() * (h - 2)), 'bridge');
  });
  made.bp.shipClass = pick(['frigate', 'destroyer', 'cruiser', 'battleship', 'carrier',
    'flagship', 'bastion', 'spear', 'unknown', undefined]);
  if (random() < 0.1) made.bp.width = pick([0, 1, 2, w]);
  if (random() < 0.1) made.bp.height = pick([0, 1, 2, h]);
  const run = () => {
    const normalized = [];
    const Cx = {...made.C, normalize(bp) { normalized.push(tag(bp.parts)); return bp; }};
    let out;
    try {
      out = C.reinforceBlueprint(made.bp, Cx);
    } catch (error) {
      return {error: error.message};
    }
    return {sameObject: out === made.bp,
      out: tag({width: out.width, height: out.height, parts: out.parts}), normalized};
  };
  const res = both(run);
  ok(res, `reinforceBlueprint fuzz ${caseIndex}`);
  if (res.reference.error) results.throws++;
  results.reinforceChecks++;
}

// -------------------------------------------------------- engine accounting --
// `setEngine('js')` must add no kernel calls, and the kernel must be the one
// that answered all the comparisons above.
{
  const before = C.kernels().calls;
  C.setEngine('js');
  const s = {id: 1, team: 0, x: 0, y: 0, vx: 0, vy: 0, r: 20, d: {hp: 100}};
  for (let i = 0; i < 40; i++)
    C.threatTime(s, {x: 100 + i, y: 0, vx: -400, vy: 0});
  const field = new C.ThreatField(256);
  field.build([{x: 100, y: 0, vx: -400, vy: 0, r: 4}]);
  field.nearest(s, 300);
  assert.equal(C.kernels().calls, before, 'the JavaScript engine must not call the kernel');
  assert.equal(C.kernels().engine, 'js-reference');
  C.setEngine('wasm');
  results.engineChecks++;
}

const status = C.kernels();
assert.ok(status.calls > 2500, `the combat kernel must have answered for real, saw ${status.calls} calls`);
assert.equal(status.fallbacks, 0, `no comparison may pass by silently falling back, saw ${status.fallbacks} fallbacks`);
assert.equal(status.engine, 'rust-wasm');
assert.equal(status.reason, '');
assert.equal(status.arenaGrows, 0, 'the combat arena must have fitted every gate field without growing');
// Per-entry accounting: every call must belong to exactly one entry point, and
// the gate must have driven all four of them. Without this, a phase that never
// reached the kernel could hide behind another phase's call count.
const entrySum = status.entries.time + status.entries.scan + status.entries.evade
  + status.entries.reinforce;
assert.equal(entrySum, status.calls, 'the per-entry counters must account for every kernel call');
for (const [name, count] of Object.entries(status.entries))
  assert.ok(count > 0, `the ${name} entry point answered no calls`);

const result = {
  kernelAbi: status.abi,
  ...results,
  combatCalls: status.calls,
  combatEntries: status.entries,
};
{
  const source = fs.readFileSync(new URL('../modular/js/13-combat-refinement.js', import.meta.url), 'utf8');
  const embed = new RegExp('// BEGIN GENERATED COMBAT WASM[\\s\\S]*?const COMBAT_WASM=new Uint8Array\\(\\[([\\d,]+)\\]\\)[\\s\\S]*?// END GENERATED COMBAT WASM').exec(source);
  assert.ok(embed, 'the COMBAT WASM embed was not found to hash');
  const bytes = Uint8Array.from(embed[1].split(',').map(Number));
  assert.ok(bytes.length > 1000 && bytes[0] === 0 && bytes[1] === 97, 'the COMBAT WASM embed does not look like a wasm module');
  result.wasmBytes = bytes.length;
  result.wasmSHA256 = crypto.createHash('sha256').update(bytes).digest('hex');
}
console.log(JSON.stringify(result));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(result, null, 2) + '\n');
}
