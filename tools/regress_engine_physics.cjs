'use strict';
// Independent pre-VF069 allocation and ordering oracles; no timing assertions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const C = require('../modular/js/10-component-core.js');
const assets = require('../modular/js/07-v2-assets.js');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function reference(drive, x, y, torque, power = 1) {
  const {axes, inverse: g, throttles: u} = drive, out = drive.result;
  u.fill(0); let fx = 0, fy = 0, ft = 0;
  const dx = x / drive.forceScale, dy = y / drive.forceScale, dt = torque / drive.torqueScale;
  for (let pass = 0; pass < 4; pass++) {
    const rx = dx - fx, ry = dy - fy, rt = dt - ft, vx = g[0] * rx + g[1] * ry + g[2] * rt, vy = g[1] * rx + g[3] * ry + g[4] * rt, vt = g[2] * rx + g[4] * ry + g[5] * rt;
    fx = fy = ft = 0;
    for (let i = 0; i < axes.length; i++) {
      const q = axes[i]; u[i] = clamp(u[i] + q.a * vx + q.b * vy + q.c * vt, q.positive ? 0 : -power, power);
      fx += q.a * u[i]; fy += q.b * u[i]; ft += q.c * u[i];
    }
  }
  out.x = fx * drive.forceScale; out.y = fy * drive.forceScale; out.torque = ft * drive.torqueScale; out.effort = 0;
  for (const v of u) out.effort = Math.max(out.effort, Math.abs(v));
  return out;
}
let checks = 0;
for (const [faction, design] of Object.entries(assets.designs)) for (const type of design.allowed) {
  const model = C.compile(C.preset(faction, type, assets));
  for (const damage of [false, true]) {
    const health = model.blueprint.parts.map((_, i) => damage ? [0, .24, .25, .7, 1][i % 5] : 1);
    const a = C.propulsion(model, health, {mass: 100, acceleration: 15, turn: 1.2, cx: damage ? 3 : 0, cy: damage ? -2 : 0});
    const b = C.propulsion(model, health, {mass: 100, acceleration: 15, turn: 1.2, cx: damage ? 3 : 0, cy: damage ? -2 : 0});
    for (const power of [0, .17, 1, -0, NaN]) for (let i = 0; i < 20; i++) {
      const input = [Math.sin(i * .73) * 17000, Math.cos(i * .31) * 1200, (i - 10) * 3300, power];
      assert.deepEqual(C.solvePropulsion(b, ...input), reference(a, ...input), faction + '/' + type);
      assert.deepEqual(b.throttles, a.throttles); checks++;
    }
  }
}
const source = fs.readFileSync('modular/js/23-destruction-core.js', 'utf8');
const start = source.indexOf('  let bodyOrder=');
const end = source.indexOf('  const hull=', start);
assert.ok(start > 0 && end > start);
const context = {snapshot: {ships: [], wrecks: []}, ref: b => (b.isWreck ? 'w:' : 's:') + String(b.id)};
context.world = () => context.snapshot;
vm.createContext(context);
vm.runInContext(source.slice(start, end) + '\nthis.ordered = orderedBodies;', context);
const ships = Array.from({length: 2000}, (_, i) => ({id: i, alive: true, catastrophe: {}}));
for (let tick = 0; tick < 150; tick++) {
  if (tick % 7 === 0) ships.push({id: 1 + tick, catastrophe: {}}); // equal keys preserve encounter order
  if (tick % 11 === 0) ships.reverse();
  if (tick % 13 === 0) ships.splice(30, 1);
  if (tick % 3 === 0) ships[tick].catastrophe = tick % 2 ? null : {};
  if (tick % 5 === 0) ships[tick].id += 10000;
  context.snapshot = {ships: ships.slice(0, 1600), wrecks: ships.slice(1600).map(body => Object.assign(body, {isWreck: true}))};
  const expected = [...context.snapshot.ships, ...context.snapshot.wrecks].filter(b => b.catastrophe).sort((a, b) => context.ref(a).localeCompare(context.ref(b)));
  assert.deepEqual(Array.from(context.ordered()), expected); checks++;
}
context.snapshot = {ships: [], wrecks: []};
assert.equal(context.ordered().length, 0); checks++;
console.log(`PASS ${checks} exact physics cases: every stock force/throttle, power/damage/COM variants and stable destruction order through births, removal, identity changes and equal keys`);
