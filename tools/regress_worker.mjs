// regress_worker.mjs — VF-027/028/029 engine worker fallback + resident gate + recovery (test-only).
// Run: node tools/regress_worker.mjs  (requires serve.mjs on VF_BASE_URL)
// Env: CHROME_BIN, VF_BASE_URL — see tools/harness.mjs.
//
// Covers the VF-027/VF-028/VF-029 hunks (additive root.__worker/__resident/__recovery
// hooks, surface provider, committed-tick checkpoints + journal, device-loss note):
//   W0  hooks present (RED on baseline by design; rest SKIP until hunks land)
//   W1  worker support probe honest: engine stays 'main-thread', booleans match page reality
//   W2  DOM boundary audit lists engine touchpoints; sprite-baking behind provider
//   W3  surface provider defaults to document-backed fallback (documentUses >= 1 at boot)
//   W4  main-thread fallback works: cpu backend + exact tick/sim advance + finite invariants
//   W5  UI-latency smoke: bounded stepping completes without hang (prints ms/tick)
//   W6  resident stays experimental: graduated=false, request refused, engine untouched
//   W7  checkpoint/restore: exact-match validates; diverged restore REFUSED, tick never rewound
//   W8  journal records checkpoint/restore kinds; status epoch/tick consistent
//   W9  injected device loss falls back to cpu with journal entry, tick monotonic (no rewind)
//   W10 zero console/page errors
//
// Fidelity: the suite only pauses, selects backends, steps fixed 1/60 ticks and reads
// hooks. It never changes balance, timestep, production governors or projectile order.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, selectComputeBackend, readBackendStatus, probeAdapter,
  createReporter, printRunHeader, logBackendStatus, readRuntimeInfo,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('worker regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// W0: the hooks this suite exists to exercise.
const hooks = await p.evaluate(() => ({
  worker: typeof vf().__worker,
  resident: typeof vf().__resident,
  recovery: typeof vf().__recovery,
  step: typeof vf().__test.step,
  pause: typeof vf().__test.pause,
  invariants: typeof vf().__test.invariants,
  loseDevice: typeof vf().__compute.loseDevice,
}));
const hookOk = check(
  'W0 worker/resident/recovery hooks present',
  hooks.worker === 'object' && hooks.resident === 'object' && hooks.recovery === 'object',
  JSON.stringify(hooks),
);

if (!hookOk) {
  const why = 'VF-027/VF-028/VF-029 hunks not applied — baseline is RED by design; run _scratch/apply_vf027.py in the integration window first';
  for (const name of [
    'W1 worker probe honest (main-thread)',
    'W2 DOM boundary audit',
    'W3 surface provider fallback default',
    'W4 cpu fallback + exact tick advance + finite invariants',
    'W5 UI-latency smoke',
    'W6 resident stays experimental, request refused',
    'W7 checkpoint validates; diverged restore refused without rewind',
    'W8 journal + status consistency',
    'W9 device loss falls back to cpu, journaled, tick monotonic',
  ]) skip(name, why);
} else {
  await p.evaluate(() => vf().__test.pause(true));

  // Runtime matrix (evidence, printed; honesty asserted in W1).
  const matrix = await p.evaluate(() => ({
    probe: vf().__worker.support(),
    reality: {
      worker: typeof Worker !== 'undefined',
      offscreenCanvas: typeof OffscreenCanvas !== 'undefined',
      webgpu: !!(window.isSecureContext && navigator.gpu),
    },
  }));
  console.log(`runtime matrix: ${JSON.stringify(matrix.probe)} reality=${JSON.stringify(matrix.reality)}`);

  // W1: probe honesty.
  check('W1 engine stays main-thread', matrix.probe.engine === 'main-thread', matrix.probe.engine);
  check(
    'W1 probe booleans match page reality',
    matrix.probe.worker === matrix.reality.worker
      && matrix.probe.offscreenCanvas === matrix.reality.offscreenCanvas
      && typeof matrix.probe.reason === 'string' && matrix.probe.reason.length > 20,
    `worker=${matrix.probe.worker}/${matrix.reality.worker} offscreen=${matrix.probe.offscreenCanvas}/${matrix.reality.offscreenCanvas}`,
  );

  // W2: DOM boundary audit.
  const boundary = await p.evaluate(() => vf().__worker.boundary());
  check('W2 boundary lists engine touchpoints', Array.isArray(boundary) && boundary.length >= 5, `areas=${boundary.length}`);
  const baking = boundary.find((e) => e.area === 'sprite-baking');
  const core = boundary.find((e) => e.area === 'simulation-core');
  check('W2 sprite baking behind provider', !!baking && baking.status === 'provider', JSON.stringify(baking));
  check('W2 core extraction honestly blocked on VF-019', !!core && core.status === 'blocked', JSON.stringify(core));

  // W3: surface provider fallback default.
  const surface = await p.evaluate(() => vf().__worker.surface());
  check(
    'W3 document-backed fallback by default',
    surface.preferOffscreen === false && Number.isInteger(surface.documentUses) && surface.documentUses >= 1,
    JSON.stringify(surface),
  );

  // W4: main-thread fallback works.
  await selectComputeBackend(p, 'cpu');
  let status = await readBackendStatus(p);
  check('W4 cpu backend active', status.compute && status.compute.active === 'cpu', JSON.stringify(status.compute).slice(0, 160));
  const before = await p.evaluate(() => { const s = vf().__test.state(); return { tick: s.tick, sim: s.sim }; });
  await p.evaluate(() => vf().__test.step(30));
  const after = await p.evaluate(() => {
    const s = vf().__test.state(); const v = vf().__test.invariants();
    return { tick: s.tick, sim: s.sim, finite: v.finite, ships: v.ships };
  });
  check('W4 exact tick advance (30 fixed steps)', after.tick === before.tick + 30, `${before.tick} -> ${after.tick}`);
  check('W4 exact sim advance (30/60 s)', Math.abs(after.sim - (before.sim + 30 / 60)) < 1e-6, `${before.sim} -> ${after.sim}`);
  check('W4 motion invariants finite on fallback', after.finite === true, `ships=${after.ships}`);

  // W5: UI-latency smoke (bounded stepping completes; prints observed cost).
  const t0 = Date.now();
  await p.evaluate(() => vf().__test.step(20));
  const elapsedMs = Date.now() - t0;
  check('W5 20 fixed steps complete without hang', Number.isFinite(elapsedMs) && elapsedMs < 60000, `${elapsedMs} ms total, ${(elapsedMs / 20).toFixed(1)} ms/tick (SwiftShader software)`);

  // W6: resident stays experimental.
  const resident = await p.evaluate(() => ({ status: vf().__resident.status(), req: vf().__resident.request(), active: vf().__compute.status().active }));
  check('W6 resident not graduated', resident.status.graduated === false && resident.status.experimental === true, JSON.stringify(resident.status.blockers));
  check('W6 graduation request refused', resident.req.granted === false && typeof resident.req.reason === 'string', resident.req.reason.slice(0, 120));
  check('W6 engine untouched by refused request', resident.active === 'cpu', resident.active);

  // W7: checkpoint validates; diverged restore refused without rewind.
  const cp = await p.evaluate(() => vf().__recovery.checkpoint('suite-probe'));
  check('W7 checkpoint captured at committed tick', Number.isInteger(cp.id) && cp.id >= 1 && Number.isInteger(cp.tick), JSON.stringify(cp));
  const r1 = await p.evaluate((id) => vf().__recovery.restore(id), cp.id);
  check('W7 exact-match restore validates', r1.restored === true && r1.tick === cp.tick, JSON.stringify(r1));
  await p.evaluate(() => vf().__test.step(20));
  const stepped = await p.evaluate(() => vf().__test.state().tick);
  const r2 = await p.evaluate((id) => vf().__recovery.restore(id), cp.id);
  const tickNow = await p.evaluate(() => vf().__test.state().tick);
  check('W7 diverged restore refused (no silent rollback)', r2.restored === false && typeof r2.reason === 'string' && r2.reason.length > 10, JSON.stringify(r2));
  check('W7 refused restore never rewinds the tick', tickNow === stepped, `tick=${tickNow} after refused restore`);

  // W8: journal + status consistency.
  const rec = await p.evaluate(() => ({
    journal: vf().__recovery.journal(), status: vf().__recovery.status(), state: (() => { const s = vf().__test.state(); return { tick: s.tick }; })(),
  }));
  const kinds = new Set(rec.journal.map((e) => e.kind));
  check('W8 journal records checkpoint + restore kinds', kinds.has('checkpoint') && kinds.has('restore-validated'), [...kinds].join(','));
  check('W8 status epoch/tick consistent', rec.status.tick === rec.state.tick && rec.status.checkpoints >= 1, JSON.stringify({ tick: rec.status.tick, checkpoints: rec.status.checkpoints }));

  // W9: injected device loss falls back to cpu, journaled, tick monotonic.
  await selectComputeBackend(p, 'webgpu');
  let wstatus = { compute: null };
  try {
    await waitForComputeIdle(p);
    wstatus = await readBackendStatus(p);
  } catch (e) { wstatus = { compute: { error: String(e) } }; }
  const webgpu = !!(wstatus.compute && wstatus.compute.active === 'webgpu' && wstatus.compute.device);
  if (!webgpu) {
    skip('W9 device loss falls back to cpu', `webgpu compute unavailable: ${JSON.stringify(wstatus.compute).slice(0, 160)}`);
    skip('W9 device loss journaled, tick monotonic', 'no webgpu device to lose');
  } else {
    const tickA = await p.evaluate(() => vf().__test.state().tick);
    const jLen0 = await p.evaluate(() => vf().__recovery.journal().length);
    await p.evaluate(() => vf().__compute.loseDevice());
    let active = null;
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      active = await p.evaluate(() => vf().__compute.status().active);
      if (active === 'cpu') break;
      await new Promise((r) => setTimeout(r, 250));
    }
    check('W9 device loss falls back to cpu', active === 'cpu', `active=${active}`);
    const afterLoss = await p.evaluate(() => ({ tick: vf().__test.state().tick, journal: vf().__recovery.journal() }));
    check('W9 tick monotonic across loss (no silent rollback)', afterLoss.tick >= tickA, `${tickA} -> ${afterLoss.tick}`);
    const lossEntries = afterLoss.journal.slice(jLen0).filter((e) => e.kind === 'device-loss');
    check('W9 device loss journaled', lossEntries.length >= 1, lossEntries.map((e) => e.detail).join(' | ').slice(0, 200));
  }

  const adapter = await probeAdapter(p);
  logBackendStatus(await readBackendStatus(p).catch(() => null), adapter, swiftShader);
}
check('W10 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('worker regress');
await b.close(); applyExit();
