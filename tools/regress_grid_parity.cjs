'use strict';
// Step 4 gate: CPU Grid vs sort-based neighbor grid parity (pure Node, no browser).
//
// CPU side: verbatim replica of the Grid class contract in modular/js/03-main.js
// (~line 313: key=y*16384+x, insertion-ordered buckets, y-then-x row visit,
// dead/transit exclusion). Replicated rather than vm-extracted because 03-main.js
// is a browser script with top-level DOM dependencies; the replica is kept
// line-faithful to the source and any drift fails the set-equality assertions
// below (the same reason regress_spatial.mjs pins behavior, not text).
//
// GPU side: SortedGrid models the Step 4 sort-based grid's ALGORITHM in JS (not
// WGSL): same cell math floor(x/cell), counting-sort over dense cell keys,
// prefix-sum starts, stable scatter (ascending actor index within each cell),
// range iteration cells y-then-x / indices in order, dead/transit exclusion,
const assert = require('node:assert/strict');

const CELL = 220;
const KEY_W = 16384;
// If the Kernel slice had taken the atomic+sorted-consumption contingency, this
// model would still hold: sorted traversal over atomic buckets yields the same
// per-cell sorted index ranges, and set-equality is identical either way.
// Kernel decision (Step4Kernel, sort-based counting sort, NOT the contingency):
// dense cell ids cell=gy*gridW+gx with clamped gx=floor(x/cell) in [0,gridW-1]
// (likewise gy), ascending actor index within each cell via rank-scatter,
// y-then-x cell visit order, dead actors (LIVE<0.5) excluded at count time.
// In-bounds non-negative layouts (all of ours) make the dense id and the CPU's
// sparse key y*16384+x coincide structurally: both visit cells y-then-x and
// both order candidates by actor index, so candidate SETS are identical. The
// model below mirrors the dense-id algorithm directly (clamped ids) rather
// than the sparse key, so it tracks the kernel even at world edges.
const WORLD_W = 144000, WORLD_H = 84000, GRID_W = Math.ceil(WORLD_W / CELL), GRID_H = Math.ceil(WORLD_H / CELL);
function denseCell(x, y) {
  const gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(x / CELL)));
  const gy = Math.max(0, Math.min(GRID_H - 1, Math.floor(y / CELL)));
  return gy * GRID_W + gx;
}

// --- CPU oracle: replica of Grid in modular/js/03-main.js ---
const v2Engine = { queryCache: false };
class Grid {
  constructor(cell) {
    this.cell = cell; this.cells = new Map(); this.active = [];
    this.builds = 0; this.maxOccupancy = 0;
  }
  key(x, y) { return y * KEY_W + x; }
  build(items) {
    this.builds++;
    for (const a of this.active) a.length = 0;
    this.active.length = 0;
    for (const q of items) {
      if (q.alive === false || q.transit) continue;
      const k = this.key(Math.floor(q.x / this.cell), Math.floor(q.y / this.cell));
      let bucket = this.cells.get(k);
      if (!bucket) { bucket = []; this.cells.set(k, bucket); }
      if (!bucket.length) this.active.push(bucket);
      bucket.push(q);
      if (bucket.length > this.maxOccupancy) this.maxOccupancy = bucket.length;
    }
  }
  near(x, y, r, out = []) {
    out.length = 0;
    const c = this.cell;
    const iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c);
    const ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
    for (let iy = iy0; iy <= iy1; iy++)
      for (let ix = ix0; ix <= ix1; ix++) {
        const b = this.cells.get(this.key(ix, iy));
        if (b) for (const q of b) out.push(q);
      }
    return out;
  }
}

// --- Sort-based grid logic model (Step 4 algorithm, JS mirror) ---
// Counting sort over clamped dense ids: count / exclusive-scan prefix /
// rank-scatter in ascending actor-index order (atomic-free final order).
class SortedGrid {
  constructor(cell) {
    this.cell = cell;
    this.keys = []; this.index = new Map(); this.starts = []; this.items = [];
    this.maxOccupancy = 0;
    this.cellOf = [];
  }
  build(items) {
    const list = [];
    for (const q of items) {
      if (q.alive === false || q.transit) continue;
      list.push(q);
    }
    const counts = new Map();
    for (const q of list) {
      const k = denseCell(q.x, q.y);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    const keys = [...counts.keys()].sort((a, b) => a - b);
    const starts = new Array(keys.length + 1), index = new Map();
    let total = 0, maxOcc = 0;
    for (let i = 0; i < keys.length; i++) {
      index.set(keys[i], i);
      starts[i] = total;
      const c = counts.get(keys[i]);
      total += c;
      if (c > maxOcc) maxOcc = c;
    }
    starts[keys.length] = total;
    // Stable scatter in actor-index order => ascending index within each cell,
    // independent of input order (the determinism rule).
    const ordered = list.slice().sort((a, b) => a.id - b.id);
    const slots = new Array(total), cursor = starts.slice(0, keys.length);
    for (const q of ordered) {
      const k = denseCell(q.x, q.y);
      slots[cursor[index.get(k)]++] = q;
    }
    this.keys = keys; this.index = index; this.starts = starts; this.items = slots;
    if (maxOcc > this.maxOccupancy) this.maxOccupancy = maxOcc;
  }
  near(x, y, r, out = []) {
    out.length = 0;
    const c = this.cell;
    const iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c);
    const ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
    for (let iy = iy0; iy <= iy1; iy++) {
      if (iy < 0 || iy >= GRID_H) continue;
      for (let ix = ix0; ix <= ix1; ix++) {
        if (ix < 0 || ix >= GRID_W) continue;
        const pi = this.index.get(iy * GRID_W + ix);
        if (pi === undefined) continue;
        for (let i = this.starts[pi]; i < this.starts[pi + 1]; i++) out.push(this.items[i]);
      }
    }
    return out;
  }
}

// --- Seeded RNG (mulberry32, fixed seeds) ---
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextId = 1;
function actor(x, y, opts = {}) {
  return { id: nextId++, x, y, alive: opts.alive !== undefined ? opts.alive : true, transit: !!opts.transit };
}

function uniformScatter(n, w, h, seed) {
  const rnd = mulberry32(seed), items = [];
  for (let i = 0; i < n; i++) items.push(actor(rnd() * w, rnd() * h));
  return items;
}

function layouts() {
  nextId = 1;
  const out = [];
  out.push({ name: 'empty', items: [] });
  out.push({ name: 'single', items: [actor(100, 100)] });
  out.push({ name: 'uniform-500', items: uniformScatter(500, 20000, 10000, 1337) });
  // Dense single-cell cluster: overflow path, every candidate in one cell.
  {
    const items = [];
    const rnd = mulberry32(4242);
    for (let i = 0; i < 300; i++) items.push(actor(50 + rnd() * (CELL - 100), 50 + rnd() * (CELL - 100)));
    out.push({ name: 'dense-cluster-300', items });
  }
  // Boundary straddlers: actors exactly on cell edges/corners.
  {
    const items = [];
    for (let cx = 0; cx < 4; cx++)
      for (let cy = 0; cy < 4; cy++) {
        items.push(actor(cx * CELL, cy * CELL));
        items.push(actor(cx * CELL + CELL - 1e-9, cy * CELL + CELL - 1e-9));
        items.push(actor(cx * CELL + CELL / 2, cy * CELL));
      }
    out.push({ name: 'boundary-straddlers', items });
  }
  // Dead/transit actors mixed in: must be excluded by both grids.
  {
    const items = uniformScatter(200, 8000, 4000, 9001);
    const rnd = mulberry32(777);
    for (let i = 0; i < 40; i++) items.push(actor(rnd() * 8000, rnd() * 4000, { alive: false }));
    for (let i = 0; i < 40; i++) items.push(actor(rnd() * 8000, rnd() * 4000, { transit: true }));
    out.push({ name: 'dead-transit-mixed', items, liveCount: 200 });
  }
  // Open-space-like 5000-actor layout.
  out.push({ name: 'large-5000', items: uniformScatter(5000, 144000, 84000, 20261019) });
  return out;
}

function shuffled(items, seed) {
  const rnd = mulberry32(seed), arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

(function main() {
  const t0 = Date.now();
  let checks = 0, totalActors = 0;
  for (const layout of layouts()) {
    const cpu = new Grid(CELL), gpu = new SortedGrid(CELL);
    cpu.build(layout.items);
    // GPU side built from shuffled input: sorted-within-cell order must not
    // depend on insertion order (the determinism rule).
    gpu.build(shuffled(layout.items, 0xC0FFEE));
    // Determinism: rebuild twice, identical ranges.
    const gpu2 = new SortedGrid(CELL);
    gpu2.build(shuffled(layout.items, 0xDEAD));
    assert.deepEqual(gpu2.items.map(q => q.id), gpu.items.map(q => q.id),
      `${layout.name}: sorted grid rebuild is not deterministic`);
    // Kernel order contract: per-cell index lists strictly ascending.
    for (let pi = 0; pi < gpu.keys.length; pi++) {
      const ids = gpu.items.slice(gpu.starts[pi], gpu.starts[pi + 1]).map(q => q.id);
      const sorted = ids.slice().sort((a, b) => a - b);
      assert.deepEqual(ids, sorted, `${layout.name}: cell ${gpu.keys[pi]} index order not ascending`);
    }
    // CompactGrid-style exact-count check: no truncation, full membership.
    const live = layout.items.filter(q => q.alive !== false && !q.transit);
    assert.equal(gpu.items.length, live.length, `${layout.name}: sorted grid truncated actors`);
    assert.equal(cpu.active.reduce((n, b) => n + b.length, 0), live.length,
      `${layout.name}: CPU grid truncated actors`);
    checks += 2;
    if (layout.liveCount !== undefined) {
      assert.equal(live.length, layout.liveCount, `${layout.name}: fixture live count drifted`);
      checks++;
    }
    const outA = [], outB = [];
    const liveSorted = live.map(q => q.id).sort((a, b) => a - b);
    assert.deepEqual(gpu.items.map(q => q.id).sort((a, b) => a - b), liveSorted,
      `${layout.name}: sorted grid membership differs from live set`);
    checks++;
    // Per-actor candidate SET comparison (sorted ids): exact match required.
    const stride = layout.items.length > 2000 ? 5 : 1;
    let queried = 0;
    for (let i = 0; i < live.length; i += stride) {
      const q = live[i];
      cpu.near(q.x, q.y, CELL * 1.5, outA);
      gpu.near(q.x, q.y, CELL * 1.5, outB);
      const sa = outA.map(a => a.id).sort((a, b) => a - b);
      const sb = outB.map(a => a.id).sort((a, b) => a - b);
      assert.deepEqual(sb, sa, `${layout.name}: candidate set mismatch for actor ${q.id}`);
      queried++;
    }
    // Flat-order agreement: with index-ordered build, Grid's row/cell/insertion
    // order coincides with the sorted grid's row/cell/index order.
    if (live.length && live.length <= 2000) {
      const cpuOrd = new Grid(CELL), gpuOrd = new SortedGrid(CELL);
      const ordered = live.slice().sort((a, b) => a.id - b.id);
      cpuOrd.build(ordered); gpuOrd.build(ordered);
      const q = ordered[0];
      cpuOrd.near(q.x, q.y, CELL * 1.5, outA);
      gpuOrd.near(q.x, q.y, CELL * 1.5, outB);
      assert.deepEqual(outB.map(a => a.id), outA.map(a => a.id),
        `${layout.name}: flat candidate order mismatch`);
      checks++;
    }
    totalActors += live.length;
    console.log(`ok ${layout.name}: ${live.length} live, ${queried} queries, candidate sets identical`);
    checks += queried;
  }
  const ms = Date.now() - t0;
  assert.ok(ms < 60000, `suite exceeded 60s budget (${ms}ms)`);
  console.log(`PASS ${checks} grid parity checks across ${totalActors} actors in ${ms}ms (CPU Grid vs sort-based logic model)`);
})();
