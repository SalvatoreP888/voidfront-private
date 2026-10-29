// Bit-exact parity gate for the Rust kernels.
//
// The shipped WebAssembly artifact is instantiated here and compared, value for
// value with `Object.is`, against the frozen reference algorithms in
// `tools/fixtures/vf045-kernels.mjs` — the same oracle the previous kernel was
// held to. Contacts and motion have no pure-JS oracle in this repository (the
// host's own sweep only runs in a browser suite), so they are cross-checked
// against the frozen vf056 AssemblyScript reference module over byte-identical
// memory images, stepping through the resumable state machine.
//
// Usage: node tools/regress_rust_kernels.mjs [--wasm <path>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {evidencePath} from './evidence.mjs';
import {makeNeighborReference} from './fixtures/vf045-kernels.mjs';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));

// The kernel's import surface. `exactHypot` must stay an import: LLVM expands a
// symbol named `hypot` into its own expression, which is not what the browser
// computes, so the module is checked before anything else runs. Both hypot names
// are provided so one object serves the Rust module and the reference module.
const IMPORTS = {
  vf: {exactHypot: Math.hypot, hypot: Math.hypot},
  env: {abort() { throw Error('Rust kernel rejected its input'); }},
};

function loadModule(file, expected) {
  const bytes = fs.readFileSync(file);
  const module = new WebAssembly.Module(bytes);
  const found = JSON.stringify(WebAssembly.Module.imports(module).map(i => [i.module, i.name]).sort());
  assert.equal(found, JSON.stringify(expected), `unexpected kernel imports: ${found}`);
  return {bytes, instance: new WebAssembly.Instance(module, IMPORTS)};
}

// Host arena layout, matching `SteeringKernel.reserve`.
const OUTPUT = 65536, RECORD_BASE = 65600;

class Harness {
  constructor(instance, capacity) {
    this.exports = instance.exports;
    this.capacity = capacity;
    this.recordBase = RECORD_BASE;
    this.indexBase = this.recordBase + capacity * 128;
    const bytes = this.indexBase + capacity * 4, pages = Math.ceil(bytes / 65536);
    const memory = this.exports.memory;
    const current = memory.buffer.byteLength / 65536;
    if (pages > current) memory.grow(pages - current);
    this.records = new Float64Array(memory.buffer, this.recordBase, capacity * 16);
    this.indices = new Uint32Array(memory.buffer, this.indexBase, capacity);
    this.output = new Float64Array(memory.buffer, OUTPUT, 24);
  }

  /// Writes one actor as the 128-byte record `SteeringKernel.write` produces.
  /// `groupTag` is the ordinal the bridge assigns to the actor's group object
  /// (0 when it has none), which is what the kernel compares.
  writeSteering(actor, index, groupTag) {
    const a = this.records, k = index * 16;
    a[k] = actor.x; a[k + 1] = actor.y; a[k + 2] = actor.vx; a[k + 3] = actor.vy; a[k + 4] = actor.r;
    a[k + 5] = actor.px; a[k + 6] = actor.py; a[k + 7] = actor.pvx; a[k + 8] = actor.pvy;
    a[k + 9] = groupTag; a[k + 10] = actor.systemId; a[k + 11] = actor.team;
    a[k + 12] = actor.alive ? 1 : 0; a[k + 13] = actor.transit ? 1 : 0; a[k + 14] = actor.warp;
  }

  neighbors(actors, owner, candidates, tags, args) {
    const ordinals = new Map();
    actors.forEach((actor, index) => { ordinals.set(actor, index); this.writeSteering(actor, index, tags.get(actor)); });
    candidates.forEach((actor, i) => { this.indices[i] = ordinals.get(actor); });
    this.exports.neighbors(this.recordBase, this.indexBase, candidates.length, ordinals.get(owner),
      args.pad, args.small ? 1 : 0, args.fighter ? 1 : 0, args.battle ? 1 : 0, args.tactical ? 1 : 0,
      args.imperium ? 1 : 0, args.goalX, args.goalY, args.goalDistance, OUTPUT);
    return Array.from(this.output.slice(0, 8));
  }
}

// Group objects become the ordinals the host bridge assigns, 0 for no group.
// Recomputed per call: the walk mutates actors' groups, and a stale tag would
// compare a different grouping than the identity test the oracle performs.
function groupTags(actors) {
  const tags = new Map(), ids = new Map();
  let next = 1;
  for (const actor of actors) {
    if (!actor.group) { tags.set(actor, 0); continue; }
    let tag = ids.get(actor.group);
    if (tag === undefined) { tag = next++; ids.set(actor.group, tag); }
    tags.set(actor, tag);
  }
  return tags;
}

const argv = process.argv.slice(2);
const wasmFile = argv.includes('--wasm')
  ? path.resolve(argv[argv.indexOf('--wasm') + 1])
  : path.join(root, 'rust/target/wasm32-unknown-unknown/release/vf_kernels_wasm.wasm');
const {bytes, instance} = loadModule(wasmFile, [['env', 'abort'], ['vf', 'exactHypot']]);

// ---------------------------------------------------------------- steering ---
const systemOf = s => s.systemId;
const reference = makeNeighborReference(systemOf);
const harness = new Harness(instance, 2048);

let seed = 7913;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const groups = Array.from({length: 5}, () => ({}));
const actors = Array.from({length: 1600}, (_, id) => ({
  id,
  x: 72000 + (rnd() - .5) * 1200, y: 42000 + (rnd() - .5) * 1200,
  vx: (rnd() - .5) * 200, vy: (rnd() - .5) * 200,
  r: id % 11 ? 5.5 : 80 + rnd() * 200,
  px: 72000 + (rnd() - .5) * 1200, py: 42000 + (rnd() - .5) * 1200,
  pvx: (rnd() - .5) * 200, pvy: (rnd() - .5) * 200,
  group: id % 7 ? groups[id % 5] : null, systemId: id % 3, team: id % 2,
  alive: id % 17 !== 0, transit: null, warp: id % 13 ? 0 : 1,
  battle: true, factionKey: 'aegis',
}));
const buckets = Array.from({length: 16}, (_, i) => actors.slice(i * 100, (i + 1) * 100));

let comparisons = 0, mismatch = null;
for (let frame = 0; frame < 8 && !mismatch; frame++) {
  for (let i = 0; i < 400 && !mismatch; i++) {
    const s = actors[i % actors.length], q = actors[(i * 7) % actors.length];
    q.x += (rnd() - .5) * 10; q.y += (rnd() - .5) * 10;
    q.vx += (rnd() - .5) * 10; q.vy += (rnd() - .5) * 10;
    q.transit = i % 29 ? null : {};
    if (i % 23 === 0) {
      q.group = i % 2 ? groups[(i + frame) % groups.length] : null;
      q.systemId = (i + frame) % 3; q.alive = i % 46 !== 0; q.team = (i + frame) % 2;
      q.warp = i % 69 ? 0 : 1; q.r = i % 5 ? 5.5 : 60;
    }
    if (i % 31 === 0) { q.x = s.x; q.y = s.y; q.warp = 0; }
    s.factionKey = i % 2 ? 'aegis' : 'imperium';
    const small = s.r < 20, fighter = i % 3 !== 0, tactical = i % 5 !== 0, pad = small ? 70 : 24;
    const dx = (rnd() - .5) * 100, dy = (rnd() - .5) * 100, dd = Math.hypot(dx, dy) || 1;
    const list = i % 2 ? buckets : buckets.slice().reverse();
    const tags = groupTags(actors);
    const expected = reference(s, list.flat(), small, fighter, tactical, pad, dx, dy, dd);
    const actual = harness.neighbors(actors, s, list.flat(), tags,
      {pad, small, fighter, battle: true, tactical, imperium: s.factionKey === 'imperium', goalX: dx, goalY: dy, goalDistance: dd});
    const bad = [];
    for (let k = 0; k < 8; k++) {
      if (!Object.is(expected[k], actual[k])) bad.push({slot: k, expected: expected[k], actual: actual[k]});
    }
    if (bad.length) mismatch = {frame, i, bad};
    comparisons++;
  }
}
assert.equal(mismatch, null, `steering mismatch: ${JSON.stringify(mismatch)}`);

// Exact-boundary and special-value coverage the random walk cannot steer to:
// coincident bodies, dead/in-transit/arriving filters, cohesion caps and the
// zero-distance fallbacks.
const specials = [
  {name: 'coincident', list: a => [a[0], {...a[1], x: a[0].x, y: a[0].y, r: a[0].r}]},
  {name: 'cohesion-cap', list: a => Array.from({length: 26}, (_, i) => ({...a[1], x: a[0].x + 30 + i, y: a[0].y + 20, group: a[0].group, systemId: a[0].systemId}))},
  {name: 'warp-and-transit', list: a => [{...a[1], warp: 3}, {...a[2], transit: {}}, {...a[3], alive: false}]},
  {name: 'hostile-hull', list: a => [{...a[1], team: 1 - a[0].team, r: 60, x: a[0].x + 90, y: a[0].y}]},
  {name: 'relative-motion', list: a => [{...a[1], x: a[0].x + 40, y: a[0].y + 10, vx: a[0].vx + 120, vy: a[0].vy - 60}]},
];
for (const special of specials) {
  const owner = {...actors[0], group: groups[0], alive: true, transit: null, warp: 0, r: 12, vx: 40, vy: 10};
  const list = special.list(actors);
  const all = [owner, ...list.map((body, i) => ({...body, id: 9000 + i}))];
  const specialTags = groupTags(all);
  for (const [small, fighter, tactical] of [[true, true, true], [true, false, true], [false, true, false], [true, true, false]]) {
    const pad = small ? 70 : 24;
    const expected = reference(owner, all, small, fighter, tactical, pad, 0.6, -0.8, 1);
    const actual = harness.neighbors(all, owner, all, specialTags,
      {pad, small, fighter, battle: true, tactical, imperium: true, goalX: 0.6, goalY: -0.8, goalDistance: 1});
    for (let k = 0; k < 8; k++) {
      assert.ok(Object.is(expected[k], actual[k]), `${special.name}[${k}] ${expected[k]} !== ${actual[k]}`);
    }
  }
}

// --------------------------------------------------- reference cross-check ---
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-rust-parity-'));
let referenceInstance = null;
try {
  const referenceWasm = path.join(temp, 'vf056.wasm');
  execFileSync(process.execPath, [require.resolve('assemblyscript/bin/asc.js'),
    path.join(root, 'tools/fixtures/vf056-steering-kernel.ts'),
    '--runtime', 'stub', '--optimize', '--noAssert', '--outFile', referenceWasm], {stdio: 'pipe'});
  // The reference imports the browser hypot under its own name and has no abort.
  referenceInstance = loadModule(referenceWasm, [['vf', 'hypot']]).instance;
} catch (error) {
  const reason = error.message.split('\n')[0];
  // The reference module is a pinned build-only dependency. The test manifest sets
  // VF_REQUIRE_KERNEL_REFERENCE=1 so a gate can never report green without the
  // contacts and motion cross-check; an ad-hoc local run may still fall back to the
  // steering oracle above and to the browser suite `regress_contact_packets`.
  if (process.env.VF_REQUIRE_KERNEL_REFERENCE === '1') throw Error(`kernel reference unavailable: ${reason}`);
  console.log(`reference cross-check skipped: ${reason}`);
}

// Contact record slots, as `ContactKernel` lays them out.
const C = {
  X: 0, Y: 8, VX: 16, VY: 24, R: 32, ID: 40, INVERSE_MASS: 48, ALIVE: 56, TRANSIT: 64,
  X0: 72, X1: 80, Y0: 88, Y1: 96, LOCAL_LIST: 112, LOCAL_COUNT: 120,
};
// Static circle slots: centre, radius, the cell range it overlaps, ordinal.
const S = {X: 0, Y: 8, R: 16, IX0: 24, IX1: 32, IY0: 40, IY1: 48, ORDINAL: 56};

// One arena, addressed the way the host addresses it: everything above the
// module's own reservation, output slots outside the record block.
const contactArena = (capacity, actorCount, staticCount) => {
  let at = RECORD_BASE + capacity * 128;
  const region = size => { const start = at; at += size; return start; };
  const layout = {
    capacity, actorCount, staticCount, base: RECORD_BASE,
    list: region(capacity * 4),
    nextN: region(capacity * 4),
    nextS: region(capacity * 4),
    gridN: region(capacity * 12),
    gridS: region(capacity * 12),
    statics: region(staticCount * 64),
    local: region(staticCount * 4),
    output: region(192),
    bytes: at,
  };
  return layout;
};

// Deterministic contact scenario: mixed hull sizes, a few arriving and dead
// bodies, and certified rectangles covering the world so the certified sweep is
// exercised rather than skipped.
const CONTACT = {capacity: 512, actors: 60, staticCount: 6, W: 4000, H: 4000, maxR: 120};

function seedContact(instance, layout, withStatics) {
  const pages = Math.ceil(layout.bytes / 65536);
  const memory = instance.exports.memory;
  if (pages > memory.buffer.byteLength / 65536) memory.grow(pages - memory.buffer.byteLength / 65536);
  // Both modules start from the same blank arena. The reference leaves `next`
  // entries untouched for actors it filters out, so any residue would show up as
  // a difference that has nothing to do with the kernels.
  new Uint8Array(memory.buffer, RECORD_BASE, layout.bytes - RECORD_BASE).fill(0);
  let state = 104729;
  const next = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const records = new Float64Array(memory.buffer, layout.base, layout.capacity * 16);
  for (let i = 0; i < layout.actorCount; i++) {
    const at = i * 16;
    records[at + C.X / 8] = 300 + next() * 3400;
    records[at + C.Y / 8] = 300 + next() * 3400;
    records[at + C.VX / 8] = (next() - .5) * 180;
    records[at + C.VY / 8] = (next() - .5) * 180;
    records[at + C.R / 8] = next() < .6 ? 5.5 + next() * 12 : 24 + next() * 90;
    records[at + C.ID / 8] = i + 1;
    records[at + C.INVERSE_MASS / 8] = 0.002 + next() * 0.05;
    records[at + C.ALIVE / 8] = next() < .94 ? 1 : 0;
    records[at + C.TRANSIT / 8] = next() < .05 ? 1 : 0;
    records[at + C.X0 / 8] = 0; records[at + C.X1 / 8] = CONTACT.W;
    records[at + C.Y0 / 8] = 0; records[at + C.Y1 / 8] = CONTACT.H;
    records[at + C.LOCAL_LIST / 8] = withStatics ? layout.local : 0;
    records[at + C.LOCAL_COUNT / 8] = withStatics ? layout.staticCount : 0;
  }
  const circles = new Float64Array(memory.buffer, layout.statics, layout.staticCount * 8);
  for (let j = 0; j < layout.staticCount; j++) {
    const x = 500 + next() * 3000, y = 500 + next() * 3000, r = 40 + next() * 120;
    circles[j * 8 + S.X / 8] = x;
    circles[j * 8 + S.Y / 8] = y;
    circles[j * 8 + S.R / 8] = r;
    circles[j * 8 + S.IX0 / 8] = Math.floor((x - r) / 360);
    circles[j * 8 + S.IX1 / 8] = Math.floor((x + r) / 360);
    circles[j * 8 + S.IY0 / 8] = Math.floor((y - r) / 360);
    circles[j * 8 + S.IY1 / 8] = Math.floor((y + r) / 360);
    circles[j * 8 + S.ORDINAL / 8] = j;
  }
  const indices = new Int32Array(memory.buffer, layout.list, layout.capacity);
  indices.fill(-1);
  for (let i = 0; i < layout.actorCount; i++) indices[i] = i;
  const local = new Int32Array(memory.buffer, layout.local, layout.staticCount);
  for (let j = 0; j < layout.staticCount; j++) local[j] = j;
}

let contactComparisons = 0, motionComparisons = 0, pathologicalComparisons = 0;
if (referenceInstance) {
  // A fresh instance of the Rust module: the steering walk above wrote its own
  // records through the same absolute addresses the contact arena uses.
  const rust = loadModule(wasmFile, [['env', 'abort'], ['vf', 'exactHypot']]).instance;
  // Compare every slot the stage can write: the resumable header, the actor
  // records, and the grid/next tables that carry candidate order.
  const views = target => {
    const memory = target.exports.memory;
    const layout = contactArena(CONTACT.capacity, CONTACT.actors, CONTACT.staticCount);
    const pages = Math.ceil(layout.bytes / 65536);
    if (pages > memory.buffer.byteLength / 65536) memory.grow(pages - memory.buffer.byteLength / 65536);
    return {target, layout,
      header: new Float64Array(memory.buffer, layout.output, 24),
      records: new Float64Array(memory.buffer, layout.base, CONTACT.capacity * 16),
      nextN: new Int32Array(memory.buffer, layout.nextN, CONTACT.capacity),
      nextS: new Int32Array(memory.buffer, layout.nextS, CONTACT.capacity),
      gridN: new Int32Array(memory.buffer, layout.gridN, CONTACT.capacity * 3),
      gridS: new Int32Array(memory.buffer, layout.gridS, CONTACT.capacity * 3)};
  };
  const compare = (left, right, label) => {
    const spans = [
      [left.header, right.header, 'header'], [left.records, right.records, 'record'],
      [left.nextN, right.nextN, 'nextN'], [left.nextS, right.nextS, 'nextS'],
      [left.gridN, right.gridN, 'gridN'], [left.gridS, right.gridS, 'gridS'],
    ];
    for (const [a, b, name] of spans) {
      const limit = name === 'record' ? CONTACT.actors * 16 : a.length;
      for (let i = 0; i < limit; i++) {
        assert.ok(Object.is(a[i], b[i]), `${label}: ${name}[${i}] ${a[i]} !== ${b[i]}`);
        contactComparisons++;
      }
    }
  };

  for (const withStatics of [false, true]) {
    const left = views(rust), right = views(referenceInstance);
    seedContact(rust, left.layout, withStatics);
    seedContact(referenceInstance, right.layout, withStatics);
    // The resumable stage: identical inputs, compared after every step, until it
    // reports completion or hands a blocked pair back to the host.
    let steps = 0, done = false, blocked = false;
    do {
      for (const [side, other] of [[left, 'rust'], [right, 'reference']]) {
        side.target.exports.contacts(side.layout.base, side.layout.list, CONTACT.actors,
          side.layout.nextN, side.layout.nextS, side.layout.gridN, side.layout.gridS, side.layout.capacity,
          CONTACT.W, CONTACT.H, CONTACT.maxR, side.layout.output, steps === 0 ? 0 : 1, side.layout.statics);
      }
      compare(left, right, `contacts(statics=${withStatics}) step ${steps}`);
      done = Object.is(left.header[11], 1);
      blocked = !done && (left.header[9] !== 0 || left.header[10] !== 0);
      steps++;
    } while (!done && !blocked && steps < 400);
    assert.ok(done || blocked, `contacts(statics=${withStatics}) never terminated in ${steps} steps`);

    // The atomic motion primitive, one actor at a time so both modules start from
    // the same record, including the circle collision path.
    for (let actor = 0; actor < 12; actor++) {
      const vectors = [[180.0, -95.5], [-320.25, 44.125], [0.0, 0.0]];
      for (const [dx, dy] of vectors) {
        seedContact(rust, left.layout, withStatics);
        seedContact(referenceInstance, right.layout, withStatics);
        const record = RECORD_BASE + actor * 128;
        const results = [rust, referenceInstance].map(target => target.exports.motion(
          record, dx, dy, CONTACT.W, CONTACT.H, left.layout.statics));
        assert.ok(Object.is(results[0], results[1]), `motion(statics=${withStatics}) actor ${actor} (${dx},${dy}) ${results[0]} !== ${results[1]}`);
        motionComparisons++;
        const movedLeft = new Float64Array(rust.exports.memory.buffer, record, 16);
        const movedRight = new Float64Array(referenceInstance.exports.memory.buffer, record, 16);
        for (let i = 0; i < 16; i++) {
          assert.ok(Object.is(movedLeft[i], movedRight[i]), `motion(statics=${withStatics}) actor ${actor} (${dx},${dy}) slot ${i} ${movedLeft[i]} !== ${movedRight[i]}`);
          motionComparisons++;
        }
      }
    }
  }

  // Pathological steering values, compared module to module. The random walk and
  // the host bridge above both keep positions finite, so this is where the
  // arithmetic the port reproduces is proved on values a battle never produces
  // but a degenerate record can: NaN propagating through `Math.max`/`Math.min`
  // (the wasm `f64.max`/`f64.min` reductions the reference relies on, which the
  // port has to spell out because stable Rust cannot emit them), signed zeros
  // resolving to the same `+0`/`-0`, infinite and zero goal distances reaching the
  // `close > 1` division, and every comparison against a NaN flag. The reference
  // module is the ground truth here — it is the artifact every previous release
  // shipped, and its own arithmetic is held to the same oracle by
  // `tools/regress_steering_kernel.mjs`.
  const STEER_CAPACITY = 8;
  const steeringArena = target => {
    const memory = target.exports.memory;
    const pages = Math.ceil((RECORD_BASE + STEER_CAPACITY * 128 + STEER_CAPACITY * 4) / 65536);
    if (pages > memory.buffer.byteLength / 65536) memory.grow(pages - memory.buffer.byteLength / 65536);
    return {
      records: new Float64Array(memory.buffer, RECORD_BASE, STEER_CAPACITY * 16),
      indices: new Uint32Array(memory.buffer, RECORD_BASE + STEER_CAPACITY * 128, STEER_CAPACITY),
      output: new Float64Array(memory.buffer, OUTPUT, 8),
    };
  };
  // One record in the layout `SteeringKernel.write` produces, then whatever
  // pathological slots the case names. Slots: x y vx vy r prev*4 group system
  // team alive transit warp.
  const steerRecord = (x, y, r, extra = {}) => {
    const record = new Array(16).fill(0);
    Object.assign(record, {0: x, 1: y, 2: 40, 3: 10, 4: r, 5: x, 6: y, 7: 40, 8: 10, 9: 1, 12: 1}, extra);
    return record;
  };
  const steerCases = [
    {name: 'nan-candidate-radius', owner: [0, 0, 12, {}], bodies: [[30, 10, NaN, {}]], goal: [0.6, -0.8, 1]},
    {name: 'nan-owner-radius', owner: [0, 0, NaN, {}], bodies: [[30, 10, 20, {}]], goal: [0.6, -0.8, 1]},
    {name: 'nan-candidate-position', owner: [0, 0, 12, {}], bodies: [[NaN, 10, 20, {}]], goal: [0.6, -0.8, 1]},
    {name: 'nan-relative-velocity', owner: [0, 0, 12, {}], bodies: [[30, 10, 20, {2: NaN, 3: NaN}]], goal: [0.6, -0.8, 1]},
    {name: 'signed-zero-velocity', owner: [0, 0, 12, {2: -0, 3: -0}], bodies: [[30, 10, 20, {2: -0, 3: -0}]], goal: [-0, -0, 1]},
    {name: 'coincident-zero-radius', owner: [0, 0, 0, {}], bodies: [[0, 0, 0, {}]], goal: [0.6, -0.8, 1]},
    {name: 'negative-radii', owner: [0, 0, -5, {}], bodies: [[20, 0, -30, {}]], goal: [0.6, -0.8, 1]},
    {name: 'infinite-goal-distance', owner: [0, 0, 12, {}], bodies: [[0.4, 0.2, 20, {2: 200, 3: -90}]], goal: [0.6, -0.8, Infinity]},
    {name: 'zero-goal-distance', owner: [0, 0, 12, {}], bodies: [[0.4, 0.2, 20, {2: 200, 3: -90}]], goal: [0.6, -0.8, 0]},
    {name: 'nan-life-flags', owner: [0, 0, 12, {}], bodies: [[30, 10, 20, {12: NaN, 13: NaN, 14: NaN}]], goal: [0.6, -0.8, 1]},
    {name: 'infinite-position', owner: [0, 0, 12, {}], bodies: [[Infinity, -Infinity, 60, {}]], goal: [0.6, -0.8, 1]},
    // 2^52: the largest integer where consecutive representable steps still change
    // a squared distance, i.e. the far edge of the kernel's precision.
    {name: 'units-in-the-last-place', owner: [4503599627370496, 4503599627370496, 12, {}],
      bodies: [[4503599627370497, 4503599627370496, 60, {}]], goal: [0.6, -0.8, 1]},
  ];
  const steerFlags = [[true, true, true, false], [false, true, false, true], [true, false, true, true]];
  for (const testCase of steerCases) {
    for (const [small, fighter, tactical, imperium] of steerFlags) {
      const [goalX, goalY, goalDistance] = testCase.goal;
      const bodies = [steerRecord(...testCase.owner), ...testCase.bodies.map(body => steerRecord(...body))];
      const outputs = [rust, referenceInstance].map(target => {
        const arena = steeringArena(target);
        arena.records.fill(0);
        bodies.forEach((record, index) => arena.records.set(record, index * 16));
        arena.indices.set(bodies.map((_, index) => index));
        target.exports.neighbors(RECORD_BASE, RECORD_BASE + STEER_CAPACITY * 128, bodies.length, 0,
          small ? 70 : 24, small ? 1 : 0, fighter ? 1 : 0, 1, tactical ? 1 : 0, imperium ? 1 : 0,
          goalX, goalY, goalDistance, OUTPUT);
        return arena.output;
      });
      for (let slot = 0; slot < 8; slot++)
        assert.ok(Object.is(outputs[0][slot], outputs[1][slot]),
          `${testCase.name} flags ${small}${fighter}${tactical}${imperium} slot ${slot}: ${outputs[0][slot]} !== ${outputs[1][slot]}`);
      pathologicalComparisons += 8;
    }
  }
  assert.equal(pathologicalComparisons, steerCases.length * steerFlags.length * 8,
    'pathological steering cases did not all run');
}

const result = {
  wasmBytes: bytes.length,
  kernelAbi: instance.exports.vf_kernel_abi(),
  reservedBelow: instance.exports.vf_reserved_below(),
  steeringComparisons: comparisons * 8,
  specialCases: specials.length * 4,
  contactComparisons,
  motionComparisons,
  pathologicalComparisons,
};
assert.ok(result.reservedBelow <= OUTPUT, `module reserves ${result.reservedBelow} bytes, overlapping the host arena at ${OUTPUT}`);
console.log(JSON.stringify(result));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(result, null, 2) + '\n');
}
