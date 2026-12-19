// Builds the Rust simulation kernels and embeds them for offline/standalone play.
//
// Seven artifacts are produced from one workspace, all Rust `cdylib`s for
// wasm32-unknown-unknown://
//   * `vf-wasm` — the ordered steering/contact/motion kernels, embedded between
//     the markers in `modular/js/09-performance-core.js` (it replaced the
//     AssemblyScript blob that used to sit there).
//   * `vf-wasm-v2` — the voxel topology, target-leading, fighter-turn and
//     compact-codec kernels, embedded between the markers in
//     `modular/js/06-v2-core.js`.
//   * `vf-wasm-drive` — the component health fold, doctrine outputs, mass
//     geometry and the drive build/solve kernels, embedded between the markers
//     in `modular/js/10-component-core.js`.
//   * `vf-wasm-doctrine` — the pacing angular controller and the capital line
//     spacing/tighten/facing kernels. The one artifact is embedded twice, in
//     `modular/js/12-battle-pacing.js` (PACING WASM) and in
//     `modular/js/39-capital-tactics.js` (CAPITAL WASM); each module loads its
//     own instance, so a page shipping only one of the two still gets its
//     kernel.
//   * `vf-wasm-frontline` — the frontline navigation kernels of
//     `modular/js/15-frontline.js` and the fleet planning, lane weighting,
//     decision and approach kernels of `modular/js/17-fleet-teamwork.js`.
//     Like the doctrine artifact it is embedded twice (FRONTLINE WASM and
//     TEAMWORK WASM) and each module loads its own instance.
//   * `vf-wasm-combat` — the threat forecast, threat-field scan, evasion turn
//     and bridge-redundancy search, embedded between the markers in
//     `modular/js/13-combat-refinement.js`.
//   * `vf-wasm-tick` — the tick-core kernels of `modular/js/03-main.js`: the
//     swept rock scan of `updateRounds`, the elliptical shield test
//     `rayShield`, the voxel hull trace `traceHullWide`, and the scalar glue
//     of `integrateThrusters` and the legacy inertial tail (TICK WASM).
//     `03-main.js` is a browser module, so the smoke below carries its own
//     inline transcription of the shipped references instead of requiring
//     the module.
//
// Two ways to fail produce a module that still compiles and still exports the
// right names, so both are checked here rather than trusted:
//
//   * The module's own data or stack growing into the arenas the host addresses
//     at fixed offsets from address 0 (all three hosts start their arenas at
//     65536).
//     The kernel would then read its own frames as input data.
//     `vf_reserved_below` reports the reservation and it must stay below the
//     first arena.
//   * An export folding into an abort stub because one of its entry conditions
//     became provably false. The exports are therefore required to carry real
//     code bodies, and smoke calls have to push a ship apart, split a voxel
//     volume, round-trip bytes bit-exactly against the shipped JavaScript
//     reference and drive a hull's actuators bit-exactly against it — a stub
//     cannot do any of those. The browser maths imports must
//     also be observed in use, so the distance and turn maths cannot be quietly
//     replaced by different formulas (the drive module imports no transcenden-
//     tals at all, and its gate asserts exactly that).
//
// Run with `--check` to fail on a stale embed without rewriting it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const checked = process.argv.includes('--check');

// cargo installs into ~/.cargo/bin, which a spawned shell does not always have.
const cargo = (() => {
  const exe = process.platform === 'win32' ? 'cargo.exe' : 'cargo';
  for (const candidate of [process.env.CARGO, path.join(os.homedir(), '.cargo', 'bin', exe)]) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return exe;
})();

// Host unit tests first: the same sources compile for the host, so the arithmetic
// rules (JavaScript `Math.max`/`Math.min` semantics, correctly-rounded `sqrt`) and
// the documented record layout are proved before an artifact is produced from them.
// Debug assertions are also the only place an integer overflow in a kernel would
// speak up — the shipped release profile deliberately turns them off.
execFileSync(cargo, ['test', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml')], {stdio: 'inherit'});

execFileSync(cargo, ['build', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});
execFileSync(cargo, ['build', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm-v2',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});
execFileSync(cargo, ['build', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm-drive',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});
execFileSync(cargo, ['build', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm-doctrine',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});
execFileSync(cargo, ['build', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm-frontline',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});
execFileSync(cargo, ['build', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm-combat',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});
execFileSync(cargo, ['build', '--locked', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm-tick',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});

// --------------------------------------------------------------- structure ---
// Reads the import, export and code sections. Function `index` in the export
// section counts imported functions first, so body sizes are looked up after the
// imported-function count is known.
function structure(moduleBytes) {
  class Reader {
    constructor(buffer, at) { this.b = buffer; this.p = at; }
    u8() { return this.b[this.p++]; }
    uleb() {
      let result = 0, shift = 0, byte;
      do { byte = this.b[this.p++]; result += (byte & 0x7f) * 2 ** shift; shift += 7; } while (byte & 0x80);
      return result;
    }
  }
  const read = (buffer, at) => new Reader(buffer, at);
  const name = reader => {
    const length = reader.uleb();
    const value = Buffer.from(reader.b.subarray(reader.p, reader.p + length)).toString('utf8');
    reader.p += length;
    return value;
  };
  const EXPORT_KINDS = {0: 'function', 1: 'table', 2: 'memory', 3: 'global'};
  const imports = [], exports = [];
  let bodies = [], cursor = read(moduleBytes, 8);
  while (cursor.p < moduleBytes.length) {
    const id = cursor.u8(), size = cursor.uleb(), body = read(moduleBytes, cursor.p);
    cursor.p += size;
    if (id === 2) {
      const count = body.uleb();
      for (let i = 0; i < count; i++) {
        const module = name(body), field = name(body), kind = body.u8();
        if (kind === 0) body.uleb();
        else if (kind === 1) { const flags = body.u8(); body.uleb(); if (flags & 1) body.uleb(); }
        else if (kind === 2) { body.u8(); const flags = body.u8(); body.uleb(); if (flags & 1) body.uleb(); }
        else if (kind === 3) { body.u8(); body.u8(); }
        else throw Error(`unknown import kind ${kind}`);
        imports.push({module, field, kind});
      }
    } else if (id === 7) {
      const count = body.uleb();
      for (let i = 0; i < count; i++) {
        const field = name(body), kind = body.u8(), index = body.uleb();
        exports.push({field, kind, index});
      }
    } else if (id === 10) {
      const count = body.uleb();
      bodies = [];
      for (let i = 0; i < count; i++) { const bodySize = body.uleb(); bodies.push(bodySize); body.p += bodySize; }
    }
  }
  const importedFunctions = imports.filter(entry => entry.kind === 0).length;
  const codeBytes = new Map(exports.filter(entry => entry.kind === 0)
    .map(entry => [entry.field, bodies[entry.index - importedFunctions]]));
  return {imports, exports, codeBytes, shape: exports.map(entry => `${EXPORT_KINDS[entry.kind] ?? entry.kind}:${entry.field}`).sort()};
}

const ARTIFACTS = 'rust/target/wasm32-unknown-unknown/release';
const reports = [];

// ------------------------------------------------------- module 1: steering ---
const steeringBytes = fs.readFileSync(path.join(root, ARTIFACTS, 'vf_kernels_wasm.wasm'));
const steering = structure(steeringBytes);
assert.deepEqual(steering.imports.map(entry => `${entry.module}.${entry.field}`).sort(), ['env.abort', 'vf.exactHypot'],
  'the steering kernel must import exactly the browser Math.hypot and the host trap');
assert.deepEqual(steering.shape, ['function:contacts', 'function:motion', 'function:neighbors',
  'function:vf_kernel_abi', 'function:vf_reserved_below', 'memory:memory'],
  'the steering kernel export surface changed shape');
// A stub is tens of bytes; the kernels are thousands. Anything under this floor
// means an export collapsed instead of computing.
for (const kernel of ['neighbors', 'contacts', 'motion']) {
  const size = steering.codeBytes.get(kernel);
  assert.ok(size >= 512, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}

// The instantiates-exactly-and-computes check: two overlapping hulls must push
// apart, the host trap must not fire, and the hypot import must be used.
const OUTPUT = 65536, RECORD_BASE = 65600, CAPACITY = 8;
let hypotCalls = 0, aborted = null;
const steeringInstance = new WebAssembly.Instance(new WebAssembly.Module(steeringBytes), {
  vf: {exactHypot(x, y) { hypotCalls++; return Math.hypot(x, y); }},
  env: {abort() { aborted = Error('kernel aborted its own input'); throw aborted; }},
});
{
  const exports = steeringInstance.exports;
  exports.memory.grow(Math.ceil((RECORD_BASE + CAPACITY * 128 + CAPACITY * 4) / 65536));
  const records = new Float64Array(exports.memory.buffer, RECORD_BASE, CAPACITY * 16);
  const indices = new Uint32Array(exports.memory.buffer, RECORD_BASE + CAPACITY * 128, CAPACITY);
  const output = new Float64Array(exports.memory.buffer, OUTPUT, 8);
  const ship = (index, x, y, r, team) => {
    const k = index * 16;
    records.set([x, y, 0, 0, r, x, y, 0, 0, 0, 0, team, 1, 0, 0, 0], k);
  };
  ship(0, 0, 0, 12, 0);
  ship(1, 40, 0, 20, 1);
  indices[0] = 0; indices[1] = 1;
  exports.neighbors(RECORD_BASE, RECORD_BASE + CAPACITY * 128, 2, 0, 70, 1, 1, 1, 1, 0, 1, 0, 1, OUTPUT);
  assert.equal(aborted, null, String(aborted && aborted.message));
  assert.ok(output[0] < 0, `separation should push the owner away from the hull, got ${output[0]}`);
  assert.ok(hypotCalls > 0, 'the browser Math.hypot import was never called; distances are not the host formula');
  const reserved = exports.vf_reserved_below();
  assert.ok(reserved <= OUTPUT, `module reserves ${reserved} bytes and overlaps the host arena at ${OUTPUT}`);
  assert.equal(exports.vf_kernel_abi(), 1, 'kernel ABI generation changed');
  reports.push({module: 'vf-wasm', bytes: steeringBytes.length, reservedBelow: reserved,
    codeBytes: Object.fromEntries(steering.codeBytes)});
}

// ---------------------------------------------------------- module 2: v2 ------
// The oracle for the smoke checks is the shipped JavaScript itself, loaded with
// its kernel bridge disabled so every reference answer comes from the original
// ordered code. (Deep, exhaustive bit parity is `tools/regress_rust_v2_kernels.
// mjs`; this is the build-time proof that the artifact is not a stub and agrees.)
process.env.VF_DISABLE_V2_KERNEL_WASM = '1';
const reference = createRequire(import.meta.url)('../modular/js/06-v2-core.js');
assert.equal(reference.kernels().engine, 'js-reference', 'the reference oracle must run pure JavaScript');

const v2Bytes = fs.readFileSync(path.join(root, ARTIFACTS, 'vf_kernels_v2_wasm.wasm'));
const v2 = structure(v2Bytes);
assert.deepEqual(v2.imports.map(entry => `${entry.module}.${entry.field}`).sort(),
  ['env.abort', 'vf.exactAtan2', 'vf.exactCos', 'vf.exactHypot', 'vf.exactSin'],
  'the V2 kernel must import exactly the browser transcendentals and the host trap');
assert.deepEqual(v2.shape, ['function:b64_decode_at', 'function:b64_encode_at', 'function:components',
  'function:fighter_step', 'function:intercept_time', 'function:typed_le_at',
  'function:vf_reserved_below', 'function:vf_v2_abi', 'memory:memory'],
  'the V2 kernel export surface changed shape');
for (const kernel of ['components', 'intercept_time', 'fighter_step', 'b64_encode_at', 'b64_decode_at', 'typed_le_at']) {
  const size = v2.codeBytes.get(kernel);
  assert.ok(size >= 128, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}

const V2_BASE = 65536;
let v2Aborted = null;
const mathCalls = {exactHypot: 0, exactAtan2: 0, exactSin: 0, exactCos: 0};
const v2Instance = new WebAssembly.Instance(new WebAssembly.Module(v2Bytes), {
  vf: {
    exactHypot(x, y) { mathCalls.exactHypot++; return Math.hypot(x, y); },
    exactAtan2(y, x) { mathCalls.exactAtan2++; return Math.atan2(y, x); },
    exactSin(x) { mathCalls.exactSin++; return Math.sin(x); },
    exactCos(x) { mathCalls.exactCos++; return Math.cos(x); }
  },
  env: {abort() { v2Aborted = Error('V2 kernel aborted its own input'); throw v2Aborted; }},
});
{
  const ex = v2Instance.exports;
  assert.equal(ex.vf_v2_abi(), 1, 'V2 kernel ABI generation changed');
  const reserved = ex.vf_reserved_below();
  assert.ok(reserved <= V2_BASE, `V2 module reserves ${reserved} bytes and overlaps the host arena at ${V2_BASE}`);
  ex.memory.grow(4); // smoke arenas span well past the initial pages
  const arena = at => at + V2_BASE;

  // components: a 4x3x2 solid volume is one 24-cell group whose cell order is
  // the BFS visit order; a stub cannot produce it. Regions are spaced to the
  // spans the kernel writes (queue n·4, counts (n/2+4)·4, cells (n+1)·4).
  const mat = new Uint8Array(ex.memory.buffer, arena(0), 24).fill(7);
  const seen = arena(64), queue = arena(128), counts = arena(256), cells = arena(384);
  const groups = ex.components(arena(0), 4, 3, 2, seen, queue, counts, cells, 24);
  const referenceGroups = reference.components(Uint8Array.from(mat), 4, 3, 2);
  assert.equal(groups, referenceGroups.length, 'solid volume group count disagrees with the reference');
  const countView = new Uint32Array(ex.memory.buffer, counts, groups);
  const cellView = new Uint32Array(ex.memory.buffer, cells, 24);
  let at = 0;
  for (let g = 0; g < groups; g++)
    assert.deepEqual(Array.from(cellView.subarray(at, at + countView[g])), referenceGroups[g], `group ${g} order`), at += countView[g];
  assert.equal(referenceGroups[0][0], 0); // sanity on the reference itself
  assert.deepEqual(referenceGroups[0].slice(0, 4), [0, 1, 4, 12]);

  // intercept_time, bit for bit, including the NaN routing the reference has.
  for (const args of [[100, 0, 0, 0, 200], [100, 0, 50, 0, 200], [NaN, 0, 0, 0, 200],
    [100, 0, NaN, 0, 200], [100, 0, 0, 0, NaN], [Infinity, 0, 0, 0, 200], [-2400, -900, 33, -21, 0.5]]) {
    const got = ex.intercept_time(...args), want = reference.interceptTime(...args);
    assert.ok(Object.is(got, want) || (Number.isNaN(got) && Number.isNaN(want)),
      `intercept_time(${args}) = ${got}, reference ${want}`);
  }

  // fighter_step must agree with the reference velocity and pilot update, and
  // must run through the imported transcendentals. The reference mutates the
  // pilot it is given, so it gets its own copy to compare against afterwards.
  const slots = new Float64Array(ex.memory.buffer, arena(1024), 14);
  const refPilot = {flightBearing: 0.4, turnSign: -1, turnUntil: 1.1};
  slots.set([100, 100, 1.0, 0.05, 5.0, 0, refPilot.flightBearing, refPilot.turnSign, refPilot.turnUntil]);
  ex.fighter_step(arena(1024));
  const want = reference.fighterVelocity({}, refPilot, 100, 100, 1.0, 0.05, 5.0, false);
  assert.ok(Object.is(slots[9], want.vx) && Object.is(slots[10], want.vy),
    `fighter_step velocity ${slots[9]},${slots[10]} vs reference ${want.vx},${want.vy}`);
  assert.ok(Object.is(slots[11], refPilot.flightBearing) && Object.is(slots[12], refPilot.turnSign)
    && Object.is(slots[13], refPilot.turnUntil), 'fighter_step pilot state disagrees with the reference');

  // base64 and typed bytes must round-trip exactly against the reference.
  const seedFill = (n, salt) => Uint8Array.from({length: n}, (_, i) => (i * 101 + salt * 37) & 0xff);
  for (const len of [0, 1, 2, 3, 100, 1000]) {
    const bytes = seedFill(len, len);
    const encoded = Math.ceil(len / 3) * 4;
    new Uint8Array(ex.memory.buffer, arena(4096), len).set(bytes);
    const wrote = ex.b64_encode_at(arena(4096), len, arena(8192), encoded);
    assert.equal(wrote, encoded, `b64_encode_at wrote ${wrote}, expected ${encoded} at len ${len}`);
    assert.equal(String.fromCharCode(...new Uint8Array(ex.memory.buffer, arena(8192), encoded)),
      reference.bytesToBase64(bytes), `encode mismatch at len ${len}`);
    if (len === 0) continue; // reference base64ToBytes of '' is handled host-side
    const status = ex.b64_decode_at(arena(8192), encoded, arena(4096), len);
    assert.equal(status, 0, `b64_decode_at failed at len ${len}: ${status}`);
    assert.deepEqual(Array.from(new Uint8Array(ex.memory.buffer, arena(4096), len)),
      Array.from(reference.base64ToBytes(reference.bytesToBase64(bytes))), `decode mismatch at len ${len}`);
  }
  // Malformed groups: build the texts explicitly (the regions above hold
  // whatever the round trips left behind). '=' anywhere but the trailing run
  // fails the reference body regex, so both shapes must report -1, and the
  // structural complaint must outrank a length complaint.
  const malformed = arena(16384);
  new Uint8Array(ex.memory.buffer, malformed, 4).set(Buffer.from('Zg=A'));
  assert.equal(ex.b64_decode_at(malformed, 4, arena(4096), 3), -1, 'a group-internal = must be rejected');
  new Uint8Array(ex.memory.buffer, malformed, 4).set(Buffer.from('Z?9v'));
  assert.equal(ex.b64_decode_at(malformed, 4, arena(4096), 3), -1, 'an illegal alphabet byte must be rejected');
  new Uint8Array(ex.memory.buffer, malformed, 4).set(Buffer.from('Zg=A'));
  assert.equal(ex.b64_decode_at(malformed, 4, arena(4096), 5), -1, 'malformed text outranks a length complaint');
  new Uint8Array(ex.memory.buffer, malformed, 4).set(Buffer.from('Zm9v'));
  assert.equal(ex.b64_decode_at(malformed, 4, arena(4096), 5), -2, 'a well-formed text with the wrong declared count reports -2');

  for (const [name, Ctor] of [['u8', Uint8Array], ['i8', Int8Array], ['u16', Uint16Array], ['i16', Int16Array],
    ['u32', Uint32Array], ['i32', Int32Array], ['f32', Float32Array], ['f64', Float64Array]]) {
    const codes = {u8: 0, i8: 1, u16: 2, i16: 3, u32: 4, i32: 5, f32: 6, f64: 7};
    const values = name === 'f32' || name === 'f64'
      ? [-0, 1.5, Math.PI, 1e-30, 1e30] : [-1, 0, 1, 255, 65535];
    const array = Ctor.from(values, value => name === 'i8' ? Math.max(-128, Math.min(127, value)) : value);
    const elements = new Float64Array(ex.memory.buffer, arena(2048), array.length);
    elements.set(array);
    ex.typed_le_at(codes[name], 1, arena(2048), arena(4096), array.length);
    const size = Ctor.BYTES_PER_ELEMENT;
    const wrote = ex.b64_encode_at(arena(4096), array.length * size, arena(8192), Math.ceil(array.length * size / 3) * 4);
    assert.equal(String.fromCharCode(...new Uint8Array(ex.memory.buffer, arena(8192), wrote)),
      reference.encodeTyped(array, name).base64, `encodeTyped(${name}) base64 disagrees with the reference`);
    // And back: decode the reference base64 through the kernel into typed bits.
    const text = reference.encodeTyped(array, name).base64;
    const target = new Uint8Array(ex.memory.buffer, arena(12288), text.length);
    for (let i = 0; i < text.length; i++) target[i] = text.charCodeAt(i);
    assert.equal(ex.b64_decode_at(arena(12288), text.length, arena(4096), array.length * size), 0, `decode ${name}`);
    ex.typed_le_at(codes[name], 0, arena(4096), arena(2048), array.length);
    const back = new Float64Array(ex.memory.buffer, arena(2048), array.length);
    const wanted = reference.decodeTyped(reference.encodeTyped(array, name));
    for (let i = 0; i < array.length; i++)
      assert.ok(Object.is(back[i], wanted[i]) || (Number.isNaN(back[i]) && Number.isNaN(wanted[i])),
        `decodeTyped(${name}) element ${i}: ${back[i]} vs ${wanted[i]}`);
  }

  assert.equal(v2Aborted, null, String(v2Aborted && v2Aborted.message));
  assert.ok(mathCalls.exactHypot > 0 && mathCalls.exactAtan2 > 0 && mathCalls.exactSin > 0 && mathCalls.exactCos > 0,
    `the browser transcendental imports must be in use, saw ${JSON.stringify(mathCalls)}`);
  reports.push({module: 'vf-wasm-v2', bytes: v2Bytes.length, reservedBelow: reserved,
    codeBytes: Object.fromEntries(v2.codeBytes)});
}

// ---------------------------------------------------------- module 3: drive ---
// The component-drive kernels: the oracle is the shipped component module with
// its own bridge disabled, exactly as the V2 smoke disables the V2 bridge.
process.env.VF_DISABLE_DRIVE_KERNEL_WASM = '1';
const driveRef = createRequire(import.meta.url)('../modular/js/10-component-core.js');
assert.equal(driveRef.kernels().engine, 'js-reference', 'the drive reference oracle must run pure JavaScript');
const driveAssets = createRequire(import.meta.url)('../modular/js/07-v2-assets.js');

const driveBytes = fs.readFileSync(path.join(root, ARTIFACTS, 'vf_kernels_drive_wasm.wasm'));
const drive = structure(driveBytes);
assert.deepEqual(drive.imports.map(entry => `${entry.module}.${entry.field}`).sort(), ['env.abort'],
  'the drive kernel must import only the host trap (sqrt is a wasm instruction; no transcendentals are used)');
assert.deepEqual(drive.shape, ['function:drive_build', 'function:drive_solve', 'function:mass_geometry',
  'function:part_health', 'function:part_outputs', 'function:vf_drive_abi', 'function:vf_reserved_below',
  'memory:memory'], 'the drive kernel export surface changed shape');
for (const kernel of ['drive_build', 'drive_solve', 'part_health', 'part_outputs', 'mass_geometry']) {
  const size = drive.codeBytes.get(kernel);
  assert.ok(size >= 128, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}

let driveAborted = null;
const driveInstance = new WebAssembly.Instance(new WebAssembly.Module(driveBytes), {
  env: {abort() { driveAborted = Error('drive kernel aborted its own input'); throw driveAborted; }},
});
{
  const ex = driveInstance.exports;
  assert.equal(ex.vf_drive_abi(), 1, 'drive kernel ABI generation changed');
  const reserved = ex.vf_reserved_below();
  assert.ok(reserved <= 65536, `drive module reserves ${reserved} bytes and overlaps the host arena at 65536`);
  ex.memory.grow(16);

  // The reference's own outputs kind coding (the exclusive name tests of
  // `outputs` in 10-component-core.js, folded into one number).
  const outKind = p => p.kind === 'thruster' && p.rotation === 0 ? 1 : p.kind === 'maneuver' ? 2
    : p.kind === 'shield' ? 3 : p.kind === 'bridge' ? 4 : p.kind === 'reactor' ? 5 : p.kind === 'hangar' ? 6
    : p.kind === 'ammo' ? 7 : p.kind === 'warp' ? 8 : p.kind === 'sensor' ? 9 : p.kind === 'crew' ? 10
    : p.kind === 'battery' ? 11 : p.kind === 'cooler' ? 12 : p.kind === 'repair' ? 13 : 0;
  const same = (a, b) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));

  // A fixture hull with an offset engine and two jets (the regress_thrusters
  // shape) plus two preset hulls for catalog breadth.
  const fixture = () => {
    const bp = driveRef.blank('aegis', 'frigate');
    bp.width = 12; bp.height = 12;
    const parts = [{kind: 'reactor', x: 5, y: 4, rotation: 0}, {kind: 'bridge', x: 8, y: 4, rotation: 0},
      {kind: 'thruster', x: 1, y: 2, rotation: 0}, {kind: 'maneuver', x: 2, y: 1, rotation: 0},
      {kind: 'maneuver', x: 2, y: 10, rotation: 2}];
    const used = new Set();
    for (const p of parts) {
      const s = driveRef.size(p);
      for (let y = p.y; y < p.y + s.h; y++) for (let x = p.x; x < p.x + s.w; x++) used.add(x + 12 * y);
    }
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (!used.has(x + 12 * y)) parts.push({kind: 'frame', x, y, rotation: 0});
    bp.parts = parts;
    return driveRef.compile(bp, {team: 0, radius: 30});
  };
  const models = [fixture(),
    driveRef.compile(driveRef.preset('aegis', 'frigate', driveAssets), {team: 0, radius: 12}),
    driveRef.compile(driveRef.preset('martian', 'destroyer', driveAssets), {team: 1, radius: 18})];

  for (const [tag, model] of models.entries()) {
    const bp = model.blueprint, n = bp.parts.length, plane = model.plane, cells = plane * model.nz;
    let at = 0;
    const take = (bytes, align = 8) => { at = (at + align - 1) & -align; const start = at; at += bytes; return start; };
    const base = 65536;
    const matAt = take(cells), hpAt = take(cells), densityAt = take(cells * 8), cellAt = take(plane * 4),
      hpOfPartAt = take(n * 8), sumsAt = take(n * 8), capAt = take(n * 8),
      outPackAt = take(n * 40 + 64), outValsAt = take(144), drivePackAt = take(n * 56 + 64),
      mirrorAt = take(n * 128 + 64), axisAt = take(n * 64 + 64), tailAt = take(128), geomAt = take(64),
      solveAt = take((12 + 10 * n) * 8 + 64);
    assert.ok(base + at <= ex.memory.buffer.byteLength, `smoke arena needs grow() past ${base + at}`);

    // mass_geometry, bit for bit against the reference's WeakMap entry.
    new Float64Array(ex.memory.buffer, base + densityAt, cells).set(model.componentDensity);
    new Uint8Array(ex.memory.buffer, base + matAt, cells).set(model.mat);
    ex.mass_geometry(base + matAt, cells, base + densityAt, model.nx, model.ny, plane, model.cs, base + geomAt);
    const geometry = driveRef.massGeometry(model);
    const got = new Float64Array(ex.memory.buffer, base + geomAt, 4);
    ['mass', 'cx', 'cy', 'polar'].forEach((field, i) =>
      assert.ok(same(got[i], geometry[field]), `${tag} mass_geometry.${field}: ${got[i]} vs ${geometry[field]}`));

    // part_outputs: pristine, and with a hostile health vector.
    const outvecs = [bp.parts.map(() => 1),
      bp.parts.map((_, i) => [1, 0.5, 0.25, 0.24999999999999997, 0, -0, NaN, -1, Infinity][i % 9])];
    for (const [vi, healths] of outvecs.entries()) {
      const pack = new Float64Array(ex.memory.buffer, base + outPackAt, n * 5);
      for (let i = 0; i < n; i++) {
        const c = driveRef.catalog[bp.parts[i].kind], b = i * 5;
        pack[b] = c.generation; pack[b + 1] = c.power; pack[b + 2] = healths[i];
        pack[b + 3] = outKind(bp.parts[i]); pack[b + 4] = driveRef.weapons[bp.parts[i].kind] ? 1 : 0;
      }
      ex.part_outputs(base + outPackAt, n, base + outValsAt);
      const want = driveRef.outputs(bp, healths);
      const v = new Float64Array(ex.memory.buffer, base + outValsAt, 17);
      ['generation', 'demand', 'power', 'thrust', 'turn', 'shield', 'bridge', 'core', 'hangar', 'ammo',
        'warp', 'sensor', 'crew', 'battery', 'cooling', 'weaponsAlive', 'repair']
        .forEach((field, i) => assert.ok(same(v[i], want[field]), `${tag}/${vi} outputs.${field}: ${v[i]} vs ${want[field]}`));
    }

    // part_health: intact volume, a damaged volume, and a truncated volume
    // (out-of-range hp reads poison the sum with NaN in both engines).
    const healthy = bp.parts.map(() => 1);
    new Int32Array(ex.memory.buffer, base + cellAt, plane).set(model.partAt);
    const hpOfPart = new Float64Array(ex.memory.buffer, base + hpOfPartAt, n);
    for (let k = 0; k < n; k++) hpOfPart[k] = driveRef.catalog[bp.parts[k].kind].hp;
    const checkHealth = (vi, matView, hpView) => {
      new Uint8Array(ex.memory.buffer, base + matAt, matView.length).set(matView);
      new Uint8Array(ex.memory.buffer, base + hpAt, hpView.length).set(hpView);
      ex.part_health(base + cellAt, plane, model.nz, plane, base + hpOfPartAt, n,
        base + matAt, matView.length, base + hpAt, hpView.length, base + sumsAt, base + capAt);
      const want = driveRef.health(model, {mat: matView, hp: hpView});
      const sums = new Float64Array(ex.memory.buffer, base + sumsAt, n);
      for (let k = 0; k < n; k++)
        assert.ok(same(sums[k], want[k]), `${tag} health/${vi} part ${k}: ${sums[k]} vs ${want[k]}`);
    };
    checkHealth('full', model.mat, model.hp);
    const hurt = Uint8Array.from(model.hp);
    for (let i = 0; i < hurt.length; i += 3) hurt[i] = (hurt[i] >> 1) & 0xff;
    checkHealth('hurt', model.mat, hurt);
    checkHealth('short', model.mat.subarray(0, cells - 7), model.hp.subarray(0, cells - 3));

    // drive_build against the reference propulsion, then drive_solve for
    // several demands, results and throttles compared with Object.is.
    for (const [mult, hx, hy, power] of [[1, 80, 5, 1], [0, 0, 0, 0], [2, -100, 50, 0.5]]) {
      const healths = healthy;
      const pack = new Float64Array(ex.memory.buffer, base + drivePackAt, n * 7);
      for (let i = 0; i < n; i++) {
        const p = bp.parts[i], s = driveRef.size(p), b = i * 7;
        pack[b] = p.x; pack[b + 1] = p.y; pack[b + 2] = s.w; pack[b + 3] = s.h; pack[b + 4] = p.rotation;
        pack[b + 5] = p.kind === 'thruster' ? 1 : p.kind === 'maneuver' ? 2 : 0;
        pack[b + 6] = healths[i];
      }
      const normal = driveRef.outputs(bp);
      const cx = geometry.cx, cy = geometry.cy;
      const axes = ex.drive_build(base + drivePackAt, n, model.nx, model.ny, model.cs,
        100, 10, 1, geometry.mass, geometry.polar, cx, cy, normal.thrust, normal.turn,
        base + mirrorAt, base + axisAt, base + tailAt);
      const wantDrive = driveRef.propulsion(model, healths, {mass: 100, acceleration: 10, turn: 1, cx, cy});
      assert.equal(axes, wantDrive.axes.length, `${tag} drive axis count ${axes} vs ${wantDrive.axes.length}`);
      const tail = new Float64Array(ex.memory.buffer, base + tailAt, 9);
      assert.ok(same(tail[1], wantDrive.forceScale), `${tag} forceScale`);
      assert.ok(same(tail[2], wantDrive.torqueScale), `${tag} torqueScale`);
      for (let j = 0; j < 6; j++)
        assert.ok(same(tail[3 + j], wantDrive.inverse[j]), `${tag} inverse[${j}]: ${tail[3 + j]} vs ${wantDrive.inverse[j]}`);
      const mirror = new Float64Array(ex.memory.buffer, base + mirrorAt, axes * 8);
      for (let q = 0; q < axes; q++) {
        const w = wantDrive.axes[q], m = q * 8;
        assert.ok(mirror[m] === w.part && same(mirror[m + 1], w.x) && same(mirror[m + 2], w.y)
          && same(mirror[m + 3], w.torque) && same(mirror[m + 4], w.a) && same(mirror[m + 5], w.b)
          && same(mirror[m + 6], w.c) && (mirror[m + 7] !== 0) === w.positive, `${tag} axis ${q} disagrees`);
      }
      // Solve block: header, packed axes, throttles and result in one region.
      const block = new Float64Array(ex.memory.buffer, base + solveAt, 8 + 5 * axes + 4);
      block[0] = tail[1]; block[1] = tail[2];
      block.set(tail.subarray(3, 9), 2);
      block.set(new Float64Array(ex.memory.buffer, base + axisAt, axes * 4), 8);
      ex.drive_solve(base + solveAt, axes, hx * mult, hy, 20 * mult, power);
      const out = driveRef.solvePropulsion(wantDrive, hx * mult, hy, 20 * mult, power);
      const gotOut = [block[8 + 5 * axes], block[9 + 5 * axes], block[10 + 5 * axes], block[11 + 5 * axes]];
      [out.x, out.y, out.torque, out.effort].forEach((w, j) =>
        assert.ok(same(gotOut[j], w), `${tag} solve result ${j}: ${gotOut[j]} vs ${w}`));
      const u = new Float64Array(ex.memory.buffer, base + solveAt + (8 + 4 * axes) * 8, axes);
      for (let i = 0; i < axes; i++)
        assert.ok(same(u[i], wantDrive.throttles[i]), `${tag} solve throttle ${i}: ${u[i]} vs ${wantDrive.throttles[i]}`);
    }
  }
  assert.equal(driveAborted, null, String(driveAborted && driveAborted.message));
  reports.push({module: 'vf-wasm-drive', bytes: driveBytes.length, reservedBelow: reserved,
    codeBytes: Object.fromEntries(drive.codeBytes)});
}

// ------------------------------------------------------- module 4: doctrine ---
// The doctrine kernels: one artifact for both `12-battle-pacing.js` and
// `39-capital-tactics.js`. The oracle is those two shipped modules with their
// own bridges disabled, exactly as the V2 and drive smokes do.
process.env.VF_DISABLE_PACING_KERNEL_WASM = '1';
process.env.VF_DISABLE_CAPITAL_KERNEL_WASM = '1';
const pacingRef = createRequire(import.meta.url)('../modular/js/12-battle-pacing.js');
const capitalRef = createRequire(import.meta.url)('../modular/js/39-capital-tactics.js');
assert.equal(pacingRef.kernels().engine, 'js-reference', 'the pacing reference oracle must run pure JavaScript');
assert.equal(capitalRef.kernels().engine, 'js-reference', 'the capital tactics reference oracle must run pure JavaScript');

const doctrineBytes = fs.readFileSync(path.join(root, ARTIFACTS, 'vf_kernels_doctrine_wasm.wasm'));
const doctrine = structure(doctrineBytes);
assert.deepEqual(doctrine.imports.map(entry => `${entry.module}.${entry.field}`).sort(),
  ['env.abort', 'vf.exactAtan2', 'vf.exactCos', 'vf.exactHypot', 'vf.exactSin'],
  'the doctrine kernel must import exactly the browser transcendentals and the host trap');
assert.deepEqual(doctrine.shape, ['function:angular_control', 'function:capital_facing',
  'function:capital_spacing', 'function:capital_tighten', 'function:vf_doctrine_abi',
  'function:vf_reserved_below', 'memory:memory'], 'the doctrine kernel export surface changed shape');
for (const kernel of ['angular_control', 'capital_spacing', 'capital_tighten', 'capital_facing']) {
  const size = doctrine.codeBytes.get(kernel);
  assert.ok(size >= 128, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}

const DOCTRINE_SCRATCH = 65536;
let doctrineAborted = null;
const doctrineMath = {exactHypot: 0, exactAtan2: 0, exactSin: 0, exactCos: 0};
const doctrineInstance = new WebAssembly.Instance(new WebAssembly.Module(doctrineBytes), {
  vf: {
    exactHypot(x, y) { doctrineMath.exactHypot++; return Math.hypot(x, y); },
    exactAtan2(y, x) { doctrineMath.exactAtan2++; return Math.atan2(y, x); },
    exactSin(x) { doctrineMath.exactSin++; return Math.sin(x); },
    exactCos(x) { doctrineMath.exactCos++; return Math.cos(x); }
  },
  env: {abort() { doctrineAborted = Error('doctrine kernel aborted its own input'); throw doctrineAborted; }},
});
{
  const ex = doctrineInstance.exports;
  assert.equal(ex.vf_doctrine_abi(), 1, 'doctrine kernel ABI generation changed');
  const reserved = ex.vf_reserved_below();
  assert.ok(reserved <= DOCTRINE_SCRATCH, `doctrine module reserves ${reserved} bytes and overlaps the host scratch at ${DOCTRINE_SCRATCH}`);
  ex.memory.grow(2);
  const out = new Float64Array(ex.memory.buffer, DOCTRINE_SCRATCH, 2);
  const same = (a, b) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));

  // angular_control against the shipped reference across the hold branch, the
  // velocity-heading branch, both damping profiles and the clamp — the first
  // call runs hypot, atan2, sin and cos through the imports in one pass.
  const heavyBit = type => pacingRef.profiles[type] && pacingRef.profiles[type].hull >= 1.8 ? 1 : 0;
  const controlCases = [
    [1.0, 0.05, 0.05, NaN, 0.5, 0.4, 'cruiser', false], // heavy hold
    [1.0, 300, -120, NaN, 0.5, 0.4, 'battleship', false], // heading from velocity
    [2.0, 0.01, 0.0, NaN, 0.9, 0.3, 'flagship', true], // |error| < .025 pin
    [0.4, 12, 40, 1.25, 0.72, 0.85, 'fighter', true], // finite facing, light agile
    [NaN, Infinity, -Infinity, NaN, NaN, NaN, 'bastion', true], // corner soup
    [3.0, 0, 0, NaN, 0.44, 0.32, 'spear', false],
    [0.7, -40, 90, NaN, 0.62, 0.55, 'no-such-type', true], // missing profile
  ];
  for (const [angle, vx, vy, facing, maxSpeed, maxTurn, type, agile] of controlCases) {
    ex.angular_control(angle, vx, vy, facing, maxSpeed, maxTurn, heavyBit(type), agile ? 1 : 0, DOCTRINE_SCRATCH);
    const want = pacingRef.angularControl(angle, vx, vy, facing, maxSpeed, maxTurn, type, agile);
    assert.ok(same(out[0], want.omega) && same(out[1], want.damping),
      `angular_control(${[angle, vx, vy, facing, maxSpeed, maxTurn, type, agile]}) = ${out[0]},${out[1]} vs ${want.omega},${want.damping}`);
  }

  // capital_spacing against the shipped reference, including NaN hulls.
  for (const [s, t, d, doctrineTable] of [
    [{r: 34, type: 'destroyer'}, {r: 30, type: 'cruiser'}, {range: 2400}, undefined],
    [{r: 34, type: 'carrier', droneTender: true}, {r: 30, type: 'frigate'}, {range: 2400}, {range: 0.3}],
    [{r: 22, type: 'bastion'}, {r: 12, type: 'bomber'}, {range: 120}, {range: NaN}],
    [{r: NaN, type: 'spear'}, {r: 30, type: 'spear'}, {range: Infinity}, {range: null}],
  ]) {
    const got = ex.capital_spacing(s.r, t.r, d.range, doctrineTable?.range ?? 0.58,
      s.type === 'carrier' || s.droneTender || s.biterBroodship ? 1 : 0);
    const want = capitalRef.spacing(s, t, d, doctrineTable);
    assert.ok(same(got, want), `capital_spacing vs reference: ${got} vs ${want}`);
  }

  // capital_tighten: the untouched `base` branch, the pulled-in branch and the
  // guardian/escort stand-off, all bit-compared against the reference.
  const ships = {
    line: {r: 34, type: 'destroyer', team: 0},
    guardian: {r: 40, type: 'carrier', droneTender: true, team: 0},
    contact: {alive: true, r: 30, x: 0, y: 0},
    escort: {alive: true, r: 30, x: 100, y: 0, team: 0, transit: false, warp: 0},
  };
  const tightenCases = [
    [ships.line, 1800, 10, null], // extent 1800 > reach: pulled in
    [ships.line, 400, 0, null], // untouched branch
    [ships.guardian, 1800, 0, ships.escort], // escort stand-off
    [ships.guardian, 1800, 0, null], // guardian without escort
    [ships.line, NaN, 0, null], // NaN base coordinate poisons identically
  ];
  for (const [s, bx, by, esc] of tightenCases) {
    const base = {x: bx, y: by};
    const d = {range: 2400};
    const guardian = s.type === 'carrier' || s.droneTender || s.biterBroodship ? 1 : 0;
    const escortBit = guardian && esc?.alive && esc !== s && esc.team === s.team && !esc.transit
      && esc.warp <= 0 && esc.r >= 20 ? 1 : 0;
    const changed = ex.capital_tighten(s.r, ships.contact.r, d.range, 0.58, bx, by,
      ships.contact.x, ships.contact.y, guardian, escortBit,
      esc ? esc.x : 0, esc ? esc.y : 0, esc ? esc.r : 0, DOCTRINE_SCRATCH);
    const want = capitalRef.tighten(s, ships.contact, d, undefined, 'Approach', base, esc);
    if (changed) {
      assert.ok(want !== base, 'kernel pulled a station the reference left alone');
      assert.ok(same(out[0], want.x) && same(out[1], want.y),
        `capital_tighten coordinates ${out[0]},${out[1]} vs ${want.x},${want.y}`);
    } else {
      assert.ok(want === base, `kernel left a station the reference pulled in: ${want.x},${want.y}`);
    }
  }

  // capital_facing: the rotation branch wins over broadside, broadside adds
  // side * PI/2, a far target reports the reference's null.
  const facingCases = [
    [0, 0, 100, 0, 1000, 1, true, false, 1],
    [0, 0, 100, 0, 1000, 0, false, true, 1],
    [0, 0, 100, 0, 1000, 0, false, true, -1],
    [0, 0, 5000, 0, 1000, 0, false, true, 1], // out of broadside reach -> null
    [NaN, 0, Infinity, 0, 1000, 0, false, true, 1],
  ];
  for (const [sx, sy, tx, ty, range, rotation, hasRot, broadside, side] of facingCases) {
    const valid = ex.capital_facing(sx, sy, tx, ty, range, hasRot ? rotation : 0, hasRot ? 1 : 0,
      broadside ? 1 : 0, side, DOCTRINE_SCRATCH);
    const want = capitalRef.facing({x: sx, y: sy}, {x: tx, y: ty}, range, hasRot ? rotation : null, broadside, side);
    if (valid) assert.ok(same(out[0], want), `capital_facing ${out[0]} vs ${want}`);
    else assert.ok(want === null, `kernel reported null where the reference returned ${want}`);
  }

  assert.equal(doctrineAborted, null, String(doctrineAborted && doctrineAborted.message));
  assert.ok(doctrineMath.exactHypot > 0 && doctrineMath.exactAtan2 > 0
    && doctrineMath.exactSin > 0 && doctrineMath.exactCos > 0,
    `the browser transcendental imports must be in use, saw ${JSON.stringify(doctrineMath)}`);
  reports.push({module: 'vf-wasm-doctrine', bytes: doctrineBytes.length, reservedBelow: reserved,
    codeBytes: Object.fromEntries(doctrine.codeBytes)});
}

// ----------------------------------------------------- module 5: frontline ----
// The frontline and fleet-teamwork kernels: one artifact for both
// `15-frontline.js` and `17-fleet-teamwork.js`. The oracle is those two
// shipped modules with their own bridges disabled, exactly as the doctrine
// smoke does.
process.env.VF_DISABLE_FRONTLINE_KERNEL_WASM = '1';
process.env.VF_DISABLE_TEAMWORK_KERNEL_WASM = '1';
const frontlineRef = createRequire(import.meta.url)('../modular/js/15-frontline.js');
const teamworkRef = createRequire(import.meta.url)('../modular/js/17-fleet-teamwork.js');
assert.equal(frontlineRef.kernels().engine, 'js-reference', 'the frontline reference oracle must run pure JavaScript');
assert.equal(teamworkRef.kernels().engine, 'js-reference', 'the teamwork reference oracle must run pure JavaScript');

const frontlineBytes = fs.readFileSync(path.join(root, ARTIFACTS, 'vf_kernels_frontline_wasm.wasm'));
const frontline = structure(frontlineBytes);
assert.deepEqual(frontline.imports.map(entry => `${entry.module}.${entry.field}`).sort(),
  ['env.abort', 'vf.exactCos', 'vf.exactHypot', 'vf.exactSin'],
  'the frontline kernel must import exactly the browser transcendentals it uses and the host trap');
assert.deepEqual(frontline.shape, ['function:fl_advance', 'function:fl_approach',
  'function:fl_assignment_index', 'function:fl_capture', 'function:fl_combat_position',
  'function:fl_contact_weight', 'function:fl_patrol', 'function:fl_plan', 'function:fl_select',
  'function:fl_wing_lane', 'function:tw_approach', 'function:tw_decision', 'function:tw_plan',
  'function:tw_weights', 'function:vf_frontline_abi', 'function:vf_reserved_below', 'memory:memory'],
  'the frontline kernel export surface changed shape');
for (const kernel of ['fl_select', 'fl_plan', 'tw_plan', 'tw_weights', 'tw_decision']) {
  const size = frontline.codeBytes.get(kernel);
  assert.ok(size >= 128, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}
for (const kernel of ['fl_advance', 'fl_patrol', 'fl_capture', 'fl_wing_lane', 'fl_approach',
  'fl_combat_position', 'fl_contact_weight', 'fl_assignment_index', 'tw_approach']) {
  const size = frontline.codeBytes.get(kernel);
  assert.ok(size >= 32, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}

const FL_SCRATCH = 65536, TW_DECISION = 65552, FL_ARENA = 69632;
let frontlineAborted = null;
const frontlineMath = {exactHypot: 0, exactSin: 0, exactCos: 0};
const flInstance = new WebAssembly.Instance(new WebAssembly.Module(frontlineBytes), {
  vf: {
    exactHypot(x, y) { frontlineMath.exactHypot++; return Math.hypot(x, y); },
    exactSin(x) { frontlineMath.exactSin++; return Math.sin(x); },
    exactCos(x) { frontlineMath.exactCos++; return Math.cos(x); }
  },
  env: {abort() { frontlineAborted = Error('frontline kernel aborted its own input'); throw frontlineAborted; }},
});
{
  const ex = flInstance.exports;
  assert.equal(ex.vf_frontline_abi(), 1, 'frontline kernel ABI generation changed');
  const reserved = ex.vf_reserved_below();
  assert.ok(reserved <= FL_SCRATCH, `frontline module reserves ${reserved} bytes and overlaps the host scratch at ${FL_SCRATCH}`);
  ex.memory.grow(4); // the smokes below address the arena the bridges use
  const F = new Float64Array(ex.memory.buffer);
  const same = (a, b) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));
  const pairOk = (want, label) => assert.ok(
    same(F[FL_SCRATCH / 8], want.x) && same(F[FL_SCRATCH / 8 + 1], want.y),
    `${label}: ${F[FL_SCRATCH / 8]},${F[FL_SCRATCH / 8 + 1]} vs ${want.x},${want.y}`);

  // Scalars against the shipped frontline reference, across doctrine kinds.
  const ship = {id: 4211, r: 34, x: -1200, y: 900, team: 1, group: {id: 77}};
  const tiny = {id: 907, r: 8, x: 350, y: -1100, team: 0};
  const target = {id: 5150, x: 400, y: -600};
  const anchor = {id: 9, x: 300, y: 250, r: 1400};
  for (const s of [ship, tiny]) {
    ex.fl_advance(s.id, s.r, s.x, s.y, target.x, target.y, FL_SCRATCH);
    pairOk(frontlineRef.advance(s, target), `fl_advance ${s.id}`);
    ex.fl_patrol(s.id, anchor.x, anchor.y, anchor.r, 987654.25, FL_SCRATCH);
    pairOk(frontlineRef.patrol(s, anchor, 987654.25), `fl_patrol ${s.id}`);
    ex.fl_capture(s.team ? 1 : 0, s.id, s.r, anchor.x, anchor.y, anchor.r, FL_SCRATCH);
    pairOk(frontlineRef.capture(s, anchor), `fl_capture ${s.id}`);
  }
  const kindCode = kind => kind === 'pair' ? 1 : kind === 'flank' ? 2 : kind === 'focus' ? 3 : 0;
  const wingOf = s => Number.isSafeInteger(s.group?.id) ? s.group.id : Math.floor(s.id / 12);
  for (const key of ['generic', 'stormglass', 'loom', 'inertial', 'imperium', 'xenohive']) {
    const p = frontlineRef.doctrine(key);
    const wl = ex.fl_wing_lane(wingOf(ship), kindCode(p.kind));
    ex.fl_approach(ship.x, ship.y, target.x, target.y, wl, p.width, ship.id, FL_SCRATCH);
    pairOk(frontlineRef.approach(ship, target, anchor, key), `fl_approach ${key}`);
    const wantC = frontlineRef.combatPosition(ship, target, 900, key);
    if (p.kind === 'broadside') { assert.ok(wantC === null, `${key} must keep the reference's broadside null`); continue; }
    ex.fl_combat_position(ship.team ? 1 : 0, target.x, target.y, wl, p.angle, 900, FL_SCRATCH);
    pairOk(wantC, `fl_combat_position ${key}`);
  }
  for (const key of ['generic', 'inertial', 'machine', 'veyra']) {
    const ctx = frontlineRef.targetContext(ship, key);
    assert.ok(same(ex.fl_contact_weight(ctx.cell, target.id, ctx.focus ? 1 : 0),
      frontlineRef.contactWeight(ctx, target)), `fl_contact_weight ${key}`);
    const kind = frontlineRef.doctrine(key).kind, wing = wingOf(ship);
    const cell = kind === 'focus' ? Math.floor(wing / 3) : kind === 'pair' ? Math.floor(wing / 2) : wing;
    const ids = [11, 22, 33, 44, 55, 66, 77];
    assert.equal(ids[ex.fl_assignment_index(cell, ids.length)],
      frontlineRef.assignment(ship, ids, key), `fl_assignment_index ${key}`);
  }

  // Bulk select/plan over a candidate field, compared with the reference.
  const team = 0, system = 0;
  const anchor2 = {id: 3, x: 500, y: -400, r: 1800};
  const candidates = [];
  for (let i = 1; i <= 240; i++) candidates.push({
    id: i, team: i % 3 === 0 ? 1 : 0, alive: i % 17 !== 0, transit: i % 23 === 0,
    warp: i % 29 === 0 ? 1.5 : 0, systemId: i % 5, r: i % 7 === 0 ? 8 : 20 + (i % 40),
    x: ((i * 7919) % 26000) - 13000, y: ((i * 104729) % 26001) - 13000,
  });
  {
    const n = candidates.length;
    for (let i = 0; i < n; i++) {
      const s = candidates[i], r = FL_ARENA + i * 40;
      F[r / 8] = s.x; F[(r + 8) / 8] = s.y; F[(r + 16) / 8] = s.r; F[(r + 24) / 8] = s.id;
      F[(r + 32) / 8] = s.alive && s.team !== team && !s.transit && !(s.warp > 0) && s.systemId === system ? 1 : 0;
    }
    const index = ex.fl_select(FL_ARENA, n, anchor2.x, anchor2.y);
    const wantSel = frontlineRef.select(candidates, team, system, anchor2);
    assert.ok(index < 0 ? wantSel === null : candidates[index] === wantSel,
      `fl_select: ${index} vs ${wantSel && wantSel.id}`);
    let m = 0;
    for (const s of candidates) {
      if (!(s.alive && s.team !== team && !s.transit && !(s.warp > 0) && s.systemId === system)) continue;
      const r = FL_ARENA + m * 32;
      F[r / 8] = s.x; F[(r + 8) / 8] = s.y; F[(r + 16) / 8] = s.r; F[(r + 24) / 8] = s.id; m++;
    }
    const tmp = FL_ARENA + m * 32, out = tmp + m * 48;
    const count = ex.fl_plan(FL_ARENA, m, anchor2.x, anchor2.y, tmp, out);
    const wantPlan = frontlineRef.plan(candidates, team, system, anchor2);
    assert.equal(count, wantPlan.length, 'fl_plan contact count changed');
    for (let i = 0; i < count; i++) {
      assert.ok(same(F[(out + i * 8) / 8], wantPlan[i]), `fl_plan order ${i}`);
    }
  }

  // Fleet planning, weights, decision and approach against the teamwork
  // reference. Ships carry component masses, structures, weapon states,
  // bomber types, retreat flags and locks, including off-list lock targets.
  const anchor3 = {id: 5, x: 900, y: -250, r: 1500};
  const sensorRange = s => 600 + (s.id % 5) * 120;
  const tCandidates = [];
  for (let i = 1; i <= 150; i++) tCandidates.push({
    id: i, team: i % 2, alive: i % 13 !== 0, transit: i % 31 === 0, warp: i % 37 === 0 ? 2 : 0,
    systemId: 0, r: i % 6 === 0 ? 9 : 20 + (i % 50), d: {mass: 24 + (i * 53) % 576},
    structure: i % 11 === 0 ? Math.max(0.2, (i % 10) / 10) : 1,
    systems: {weapons: (i % 9) / 8}, type: i % 19 === 0 ? 'bomber' : 'cruiser',
    retreating: i % 23 === 0 ? true : i % 29 === 0 ? 1 : false,
    x: ((i * 6151) % 24000) - 12000, y: ((i * 8629) % 9000) - 4500,
  });
  for (const s of tCandidates) {
    if (s.id % 4 === 0) s.target = tCandidates[(s.id * 7) % tCandidates.length];
    else if (s.id % 9 === 0) s.target = {id: 90000 + s.id, team: 1 - s.team, alive: true, x: s.x + 300, y: s.y + 300};
  }
  let twWant;
  {
    const n = tCandidates.length;
    const availOf = s => s?.alive && !s.transit && !(s.warp > 0) && s.systemId === system
      && Number.isFinite(s.x) && Number.isFinite(s.y)
      && Math.hypot(s.x - anchor3.x, s.y - anchor3.y) <= teamworkRef.SEARCH_RADIUS;
    for (let i = 0; i < n; i++) {
      const s = tCandidates[i], t = s.target ?? null, r = FL_ARENA + i * 152;
      let sensor = 0, targetId = 0, tx = 0, ty = 0, tavail = 0, tours = 0;
      if (t != null) {
        tours = t.team === team ? 1 : 0;
        tavail = availOf(t) ? 1 : 0;
        if (!tours && tavail) sensor = sensorRange(s);
        targetId = t.id; tx = t.x; ty = t.y;
      }
      F[r / 8] = s.id; F[(r + 8) / 8] = s.x; F[(r + 16) / 8] = s.y; F[(r + 24) / 8] = s.r;
      F[(r + 32) / 8] = s.d?.mass || 72; F[(r + 40) / 8] = s.structure ?? 1; F[(r + 48) / 8] = s.systems?.weapons ?? 1;
      F[(r + 56) / 8] = sensor;
      F[(r + 72) / 8] = targetId; F[(r + 80) / 8] = tx; F[(r + 88) / 8] = ty;
      F[(r + 96) / 8] = availOf(s) ? 1 : 0; F[(r + 104) / 8] = s.team === team ? 1 : 0;
      F[(r + 112) / 8] = tavail; F[(r + 120) / 8] = tours;
      F[(r + 128) / 8] = s.retreating ? 1 : 0; F[(r + 136) / 8] = s.retreating === true ? 1 : 0;
      F[(r + 144) / 8] = s.type === 'bomber' ? 1 : 0;
    }
    const tmp = FL_ARENA + n * 152, out = tmp + n * 80 + 216;
    const count = ex.tw_plan(FL_ARENA, n, anchor3.y, tmp, out);
    twWant = teamworkRef.plan(tCandidates, team, system, anchor3, sensorRange);
    assert.equal(count, twWant.contacts.length, 'tw_plan enemy count changed');
    for (let i = 0; i < 9; i++) {
      assert.ok(same(F[(out + 8 + i * 8) / 8], twWant.pressure[i]), `tw_plan pressure ${i}`);
      assert.ok(same(F[(out + 80 + i * 8) / 8], twWant.friendly[i]), `tw_plan friendly ${i}`);
      assert.equal(F[(out + 152 + i * 8) / 8], twWant.lanes[i].length, `tw_plan lane count ${i}`);
      const a = F[(out + 224 + i * 16) / 8], e = F[(out + 224 + i * 16 + 8) / 8];
      const got = a === 0 ? null : [a, e], want = twWant.supports[i];
      assert.ok((got === null) === (want === null)
        && (got === null || (same(got[0], want[0]) && same(got[1], want[1]))),
      `tw_plan supports ${i}: ${got} vs ${want}`);
    }
    let base = (out + 368) / 8;
    for (let i = 0; i < 9; i++) for (const id of twWant.lanes[i]) {
      assert.ok(same(F[base], id), `tw_plan lane id lane ${i}`); base++;
    }
    for (let i = 0; i < count; i++) {
      assert.ok(same(F[(out + 368 + n * 8) / 8 + i], twWant.contacts[i]), `tw_plan contacts ${i}`);
    }

    // tw_weights: the reference laneWeight transcription across gaps.
    const occupied = i => i >= 0 && i < 9 && twWant.lanes[i].length > 0;
    const laneW = (i, gap, reserve) => {
      if (!occupied(i) && !occupied(i - 1) && !occupied(i + 1)) return 0;
      if (reserve) return (1 + twWant.pressure[i]) / (1 + twWant.friendly[i]);
      const pressure = twWant.pressure[i] + .3 * ((twWant.pressure[i - 1] || 0) + (twWant.pressure[i + 1] || 0));
      return 1 / (1 + pressure * gap);
    };
    const W = FL_ARENA, res = W + 216;
    for (let i = 0; i < 9; i++) {
      F[(W + i * 8) / 8] = twWant.pressure[i];
      F[(W + 72 + i * 8) / 8] = twWant.friendly[i];
      F[(W + 144 + i * 8) / 8] = twWant.lanes[i].length;
    }
    for (const gap of [1, 2.4, .65, 1.05]) {
      ex.tw_weights(W, W + 72, W + 144, gap, res);
      let breachTotal = 0, reserveTotal = 0;
      for (let i = 0; i < 9; i++) {
        const b = laneW(i, gap, false), r = laneW(i, gap, true);
        assert.ok(same(F[res / 8 + i], b), `tw_weights breach ${i} gap ${gap}`);
        assert.ok(same(F[(res + 72) / 8 + i], r), `tw_weights reserve ${i} gap ${gap}`);
        breachTotal += b; reserveTotal += r;
      }
      assert.ok(same(F[(res + 144) / 8], breachTotal) && same(F[(res + 152) / 8], reserveTotal),
        `tw_weights totals gap ${gap} changed`);
    }

    // tw_decision: the same packing the bridge performs, over ships on both
    // sides of the reserve line and several profiles (each profile's own
    // gap re-weights the lanes, exactly as the reference's weights() does),
    // versus the reference.
    const requests = [];
    twWant.supports.forEach((pair, i) => { if (pair) requests.push([i, pair[0], pair[1]]); });
    for (const key of ['generic', 'loom', 'inertial', 'xenohive', 'federation']) {
      const p = teamworkRef.profile(key);
      const breach = [], reserveW = [];
      let breachTotal = 0, reserveTotal = 0;
      for (let i = 0; i < 9; i++) {
        breach.push(laneW(i, p.gap, false)); reserveW.push(laneW(i, p.gap, true));
        breachTotal += breach[i]; reserveTotal += reserveW[i];
      }
      for (const s of tCandidates.filter((_, i) => i % 7 === 0)) {
        const reserveBit = (anchor3.x - s.x) * (s.team ? -1 : 1) > 2500;
        const wing = wingOf(s), cell = Math.floor(wing / p.cell);
        const w = reserveBit ? reserveW : breach;
        for (let i = 0; i < 9; i++) {
          F[(W + i * 8) / 8] = w[i];
          F[(W + 72 + i * 8) / 8] = twWant.lanes[i].length;
        }
        for (let i = 0; i < requests.length; i++) {
          const q = W + 144 + i * 24;
          F[q / 8] = requests[i][0]; F[(q + 8) / 8] = requests[i][1]; F[(q + 16) / 8] = requests[i][2];
        }
        const kind = ex.tw_decision(cell, p.support, s.r < 20 ? 1 : 0, twWant.site,
          reserveBit ? reserveTotal : breachTotal, W, W + 72, W + 144, requests.length, TW_DECISION);
        const o = TW_DECISION / 8;
        const want = teamworkRef.decision(s, twWant, key, anchor3);
        if (want === null) { assert.equal(kind, 0, `tw_decision ${key}/${s.id} should be null`); continue; }
        assert.notEqual(kind, 0, `tw_decision ${key}/${s.id} nulled a reference decision`);
        if (want.kind === 'support') {
          assert.equal(kind, 1, `tw_decision ${key}/${s.id} support kind`);
          assert.ok(same(F[o], want.lane) && same(F[o + 1], want.sourceLane)
            && same(F[o + 2], want.allyId) && same(F[o + 3], want.targetId),
          `tw_decision ${key}/${s.id} support payload`);
        } else {
          assert.equal(kind, 2, `tw_decision ${key}/${s.id} attack kind`);
          assert.ok(same(F[o], want.lane) && same(F[o + 1], want.sourceLane)
            && same(twWant.lanes[F[o + 1]][F[o + 3]], want.targetId),
          `tw_decision ${key}/${s.id} attack payload`);
        }
      }
    }
  }
  ex.tw_approach(ship.x, ship.y, target.x, target.y, anchor.x, anchor.y, 7, 2, FL_SCRATCH);
  pairOk(teamworkRef.approach(ship, target, anchor, {lane: 7, sourceLane: 2}), 'tw_approach');

  assert.equal(frontlineAborted, null, String(frontlineAborted && frontlineAborted.message));
  assert.ok(frontlineMath.exactHypot > 0 && frontlineMath.exactSin > 0 && frontlineMath.exactCos > 0,
    `the browser transcendental imports must be in use, saw ${JSON.stringify(frontlineMath)}`);
  reports.push({module: 'vf-wasm-frontline', bytes: frontlineBytes.length, reservedBelow: reserved,
    codeBytes: Object.fromEntries(frontline.codeBytes)});
}

// -------------------------------------------------------- module 6: combat ----
// The warship-combat kernels: the threat forecast, the threat-field
// evaluation pass, the evasion turn and the bridge-redundancy search. The
// oracle is the shipped module with its own bridge disabled, exactly as the
// other smokes do.
process.env.VF_DISABLE_COMBAT_KERNEL_WASM = '1';
const combatRef = createRequire(import.meta.url)('../modular/js/13-combat-refinement.js');
assert.equal(combatRef.kernels().engine, 'js-reference', 'the combat reference oracle must run pure JavaScript');

const combatBytes = fs.readFileSync(path.join(root, ARTIFACTS, 'vf_kernels_combat_wasm.wasm'));
const combat = structure(combatBytes);
assert.deepEqual(combat.imports.map(entry => `${entry.module}.${entry.field}`).sort(),
  ['env.abort', 'vf.exactHypot'],
  'the combat kernel must import exactly the browser Math.hypot and the host trap');
assert.deepEqual(combat.shape, ['function:ce_evade', 'function:cr_scan', 'function:ct_scan',
  'function:ct_time', 'function:vf_combat_abi', 'function:vf_reserved_below', 'memory:memory'],
  'the combat kernel export surface changed shape');
for (const kernel of ['ct_scan', 'cr_scan']) {
  const size = combat.codeBytes.get(kernel);
  assert.ok(size >= 128, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}
for (const kernel of ['ct_time', 'ce_evade']) {
  const size = combat.codeBytes.get(kernel);
  assert.ok(size >= 48, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}

const CT_SCRATCH = 65536, CT_ARENA = 69632, CT_STRIDE = 56;
let combatAborted = null;
const combatMath = {exactHypot: 0};
const ctInstance = new WebAssembly.Instance(new WebAssembly.Module(combatBytes), {
  vf: {exactHypot(x, y) { combatMath.exactHypot++; return Math.hypot(x, y); }},
  env: {abort() { combatAborted = Error('combat kernel aborted its own input'); throw combatAborted; }},
});
{
  const ex = ctInstance.exports;
  assert.equal(ex.vf_combat_abi(), 1, 'combat kernel ABI generation changed');
  const reserved = ex.vf_reserved_below();
  assert.ok(reserved <= CT_SCRATCH, `combat module reserves ${reserved} bytes and overlaps the host scratch at ${CT_SCRATCH}`);
  ex.memory.grow(4); // the smokes below address the arena the bridge uses
  const F = new Float64Array(ex.memory.buffer), I = new Int32Array(ex.memory.buffer);
  const same = (a, b) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));
  const tripleOk = (hit, want, label) => {
    if (want === null) {
      assert.equal(hit, 0, `${label}: kernel hit where the reference returned null`);
      return;
    }
    assert.equal(hit, 1, `${label}: kernel missed where the reference hit`);
    assert.ok(same(F[CT_SCRATCH / 8], want.time) && same(F[CT_SCRATCH / 8 + 1], want.x)
      && same(F[CT_SCRATCH / 8 + 2], want.y), `${label}: triple changed`);
  };

  // ct_time across guards and body branches.
  const ships = [{id: 4211, team: 0, x: 0, y: 0, vx: 10, vy: 10, r: 34, d: {hp: 200}},
    {id: 907, team: 1, x: 350, y: -1100, vx: -40, vy: 25, r: 8, d: {hp: 20}}];
  const shots = [{x: 100, y: 0, vx: -400, vy: 0, r: 4, damage: 12, maxAge: 1, age: .1},
    {x: 900, y: -1100, vx: -600, vy: 0, r: 6, blastRadius: 40, damage: 30},
    {x: 100, y: 0, vx: 0.3, vy: 0.4}, {x: 100, y: 0, vx: -400, vy: 0, maxAge: .2},
    {x: 100, y: 0, vx: -400, vy: 0, r: '4', damage: '9'}];
  for (const s of ships) for (const p of shots) {
    if (p.team === s.team || p.source === s.id || p._gone || p._intercepted) continue;
    const want = combatRef.threatTime(s, p);
    const life = (p.maxAge ?? Infinity) - (p.age || 0);
    const pad = s.r + (p.r || 0) + 6 + (p.blastRadius || 0) * .25;
    const hit = ex.ct_time(s.x, s.y, s.vx, s.vy, p.x, p.y, p.vx, p.vy, life, pad, CT_SCRATCH);
    tripleOk(hit, want, `ct_time ${s.id}/${p.x}`);
  }

  // ct_scan over packed rows in list order against the reference evaluation.
  const rounds = [];
  for (let i = 0; i < 180; i++) rounds.push({
    x: ((i * 7919) % 24000) - 12000, y: ((i * 4099) % 18000) - 9000,
    vx: ((i * 131) % 900) - 450, vy: ((i * 257) % 700) - 350,
    r: i % 11 === 0 ? 9 : 4 + (i % 8), blastRadius: i % 7 === 0 ? 30 : 0,
    damage: (i * 13) % 40, maxAge: i % 9 === 0 ? 1 : undefined, age: (i % 5) * .05});
  const s2 = {id: 31, team: 0, x: 250, y: -180, vx: -90, vy: 55, r: 40, d: {hp: 300}};
  for (let k = 0; k < 60; k++) {
    const p = rounds[k], r = CT_ARENA + k * CT_STRIDE;
    F[r / 8] = p.x; F[(r + 8) / 8] = p.y; F[(r + 16) / 8] = p.vx; F[(r + 24) / 8] = p.vy;
    F[(r + 32) / 8] = (p.maxAge ?? Infinity) - (p.age || 0);
    F[(r + 40) / 8] = s2.r + (p.r || 0) + 6 + (p.blastRadius || 0) * .25;
    F[(r + 48) / 8] = (p.damage || 0) / Math.max(1, s2.d.hp);
  }
  let wantBest = null, score = Infinity;
  for (let k = 0; k < 60; k++) {
    const hit = combatRef.threatTime(s2, rounds[k]);
    if (!hit) continue;
    const value = hit.time / (1 + Math.min(3, (rounds[k].damage || 0) / Math.max(1, s2.d.hp)) * .15);
    if (value < score) { score = value; wantBest = {k, ...hit}; }
  }
  const best = ex.ct_scan(CT_ARENA, 60, s2.x, s2.y, s2.vx, s2.vy, CT_SCRATCH);
  assert.equal(best, wantBest === null ? -1 : wantBest.k, 'ct_scan winner index changed');
  if (wantBest) tripleOk(1, wantBest, 'ct_scan triple');

  // ce_evade across the commit window, the offset/drift/parity branches and
  // the NaN-speed fallback.
  for (const [p, s, pilotInit, tx, ty, now] of [
    [{vx: 300, vy: 400}, {id: 3, vx: 0, vy: 0}, {evadeUntil: 0}, 60, 80, 10],
    [{vx: 0, vy: 0}, {id: 4, vx: 30, vy: 40}, {evadeUntil: 0}, 60, 80, 10],
    [{vx: NaN, vy: NaN}, {id: 4, vx: 30, vy: 40}, {evadeUntil: 0}, 60, 80, 10],
    [{vx: 100, vy: 0}, {id: 5, vx: 0, vy: 0}, {evadeUntil: 20, evadeX: 0, evadeY: 1}, 0, 0, 10],
    [{vx: 0, vy: -200}, {id: NaN, vx: 0, vy: 0}, {evadeUntil: 0}, 5, -60, 10],
  ]) {
    const pilot = {...pilotInit};
    const wantOut = combatRef.evade(s, pilot, {p, x: tx, y: ty}, 100, -50, 700, now);
    const pilot2 = {...pilotInit};
    const side = ex.ce_evade(p.vx, p.vy, tx, ty, s.vx, s.vy, pilot2.evadeX, pilot2.evadeY,
      now < (pilot2.evadeUntil || 0) ? 1 : 0, s.id % 2 ? 1 : 0, CT_SCRATCH);
    const nx = F[CT_SCRATCH / 8], ny = F[CT_SCRATCH / 8 + 1];
    assert.ok(same(nx * side, pilot.evadeX) && same(ny * side, pilot.evadeY),
      `ce_evade vector ${p.vx},${p.vy} vs reference`);
    assert.ok(same(wantOut.vx, 100 * .45 + nx * side * 700)
      && same(wantOut.vy, -50 * .45 + ny * side * 700), 'ce_evade returned velocity changed');
  }

  // cr_scan on a dense hull with one bridge against the reference rebuild.
  const W = 30, H = 22, parts = [], cells = new Int32Array(W * H).fill(-1);
  const add = (x, y, kind) => {
    const index = parts.length;
    parts.push({kind, x, y, rotation: 0, w: 1, h: 1});
    if (x >= 0 && y >= 0 && x < W && y < H) cells[x + y * W] = index;
  };
  for (let y = 3; y < 17; y++) for (let x = 4; x < 24; x++) add(x, y, (x * 7 + y * 13) % 11 === 0 ? 'armor' : 'frame');
  add(14, 9, 'bridge');
  const bp = {shipClass: 'cruiser', width: W, height: H, parts};
  const C = {analyze: () => ({cells}), size: p => ({w: p.w, h: p.h}), normalize: b => b};
  const before = bp.parts.slice();
  const rebuilt = combatRef.reinforceBlueprint(bp, C);
  assert.notEqual(rebuilt, bp, 'the reference must find a second bridge on this hull');
  const removed = new Set(before.filter(part => !rebuilt.parts.includes(part)));
  const added = rebuilt.parts[rebuilt.parts.length - 1];
  for (let i = 0; i < W * H; i++) I[(CT_ARENA >> 2) + i] = cells[i];
  const bitsAt = CT_ARENA + W * H * 4;
  const structure = new Set(['frame', 'armor', 'heavyArmor', 'corridor']);
  for (let i = 0; i < parts.length; i++) I[(bitsAt >> 2) + i] = structure.has(parts[i].kind) ? 3 : 0;
  const found = ex.cr_scan(CT_ARENA, W * H, bitsAt, parts.length, W, H, 1, 14, 9, CT_SCRATCH);
  assert.equal(found, 1, 'cr_scan must find the reference slot');
  const o = CT_SCRATCH >> 2;
  assert.ok(same(I[o], added.x) && same(I[o + 1], added.y), 'cr_scan slot coordinates changed');
  assert.deepEqual(new Set([I[o + 2], I[o + 3], I[o + 4], I[o + 5]].map(i => before[i])), removed,
    'cr_scan must replace the reference parts');
  // An empty hull answers no slot, like the reference returning the input.
  for (let i = 0; i < W * H; i++) I[(CT_ARENA >> 2) + i] = -1;
  assert.equal(ex.cr_scan(CT_ARENA, W * H, bitsAt, parts.length, W, H, 0, 0, 0, CT_SCRATCH), 0,
    'cr_scan must report no slot on an empty hull');

  assert.equal(combatAborted, null, String(combatAborted && combatAborted.message));
  assert.ok(combatMath.exactHypot > 0, `the browser Math.hypot import must be in use, saw ${combatMath.exactHypot}`);
  reports.push({module: 'vf-wasm-combat', bytes: combatBytes.length, reservedBelow: reserved,
    codeBytes: Object.fromEntries(combat.codeBytes)});
}

// ---------------------------------------------------------- module 7: tick ----
// The tick-core kernels: the swept rock scan, the elliptical shield test, the
// voxel hull trace, and the two integration kernels. `03-main.js` is a
// browser module (it touches `document`), so this smoke cannot require it
// the way the combat smoke does. The oracle below is instead a verbatim
// transcription of the shipped reference bodies — `segCircle`, the rock
// loop of `updateRounds`, the numeric body of `rayShield`, `slabTrace`,
// `traceVoxelRows`, `traceHullWide`, and the scalar glue of
// `integrateThrusters` and the legacy inertial tail — evaluated with the
// same browser Math the kernel imports.
const segCircleRef = (x, y, ex, ey, cx, cy, r) => {
  const dx = ex - x, dy = ey - y, ox = x - cx, oy = y - cy, A = dx * dx + dy * dy, C = ox * ox + oy * oy - r * r;
  if (C < -.001) return 0;
  if (A < 1e-14) return Infinity;
  const B = ox * dx + oy * dy;
  if (B >= 0) return Infinity;
  const det = B * B - A * C;
  if (det < 0) return Infinity;
  const t = (-B - Math.sqrt(det)) / A;
  return t >= -1e-7 && t <= 1 ? Math.max(0, t) : Infinity;
};
const clampJ = (v, a, b) => Math.max(a, Math.min(b, v));
const angdiffJ = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const rockScanRef = (rows, p, ex, ey) => {
  let best = 1.000001, index = -1;
  for (const a of rows) {
    if (a.station && a.id === p.siteSource) continue;
    const t = segCircleRef(p.x, p.y, ex, ey, a.x, a.y, a.r + p.r);
    if (t < best) { best = t; index = rows.indexOf(a); }
  }
  return index < 0 ? null : {index, t: best};
};
const shieldRef = (s, banks, ward, p, ex, ey, t0, t1) => {
  const ca = Math.cos(s.angle), sa = Math.sin(s.angle),
    x0 = s.px + (s.x - s.px) * t0, y0 = s.py + (s.y - s.py) * t0,
    x1 = s.px + (s.x - s.px) * t1, y1 = s.py + (s.y - s.py) * t1,
    rx = s.shieldRx + p.r, ry = s.shieldRy + p.r,
    u = ((p.x - x0) * ca + (p.y - y0) * sa) / rx, v = (-(p.x - x0) * sa + (p.y - y0) * ca) / ry,
    ue = ((ex - x1) * ca + (ey - y1) * sa) / rx, ve = (-(ex - x1) * sa + (ey - y1) * ca) / ry,
    dx = ue - u, dy = ve - v, C = u * u + v * v - 1;
  if (C < -.00001) {
    if (ward) {
      const index = (Math.floor((Math.atan2(v, u) + Math.PI / 4 + Math.PI * 2) / (Math.PI / 2))) % 4, b = banks[index];
      if (b.online && b.energy > 0 && b.emitter >= .18) return {kind: 2, t: 0, index};
    }
    return null;
  }
  const A = dx * dx + dy * dy, B = u * dx + v * dy, D = B * B - A * C;
  if (A < 1e-16 || B >= 0 || D < 0) return null;
  const t = (-B - Math.sqrt(D)) / A;
  if (t < 0 || t > 1) return null;
  const index = (Math.floor((Math.atan2(v + dy * t, u + dx * t) + Math.PI / 4 + Math.PI * 2) / (Math.PI / 2))) % 4, b = banks[index];
  return b.online && b.energy > 0 ? {kind: 1, t, index} : null;
};
const slabTraceRef = (ax, ay, bx, by, left, top, right, bottom) => {
  const dx = bx - ax, dy = by - ay;
  let lo = 0, hi = 1, nx = 0, ny = 0;
  if (Math.abs(dx) < 1e-12) { if (ax < left || ax > right) return null; } else {
    let a = (left - ax) / dx, b = (right - ax) / dx, n = -1;
    if (a > b) { [a, b] = [b, a]; n = 1; }
    if (a > lo) { lo = a; nx = n; ny = 0; }
    hi = Math.min(hi, b);
  }
  if (Math.abs(dy) < 1e-12) { if (ay < top || ay > bottom) return null; } else {
    let a = (top - ay) / dy, b = (bottom - ay) / dy, n = -1;
    if (a > b) { [a, b] = [b, a]; n = 1; }
    if (a > lo) { lo = a; nx = 0; ny = n; }
    hi = Math.min(hi, b);
  }
  if (lo > hi || hi < 0 || lo > 1) return null;
  if (!nx && !ny) { const d = Math.hypot(dx, dy) || 1; nx = -dx / d; ny = -dy / d; }
  return {t: Math.max(0, lo), exit: Math.min(1, hi), nx, ny};
};
const traceVoxelRowsRef = (v, ax, ay, bx, by, r, x0, x1, y0, y1) => {
  const dx = bx - ax, dy = by - ay, flatX = Math.abs(dx) < 1e-12, flatY = Math.abs(dy) < 1e-12,
    clip = Math.max(Math.abs(ax), Math.abs(ay), Math.abs(bx), Math.abs(by), Math.abs(r)) < 2 ** 40;
  let best = null;
  for (let y = y0; y <= y1; y++) {
    let enter = 0, exit = 1, normal = 0;
    if (flatY) { if (ay < y - r || ay > y + 1 + r) continue; } else {
      enter = (y - r - ay) / dy; exit = (y + 1 + r - ay) / dy; normal = -1;
      if (enter > exit) { const tmp = enter; enter = exit; exit = tmp; normal = 1; }
    }
    if (enter > 1 || exit < 0 || enter > exit || best && Math.max(0, enter) >= best.t) continue;
    let left = x0, right = x1;
    if (clip) {
      const at = ax + dx * Math.max(0, enter), bt = ax + dx * Math.min(1, exit);
      left = Math.max(left, Math.floor(Math.min(at, bt) - r) - 1);
      right = Math.min(right, Math.floor(Math.max(at, bt) + r) + 1);
    }
    for (let x = left; x <= right; x++) {
      const z = v.top[x + y * v.nx];
      if (z < 0) continue;
      let lo = 0, hi = 1, nx = 0, ny = 0;
      if (flatX) { if (ax < x - r || ax > x + 1 + r) continue; } else {
        let a = (x - r - ax) / dx, b = (x + 1 + r - ax) / dx, n = -1;
        if (a > b) { const tmp = a; a = b; b = tmp; n = 1; }
        if (a > lo) { lo = a; nx = n; }
        hi = Math.min(hi, b);
      }
      if (enter > lo) { lo = enter; nx = 0; ny = normal; }
      hi = Math.min(hi, exit);
      if (lo > hi || hi < 0 || lo > 1) continue;
      const t = Math.max(0, lo);
      if (best && !(t < best.t)) continue;
      if (!nx && !ny) { const d = Math.hypot(dx, dy) || 1; nx = -dx / d; ny = -dy / d; }
      best = {t, exit: Math.min(1, hi), nx, ny, i: x + y * v.nx + z * v.plane, x, y, z};
    }
  }
  return best;
};
const hullTraceRef = (v, s, p, ex, ey, t0, t1) => {
  const ca = Math.cos(s.angle), sa = Math.sin(s.angle),
    px0 = (s.px ?? s.x), py0 = (s.py ?? s.y),
    px = px0 + (s.x - px0) * t0, py = py0 + (s.y - py0) * t0,
    qx = px0 + (s.x - px0) * t1, qy = py0 + (s.y - py0) * t1,
    ax = ((p.x - px) * ca + (p.y - py) * sa) / v.cs + v.nx / 2, ay = (-(p.x - px) * sa + (p.y - py) * ca) / v.cs + v.ny / 2,
    bx = ((ex - qx) * ca + (ey - qy) * sa) / v.cs + v.nx / 2, by = (-(ex - qx) * sa + (ey - qy) * ca) / v.cs + v.ny / 2,
    r = (p.r || 0) / v.cs;
  if (Math.max(ax, bx) + r < 0 || Math.min(ax, bx) - r > v.nx || Math.max(ay, by) + r < 0 || Math.min(ay, by) - r > v.ny) return null;
  const x0 = clampJ(Math.floor(Math.min(ax, bx) - r), 0, v.nx - 1), x1 = clampJ(Math.floor(Math.max(ax, bx) + r), 0, v.nx - 1),
    y0 = clampJ(Math.floor(Math.min(ay, by) - r), 0, v.ny - 1), y1 = clampJ(Math.floor(Math.max(ay, by) + r), 0, v.ny - 1);
  let best = null;
  if ((x1 - x0 + 1) * (y1 - y0 + 1) < 64) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const z = v.top[x + y * v.nx];
      if (z < 0) continue;
      const h = slabTraceRef(ax, ay, bx, by, x - r, y - r, x + 1 + r, y + 1 + r);
      if (h && (!best || h.t < best.t)) best = {...h, i: x + y * v.nx + z * v.plane, x, y, z};
    }
  } else best = traceVoxelRowsRef(v, ax, ay, bx, by, r, x0, x1, y0, y1);
  if (best) { const nx = best.nx, ny = best.ny; best.nx = nx * ca - ny * sa; best.ny = nx * sa + ny * ca; }
  return best;
};
const thrustPreRef = (s, velocity, acceleration, turn, mass, inertia, agile, facing, control) => {
  let ax = (velocity.vx - s.vx) / DT_REF, ay = (velocity.vy - s.vy) / DT_REF;
  const length = Math.hypot(ax, ay);
  if (length > acceleration) { ax *= acceleration / length; ay *= acceleration / length; }
  const heading = Number.isFinite(facing) ? facing
    : Math.hypot(velocity.vx, velocity.vy) > .3 ? Math.atan2(velocity.vy, velocity.vx) : s.angle;
  const driveOmega = s.driveOmega || 0;
  const wantedOmega = control ? control.omega : clampJ(angdiffJ(heading, s.angle) * (agile ? 5 : 3), -turn, turn);
  const torque = (wantedOmega - driveOmega) * (control ? control.damping : 4) * inertia;
  const ca = Math.cos(s.angle), sa = Math.sin(s.angle);
  return [(ax * ca + ay * sa) * mass, (-ax * sa + ay * ca) * mass, torque];
};
const thrustPostRef = (s, force, mass, inertia, driveOmega, comX, comY) => {
  const ca = Math.cos(s.angle), sa = Math.sin(s.angle);
  const vx = s.vx + (force.x * ca - force.y * sa) / mass * DT_REF, vy = s.vy + (force.x * sa + force.y * ca) / mass * DT_REF;
  const spin = driveOmega + force.torque / inertia * DT_REF;
  const impactSpin = (s.impactSpin || 0) * (s.systems.engine === 1 ? FULL_REF : Math.exp(-DT_REF * .8 * s.systems.engine));
  const angle = s.angle + (spin + impactSpin) * DT_REF, omega = angdiffJ(angle, s.angle) / DT_REF;
  const nc = Math.cos(angle), ns = Math.sin(angle), cx = s.comX || 0, cy = s.comY || 0;
  return [vx, vy, spin, impactSpin, angle, omega, (ca - nc) * cx - (sa - ns) * cy, (sa - ns) * cx + (ca - nc) * cy];
};
const inertialRef = (s, accel, turn, facing) => {
  const engine = s.systems.engine, v = s.aiVel;
  let ax = v.vx - s.vx, ay = v.vy - s.vy;
  const al = Math.hypot(ax, ay), max = accel * (.18 + .82 * engine) * DT_REF;
  if (al > max) { ax = ax / al * max; ay = ay / al * max; }
  const vx = s.vx + ax, vy = s.vy + ay;
  const flame = clampJ((al <= max ? al : Math.hypot(ax, ay)) / (max || 1), .12, 1);
  const oldAngle = s.angle, sp = Math.hypot(vx, vy);
  const impactSpin = (s.impactSpin || 0) * (s.systems.engine === 1 ? FULL_REF : Math.exp(-DT_REF * .8 * s.systems.engine));
  let angle = s.angle + impactSpin * DT_REF;
  if (facing !== null) angle += clampJ(angdiffJ(facing, angle), -turn * (.35 + .65 * engine) * DT_REF, turn * (.35 + .65 * engine) * DT_REF);
  else if (sp > .3) angle += clampJ(angdiffJ(Math.atan2(vy, vx), angle), -turn * (.35 + .65 * engine) * DT_REF, turn * (.35 + .65 * engine) * DT_REF);
  const omega = angdiffJ(angle, oldAngle) / DT_REF;
  return [vx, vy, flame, impactSpin, angle, omega];
};
const DT_REF = 1 / 60, FULL_REF = Math.exp(-DT_REF * .8);

const tickBytes = fs.readFileSync(path.join(root, ARTIFACTS, 'vf_kernels_tick_wasm.wasm'));
const tick = structure(tickBytes);
assert.deepEqual(tick.imports.map(entry => `${entry.module}.${entry.field}`).sort(),
  ['env.abort', 'vf.exactAtan2', 'vf.exactCos', 'vf.exactExp', 'vf.exactHypot', 'vf.exactSin'],
  'the tick kernel must import exactly the browser maths it shares with the reference, plus the host trap');
assert.deepEqual(tick.shape, ['function:tk_hulltrace', 'function:tk_inertial', 'function:tk_rocks',
  'function:tk_shield', 'function:tk_thrust_post', 'function:tk_thrust_pre',
  'function:vf_reserved_below', 'function:vf_tick_abi', 'memory:memory'],
  'the tick kernel export surface changed shape');
for (const kernel of ['tk_rocks', 'tk_shield', 'tk_inertial']) {
  const size = tick.codeBytes.get(kernel);
  assert.ok(size >= 256, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}
for (const kernel of ['tk_thrust_pre', 'tk_thrust_post']) {
  const size = tick.codeBytes.get(kernel);
  assert.ok(size >= 128, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}
{
  const size = tick.codeBytes.get('tk_hulltrace');
  assert.ok(size >= 2048, `tk_hulltrace has a ${size}-byte code body; it folded away instead of computing`);
}

const TK_OUT = 65536, TK_BANKS = 66048, TK_ARENA = 69632, TK_STAGE = 262144, TK_ROCK_STRIDE = 24;
let tickAborted = null;
const tickMath = {exactHypot: 0, exactAtan2: 0, exactSin: 0, exactCos: 0, exactExp: 0};
const tickInstance = new WebAssembly.Instance(new WebAssembly.Module(tickBytes), {
  vf: {
    exactHypot(x, y) { tickMath.exactHypot++; return Math.hypot(x, y); },
    exactAtan2(y, x) { tickMath.exactAtan2++; return Math.atan2(y, x); },
    exactSin(x) { tickMath.exactSin++; return Math.sin(x); },
    exactCos(x) { tickMath.exactCos++; return Math.cos(x); },
    exactExp(x) { tickMath.exactExp++; return Math.exp(x); },
  },
  env: {abort() { tickAborted = Error('tick kernel aborted its own input'); throw tickAborted; }},
});
{
  const ex = tickInstance.exports;
  assert.equal(ex.vf_tick_abi(), 1, 'tick kernel ABI generation changed');
  const reserved = ex.vf_reserved_below();
  assert.ok(reserved <= TK_OUT, `tick module reserves ${reserved} bytes and overlaps the host scratch at ${TK_OUT}`);
  if (ex.memory.buffer.byteLength < TK_STAGE + 65536) {
    ex.memory.grow(Math.ceil((TK_STAGE + 65536 - ex.memory.buffer.byteLength) / 65536));
  }
  let F = new Float64Array(ex.memory.buffer), U = new Uint8Array(ex.memory.buffer);
  const same = (a, b) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));
  const sameAt = (o, want, label) => { for (let i = 0; i < want.length; i++) assert.ok(same(F[o + i], want[i]), `${label}: slot ${i} ${want[i]} vs ${F[o + i]}`); };
  let seed = 20261030;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const rg = (a, b) => a + (b - a) * rnd();

  // tk_rocks: packed rows in traversal order against the reference loop,
  // including the station-site guard, the sentinel and first-wins ties.
  for (let caseIndex = 0; caseIndex < 400; caseIndex++) {
    const n = 1 + Math.floor(rnd() * 24);
    const rows = [];
    for (let k = 0; k < n; k++) rows.push({x: rg(-900, 900), y: rg(-900, 900), r: rg(4, 40),
      station: k % 7 === 0, id: k});
    const p = {x: rg(-900, 900), y: rg(-900, 900), r: rg(1, 6), vx: rg(-500, 500), vy: rg(-500, 500), siteSource: (caseIndex % 3) * 7};
    if (caseIndex % 13 === 0) { p.siteSource = undefined; for (const a of rows) a.station = false; }
    const exx = p.x + p.vx * DT_REF, eyy = p.y + p.vy * DT_REF;    for (let k = 0; k < n; k++) {
      const a = rows[k], r = TK_ARENA + k * TK_ROCK_STRIDE;
      F[r / 8] = a.x; F[(r + 8) / 8] = a.y; F[(r + 16) / 8] = a.r;
    }
    const index = ex.tk_rocks(TK_ARENA, n, p.x, p.y, exx, eyy, p.r, TK_OUT);
    const want = rockScanRef(rows, p, exx, eyy);
    assert.equal(index, want === null ? -1 : want.index, `tk_rocks case ${caseIndex} winner changed`);
    if (want) assert.ok(same(F[TK_OUT / 8], want.t), `tk_rocks case ${caseIndex} t changed`);
  }
  // Explicit tie: two identical rocks must keep the first, like strict `<`.
  {
    const p = {x: -300, y: 0, r: 2};
    for (let k = 0; k < 2; k++) {
      const r = TK_ARENA + k * TK_ROCK_STRIDE;
      F[r / 8] = 300; F[(r + 8) / 8] = 60; F[(r + 16) / 8] = 10;
    }
    assert.equal(ex.tk_rocks(TK_ARENA, 2, p.x, p.y, 300, 60, p.r, TK_OUT), 0, 'tk_rocks tie must go to the first row');
  }

  // tk_shield: banks staged online/energy/emitter, ward resolved by the
  // bridge — the smoke resolves them the same way.
  for (let caseIndex = 0; caseIndex < 500; caseIndex++) {
    const s = {px: rg(-400, 400), py: rg(-400, 400), x: rg(-400, 400), y: rg(-400, 400),
      angle: rg(-Math.PI, Math.PI), shieldRx: rg(20, 90), shieldRy: rg(20, 90)};
    const banks = [0, 1, 2, 3].map(() => ({online: rnd() < .8, energy: rg(0, 100), emitter: rnd() < .9 ? 1 : rg(0, .5)}));
    const ward = caseIndex % 5 === 0;
    const p = {x: s.x + rg(-3, 3), y: s.y + rg(-3, 3), r: rg(1, 5)};
    const exx = s.x + rg(-700, 700), eyy = s.y + rg(-700, 700);
    const t0 = caseIndex % 17 === 0 ? rg(0, .5) : 0;
    for (let j = 0; j < 4; j++) {
      const b = banks[j], r = TK_BANKS + j * 24;
      F[r / 8] = b.online ? 1 : 0; F[(r + 8) / 8] = b.energy; F[(r + 16) / 8] = b.emitter;
    }
    const kind = ex.tk_shield(s.px, s.py, s.x, s.y, s.angle, s.shieldRx, s.shieldRy, TK_BANKS, ward ? 1 : 0,
      p.x, p.y, p.r, exx, eyy, t0, 1, TK_OUT);
    const want = shieldRef(s, banks, ward, p, exx, eyy, t0, 1);
    assert.equal(kind, want === null ? 0 : want.kind, `tk_shield case ${caseIndex} kind changed`);
    if (want) {
      assert.ok(same(F[TK_OUT / 8], want.t) && same(F[TK_OUT / 8 + 1], want.index), `tk_shield case ${caseIndex} hit changed`);
    }
  }

  // tk_hulltrace: signed Int8 grids re-staged per call, small pass and row
  // pass both exercised, against the verbatim reference transcription.
  for (let caseIndex = 0; caseIndex < 260; caseIndex++) {
    const big = caseIndex % 2 === 0;
    const v = {nx: big ? 12 + Math.floor(rnd() * 8) : 4 + Math.floor(rnd() * 3),
      ny: big ? 12 + Math.floor(rnd() * 8) : 4 + Math.floor(rnd() * 3),
      plane: 1 + Math.floor(rnd() * 3), cs: rg(2, 6)};
    v.top = new Int8Array(v.nx * v.ny).fill(-1);
    for (let y = 1; y < v.ny - 1; y++) for (let x = 1; x < v.nx - 1; x++) {
      if (rnd() < .45) v.top[x + y * v.nx] = Math.floor(rnd() * (v.plane + 1));
    }
    const s = {x: v.nx * v.cs / 2, y: v.ny * v.cs / 2, angle: caseIndex % 3 === 0 ? rg(-Math.PI, Math.PI) : 0};
    s.px = s.x + rg(-6, 6); s.py = s.y + rg(-6, 6);
    const p = {x: rg(-60, 60), y: rg(-60, 60), r: caseIndex % 4 === 0 ? 0 : rg(1, 4)};
    const exx = rg(v.nx * v.cs - 40, v.nx * v.cs + 40), eyy = rg(v.ny * v.cs - 40, v.ny * v.cs + 40);
    const cells = v.nx * v.ny;
    for (let i = 0; i < cells; i++) U[TK_STAGE + i] = v.top[i];
    const hit = ex.tk_hulltrace(TK_STAGE, v.nx, v.ny, v.plane, v.cs, s.px, s.py, s.x, s.y,
      p.x, p.y, exx, eyy, p.r || 0, s.angle, 0, 1, TK_OUT);
    const want = hullTraceRef(v, s, p, exx, eyy, 0, 1);
    assert.equal(hit, want ? 1 : 0, `tk_hulltrace case ${caseIndex} hit/miss changed`);
    if (want) {
      const wantFields = [want.t, want.exit, want.nx, want.ny, want.i, want.x, want.y, want.z];
      sameAt(TK_OUT / 8, wantFields, `tk_hulltrace case ${caseIndex}`);
    }
  }

  // tk_thrust_pre / tk_thrust_post: drive inputs and integration tail
  // across the facing checks, the pacing-control branch and both engine
  // damping laws.
  for (let caseIndex = 0; caseIndex < 400; caseIndex++) {
    const s = {vx: rg(-200, 200), vy: rg(-200, 200), angle: rg(-Math.PI, Math.PI),
      driveOmega: caseIndex % 3 ? rg(-1, 1) : undefined, impactSpin: caseIndex % 4 ? rg(-2, 2) : undefined,
      systems: {engine: [1, 0, rg(0, 1)][caseIndex % 3]}, comX: caseIndex % 5 ? rg(-20, 20) : undefined, comY: rg(-20, 20)};
    const velocity = {vx: rg(-300, 300), vy: rg(-300, 300)};
    const facing = caseIndex % 6 === 0 ? null : caseIndex % 6 === 1 ? NaN : rg(-Math.PI, Math.PI);
    const agile = caseIndex % 2 === 0;
    const control = caseIndex % 3 === 0 ? {omega: rg(-2, 2), damping: rg(.5, 9)} : null;
    const mass = rg(2, 400), inertia = rg(.5, 9000), turn = rg(.05, 3), drive = rg(.5, 60);
    ex.tk_thrust_pre(s.vx, s.vy, s.angle, velocity.vx, velocity.vy, DT_REF, drive, turn, mass, inertia,
      s.driveOmega || 0, agile ? 1 : 0, facing === null || Number.isNaN(facing) ? 0 : facing,
      Number.isFinite(facing) ? 1 : 0, control ? 1 : 0, control ? control.omega : 0, control ? control.damping : 0, TK_OUT);
    sameAt(TK_OUT / 8, thrustPreRef(s, velocity, drive, turn, mass, inertia, agile, facing, control),
      `tk_thrust_pre case ${caseIndex}`);
    const force = {x: rg(-8000, 8000), y: rg(-8000, 8000), torque: rg(-5e5, 5e5)};
    ex.tk_thrust_post(s.vx, s.vy, s.angle, force.x, force.y, force.torque, mass, inertia, DT_REF,
      s.driveOmega || 0, s.impactSpin || 0, s.systems.engine, s.systems.engine === 1 ? 1 : 0,
      FULL_REF, s.comX || 0, s.comY || 0, TK_OUT + 64);
    sameAt((TK_OUT + 64) / 8, thrustPostRef(s, force, mass, inertia, s.driveOmega || 0, s.comX || 0, s.comY || 0),
      `tk_thrust_post case ${caseIndex}`);

    const ai = {vx: rg(-250, 250), vy: rg(-250, 250)};
    const facing2 = caseIndex % 5 === 0 ? null : caseIndex % 5 === 1 ? NaN : rg(-Math.PI, Math.PI);
    const accel = rg(.5, 60);
    ex.tk_inertial(s.vx, s.vy, s.angle, ai.vx, ai.vy, accel, s.systems.engine, turn, DT_REF,
      FULL_REF, s.impactSpin || 0, facing2 === null ? 0 : facing2, facing2 === null ? 1 : 0,
      s.systems.engine === 1 ? 1 : 0, TK_OUT);
    sameAt(TK_OUT / 8, inertialRef({...s, aiVel: ai}, accel, turn, facing2), `tk_inertial case ${caseIndex}`);
  }

  assert.equal(tickAborted, null, String(tickAborted && tickAborted.message));
  for (const [name, calls] of Object.entries(tickMath)) {
    assert.ok(calls > 0, `the browser ${name} import must be in use, saw ${calls}`);
  }
  reports.push({module: 'vf-wasm-tick', bytes: tickBytes.length, reservedBelow: reserved,
    codeBytes: Object.fromEntries(tick.codeBytes)});
}

// ------------------------------------------------------------- provenance ----
// Hashes everything that produces these bytes, so a source edit cannot ship an
// artifact that still matches a stale recorded hash.
const readLF = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const sourceFiles = new Set(['rust/crates/vf-wasm/build.rs', 'rust/crates/vf-wasm/Cargo.toml',
  'rust/crates/vf-wasm-v2/build.rs', 'rust/crates/vf-wasm-v2/Cargo.toml',
  'rust/crates/vf-wasm-drive/build.rs', 'rust/crates/vf-wasm-drive/Cargo.toml',
  'rust/crates/vf-wasm-doctrine/build.rs', 'rust/crates/vf-wasm-doctrine/Cargo.toml',
  'rust/crates/vf-wasm-frontline/build.rs', 'rust/crates/vf-wasm-frontline/Cargo.toml',
  'rust/crates/vf-wasm-combat/build.rs', 'rust/crates/vf-wasm-combat/Cargo.toml',
  'rust/crates/vf-wasm-tick/build.rs', 'rust/crates/vf-wasm-tick/Cargo.toml',
  'rust/crates/vf-kernels/Cargo.toml']);
for (const dir of ['rust', 'rust/crates/vf-kernels/src', 'rust/crates/vf-wasm/src',
  'rust/crates/vf-wasm-v2/src', 'rust/crates/vf-wasm-drive/src', 'rust/crates/vf-wasm-doctrine/src',
  'rust/crates/vf-wasm-frontline/src', 'rust/crates/vf-wasm-combat/src', 'rust/crates/vf-wasm-tick/src']) {
  for (const entry of fs.readdirSync(path.join(root, dir), {withFileTypes: true})) {
    if (entry.isFile() && /\.(rs|toml)$/.test(entry.name)) sourceFiles.add(path.join(dir, entry.name));
  }
}
const sources = [...sourceFiles].sort();
const digest = crypto.createHash('sha256');
for (const file of sources) digest.update(`${file}\n${readLF(path.join(root, file))}`);
const toolchain = execFileSync(cargo, ['--version'], {encoding: 'utf8'}).trim();
const provenance = `Source SHA-256: ${digest.digest('hex')}; ${toolchain}; `
  + 'wasm32-unknown-unknown release (opt-level 3, fat LTO, panic=abort); no fast-math.';

// ------------------------------------------------------------------ embed ----
const embeds = [
  {target: 'modular/js/09-performance-core.js', marker: 'STEERING WASM', name: 'STEERING_WASM', bytes: steeringBytes},
  {target: 'modular/js/06-v2-core.js', marker: 'V2 WASM', name: 'V2_WASM', bytes: v2Bytes},
  {target: 'modular/js/10-component-core.js', marker: 'DRIVE WASM', name: 'DRIVE_WASM', bytes: driveBytes},
  // One doctrine artifact, two homes: each module loads its own instance.
  {target: 'modular/js/12-battle-pacing.js', marker: 'PACING WASM', name: 'PACING_WASM', bytes: doctrineBytes},
  {target: 'modular/js/39-capital-tactics.js', marker: 'CAPITAL WASM', name: 'CAPITAL_WASM', bytes: doctrineBytes},
  // One frontline artifact, two homes: each module loads its own instance.
  {target: 'modular/js/15-frontline.js', marker: 'FRONTLINE WASM', name: 'FRONTLINE_WASM', bytes: frontlineBytes},
  {target: 'modular/js/17-fleet-teamwork.js', marker: 'TEAMWORK WASM', name: 'TEAMWORK_WASM', bytes: frontlineBytes},
  {target: 'modular/js/13-combat-refinement.js', marker: 'COMBAT WASM', name: 'COMBAT_WASM', bytes: combatBytes},
  {target: 'modular/js/03-main.js', marker: 'TICK WASM', name: 'TICK_WASM', bytes: tickBytes},
];
for (const {target, marker, name, bytes} of embeds) {
  const block = `// BEGIN GENERATED ${marker}\n // ${provenance}\n`
    + ` const ${name}=new Uint8Array([${[...bytes].join(',')}]);\n // END GENERATED ${marker}`;
  const file = path.join(root, target);
  const original = readLF(file);
  const pattern = new RegExp(`// BEGIN GENERATED ${marker}[\\s\\S]*?// END GENERATED ${marker}`);
  const next = original.replace(pattern, block);
  if (next === original && !original.includes(block)) throw Error(`Missing ${marker} embed markers in ${target}`);
  if (checked) {
    if (next !== original) throw Error(`Embedded ${marker} kernel is stale; run node tools/build_rust_wasm.mjs`);
  } else {
    fs.writeFileSync(file, next);
  }
}
console.log(JSON.stringify({
  modules: reports,
  sources: sources.length,
  toolchain,
  wasmSHA256: Object.fromEntries(embeds.map(({name, bytes}) =>
    [name, crypto.createHash('sha256').update(bytes).digest('hex')])),
  checked,
}));
