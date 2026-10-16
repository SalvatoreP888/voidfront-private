'use strict';
// Independent ordered traversal and live-mutation oracles for VF069's caches.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const V2Core = require('../modular/js/06-v2-core.js');
const source = fs.readFileSync('modular/js/03-main.js', 'utf8');
const gridSource = source.slice(source.indexOf('class Grid{'), source.indexOf('// Radius-aware static broadphase:'));
const context = {V2Core, v2Engine: {queryCache: true}};
vm.createContext(context);
vm.runInContext(gridSource + '\nthis.Grid = Grid;', context);
let checks = 0, seed = 69021;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const same = (actual, expected) => {
  const a = Array.from(actual), b = Array.from(expected);
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) assert.equal(a[i], b[i]);
  checks++;
};
function flat(grid, x, y, radius, reach) {
  const out = [], c = grid.cell;
  for (let iy = Math.floor((y - radius) / c); iy <= Math.floor((y + radius) / c); iy++) {
    for (let ix = Math.floor((x - radius) / c); ix <= Math.floor((x + radius) / c); ix++) {
      for (const actor of grid.cells.get(iy * 16384 + ix) || []) {
        if (reach !== undefined && (Math.abs(actor.x - x) > actor.r * 1.25 + reach || Math.abs(actor.y - y) > actor.r * 1.25 + reach)) continue;
        out.push(actor);
      }
    }
  }
  return out;
}
const types = ['fighter', 'bomber', 'frigate', 'destroyer', 'cruiser', 'battleship', 'carrier', 'flagship'];
const capitals = Object.freeze(['cruiser', 'battleship', 'carrier', 'flagship']);
for (const cell of [64, 180, 900]) {
  const grid = new context.Grid(cell);
  const actors = Array.from({length: 1200}, (_, i) => ({id: i, type: types[i % types.length], x: (random() - .5) * 5000, y: (random() - .5) * 5000, r: i % 17 ? 3 + random() * 14 : 40 + random() * 400, alive: true, transit: false}));
  grid.build(actors);
  for (const queryCache of [true, false]) {
    context.v2Engine.queryCache = queryCache;
    V2Core.beginHullQueries(grid);
    for (let i = 0; i < 1600; i++) {
      const x = (random() - .5) * 6000, y = (random() - .5) * 6000, radius = random() * 1700, reach = random() * 220;
      const expected = flat(grid, x, y, radius);
      same(grid.nearBuckets(x, y, radius, []).flat(), expected);
      assert.equal(grid.lastCandidates, expected.length);
      same(grid.nearHull(x, y, radius, reach, []), flat(grid, x, y, radius, reach));
      if (i % 67 === 0) {
        // The host invalidates BEFORE a contact/fuse/payload changes transforms.
        V2Core.invalidateHullQueries(grid);
        const actor = actors[i % actors.length]; actor.x += 1700; actor.y -= 900; actor.r *= 1.1;
      }
      if (i % 131 === 0) { actors.push({...actors[0], id: 2000 + i}); grid.insert(actors.at(-1)); }
      if (i % 239 === 0) grid.build(actors);
    }
    V2Core.endHullQueries(grid);
    // Out-of-batch calls must read arbitrary position edits without a signal.
    actors[0].x = 0; actors[0].y = 0; actors[0].r = 500;
    same(grid.nearHull(0, 0, 2000, 0, []), flat(grid, 0, 0, 2000, 0));
  }
  for (const bucket of grid.active) {
    const before = JSON.stringify(bucket), keys = bucket.map(Object.keys);
    same(V2Core.orderedClassMembers(grid, bucket, capitals), bucket.filter(actor => capitals.includes(actor.type)));
    assert.equal(JSON.stringify(bucket), before);
    assert.deepEqual(bucket.map(Object.keys), keys);
    const first = V2Core.orderedClassMembers(grid, bucket, capitals);
    assert.equal(V2Core.orderedClassMembers(grid, bucket, capitals), first);
    if (bucket.length) {
      bucket[0].type = bucket[0].type === 'fighter' ? 'carrier' : 'fighter';
      same(V2Core.orderedClassMembers(grid, bucket, capitals), bucket.filter(actor => capitals.includes(actor.type)));
      bucket[0].team = 1; bucket[0].alive = false; bucket[0].transit = true;
      // Membership has live references; the consuming iterator checks eligibility.
      same(V2Core.orderedClassMembers(grid, bucket, capitals), bucket.filter(actor => capitals.includes(actor.type)));
    }
  }
}
{
  const grid = new context.Grid(900), actor = {type: 'fighter', x: 0, y: 0, r: 5, alive: true};
  grid.build([actor]); const bucket = grid.active[0];
  const view = V2Core.gridBucketView(grid, 0, 0, 2000);
  assert.equal(V2Core.gridBucketView(grid, 0, 0, 2000), view);
  const grouped = V2Core.orderedClassBuckets(grid, view, capitals);
  assert.equal(V2Core.orderedClassBuckets(grid, view, capitals), grouped);
  same(grouped.rows.flat(), []);
  actor.type = 'carrier';
  const changed = V2Core.orderedClassBuckets(grid, view, capitals);
  assert.notEqual(changed, grouped); same(changed.rows.flat(), [actor]);
  actor.type = 'fighter';
  V2Core.orderedClassMembers(grid, bucket, capitals);
  grid.insert({type: 'carrier', x: 0, y: 0, r: 100, alive: true});
  same(V2Core.orderedClassMembers(grid, bucket, capitals), [bucket[1]]);
  const inserted = V2Core.gridBucketView(grid, 0, 0, 2000);
  assert.notEqual(inserted, view); same(V2Core.orderedClassBuckets(grid, inserted, capitals).rows.flat(), [bucket[1]]);
  grid.build([{...actor, type: 'flagship'}]);
  same(V2Core.orderedClassMembers(grid, grid.active[0], capitals), [grid.active[0][0]]);
  const mutableTypes = ['fighter'];
  assert.equal(V2Core.orderedClassMembers(grid, bucket, mutableTypes), bucket);
  for (const exotic of [Object.preventExtensions({type: 'fighter'}), {get type() { return 'carrier'; }}]) {
    const rows = [exotic];
    assert.equal(V2Core.orderedClassMembers(grid, rows, capitals), rows);
  }
  for (const extra of [{x: NaN}, {x: Infinity}, {r: NaN}, {r: -5}, {x: 2e6}]) {
    const body = {x: 0, y: 0, r: 5, ...extra}, rows = [body];
    V2Core.beginHullQueries(grid);
    assert.equal(V2Core.hullBucketMayReach(grid, rows, 9000, 0, 0), true);
    V2Core.endHullQueries(grid); checks++;
  }
}
{
  // Exercise the shipping origin writers against warm bounds, rather than
  // proving only that a manually invoked invalidation helper works.
  const grid = new context.Grid(900), body = {id: 9, type: 'fighter', x: 10000, y: 10000, r: 5, alive: true, vx: 1, vy: 0};
  Object.assign(context, {sg: grid, W: 144000, H: 84000, contactRegions: new WeakMap(),
    staticScratch: [], rg: {revision: 1, near: () => []}, staticHit: () => null,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v))});
  const start = source.indexOf('function moveSafe('), end = source.indexOf('// Optional presentation-only telemetry.', start);
  const depStart = source.indexOf('function depenetrateStatic(');
  vm.runInContext(source.slice(start, end) + '\n' + source.slice(depStart, start), context);
  grid.build([body]); V2Core.beginHullQueries(grid);
  same(grid.nearHull(body.x, body.y, 600, 0, []), [body]);
  context.moveSafe(body, 220, 0);
  same(grid.nearHull(body.x, body.y, 600, 0, []), [body]);
  const obstacle = {x: body.x, y: body.y, r: 35}; context.rg.near = () => [obstacle];
  context.depenetrateStatic(body);
  same(grid.nearHull(body.x, body.y, 600, 0, []), flat(grid, body.x, body.y, 600, 0));
  V2Core.endHullQueries(grid);
}
console.log(`PASS ${checks} exact ordered engine queries: cached/flat views, both cache modes, live class assignments, insertion/rebuilds, damage-batch invalidation, arbitrary out-of-batch edits and nonfinite fallback`);
