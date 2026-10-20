// Step 1 GPU timestamp profiling evidence: 300-tick profiled run at 2,000 ships.
//
// Run: node tools/profiling_check.mjs [--ticks=N] [--ships=N] [--chunk=N]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/).
// Env: CHROME_BIN, VF_BASE_URL, VF_EVIDENCE_DIR (default tools/perf_evidence).
//
// What it does:
//   1. Starts a 2,000-ship open-space arena via the real __v3.start scene path
//      (same scene shape as tools/resident_baseline.mjs __arenaSample, seed 79321).
//   2. Forces the webgpu compute backend, verifies actually-webgpu (refuses to
//      write evidence otherwise).
//   3. Enables GPU timestamp profiling via the surfaced page-side toggle
//      vf().__compute.profile(true) (-> engine.profilePasses in 03-main.js).
//   4. Steps 300 profiled ticks via __compute.step in chunks, sampling
//      metrics.motionGpuMs (GPU-side) vs metrics.motionWaitMs (readback-side)
//      after every tick, plus topologyGpuMs when nonzero.
//   5. Disables profiling, steps 10 more ticks, confirms counters freeze.
//   6. Writes tools/perf_evidence/resident-profile-<stamp>-<commit>.json.
//
// Unsupported branch: if the toggle reports {supported:false} (adapter lacks
// timestamp-query), the script exits 0 with a 'profiling unsupported, host
// timings stand' note and writes no evidence.
//
// HARDWARE HONESTY: launches WITHOUT SwiftShader flags so WebGPU binds the real
// GPU. Refuses to write evidence if compute is not actually webgpu.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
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
const SHIPS = Number(opt('--ships', process.env.VF_SHIPS || 2000));
const TICKS = Number(opt('--ticks', process.env.VF_TICKS || 300));
const PRE_STEPS = Number(opt('--presteps', process.env.VF_PRESTEPS || 120));
const CHUNK = Number(opt('--chunk', process.env.VF_CHUNK || 50));
const FREEZE_TICKS = 10;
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
  return { placed, tick: st.tick, gpuTicks: el.__compute.status().stats.gpuTicks };
}

// Serialized: enable GPU timestamp profiling via the surfaced toggle
// vf().__compute.profile(on) -> engine.profilePasses(on).
async function __profEnable() {
  const el = document.getElementById('vf');
  const C = el.__compute;
  if (!C || typeof C.profile !== 'function') {
    return { path: 'none', error: 'page-side profile hook absent: __compute.profile missing' };
  }
  const r = await C.profile(true);
  const d = C.status().device || {};
  return { path: '__compute.profile', result: r, profiling: d.profiling || null };
}

// Serialized: step n ticks, sampling per-tick GPU vs readback counters.
async function __profChunk(n) {
  const el = document.getElementById('vf');
  const out = [];
  for (let i = 0; i < n; i++) {
    await el.__compute.step(1);
    const d = el.__compute.status().device || {};
    const m = d.metrics || {};
    out.push({
      gpu: m.motionGpuMs ?? null,
      wait: m.motionWaitMs ?? null,
      submit: m.motionSubmitMs ?? null,
      topo: m.topologyGpuMs ?? null,
    });
  }
  const st = el.__test.state();
  return { samples: out, tick: st.tick, ships: st.ships.filter(s => s.alive).length, gpuTicks: el.__compute.status().stats.gpuTicks };
}

// Serialized: disable profiling; step freeze ticks; report whether GPU
// counters froze and the toggle state.
async function __profDisable(n) {
  const el = document.getElementById('vf');
  const C = el.__compute;
  const before = (C.status().device || {}).metrics || {};
  if (!C || typeof C.profile !== 'function') return { path: 'none', error: 'page-side profile hook absent on disable' };
  const path = '__compute.profile';
  const result = await C.profile(false);
  const profiling = (C.status().device || {}).profiling || null;
  for (let i = 0; i < n; i++) await C.step(1);
  const after = (C.status().device || {}).metrics || {};
  return {
    path, result, profiling,
    before: { gpu: before.motionGpuMs ?? null, topo: before.topologyGpuMs ?? null },
    after: { gpu: after.motionGpuMs ?? null, topo: after.topologyGpuMs ?? null },
    frozen: (before.motionGpuMs ?? null) === (after.motionGpuMs ?? null),
  };
}

const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const stats = a => a.length
  ? { n: a.length, min: Math.min(...a), median: median(a), mean: mean(a), max: Math.max(...a) }
  : { n: 0, min: null, median: null, mean: null, max: null };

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

// Force the hybrid GPU compute path; render backend stays as-is (sim-only run).
await page.evaluate(() => vf().__compute.select('webgpu'));
await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });

const capturedAt = new Date().toISOString();
const meta = await page.evaluate(() => ({
  userAgent: navigator.userAgent,
  dpr: window.devicePixelRatio || 1,
  inner: { w: window.innerWidth, h: window.innerHeight },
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
const fallbackAdapter = !!(adapter.info && adapter.info.isFallbackAdapter);
if (!hardwareCompute || fallbackAdapter) {
  console.error(`NOT hardware compute: compute=${meta.simulation.active} ready=${meta.simulation.device && meta.simulation.device.ready} fallback=${fallbackAdapter} adapter=${adapter.label}`);
  console.error('Profiling evidence requires real-GPU webgpu compute. Refusing to write evidence.');
  await browser.close();
  process.exit(2);
}

// Arena + close approach (unmeasured).
const spec = { ships: SHIPS, factions: ['aegis', 'machine'], seed: SEED, preSteps: PRE_STEPS };
const setup = await page.evaluate(__arenaSetup, spec);
console.log(`arena: open-space ships=${setup.placed}/${SHIPS} seed=${SEED} preSteps=${PRE_STEPS} tick=${setup.tick}`);

// Enable timestamp profiling.
const enabled = await page.evaluate(__profEnable);
console.log(`profiling toggle: path=${enabled.path} result=${JSON.stringify(enabled.result)} profiling=${JSON.stringify(enabled.profiling)}`);
if (enabled.error) {
  console.error(`cannot enable profiling page-side: ${enabled.error}`);
  await browser.close();
  process.exit(2);
}
if (enabled.result && enabled.result.supported === false) {
  console.log('profiling unsupported, host timings stand (adapter lacks timestamp-query; Step 0 host timings remain the baseline).');
  await browser.close();
  process.exit(0);
}

// Profiled run: TICKS ticks in CHUNK-sized page-side loops, per-tick samples.
const samples = [];
let lastInfo = null;
for (let done = 0; done < TICKS; done += CHUNK) {
  const n = Math.min(CHUNK, TICKS - done);
  const r = await page.evaluate(__profChunk, n);
  samples.push(...r.samples);
  lastInfo = r;
  console.log(`profiled ${samples.length}/${TICKS} ticks (tick=${r.tick} ships=${r.ships} gpuTicks=${r.gpuTicks})`);
}

// Disable + freeze check.
const freeze = await page.evaluate(__profDisable, FREEZE_TICKS);
console.log(`profiling off: frozen=${freeze.frozen} before=${JSON.stringify(freeze.before)} after=${JSON.stringify(freeze.after)} profiling=${JSON.stringify(freeze.profiling)}`);

await browser.close();

if (errors.length) {
  console.error(`page errors: ${errors.length}\n${errors.slice(0, 5).join('\n')}`);
  console.error('Refusing to write evidence with page errors.');
  process.exit(1);
}

const gpu = samples.map(s => s.gpu).filter(v => typeof v === 'number');
const wait = samples.map(s => s.wait).filter(v => typeof v === 'number');
const submit = samples.map(s => s.submit).filter(v => typeof v === 'number');
const topo = samples.map(s => s.topo).filter(v => typeof v === 'number');
if (!gpu.length || !wait.length) {
  console.error(`profiling produced no counters (gpu samples=${gpu.length} wait samples=${wait.length}); not writing evidence.`);
  process.exit(1);
}
const gpuStats = stats(gpu), waitStats = stats(wait);
const ratio = waitStats.median / gpuStats.median;

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const evidencePath = path.join(EVIDENCE_DIR, `resident-profile-${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/profiling_check.mjs (Step 1 GPU timestamp profiling)',
  capturedAt,
  commit: { hash: commitHash, short: commitShort, dirtyWorktree: gitDirty },
  browser: { version: browserVersion, userAgent: meta.userAgent, headless: 'new' },
  host: { platform: os.platform(), arch: os.arch(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, totalMem: os.totalmem() },
  viewport: { requested: { ...VIEWPORT }, actualInner: meta.inner },
  dpr: meta.dpr,
  backends: {
    simulation: { requested: meta.simulation.preference, actual: meta.simulation.active, reason: meta.simulation.reason },
  },
  adapter,
  setup: { ships: SHIPS, factions: spec.factions, seed: SEED, preSteps: PRE_STEPS, ticks: TICKS, chunk: CHUNK, placed: setup.placed, endTick: lastInfo.tick, endShips: lastInfo.ships, gpuTicks: lastInfo.gpuTicks },
  toggle: { path: enabled.path, result: enabled.result, profiling: enabled.profiling },
  split: {
    motionGpuMs: gpuStats,
    motionWaitMs: waitStats,
    ratioWaitOverGpu: ratio,
    motionSubmitMs: stats(submit),
    topologyGpuMs: stats(topo),
    note: 'motionGpuMs = summed GPU timestamp spans over the profiled dispatches (GPU-side execution). motionWaitMs = readback await per tick (readback-side). Either side dominating is an honest finding for where the next win lives.',
  },
  freezeCheck: { ticks: FREEZE_TICKS, frozen: freeze.frozen, before: freeze.before, after: freeze.after, profiling: freeze.profiling },
  errors: { count: 0, messages: [] },
  notes: [
    'Hardware run: no SwiftShader flags; evidence refused unless compute=webgpu (device ready) on a non-fallback adapter.',
    'Ticks driven by __compute.step with RAF paused; profiling is opt-in and disabled again before exit (zero-cost default preserved).',
  ],
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

const f3 = v => (v === null || v === undefined ? 'null' : Number(v).toFixed(3));
console.log(`\nprofiled ${TICKS} ticks at ${SHIPS} ships (seed ${SEED})`);
console.log(`median motionGpuMs (GPU-side)   = ${f3(gpuStats.median)} ms  [min ${f3(gpuStats.min)} max ${f3(gpuStats.max)} n=${gpuStats.n}]`);
console.log(`median motionWaitMs (readback)  = ${f3(waitStats.median)} ms  [min ${f3(waitStats.min)} max ${f3(waitStats.max)} n=${waitStats.n}]`);
console.log(`ratio wait/gpu = ${ratio.toFixed(2)}x  →  ${ratio >= 1 ? 'readback-side dominates; Step 2 (kill the roundtrip) is the next win' : 'GPU-side dominates; kernel work (Step 4 grid) is the next win'}`);
if (topo.length) console.log(`topologyGpuMs nonzero on ${topo.length}/${samples.length} ticks, median ${f3(stats(topo).median)} ms`);
else console.log('topologyGpuMs never nonzero during the run (no voxel fracture jobs dispatched).');
console.log(`evidence: ${evidencePath}`);
console.log('page errors: 0');
