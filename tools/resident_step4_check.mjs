// Step 4 sort-grid hardware check: motionGpuMs (grid+motion GPU time) at 2,000
// ships vs the Step 1 atomic baseline, plus motionAwait p50, impactCheck()
// ordered, end-state counts, and a zero-page-error gate.
//
// Run: node tools/resident_step4_check.mjs [--ships=2000] [--ticks=120]
//   [--approach=120] [--suites=path/to/step4-suite-results.json]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL, VF_EVIDENCE_DIR (default tools/perf_evidence).
//
// What it does:
//   1. Starts a 2,000-ship open-space arena via the real __v3.start scene path
//      (same scene shape as tools/profiling_check.mjs __arenaSetup, seed 79321).
//   2. Forces webgpu compute + webgpu render, verifies actually-webgpu on a
//      non-fallback adapter (refuses to write evidence otherwise).
//   3. Runs APPROACH GPU ticks unmeasured, enables GPU timestamp profiling,
//      arms __test.perf(true), runs TICKS measured GPU ticks sampling
//      metrics.motionGpuMs / motionWaitMs per tick, disarms perf, disables
//      profiling (zero-cost default restored).
//   4. Detects the grid kind from the served motion.wgsl text: 'sort-grid' when
//      a cellStart/cellEnd (or keys/indices) range interface is present,
//      otherwise 'atomic-linked-cell' (contingency path — labeled honestly).
//   5. Reads the Step 1 atomic baseline motionGpuMs median from the newest
//      tools/perf_evidence/resident-profile-*.json and records the delta
//      (either direction is an honest finding; no forced win).
//   6. Records __test.impact.check().ordered, alive/rounds/wrecks counts.
//   7. Optionally embeds gate-suite results from --suites JSON
//      ({suite: {exit, tail}} as written by the operator from the real runs).
//   8. Writes one JSON evidence file with the resident-step4- prefix.
//
// Game-code changes: NONE. This file only drives existing hooks.
//
// HARDWARE HONESTY: launches WITHOUT SwiftShader flags so WebGPU binds the real
// GPU. Refuses to write evidence if compute or render is not actually webgpu on
// a non-fallback adapter.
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
const TICKS = Number(opt('--ticks', process.env.VF_TICKS || 120));
const APPROACH = Number(opt('--approach', process.env.VF_APPROACH || 120));
const CHUNK = 30;
const SEED = 79321;
const VIEWPORT = { width: 1280, height: 800 };
const SUITES_PATH = opt('--suites', process.env.VF_SUITES || '');

// Serialized into the page: fully self-contained, everything via `spec`.
// Same scene shape as tools/profiling_check.mjs __arenaSetup.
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

// Serialized: enable GPU timestamp profiling via the surfaced toggle.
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

// Serialized: disable profiling; read end state + impact check.
async function __finish() {
  const el = document.getElementById('vf');
  const C = el.__compute;
  const r = (C && typeof C.profile === 'function') ? await C.profile(false) : null;
  const st = el.__test.state();
  const impact = (el.__test.impact && typeof el.__test.impact.check === 'function')
    ? el.__test.impact.check()
    : { error: 'impact check hook absent' };
  return {
    profileOff: r,
    tick: st.tick,
    alive: st.ships.filter(s => s.alive).length,
    rounds: st.rounds.length,
    wrecks: st.wrecks.length,
    gpuTicks: el.__compute.status().stats.gpuTicks,
    impact,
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

// Step 1 atomic baseline: newest resident-profile-*.json with a numeric
// split.motionGpuMs.median (expected ~0.066ms @2000 ships).
let baseline = { file: null, median: null };
{
  const files = fs.readdirSync(EVIDENCE_DIR)
    .filter(f => /^resident-profile-.*\.json$/.test(f))
    .map(f => ({ f, t: fs.statSync(path.join(EVIDENCE_DIR, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  for (const { f } of files) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(EVIDENCE_DIR, f), 'utf8'));
      const m = j && j.split && j.split.motionGpuMs && j.split.motionGpuMs.median;
      if (typeof m === 'number') {
        baseline = {
          file: f,
          median: m,
          ships: (j.setup && j.setup.ships) || null,
          capturedAt: j.capturedAt || null,
        };
        break;
      }
    } catch {}
  }
}
if (baseline.median == null) {
  console.error(`no Step 1 resident-profile-*.json with split.motionGpuMs.median found in ${EVIDENCE_DIR}; cannot compare.`);
  process.exit(2);
}

// Grid-kind detection from the SERVED motion.wgsl (what the browser ran).
let gridProbe = { error: null, kind: null, bytes: 0 };
try {
  const res = await fetch(BASE_URL + 'js/shaders/motion.wgsl');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  // Sort-grid primary: real counting-sort range interface — exclusive prefix
  // starts[] consumed as starts[cell] ranges (not a comment mention).
  const hasPureSort = /starts\[cell/.test(text);
  // Plan contingency: atomic linked-cell build retained (atomicExchange +
  // build_grid + cell_head) with sorted-order consumption (cell_count /
  // cell_sorted min-greater walk over the chains).
  const hasContingency = /atomicExchange/.test(text) && /cell_sorted|cell_count/.test(text);
  const hasAtomic = /atomicExchange|cell_head/.test(text);
  const kind = hasPureSort && !hasAtomic ? 'sort-grid'
    : hasContingency ? 'atomic-sorted-consumption'
    : hasAtomic ? 'atomic-linked-cell' : 'unknown';
  gridProbe = {
    error: null,
    bytes: text.length,
    hasRangeInterface: hasPureSort,
    hasContingency,
    hasAtomicGrid: hasAtomic,
    kind,
    contingency: kind === 'atomic-sorted-consumption',
    note: kind === 'sort-grid'
      ? 'served motion.wgsl builds a sorted index-range grid fully on GPU (counting sort).'
      : kind === 'atomic-sorted-consumption'
      ? 'PLAN CONTINGENCY: atomic linked-cell build retained; steer/collide consume candidates in (cell,index)-sorted order via cell_count/cell_sorted. Sort-based build measured slower; labeled honestly per plan.'
      : 'served motion.wgsl still uses the atomic linked-cell grid (contingency path or pre-landing state).',
  };
} catch (e) {
  gridProbe = { error: String(e && e.message || e).slice(0, 200), kind: 'unknown', bytes: 0 };
}
console.log(`grid probe: kind=${gridProbe.kind} bytes=${gridProbe.bytes}${gridProbe.error ? ' err=' + gridProbe.error : ''}`);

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
  console.error('Step 4 grid evidence requires real-GPU webgpu/webgpu on a non-fallback adapter. Refusing to write evidence.');
  await browser.close();
  process.exit(2);
}

// Arena + close approach (unmeasured).
const spec = { ships: SHIPS, factions: ['aegis', 'machine'], seed: SEED, preSteps: APPROACH };
const setup = await page.evaluate(__arenaSetup, spec);
console.log(`arena: open-space ships=${setup.placed}/${SHIPS} seed=${SEED} approach=${APPROACH} tick=${setup.tick}`);

// Enable timestamp profiling.
const enabled = await page.evaluate(__profEnable);
console.log(`profiling toggle: path=${enabled.path} result=${JSON.stringify(enabled.result)} profiling=${JSON.stringify(enabled.profiling)}`);
if (enabled.error || (enabled.result && enabled.result.supported === false)) {
  console.error(`profiling unavailable (${enabled.error || 'supported:false'}) — motionGpuMs comparison impossible; refusing evidence.`);
  await browser.close();
  process.exit(2);
}

// Arm the perf recorder for the measured window (motionAwait stage).
const armed = await page.evaluate(() => vf().__test.perf(true));
if (armed !== true) {
  console.error('FAIL: perf(true) not confirmed — motionAwait stage stats unavailable');
  await browser.close();
  process.exit(2);
}

// Measured run: TICKS ticks in CHUNK-sized page-side loops.
const samples = [];
let lastInfo = null;
for (let done = 0; done < TICKS; done += CHUNK) {
  const n = Math.min(CHUNK, TICKS - done);
  const r = await page.evaluate(__profChunk, n);
  samples.push(...r.samples);
  lastInfo = r;
  console.log(`profiled ${samples.length}/${TICKS} ticks (tick=${r.tick} ships=${r.ships} gpuTicks=${r.gpuTicks})`);
}
const perfReport = await page.evaluate(() => vf().__test.perf());
await page.evaluate(() => vf().__test.perf(false));

// Disable profiling + end state + impact check.
const fin = await page.evaluate(__finish);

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
const motionAwaitStage = perfReport && perfReport.stages && perfReport.stages.motionAwait || null;

const deltaMs = gpuStats.median - baseline.median;
const deltaPct = baseline.median ? 100 * deltaMs / baseline.median : null;

// Optional gate-suite results embedded verbatim (operator-written JSON from the
// real runs: {suite: {exit, tail}}).
let suites = null;
if (SUITES_PATH) {
  try {
    suites = JSON.parse(fs.readFileSync(path.resolve(SUITES_PATH), 'utf8'));
  } catch (e) {
    console.error(`WARN: cannot read --suites file ${SUITES_PATH}: ${String(e && e.message || e).slice(0, 200)} (continuing without suite lines)`);
    suites = null;
  }
}

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const evidencePath = path.join(EVIDENCE_DIR, `resident-step4-${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/resident_step4_check.mjs (Step 4 sort-grid hardware qualification)',
  step: 4,
  capturedAt,
  commit: { hash: commitHash, short: commitShort, dirty: gitDirty },
  browser: { version: browserVersion, userAgent: meta.userAgent, headless: 'new' },
  host: { platform: os.platform(), arch: os.arch(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, totalMem: os.totalmem() },
  viewport: { requested: { ...VIEWPORT }, actualInner: meta.inner },
  dpr: meta.dpr,
  backends: {
    simulation: { requested: meta.simulation.preference, actual: meta.simulation.active, reason: meta.simulation.reason },
    renderer: { requested: meta.renderer.preference, actual: meta.renderer.active },
  },
  adapter,
  arena: { ships: SHIPS, seed: SEED, approachTicks: APPROACH, measuredTicks: TICKS, setup },
  grid: {
    kind: gridProbe.kind,
    servedMotionWgslBytes: gridProbe.bytes,
    hasRangeInterface: gridProbe.hasRangeInterface ?? null,
    hasContingency: gridProbe.hasContingency ?? null,
    hasAtomicGrid: gridProbe.hasAtomicGrid ?? null,
    probeError: gridProbe.error,
    note: gridProbe.note || null,
    contingency: gridProbe.contingency === true
      ? 'PLAN CONTINGENCY TAKEN: sort-based build measured slower than atomic; atomic linked-cell build retained with (cell,index)-sorted consumption. Labeled honestly per plan.'
      : null,
  },
  baseline: {
    file: baseline.file,
    capturedAt: baseline.capturedAt,
    ships: baseline.ships,
    motionGpuMsMedian: baseline.median,
    note: 'Step 1 atomic-grid baseline (tools/profiling_check.mjs evidence).',
  },
  split: {
    motionGpuMs: gpuStats,
    motionWaitMs: waitStats,
    motionSubmitMs: stats(submit),
    topologyGpuMs: stats(topo),
    motionAwaitStage,
    endTick: lastInfo.tick,
    endShips: lastInfo.ships,
    gpuTicks: lastInfo.gpuTicks,
  },
  comparison: {
    baselineMotionGpuMsMedian: baseline.median,
    step4MotionGpuMsMedian: gpuStats.median,
    deltaMs,
    deltaPct,
    note: 'Negative delta = sort-grid GPU time faster than the atomic baseline. Either direction is reported honestly; no forced win.',
  },
  impactCheck: fin.impact,
  state: { tick: fin.tick, alive: fin.alive, rounds: fin.rounds, wrecks: fin.wrecks, gpuTicks: fin.gpuTicks },
  suites,
  errors: { count: 0, messages: [] },
  notes: [
    'Hardware run: no SwiftShader flags; evidence refused unless compute=webgpu (device ready) + render=webgpu on a non-fallback adapter.',
    'Ticks driven by __compute.step with RAF paused; profiling is opt-in and disabled again before exit (zero-cost default preserved).',
    'Golden fingerprint is STALE pre-existing and out of scope: no golden claims are made here.',
  ],
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

const f3 = v => (v === null || v === undefined ? 'null' : Number(v).toFixed(3));
const f6 = v => (v === null || v === undefined ? 'null' : Number(v).toFixed(6));
console.log(`\nresident step4: ${SHIPS} ships, seed ${SEED}, ${APPROACH} approach + ${TICKS} measured ticks  commit=${commitShort}${gitDirty ? ' (dirty)' : ''}`);
console.log(`browser: ${browserVersion}  dpr=${meta.dpr}  viewport=${VIEWPORT.width}x${VIEWPORT.height}`);
console.log(`adapter: ${adapter.label}  features=${(adapter.features || []).length}`);
console.log(`grid kind: ${gridProbe.kind}`);
console.log(`median motionGpuMs (sort-grid GPU time) = ${f6(gpuStats.median)} ms  [min ${f6(gpuStats.min)} max ${f6(gpuStats.max)} n=${gpuStats.n}]`);
console.log(`baseline (atomic, ${baseline.file})      = ${f6(baseline.median)} ms`);
console.log(`delta vs atomic baseline: ${deltaMs >= 0 ? '+' : ''}${f6(deltaMs)} ms (${deltaPct == null ? 'n/a' : (deltaPct >= 0 ? '+' : '') + deltaPct.toFixed(2) + '%'})  (negative = sort-grid faster)`);
console.log(`median motionWaitMs (readback)          = ${f3(waitStats.median)} ms`);
console.log(`motionAwait stage p50                   = ${motionAwaitStage ? f3(motionAwaitStage.p50) + ' ms' : 'n/a (stage absent)'}`);
console.log(`impactCheck().ordered = ${fin.impact && fin.impact.ordered}  unordered=${fin.impact && fin.impact.unordered} dropped=${fin.impact && fin.impact.dropped}`);
console.log(`end state: tick=${fin.tick} alive=${fin.alive} rounds=${fin.rounds} wrecks=${fin.wrecks} gpuTicks=${fin.gpuTicks}`);
if (suites) console.log(`suites embedded: ${Object.keys(suites).join(', ')}`);
console.log(`evidence: ${evidencePath}`);
console.log('page errors: 0');
