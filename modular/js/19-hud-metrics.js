/* Presentation-only measurements. Raw frame time never controls simulation. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VFHUDMetrics = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function sampleFPS(previous, elapsed, visible = true) {
    if (!visible || !Number.isFinite(elapsed) || elapsed <= 0) return previous;
    const measured = 1 / elapsed;
    return Number.isFinite(previous) && previous > 0
      ? previous * .94 + measured * .06
      : measured;
  }

  function mean(stats, name) {
    const samples = stats.get(name);
    if (!samples?.n) return null;
    let total = 0;
    for (let i = 0; i < samples.n; i++) total += samples.buf[i];
    return total / samples.n;
  }

  function frameSummary(stats) {
    const samples = stats.get('frameInterval');
    if (!samples?.n) return {mean: null, fps: null, p95: null, p99: null};
    const ordered = Array.from(samples.buf.slice(0, samples.n)).sort((a, b) => a - b);
    const average = mean(stats, 'frameInterval');
    const percentile = p => ordered[Math.min(ordered.length - 1, Math.floor(ordered.length * p))];
    return {mean: average, fps: average > 0 ? 1000 / average : null, p95: percentile(.95), p99: percentile(.99)};
  }

  return Object.freeze({sampleFPS, mean, frameSummary});
});
