'use strict';
const assert = require('node:assert/strict');
const V = require('../modular/js/45-cinematic-engine.js');
V.configure({enabled: false, reducedFlash: true, reducedMotion: true, clean: true});
assert.deepEqual(V.configure(), {enabled: false, reducedFlash: true, reducedMotion: true, clean: true});
V.configure({enabled: true, reducedFlash: false, reducedMotion: false, clean: false});
assert.deepEqual(V.configure(), {enabled: true, reducedFlash: false, reducedMotion: false, clean: false});
console.log('PASS cinematic engine configure reports clean mode');
// Motion polish stays draw-only, deterministic and opt-in to Fleet Warfare
// spectacle frames; legacy frames keep the original single-sprite draw.
function surface(w, h) {
  const gradient = {addColorStop() {}};
  const c = {width: w, height: h, getContext() {
    const g = {globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '', strokeStyle: '', lineWidth: 1,
      createLinearGradient: () => gradient, createRadialGradient: () => gradient};
    for (const m of ['fillRect','beginPath','moveTo','lineTo','bezierCurveTo','ellipse','arc','closePath','fill','stroke','save','restore','translate','rotate','setTransform','drawImage']) g[m] = () => {};
    return g;
  }};
  return c;
}
function drawing() {
  const stack = [], calls = [];
  const g = {globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '', strokeStyle: '', lineWidth: 1, calls,
    save() {stack.push({globalAlpha: g.globalAlpha, globalCompositeOperation: g.globalCompositeOperation});},
    restore() {const s = stack.pop(); if (s) Object.assign(g, s);},
    translate() {}, rotate() {}, setTransform() {}, getTransform() {return {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0};},
    drawImage(...args) {calls.push({alpha: g.globalAlpha, op: g.globalCompositeOperation, args});}};
  return g;
}
V.configure({enabled: true, reducedFlash: false, reducedMotion: false, clean: true});
V.useSurfaces(surface);
const projectile = {id: 9, _gen: 2, kind: 'rocket', x: 120, y: 80, vx: 30, vy: 0, r: 2};
V.beginFrame({sim: 10, fraction: 1, dt: 1 / 60, clean: true, fleet: true});
assert.equal(V.status().enhanced, true, 'Fleet Warfare frames enable the motion layer');
const liveA = drawing();
V.round(liveA, projectile, 1, 10);
assert.equal(liveA.calls.length, 2, 'Animated projectiles add one additive nose glint');
V.beginFrame({sim: 10.4, fraction: 1, dt: 1 / 60, clean: true, fleet: true});
const liveB = drawing();
V.round(liveB, projectile, 1, 10.4);
assert.notDeepEqual(liveA.calls[0], liveB.calls[0], 'Projectile pulse changes geometry with simulation time');
assert.notEqual(liveA.calls[1].alpha, liveB.calls[1].alpha, 'Nose glint brightness breathes with simulation time');
V.beginFrame({sim: 10, fraction: 1, dt: 1 / 60, clean: true, fleet: false});
assert.equal(V.status().enhanced, false, 'Legacy frames never enable the motion layer');
const legacy = drawing();
V.round(legacy, projectile, 1, 10);
assert.equal(legacy.calls.length, 1, 'Legacy projectile drawing is unchanged');
V.configure({reducedMotion: true});
V.beginFrame({sim: 10, fraction: 1, dt: 1 / 60, clean: true, fleet: true});
assert.equal(V.status().enhanced, false, 'Reduced motion disables the enhanced animation layer');
V.configure({reducedMotion: false, motionFx: false});
V.beginFrame({sim: 5, fraction: 1, dt: 1 / 60, clean: true, fleet: true});
assert.equal(V.status().enhanced, false, 'The motion layer can be disabled explicitly');
V.configure({motionFx: true});
V.beginFrame({sim: 5, fraction: 1, dt: 1 / 60, clean: true, fleet: true});
const plumeA = drawing();
V.exhaust(plumeA, 10, 200, 4.2, 0.8, {engine: '#99d9e5'}, 5, 7);
assert.equal(plumeA.calls.length, 2, 'Main-drive plumes gain a flickering hot core');
V.beginFrame({sim: 5.3, fraction: 1, dt: 1 / 60, clean: true, fleet: true});
const plumeB = drawing();
V.exhaust(plumeB, 10, 200, 4.2, 0.8, {engine: '#99d9e5'}, 5.3, 7);
assert.notEqual(plumeA.calls[0].args[4], plumeB.calls[0].args[4], 'Plume length flickers deterministically with time');
V.beginFrame({sim: 5, fraction: 1, dt: 1 / 60, clean: true, fleet: false});
const plumeLegacy = drawing();
V.exhaust(plumeLegacy, 10, 200, 4.2, 0.8, {engine: '#99d9e5'}, 5, 7);
assert.equal(plumeLegacy.calls.length, 1, 'Legacy exhaust keeps one cached-sprite draw');
console.log('PASS cinematic motion layer is deterministic, fleet-scoped and reduced-motion aware');
