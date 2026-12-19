import fs from 'node:fs';
import assert from 'node:assert/strict';
const toolchain = fs.readFileSync('rust-toolchain.toml', 'utf8');
assert.match(toolchain, /channel = "1\.99\.1"/, 'rust-toolchain.toml pins 1.99.1');
assert.match(toolchain, /wasm32-unknown-unknown/, 'rust-toolchain.toml includes wasm target');
const build = fs.readFileSync('tools/build_rust_wasm.mjs', 'utf8');
assert.ok((build.match(/'--locked'/g) || []).length >= 8, 'cargo invocations use --locked');
console.log('PASS Rust toolchain pin and locked cargo invocations');
