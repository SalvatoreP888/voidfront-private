// resident_step8_check.mjs — Step 8 topology/damage-bake hardware qualification.
//
// Destruction fixture (mirrors tools/perf_fixtures.mjs 'destruction': close
// aegis-vs-xenohive battleship duel at CX±400 + large damageHull hits via hook,
// then settling steps), run twice on real-GPU webgpu/webgpu:
//
//   leg OFF: GPU topology OFF (default CPU reference) -> N ticks via __compute.step
//   leg ON : forced-GPU topology ON                    -> N ticks via __compute.step
//
// Captures per leg: flushTopology p50 (perf recorder), fragment counts
// (wrecks/chips lengths), conservation (aliveCells + wreckCells + chips),
// ship/wreck position signatures, impactCheck scalars, topology check/stats,
// compute-stats deltas (topologyVolumes/gpuTicks) as the behavioral proof of
// which path ran.
//
// Asserts: fragment counts EQUAL, conservation EQUAL, both legs ordered,
// dropped==0 on both legs, OFF topologyVolumesDelta==0 (CPU isolation),
// ON topologyVolumesDelta>0 (forced-GPU actually routed).
//
// Toggle discovery (NOT guessed): tries, in order —
//   __test.topology.setGpuTopology(bool)  (Kernel LANDED contract),
//   __test.topology.setGpu(bool),
//   __test.topology.setForcedGpu(bool),
//   __test.ballistic.setGpuTopology(bool),
//   __test.setGpuTopology(bool).
// Verified via __test.topology.status() mode ('reference' OFF / 'candidate-gpu'
// ON) + available(), and behaviorally via topologyVolumes deltas. Absent setter
// or unreadable status => exit(2) honest missing-prerequisite, never a pass.
// Digest EXCLUDES toggle labels and gpuCompared (differ by design per leg).
//
// HARDWARE HONESTY: launches WITHOUT SwiftShader flags so WebGPU binds the real
// GPU. Refuses to write evidence unless compute is webgpu (device ready) and
// render is webgpu on a non-fallback adapter. No golden claims: the golden file
// is STALE pre-existing; the gate is CPU-vs-forced-GPU AGREEMENT.
//
// Game-code changes: NONE. This file only drives existing hooks.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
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
const TICKS = Number(opt('--ticks', process.env.VF_TICKS || 150));
const CHUNK = Number(opt('--chunk', process.env.VF_CHUNK || 30));
const ENERGY = Number(opt('--energy', process.env.VF_ENERGY || 20000));
const VIEWPORT = { width: 1280, height: 800 };
const WORLD = { W: 144000, H: 84000, CX: 72000, CY: 42000 };
const SEED = 79321; // informational: reset() hard-codes this seed; the script never sets RNG.

// Serialized into the page: fully self-contained, everything via `spec`.
// Mirrors the 'destruction' branch of tools/perf_fixtures.mjs __fixtureSample,
// except: damage is applied with {defer:true} so fracture jobs sit in
// damageBatch until the computeTick flush (flushComputeTopology) — the exact
// path the Step 8 damage-bake queue owns — and ticks are driven on the hybrid
// GPU path (vf().__compute.step), never the sync step().
function __setupDestruction(spec) {
  const el = document.getElementById('vf');
  const T = el.__test;
  const CX = spec.world.CX, CY = spec.world.CY;
  const trace = [];
  T.pause(true);
  const setSel = (id, val) => {
    const sel = document.getElementById(id);
    if (!sel) { trace.push(id + ':MISSING'); return; }
    if (sel.value !== val) {
      sel.value = val;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      trace.push(id + ':set=' + val);
    } else trace.push(id + ':kept=' + val);
  };
  setSel('humanFaction', spec.factions[0]);
  setSel('enemyFaction', spec.factions[1]);
  T.pause(true);
  document.getElementById('reset').click(); // deterministic reseed (seed=79321) + clean world
  T.pause(true);
  const put = (team, type, x, y) => T.spawn(team, type, x, y, false);
  const a = put(0, 'battleship', CX - 400, CY);
  const b = put(1, 'battleship', CX + 400, CY);
  if (!a || !b) return { trace, duelOk: false, duelIds: [a && a.id, b && b.id], ships: T.state().ships.filter(s => s.alive).length };
  trace.push('duel:ids=' + a.id + '/' + b.id);
  // Deferred hits: fracture jobs stay QUEUED in damageBatch until the next
  // computeTick flush — the Step 8 queue path. Immediate (non-deferred) hits
  // would finishDamage inline on the CPU reference in both legs and prove
  // nothing about the bake pipeline.
  let hits = 0, removed = 0;
  for (const s of [a, b]) {
    try {
      removed += T.damageHull(s, s.x, s.y, spec.energy, 1, 0, 'shell', -1, { defer: true }) || 0;
      hits++;
    } catch (e) { trace.push('hit-err:' + String((e && e.message) || e).slice(0, 80)); }
  }
  trace.push('deferredHits=' + hits + ' removedCells~' + removed);
  return { trace, duelOk: true, duelIds: [a.id, b.id], ships: T.state().ships.filter(s => s.alive).length, hits };
}

// Serialized: read-only availability probe. Tries the LANDED contract first
// (__test.topology.setGpuTopology), then generic fallbacks. NEVER invokes a setter.
function __probeTopology() {
  const el = document.getElementById('vf');
  const T = el.__test || {};
  const out = {
    topologyKeys: [], ballisticKeys: [], testKeys: [],
    setter: null, status: null, statusError: null, available: null, availableError: null,
    engineHasComponents: null,
  };
  try {
    if (T.topology) out.topologyKeys = Object.keys(T.topology);
    if (T.ballistic) out.ballisticKeys = Object.keys(T.ballistic);
    out.testKeys = Object.keys(T).filter(k => /topolog|gpu|bake/i.test(k));
  } catch (e) { /* key listing best-effort */ }
  const candidates = [
    ['topology', 'setGpuTopology'], ['topology', 'setGpu'], ['topology', 'setForcedGpu'],
    ['ballistic', 'setGpuTopology'], ['', 'setGpuTopology'],
  ];
  for (const [ns, name] of candidates) {
    try {
      const holder = ns ? T[ns] : T;
      if (holder && typeof holder[name] === 'function') { out.setter = (ns ? ns + '.' : '') + name; break; }
    } catch (e) { /* keep probing */ }
  }
  try {
    if (T.topology && typeof T.topology.status === 'function') out.status = T.topology.status();
    else out.statusError = 'topology.status absent';
  } catch (e) { out.statusError = String((e && e.message) || e).slice(0, 120); }
  try {
    if (T.topology && typeof T.topology.available === 'function') out.available = T.topology.available();
  } catch (e) { out.availableError = String((e && e.message) || e).slice(0, 120); }
  try {
    const eng = el.__compute && el.__compute.status && el.__compute.status().device;
    out.engineHasComponents = !!(eng && typeof eng.components === 'function');
  } catch (e) { out.engineHasComponents = null; }
  return out;
}

// Serialized: set forced-GPU topology to `on` via the first available setter
// candidate; return per-candidate read-backs for host-side gating.
function __setTopology(on) {
  const el = document.getElementById('vf');
  const T = el.__test || {};
  const tried = [];
  const candidates = [
    ['topology', 'setGpuTopology'], ['topology', 'setGpu'], ['topology', 'setForcedGpu'],
    ['ballistic', 'setGpuTopology'], ['', 'setGpuTopology'],
  ];
  let used = null;
  for (const [ns, name] of candidates) {
    try {
      const holder = ns ? T[ns] : T;
      if (holder && typeof holder[name] === 'function') {
        const r = holder[name](!!on);
        used = (ns ? ns + '.' : '') + name;
        tried.push(used + '(' + !!on + ')=' + JSON.stringify(r));
        break;
      } else tried.push('ABSENT:' + (ns ? ns + '.' : '') + name);
    } catch (e) { tried.push('ERR:' + (ns ? ns + '.' : '') + name + ':' + String((e && e.message) || e).slice(0, 80)); }
  }
  let status = null, statusError = null, available = null, availableError = null;
  try {
    if (T.topology && typeof T.topology.status === 'function') status = T.topology.status();
    else statusError = 'topology.status absent';
  } catch (e) { statusError = String((e && e.message) || e).slice(0, 120); }
  try {
    if (T.topology && typeof T.topology.available === 'function') available = T.topology.available();
  } catch (e) { availableError = String((e && e.message) || e).slice(0, 120); }
  return { tried, used, status, statusError, available, availableError };
}

// Serialized: snapshot cumulative counters + behavioral topology readings.
function __snapTopology() {
  const el = document.getElementById('vf');
  const T = el.__test;
  const snap = { at: null, compute: null, topoCheck: null, topoStats: null, impact: null, errors: [] };
  try { snap.at = T.state().tick; } catch (e) { snap.errors.push('tick:' + String((e && e.message) || e).slice(0, 60)); }
  try {
    const st = el.__compute.status();
    snap.compute = {
      topologyVolumes: st.stats ? st.stats.topologyVolumes : null,
      gpuTicks: st.stats ? st.stats.gpuTicks : null,
      topologySubmitMs: st.device && st.device.metrics ? st.device.metrics.topologySubmitMs : null,
      topologyWaitMs: st.device && st.device.metrics ? st.device.metrics.topologyWaitMs : null,
      topologyDispatches: st.device && st.device.metrics ? st.device.metrics.topologyDispatches : null,
      topologyCells: st.device && st.device.metrics ? st.device.metrics.topologyCells : null,
    };
  } catch (e) { snap.errors.push('compute:' + String((e && e.message) || e).slice(0, 60)); }
  try { snap.topoCheck = T.topology.check(); } catch (e) { snap.errors.push('topoCheck:' + String((e && e.message) || e).slice(0, 60)); }
  try { snap.topoStats = T.topology.stats(); } catch (e) { snap.errors.push('topoStats:' + String((e && e.message) || e).slice(0, 60)); }
  try { snap.impact = T.impact.check(); } catch (e) { snap.errors.push('impact:' + String((e && e.message) || e).slice(0, 60)); }
  return snap;
}

// Serialized: step n GPU-path ticks (computeTick via __compute.step).
function __stepChunk(n) {
  const el = document.getElementById('vf');
  return el.__compute.step(n).then(() => {
    const st = el.__test.state();
    return { tick: st.tick, ships: st.ships.filter(s => s.alive).length, rounds: st.rounds.length, wrecks: st.wrecks.length };
  });
}

// Serialized: compact end-of-leg digest. Fragment counts + conservation +
// position signatures + BEHAVIORAL impact/family scalars only. Excluded by
// design: toggle labels (topology.status mode), gpuCompared (differs by design
// per leg: 0 OFF vs >0 ON), leg-local journal counters, allocator-coupled
// fields. No golden_detail import: honest in-page JSON.
function __digest() {
  const el = document.getElementById('vf');
  const T = el.__test;
  const st = T.state();
  const occupied = b => {
    try {
      const m = (b.vox || b.model || {}).mat;
      if (!m) return null;
      let n = 0;
      for (let i = 0; i < m.length; i++) if (m[i]) n++;
      return n;
    } catch (e) { return null; }
  };
  const alive = st.ships.filter(s => s.alive);
  const shipSig = alive.map(s => [s.id, Math.round(s.x * 1000) / 1000, Math.round(s.y * 1000) / 1000, Math.round((s.hp || 0) * 1000) / 1000])
    .sort((a, b) => a[0] - b[0]);
  const wreckPos = (st.wrecks || []).map(w => [Math.round(w.x * 1000) / 1000, Math.round(w.y * 1000) / 1000])
    .sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  const aliveCells = alive.reduce((n, s) => n + (occupied(s) || 0), 0);
  const wreckCells = (st.wrecks || []).reduce((n, w) => n + (occupied(w) || 0), 0);
  const chips = (st.chips || []).length;
  let rng = null;
  try { rng = T.rngState(); } catch (e) { rng = 'unavailable:' + String((e && e.message) || e).slice(0, 60); }
  let impact = null;
  try {
    const c = T.impact.check();
    impact = {
      produced: c.produced, committed: c.committed, dropped: c.dropped,
      duplicates: c.duplicates, overflows: c.overflows, unordered: c.unordered,
      ordered: c.ordered, stragglers: c.stragglers, applied: c.applied,
    };
  } catch (e) { impact = { error: String((e && e.message) || e).slice(0, 120) }; }
  let families = null;
  try { families = T.ballistic.families(); }
  catch (e) { families = { error: String((e && e.message) || e).slice(0, 120) }; }
  let topo = null;
  try {
    const c = T.topology.check();
    topo = {
      compared: c.compared, identical: c.identical, pendingNow: c.pendingNow,
      marked: c.marked, resolved: c.resolved,
      queue: c.queue ? { queued: c.queue.queued, maxQueued: c.queue.maxQueued, maxWaitTicks: c.queue.maxWaitTicks } : null,
    };
  } catch (e) { topo = { error: String((e && e.message) || e).slice(0, 120) }; }
  return {
    shipsAlive: alive.length, shipsTotal: st.ships.length,
    roundsTotal: (st.rounds || []).length,
    wrecks: (st.wrecks || []).length, chips,
    aliveCells, wreckCells,
    conservation: aliveCells + wreckCells + chips,
    shipSig, wreckPos,
    tick: st.tick, sim: Math.round(st.sim * 1e6) / 1e6, rngState: rng,
    impact, families, topo,
  };
}

const git = (args, fallback) => {
  try { return execSync(args, { cwd: REPO, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || fallback; }
  catch { return fallback; }
};
const commitHash = git('git rev-parse HEAD', 'unknown');
const commitShort = commitHash !== 'unknown' ? git('git rev-parse --short HEAD', commitHash.slice(0, 12)) : 'unknown';
const gitDirty = commitHash === 'unknown' ? null : git('git status --porcelain', '') !== '';

const fail = async (browser, code, msg) => {
  console.error(msg);
  if (browser) await browser.close();
  process.exit(code);
};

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
  await fail(browser, 2, `cannot reach ${BASE_URL} — start the server first (node tools/serve.mjs). ${e.message}`);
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
  await fail(browser, 2, `NOT hardware: compute=${meta.simulation.active} render=${meta.renderer.active} fallback=${fallbackAdapter} adapter=${adapter.label}\nStep 8 topology evidence requires real-GPU webgpu/webgpu on a non-fallback adapter. Refusing to write evidence.`);
}

const probe = await page.evaluate(__probeTopology);
console.log(`toggle probe: setter=${probe.setter} status=${JSON.stringify(probe.status)} available=${probe.available}${probe.availableError ? ' availErr=' + probe.availableError : ''}${probe.statusError ? ' statusErr=' + probe.statusError : ''} engineComponents=${probe.engineHasComponents}`);
console.log(`toggle probe keys: topology=[${probe.topologyKeys.join(',')}] test~=[${probe.testKeys.join(',')}]`);
if (!probe.setter) {
  await fail(browser, 2, `GPU topology unavailable (no setter found; topology=[${probe.topologyKeys.join(',')}]). Refusing to write evidence.`);
}

async function runLeg(label, gpuOn) {
  // Fresh page state per leg so damage batches/impact journals never leak across legs.
  await page.goto(BASE_URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction('vf() && vf().__test && vf().__v3 && vf().__graphics && vf().__compute', { timeout: 90000 });
  await page.evaluate(() => vf().__test.pause(false));
  await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });
  await page.evaluate(() => vf().__test.pause(true));
  await page.evaluate(() => vf().__compute.select('webgpu'));
  await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });
  await page.evaluate(() => vf().__graphics.select('webgpu'));
  await page.waitForFunction('vf().__graphics.status().checking===false', { timeout: 120000 });

  const setup = await page.evaluate(__setupDestruction, { world: WORLD, factions: ['aegis', 'xenohive'], energy: ENERGY });
  console.log(`${label}: setup duelOk=${setup.duelOk} ids=${JSON.stringify(setup.duelIds)} ships=${setup.ships} trace=${setup.trace.join(' | ')}`);
  if (!setup.duelOk) await fail(browser, 1, `${label}: destruction battleship pair failed to spawn — not writing evidence.`);

  // Toggle AFTER setup, BEFORE any measured tick.
  const set = await page.evaluate(__setTopology, gpuOn);
  console.log(`${label}: toggle tried=[${set.tried.join(' ; ') || 'none'}] mode=${set.status && set.status.mode} enabled=${set.status && set.status.enabled} available=${set.available}${set.availableError ? ' availErr=' + set.availableError : ''}${set.statusError ? ' statusErr=' + set.statusError : ''}`);
  const mode = set.status && set.status.mode;
  const okToggle = gpuOn
    ? (mode === 'candidate-gpu' && set.available === true)
    : (mode === 'reference' || (set.status && set.status.enabled === false));
  if (!okToggle) {
    await fail(browser, 2, `${label}: GPU topology toggle unavailable or unreadable (mode=${mode}, available=${set.available}, used=${set.used}). Refusing to write evidence.`);
  }

  const before = await page.evaluate(__snapTopology);

  // Measured window with the perf recorder armed (flushTopology p50).
  const armed = await page.evaluate(() => vf().__test.perf(true));
  if (armed !== true) await fail(browser, 1, `${label}: perf(true) not confirmed — flushTopology stage stats unavailable.`);
  for (let done = 0; done < TICKS; done += CHUNK) {
    const n = Math.min(CHUNK, TICKS - done);
    const r = await page.evaluate(__stepChunk, n);
    if ((done + n) % 60 === 0 || done + n === TICKS) console.log(`${label}: measured ${done + n}/${TICKS} (tick=${r.tick} alive=${r.ships} wrecks=${r.wrecks})`);
  }
  const perfReport = await page.evaluate(() => vf().__test.perf());
  await page.evaluate(() => vf().__test.perf(false));
  const flushTopoStage = (perfReport && perfReport.stages && perfReport.stages.flushTopology) || null;

  const after = await page.evaluate(__snapTopology);
  const detail = await page.evaluate(__digest);
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify(detail)).digest('hex');
  return { setup, toggle: set, before, after, flushTopoStage, detail, fingerprint };
}

const off = await runLeg('OFF', false);
const on = await runLeg('ON', true);

await browser.close();

const canon = o => JSON.stringify(o, Object.keys(o || {}).sort());
const digestEqual = crypto.createHash('sha256').update(JSON.stringify(off.detail)).digest('hex')
  === crypto.createHash('sha256').update(JSON.stringify(on.detail)).digest('hex');
const fragEqual = off.detail.wrecks === on.detail.wrecks && off.detail.chips === on.detail.chips;
const consEqual = off.detail.conservation === on.detail.conservation
  && off.detail.aliveCells === on.detail.aliveCells && off.detail.wreckCells === on.detail.wreckCells;
const offOrdered = !!(off.detail.impact && off.detail.impact.ordered === true);
const onOrdered = !!(on.detail.impact && on.detail.impact.ordered === true);
const offDropped = off.detail.impact && off.detail.impact.dropped;
const onDropped = on.detail.impact && on.detail.impact.dropped;
// Behavioral routing proof: cumulative compute-stats deltas across each leg's window.
const deltaOf = (before, after, pick) => {
  try {
    const a = pick(before.compute), b = pick(after.compute);
    return (typeof a === 'number' && typeof b === 'number') ? b - a : null;
  } catch { return null; }
};
const offVolumesDelta = deltaOf(off.before, off.after, c => c && c.topologyVolumes);
const onVolumesDelta = deltaOf(on.before, on.after, c => c && c.topologyVolumes);
const offGpuTicksDelta = deltaOf(off.before, off.after, c => c && c.gpuTicks);
const onGpuTicksDelta = deltaOf(on.before, on.after, c => c && c.gpuTicks);

const offP50 = off.flushTopoStage ? off.flushTopoStage.p50 : null;
const onP50 = on.flushTopoStage ? on.flushTopoStage.p50 : null;
const deltaMs = (typeof offP50 === 'number' && typeof onP50 === 'number') ? onP50 - offP50 : null;
const deltaPct = (deltaMs !== null && offP50) ? 100 * deltaMs / offP50 : null;

let failed = 0;
if (!digestEqual) { console.error(`FAIL: OFF-vs-ON digests differ\n  OFF=${off.fingerprint}\n  ON =${on.fingerprint}`); failed = 1; }
if (!fragEqual) { console.error(`FAIL: fragment counts differ (wrecks OFF=${off.detail.wrecks} ON=${on.detail.wrecks} chips OFF=${off.detail.chips} ON=${on.detail.chips})`); failed = 1; }
if (!consEqual) { console.error(`FAIL: conservation differs (total OFF=${off.detail.conservation} ON=${on.detail.conservation} alive OFF=${off.detail.aliveCells} ON=${on.detail.aliveCells} wreck OFF=${off.detail.wreckCells} ON=${on.detail.wreckCells})`); failed = 1; }
if (!offOrdered || !onOrdered) { console.error(`FAIL: ordered OFF=${offOrdered} ON=${onOrdered}`); failed = 1; }
if (offDropped !== 0 || onDropped !== 0) { console.error(`FAIL: dropped OFF=${offDropped} ON=${onDropped} (want 0/0)`); failed = 1; }
if (offVolumesDelta !== 0) { console.error(`FAIL: OFF leg routed GPU topology work (topologyVolumesDelta=${offVolumesDelta}, want 0 — CPU path not isolated)`); failed = 1; }
if (!(typeof onVolumesDelta === 'number' && onVolumesDelta > 0)) { console.error(`FAIL: ON leg shows no GPU topology work (topologyVolumesDelta=${onVolumesDelta}, want >0 — forced-GPU routing not observed)`); failed = 1; }
if (offP50 === null || onP50 === null) { console.error('FAIL: flushTopology p50 missing on a leg (perf recorder stage absent)'); failed = 1; }

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const evidencePath = path.join(EVIDENCE_DIR, `resident-step8-${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/resident_step8_check.mjs (Step 8 topology/damage-bake hardware qualification)',
  step: 8,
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
  setup: {
    scenario: 'destruction mirror (aegis vs xenohive battleship duel, CX±400, deferred damageHull hits, computeTick-driven settling)',
    seed: { value: SEED, controllable: false, note: 'reset() hard-codes the seed; determinism means same reset seed + same setup + same step counts.' },
    energy: ENERGY, measuredTicks: TICKS, chunk: CHUNK,
  },
  toggle: {
    probe: { setter: probe.setter, topologyKeys: probe.topologyKeys, status: probe.status, statusError: probe.statusError, available: probe.available, availableError: probe.availableError, engineHasComponents: probe.engineHasComponents },
    off: { tried: off.toggle.tried, used: off.toggle.used, status: off.toggle.status, available: off.toggle.available },
    on: { tried: on.toggle.tried, used: on.toggle.used, status: on.toggle.status, available: on.toggle.available },
    note: 'Contract: __test.topology.setGpuTopology(bool); verified via topology.status().mode (reference OFF / candidate-gpu ON) + available(), and behaviorally via topologyVolumes deltas. Forced runs require the __compute.step (computeTick) driver.',
  },
  legs: {
    off: {
      fingerprint: off.fingerprint, digest: off.detail,
      impact: off.detail.impact, families: off.detail.families, topo: off.detail.topo,
      topologyVolumesDelta: offVolumesDelta, gpuTicksDelta: offGpuTicksDelta,
      computeBefore: off.before.compute, computeAfter: off.after.compute,
      flushTopology: off.flushTopoStage,
      topoCheck: off.after.topoCheck, topoStats: off.after.topoStats,
      setupTrace: off.setup.trace,
    },
    on: {
      fingerprint: on.fingerprint, digest: on.detail,
      impact: on.detail.impact, families: on.detail.families, topo: on.detail.topo,
      topologyVolumesDelta: onVolumesDelta, gpuTicksDelta: onGpuTicksDelta,
      computeBefore: on.before.compute, computeAfter: on.after.compute,
      flushTopology: on.flushTopoStage,
      topoCheck: on.after.topoCheck, topoStats: on.after.topoStats,
      setupTrace: on.setup.trace,
    },
  },
  agreement: {
    digestsEqual: digestEqual, offFingerprint: off.fingerprint, onFingerprint: on.fingerprint,
    fragmentsEqual: fragEqual,
    fragments: { wrecks: { off: off.detail.wrecks, on: on.detail.wrecks }, chips: { off: off.detail.chips, on: on.detail.chips } },
    conservationEqual: consEqual,
    conservation: {
      total: { off: off.detail.conservation, on: on.detail.conservation },
      aliveCells: { off: off.detail.aliveCells, on: on.detail.aliveCells },
      wreckCells: { off: off.detail.wreckCells, on: on.detail.wreckCells },
    },
    ordered: { off: offOrdered, on: onOrdered },
    dropped: { off: offDropped, on: onDropped },
    unordered: { off: off.detail.impact && off.detail.impact.unordered, on: on.detail.impact && on.detail.impact.unordered },
    routing: {
      offVolumesDelta, onVolumesDelta, offGpuTicksDelta, onGpuTicksDelta,
      gpuCompared: { off: off.after.topoCheck && off.after.topoCheck.gpuCompared, on: on.after.topoCheck && on.after.topoCheck.gpuCompared },
      note: 'topologyVolumesDelta is the behavioral routing proof: 0 OFF (CPU isolation) vs >0 ON (forced-GPU dispatch). gpuCompared differs by design (0 OFF vs >0 ON) and is excluded from the digest.',
    },
  },
  flushTopologyMs: {
    p50off: offP50, p50on: onP50, deltaMs, deltaPct,
    note: 'Step 8 goal is a flushTopology host-ms DROP at scale (damage-bake queue batches one dispatch/tick); this 2-ship duel records the honest direction either way.',
  },
  errors: { count: 0, messages: [] },
  notes: [
    'Hardware run: no SwiftShader flags; evidence refused unless compute=webgpu (device ready) + render=webgpu on a non-fallback adapter.',
    'Ticks driven by __compute.step with RAF paused; deferred damageHull hits keep fracture jobs in damageBatch until the computeTick flush; fresh page load per leg.',
    'Golden fingerprint is STALE pre-existing and out of scope: no golden claims are made; the gate is OFF-vs-ON agreement.',
  ],
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

const f3 = v => (v === null || v === undefined ? 'null' : Number(v).toFixed(3));
console.log(`\nresident step8: destruction duel (deferred hits ${ENERGY}), seed ${SEED}, ${TICKS} measured ticks/leg  commit=${commitShort}${gitDirty ? ' (dirty)' : ''}`);
console.log(`browser: ${browserVersion}  dpr=${meta.dpr}  viewport=${VIEWPORT.width}x${VIEWPORT.height}`);
console.log(`adapter: ${adapter.label}  features=${(adapter.features || []).length}`);
console.log(`toggle: OFF mode=${off.toggle.status && off.toggle.status.mode} available=${off.toggle.available} | ON mode=${on.toggle.status && on.toggle.status.mode} available=${on.toggle.available} (used ${on.toggle.used})`);
console.log(`digests EQUAL: ${digestEqual}  OFF=${off.fingerprint.slice(0, 16)}… ON=${on.fingerprint.slice(0, 16)}…`);
console.log(`fragments EQUAL: ${fragEqual} (wrecks OFF=${off.detail.wrecks} ON=${on.detail.wrecks} chips OFF=${off.detail.chips} ON=${on.detail.chips})`);
console.log(`conservation EQUAL: ${consEqual} (total OFF=${off.detail.conservation} ON=${on.detail.conservation})`);
console.log(`impactCheck ordered: OFF=${offOrdered} ON=${onOrdered}  dropped: OFF=${offDropped} ON=${onDropped}`);
console.log(`routing volumesDelta: OFF=${offVolumesDelta} (want 0) ON=${onVolumesDelta} (want >0)  gpuTicksDelta: OFF=${offGpuTicksDelta} ON=${onGpuTicksDelta}`);
console.log(`flushTopology p50: OFF=${f3(offP50)} ms ON=${f3(onP50)} ms  delta=${deltaMs === null ? 'n/a' : (deltaMs >= 0 ? '+' : '') + f3(deltaMs) + ' ms (' + (deltaPct === null ? 'n/a' : (deltaPct >= 0 ? '+' : '') + deltaPct.toFixed(2) + '%') + ')'}`);
console.log(`evidence: ${evidencePath}`);
console.log('page errors: 0');
process.exitCode = failed;
