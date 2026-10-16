'use strict';
// Exercise actual cache reachability. An unqueried live bucket must not keep a
// retired spatial Map (and all its abandoned buckets) alive after pruning.
const assert = require('node:assert/strict');
if (!global.gc) {
  const result = require('node:child_process').spawnSync(process.execPath, ['--expose-gc', __filename], {stdio: 'inherit'});
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}
const C = require('../modular/js/06-v2-core.js'), roots = [];
function scenario(insideBatch) {
  const a = [{x: 10, y: 10, r: 5}], b = [{x: 100, y: 100, r: 5}];
  const cells = new Map([[0, a], [1, b]]), grid = {cells, builds: 1, inserts: 0, cell: 900};
  C.beginHullQueries(grid); C.hullBucketMayReach(grid, a, 10, 10, 0); C.hullBucketMayReach(grid, b, 100, 100, 0);
  const reference = new WeakRef(cells);
  if (!insideBatch) C.endHullQueries(grid);
  grid.cells = new Map([[0, a], [1, b]]); grid.builds++;
  if (insideBatch) C.hullBucketMayReach(grid, a, 10, 10, 0); // b is intentionally not queried again
  else C.beginHullQueries(grid);
  C.endHullQueries(grid); roots.push(grid);
  return reference;
}
function classScenario() {
  const bucket = [{type: 'fighter'}, {type: 'carrier'}], cells = new Map([[0, bucket]]);
  const grid = {cells, builds: 1, inserts: 0, cell: 900};
  C.orderedClassMembers(grid, bucket, Object.freeze(['carrier']));
  const reference = new WeakRef(cells); grid.cells = new Map([[0, bucket]]); grid.builds++; C.clearClassViews(grid); roots.push(grid);
  return reference;
}
(async () => {
  const cases = [['between projectile phases', scenario(false)], ['during a projectile phase', scenario(true)], ['class views after rebuild', classScenario()]];
  const held = new Map([[0, []]]), negative = new WeakRef(held); roots.push(held);
  for (let i = 0; i < 8; i++) { await new Promise(setImmediate); global.gc(); }
  const results = cases.map(([name, ref]) => ({name, retiredMapReleased: ref.deref() === undefined}));
  console.log(JSON.stringify({cases: results, negativeControlRetained: negative.deref() === held}));
  assert.equal(negative.deref(), held, 'A genuinely rooted map must remain live');
  for (const result of results) assert.ok(result.retiredMapReleased, result.name + ': live buckets retain no retired spatial map');
  assert.equal(roots.length, 4);
  console.log('PASS retired spatial maps are collected across phase/rebuild/prune boundaries while current maps and buckets stay live');
})().catch(error => { console.error(error); process.exitCode = 1; });
