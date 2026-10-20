// Step 0 hardware baseline: GPU-hybrid per-tick stages at 1,000 / 2,000 / 5,000 ships.
//
// Run: node tools/resident_baseline.mjs [--repeat=N] [--ships=1000,2000,5000]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL, VF_EVIDENCE_DIR (default tools/perf_evidence).
//
// What it does, per ship count:
//   1. Starts an open-space arena via the real __v3.start scene path (same call
//      UI uses): two 25x100-fighter rows for 5,000; scaled rows for smaller.
//   2. Forces the webgpu compute backend + webgpu renderer, verifies active.
//   3. Arms __test.perf(true), steps 600 GPU ticks (close approach) then 600
//      measured GPU ticks in 60-tick chunks, reads the raw perf() report,
//      disarms. Renders 180 frames through the live WebGPU renderer.
//   4. Writes one JSON evidence file to
//      tools/perf_evidence/resident-baseline-<stamp>-<commit>.json and prints
//      a summary table.
//
// Game-code changes: NONE. This file only drives existing hooks.
//
// HARDWARE HONESTY: launches WITHOUT SwiftShader flags so WebGPU binds the real
// GPU. The evidence file records the probeAdapter label, requested-vs-actual
// backends, viewport, DPR, and commit (unknown when not a git checkout).
// Refuses to write evidence if compute or render is not actually webgpu.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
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
const REPEAT = Math.max(1, Number(opt('--repeat', process.env.VF_REPEAT || 5)) || 5);
const SHIPS = (opt('--ships', process.env.VF_SHIPS || '1000,2000,5000')).split(',').map(Number);
const PRE_STEPS = 600, SIMS = 600, FRAMES = 180, CHUNK = 60;
const VIEWPORT = { width: 1280, height: 800 };
if (!SHIPS.every(n => Number.isInteger(n) && n >= 62 && n % 2 === 0 && n <= 6400)) {
  console.error('ships must be even integers in [62, 6400]; got ' + SHIPS.join(','));
  process.exit(2);
}

// Serialized into the page: fully self-contained, everything via `spec`.
async function __arenaSample(spec) {
  const el = document.getElementById('vf');
  const T = el.__test, G = el.__v3;
  const trace = [];
  const per = spec.ships / 2;
  const rows = Math.ceil(per / 100), last = per - (rows - 1) * 100;
  const mk = (faction, cls) => {
    const bp = el.__shipyard.preset(faction, cls);
    const arr = [];
    for (let i = 0; i < rows; i++) arr.push({ blueprint: bp, count: i === rows - 1 ? last : 100 });
    return arr;
  };
  const t0 = performance.now();
  await G.start({
    ...G.configuration(), map: 'open-space',
    defender: spec.factions[0], attacker: spec.factions[1],
    seed: spec.seed, production: false, reinforceDefender: false, reinforceAttacker: false,
    scene: { version: 1, formation: 'line', distance: 2400, teams: [mk(spec.factions[0], 'fighter'), mk(spec.factions[1], 'fighter')] },
  });
  T.pause(true);
  const startMs = performance.now() - t0;
  const st0 = T.state();
  const placed = st0.ships.filter(s => s.alive).length;
  trace.push(`arena:open-space ships=${placed}/${spec.ships} seed=${spec.seed} startMs=${startMs.toFixed(1)}`);
  if (placed !== spec.ships) throw new Error(`placed ${placed}/${spec.ships} ships`);
  // Close approach (unmeasured) then measured GPU ticks in chunks.
  await el.__compute.step(spec.preSteps);
  const m0 = performance.now();
  for (let done = 0; done < spec.sims; done += spec.chunk) await el.__compute.step(spec.chunk);
  const simMs = performance.now() - m0;
  const r0 = performance.now();
  for (let i = 0; i < spec.frames; i++) T.render();
  const renderMs = performance.now() - r0;
  const st = T.state();
  return {
    trace,
    info: { placed, startMs, tick: st.tick, sim: st.sim },
    bench: {
      simMsPerTick: simMs / spec.sims,
      renderMsPerFrame: renderMs / spec.frames,
      ships: st.ships.filter(s => s.alive).length,
      rounds: st.rounds.length,
      wrecks: st.wrecks.length,
      gpuTicks: el.__compute.status().stats.gpuTicks,
      world: [144000, 84000],
    },
  };
}

const min = a => Math.min(...a);
const max = a => Math.max(...a);
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const stats = a => ({ min: min(a), median: median(a), max: max(a), n: a.length, raw: a.slice() });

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
// Let boot backend selection settle live, then freeze RAF so __compute.step drives ticks.
await page.evaluate(() => vf().__test.pause(false));
await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });
await page.evaluate(() => vf().__test.pause(true));

const hasPerfHook = await page.evaluate(() => {
  const t = vf() && vf().__test;
  return !!(t && typeof t.perf === 'function');
});
if (!hasPerfHook) {
  console.error('vf().__test.perf hook absent — cannot record stage stats; aborting (Step 0 needs the recorder).');
  await browser.close();
  process.exit(2);
}
const perfToggle = async on => {
  try { return await page.evaluate(enabled => vf().__test.perf(enabled), on); }
  catch { return null; }
};
// Force hybrid GPU path for both sim and render; refuse software.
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
  console.error('Step 0 baseline requires real-GPU webgpu/webgpu. Refusing to write hardware evidence.');
  await browser.close();
  process.exit(2);
}

const results = {};
const stageStats = {};
let failed = 0;
for (const ships of SHIPS) {
  const name = `arena-${ships}`;
  const spec = { ships, factions: ['aegis', 'machine'], seed: 79321, preSteps: PRE_STEPS, sims: SIMS, frames: FRAMES, chunk: CHUNK };
  const samples = [];
  let stageReport = null;
  const armed = await perfToggle(true);
  const perfArmed = armed === true;
  if (!perfArmed) console.log(`note: perf(true) not confirmed for "${name}" — stage stats skipped for this tier`);
  try {
    for (let k = 0; k < REPEAT; k++) {
      const r = await page.evaluate(__arenaSample, spec);
      samples.push(r);
    }
    if (perfArmed) {
      try { stageReport = await page.evaluate(() => vf().__test.perf()); }
      catch (e) { console.log(`note: perf() read failed for "${name}": ${e.message}`); }
    }
  } catch (e) {
    console.error(`FAIL ${name}: ${e.message}`);
    failed++;
  }
  if (perfArmed) await perfToggle(false);
  if (!samples.length) continue;
  if (stageReport) stageStats[name] = stageReport;
  const S = field => stats(samples.map(s => s.bench[field]));
  results[name] = {
    description: `Open-space arena, ${ships} fighters (${ships / 2}/side), 600-step close approach + 600 measured hybrid GPU ticks + 180 WebGPU renders.`,
    setup: { ...spec, viewport: { ...VIEWPORT } },
    seed: { value: 79321, controllable: true, note: '__v3.start seed; battleSeed consumed by reset() at arena start' },
    setupTrace: samples.map(s => s.trace),
    setupInfo: samples.map(s => s.info),
    samples: samples.map(s => s.bench),
    stats: {
      simMsPerTick: S('simMsPerTick'),
      renderMsPerFrame: S('renderMsPerFrame'),
      ships: S('ships'), rounds: S('rounds'), wrecks: S('wrecks'), gpuTicks: S('gpuTicks'),
    },
  };
}
await browser.close();

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const evidencePath = path.join(EVIDENCE_DIR, `resident-baseline-${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/resident_baseline.mjs (Step 0 hardware baseline)',
  capturedAt,
  commit: { hash: commitHash, short: commitShort, dirtyWorktree: gitDirty },
  browser: { version: browserVersion, userAgent: meta.userAgent, headless: 'new' },
  host: { platform: os.platform(), arch: os.arch(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, totalMem: os.totalmem() },
  viewport: { requested: { ...VIEWPORT }, actualInner: meta.inner },
  dpr: meta.dpr,
  backends: {
    renderer: { requested: meta.renderer.preference, actual: meta.renderer.active, reason: meta.renderer.reason, adapter: meta.renderer.adapter || null },
    simulation: { requested: meta.simulation.preference, actual: meta.simulation.active, reason: meta.simulation.reason },
  },
  adapter,
  samplesPerTier: REPEAT,
  estimation: 'min/median/max over samples; stage percentiles are recorder-computed (cap 512), stored verbatim',
  tiers: results,
  stageStats,
  errors: { count: errors.length, messages: errors.slice(0, 20) },
  notes: [
    'Hardware run: no SwiftShader flags; evidence refused unless compute=webgpu (device ready) and render=webgpu on a non-fallback adapter.',
    'Each sample re-runs setup (__v3.start arena, 600 approach steps) so samples share one deterministic start (seed 79321).',
    'Ticks are driven by __compute.step (hybrid computeTick); RAF is paused throughout measurement.',
    'The 5,000-ship tier is expected to miss frame budget on the hybrid path; that miss is the quantified gap later steps close.',
  ],
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

const f3 = v => v.toFixed(3);
console.log(`\nresident baseline: ${Object.keys(results).join(', ')}  (repeat=${REPEAT})  commit=${commitShort}${gitDirty ? ' (dirty)' : ''}`);
console.log(`browser: ${browserVersion}  dpr=${meta.dpr}  viewport=${VIEWPORT.width}x${VIEWPORT.height}`);
console.log(`adapter: ${adapter.label}  features=${(adapter.features || []).length}`);
console.log(`simulation: requested=${meta.simulation.preference} actual=${meta.simulation.active} | renderer: requested=${meta.renderer.preference} actual=${meta.renderer.active}`);
console.log('tier'.padEnd(14) + 'sim ms/tick (min/med/max)'.padEnd(32) + 'render ms/frame'.padEnd(24) + 'ships rounds wrecks gpuTicks');
for (const name of Object.keys(results)) {
  const r = results[name], s = r.stats;
  console.log(
    name.padEnd(14) +
    `${f3(s.simMsPerTick.min)}/${f3(s.simMsPerTick.median)}/${f3(s.simMsPerTick.max)}`.padEnd(32) +
    `${f3(s.renderMsPerFrame.min)}/${f3(s.renderMsPerFrame.median)}/${f3(s.renderMsPerFrame.max)}`.padEnd(24) +
    `${s.ships.median} ${s.rounds.median} ${s.wrecks.median} ${s.gpuTicks.median}`,
  );
}
console.log(`evidence: ${evidencePath}`);
console.log(`backend errors: ${errors.length}`);
if (errors.length) console.log(errors.slice(0, 5).join('\n'));
process.exitCode = (failed || errors.length || !Object.keys(results).length) ? 1 : 0;
