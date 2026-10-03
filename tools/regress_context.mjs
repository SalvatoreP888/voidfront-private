// regress_context.mjs — VF-010 shared GPU context regression (test-only).
// Run: node tools/regress_context.mjs  (requires serve.mjs on VF_BASE_URL)
// Env: CHROME_BIN, VF_BASE_URL — see tools/harness.mjs.
//
// Covers the VF-010 GpuContext contract:
//   G1  window.VoidfrontCompute.GpuContext present (create/onLost/dispose/loseDevice),
//       ComputeEngine.create + GPUCanvas2D.create accept an injected context,
//       __compute.loseDevice + __graphics.loseDevice hooks present.
//   G2  all backend combos work: (cpu,canvas), (webgpu,canvas),
//       (cpu,webgpu), (webgpu,webgpu) — ACTUAL backends asserted separately.
//   G3  switching one backend preserves the other device (contextId stable).
//   G4  injected loss recovers to the fallback without a reset loop and
//       without rewinding the world (sim/tick/ship count).
//   G5  dispose() of a borrowed engine never destroys the shared device
//       (destroy spy stays 0); disposing the owned context destroys once.
//
// SwiftShader-flagged runs are labeled software, never hardware GPU.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, waitForRenderIdle, selectComputeBackend, selectRenderBackend,
  readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('context regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// G1: contract shape.
const g1 = await p.evaluate(() => {
  const C = window.VoidfrontCompute && window.VoidfrontCompute.GpuContext;
  const CE = window.VoidfrontCompute && window.VoidfrontCompute.ComputeEngine;
  const RC = window.VoidfrontGPU && window.VoidfrontGPU.GPUCanvas2D;
  const vf = document.getElementById('vf');
  return {
    ctxType: typeof C,
    ctxCreate: C && typeof C.create,
    ctxProto: C && ['onLost', 'dispose', 'loseDevice'].map(k => [k, typeof C.prototype[k]]),
    computeCreateLen: CE ? CE.create.length : null,
    renderCreateLen: RC ? RC.create.length : null,
    computeLose: vf && vf.__compute && typeof vf.__compute.loseDevice,
    graphicsLose: vf && vf.__graphics && typeof vf.__graphics.loseDevice,
  };
});
const g1ok = check('G1 GpuContext contract present',
  g1.ctxType === 'function' && g1.ctxCreate === 'function' &&
  g1.ctxProto.every(([, t]) => t === 'function') &&
  g1.computeLose === 'function' && g1.graphicsLose === 'function',
  JSON.stringify(g1).slice(0, 300));
if (!g1ok) {
  skip('G2 backend combos', 'G1 RED — apply the VF-010 hunks first');
  skip('G3 backend switch preserves peer device', 'G1 RED');
  skip('G4 injected loss recovers without loop', 'G1 RED');
  skip('G5 borrowed dispose never destroys device', 'G1 RED');
  check('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  summary('context regress');
  await b.close(); applyExit();
  process.exit(process.exitCode);
}

const adapter = await probeAdapter(p);
const active = async () => {
  const s = await readBackendStatus(p);
  return { compute: s.compute && s.compute.active, graphics: s.graphics && s.graphics.active, full: s };
};
const ctxIds = async () => p.evaluate(() => {
  const vf = document.getElementById('vf');
  const c = vf.__compute.status(), g = vf.__graphics.status();
  return {
    computeCtx: (c.device && c.device.contextId) || null,
    computeActive: c.active,
    graphicsCtx: (g.adapter && g.adapter.contextId) || g.contextId || null,
    graphicsActive: g.active,
  };
});
const snapshotWorld = () => p.evaluate(() => {
  const st = vf().__test.state();
  let alive = 0; for (const x of st.ships) if (x.alive) alive++;
  return { sim: st.sim, tick: st.tick, ships: st.ships.length, alive };
});

// G2a: (cpu, canvas).
await selectComputeBackend(p, 'cpu');
await selectRenderBackend(p, 'canvas');
let st = await active();
logBackendStatus(st.full, adapter, swiftShader);
check('G2a cpu+canvas active', st.compute === 'cpu' && st.graphics === 'canvas',
  `compute=${st.compute} graphics=${st.graphics}`);

// G2b: (webgpu compute, canvas).
await selectComputeBackend(p, 'webgpu');
st = await active();
logBackendStatus(st.full, adapter, swiftShader);
if (st.compute === 'webgpu') {
  check('G2b webgpu compute + canvas', st.graphics === 'canvas', `graphics=${st.graphics}`);
} else {
  skip('G2b webgpu compute + canvas',
    `webgpu compute unavailable: ${(st.full.compute && st.full.compute.reason || '').slice(0, 160)}`);
}

// G2c/d need webgpu render; attempt regardless of compute outcome.
await selectRenderBackend(p, 'webgpu');
st = await active();
const renderOk = st.graphics === 'webgpu';
if (renderOk) {
  check('G2 render webgpu reachable', true, `compute=${st.compute}`);
} else {
  skip('G2 render webgpu reachable',
    `webgpu render unavailable: ${(st.full.graphics && st.full.graphics.reason || '').slice(0, 160)}`);
}
// Ensure compute webgpu for the both-webgpu combo.
if (st.compute !== 'webgpu') {
  await selectComputeBackend(p, 'webgpu');
  st = await active();
}
// Poll until the app settles on the fallback: device-lost delivery is async,
// so the idle predicate alone can observe the pre-loss state.
async function waitActive(kind, want, timeoutMs = 30000) {
  const t0 = Date.now();
  let s = await active();
  while (s[kind] !== want && Date.now() - t0 < timeoutMs) {
    await new Promise(r => setTimeout(r, 250));
    s = await active();
  }
  return s;
}
if (st.compute === 'webgpu' && st.graphics === 'webgpu') {
  check('G2d webgpu+webgpu active', true, 'both webgpu');
} else {
  skip('G2d webgpu+webgpu active', `compute=${st.compute} graphics=${st.graphics} (software run?)`);
}

const bothNow = await active();
const bothWebgpu = bothNow.compute === 'webgpu' && bothNow.graphics === 'webgpu';

// G3: peer preservation (only when both webgpu).
if (bothWebgpu) {
  const before = await ctxIds();
  await selectComputeBackend(p, 'cpu');
  const mid = await ctxIds();
  check('G3a compute->cpu preserves renderer device',
    mid.graphicsActive === 'webgpu' && mid.graphicsCtx === before.graphicsCtx && mid.graphicsCtx != null,
    JSON.stringify({ before, mid }).slice(0, 220));
  const computeGone = mid.computeCtx !== before.computeCtx || mid.computeActive === 'cpu';
  check('G3b compute switch actually replaced compute device', computeGone,
    JSON.stringify({ before, mid }).slice(0, 220));
  await selectComputeBackend(p, 'webgpu');
  const back = await ctxIds();
  check('G3c compute->webgpu preserves renderer device',
    back.graphicsActive === 'webgpu' && back.graphicsCtx === before.graphicsCtx,
    JSON.stringify({ before, back }).slice(0, 220));
  await selectRenderBackend(p, 'canvas');
  const rc = await ctxIds();
  check('G3d render->canvas preserves compute device',
    rc.computeActive === 'webgpu' && rc.computeCtx === back.computeCtx && rc.computeCtx != null,
    JSON.stringify({ back, rc }).slice(0, 220));
  await selectRenderBackend(p, 'webgpu');
  const rw = await ctxIds();
  check('G3e render->webgpu preserves compute device',
    rw.computeActive === 'webgpu' && rw.computeCtx === back.computeCtx,
    JSON.stringify({ back, rw }).slice(0, 220));
} else {
  skip('G3a compute->cpu preserves renderer device', 'both-webgpu unavailable on this run');
  skip('G3b compute switch actually replaced compute device', 'both-webgpu unavailable');
  skip('G3c compute->webgpu preserves renderer device', 'both-webgpu unavailable');
  skip('G3d render->canvas preserves compute device', 'both-webgpu unavailable');
  skip('G3e render->webgpu preserves compute device', 'both-webgpu unavailable');
}

// G4: injected loss recovers without loop or rewind.
st = await active();
if (st.compute === 'webgpu') {
  await p.evaluate(() => vf().__test.pause(true));
  const w0 = await snapshotWorld();
  await p.evaluate(() => vf().__compute.loseDevice());
  const s1 = await waitActive('compute', 'cpu');
  const w1 = await snapshotWorld();
  const errText = ((s1.full.compute && s1.full.compute.errors) || []).join(' | ').slice(0, 200);
  check('G4a compute loss falls back to cpu', s1.compute === 'cpu' && s1.full.compute.checking === false,
    `active=${s1.compute} errors=${errText}`);
  check('G4b compute loss kept world (no rewind)',
    w1.sim >= w0.sim && w1.tick >= w0.tick && w1.ships === w0.ships,
    JSON.stringify({ w0, w1 }).slice(0, 200));
  await new Promise(r => setTimeout(r, 2500));
  const s2 = await active();
  check('G4c compute loss stable (no reset loop)',
    s2.compute === 'cpu' && s2.full.compute.checking === false,
    `active=${s2.compute} checking=${s2.full.compute.checking}`);
} else {
  skip('G4a compute loss falls back to cpu', `compute=${st.compute}, webgpu unavailable`);
  skip('G4b compute loss kept world (no rewind)', `compute=${st.compute}`);
  skip('G4c compute loss stable (no reset loop)', `compute=${st.compute}`);
}
st = await active();
if (st.graphics === 'webgpu') {
  await p.evaluate(() => vf().__graphics.loseDevice());
  const r1 = await waitActive('graphics', 'canvas');
  check('G4d graphics loss falls back to canvas', r1.graphics === 'canvas',
    `active=${r1.graphics}`);
  await new Promise(r => setTimeout(r, 2500));
  const r2 = await active();
  check('G4e graphics loss stable (no reset loop)', r2.graphics === 'canvas',
    `active=${r2.graphics}`);
} else {
  skip('G4d graphics loss falls back to canvas', `graphics=${st.graphics}, webgpu unavailable`);
  skip('G4e graphics loss stable (no reset loop)', `graphics=${st.graphics}`);
}

// G5: borrowed dispose never destroys the shared device.
const g5 = await p.evaluate(async () => {
  const out = { hasCtx: false, borrowedDestroy: -1, ownedDestroy: -1, borrowedRenderDestroy: -1, ctxDisposed: null };
  try {
    const C = window.VoidfrontCompute.GpuContext;
    if (!C) return out;
    out.hasCtx = true;
    const ctx = await C.create(navigator.gpu, { label: 'VF-010 gate probe' });
    let destroys = 0;
    const raw = ctx.device.destroy.bind(ctx.device);
    ctx.device.destroy = () => { destroys++; return raw(); };
    const borrowed = await window.VoidfrontCompute.ComputeEngine.create(ctx);
    borrowed.dispose();
    out.borrowedDestroy = destroys;
    out.ctxDisposed = ctx.disposed;
    let probeOk = true;
    try { ctx.device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM }); }
    catch { probeOk = false; }
    out.borrowedDeviceUsable = probeOk;
    const tmp = document.createElement('canvas');
    const rBorrowed = await window.VoidfrontGPU.GPUCanvas2D.create(tmp, ctx);
    rBorrowed.dispose();
    out.borrowedRenderDestroy = destroys;
    ctx.dispose();
    out.ownedDestroy = destroys;
    return out;
  } catch (e) {
    out.error = String((e && e.message) || e).slice(0, 200);
    return out;
  }
});
check('G5a borrowed compute dispose never destroys device',
  g5.borrowedDestroy === 0 && g5.ctxDisposed === false && g5.borrowedDeviceUsable === true,
  JSON.stringify(g5).slice(0, 260));
check('G5b borrowed render dispose never destroys device', g5.borrowedRenderDestroy === 0,
  JSON.stringify(g5).slice(0, 260));
check('G5c owned context dispose destroys once', g5.ownedDestroy === 1,
  JSON.stringify(g5).slice(0, 260));

check('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('context regress');
await b.close(); applyExit();
