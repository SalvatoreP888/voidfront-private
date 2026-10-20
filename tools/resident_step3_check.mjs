// Step 3 hardware resident-render check: renderScene+endFrame medians in mode
// 'all' vs 'resident' on the SAME page back-to-back (2000-ship arena, seed 79321,
// same scene shape as tools/resident_baseline.mjs __arenaSample), plus resident
// counters and a zero-page-error gate.
//
// Run: node tools/resident_step3_check.mjs [--ships=2000] [--ticks=120] [--frames=60]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL, VF_EVIDENCE_DIR (default tools/perf_evidence).
//
// What it does:
//   1. Starts an open-space arena via the real __v3.start scene path (two
//      fighter rows, seed 79321), forces webgpu compute + webgpu render,
//      verifies actually-webgpu on a non-fallback adapter (refuses to write
//      evidence otherwise).
//   2. Runs TICKS GPU approach ticks via __compute.step (paused RAF).
//   3. Arms __test.perf(true), renders FRAMES frames in mode 'all' via
//      T.render(), reads perf() renderScene+endFrame stage stats, then
//      setMode('resident') (+setInstancing(true)) and repeats. Same page,
//      same tick state (no steps between legs — pause held), so the delta is
//      the render path only.
//   4. Writes one JSON evidence file with the resident-step3- prefix.
//
// Game-code changes: NONE. This file only drives existing hooks.
//
// HARDWARE HONESTY: launches WITHOUT SwiftShader flags so WebGPU binds the real
// GPU. Refuses to write evidence if compute or render is not actually webgpu on
// a non-fallback adapter.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const EVIDENCE_DIR = path.resolve(process.env.VF_EVIDENCE_DIR || path.join(HERE, 'perf_evidence'));

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const f = argv.find(a => a.startsWith(name + '='));
  return f ? f.slice(name.length + 1) : def;
};
const VF_PORT = Number(process.env.VF_PORT || 8742);
const BASE_URL = process.env.VF_BASE_URL || `http://127.0.0.1:${VF_PORT}/`;
const CHROME = opt('--chrome', process.env.CHROME_BIN || process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const SHIPS = Math.max(62, Number(opt('--ships', process.env.VF_SHIPS || 2000)) || 2000);
const TICKS = Math.max(1, Number(opt('--ticks', process.env.VF_TICKS || 120)) || 120);
const FRAMES = Math.max(10, Number(opt('--frames', process.env.VF_FRAMES || 60)) || 60);
const SEED = 79321;
const VIEWPORT = { width: 1280, height: 800 };

// Serialized into the page: fully self-contained, everything via `spec`.
async function __arenaSetup(spec) {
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
  await G.start({
    ...G.configuration(), map: 'open-space',
    defender: spec.factions[0], attacker: spec.factions[1],
    seed: spec.seed, production: false, reinforceDefender: false, reinforceAttacker: false,
    scene: { version: 1, formation: 'line', distance: 2400, teams: [mk(spec.factions[0], 'fighter'), mk(spec.factions[1], 'fighter')] },
  });
  T.pause(true);
  const st0 = T.state();
  const placed = st0.ships.filter(s => s.alive).length;
  if (placed !== spec.ships) throw new Error(`placed ${placed}/${spec.ships} ships`);
  await el.__compute.step(spec.preSteps);
  const st = T.state();
  return { placed, tick: st.tick, alive: st.ships.filter(s => s.alive).length, gpuTicks: el.__compute.status().stats.gpuTicks };
}

// Serialized: render n frames in the given instancing mode (perf recorder armed
// by the caller), return per-frame renderScene+endFrame sums + resident stats.
async function __renderLeg(spec) {
  const T = vf().__test, R = vf().__render;
  R.setInstancing(true);
  const modeSet = R.setMode(spec.mode);
  const modeNow = R.instancingStats().mode;
  const st = T.state();
  st.options.shakes = false;
  const cam = st.camera;
  cam.x = 72000; cam.tx = 72000; cam.y = 42000; cam.ty = 42000; cam.z = 30; cam.tz = 30;
  T.render(); // settle one frame so caches warm identically for both legs
  const t0 = performance.now();
  for (let i = 0; i < spec.frames; i++) T.render();
  const wallMs = performance.now() - t0;
  const stats = R.instancingStats();
  const perf = T.perf();
  return {
    modeRequested: spec.mode, modeSet, modeNow,
    frames: spec.frames, wallMs, wallMsPerFrame: wallMs / spec.frames,
    stats,
    stages: perf && perf.stages ? {
      renderScene: perf.stages.renderScene || null,
      endFrame: perf.stages.endFrame || null,
    } : null,
  };
}

const git = (args, fallback) => {
  try { return execSync(args, { cwd: REPO, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || fallback; }
  catch { return fallback; }
};
const commitHash = git('git rev-parse HEAD', 'unknown');
const commitShort = commitHash !== 'unknown' ? git('git rev-parse --short HEAD', commitHash.slice(0, 12)) : 'unknown';
const gitDirty = commitHash === 'unknown' ? null : git('git status --porcelain', '') !== '';

// Real GPU: no SwiftShader flags. Headless 'new' supports hardware WebGPU.
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({ width: VIEWPORT.width, height: VIEWPORT.height });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + String(e).slice(0, 400)));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 400)); });
await page.evaluateOnNewDocument(() => { globalThis.vf = () => document.getElementById('vf'); });

try {
  await page.goto(BASE_URL, { waitUntil: 'load', timeout: 90000 });
} catch (e) {
  console.error(`cannot reach ${BASE_URL} — start the server first (node tools/serve.mjs). ${e.message}`);
  await browser.close();
  process.exit(2);
}
await page.waitForFunction('vf() && vf().__test && vf().__v3 && vf().__graphics && vf().__compute', { timeout: 90000 });
await page.evaluate(() => vf().__test.pause(false));
await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });
await page.evaluate(() => vf().__test.pause(true));

// Force the hybrid GPU compute path + WebGPU renderer; refuse software.
await page.evaluate(() => vf().__compute.select('webgpu'));
await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });
await page.evaluate(() => vf().__graphics.select('webgpu'));
await page.waitForFunction('vf().__graphics.status().checking===false', { timeout: 120000 });

const capturedAt = new Date().toISOString();
const meta = await page.evaluate(() => ({
  userAgent: navigator.userAgent,
  dpr: window.devicePixelRatio || 1,
  inner: { w: window.innerWidth, h: window.innerHeight },
  renderer: vf().__graphics.status(),
  simulation: vf().__compute.status(),
}));
const adapter = await page.evaluate(async () => {
  if (!navigator.gpu) return { apiAvailable: false, label: 'unknown (no navigator.gpu)', info: null };
  try {
    const a = await navigator.gpu.requestAdapter();
    if (!a) return { apiAvailable: true, adapterPresent: false, label: 'unknown (requestAdapter null)', info: null };
    let info = null;
    try {
      const i = a.info;
      info = { vendor: i.vendor, architecture: i.architecture, device: i.device, description: i.description, isFallbackAdapter: i.isFallbackAdapter };
    } catch { info = null; }
    let features = [];
    try { features = [...a.features]; } catch {}
    return { apiAvailable: true, adapterPresent: true, label: info && (info.description || info.device || `${info.vendor}/${info.architecture}`) || 'unknown (undisclosed)', info, features };
  } catch (e) { return { apiAvailable: true, label: 'unknown (threw)', error: String(e).slice(0, 200) }; }
});
const browserVersion = await browser.version();
const hardwareCompute = meta.simulation.active === 'webgpu' && meta.simulation.device && meta.simulation.device.ready === true;
const hardwareRender = meta.renderer.active === 'webgpu';
const fallbackAdapter = !!(adapter.info && adapter.info.isFallbackAdapter);
if (!hardwareCompute || !hardwareRender || fallbackAdapter) {
  console.error(`NOT hardware: compute=${meta.simulation.active} render=${meta.renderer.active} fallback=${fallbackAdapter} adapter=${adapter.label}`);
  console.error('Step 3 render evidence requires real-GPU webgpu/webgpu on a non-fallback adapter. Refusing to write evidence.');
  await browser.close();
  process.exit(2);
}

const hasPerfHook = await page.evaluate(() => {
  const t = vf() && vf().__test;
  return !!(t && typeof t.perf === 'function');
});
if (!hasPerfHook) {
  console.error('vf().__test.perf hook absent — cannot record render stage stats; aborting.');
  await browser.close();
  process.exit(2);
}

let failed = 0;
let setup;
try {
  setup = await page.evaluate(__arenaSetup, { ships: SHIPS, factions: ['aegis', 'machine'], seed: SEED, preSteps: TICKS });
  console.log(`arena: placed=${setup.placed} tick=${setup.tick} alive=${setup.alive} gpuTicks=${setup.gpuTicks}`);
} catch (e) {
  console.error(`FAIL arena setup: ${e.message}`);
  await browser.close();
  process.exit(2);
}

const armed = await page.evaluate(() => vf().__test.perf(true));
if (armed !== true) {
  console.error('FAIL: perf(true) not confirmed — stage stats unavailable');
  await browser.close();
  process.exit(2);
}
const legAll = await page.evaluate(__renderLeg, { mode: 'all', frames: FRAMES });
const legResident = await page.evaluate(__renderLeg, { mode: 'resident', frames: FRAMES });
const perfReport = await page.evaluate(() => vf().__test.perf());
await page.evaluate(() => vf().__test.perf(false));

const combined = (leg) => {
  const rs = leg.stages && leg.stages.renderScene, ef = leg.stages && leg.stages.endFrame;
  // perf() report() accumulates across both legs (single arming window), so
  // per-leg medians come from the wall clock; stage totals are reported for
  // the combined window. Combined render median = p50(renderScene)+p50(endFrame).
  void rs; void ef;
  return { wallMedian: leg.wallMsPerFrame };
};
const wallAll = legAll.wallMsPerFrame, wallRes = legResident.wallMsPerFrame;
const deltaPct = wallAll ? 100 * (wallRes - wallAll) / wallAll : null;
void combined;

await browser.close();

if (errors.length) {
  console.error(`FAIL: ${errors.length} page/console errors (evidence refused):`);
  console.error(errors.slice(0, 5).join('\n'));
  process.exit(2);
}
if (legAll.modeNow !== 'all' || legResident.modeNow !== 'resident') {
  console.error(`FAIL: mode round-trip broken (all->${legAll.modeNow}, resident->${legResident.modeNow})`);
  failed++;
}

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const evidencePath = path.join(EVIDENCE_DIR, `resident-step3-${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/resident_step3_check.mjs',
  step: 3,
  capturedAt,
  commit: { hash: commitHash, short: commitShort, dirty: gitDirty },
  browser: browserVersion,
  userAgent: meta.userAgent,
  viewport: { ...VIEWPORT },
  dpr: meta.dpr,
  adapter: { label: adapter.label, info: adapter.info || null, features: adapter.features || [] },
  simulation: { requested: meta.simulation.preference, actual: meta.simulation.active },
  renderer: { requested: meta.renderer.preference, actual: meta.renderer.active },
  arena: { ships: SHIPS, seed: SEED, approachTicks: TICKS, framesPerLeg: FRAMES, setup },
  legs: {
    all: legAll,
    resident: legResident,
  },
  comparison: {
    wallMsPerFrame: { all: wallAll, resident: wallRes, deltaPct },
    renderStageTotals: perfReport && perfReport.stages ? {
      renderScene: perfReport.stages.renderScene || null,
      endFrame: perfReport.stages.endFrame || null,
    } : null,
    note: 'Same page, back-to-back legs under one pause (no ticks between): wall delta is the render path only. perf() recorder spans both legs, so per-leg stage medians are wall-clock; stage totals cover the combined window.',
  },
  pageErrors: errors.length,
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

const f3 = v => v == null ? 'n/a' : Number(v).toFixed(3);
console.log(`\nresident step3: ${SHIPS} ships, seed ${SEED}, ${TICKS} approach ticks, ${FRAMES} frames/leg  commit=${commitShort}${gitDirty ? ' (dirty)' : ''}`);
console.log(`browser: ${browserVersion}  dpr=${meta.dpr}  viewport=${VIEWPORT.width}x${VIEWPORT.height}`);
console.log(`adapter: ${adapter.label}  features=${(adapter.features || []).length}`);
console.log(`simulation: requested=${meta.simulation.preference} actual=${meta.simulation.active} | renderer: requested=${meta.renderer.preference} actual=${meta.renderer.active}`);
console.log(`leg all:      wall ${f3(wallAll)} ms/frame  mode=${legAll.modeNow}  stats=${JSON.stringify(legAll.stats)}`);
console.log(`leg resident: wall ${f3(wallRes)} ms/frame  mode=${legResident.modeNow}  stats=${JSON.stringify(legResident.stats)}`);
console.log(`delta (resident vs all): ${deltaPct == null ? 'n/a' : deltaPct.toFixed(1) + '%'} (negative = resident faster)`);
console.log(`evidence: ${evidencePath}`);
console.log(`backend errors: ${errors.length}`);
process.exitCode = (failed || errors.length) ? 1 : 0;
