// resident_step10_soak.mjs — Step 10 gate-4 soak battery (hardware-only, resident path).
//
// Drives LIVE wall-clock RAF battles on the graduated resident path and samples
// every 30s: ships/rounds/wrecks alive, JS heap, impactCheck ordered/dropped,
// active backends, tick monotonicity. Periodic #reset + respawn cycles verify
// roster continuity (no dropped units across resets).
//
// Soaks: (a) TWO 900s 2,000-ship soaks (re-runs of the Step 0 soak shape:
// production + reinforcements on, open-space arena); (b) ONE 1,800s 5,000-ship
// soak (production on, reinforcements off to bound growth at tier scale).
//
// Memory rule (gate 4): last-quartile median heap vs first-quartile median
// heap — growth <25% PASSES; otherwise FAIL (honest leak verdict with numbers).
// Battle-growth explanation is reported via per-unit heap but does NOT waive
// the 25% rule; a real leak FAILs the gate.
//
// Run: VF_HARDWARE=1 node tools/resident_step10_soak.mjs [--only=a|b|c]
//   (requires `node tools/serve.mjs` serving the repo root at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
// Evidence: tools/perf_evidence/resident-step10-soak-<label>-<stamp>.json
// Exit nonzero with an honest gate_failed report on ANY failed gate.
//
// Game-code changes: NONE. This file only drives existing hooks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, waitForRenderIdle, selectComputeBackend, selectRenderBackend,
  readBackendStatus, probeAdapter, readRuntimeInfo,
} from './harness.mjs';
import { evidencePath } from './evidence.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = resolveBaseUrl();
const failures = [];
function gate(name, ok, detail = '') {
  console.log((ok ? '  PASS ' : '  FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
}
const snap = (o) => JSON.parse(JSON.stringify(o ?? null));

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.findIndex(a => a === name || a.startsWith(name + '='));
  if (i < 0) return def;
  const a = argv[i];
  return a.includes('=') ? a.slice(name.length + 1) : (argv[i + 1] ?? def);
};
const ONLY = opt('--only', process.env.VF_SOAK_ONLY || 'all'); // a | b | c | all
const WINDOW_S = 30;
const VIEWPORT = { width: 1280, height: 800 };

// Soak definitions: Step 0 soak shape = production + reinforcements, live RAF.
const SOAKS = [
  { label: 'a-2000ship-900s', ships: 2000, seconds: 900, seed: 79321, production: true, reinforce: true, resetEveryWindows: 5 },
  { label: 'b-2000ship-900s', ships: 2000, seconds: 900, seed: 79322, production: true, reinforce: true, resetEveryWindows: 5 },
  { label: 'c-5000ship-1800s', ships: 5000, seconds: 1800, seed: 79323, production: true, reinforce: false, resetEveryWindows: 10 },
];
const selected = ONLY === 'all' ? SOAKS : SOAKS.filter(s => s.label.startsWith(ONLY));
if (!selected.length) { console.log('gate_failed: --only must be a, b, c, or all.'); process.exit(2); }

if (process.env.VF_HARDWARE !== '1') {
  console.log('gate_failed: VF_HARDWARE=1 is required (hardware-only soak proof).');
  process.exit(2);
}

// Serialized into the page: fully self-contained arena start (same scene call
// the UI uses, same rows layout as tools/resident_baseline.mjs).
function __startArena(spec) {
  const el = document.getElementById('vf');
  const T = el.__test, G = el.__v3;
  const per = spec.ships / 2;
  const rows = Math.ceil(per / 100), last = per - (rows - 1) * 100;
  const mk = (faction, cls) => {
    const bp = el.__shipyard.preset(faction, cls);
    const arr = [];
    for (let i = 0; i < rows; i++) arr.push({ blueprint: bp, count: i === rows - 1 ? last : 100 });
    return arr;
  };
  return G.start({
    ...G.configuration(), map: 'open-space',
    defender: 'militia', attacker: 'machine',
    seed: spec.seed, production: spec.production,
    reinforceDefender: spec.reinforce, reinforceAttacker: spec.reinforce,
    scene: { version: 1, formation: 'line', distance: 2400, teams: [mk('militia', 'fighter'), mk('machine', 'fighter')] },
  }).then(() => {
    T.pause(true);
    const st = T.state();
    const placed = st.ships.filter(s => s.alive).length;
    if (placed !== spec.ships) throw new Error('placed ' + placed + '/' + spec.ships + ' ships');
    return { placed, tick: st.tick, sim: st.sim };
  });
}

// Serialized: one 30s-window sample. Read-only except perf() re-arm.
function __sample() {
  const el = document.getElementById('vf');
  const T = el.__test, st = T.state();
  let ships = 0;
  for (const s of st.ships) if (s.alive) ships++;
  let impact = null, impactErr = null;
  try { impact = T.impact.check(); } catch (e) { impactErr = String((e && e.message) || e).slice(0, 120); }
  let digest = null;
  try { digest = el.__recovery.digest(); } catch (e) { digest = { error: String((e && e.message) || e).slice(0, 120) }; }
  return {
    tick: st.tick, sim: st.sim, epoch: null,
    ships, rounds: st.rounds.length, wrecks: st.wrecks.length,
    heapBytes: (typeof performance !== 'undefined' && performance.memory) ? performance.memory.usedJSHeapSize : null,
    impact: impact ? { ordered: impact.ordered, unordered: impact.unordered, dropped: impact.dropped } : { error: impactErr },
    digest,
    computeActive: el.__compute.status().active,
    graduated: el.__resident.status().graduated,
  };
}

// Serialized: enable the full resident GPU path (all landed family toggles).
function __enableResident() {
  const el = document.getElementById('vf');
  const T = el.__test;
  const tried = [];
  const set = (obj, name, on) => {
    try {
      if (obj && typeof obj[name] === 'function') tried.push(name + '=' + JSON.stringify(obj[name](on)));
      else tried.push('ABSENT:' + name);
    } catch (e) { tried.push('ERR:' + name + ':' + String((e && e.message) || e).slice(0, 80)); }
  };
  set(T.ballistic, 'setGpuCandidates', true);
  set(T.ballistic, 'setGpuLifecycle', true);
  set(T.ballistic, 'setGpuPd', true);
  set(T.ballistic, 'setGpuBlast', true);
  set(T.ballistic, 'setGpuBeam', true);
  set(T.topology, 'setGpuTopology', true);
  return { tried, resident: el.__resident.status() };
}

const { browser, executablePath, args, swiftShader } = await launchBrowser();
if (swiftShader) {
  console.log('gate_failed: SwiftShader flags detected in launch args; refusing hardware claim.');
  await browser.close();
  process.exit(2);
}
const { page: p, errors } = await openAppPage(browser);
console.log('resident-step10 soak battery: ' + selected.map(s => s.label).join(', '));
console.log('  chrome: ' + executablePath);
console.log('  args: ' + JSON.stringify(args));
await p.setViewport({ width: VIEWPORT.width, height: VIEWPORT.height });
await gotoApp(p, BASE);
await waitAppReady(p);
const runtime = await readRuntimeInfo(p, p ? undefined : undefined).catch(() => null);
console.log('  runtime: ' + JSON.stringify(runtime));

// Backend selection: webgpu compute + webgpu render, non-fallback.
try { await selectComputeBackend(p, 'webgpu'); } catch (e) { console.log('  compute select err: ' + String(e).slice(0, 160)); }
await waitForComputeIdle(p).catch(() => {});
try { await selectRenderBackend(p, 'webgpu'); } catch (e) { console.log('  render select err: ' + String(e).slice(0, 160)); }
await waitForRenderIdle(p).catch(() => {});
const backend = await readBackendStatus(p).catch(() => null);
const adapter = await probeAdapter(p);
console.log('  compute: ' + backend?.compute?.active + ' render: ' + backend?.graphics?.active);
console.log('  adapter: ' + JSON.stringify(adapter).slice(0, 300));
gate('hardware backends active (compute=webgpu, render=webgpu)',
  backend?.compute?.active === 'webgpu' && backend?.graphics?.active === 'webgpu',
  'compute=' + backend?.compute?.active + ' render=' + backend?.graphics?.active);
gate('adapter is non-fallback hardware',
  adapter?.apiAvailable !== false && !(adapter?.info?.isFallbackAdapter),
  'isFallbackAdapter=' + adapter?.info?.isFallbackAdapter + ' label=' + adapter?.label);
if (failures.length) {
  console.log('gate_failed: refusing soak battery without hardware webgpu backends.');
  await browser.close();
  process.exit(2);
}

// Warmup: the VF-024 graduation blocker requires a live healthy lifecycle
// (synced>0, zero dropped/fallbacks) + VF-021 needs gpuTicks>0, so run real
// GPU ticks with rounds in flight BEFORE asserting graduation. The arena is
// planted via __startArena, toggles on, then 600 GPU ticks of close approach
// (same shape as Step 9: 60 + 600 ticks) to generate combat.
await p.evaluate(__startArena, { ships: 2000, seed: 79191, production: true, reinforce: true });
await p.evaluate(__enableResident);
console.log('  warmup: 60 GPU ticks...');
await p.evaluate(async (n) => { await vf().__compute.step(n); }, 60);
await waitForComputeIdle(p).catch(() => {});
console.log('  warmup: 600 GPU ticks (close approach + combat)...');
await p.evaluate(async (n) => { await vf().__compute.step(n); }, 600);
await waitForComputeIdle(p).catch(() => {});
const warm = await p.evaluate(() => ({
  resident: document.getElementById('vf').__resident.status(),
  lifecycle: document.getElementById('vf').__test.ballistic.lifecycle(),
  impact: document.getElementById('vf').__test.impact.check(),
  gpuTicks: document.getElementById('vf').__compute.status().stats.gpuTicks,
}));
console.log('  warmup resident: ' + JSON.stringify(warm.resident));
console.log('  warmup lifecycle: ' + JSON.stringify(warm.lifecycle));
console.log('  warmup impact: ordered=' + warm.impact.ordered + ' unordered=' + warm.impact.unordered + ' dropped=' + warm.impact.dropped + ' gpuTicks=' + warm.gpuTicks);
gate('resident path graduated after warmup', warm.resident.graduated === true,
  'graduated=' + warm.resident.graduated + ' blockers=' + JSON.stringify(warm.resident.blockers));
if (failures.length) {
  console.log('gate_failed: resident path not graduated after live warmup; refusing soak battery.');
  await browser.close();
  process.exit(2);
}

const commit = await p.evaluate(() => (document.documentElement?.dataset?.commit || 'unknown')).catch(() => 'unknown');

for (const def of selected) {
  const windows = def.seconds / WINDOW_S;
  console.log(`\nsoak ${def.label}: ${def.ships} ships, ${def.seconds}s (${windows} windows x ${WINDOW_S}s), seed=${def.seed}`);
  const planted = await p.evaluate(__startArena, {
    ships: def.ships, seed: def.seed, production: def.production, reinforce: def.reinforce,
  });
  console.log('  planted: ' + JSON.stringify(planted));
  // Re-assert toggles after the arena start (scene start may reset them).
  const re = await p.evaluate(__enableResident);
  console.log('  re-enabled: graduated=' + re.resident.graduated);

  const series = [];
  const resets = [];
  const soakErrors = [];
  const errMark = errors.length;
  await p.evaluate(() => vf().__test.pause(false));
  const soakStart = Date.now();
  let prev = null, prevTick = planted.tick, monotonicViolations = 0;
  for (let w = 1; w <= windows; w++) {
    const target = soakStart + w * WINDOW_S * 1000;
    await new Promise(r => setTimeout(r, Math.max(0, target - Date.now())));
    // Periodic reset + respawn cycle (roster continuity proof). #reset bumps
    // the epoch, clearing sticky graduation — so re-warm with live GPU ticks
    // (rounds in flight) before resuming, exactly like the initial warmup.
    let resetEvent = null;
    if (w % def.resetEveryWindows === 0 && w < windows) {
      const before = await p.evaluate(__sample);
      await p.evaluate(() => vf().__test.pause(true));
      await waitForComputeIdle(p).catch(() => {});
      await p.evaluate(() => { document.getElementById('reset').click(); });
      const replant = await p.evaluate(__startArena, {
        ships: def.ships, seed: def.seed + w, production: def.production, reinforce: def.reinforce,
      });
      await p.evaluate(__enableResident);
      await waitForComputeIdle(p).catch(() => {});
      await p.evaluate(async (n) => { await vf().__compute.step(n); }, 120);
      await waitForComputeIdle(p).catch(() => {});
      const reg = await p.evaluate(() => document.getElementById('vf').__resident.status());
      await p.evaluate(() => vf().__test.pause(false));
      resetEvent = { window: w, shipsBefore: before.ships, replanted: replant.placed, expected: def.ships, regraduated: reg.graduated, reBlockers: reg.blockers };
      resets.push(resetEvent);
      prevTick = replant.tick;
      console.log(`  reset@${w}: shipsBefore=${before.ships} replanted=${replant.placed}/${def.ships} regraduated=${reg.graduated}`);
      if (replant.placed !== def.ships) soakErrors.push(`reset@${w}: replanted ${replant.placed}/${def.ships}`);
      if (!reg.graduated) soakErrors.push(`reset@${w}: resident not re-graduated after re-warm: ${JSON.stringify(reg.blockers)}`);
    }
    const s = await p.evaluate(__sample);
    const wallSeconds = (Date.now() - soakStart) / 1000;
    s.window = w; s.wallSeconds = wallSeconds;
    if (prev) {
      s.deltaTicks = s.tick - prev.tick;
      s.deltaSim = s.sim - prev.sim;
      s.windowWall = wallSeconds - prev.wallSeconds;
      s.simRate = s.windowWall > 0 ? s.deltaSim / s.windowWall : null;
    }
    if (s.tick < prevTick && !resetEvent) { monotonicViolations++; soakErrors.push(`window ${w}: tick moved backwards ${prevTick}->${s.tick} outside a reset`); }
    prevTick = s.tick;
    if (s.impact && s.impact.error) soakErrors.push(`window ${w}: impact check error: ${s.impact.error}`);
    if (s.impact && (s.impact.unordered || s.impact.dropped)) soakErrors.push(`window ${w}: impact unordered=${s.impact.unordered} dropped=${s.impact.dropped}`);
    if (s.graduated !== true) soakErrors.push(`window ${w}: resident not graduated`);
    if (s.computeActive !== 'webgpu') soakErrors.push(`window ${w}: compute backend=${s.computeActive}`);
    series.push(s); prev = s;
    console.log(`  w${w}/${windows} t=${wallSeconds.toFixed(0)}s tick=${s.tick} ships=${s.ships} rounds=${s.rounds} wrecks=${s.wrecks} heap=${s.heapBytes == null ? 'n/a' : (s.heapBytes / 1048576).toFixed(1) + 'MiB'} impact=${s.impact?.ordered === true ? 'ordered' : JSON.stringify(s.impact)}`);
  }
  await p.evaluate(() => vf().__test.pause(true));
  const pageErrors = errors.slice(errMark);

  // Heap verdict: last-quartile median vs first-quartile median, growth <25%.
  const heaps = series.map(s => s.heapBytes).filter(v => typeof v === 'number');
  const q = Math.max(1, Math.floor(series.length / 4));
  const med = (a) => { const srt = a.slice().sort((x, y) => x - y); return srt.length ? srt[Math.floor(srt.length / 2)] : null; };
  const firstQ = med(heaps.slice(0, q)), lastQ = med(heaps.slice(-q));
  const growthPct = (firstQ && lastQ) ? 100 * (lastQ / firstQ - 1) : null;
  const heapVerdict = growthPct == null ? 'UNKNOWN (no heap readings)'
    : growthPct < 25 ? 'PASS' : 'FAIL (unbounded trend: +' + growthPct.toFixed(1) + '%)';
  // Per-unit heap: is growth explained by battle growth?
  const firstShips = med(series.slice(0, q).map(s => s.ships));
  const lastShips = med(series.slice(-q).map(s => s.ships));
  const perUnit = (firstQ && lastQ && firstShips && lastShips)
    ? { firstMiBPerShip: (firstQ / firstShips / 1048576), lastMiBPerShip: (lastQ / lastShips / 1048576) } : null;

  const resetContinuity = resets.every(r => r.replanted === r.expected);
  const ev = {
    tool: 'tools/resident_step10_soak.mjs (Step 10 gate-4 soak)',
    capturedAt: new Date().toISOString(),
    label: def.label,
    ships: def.ships, seconds: def.seconds, seed: def.seed,
    windowSeconds: WINDOW_S, windows,
    production: def.production, reinforce: def.reinforce,
    environment: {
      chrome: await browser.version(), viewport: VIEWPORT, dpr: 1,
      adapter: snap(adapter), runtime: snap(runtime),
      backends: snap(backend), commit,
      settings: 'resident path: candidates+lifecycle+pd+blast+beam+topology GPU on, graduated=' + re.resident.graduated,
    },
    series,
    heapAnalysis: {
      rule: 'last-quartile median heap vs first-quartile median heap: growth <25% passes; a real leak FAILs',
      readings: heaps.length, quartiles: q,
      firstQuartileMedianBytes: firstQ, lastQuartileMedianBytes: lastQ,
      growthPercent: growthPct, verdict: heapVerdict,
      perUnitHeap: perUnit,
      firstQuartileMedianShips: firstShips, lastQuartileMedianShips: lastShips,
    },
    resetLog: resets,
    resetContinuity: { cycles: resets.length, allFull: resetContinuity },
    monotonic: { violations: monotonicViolations },
    pageErrors, soakErrors,
    result: { completed: true, zeroErrors: pageErrors.length === 0 && soakErrors.length === 0 },
  };
  const stamp = ev.capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
  const evPath = evidencePath(`resident-step10-soak-${def.label}-${stamp}.json`);
  fs.writeFileSync(evPath, JSON.stringify(ev, null, 2) + '\n');
  console.log(`  evidence: ${evPath}`);
  console.log(`  heap: firstQ=${firstQ == null ? 'n/a' : (firstQ / 1048576).toFixed(1) + 'MiB'} lastQ=${lastQ == null ? 'n/a' : (lastQ / 1048576).toFixed(1) + 'MiB'} growth=${growthPct == null ? 'n/a' : growthPct.toFixed(1) + '%'} verdict=${heapVerdict}`);
  gate(`soak ${def.label}: heap verdict ${heapVerdict}`, heapVerdict === 'PASS', `growth=${growthPct == null ? 'n/a' : growthPct.toFixed(1) + '%'}`);
  gate(`soak ${def.label}: reset continuity (${resets.length} cycles)`, resetContinuity);
  gate(`soak ${def.label}: tick monotonic`, monotonicViolations === 0, monotonicViolations + ' violations');
  gate(`soak ${def.label}: zero errors`, ev.result.zeroErrors, JSON.stringify(soakErrors.slice(0, 3)) + ' pageErrors=' + pageErrors.length);
}

await browser.close();
if (failures.length) { console.log('\ngate_failed:\n- ' + failures.join('\n- ')); process.exit(1); }
console.log('\nsoak battery: all gates hold.');
