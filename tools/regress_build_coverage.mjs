import fs from 'node:fs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const manifest = JSON.parse(fs.readFileSync('tools/build_manifest.json', 'utf8'));
for (const rel of ['tools/build_monolith.py','tools/build_engine.mjs','tools/build_rust_wasm.mjs','rust/Cargo.lock','modular/js/shaders/motion.wgsl']) {
  assert.ok(Object.hasOwn(manifest.inputs, rel), `manifest missing ${rel}`);
}
for (const [tool, args] of [['tools/embed_wgsl.mjs',['--check']],['tools/build_rapier.mjs',['--check']],['tools/build_simulation_core.cjs',['--check']]]) {
  const result = spawnSync(process.execPath, [tool, ...args], {encoding:'utf8'});
  assert.equal(result.status, 0, `${tool}: ${result.stderr || result.stdout}`);
}
console.log('PASS build manifest covers toolchain, Rust, WGSL and artifacts');
