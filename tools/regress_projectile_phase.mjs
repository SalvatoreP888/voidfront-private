// Instrumented correctness audit, never performance evidence. Observe real
// position/radius writes and require invalidation after the last bounds read.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser, openAppPage, gotoApp, waitAppReady, selectComputeBackend,
  selectRenderBackend, readBackendStatus, resolveBaseUrl, createReporter} from './harness.mjs';
import {engineBattle} from './fixtures/vf069-engine-battles.mjs';
const reporter = createReporter(), {browser} = await launchBrowser(), {page, errors} = await openAppPage(browser);
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const files = ['modular/js/03-main.js', 'modular/js/06-v2-core.js', 'tools/regress_projectile_phase.mjs', 'tools/fixtures/vf069-engine-battles.mjs'];
const evidence = {label: 'Real projectile phase mutation audit; descriptor tracking is correctness instrumentation, not a timing result',
  sourceHashes: Object.fromEntries(files.map(file => [file, hash(file)])), cases: [], errors};
try {
  await page.setViewport({width: 1280, height: 800});
  await gotoApp(page, new URL(process.env.VF_APP_PATH || '', resolveBaseUrl()).href); await waitAppReady(page);
  await selectComputeBackend(page, 'cpu'); await selectRenderBackend(page, 'canvas');
  evidence.backends = await readBackendStatus(page);
  for (const [left, right] of [['synod', 'dominion'], ['freeworlds', 'sporehost'], ['conclave', 'synod']]) {
    await page.evaluate(engineBattle, {left, right, ships: 1000, density: 'dense'});
    const controls = await page.evaluate(() => {
      const t = vf().__test, grid = vf().__spatial.grids.sg(), core = window.VF2Core, tracked = new WeakSet();
      const probe = window.__phaseProbe = {unguarded: 0, guarded: 0, examples: [], actors: 0, ticks: 0, boundsCalls: 0};
      const originals = Object.fromEntries(['beginHullQueries', 'endHullQueries', 'invalidateHullQueries', 'hullBucketMayReach'].map(key => [key, core[key]]));
      const insert = grid.insert, build = grid.build; let pending = false;
      function track(actor) {
        if (!actor || tracked.has(actor)) return; tracked.add(actor); probe.actors++;
        for (const key of ['x', 'y', 'r']) {
          let value = actor[key]; Object.defineProperty(actor, key, {enumerable: true, configurable: true,
            get() { return value; }, set(next) {
              if (grid.hullQueriesOpen && !Object.is(value, next)) {
                if (pending) { probe.unguarded++; if (probe.examples.length < 20) probe.examples.push({id: actor.id, key, before: value, after: next, stack: new Error().stack}); }
                else probe.guarded++;
              }
              value = next;
            }});
        }
      }
      for (const key of ['beginHullQueries', 'endHullQueries', 'invalidateHullQueries']) core[key] = function (...args) { pending = false; return originals[key](...args); };
      core.hullBucketMayReach = function (...args) { const result = originals.hullBucketMayReach(...args); pending = true; probe.boundsCalls++; return result; };
      grid.insert = function (actor) { pending = false; const result = insert.call(this, actor); track(actor); return result; };
      grid.build = function (...args) { pending = false; return build.apply(this, args); };
      window.__phaseTrack = () => { for (const actor of t.state().ships) track(actor); };
      window.__phaseTrack();
      window.__phaseRestore = () => { Object.assign(core, originals); grid.insert = insert; grid.build = build; };
      const actor = t.state().ships.find(s => s.alive), x = actor.x, y = actor.y;
      const warm = () => { core.beginHullQueries(grid); grid.nearHull(actor.x, actor.y, vf().__spatial.world().MAX_R * 2 + 600, 20, []); };
      warm(); actor.x += 1; const detectedInvalidWrite = probe.unguarded; core.endHullQueries(grid); actor.x = x;
      warm(); t.moveSafe(actor, 1, 0, false); const allowedGuardedMove = probe.guarded; core.endHullQueries(grid); actor.x = x; actor.y = y;
      Object.assign(probe, {unguarded: 0, guarded: 0, examples: [], boundsCalls: 0}); t.refreshSpatialIndex();
      return {detectedInvalidWrite, allowedGuardedMove};
    });
    reporter.check(left + '/' + right + ': audit rejects an unannounced write and permits actual guarded movement', controls.detectedInvalidWrite === 1 && controls.allowedGuardedMove > 0, JSON.stringify(controls));
    for (let tick = 0; tick < 1200; tick += 30) await page.evaluate(() => { window.__phaseTrack(); vf().__test.step(30); window.__phaseProbe.ticks += 30; });
    const result = await page.evaluate(() => ({...window.__phaseProbe, invariants: vf().__test.invariants(),
      shots: vf().__test.state().ships.reduce((n, s) => n + (s.componentState?.shots || 0), 0)}));
    evidence.cases.push({left, right, controls, ...result});
    reporter.check(left + '/' + right + ': 1,200 real fixed ticks, active bounds, real firing and no unguarded transform writes',
      result.ticks === 1200 && result.boundsCalls > 1000 && result.shots > 500 && !result.unguarded && result.invariants.finite,
      JSON.stringify({ticks: result.ticks, boundsCalls: result.boundsCalls, shots: result.shots, actors: result.actors, unguarded: result.unguarded, examples: result.examples}));
    await page.evaluate(() => window.__phaseRestore());
  }
  reporter.check('Sources remain frozen and browser errors are absent', files.every(file => hash(file) === evidence.sourceHashes[file]) && !errors.length, errors.join(' | '));
} finally {
  const directory = process.env.VF_EVIDENCE_DIR || '_scratch/vf069/projectile-phase'; fs.mkdirSync(directory, {recursive: true});
  evidence.result = {fails: reporter.fails, skips: reporter.skips};
  fs.writeFileSync(path.join(directory, process.env.VF_EVIDENCE_NAME || 'projectile-phase.json'), JSON.stringify(evidence, null, 2) + '\n');
  await browser.close();
}
reporter.summary('Projectile phase mutation safety'); reporter.applyExit();
