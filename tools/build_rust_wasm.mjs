// Builds the Rust simulation kernels and embeds them for offline/standalone play.
//
// Two artifacts are produced from one workspace, both Rust `cdylib`s for
// wasm32-unknown-unknown:
//
//   * `vf-wasm` — the ordered steering/contact/motion kernels, embedded between
//     the markers in `modular/js/09-performance-core.js` (it replaced the
//     AssemblyScript blob that used to sit there).
//   * `vf-wasm-v2` — the voxel topology, target-leading, fighter-turn and
//     compact-codec kernels, embedded between the markers in
//     `modular/js/06-v2-core.js`.
//
// Two ways to fail produce a module that still compiles and still exports the
// right names, so both are checked here rather than trusted:
//
//   * The module's own data or stack growing into the arenas the host addresses
//     at fixed offsets from address 0 (both hosts start their arenas at 65536).
//     The kernel would then read its own frames as input data.
//     `vf_reserved_below` reports the reservation and it must stay below the
//     first arena.
//   * An export folding into an abort stub because one of its entry conditions
//     became provably false. The exports are therefore required to carry real
//     code bodies, and smoke calls have to push a ship apart, split a voxel
//     volume and round-trip bytes bit-exactly against the shipped JavaScript
//     reference — a stub cannot do any of those. The browser maths imports must
//     also be observed in use, so the distance and turn maths cannot be quietly
//     replaced by different formulas.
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
execFileSync(cargo, ['test', '--manifest-path', path.join(root, 'rust/Cargo.toml')], {stdio: 'inherit'});

execFileSync(cargo, ['build', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm',
  '--target', 'wasm32-unknown-unknown', '--release'], {stdio: 'inherit'});
execFileSync(cargo, ['build', '--manifest-path', path.join(root, 'rust/Cargo.toml'), '-p', 'vf-wasm-v2',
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

// ------------------------------------------------------------- provenance ----
// Hashes everything that produces these bytes, so a source edit cannot ship an
// artifact that still matches a stale recorded hash.
const readLF = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const sourceFiles = new Set(['rust/crates/vf-wasm/build.rs', 'rust/crates/vf-wasm/Cargo.toml',
  'rust/crates/vf-wasm-v2/build.rs', 'rust/crates/vf-wasm-v2/Cargo.toml', 'rust/crates/vf-kernels/Cargo.toml']);
for (const dir of ['rust', 'rust/crates/vf-kernels/src', 'rust/crates/vf-wasm/src', 'rust/crates/vf-wasm-v2/src']) {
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
