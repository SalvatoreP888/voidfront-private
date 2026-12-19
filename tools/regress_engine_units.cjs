'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
vm.runInThisContext(fs.readFileSync('modular/js/60-engine.js', 'utf8'));
const E = globalThis.VFEngine;
assert.throws(() => new E.Diagnostics(0), /capacity must be a positive integer/);
const d = new E.Diagnostics(4); d.enable(true); d.record('a', 2); d.record('a', 1);
assert.equal(d.snapshot().a.count, 2);

// ViewStore must reset partially-started visual state when graph apply throws.
const store = new E.ViewStore({projectileChecks: false});
let begins = 0, resets = 0, finishes = 0;
const fakeVisuals = {
  begin() { begins++; },
  reset() { resets++; },
  finish() { finishes++; },
  status() { return {rows: 0}; },
  get consumer() { return {}; },
};
store.visuals = fakeVisuals;
store.generation = 1; // stay inside the active generation so the fake store is used
store.wire = { apply() { throw Error('graph decode failed'); }, reset() {}, status() { return {}; } };
const arena = new ArrayBuffer(8);
const numbers = new ArrayBuffer(8);
const lease = {generation: 1, ticket: 1, capacity: 8};
const badPacket = {
  version: 7, generation: 1, frame: 1, count: 0, numbers,
  graph: {generation: 1, frame: 1, numbers, count: 0},
  visuals: {generation: 1, frame: 1, arena: {buffer: arena, release: lease}},
};
assert.throws(() => store.apply(badPacket), /graph decode failed/);
assert.ok(begins > 0, 'ViewStore begins the visual frame before graph apply');
assert.ok(resets > 0, 'ViewStore resets visuals after failed graph apply');
assert.equal(finishes, 0);
assert.equal(store.read(), undefined);
assert.equal(store.version, 0, 'Failed visual frame must not publish version 7');
console.log('PASS engine diagnostics and ViewStore failure cleanup');
