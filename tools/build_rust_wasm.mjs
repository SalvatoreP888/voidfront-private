// Builds the Rust simulation kernels and embeds them for offline/standalone play.
//
// The shipped artifact is a Rust `cdylib` for wasm32-unknown-unknown, replacing
// the AssemblyScript blob that used to sit between the markers in
// `modular/js/09-performance-core.js`. Two ways to fail produce a module that
// still compiles and still exports the right names, so both are checked here
// rather than trusted:
//
//   * The module's own data or stack growing into the arenas the host addresses
//     at fixed offsets from address 0 (the steering output at 65536, actor
//     records from 65600). The kernel would then read its own frames as actor
//     records. `vf_reserved_below` reports the reservation and it must stay
//     below the first arena.
//   * An export folding into an abort stub because one of its entry conditions
//     became provably false. The exports are therefore required to carry real
//     code bodies, and a smoke call has to push a ship apart — a stub cannot do
//     either. The browser's `Math.hypot` import must also be observed in use, so
//     the distance maths cannot be quietly replaced by a different formula.
//
// Run with `--check` to fail on a stale embed without rewriting it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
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
const bytes = fs.readFileSync(path.join(root, 'rust/target/wasm32-unknown-unknown/release/vf_kernels_wasm.wasm'));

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

const built = structure(bytes);
assert.deepEqual(built.imports.map(entry => `${entry.module}.${entry.field}`).sort(), ['env.abort', 'vf.exactHypot'],
  'the kernel must import exactly the browser Math.hypot and the host trap');
assert.deepEqual(built.shape, ['function:contacts', 'function:motion', 'function:neighbors',
  'function:vf_kernel_abi', 'function:vf_reserved_below', 'memory:memory'],
  'the kernel export surface changed shape');
// A stub is tens of bytes; the kernels are thousands. Anything under this floor
// means an export collapsed instead of computing.
for (const kernel of ['neighbors', 'contacts', 'motion']) {
  const size = built.codeBytes.get(kernel);
  assert.ok(size >= 512, `${kernel} has a ${size}-byte code body; it folded away instead of computing`);
}

// ------------------------------------------------------------------ smoke ----
// The instantiates-exactly-and-computes check: two overlapping hulls must push
// apart, the host trap must not fire, and the hypot import must be used.
const OUTPUT = 65536, RECORD_BASE = 65600, CAPACITY = 8;
let hypotCalls = 0, aborted = null;
const instance = new WebAssembly.Instance(new WebAssembly.Module(bytes), {
  vf: {exactHypot(x, y) { hypotCalls++; return Math.hypot(x, y); }},
  env: {abort() { aborted = Error('kernel aborted its own input'); throw aborted; }},
});
const exports = instance.exports;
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

// ------------------------------------------------------------- provenance ----
// Hashes everything that produces these bytes, so a source edit cannot ship an
// artifact that still matches a stale recorded hash.
const readLF = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const sourceFiles = new Set(['rust/crates/vf-wasm/build.rs']);
for (const dir of ['rust', 'rust/crates/vf-kernels/src', 'rust/crates/vf-wasm/src']) {
  for (const entry of fs.readdirSync(path.join(root, dir), {withFileTypes: true})) {
    if (entry.isFile() && /\.(rs|toml)$/.test(entry.name)) sourceFiles.add(path.join(dir, entry.name));
  }
}
const sources = [...sourceFiles].sort();
const digest = crypto.createHash('sha256');
for (const file of sources) digest.update(`${file}\n${readLF(path.join(root, file))}`);
const toolchain = execFileSync(cargo, ['--version'], {encoding: 'utf8'}).trim();

const target = path.join(root, 'modular/js/09-performance-core.js');
const block = `// BEGIN GENERATED STEERING WASM\n`
  + ` // Source SHA-256: ${digest.digest('hex')}; ${toolchain}; wasm32-unknown-unknown release (opt-level 3, fat LTO, panic=abort); no fast-math.\n`
  + ` const STEERING_WASM=new Uint8Array([${[...bytes].join(',')}]);\n`
  + ` // END GENERATED STEERING WASM`;
const original = readLF(target);
const next = original.replace(/\/\/ BEGIN GENERATED STEERING WASM[\s\S]*?\/\/ END GENERATED STEERING WASM/, block);
if (next === original && !original.includes(block)) throw Error('Missing kernel embed markers');
if (checked) {
  if (next !== original) throw Error('Embedded Rust kernel is stale; run node tools/build_rust_wasm.mjs');
} else {
  fs.writeFileSync(target, next);
}
console.log(JSON.stringify({
  bytes: bytes.length,
  reservedBelow: reserved,
  codeBytes: Object.fromEntries(built.codeBytes),
  sources: sources.length,
  toolchain,
  wasmSHA256: crypto.createHash('sha256').update(bytes).digest('hex'),
  checked,
}));
