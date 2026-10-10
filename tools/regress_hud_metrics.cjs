'use strict';
const assert = require('node:assert/strict');
const metrics = require('../modular/js/19-hud-metrics.js');

// Measurements retain stalls and refresh rates above 144 Hz; neither is a
// simulation delta and visibility gaps must not enter the measured window.
assert.equal(metrics.sampleFPS(null, .5), 2);
assert.equal(metrics.sampleFPS(null, 1 / 240), 240);
assert.ok(Math.abs(metrics.sampleFPS(60, .5) - 56.52) < 1e-12);
assert.equal(metrics.sampleFPS(60, 60, false), 60);
assert.equal(metrics.sampleFPS(60, 0), 60);
assert.equal(metrics.sampleFPS(60, NaN), 60);
assert.equal(metrics.sampleFPS(null, 1 / 120), 120);

// Only populated ring slots count; old/unfilled storage does not skew
// averages or tail percentiles. Percentiles expose rare visible long frames.
const buf = new Float32Array(240);
buf.fill(10, 0, 98); buf[98] = 500; buf[99] = 1000;
const stats = new Map([['frameInterval', {buf, n: 100, count: 5000}]]);
const summary = metrics.frameSummary(stats);
assert.equal(summary.mean, 24.8);
assert.ok(summary.fps > 40 && summary.fps < 41);
assert.equal(summary.p95, 10);
assert.equal(summary.p99, 1000);
assert.equal(metrics.mean(stats, 'absent'), null);
assert.deepEqual(metrics.frameSummary(new Map()), {mean: null, fps: null, p95: null, p99: null});
assert.equal(buf[98], 500);
console.log('HUD metrics: raw stalls, high refresh, visibility, bounded window and tail percentiles passed');
