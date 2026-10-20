// resident_step9_check.mjs — Step 9 graduation proof driver (hardware-only).
//
// Drives the app to 4/4 blockers clear, asserts residentStatus().graduated===true
// + requestResident() granted + auto-preference picks webgpu, then forces device
// loss and proves the REBUILD path (fresh engine, monotonic ticks, continuous
// digest, journal rebuilt/resumed). Hardware-only per VF_HARDWARE=1 semantics:
// refuses unless launched without SwiftShader flags AND compute=webgpu +
// render=webgpu, non-fallback.
//
// Exact hook names (read from modular/js/03-main.js, 01-compute.js):
//   __resident.status/request/blockers/selfCheck, __recovery.journal/digest,
//   __compute.step/select/status/loseDevice, __graphics.select/status,
//   __test.ballistic.setGpuCandidates/setGpuLifecycle/lifecycleAvailable/check.
//
// Run: VF_HARDWARE=1 node tools/resident_step9_check.mjs
//   (requires `node tools/serve.mjs` serving the repo root at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
// Evidence: tools/perf_evidence/resident-step9-graduation-<stamp>.json
// Exit nonzero with an honest gate_failed report on ANY failed step.
import fs from 'node:fs';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, waitForRenderIdle, selectComputeBackend, selectRenderBackend,
  readBackendStatus, probeAdapter, readRuntimeInfo,
} from './harness.mjs';
import { evidencePath } from './evidence.mjs';

const BASE = resolveBaseUrl();
const failures = [];
function gate(name, ok, detail = '') {
  console.log((ok ? '  PASS ' : '  FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
}
const snap = (o) => JSON.parse(JSON.stringify(o ?? null));

if (process.env.VF_HARDWARE !== '1') {
  console.log('gate_failed: VF_HARDWARE=1 is required (hardware-only graduation proof).');
  process.exit(2);
}
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
if (swiftShader) {
  console.log('gate_failed: SwiftShader flags detected in launch args; refusing hardware claim.');
  await b.close();
  process.exit(2);
}
const { page: p, errors } = await openAppPage(b);
console.log('resident-step9 graduation proof');
console.log('  chrome: ' + executablePath);
console.log('  args: ' + JSON.stringify(args));
await gotoApp(p, BASE);
await waitAppReady(p);
const runtime = await readRuntimeInfo(p, b);
console.log('  runtime: ' + JSON.stringify(runtime));

// ---- Backend selection: webgpu compute + webgpu render, non-fallback ----
let backend = null, selErr = '';
try {
  backend = await selectComputeBackend(p, 'webgpu');
} catch (e) { selErr = String((e && e.message) || e).slice(0, 200); }
await waitForComputeIdle(p).catch(() => {});
try {
  await selectRenderBackend(p, 'webgpu');
} catch (e) { selErr += ' render:' + String((e && e.message) || e).slice(0, 200); }
await waitForRenderIdle(p).catch(() => {});
backend = await readBackendStatus(p).catch(() => backend);
const computeActive = backend?.compute?.active;
const renderActive = backend?.graphics?.active;
const adapter = await probeAdapter(p);
console.log('  compute: ' + computeActive + ' render: ' + renderActive);
console.log('  adapter: ' + JSON.stringify(adapter).slice(0, 300));
const fallbackAdapter = !!(adapter?.info?.isFallbackAdapter);
gate('hardware backends active (compute=webgpu, render=webgpu)',
  computeActive === 'webgpu' && renderActive === 'webgpu',
  'compute=' + computeActive + ' render=' + renderActive + (selErr ? ' err=' + selErr : ''));
gate('adapter is non-fallback hardware', adapter?.apiAvailable !== false && fallbackAdapter === false,
  'isFallbackAdapter=' + adapter?.info?.isFallbackAdapter + ' label=' + adapter?.label);
if (failures.length) {
  console.log('gate_failed: refusing graduation proof without hardware webgpu backends.');
  await b.close();
  process.exit(2);
}

// ---- Plant a deterministic battle (real UI reset hook + fixed spawns) ----
await p.evaluate(() => {
  const btn = document.getElementById('reset');
  if (!btn) throw new Error('plant: #reset hook missing');
  btn.click();
});
await p.evaluate(() => vf().__test.pause(true));
await p.evaluate(() => {
  const t = vf().__test;
  const st = t.state();
  const site = st.sites[6];
  if (!site) throw new Error('plant: site 6 missing');
  const objs = [];
  for (let team = 0; team < 2; team++) {
    const dir = team ? 1 : -1;
    for (const cap of ['flagship', 'bastion', 'carrier']) {
      const s = t.spawn(team, cap, site.x + dir * 800, site.y, false);
      if (!s) throw new Error('plant: capital spawn failed');
      objs.push(s);
    }
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996, rr = 70 + Math.sqrt(i) * 30;
      const s = t.spawn(team, 'fighter', site.x + dir * (620 + Math.cos(a) * rr), site.y + Math.sin(a) * rr, false);
      if (!s) throw new Error('plant: fighter spawn failed');
      objs.push(s);
    }
  }
  for (const s of objs) { s.objective = 6; s.aiNext = st.sim + 5; }
});

// ---- Clear the 4 blockers with live GPU work ----
// VF-021: run GPU ticks for gpuTicks>0.
await p.evaluate(async (n) => { await vf().__compute.step(n); }, 60);
await waitForComputeIdle(p);
// VF-023 + VF-024: enable GPU candidates + full lifecycle, then fight.
await p.evaluate(() => {
  vf().__test.ballistic.setGpuCandidates(true);
  vf().__test.ballistic.setGpuLifecycle(true);
});
await p.evaluate(async (n) => { await vf().__compute.step(n); }, 600);
await waitForComputeIdle(p);
// VF-029: the dry-run self-check runs inside residentBlockers(); also record it.
const drill = await p.evaluate(() => vf().__resident.selfCheck({ quiet: true }));
console.log('  dry-run self-check: ' + JSON.stringify(drill).slice(0, 240));

const pre = await p.evaluate(() => ({
  blockers: vf().__resident.blockers(),
  status: vf().__resident.status(),
  compute: vf().__compute.status(),
  impact: vf().__test.impact.check(),
  lifecycle: vf().__test.ballistic.lifecycle(),
  lifecycleAvailable: vf().__test.ballistic.lifecycleAvailable(),
}));
console.log('  blockers: ' + JSON.stringify(pre.blockers));
console.log('  gpuTicks=' + pre.compute?.stats?.gpuTicks
  + ' impact(ordered/unordered/dropped)=' + pre.impact?.ordered + '/' + pre.impact?.unordered + '/' + pre.impact?.dropped
  + ' lifecycle(synced/dropped/fallbacks)=' + pre.lifecycle?.synced + '/' + pre.lifecycle?.dropped + '/' + pre.lifecycle?.fallbacks);
gate('VF-021 compact motion bridge cleared (gpuTicks>0)', pre.compute?.stats?.gpuTicks > 0,
  'gpuTicks=' + pre.compute?.stats?.gpuTicks);
gate('VF-023 ordered impact protocol cleared', pre.impact?.ordered === true && pre.impact?.unordered === 0 && pre.impact?.dropped === 0,
  JSON.stringify({ ordered: pre.impact?.ordered, unordered: pre.impact?.unordered, dropped: pre.impact?.dropped }));
gate('VF-024 ballistic lifecycle cleared (synced>0, zero drops/fallbacks)',
  pre.lifecycleAvailable === true && pre.lifecycle?.synced > 0 && pre.lifecycle?.dropped === 0 && pre.lifecycle?.fallbacks === 0,
  JSON.stringify(pre.lifecycle));
gate('VF-029 dry-run self-check ok', drill?.ok === true, JSON.stringify(drill).slice(0, 160));
gate('resident blockers array EMPTY', Array.isArray(pre.blockers) && pre.blockers.length === 0,
  JSON.stringify(pre.blockers));
gate('graduated===true + experimental===false + mode===resident',
  pre.status?.graduated === true && pre.status?.experimental === false && pre.status?.mode === 'resident',
  JSON.stringify({ graduated: pre.status?.graduated, experimental: pre.status?.experimental, mode: pre.status?.mode }));

// ---- Grant ----
const grant = await p.evaluate(() => vf().__resident.request());
gate('requestResident() granted', grant?.granted === true && grant?.mode === 'resident',
  JSON.stringify(grant).slice(0, 200));
const grantJournal = await p.evaluate(() => vf().__recovery.journal().filter((e) => e.kind === 'resident-granted'));
gate('grant recorded in journal (resident-granted)', grantJournal.length > 0,
  'entries=' + grantJournal.length);

// ---- Auto-preference: cpu still works, auto picks webgpu with GPU RESIDENT UI ----
const preGrantGpuTicks = pre.compute?.stats?.gpuTicks ?? 0;
await p.evaluate(async () => { await vf().__compute.select('cpu'); });
await waitForComputeIdle(p).catch(() => {});
const cpuLeg = await p.evaluate(() => ({
  active: vf().__compute.status().active,
  simText: document.getElementById('simulationStatus')?.textContent ?? '',
}));
gate('cpu preference still works (one click away)', cpuLeg.active === 'cpu', 'active=' + cpuLeg.active);
await p.evaluate(async (n) => { await vf().__compute.step(n); }, 5);
// select() is async (fresh-engine creation takes seconds): await the promise,
// THEN wait for idle. A fire-and-forget evaluate + idle-wait races engine
// creation and reads stale cpu state.
await p.evaluate(async () => { await vf().__compute.select('auto'); });
await p.waitForFunction(`vf() && vf().__compute && vf().__compute.status().checking === false && vf().__compute.status().inFlight === false`, { timeout: 120000 });
await p.waitForFunction(`vf() && vf().__compute && vf().__compute.status().active === 'webgpu'`, { timeout: 120000 });
await p.evaluate(async (n) => { await vf().__compute.step(n); }, 120);
await waitForComputeIdle(p).catch(() => {});
const autoLeg = await p.evaluate(() => ({
  active: vf().__compute.status().active,
  preference: vf().__compute.status().preference,
  simText: document.getElementById('simulationStatus')?.textContent ?? '',
  coverage: document.getElementById('simulationCoverage')?.textContent ?? '',
  resident: vf().__resident.status(),
  blockers: vf().__resident.blockers(),
  gpuTicks: vf().__compute.status().stats?.gpuTicks,
}));
gate('auto preference activates webgpu on capable hardware', autoLeg.active === 'webgpu',
  'active=' + autoLeg.active + ' preference=' + autoLeg.preference);
gate('auto leg UI shows GPU RESIDENT text', /GPU RESIDENT/.test(autoLeg.simText),
  JSON.stringify(autoLeg.simText).slice(0, 160));
gate('blockers still empty after auto reselect', Array.isArray(autoLeg.blockers) && autoLeg.blockers.length === 0,
  JSON.stringify(autoLeg.blockers));
gate('gpuTicks monotonic across cpu->auto reselect', (autoLeg.gpuTicks ?? 0) >= preGrantGpuTicks,
  'pre=' + preGrantGpuTicks + ' auto=' + autoLeg.gpuTicks);

// ---- Force loss: rebuild path ----
// The auto leg above may leave active=cpu (auto init is async and the check
// must not depend on it). Force an explicit webgpu engine for the loss leg:
// loseDevice on a null engine journals but destroys nothing, and there is no
// device to rebuild. This mirrors real graduated operation (resident active).
await p.evaluate(async () => { await vf().__compute.select('webgpu'); });
await p.waitForFunction(`vf() && vf().__compute && vf().__compute.status().active === 'webgpu' && vf().__compute.status().checking === false && vf().__compute.status().inFlight === false`, { timeout: 120000 });
const lossPre = await p.evaluate(() => ({
  tick: vf().__test.state().tick,
  sim: vf().__test.state().sim,
  digest: vf().__recovery.digest(),
  ctx: vf().__compute.status().device?.contextId ?? null,
  journalLen: vf().__recovery.journal().length,
}));
console.log('  pre-loss: tick=' + lossPre.tick + ' digest=' + lossPre.digest?.hash + ' ctx=' + lossPre.ctx);
await p.evaluate(() => { vf().__compute.loseDevice(); });
// Readiness: journal records loss + rebuild/resume AND a fresh ready engine answers.
let rebuilt = null, waitErr = null;
try {
  await p.waitForFunction(
    `vf() && vf().__compute && vf().__recovery
      && vf().__recovery.journal().some(e => e.kind === 'device-loss')
      && (vf().__recovery.journal().some(e => e.kind === 'resumed-tick')
        || vf().__recovery.journal().some(e => e.kind === 'rebuild-refused')
        || vf().__recovery.journal().some(e => e.kind === 'rebuild-failed'))
      && vf().__compute.status().checking === false
      && vf().__compute.status().inFlight === false`,
    { timeout: 120000 },
  );
} catch (e) { waitErr = String((e && e.message) || e).slice(0, 300); }
try {
  // NOTE: vf().__test.state() is NOT structured-cloneable (live Maps/Sets/
  // class instances) — bundling it with other fields makes the WHOLE evaluate
  // resolve undefined with no throw. Capture fields in separate evaluates and
  // project state() down to primitives only.
  const compute = await p.evaluate(() => vf().__compute.status());
  const journal = await p.evaluate(() => vf().__recovery.journal());
  const st = await p.evaluate(() => ({ tick: vf().__test.state().tick, sim: vf().__test.state().sim, ships: vf().__test.state().ships.length, alive: vf().__test.state().ships.filter((s) => s.alive).length, rounds: vf().__test.state().rounds.length, wrecks: vf().__test.state().wrecks.length }));
  const digest = await p.evaluate(() => vf().__recovery.digest());
  const simText = await p.evaluate(() => document.getElementById('simulationStatus')?.textContent ?? '');
  rebuilt = { compute, journal, st, digest, simText };
  console.log('  rebuilt keys: ' + Object.keys(rebuilt || {}).join(',') + ' journalLen=' + (rebuilt && rebuilt.journal && rebuilt.journal.length));
  if (waitErr) rebuilt.timeout = waitErr;
} catch (e) { rebuilt = { timeout: 'evaluate failed: ' + String((e && e.message) || e).slice(0, 200) }; }
gate('rebuild readiness settled (loss + rebuild/resume journaled, backend idle)',
  !!(rebuilt && !rebuilt.timeout),
  rebuilt && rebuilt.timeout ? 'predicate/evaluate issue: ' + rebuilt.timeout : 'active=' + (rebuilt && rebuilt.compute && rebuilt.compute.active));
let timeline = null;
if (rebuilt && !rebuilt.timeout) {
  const kinds = rebuilt.journal.map((e) => e.kind);
  const seqOf = (k) => (rebuilt.journal.filter((e) => e.kind === k).map((e) => e.seq));
  gate('journal contains device-loss', kinds.includes('device-loss'), 'seqs=' + seqOf('device-loss'));
  gate('journal contains rebuild-start', kinds.includes('rebuild-start'), 'seqs=' + seqOf('rebuild-start'));
  gate('journal contains engine-rebuilt', kinds.includes('engine-rebuilt'), 'seqs=' + seqOf('engine-rebuilt'));
  gate('journal contains resumed-tick', kinds.includes('resumed-tick'), 'seqs=' + seqOf('resumed-tick'));
  // Fresh engine identity: context id differs (ComputeEngine.create allocates
  // brand-new buffers on a new device; the dead device's buffers are never trusted).
  const postCtx = rebuilt.compute?.device?.contextId ?? null;
  gate('fresh engine identity (no dead-buffer resurrection)', rebuilt.compute?.active === 'webgpu'
    && rebuilt.compute?.device?.ready === true && postCtx !== null && postCtx !== lossPre.ctx,
    'ctx ' + lossPre.ctx + ' -> ' + postCtx + ' ready=' + rebuilt.compute?.device?.ready);
  // No rewind: the world held on the CPU reference during rebuild, ticks/sim static
  // while paused, digest continuous with the committed pre-loss tick.
  gate('tick monotonic (no rewind across loss)', rebuilt.st?.tick === lossPre.tick && rebuilt.st?.sim >= lossPre.sim,
    'lossTick=' + lossPre.tick + ' resumedTick=' + rebuilt.st?.tick);
  gate('digest continuous (identical roster digest pre/post)',
    rebuilt.digest?.hash === lossPre.digest?.hash && rebuilt.digest?.alive === lossPre.digest?.alive,
    'pre=' + lossPre.digest?.hash + '/' + lossPre.digest?.alive + ' post=' + rebuilt.digest?.hash + '/' + rebuilt.digest?.alive);
  // Journal contiguous => zero lost commands.
  let contiguous = rebuilt.journal.length > 0, gapAt = -1;
  for (let i = 1; i < rebuilt.journal.length; i++) {
    if (rebuilt.journal[i].seq !== rebuilt.journal[i - 1].seq + 1) { contiguous = false; gapAt = i; break; }
  }
  gate('journal contiguous (zero lost commands)', contiguous, 'entries=' + rebuilt.journal.length + (gapAt >= 0 ? ' gapAt=' + gapAt : ''));
  console.log('  post-rebuild ui: ' + JSON.stringify(rebuilt.simText).slice(0, 200));
  // Ticks advance on the rebuilt engine.
  await p.evaluate(async (n) => { await vf().__compute.step(n); }, 10);
  await waitForComputeIdle(p).catch(() => {});
  const advancing = await p.evaluate(() => ({ tick: vf().__test.state().tick, gpuTicks: vf().__compute.status().stats?.gpuTicks }));
  gate('ticks advance on rebuilt engine', advancing.tick > rebuilt.st.tick && advancing.gpuTicks > 0,
    'tick ' + rebuilt.st.tick + ' -> ' + advancing.tick + ' gpuTicks=' + advancing.gpuTicks);
  timeline = {
    lossTick: lossPre.tick, lossSim: lossPre.sim, lossDigest: lossPre.digest,
    resumedTick: rebuilt.st.tick, resumedSim: rebuilt.st.sim, resumedDigest: rebuilt.digest,
    preCtx: lossPre.ctx, postCtx,
    journal: rebuilt.journal.map((e) => ({ seq: e.seq, kind: e.kind, tick: e.tick, detail: e.detail })),
    uiText: rebuilt.simText.slice(0, 400),
    advancing,
  };
}
gate('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

// ---- Evidence ----
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const evidence = {
  tool: 'resident_step9_check.mjs', date: new Date().toISOString(),
  hardware: { VF_HARDWARE: process.env.VF_HARDWARE, swiftShader, executablePath, args, runtime, adapter: snap(adapter) },
  viewport: { w: runtime?.viewport?.w ?? null, h: runtime?.viewport?.h ?? null, dpr: runtime?.dpr ?? null },
  backends: { compute: computeActive, render: renderActive },
  blockers: snap(pre.blockers),
  graduation: snap(pre.status),
  drill: snap(drill),
  counters: {
    gpuTicks: pre.compute?.stats?.gpuTicks ?? null,
    impact: snap(pre.impact), lifecycle: snap(pre.lifecycle), lifecycleAvailable: pre.lifecycleAvailable,
  },
  grant: snap(grant),
  grantJournal: snap(grantJournal),
  autoPreference: snap({ active: autoLeg.active, preference: autoLeg.preference, simText: autoLeg.simText, coverage: autoLeg.coverage?.slice(0, 300), resident: autoLeg.resident, gpuTicks: autoLeg.gpuTicks }),
  cpuLeg: snap(cpuLeg),
  lossRebuildTimeline: snap(timeline),
  errors: errors.slice(0, 10),
  gateFailed: failures.length > 0, failures,
};
let evPath = '';
try {
  evPath = evidencePath('resident-step9-graduation-' + stamp + '.json');
  fs.writeFileSync(evPath, JSON.stringify(evidence, null, 2));
  console.log('evidence: ' + evPath);
} catch (e) {
  console.log('evidence write failed: ' + String((e && e.message) || e).slice(0, 200));
}
await b.close();
if (failures.length) {
  console.log('gate_failed (' + failures.length + '):');
  for (const f of failures) console.log('  - ' + f);
  console.log('SUITE INSERT (Step9Suite owns the suite; do not edit it from here):');
  console.log('  Append a graduated-leg section to tools/regress_resident_recovery.mjs after Leg A:');
  console.log('  `node tools/resident_step9_check.mjs` (VF_HARDWARE=1) drives blockers->grant->auto->rebuild;');
  console.log('  insertion point: after the Leg A block (globalThis.__legA assignment), before the Leg B header.');
  process.exit(1);
}
console.log('resident-step9 graduation proof COMPLETE: graduated + granted + auto-resident + rebuild-after-loss.');
