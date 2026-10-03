// regress_bridge.mjs — VF-021 compact motion bridge + VF-022 resident render state gate.
//
// Run: node tools/regress_bridge.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — see VF_PORT in tools/serve.mjs).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL (default http://127.0.0.1:<VF_PORT>/).
//
// RED-FIRST: BEFORE the VF-021/VF-022 hunks are applied this suite MUST fail —
//   the engine exposes no motionCompact/bridgeStatus (B1), __compute.bridge is
//   absent (B2-B4), and no motionUploadBytes counters exist (B3). Never edit
//   application source to make this suite pass; apply the item's hunks instead.
//
// Contract under test:
//   VF-021 — motion keeps GPU buffers across ticks; uploads dirty/sparse spans
//     (never re-uploading unchanged floats); returns a compact 25-float view per
//     actor (VIEW_STRIDE) covering EVERY host consumer field; telemetry ring
//     carries per-tick transport only. Transport bytes (upload+readback) drop vs
//     the full 96-float roundtrip at identical simulation behavior.
//   VF-022 — the engine keeps a persistent on-GPU view buffer across ticks
//     (re-projectable without re-simulating) and the host keeps one reusable
//     render-view buffer (8 floats/ship, no per-pass pose copy) that matches
//     ship state exactly.
//
// Checks:
//   B0  webgpu compute active (engine attached; SwiftShader software is fine).
//   B1  consumer coverage: every host-consumed motion field is in the VIEW
//       layout (explicit audit list below vs page CONSUMERS + VIEW slots).
//   B2  exact parity: full motion() vs compact projection of the SAME resident
//       buffers is bit-identical; view bytes <= 35% of full bytes.
//   B3  live transport: 30 GPU ticks via __compute.step; compact ticks applied,
//       readback bytes < 40% and total transport < 75% of the full equivalent.
//   B4  resident render state: render-view buffer matches all ships exactly,
//       count/stride/tick consistent; re-projection of resident buffers stable.
//   B5  golden unchanged: forced-CPU deterministic scenario fingerprint still
//       matches tools/golden/rounds_cpu.json (same scenario module as
//       regress_rounds, cannot drift).
//   B6  bridge.wgsl source-of-truth: the embedded BRIDGE literal decodes to the
//       canonical modular/js/shaders/bridge.wgsl file (plus trailing newline).
//   B7  zero console/page errors throughout.
//
// SwiftShader-flagged runs are labeled software, never hardware GPU.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus, waitForComputeIdle,
} from './harness.mjs';
import { captureScenario, computeFingerprint, printDetailDiff, SCENARIO } from './golden_rounds.mjs';

// ---- B1 audit list: every field the host reads from a motion result ---------
// Mirrors applyComputeResult (identity gate, finite validation, pose/attitude/
// steering/shield commits) plus engine-side validation. Slot names must exist
// in the page VIEW layout; VIEW_SRC maps each slot to its STRIDE-96 source.
const CONSUMED_SLOTS = Object.freeze(['X', 'Y', 'VX', 'VY', 'ANGLE', 'SPIN',
  'FLAME', 'ROUTEUNTIL', 'ROUTEX', 'ROUTEY', 'HASROUTE', 'SIDE', 'AIVX', 'AIVY',
  'OMEGA', 'E0', 'E1', 'E2', 'E3', 'ON0', 'ON1', 'ON2', 'ON3', 'SHIELDSUM', 'ID']);
const EXPECTED_CONSUMERS = Object.freeze([
  'applyComputeResult identity gate', 'applyComputeResult pose commit',
  'applyComputeResult attitude commit', 'applyComputeResult steering commit',
  'applyComputeResult shield commit', 'applyComputeResult finite validation',
  'engine motion validation', 'renderScene mass pose', 'telemetry ring',
]);

// ---- B6 literal decoder (self-contained; no dependency on sibling items) ---
function decodeJsLiteral(body) {
  return body.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t')
    .replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('bridge regress (VF-021/VF-022)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// Boot settles on its own readiness predicates (no fixed sleeps): let the
// initial backend selection finish while the world is LIVE, then pause the RAF
// loop so __compute.step is the only tick driver for the GPU sections.
await p.evaluate(() => vf().__test.pause(false));
await waitForComputeIdle(p, { timeout: 120000 });
await p.evaluate(() => vf().__test.pause(true));

const adapter = await probeAdapter(p);
let backend = null, selectErr = '';
try { backend = await selectComputeBackend(p, 'webgpu'); }
catch (err) { selectErr = String((err && err.message) || err).slice(0, 200); backend = await readBackendStatus(p); }
logBackendStatus(backend, adapter, swiftShader);

// ---- B6 first (Node-side file check; fails RED when bridge.wgsl is absent) --
let b6ok = false, b6detail = '';
try {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const computeSrc = fs.readFileSync(path.join(root, 'modular', 'js', '01-compute.js'), 'utf8');
  const fileSrc = fs.readFileSync(path.join(root, 'modular', 'js', 'shaders', 'bridge.wgsl'), 'utf8');
  const m = computeSrc.match(/const BRIDGE="((?:[^"\\]|\\.)*)";/);
  if (!m) b6detail = 'no const BRIDGE="..."; literal in 01-compute.js (RED pre-implementation)';
  else if (decodeJsLiteral(m[1]) + '\n' === fileSrc) { b6ok = true; b6detail = 'embedded literal == bridge.wgsl (' + fileSrc.length + ' B)'; }
  else b6detail = 'embedded BRIDGE literal drifts from bridge.wgsl';
} catch (e) { b6detail = 'bridge sources unreadable: ' + String((e && e.message) || e).slice(0, 160); }
check('B6 bridge.wgsl source-of-truth (embedded literal == file)', b6ok, b6detail);

// Engine metrics + bridge report readers (same payload as diagnostics).
const readMetrics = () => p.evaluate(() => {
  const st = vf().__compute.status();
  return {
    active: st.active, ready: !!(st.device && st.device.ready),
    metrics: (st.device && st.device.metrics) || null,
    stats: st.stats || null,
  };
});
const readBridge = () => p.evaluate(async () => {
  if (typeof vf().__compute.bridge !== 'function') return null;
  try { return await vf().__compute.bridge(); } catch (e) { return { error: String((e && e.message) || e).slice(0, 200) }; }
});
const step = (n) => p.evaluate(async (k) => {
  try { await vf().__compute.step(k); return { ok: true }; }
  catch (e) { return { ok: false, err: String((e && e.message) || e).slice(0, 200) }; }
}, n);

const m0 = await readMetrics();
const gpuLive = m0.active === 'webgpu' && m0.ready === true;
check('B0 webgpu compute active (engine attached)', gpuLive,
  `active=${m0.active} ready=${m0.ready} reason=${(backend && backend.compute && backend.compute.reason) || selectErr || 'n/a'}`);
check('B0 engine metrics reachable via __compute.status().device.metrics', !!m0.metrics, 'device=' + (m0.ready ? 'engine' : 'absent'));
const hasCounters = !!m0.metrics && ['motionUploadBytes', 'motionUploadSaved', 'motionReadbackBytes'].every(k => typeof m0.metrics[k] === 'number');
check('B1 motion upload/readback counters are numbers (RED pre-implementation)',
  hasCounters, 'metrics=' + JSON.stringify(m0.metrics ? { u: m0.metrics.motionUploadBytes, s: m0.metrics.motionUploadSaved, r: m0.metrics.motionReadbackBytes } : null));

const bridge0 = await readBridge();
check('B1 __compute.bridge() report hook exists (RED pre-implementation)', !!bridge0 && !bridge0.error,
  bridge0 ? ('keys=' + Object.keys(bridge0).join(',')) : 'absent');
if (bridge0 && !bridge0.error) {
  const slots = (bridge0.bridge && bridge0.bridge.slots) || {};
  const stride = bridge0.bridge && bridge0.bridge.viewStride;
  check('B1 VIEW stride is 25 floats/actor', stride === 25, 'viewStride=' + stride);
  const missing = CONSUMED_SLOTS.filter(s => !(s in slots));
  check('B1 every host-consumed motion field is in the VIEW layout', missing.length === 0,
    missing.length ? 'missing=' + missing.join(',') : 'all ' + CONSUMED_SLOTS.length + ' slots covered');
  const pageConsumers = ((bridge0.bridge && bridge0.bridge.consumers) || []).map(c => c.consumer);
  const missingC = EXPECTED_CONSUMERS.filter(c => !pageConsumers.includes(c));
  check('B1 explicit CPU consumer coverage list intact', missingC.length === 0,
    missingC.length ? 'missing=' + missingC.join(';') : pageConsumers.length + ' consumers audited');
  check('B1 compact bridge supported by engine', bridge0.compactSupported === true, 'compactSupported=' + bridge0.compactSupported);
  const par = bridge0.parity;
  check('B2 full-vs-compact projection is bit-identical (same resident buffers)',
    !!par && par.ok === true && par.mismatches === 0,
    par ? ('ok=' + par.ok + ' mismatches=' + par.mismatches + (par.error ? ' ' + par.error : '')) : 'no parity result');
  if (par && par.ok) {
    const ratio = par.viewBytes / Math.max(1, par.fullBytes);
    check('B2 view readback <= 35% of full readback', ratio <= 0.35,
      `view=${par.viewBytes}B full=${par.fullBytes}B ratio=${(ratio * 100).toFixed(2)}%`);
  }
}

if (gpuLive) {
  const tick0 = (await p.evaluate(() => vf().__test.state().tick));
  const g0 = (m0.stats && m0.stats.gpuTicks) || 0;
  const cx0 = (m0.metrics && m0.metrics.compactTicks) || 0;
  const rk0 = (m0.metrics && m0.metrics.rockUploadBytes) || 0;
  // Per-tick accounting: the live world spawns/destroys ships mid-run, so the
  // exact full-equivalent is summed per tick (actors * 384B + 64B params).
  let stepsOk = true, stepErr = '', upSum = 0, rbSum = 0, frameSum = 0, actorTicks = 0;
  for (let k = 0; k < 30; k++) {
    const before = await readMetrics();
    const s = await step(1);
    if (!s.ok) { stepsOk = false; stepErr = s.err; break; }
    const after = await readMetrics();
    const a = (after.metrics && after.metrics.actors) || 0;
    upSum += ((after.metrics && after.metrics.motionUploadBytes) || 0) - ((before.metrics && before.metrics.motionUploadBytes) || 0);
    rbSum += ((after.metrics && after.metrics.motionReadbackBytes) || 0) - ((before.metrics && before.metrics.motionReadbackBytes) || 0);
    frameSum += a * 384 + 64; actorTicks += a;
  }
  check('B3 30 GPU ticks stepped clean', stepsOk === true, stepErr || 'ok');
  const m1 = await readMetrics();
  const bridge1 = await readBridge();
  const st1 = await p.evaluate(() => { const s = vf().__test.state(); return { tick: s.tick, alive: s.ships.filter(x => x.alive && !x.transit).length }; });
  const g1 = (m1.stats && m1.stats.gpuTicks) || 0;
  const cx1 = (m1.metrics && m1.metrics.compactTicks) || 0;
  const rk1 = (m1.metrics && m1.metrics.rockUploadBytes) || 0;
  const gpuTicks = g1 - g0, cxDelta = cx1 - cx0;
  check('B3 ticks advanced under the bridge', stepsOk && st1.tick === tick0 + 30, `tick ${tick0} -> ${st1.tick}`);
  check('B3 GPU ticks applied (no silent fallback to CPU)', gpuTicks >= 30, `gpuTicks +${gpuTicks}`);
  check('B3 every GPU tick used the compact bridge', cxDelta >= 30 && (bridge1 && bridge1.lastBridgeCompact === true),
    `compactTicks +${cxDelta} lastBridgeCompact=${bridge1 && bridge1.lastBridgeCompact}`);
  if (actorTicks > 0 && gpuTicks > 0) {
    const fleetUp = upSum - (rk1 - rk0); // params stay in (part of frameSum); rock re-uploads excluded
    check('B3 readback bytes < 40% of exact full-equivalent', rbSum < 0.40 * (frameSum - 64 * gpuTicks),
      `readback +${rbSum}B vs full-equiv ${frameSum - 64 * gpuTicks}B (${(100 * rbSum / Math.max(1, frameSum - 64 * gpuTicks)).toFixed(1)}%) over ${gpuTicks} ticks`);
    check('B3 total transport (upload+readback) < 75% of exact full roundtrip', rbSum + upSum < 0.75 * 2 * frameSum,
      `transport +${rbSum + upSum}B vs full roundtrip ${2 * frameSum}B (${(100 * (rbSum + upSum) / Math.max(1, 2 * frameSum)).toFixed(1)}%)`);
    check('B3 sparse upload never exceeds the exact full upload', fleetUp <= frameSum,
      `fleet upload +${fleetUp}B vs exact full ${frameSum}B (saved ${frameSum - fleetUp}B)`);
    console.log(`     transport/actor-tick: full roundtrip 768B actual ${((rbSum + upSum) / Math.max(1, actorTicks)).toFixed(1)}B`);
  } else {
    check('B3 transport measured against live actors', false, `actorTicks=${actorTicks} gpuTicks=${gpuTicks}`);
  }
  const rv = bridge1 && bridge1.renderView;
  check('B4 resident render-view buffer exact (RED pre-implementation)',
    !!rv && rv.mismatches === 0 && rv.count === st1.alive && rv.stride === 8 && rv.tick === st1.tick,
    rv ? ('mismatches=' + rv.mismatches + ' count=' + rv.count + '/' + st1.alive + ' stride=' + rv.stride + ' tick=' + rv.tick + '/' + st1.tick) : 'absent');
} else {
  skip('B3 live transport under the compact bridge', 'webgpu compute not active — ' + (selectErr || 'no reason'));
  skip('B4 resident render-view buffer exact', 'webgpu compute not active');
}

// ---- B5: golden unchanged (forced CPU, canonical scenario module) -----------
let cpuOk = false, cpuErr = '';
try {
  const b2 = await selectComputeBackend(p, 'cpu');
  cpuOk = !!(b2 && b2.compute && b2.compute.active === 'cpu');
} catch (e) { cpuErr = String((e && e.message) || e).slice(0, 200); }
check('B5 compute backend is cpu (forced CPU mode for golden)', cpuOk, 'actual=' + (cpuOk ? 'cpu' : 'unknown') + (cpuErr ? ' — ' + cpuErr : ''));
let run = null, scenarioErr = '';
try { run = await captureScenario(p, errors); }
catch (e) { scenarioErr = String((e && e.message) || e).slice(0, 300); }
check('B5 deterministic scenario ran (' + SCENARIO.steps + ' ticks in ' + SCENARIO.chunk + '-tick chunks)', !!run, scenarioErr);
if (run) {
  let goldenText = null;
  try { goldenText = fs.readFileSync(new URL('./golden/rounds_cpu.json', import.meta.url), 'utf8'); }
  catch { goldenText = null; }
  if (!goldenText || !goldenText.trim()) {
    check('B5 fingerprint vs tools/golden/rounds_cpu.json', false, 'golden file missing — capture first');
  } else {
    let golden = null;
    try { golden = JSON.parse(goldenText.trim().split(/\r?\n/).filter(Boolean).pop()); }
    catch { golden = null; }
    if (!golden || typeof golden.fingerprint !== 'string') {
      check('B5 fingerprint vs tools/golden/rounds_cpu.json', false, 'golden file unreadable');
    } else {
      const fp = computeFingerprint(run.detail);
      const ok = check('B5 golden fingerprint unchanged (a80212f3…)', fp === golden.fingerprint,
        'actual=' + fp + ' expected=' + golden.fingerprint);
      if (!ok && golden.detail) printDetailDiff('golden', golden.detail, 'current', run.detail);
      else console.log('     fingerprint: ' + fp);
    }
  }
}

check('B7 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('bridge regress');
await b.close(); applyExit();
