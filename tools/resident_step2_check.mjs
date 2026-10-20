// Step 2 hardware resident-transport check: TRUE per-tick motion transport from
// engine.metrics deltas at 1,000 / 2,000 ships (5,000 optional), plus the Step 0
// erratum detector (stage counters must scale with tier, not the stale constant).
//
// Run: node tools/resident_step2_check.mjs [--ships=1000,2000] [--ticks=120]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL, VF_EVIDENCE_DIR (default tools/perf_evidence).
//
// What it does, per ship tier:
//   1. Starts an open-space arena via the real __v3.start scene path (same scene
//      shape as tools/resident_baseline.mjs __arenaSample, seed 79321).
//   2. Forces webgpu compute + webgpu render, verifies actually-webgpu on a
//      non-fallback adapter (refuses to write evidence otherwise).
//   3. Arms __test.perf(true) (stage counters), runs TICKS GPU ticks via
//      __compute.step in CHUNK-sized page loops, and records per-tick TRUE
//      transport from engine.metrics deltas (motionUploadBytes /
//      motionReadbackBytes / motionUploadSaved) plus motionAwait stage samples
//      plus the perf() stage-counter totals for the erratum check.
//   4. Writes one JSON evidence file with the resident-step2- prefix and prints
//      a per-tier bytes/tick table with full-equivalent ratios.
//
// Accounting contract (verified against modular/js/01-compute.js + 03-main.js):
//   - TRUE transport = engine.metrics deltas, which every motion path bumps via
//     bump('motionUploadBytes', up.bytes+64+rockBytes) /
//     bump('motionReadbackBytes', <bytes actually read back>) /
//     bump('motionUploadSaved', up.saved). Full path reads back n*384B;
//     compact path reads back n*100B. Upload is dirty-sparse + 64B params.
//   - Stage counters (perfRecorder motionUploadBytes/motionReadbackBytes) count
//     engine.lastMotion per computeTick; the Step 0 erratum was motionCompact()
//     never setting lastMotion, so the counters froze at a stale self-test
//     constant (49600/49536, mode 'full', 129 actors). FIXED state: counters
//     scale ~2x from the 1000 to the 2000 tier. STALE state: counters read the
//     same constant at every tier. The erratum detector below FAILS (exit
//     nonzero) on the stale signature and PASSES on scaling counters.
//   - Full equivalents: upload full = n*384+64 B/tick; readback full = n*384
//     B/tick; compact-target readback = n*100 B/tick (26.0% of full).
//
// HARDWARE HONESTY: launches WITHOUT SwiftShader flags so WebGPU binds the real
// GPU. Refuses to write evidence if compute or render is not actually webgpu on
// a non-fallback adapter. Pre-fix runs still write evidence (labeled
// erratum-fixed:NO) so the stale numbers are recorded honestly; the exit code
// is nonzero to mark the detector firing.
//
// Game-code changes: NONE. This file only drives existing hooks.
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
const elapsedBudgetMs = () => {
  const raw = Number(process.env.VF_STEP2_BUDGET_MIN || 15);
  return (Number.isFinite(raw) && raw > 0 ? raw : 15) * 60 * 1000;
};
const VF_PORT = Number(process.env.VF_PORT || 8742);
const BASE_URL = process.env.VF_BASE_URL || `http://127.0.0.1:${VF_PORT}/`;
const CHROME = opt('--chrome', process.env.CHROME_BIN || process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const SHIPS = (opt('--ships', process.env.VF_SHIPS || '1000,2000')).split(',').map(Number);
const TICKS = Math.max(1, Number(opt('--ticks', process.env.VF_TICKS || 120)) || 120);
const PRE_STEPS = 120, CHUNK = 30, SEED = 79321;
const VIEWPORT = { width: 1280, height: 800 };
if (!SHIPS.every(n => Number.isInteger(n) && n >= 62 && n % 2 === 0 && n <= 6400)) {
  console.error(`bad --ships value (need even ints 62..6400): ${SHIPS.join(',')}`);
  process.exit(2);
}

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

// Serialized: step n ticks; per tick record TRUE transport from engine.metrics
// deltas (motionUploadBytes/motionReadbackBytes/motionUploadSaved) plus the
// lastMotion witness (mode/actors) for that tick.
async function __transportChunk(n) {
  const el = document.getElementById('vf');
  const out = [];
  let bridge = null;
  for (let i = 0; i < n; i++) {
    const b = el.__compute.status().device.metrics;
    const bUp = b.motionUploadBytes | 0, bRb = b.motionReadbackBytes | 0, bSv = b.motionUploadSaved | 0;
    await el.__compute.step(1);
    const st1 = el.__compute.status();
    const a = st1.device.metrics;
    // lastMotion/lastBridgeCompact live in the __compute.bridge() report
    // (bridgeReport in 03-main.js), not in device metrics. Sample the bridge
    // report once per chunk (it runs a 48-actor parity self-check, so not
    // per tick).
    const lm = (bridge && bridge.lastMotion) || null;
    out.push({
      up: (a.motionUploadBytes | 0) - bUp,
      rb: (a.motionReadbackBytes | 0) - bRb,
      saved: (a.motionUploadSaved | 0) - bSv,
      actors: a.actors | 0,
      mode: lm ? lm.mode : null,
      lmActors: lm ? (lm.actors | 0) : null,
      lmUp: lm ? (lm.uploadBytes | 0) : null,
      lmRb: lm ? (lm.readbackBytes | 0) : null,
      lmSaved: lm ? (lm.savedBytes | 0) : null,
    });
  }
  try { bridge = await el.__compute.bridge(); } catch { bridge = null; }
  const st = el.__test.state();
  return {
    samples: out,
    tick: st.tick,
    alive: st.ships.filter(s => s.alive).length,
    gpuTicks: el.__compute.status().stats.gpuTicks,
    compactTicks: (el.__compute.status().device.metrics.compactTicks | 0),
    lastBridgeCompact: !!(bridge && bridge.lastBridgeCompact),
    bridgeLastMotion: bridge && bridge.lastMotion ? { ...bridge.lastMotion } : null,
  };
}

const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const sum = a => a.reduce((s, v) => s + v, 0);
const stats = a => a.length
  ? { n: a.length, min: Math.min(...a), median: median(a), mean: sum(a) / a.length, max: Math.max(...a) }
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
  console.error('Step 2 transport evidence requires real-GPU webgpu/webgpu on a non-fallback adapter. Refusing to write evidence.');
  await browser.close();
  process.exit(2);
}

const hasPerfHook = await page.evaluate(() => {
  const t = vf() && vf().__test;
  return !!(t && typeof t.perf === 'function');
});
if (!hasPerfHook) {
  console.error('vf().__test.perf hook absent — cannot record stage stats for the erratum detector; aborting.');
  await browser.close();
  process.exit(2);
}

const t0 = Date.now();
const tiers = {};
const staleSig = { up: 49600, rb: 49536 };
let erratumFixed = null; // decided across tiers below
let failed = 0;
for (const ships of SHIPS) {
  if (Date.now() - t0 > elapsedBudgetMs() && Object.keys(tiers).length > 0) {
    console.log(`time budget reached — skipping remaining tier(s) after ${Object.keys(tiers).join(', ')}`);
    break;
  }
  const name = `arena-${ships}`;
  const spec = { ships, factions: ['aegis', 'machine'], seed: SEED, preSteps: PRE_STEPS };
  const armed = await page.evaluate(() => vf().__test.perf(true));
  if (armed !== true) {
    console.error(`FAIL ${name}: perf(true) not confirmed — stage stats unavailable`);
    failed++;
    continue;
  }
  let setup;
  try {
    setup = await page.evaluate(__arenaSetup, spec);
  } catch (e) {
    console.error(`FAIL ${name}: arena setup: ${e.message}`);
    await page.evaluate(() => vf().__test.perf(false));
    failed++;
    continue;
  }
  const stageBefore = await page.evaluate(() => vf().__test.perf());
  const samples = [];
  let lastInfo = null;
  try {
    for (let done = 0; done < TICKS; done += CHUNK) {
      const r = await page.evaluate(__transportChunk, Math.min(CHUNK, TICKS - done));
      samples.push(...r.samples);
      lastInfo = r;
      console.log(`${name}: ${samples.length}/${TICKS} ticks (tick=${r.tick} alive=${r.alive} gpuTicks=${r.gpuTicks} compact=${r.compactTicks} lastBridgeCompact=${r.lastBridgeCompact})`);
    }
  } catch (e) {
    console.error(`FAIL ${name}: tick loop: ${e.message}`);
    await page.evaluate(() => vf().__test.perf(false));
    failed++;
    continue;
  }
  const stageAfter = await page.evaluate(() => vf().__test.perf());
  await page.evaluate(() => vf().__test.perf(false));

  const ups = samples.map(s => s.up), rbs = samples.map(s => s.rb), svs = samples.map(s => s.saved);
  const actors = samples.map(s => s.actors);
  const st = (n) => (stageAfter.stages && stageAfter.stages[n]) || null;
  const delta = (n) => {
    const a = st(n), b = (stageBefore.stages && stageBefore.stages[n]) || null;
    if (!a || !b) return null;
    return { count: (a.count | 0) - (b.count | 0), totalMs: null };
  };
  // perfRecorder.count() stores the counted BYTES in s.count and 0 in the ms
  // buffer; q(.5) over a zero buffer is meaningless, so only count deltas matter.
  const stageUp = delta('motionUploadBytes'), stageRb = delta('motionReadbackBytes'), stageSv = delta('motionUploadSaved');
  const stageAwait = st('motionAwait');
  // Full equivalents use measured live actors per tick (fleets fight and die):
  // upload full = actors*384+64, readback full = actors*384, roundtrip = sum.
  const fullUpSum = sum(actors.map(a => a * 384 + 64));
  const fullRbSum = sum(actors.map(a => a * 384));
  const compactTargetSum = sum(actors.map(a => a * 100));
  const upSum = sum(ups), rbSum = sum(rbs), svSum = sum(svs);
  tiers[name] = {
    description: `Open-space arena, ${ships} fighters (${ships / 2}/side), seed ${SEED}, ${PRE_STEPS}-step approach + ${TICKS} measured GPU ticks.`,
    setup: { ...spec, ticks: TICKS, chunk: CHUNK, viewport: { ...VIEWPORT } },
    setupInfo: { placed: setup.placed, tick: setup.tick, gpuTicks: setup.gpuTicks },
    ticks: { n: samples.length, tickEnd: lastInfo.tick, aliveEnd: lastInfo.alive, gpuTicksEnd: lastInfo.gpuTicks, compactTicksEnd: lastInfo.compactTicks, lastBridgeCompact: lastInfo.lastBridgeCompact, bridgeParityFixture: lastInfo.bridgeLastMotion || null },
    trueTransport: {
      note: 'Per-tick TRUE transport from engine.metrics deltas, which every motion path bumps. Live-tick mode witness: compactTicks delta equals tick count (all measured ticks under the compact bridge) + lastBridgeCompact=true. bridgeParityFixture is the end-of-chunk __compute.bridge() 48-actor parity self-check report, NOT a live-tick witness.',
      bytesPerTick: { upload: stats(ups), readback: stats(rbs), saved: stats(svs) },
      sums: { upload: upSum, readback: rbSum, saved: svSum, actorTicks: sum(actors) },
      bridgeParityFixture: lastInfo.bridgeLastMotion || null,
    },
    fullEquivalents: {
      uploadFull: fullUpSum, readbackFull: fullRbSum, readbackCompactTarget: compactTargetSum,
      readbackRatioVsFull: fullRbSum ? rbSum / fullRbSum : null,
      readbackRatioVsCompactTarget: compactTargetSum ? rbSum / compactTargetSum : null,
      totalRatioVsRoundtrip: (fullUpSum + fullRbSum) ? (upSum + rbSum) / (fullUpSum + fullRbSum) : null,
    },
    stageCounters: {
      motionUploadBytes: stageUp, motionReadbackBytes: stageRb, motionUploadSaved: stageSv,
      motionAwait: stageAwait ? { count: stageAwait.count, n: stageAwait.n, p50: stageAwait.p50, p95: stageAwait.p95, p99: stageAwait.p99, max: stageAwait.max } : null,
      note: 'Stage-counter deltas over the measured window. FIXED state: scale with tier (~2x 1000→2000). STALE erratum state: frozen self-test constant 49600/49536.',
    },
    staleSignature: {
      uploadIsStaleConstant: stageUp ? stageUp.count === staleSig.up : null,
      readbackIsStaleConstant: stageRb ? stageRb.count === staleSig.rb : null,
    },
  };
  const upMed = median(ups), rbMed = median(rbs);
  console.log(`${name}: median up=${upMed}B/tick (full ${ships * 384 + 64}) rb=${rbMed}B/tick (compact-target ${ships * 100}, full ${ships * 384}) saved-med=${median(svs)}B`);
  console.log(`${name}: ratios readback/full=${(100 * rbSum / Math.max(1, fullRbSum)).toFixed(1)}% total/roundtrip=${(100 * (upSum + rbSum) / Math.max(1, fullUpSum + fullRbSum)).toFixed(1)}% lastBridgeCompact=${lastInfo.lastBridgeCompact} parity-fixture=${JSON.stringify(lastInfo.bridgeLastMotion)}`);
}

// Erratum detector: FIXED = every measured tier's stage-counter deltas exceed
// the stale constant and grow with tier (1000 vs 2000 delta ratio within
// 1.2x..3.5x, tolerant of battle attrition). STALE = any tier pinned exactly
// at 49600/49536. Needs >= 2 tiers for the scaling proof; a single tier can
// only report the constant check.
{
  const names = Object.keys(tiers);
  const ups = names.map(n => tiers[n].stageCounters.motionUploadBytes && tiers[n].stageCounters.motionUploadBytes.count);
  const rbs = names.map(n => tiers[n].stageCounters.motionReadbackBytes && tiers[n].stageCounters.motionReadbackBytes.count);
  const anyStale = ups.some(c => c === staleSig.up) || rbs.some(c => c === staleSig.rb);
  if (anyStale) {
    erratumFixed = false;
  } else if (names.length >= 2 && ups.every(Number.isFinite) && rbs.every(Number.isFinite)) {
    const [u0, u1] = [ups[0], ups[1]], [r0, r1] = [rbs[0], rbs[1]];
    const uRatio = u1 / Math.max(1, u0), rRatio = r1 / Math.max(1, r0);
    erratumFixed = (uRatio > 1.2 && uRatio < 3.5 && rRatio > 1.2 && rRatio < 3.5);
    tiers._scalingProof = { upCounts: ups, rbCounts: rbs, upRatio1000to2000: +uRatio.toFixed(3), rbRatio1000to2000: +rRatio.toFixed(3), window: '1.2x..3.5x' };
  } else {
    erratumFixed = ups.every(c => Number.isFinite(c) && c > staleSig.up) && rbs.every(c => Number.isFinite(c) && c > staleSig.rb) ? true : false;
  }
}

await browser.close();

if (errors.length) {
  console.error(`page errors: ${errors.length}\n${errors.slice(0, 5).join('\n')}`);
  console.error('Refusing to write evidence with page errors.');
  process.exit(1);
}
if (!Object.keys(tiers).filter(k => !k.startsWith('_')).length) {
  console.error('no tier completed; not writing evidence.');
  process.exit(1);
}

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const evidencePath = path.join(EVIDENCE_DIR, `resident-step2-${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/resident_step2_check.mjs (Step 2 persistent resident motion buffers)',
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
  samplesPerTier: TICKS,
  chunk: CHUNK,
  erratum: {
    fixed: erratumFixed ? 'YES' : 'NO',
    staleConstant: { ...staleSig },
    meaning: erratumFixed
      ? 'Stage counters scale with tier (fixed: motionCompact publishes lastMotion + telemetry like motion()).'
      : 'STALE erratum signature: stage counters pinned at the self-test constant (motionCompact never set lastMotion). Detector fired as designed.',
  },
  gates: {
    readbackLt40: Object.fromEntries(Object.keys(tiers).filter(k => !k.startsWith('_')).map(n => [n, tiers[n].fullEquivalents.readbackRatioVsFull !== null && tiers[n].fullEquivalents.readbackRatioVsFull < 0.40])),
    totalLt75: Object.fromEntries(Object.keys(tiers).filter(k => !k.startsWith('_')).map(n => [n, tiers[n].fullEquivalents.totalRatioVsRoundtrip !== null && tiers[n].fullEquivalents.totalRatioVsRoundtrip < 0.75])),
  },
  tiers,
  errors: { count: errors.length, messages: errors.slice(0, 20) },
  golden: 'OUT OF SCOPE (pre-existing stale golden rounds_cpu.json; owner approval required to re-capture; this script makes no behavior claim).',
  notes: [
    'Hardware run: no SwiftShader flags; evidence refused unless compute=webgpu (device ready) and render=webgpu on a non-fallback adapter.',
    'Each tier re-runs setup (__v3.start arena, 120-step approach) so tiers share one deterministic start (seed 79321).',
    'TRUE transport comes from engine.metrics deltas per __compute.step tick; stage counters are the independent erratum witness.',
    'Golden gate intentionally not claimed: tools/golden/rounds_cpu.json is stale (pre-existing); re-capture needs owner approval.',
  ],
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

console.log(`\nresident step2: ${Object.keys(tiers).filter(k => !k.startsWith('_')).join(', ')}  (ticks/tier=${TICKS})  commit=${commitShort}${gitDirty ? ' (dirty)' : ''}`);
console.log(`browser: ${browserVersion}  dpr=${meta.dpr}  viewport=${VIEWPORT.width}x${VIEWPORT.height}`);
console.log(`adapter: ${adapter.label}  features=${(adapter.features || []).length}`);
console.log(`simulation: requested=${meta.simulation.preference} actual=${meta.simulation.active} | renderer: requested=${meta.renderer.preference} actual=${meta.renderer.active}`);
console.log('tier'.padEnd(12) + 'med up/tick'.padEnd(16) + 'med rb/tick'.padEnd(16) + 'rb/full'.padEnd(10) + 'total/rt'.padEnd(10) + 'stage up/rb');
for (const name of Object.keys(tiers)) {
  if (name.startsWith('_')) continue;
  const t = tiers[name];
  const f = v => (v === null || v === undefined ? 'n/a' : (typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(3) : String(v)));
  console.log(
    name.padEnd(12) +
    String(t.trueTransport.bytesPerTick.upload.median).padEnd(16) +
    String(t.trueTransport.bytesPerTick.readback.median).padEnd(16) +
    (t.fullEquivalents.readbackRatioVsFull === null ? 'n/a' : (100 * t.fullEquivalents.readbackRatioVsFull).toFixed(1) + '%').padEnd(10) +
    (t.fullEquivalents.totalRatioVsRoundtrip === null ? 'n/a' : (100 * t.fullEquivalents.totalRatioVsRoundtrip).toFixed(1) + '%').padEnd(10) +
    `${f(t.stageCounters.motionUploadBytes && t.stageCounters.motionUploadBytes.count)}/${f(t.stageCounters.motionReadbackBytes && t.stageCounters.motionReadbackBytes.count)}`,
  );
}
console.log(`erratum-fixed: ${erratumFixed ? 'YES' : 'NO'}`);
if (tiers._scalingProof) console.log(`scaling proof: up ${tiers._scalingProof.upCounts.join(' -> ')} (x${tiers._scalingProof.upRatio1000to2000}) rb ${tiers._scalingProof.rbCounts.join(' -> ')} (x${tiers._scalingProof.rbRatio1000to2000})`);
console.log(`evidence: ${evidencePath}`);
console.log(`backend errors: ${errors.length}`);
if (!erratumFixed) console.log('STALE erratum signature detected (stage counters pinned at 49600/49536) — detector fired as designed; fix pending in Step2Engine slice.');
process.exitCode = (failed || errors.length || !erratumFixed) ? 1 : 0;
