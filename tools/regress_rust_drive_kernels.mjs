// Bit-exact parity gate for the Rust component-drive kernels (part health,
// doctrine outputs, mass geometry, the drive build and its per-tick solve).
//
// The shipped module `modular/js/10-component-core.js` carries both the
// JavaScript reference bodies and the embedded Rust WebAssembly. This gate
// drives the same exported API twice — once with the kernel bridge active and
// once with `setEngine('js')` forcing the reference — and compares every
// produced value with `Object.is`, including signed zero, NaN, thrown
// messages, axis-object field meanings and throttle mutation order. No
// tolerance is used anywhere.
//
// The catalog, blueprints and the blueprint grammar stay JavaScript (the
// bridge packs only numeric facts read out of them), so this gate covers the
// five wrapped entry points and nothing else: `health`, `outputs`,
// `massGeometry`, `propulsion` and `solvePropulsion`.
//
// Models are built inside each engine's run (plain hand-made models and fresh
// compiles), so the `massGeometry` WeakMap caches cannot hand one engine's
// answer to the other, and a pass cannot be won by comparing a cache to
// itself. The final counters are part of the gate: `calls > 0` proves the
// kernel actually answered, and `fallbacks === 0` proves no comparison passed
// because the bridge declined to run.
//
// Usage: node tools/regress_rust_drive_kernels.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {evidencePath} from './evidence.mjs';

const require = createRequire(import.meta.url);
const C = require('../modular/js/10-component-core.js');
const assets = require('../modular/js/07-v2-assets.js');
assert.equal(C.kernels().engine, 'rust-wasm',
  'the drive kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first)');

// A deterministic LCG; the same generator style as the other kernel gates.
let randomSeed = 73319;
const random = () => ((randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 4294967296);

// Runs `body` once per engine and hands back both results. Anything the body
// throws is captured as {error: message} so throws compare too.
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
function sameValue(a, b, label) {
  assert.ok(Object.is(a, b), `${label}: ${a} !== ${b}`);
}
function sameArray(a, b, label) {
  assert.equal(a.length, b.length, `${label}: length ${a.length} !== ${b.length}`);
  for (let i = 0; i < a.length; i++) sameValue(a[i], b[i], `${label}[${i}]`);
}
// Structural comparison under Object.is, so 0/-0 and NaN never collapse.
function deepSame(a, b, label) {
  if (typeof a === 'number' || typeof b === 'number') return sameValue(a, b, label);
  if (Array.isArray(a) || Array.isArray(b)) {
    assert.ok(Array.isArray(a) && Array.isArray(b), `${label}: array shape`);
    assert.equal(a.length, b.length, `${label}: length ${a.length} !== ${b.length}`);
    a.forEach((v, i) => deepSame(v, b[i], `${label}[${i}]`));
    return;
  }
  if (a && b && typeof a === 'object') {
    assert.deepEqual(Object.keys(a), Object.keys(b), `${label}: keys`);
    for (const k of Object.keys(a)) deepSame(a[k], b[k], `${label}.${k}`);
    return;
  }
  assert.strictEqual(a, b, `${label}: ${a} !== ${b}`);
}
const results = {healthChecks: 0, outputChecks: 0, geometryChecks: 0, driveBuilds: 0,
  axisValues: 0, solves: 0, throttleValues: 0, throws: 0};

// A model shaped exactly like `compile`'s output (Int16Array partAt, Uint8
// mat/hp, Float64Array componentDensity) but built to order, including the
// hostile variants a compiled blueprint could never contain.
const KINDS = Object.keys(C.catalog);
function makeParts(n, spec) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const kind = spec && spec.kinds ? spec.kinds[i % spec.kinds.length]
      : KINDS[Math.floor(random() * KINDS.length)];
    const rotation = spec && spec.rotations ? spec.rotations[i % spec.rotations.length]
      : Math.floor(random() * 4);
    parts.push({kind, x: Math.floor(random() * 12), y: Math.floor(random() * 12), rotation});
  }
  return parts;
}
function makeModel(seed, spec = {}) {
  randomSeed = seed >>> 0 || 1;
  const nx = spec.nx ?? 1 + Math.floor(random() * 14), ny = spec.ny ?? 1 + Math.floor(random() * 14);
  const nz = spec.nz ?? 1 + Math.floor(random() * 3), plane = nx * ny;
  const parts = makeParts(spec.parts ?? 1 + Math.floor(random() * 12), spec);
  const partAt = Int16Array.from({length: plane}, () => (random() < 0.15 ? -1 : Math.floor(random() * parts.length)));
  const mat = Uint8Array.from({length: plane * nz}, () => (random() < 0.2 ? 0 : 1 + Math.floor(random() * 8)));
  const hp = Uint8Array.from({length: plane * nz}, () => Math.floor(random() * 256));
  const componentDensity = Float64Array.from({length: plane * nz}, () => random() * 3);
  const cs = 0.25 + random() * 5;
  return {blueprint: {parts, shipClass: 'frigate', id: `gate-${seed}`}, nx, ny, nz, plane, cs,
    mat, hp, partAt, componentDensity};
}
function makeHealths(n, spec) {
  const hostile = [NaN, -0, 0, 0.25, 0.24999999999999997, -1, Infinity, -Infinity, 1e308, 1];
  return Array.from({length: n}, (_, i) =>
    spec && spec.hostile ? hostile[i % hostile.length] : random());
}

// ------------------------------------------------------------------- health --
{
  for (let sample = 0; sample < 120; sample++) {
    const seed = 1000 + sample;
    const {wasm, reference} = both(() => {
      const model = makeModel(seed);
      const volumes = [
        undefined, // default volume = model
        model,
        {mat: model.mat, hp: Uint8Array.from(model.hp, v => (v >> 1) & 0xff)},
        {mat: model.mat.subarray(0, model.mat.length - 5), hp: model.hp},
        {mat: model.mat, hp: model.hp.subarray(0, model.hp.length - 7)},
        {mat: new Uint8Array(model.mat.length), hp: model.hp},
        {mat: new Uint8Array(), hp: new Uint8Array()},
      ];
      return volumes.map(v => Array.from(v === undefined ? C.health(model) : C.health(model, v)));
    });
    deepSame(wasm, reference, `health sample ${seed}`);
    results.healthChecks += reference.value.reduce((n, a) => n + a.length, 0);
  }
  // A part whose catalog entry is missing throws the reference's own error
  // when it has cells, and computes when it has none — both engines.
  for (const withCell of [true, false]) {
    const {wasm, reference} = both(() => {
      const model = makeModel(555, {parts: 3, kinds: ['notAKind', 'frame', 'reactor']});
      model.partAt = Int16Array.from({length: model.plane}, (_, i) => (withCell && i === 0 ? 0 : 1));
      return Array.from(C.health(model));
    });
    deepSame(wasm, reference, `health unknown kind, cell=${withCell}`);
    if (reference.error) results.throws++;
  }
}

// ------------------------------------------------------------------ outputs --
{
  const kinds = ['thruster', 'maneuver', 'shield', 'bridge', 'reactor', 'hangar', 'ammo', 'warp',
    'sensor', 'crew', 'battery', 'cooler', 'repair', 'frame', 'cannon', 'laser'];
  for (let sample = 0; sample < 160; sample++) {
    const seed = 2000 + sample;
    const {wasm, reference} = both(() => {
      const model = makeModel(seed, {kinds});
      const bp = model.blueprint, n = bp.parts.length;
      const runs = [];
      runs.push({...C.outputs(bp)}); // default all-one healths
      runs.push({...C.outputs(bp, makeHealths(n))});
      runs.push({...C.outputs(bp, makeHealths(n, {hostile: true}))});
      runs.push({...C.outputs(bp, makeHealths(Math.max(0, n - 3)))}); // short -> undefined tail
      runs.push({...C.outputs(bp, makeHealths(n + 3))}); // extra entries are unread
      return runs;
    });
    deepSame(wasm, reference, `outputs sample ${seed}`);
    results.outputChecks += reference.value.length * 17;
  }
  // Weapon kinds fold into weaponsAlive, rotation is strictly === 0, and a
  // part the catalog has never heard of throws identically.
  {
    const {wasm, reference} = both(() => {
      const bp = {parts: [
        {kind: 'thruster', x: 0, y: 0, rotation: 0}, {kind: 'thruster', x: 1, y: 0, rotation: 1},
        {kind: 'thruster', x: 2, y: 0, rotation: -0}, {kind: 'thruster', x: 3, y: 0, rotation: 0.5},
        {kind: 'thruster', x: 4, y: 0, rotation: NaN},
        {kind: 'cannon', x: 5, y: 0, rotation: 0}, {kind: 'lens', x: 6, y: 0, rotation: 0},
      ]};
      return {...C.outputs(bp)};
    });
    deepSame(wasm, reference, 'outputs rotation and weapon rules');
    results.outputChecks += 17;
  }
  {
    const {wasm, reference} = both(() => C.outputs({parts: [{kind: 'notAKind', x: 0, y: 0, rotation: 0}]}));
    assert.equal(wasm.error, reference.error, 'unknown catalog kinds must throw the identical message');
    assert.ok(reference.error, 'the reference is expected to throw here');
    results.throws++;
  }
  // Health vectors holding host objects stay on the untouched reference in
  // the wasm engine (JS coercion rules are not reproduced in the kernel) and
  // therefore agree trivially; this pins that the agreement holds.
  {
    const {wasm, reference} = both(() => {
      const bp = {parts: [{kind: 'shield', x: 0, y: 0, rotation: 0}, {kind: 'crew', x: 1, y: 0, rotation: 0}]};
      return {...C.outputs(bp, ['x', {valueOf: () => 0.5}])};
    });
    deepSame(wasm, reference, 'outputs with coercible healths');
    results.outputChecks += 17;
  }
}

// ----------------------------------------------------------- mass geometry ---
{
  for (let sample = 0; sample < 120; sample++) {
    const seed = 3000 + sample;
    const {wasm, reference} = both(() => {
      const model = makeModel(seed);
      const g = C.massGeometry(model);
      return [g.mass, g.cx, g.cy, g.polar];
    });
    deepSame(wasm, reference, `massGeometry sample ${seed}`);
    results.geometryChecks += 4;
  }
  // An empty volume divides by zero exactly as the reference does (NaN cx),
  // and the WeakMap cache must not hand one engine's object to the other.
  const {wasm, reference} = both(() => {
    const model = makeModel(4242, {parts: 1});
    model.mat = new Uint8Array(model.mat.length);
    const g1 = C.massGeometry(model), g2 = C.massGeometry(model);
    return [[g1.mass, g1.cx, g1.cy, g1.polar], Object.is(g1, g2)];
  });
  deepSame(wasm, reference, 'massGeometry of an empty volume caches');
  results.geometryChecks += 4;
}

// ------------------------------------------------------------- drive build ---
function snapshotDrive(d) {
  return {
    forceScale: d.forceScale, torqueScale: d.torqueScale, inverse: [...d.inverse],
    cx: d.cx, cy: d.cy, axes: d.axes.length,
    fields: d.axes.map(a => [a.part, a.x, a.y, a.torque, a.a, a.b, a.c, a.positive]),
    throttles: Array.from(d.throttles),
  };
}
function sameResult(r) {
  return {x: r.x, y: r.y, torque: r.torque, effort: r.effort};
}
{
  const rotations = [0, 1, 2, 3, -0, 0.5, -1, 4, NaN, Infinity];
  const driveKinds = ['thruster', 'maneuver', 'reactor', 'bridge', 'frame', 'cannon'];
  for (let sample = 0; sample < 140; sample++) {
    const seed = 4000 + sample;
    const {wasm, reference} = both(() => {
      const spec = sample % 3 === 1 ? {kinds: driveKinds, rotations} : {kinds: driveKinds};
      const model = makeModel(seed, spec);
      const n = model.blueprint.parts.length;
      const g = C.massGeometry(model);
      const healthSets = [makeHealths(n), makeHealths(n, {hostile: true}), model.blueprint.parts.map(() => 1)];
      const optionSets = [
        {mass: 100, acceleration: 10, turn: 1},
        {mass: 0, acceleration: 10, turn: 1},
        {mass: NaN, acceleration: 0, turn: 0},
        {mass: g.mass || 1, acceleration: 4, turn: 0.5, cx: g.cx, cy: g.cy},
        {mass: g.mass || 1, acceleration: 4, turn: 0.5, cx: NaN, cy: -0},
        {mass: 1e308, acceleration: 1e308, turn: 1e-308},
      ];
      const out = [];
      for (const healths of healthSets) for (const options of optionSets) {
        const d = C.propulsion(model, healths, options);
        out.push(snapshotDrive(d));
        for (const [x, y, t, power] of [[80, 5, 20, 1], [0, 0, 0, undefined], [-100, 50, -15, 0.5],
          [NaN, 1, 1, 1], [1e308, -1e308, 1e308, 1], [1, 2, 3, 0], [1, 2, 3, -1]]) {
          const r = C.solvePropulsion(d, x, y, t, power);
          out.push([sameResult(r), Array.from(d.throttles)]);
        }
      }
      return out;
    });
    deepSame(wasm, reference, `drive sample ${seed}`);
    for (const entry of reference.value) {
      if (entry && entry.fields) { results.driveBuilds++; results.axisValues += entry.fields.length * 8; }
      else if (Array.isArray(entry)) { results.solves++; results.throttleValues += entry[1].length; }
    }
  }
}

// --------------------------------------------------- realistic preset hulls --
// Compiled blueprint, real catalog rows, real geometry: the exact object
// shapes `03-main.js` feeds these functions, rebuilt inside each engine run.
{
  const factions = ['aegis', 'martian', 'helios', 'nomad', 'imperium', 'synod'];
  const classes = ['fighter', 'bomber', 'frigate', 'destroyer', 'cruiser', 'battleship'];
  for (const faction of factions) for (const shipClass of classes) {
    const {wasm, reference} = both(() => {
      const model = C.compile(C.preset(faction, shipClass, assets), {team: 1, radius: 14});
      const healths = Array.from(C.health(model), (v, i) => (i % 4 === 0 ? v * 0.5 : v));
      const g = C.massGeometry(model);
      const snapshot = {
        health: Array.from(C.health(model)),
        damaged: Array.from(C.health(model, {mat: model.mat, hp: Uint8Array.from(model.hp, v => v >> 1)})),
        outputs: {...C.outputs(model.blueprint, healths)},
        geometry: [g.mass, g.cx, g.cy, g.polar],
      };
      const d = C.propulsion(model, healths, {mass: g.mass || 1, acceleration: 10, turn: 1, cx: g.cx, cy: g.cy});
      snapshot.drive = snapshotDrive(d);
      snapshot.solves = [[80, 5, 20, 1], [0, -60, -30, 0.5], [NaN, 0, 0, 1]].map(([x, y, t, p]) =>
        [sameResult(C.solvePropulsion(d, x, y, t, p)), Array.from(d.throttles)]);
      return snapshot;
    });
    deepSame(wasm, reference, `preset ${faction}/${shipClass}`);
    assert.ok(!reference.error, `preset ${faction}/${shipClass} must not throw: ${reference.error}`);
    results.healthChecks += reference.value.health.length * 2;
    results.outputChecks += 17;
    results.geometryChecks += 4;
    results.axisValues += reference.value.drive.fields.length * 8;
    results.solves += 3;
    results.throttleValues += reference.value.solves.reduce((n, s) => n + s[1].length, 0);
  }
}

// -------------------------------------------------- pinned-engine sequence ---
// Every section above flips engines between runs, which rebuilds the module
// and flushes the memory-view cache. A stale-view defect (a byte gather of
// one arena span served to a Float64 gather of the same span — the shape of
// a real past bridge bug) can hide from that. This pass keeps the engine
// pinned for a full mixed interleaving — health over Uint8 spans, geometry
// over Float64 density spans, outputs packs, drive builds and solves, all on
// the same regions with three different sizes — and only then runs the
// identical interleaving on the reference.
{
  const runSequence = () => {
    const outcomes = [];
    for (const round of [0, 1, 2]) {
      const small = makeModel(700 + round, {nx: 3, ny: 4, nz: 1, parts: 2, kinds: ['thruster', 'maneuver']});
      const big = makeModel(800 + round, {nx: 12, ny: 12, nz: 3, parts: 8, kinds: ['thruster', 'maneuver', 'reactor', 'cannon']});
      const odd = makeModel(900 + round, {nx: 5, ny: 5, nz: 2, parts: 4, kinds: ['maneuver', 'shield', 'crew']});
      outcomes.push(Array.from(C.health(small)));
      const g = C.massGeometry(big);
      outcomes.push([g.mass, g.cx, g.cy, g.polar]);
      outcomes.push({...C.outputs(odd.blueprint, makeHealths(odd.blueprint.parts.length, {hostile: true}))});
      outcomes.push(Array.from(C.health(big, {mat: big.mat, hp: big.hp.subarray(0, big.hp.length - 4)})));
      const d = C.propulsion(big, makeHealths(big.blueprint.parts.length), {mass: 100, acceleration: 10, turn: 1});
      outcomes.push(snapshotDrive(d).fields);
      outcomes.push([sameResult(C.solvePropulsion(d, 80, 5, 20, 1)), Array.from(d.throttles)]);
      outcomes.push({...C.outputs(big.blueprint)});
      const g2 = C.massGeometry(small);
      outcomes.push([g2.mass, g2.cx, g2.cy, g2.polar]);
      outcomes.push([sameResult(C.solvePropulsion(d, -40, -40, 10, 0.25)), Array.from(d.throttles)]);
      outcomes.push(Array.from(C.health(odd)));
    }
    return outcomes;
  };
  const fallbacksBefore = C.kernels().fallbacks;
  C.setEngine('wasm');
  const wasm = runSequence();
  C.setEngine('js');
  const reference = runSequence();
  C.setEngine('wasm');
  deepSame(wasm, reference, 'a pinned-engine mixed sequence diverged from the reference');
  assert.equal(C.kernels().fallbacks, fallbacksBefore, 'the pinned wasm pass may not fall back');
  results.sequenceChecks = wasm.length;
}

// ------------------------------------------------------------- gate counters --
const status = C.kernels();
assert.ok(status.calls > 2000, `the kernel must have answered for real, saw ${status.calls} calls`);
assert.equal(status.fallbacks, 0, `no comparison may pass by silently falling back, saw ${status.fallbacks} fallbacks`);
assert.equal(status.engine, 'rust-wasm');
assert.equal(status.reason, '');

const result = {
  wasmBytes: null, // filled below from the embed markers
  kernelAbi: status.abi,
  arenaBytes: status.arenaBytes,
  ...results,
};
{
  const source = fs.readFileSync(new URL('../modular/js/10-component-core.js', import.meta.url), 'utf8');
  const embed = /\/\/ BEGIN GENERATED DRIVE WASM[\s\S]*?const DRIVE_WASM=new Uint8Array\(\[([\d,]+)\]\)[\s\S]*?\/\/ END GENERATED DRIVE WASM/.exec(source);
  assert.ok(embed, 'the drive embed was not found to hash');
  const bytes = Uint8Array.from(embed[1].split(',').map(Number));
  assert.ok(bytes.length > 1000 && bytes[0] === 0 && bytes[1] === 97, 'the drive embed does not look like a wasm module');
  result.wasmBytes = bytes.length;
  result.wasmSHA256 = crypto.createHash('sha256').update(bytes).digest('hex');
}
console.log(JSON.stringify(result));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(result, null, 2) + '\n');
}
