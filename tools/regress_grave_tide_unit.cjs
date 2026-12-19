'use strict';
const assert = require('node:assert/strict');
const V = require('../modular/js/41-grave-tide.js');
const calls = [];
const wreck = {id: 44, _gen: 1, isWreck: true, alive: true, x: 100, y: 100, team: 0};
const enemy = {id: 55, _gen: 1, isWreck: false, alive: true, x: 110, y: 100, team: 1, bodyMass: 0};
const worldState = {sim: 2, tick: 2, ships: [enemy], wrecks: [wreck]};
const host = {
  world: () => worldState,
  damage: (body, detail) => calls.push({id: body.id, ...detail}),
  effect() {}, impulse() {}, retireBody() {},
};
const ctl = V.create(host);
const counters = V.empty().counters;
const state = {
  version: V.VERSION, serial: 1, channels: [], puppets: [], tethers: [], bells: [], counters,
  flares: [{id: 1, ownerId: 77, ownerGen: 1, mountPart: 0, bodyId: 44, bodyGen: 1, bodyKind: 'wreck', x: 150, y: 100, team: 0, expires: 0.5}],
};
ctl.restore(state);
ctl.update();
assert.equal(calls.length, 1, 'flare surge damages nearby enemies');
assert.equal(calls[0].kind, 'graveflare');
assert.equal(calls[0].by, 77, 'flare surge attributes damage to the flare owner ship, not the team id');
assert.equal(calls[0].sourceId, 44, 'flare surge source is the detonating wreck body');
console.log('PASS grave tide flare attribution');
