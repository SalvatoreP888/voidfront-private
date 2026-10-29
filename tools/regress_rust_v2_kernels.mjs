// Bit-exact parity gate for the Rust V2 kernels (voxel topology, target
// leading, fighter turn step, compact byte/base64 codecs).
//
// The shipped module `modular/js/06-v2-core.js` carries both the JavaScript
// reference bodies and the embedded Rust WebAssembly. This gate drives the
// same exported API twice — once with the kernel bridge active and once with
// `setEngine('js')` forcing the reference — and compares every produced value
// with `Object.is`, including signed zero, NaN, thrown messages and pilot
// mutation order. No tolerance is used anywhere.
//
// The functions that cannot execute inside WebAssembly (gridNear, forkHull,
// writableMaterial, readBounded, compressionWorker, memoryOf) are host-object
// code and are not wrapped; they are unchanged original JavaScript.
//
// The final counters are part of the gate: `calls > 0` proves the kernel
// actually answered, and `fallbacks === 0` proves no comparison quietly
// passed because the bridge declined to run.
//
// Usage: node tools/regress_rust_v2_kernels.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {evidencePath} from './evidence.mjs';

const require = createRequire(import.meta.url);
const core = require('../modular/js/06-v2-core.js');
assert.equal(core.kernels().engine, 'rust-wasm',
  'the V2 kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first)');

// A deterministic LCG; the same generator style as tools/regress_v2_core.cjs.
let randomSeed = 49174;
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
  core.setEngine('wasm');
  const wasm = run();
  core.setEngine('js');
  const reference = run();
  core.setEngine('wasm');
  return {wasm, reference};
}
function sameValue(a, b, label) {
  assert.ok(Object.is(a, b) || (typeof a === 'number' && Number.isNaN(a) && Number.isNaN(b)),
    `${label}: ${a} !== ${b}`);
}
function sameArray(a, b, label) {
  assert.equal(a.length, b.length, `${label}: length ${a.length} !== ${b.length}`);
  for (let i = 0; i < a.length; i++) sameValue(a[i], b[i], `${label}[${i}]`);
}
const results = {groups: 0, cells: 0, intercepts: 0, fighterSteps: 0, encodes: 0, decodes: 0, throws: 0};

// ---------------------------------------------------------------- components --
for (let sample = 0; sample < 600; sample++) {
  const nx = 1 + Math.floor(random() * 15), ny = 1 + Math.floor(random() * 12), nz = 1 + Math.floor(random() * 8);
  const mat = Uint8Array.from({length: nx * ny * nz}, () => (random() < 0.55 ? 1 : 0));
  const {wasm, reference} = both(() => core.components(mat, nx, ny, nz));
  assert.deepEqual(wasm, reference, `random volume ${nx}x${ny}x${nz} sample ${sample}`);
  for (const group of wasm.value) results.cells += group.length;
  results.groups++;
}
// Deliberate shapes: all solid, all empty, single cells, islands, thin slabs.
const shapes = [
  [Uint8Array.from([1]), 1, 1, 1],
  [Uint8Array.from([0]), 1, 1, 1],
  [Uint8Array.from([1, 0, 0, 1]), 2, 2, 1],
  [new Uint8Array(4 * 3 * 2).fill(7), 4, 3, 2],
  [new Uint8Array(4 * 3 * 2), 4, 3, 2],
  [Uint8Array.from([1, 0, 1, 0, 1, 0, 1, 0]), 2, 2, 2],
  [new Uint8Array(97).fill(1), 97, 1, 1],
  [Uint8Array.from({length: 64}, (_, i) => (i % 9 === 0 ? 3 : 0)), 4, 4, 4],
];
for (const [mat, nx, ny, nz] of shapes) {
  const {wasm, reference} = both(() => core.components(mat, nx, ny, nz));
  assert.deepEqual(wasm, reference, `shape ${nx}x${ny}x${nz}`);
  results.groups++;
}
// Dimension mismatch keeps the reference's own error, both engines.
{
  const {wasm, reference} = both(() => core.components(new Uint8Array(7), 2, 2, 2));
  assert.equal(wasm.error, 'Invalid hull volume dimensions.');
  assert.equal(reference.error, wasm.error);
  results.throws++;
}

// -------------------------------------------------------------- interceptTime --
const interceptCases = [
  [100, 0, 0, 0, 200], [100, 0, 50, 0, 200], [0, 0, 0, 0, 200], [0, 0, 0, 0, 0],
  [NaN, 0, 0, 0, 200], [100, 0, NaN, 0, 200], [100, 0, 0, 0, NaN], [Infinity, 0, 0, 0, 200],
  [-Infinity, Infinity, 0, 0, 200], [100, 0, 0, 0, Infinity], [100, 0, 0, 0, -200],
  [-0, -0, -0, -0, -0], [1e300, 1e300, 1e300, 1e300, 1e-300], [-2400, -900, 33, -21, 0.5],
];
for (let i = 0; i < 2000; i++)
  interceptCases.push([(random() - 0.5) * 4800, (random() - 0.5) * 2400, (random() - 0.5) * 800, (random() - 0.5) * 800, random() * 400]);
for (const args of interceptCases) {
  const {wasm, reference} = both(() => core.interceptTime(...args));
  if (wasm.error !== undefined || reference.error !== undefined) {
    assert.equal(wasm.error, reference.error, `interceptTime(${args}) throw`);
    results.throws++;
  } else {
    sameValue(wasm.value, reference.value, `interceptTime(${args})`);
    results.intercepts++;
  }
}

// ------------------------------------------------------------- fighterVelocity --
// Sequences matter: the pilot record carries bearing/turn state into the next
// call. Each engine runs the identical step stream on its own pilot, one full
// pass per engine, so switching happens once per sample instead of per step.
const fighterStreams = [];
for (let sample = 0; sample < 250; sample++) {
  const interval = 0.05, turn = 3 + random() * 6;
  const emergency = sample % 7 === 0;
  const vx = (random() - 0.5) * 600, vy = (random() - 0.5) * 600;
  const pilot = {flightBearing: (random() - 0.5) * 6, turnSign: [0, 1, -1][Math.floor(random() * 3)], turnUntil: random() * 3};
  const steps = [];
  for (let step = 0; step < 40; step++) {
    const now = step / 60 + sample * 13.7;
    const jolt = step % 11 === 0 ? 300 * (random() - 0.5) : 0;
    steps.push([vx + jolt, vy, now, interval, turn, emergency && step % 3 === 0]);
  }
  fighterStreams.push({pilot, steps});
}
const fighterPasses = fighterStreams.map(stream => {
  const outcomes = [];
  const run = () => {
    const pilot = {...stream.pilot};
    for (const [vx, vy, now, interval, turn, emergency] of stream.steps) {
      const v = core.fighterVelocity({}, pilot, vx, vy, now, interval, turn, emergency);
      outcomes.push([v.vx, v.vy, pilot.flightBearing, pilot.turnSign, pilot.turnUntil]);
    }
  };
  core.setEngine('wasm');
  run();
  const wasm = outcomes.slice();
  outcomes.length = 0;
  core.setEngine('js');
  run();
  core.setEngine('wasm');
  return {wasm, reference: outcomes};
});
for (const {stream, wasm, reference} of fighterStreams.map((stream, i) => ({stream, ...fighterPasses[i]}))) {
  assert.equal(wasm.length, reference.length);
  for (let step = 0; step < wasm.length; step++) {
    const [wv, rv] = [wasm[step], reference[step]];
    for (let slot = 0; slot < 5; slot++)
      sameValue(wv[slot], rv[slot], `fighter ${stream.steps.length}-step stream, step ${step}, slot ${slot}`);
    results.fighterSteps++;
  }
}
// Hostile pilot state: non-finite bearing takes the homing branch; NaN turn
// state must route identically (JS NaN is truthy; wasm comparisons are false).
for (const pilotState of [
  {flightBearing: NaN, turnSign: 0, turnUntil: 0},
  {flightBearing: Infinity, turnSign: 1, turnUntil: NaN},
  {flightBearing: 0, turnSign: NaN, turnUntil: NaN},
  {flightBearing: 0, turnSign: -0, turnUntil: 0},
]) {
  const wasmPilot = {...pilotState}, referencePilot = {...pilotState};
  core.setEngine('wasm');
  const w = core.fighterVelocity({}, wasmPilot, 120, -80, 5.5, 0.05, 4.5, false);
  core.setEngine('js');
  const r = core.fighterVelocity({}, referencePilot, 120, -80, 5.5, 0.05, 4.5, false);
  core.setEngine('wasm');
  sameValue(w.vx, r.vx, `hostile pilot ${JSON.stringify(pilotState)} vx`);
  sameValue(w.vy, r.vy, `hostile pilot ${JSON.stringify(pilotState)} vy`);
  sameValue(wasmPilot.flightBearing, referencePilot.flightBearing, `hostile pilot bearing`);
  sameValue(wasmPilot.turnSign, referencePilot.turnSign, `hostile pilot turnSign`);
  sameValue(wasmPilot.turnUntil, referencePilot.turnUntil, `hostile pilot turnUntil`);
  results.fighterSteps++;
}

// --------------------------------------------------------------- base64 ------
for (let len = 0; len <= 260; len++) {
  const bytes = Uint8Array.from({length: len}, () => Math.floor(random() * 256));
  const {wasm, reference} = both(() => core.bytesToBase64(bytes));
  assert.equal(wasm.value, reference.value, `bytesToBase64 len ${len}`);
  assert.equal(wasm.error, reference.error, `bytesToBase64 len ${len} throw`);
  if (len) {
    const text = wasm.value;
    const back = both(() => core.base64ToBytes(text));
    assert.equal(back.wasm.error, back.reference.error, `base64ToBytes round trip len ${len}`);
    if (!back.wasm.error) sameArray(back.wasm.value, back.reference.value, `round trip len ${len}`);
  }
  results.encodes++;
}
// Corpus of hostile texts plus mutated copies of a valid long encoding.
const hostile = ['', 'A', 'A/', 'Zg=A', 'A=/A', '====', 'Z?9v', 'A==A', 'Zm9v', 'AA==', '/+==',
  'AAAA', 'ÿAAA', 'AA=A', 'A=AA', '=AAA', 'Zm9vYg==', 'Zg', 'Zm9', '////', '0000'];
const validText = core.bytesToBase64(Uint8Array.from({length: 121}, (_, i) => i & 0xff));
const corrupted = [];
for (let i = 0; i < 400; i++) {
  const text = Array.from(validText);
  text[Math.floor(random() * text.length)] = 'ABCabc012+/='[Math.floor(random() * 14)];
  corrupted.push(text.join(''));
}
for (const text of hostile.concat(corrupted)) {
  const {wasm, reference} = both(() => core.base64ToBytes(text));
  assert.equal(wasm.error, reference.error, `base64ToBytes(${JSON.stringify(text.slice(0, 24))}) throw`);
  if (!wasm.error) sameArray(wasm.value, reference.value, `base64ToBytes(${JSON.stringify(text.slice(0, 24))})`);
  results.decodes++;
}

// -------------------------------------------------------- encode/decodeTyped --
const widths = ['u8', 'i8', 'u16', 'i16', 'u32', 'i32', 'f32', 'f64'];
const nasty = [
  {f32: [0, -0, 1.5, NaN, Infinity, -Infinity, Math.PI, 1e-45, 3.4e38, 1e300],
   f64: [0, -0, 1.5, NaN, Infinity, -Infinity, Math.PI, Number.MIN_VALUE, Number.MAX_VALUE, Number.EPSILON]},
];
for (const width of widths) {
  const Ctor = {u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array,
    u32: Uint32Array, i32: Int32Array, f32: Float32Array, f64: Float64Array}[width];
  const samples = [];
  for (const set of nasty) samples.push(Ctor.from(set[width] ?? [0, -1, 255, 65535, 1e10, -1e10]));
  for (let s = 0; s < 12; s++) {
    const len = Math.floor(random() * 60);
    samples.push(Ctor.from({length: len}, () => (width === 'f32' || width === 'f64')
      ? (random() - 0.5) * Math.pow(10, Math.floor(random() * 20))
      : Math.floor((random() - 0.5) * 4294967296)));
  }
  for (const array of samples) {
    const {wasm, reference} = both(() => core.encodeTyped(array, width));
    assert.equal(wasm.error, reference.error, `encodeTyped(${width}) throw`);
    if (!wasm.error) {
      assert.equal(wasm.value.__typed, reference.value.__typed);
      assert.equal(wasm.value.base64, reference.value.base64, `encodeTyped(${width}) base64`);
      assert.equal(wasm.value.length, reference.value.length);
      const back = both(() => core.decodeTyped(reference.value));
      assert.equal(back.wasm.error, back.reference.error, `decodeTyped(${width}) throw`);
      if (!back.wasm.error) sameArray(back.wasm.value, back.reference.value, `decodeTyped(${width})`);
      results.encodes++;
      results.decodes++;
    } else results.throws++;
  }
}
// Malformed records must throw the identical message from both engines.
const malformedRecords = [
  {}, null, undefined, 42, 'x',
  {__typed: 'u9', base64: 'AAAA', length: 1},
  {__typed: 'u8', base64: 123, length: 1},
  {__typed: 'u8', base64: 'AAAA', length: NaN},
  {__typed: 'u8', base64: 'AAAA', length: -1},
  {__typed: 'u8', base64: 'AAAA', length: 1.5},
  {__typed: 'u8', base64: 'AAAA', length: Number.MAX_SAFE_INTEGER + 2},
  {__typed: 'u8', base64: 'A', length: 1}, // length/4*3 = 0.75 !== 1
  {__typed: 'u8', base64: 'Zg=A', length: 1}, // byte-count complaint outranks invalid bytes
  {__typed: 'u8', base64: 'Zg==', length: 2}, // byte-count mismatch
  {__typed: 'u16', base64: 'Zm9v', length: 3}, // 3 bytes cannot be 3 x u16
  {__proto__: {__typed: 'u8'}, base64: 'AAAA', length: 3}, // inherited name only
  {__typed: 'f64', base64: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', length: 20}, // valid 32 bytes...
  {__typed: 'i8', base64: 'AAAA', length: 4}, // byte count mismatch (3 vs 4)
];
for (const record of malformedRecords) {
  const {wasm, reference} = both(() => core.decodeTyped(record));
  assert.equal(wasm.error, reference.error, `decodeTyped(${JSON.stringify(record)?.slice(0, 60) ?? String(record)})`);
  if (!wasm.error) sameArray(wasm.value, reference.value, `decodeTyped valid-looking ${JSON.stringify(record).slice(0, 60)}`);
  results.throws++;
}

// ------------------------------------------------------- bridge-state order --
// Engine switching rebuilds the module and flushes the host's cached linear-
// memory views, so a stale view of one element type handed to another (the
// shape of a real past bridge bug) can hide from sample-by-sample switching.
// This pass keeps the engine pinned for a full mixed sequence — every width
// with identical element counts, encodes and decodes interleaved — and only
// then flips to the reference for the identical pass.
{
  const widthsIn = ['u8', 'i8', 'u16', 'i16', 'u32', 'i32', 'f32', 'f64'];
  const runSequence = () => {
    const outcomes = [];
    for (const count of [3, 3, 1]) {
      for (const width of widthsIn) {
        const Ctor = {u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array,
          u32: Uint32Array, i32: Int32Array, f32: Float32Array, f64: Float64Array}[width];
        const array = Ctor.from({length: count}, (_, i) => i);
        const encoded = core.encodeTyped(array, width);
        outcomes.push([encoded.base64, encoded.length]);
        const decoded = core.decodeTyped(encoded);
        outcomes.push(Array.from(decoded, v => (Object.is(v, -0) ? '-0' : String(v))));
        // Interleave the raw base64 API over the same arena region, exactly as
        // the failing suite pattern did.
        outcomes.push(Array.from(core.base64ToBytes(encoded.base64)));
      }
    }
    return outcomes;
  };
  core.setEngine('wasm');
  const wasm = runSequence();
  core.setEngine('js');
  const reference = runSequence();
  core.setEngine('wasm');
  assert.deepEqual(wasm, reference, 'a pinned-engine mixed sequence diverged from the reference');
  results.sequenceChecks = wasm.length;
}

// ------------------------------------------------------------- gate counters --
const status = core.kernels();
assert.ok(status.calls > 1000, `the kernel must have answered for real, saw ${status.calls} calls`);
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
  const source = fs.readFileSync(new URL('../modular/js/06-v2-core.js', import.meta.url), 'utf8');
  const embed = /\/\/ BEGIN GENERATED V2 WASM[\s\S]*?const V2_WASM=new Uint8Array\(\[([\d,]+)\]\)[\s\S]*?\/\/ END GENERATED V2 WASM/.exec(source);
  assert.ok(embed, 'the V2 embed was not found to hash');
  const bytes = Uint8Array.from(embed[1].split(',').map(Number));
  assert.ok(bytes.length > 1000 && bytes[0] === 0 && bytes[1] === 97, 'the V2 embed does not look like a wasm module');
  result.wasmBytes = bytes.length;
  result.wasmSHA256 = crypto.createHash('sha256').update(bytes).digest('hex');
}
console.log(JSON.stringify(result));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(result, null, 2) + '\n');
}
