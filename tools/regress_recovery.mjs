// regress_recovery.mjs — VF-006 forced compute-failure recovery (test-only).
// Run: node tools/regress_recovery.mjs  (requires serve.mjs on VF_BASE_URL)
// Env: CHROME_BIN, VF_BASE_URL — see tools/harness.mjs.
//
// Covers the VF-006 draft's forced-recovery hook:
//   C1  __test.forceComputeRecovery exists                     (RED on baseline)
//   C2  in webgpu mode, one forced failure + step-to-idle increments
//       simulation.stats.cpuRecoveryTicks, records a compute error that
//       mentions the reference fallback, keeps motion invariants finite.
//   C3  the world did NOT reset: no sim/tick rewind, ship count unchanged
//       around the forced failure.
//
// The hook and the throw live in the VF-006 hunks (H-R1 sets the flag inside
// computeTick's inner try; H-T1 exposes forceComputeRecovery). Until those
// hunks land, C1 fails and C2/C3 are reported as skipped with the reason.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, selectComputeBackend, readBackendStatus,
  createReporter, printRunHeader, readRuntimeInfo,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('recovery regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// C1: the hook this suite exists to exercise.
const hooks = await p.evaluate(() => {
  const t = vf().__test;
  return { force: typeof t.forceComputeRecovery, step: typeof vf().__compute.step, pause: typeof t.pause };
});
const hookOk = check('C1 forceComputeRecovery hook present', hooks.force === 'function', JSON.stringify(hooks));

// Explicit WebGPU selection, then the app's own idle predicate (compile/check
// finished, no transaction in flight) — same wait style as regress_probe.
await selectComputeBackend(p, 'webgpu');
let status = { compute: null };
try { status = await readBackendStatus(p); } catch (e) { status = { compute: { error: String(e) } }; }
const webgpu = !!(status.compute && status.compute.active === 'webgpu' && status.compute.device);

if (!hookOk || !webgpu || hooks.step !== 'function') {
  const why = !hookOk
    ? 'forceComputeRecovery hook missing — baseline is RED by design; apply the VF-006 hunks first'
    : !webgpu
      ? `webgpu compute backend unavailable: ${JSON.stringify(status.compute).slice(0, 180)}`
      : 'no __compute.step hook';
  skip('C2 forced recovery increments cpuRecoveryTicks', why);
  skip('C2 forced failure recorded a reference-fallback error', why);
  skip('C2 motion invariants finite after forced recovery', why);
  skip('C3 world did not reset (no rewind)', why);
  skip('C3 ship count unchanged around the forced failure', why);
} else {
  // Freeze the frame loop so only the single forced step advances the world.
  await p.evaluate(() => vf().__test.pause(true));
  await waitForComputeIdle(p);

  let run = null, runError = null;
  try {
    run = await p.evaluate(async () => {
      const t = vf().__test, c = vf().__compute;
      const st = t.state(), c0 = c.status();
      const before = {
        shipCount: st.ships.length, sim: st.sim, tick: st.tick,
        recovery: c0.stats.cpuRecoveryTicks, active: c0.active,
      };
      t.forceComputeRecovery();
      await c.step(1); // one transaction; the flag makes it fail and recover
      const st2 = t.state(), c2 = c.status();
      const bad = [];
      for (const s of st2.ships) {
        if (![s.x, s.y, s.vx, s.vy, s.angle, s.hp].every(Number.isFinite)) bad.push(s.id);
      }
      return {
        before,
        after: {
          shipCount: st2.ships.length, sim: st2.sim, tick: st2.tick,
          recovery: c2.stats.cpuRecoveryTicks, active: c2.active,
          inFlight: c2.inFlight, checking: c2.checking,
          errors: c2.errors.slice(-8),
        },
        finite: Number.isFinite(st2.sim) && Number.isFinite(st2.tick),
        badShips: bad.slice(0, 5),
      };
    });
  } catch (e) { runError = String((e && e.message) || e); }
  await waitForComputeIdle(p).catch(() => {});

  if (!run) {
    check('C2 forced recovery increments cpuRecoveryTicks', false, 'step threw: ' + runError);
    check('C2 forced failure recorded a reference-fallback error', false, 'step threw: ' + runError);
    check('C2 motion invariants finite after forced recovery', false, 'step threw: ' + runError);
    check('C3 world did not reset (no rewind)', false, 'step threw: ' + runError);
    check('C3 ship count unchanged around the forced failure', false, 'step threw: ' + runError);
  } else {
    const delta = run.after.recovery - run.before.recovery;
    const errText = run.after.errors.join(' | ');
    check('C2 forced recovery increments cpuRecoveryTicks', delta >= 1,
      `cpuRecoveryTicks ${run.before.recovery} -> ${run.after.recovery} (active ${run.before.active} -> ${run.after.active})`);
    check('C2 forced failure recorded a reference-fallback error', /fallback|fell back/i.test(errText),
      errText.slice(0, 220) || '(no compute error recorded)');
    check('C2 motion invariants finite after forced recovery', run.finite && run.badShips.length === 0,
      run.badShips.length ? 'non-finite ships: ' + run.badShips.join(',') : `sim=${run.after.sim} finite`);
    check('C3 world did not reset (no rewind)',
      run.after.sim > run.before.sim && run.after.tick > run.before.tick,
      `sim ${run.before.sim} -> ${run.after.sim}, tick ${run.before.tick} -> ${run.after.tick}`);
    check('C3 ship count unchanged around the forced failure',
      run.after.shipCount === run.before.shipCount,
      `ships ${run.before.shipCount} -> ${run.after.shipCount}`);
  }
}
check('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('recovery regress');
await b.close(); applyExit();
