// regress_obstacles.mjs — VF-009 static-obstacle revisioned uploads gate (test-only).
// Run: node tools/regress_obstacles.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — see VF_PORT in tools/serve.mjs).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL (default http://127.0.0.1:<VF_PORT>/).
//
// RED-FIRST: BEFORE the VF-009 hunks in _scratch/draft_vf009.md are applied this
// suite MUST fail at C1 — the engine status metrics carry no rockUploads counter
// yet, so the `typeof rockUploads === 'number'` assertion is false. Never edit
// application source to make this suite pass; apply the draft's hunks instead.
//
// Contract under test (modular/js/01-compute.js motion()):
//   the static-obstacle rockBuffer upload is skipped when
//   rockRevision === lastUploadedRevision && obstacles.length === lastUploadedLength,
//   and metrics rockUploads / rockUploadBytes increment only on real uploads.
// The host (modular/js/03-main.js) bumps simulation.rockRev inside
// computeObstacles() on every repack and passes it as rockRevision at both
// motion call sites.
//
// Checks:
//   C1  metrics hook: __compute.status().device.metrics exposes numeric
//       rockUploads / rockUploadBytes (RED pre-implementation).
//   C2  stable world: settle, then 600 idle GPU ticks in chunks; the unchanged
//       world must not re-upload (counter frozen; baseline >= 1).
//   C3  reset correctness: #reset rebuilds statics with the SAME obstacle count
//       (440 rocks + 25 bodies + 21 sites), so only the bumped world revision
//       can force the upload: the counter must strictly increase and invariants
//       stay finite.
//   C4  zero console/page errors throughout.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus, waitForComputeIdle,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('obstacles regress (VF-009)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// Boot settles on its own readiness predicates (no fixed sleeps): let the
// initial backend selection finish while the world is LIVE, then pause the RAF
// loop so __compute.step is the only tick driver for the rest of the run.
await p.evaluate(() => vf().__test.pause(false));
await waitForComputeIdle(p, { timeout: 120000 });
await p.evaluate(() => vf().__test.pause(true));

// Request the compute backend; wait for the app's own idle predicate.
const adapter = await probeAdapter(p);
let backend = null, selectErr = '';
try { backend = await selectComputeBackend(p, 'webgpu'); }
catch (err) { selectErr = String((err && err.message) || err).slice(0, 200); backend = await readBackendStatus(p); }
logBackendStatus(backend, adapter, swiftShader);

// Engine-side counter reader. While the engine is attached,
// __compute.status().device is engine.status() (same payload as diagnostics).
const readRock = () => p.evaluate(() => {
  const st = vf().__compute.status();
  const dev = st.device || null;
  const m = dev && dev.metrics ? dev.metrics : null;
  return {
    active: st.active,
    ready: !!(dev && dev.ready),
    hasMetrics: !!m,
    rockUploads: m ? (m.rockUploads ?? null) : null,
    rockUploadBytes: m ? (m.rockUploadBytes ?? null) : null,
  };
});
// Wrapped stepping: return {ok:false} instead of crashing the suite mid-way.
const step = (n) => p.evaluate(async (k) => {
  try { await vf().__compute.step(k); return { ok: true }; }
  catch (e) { return { ok: false, err: String(e).slice(0, 160) }; }
}, n);

const r0 = await readRock();
const gpuLive = r0.active === 'webgpu' && r0.ready === true;

// C1 — metrics hook exists.
check('C1 webgpu compute active (engine attached)', gpuLive,
  `active=${r0.active} ready=${r0.ready} reason=${(backend && backend.compute && backend.compute.reason) || selectErr || 'n/a'}`);
check('C1 engine metrics reachable via __compute.status().device.metrics', r0.hasMetrics === true,
  `device=${r0.ready ? 'engine' : 'absent'}`);
check('C1 rockUploads / rockUploadBytes are numbers (RED pre-implementation)',
  typeof r0.rockUploads === 'number' && typeof r0.rockUploadBytes === 'number',
  `rockUploads=${r0.rockUploads} rockUploadBytes=${r0.rockUploadBytes}`);

if (!gpuLive) {
  skip('C2 idle stepping does not re-upload unchanged obstacles', 'no live WebGPU engine — upload accounting cannot be exercised in this run');
  skip('C2 initial world uploaded at least once', 'no live WebGPU engine');
  skip('C3 reset world re-uploads rebuilt statics', 'no live WebGPU engine');
  skip('C3 invariants finite after reset', 'no live WebGPU engine');
} else {
  // C2 — stable world. 120-tick settle (the world build's upload lands here or
  // earlier), then 600 idle ticks in chunks of 100. An untouched world has no
  // repack, so the revisioned gate must freeze the counter.
  const settle = await step(120);
  const base = await readRock();
  const walked = await p.evaluate(async () => {
    try { for (let c = 0; c < 6; c++) await vf().__compute.step(100); return { ok: true }; }
    catch (e) { return { ok: false, err: String(e).slice(0, 160) }; }
  });
  const idle = await readRock();
  check('C2 720 GPU ticks executed cleanly (120 settle + 600 idle)', settle.ok && walked.ok,
    settle.ok ? (walked.ok ? '6x100 idle chunks' : walked.err) : settle.err);
  check('C2 idle stepping does not re-upload unchanged obstacles',
    typeof base.rockUploads === 'number' && idle.rockUploads === base.rockUploads,
    `rockUploads baseline=${base.rockUploads} after+600=${idle.rockUploads}`);
  check('C2 initial world uploaded at least once (counter is live)',
    typeof base.rockUploads === 'number' && base.rockUploads >= 1,
    `rockUploads=${base.rockUploads} rockUploadBytes=${base.rockUploadBytes}`);

  // C4 — page errors observed through the idle window.
  check('C4 zero console/page errors so far (through idle stepping)', errors.length === 0, errors.slice(0, 3).join(' | '));

  // C3 — reset correctness. #reset rebuilds statics as a NEW array with the SAME
  // obstacle count, so only the bumped world revision can force the upload (a
  // length-only gate would wrongly skip it). Step the new world until settled.
  await p.evaluate(() => document.getElementById('reset').click());
  const settled = await p.evaluate(async () => {
    try { await vf().__compute.step(60); await vf().__compute.step(60); return { ok: true }; }
    catch (e) { return { ok: false, err: String(e).slice(0, 160) }; }
  });
  const after = await readRock();
  check('C3 reset world re-uploads rebuilt statics (same count, new revision)',
    settled.ok && typeof after.rockUploads === 'number' && after.rockUploads > idle.rockUploads,
    `before=${idle.rockUploads} after=${after.rockUploads}${settled.ok ? '' : ' walkErr=' + settled.err}`);
  const iv = await p.evaluate(() => { try { return vf().__test.invariants(); } catch (e) { return { finite: false, err: String(e) }; } });
  check('C3 invariants finite after reset', !!iv && iv.finite === true, JSON.stringify(iv).slice(0, 200));
}
check('C4 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('obstacles regress');
await b.close(); applyExit();
