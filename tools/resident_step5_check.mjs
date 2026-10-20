// resident_step5_check.mjs — Step 5 ordered-impact-protocol hardware qualification.
//
// Projectile-heavy arena (mirrors tools/perf_fixtures.mjs 'projectile-heavy':
// aegis vs xenohive battleship duel at CX±700 with attack orders, stepped until
// rounds > threshold), run twice on real-GPU webgpu/webgpu:
//
//   leg OFF: GPU candidates disabled  -> 240 measured ticks, digest + families + impactCheck
//   leg ON : GPU candidates enabled   -> 240 measured ticks, digest + families + impactCheck
//
// Asserts: OFF-vs-ON digests EQUAL, families EQUAL, both ordered, dropped == 0.
//
// Run: node tools/resident_step5_check.mjs [--ticks=240] [--chunk=30]
//        [--threshold=100]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL, VF_EVIDENCE_DIR (default tools/perf_evidence).
//
// Toggle discovery (NOT guessed): after the Kernel slice lands, the ON leg finds
// the GPU-candidates toggle by scanning __test.* / __compute.* for a callable or
// settable member whose name matches /gpu/i (read-only scan first), invokes it,
// then VERIFIES via __test.ballistic.status().plain — the ON leg requires
// plain !== 'candidate', the OFF leg requires plain === 'candidate'. If no
// toggle is found or the status value does not change, the script exits nonzero
// with 'GPU candidates unavailable' (honest missing-prerequisite, never a pass).
//
// HARDWARE HONESTY: launches WITHOUT SwiftShader flags so WebGPU binds the real
// GPU. Refuses to write evidence unless compute is webgpu (device ready) and
// render is webgpu on a non-fallback adapter. No golden claims are made here:
// the golden file is STALE pre-existing; the gate that matters is CPU-vs-GPU-run
// AGREEMENT (same fingerprint as each other, whatever it is).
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
 const TICKS = Number(opt('--ticks', process.env.VF_TICKS || 240));
 const CHUNK = Number(opt('--chunk', process.env.VF_CHUNK || 30));
 // Threshold default is 20, NOT 100: measured fixture data shows the battleship
 // duel yields ~25 rounds before bench (thresholdMet:false in committed evidence
 // tools/perf_evidence/20261004-232822-90ac3eb.json) — threshold 100 is never met
 // on current game code. 20 live rounds exercises the impact pipeline (commits,
 // families, ordered journal) while remaining achievable; override via --threshold.
 const THRESHOLD = Number(opt('--threshold', process.env.VF_THRESHOLD || 20));
 const MAXCHUNKS = Number(opt('--maxchunks', process.env.VF_MAXCHUNKS || 60));
 const VIEWPORT = { width: 1280, height: 800 };
 const WORLD = { W: 144000, H: 84000, CX: 72000, CY: 42000 };
 const SEED = 79321; // informational: reset() hard-codes this seed; the script never sets RNG.

// Serialized into the page: fully self-contained, everything via `spec`.
// Mirrors the 'projectile-heavy' branch of tools/perf_fixtures.mjs __fixtureSample,
// except ticks are driven on the hybrid GPU path (vf().__compute.step) because
// the Step 5 candidate kernel lives in updateRounds under computeTick.
function __setupDuel(spec) {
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
  const a = put(0, 'battleship', CX - 700, CY);
  const b = put(1, 'battleship', CX + 700, CY);
  if (a && b) { a.order = { kind: 'attack', id: b.id }; b.order = { kind: 'attack', id: a.id }; a.target = b; b.target = a; trace.push('orders:attack id=' + a.id + '/' + b.id); }
  else trace.push('spawn:FAILED');
  return { trace, duelOk: !!(a && b), duelIds: [a && a.id, b && b.id], ships: T.state().ships.filter(s => s.alive).length };
}

 // Serialized: read-only availability probe. Uses the landed Step 5 contract:
 // ballistic.available() true only when the GPU-candidates flag is ON and a
 // ready engine with impactsCandidates exists. NEVER invokes the setter.
 function __probeToggle() {
   const el = document.getElementById('vf');
   const T = el.__test || {};
   const out = { ballisticKeys: [], impactKeys: [], computeKeys: [], testGpuKeys: [], available: null, availableError: null, plain: null, plainError: null, gpuFlag: null };
   try {
     if (T.ballistic) {
       out.ballisticKeys = Object.keys(T.ballistic);
       try { out.plain = T.ballistic.status().plain; }
       catch (e) { out.plainError = String((e && e.message) || e).slice(0, 120); }
       try { if (typeof T.ballistic.gpuCandidates === 'function') out.gpuFlag = T.ballistic.gpuCandidates(); }
       catch (e) { /* flag reader absent: plain is the arbiter */ }
       try { if (typeof T.ballistic.available === 'function') out.available = T.ballistic.available(); }
       catch (e) { out.availableError = String((e && e.message) || e).slice(0, 120); }
     } else out.plainError = '__test.ballistic absent';
     try { if (T.impact) out.impactKeys = Object.keys(T.impact); } catch (e) { /* optional */ }
     try { if (el.__compute) out.computeKeys = Object.keys(el.__compute).filter(k => /gpu/i.test(k)); } catch (e) { /* optional */ }
     try { out.testGpuKeys = Object.keys(T).filter(k => /gpu/i.test(k)); } catch (e) { /* optional */ }
   } catch (e) { out.plainError = String((e && e.message) || e).slice(0, 120); }
   return out;
 }

 // Serialized: set the GPU-candidates toggle to `on` via the LANDED contract
 // (ballistic.setGpuCandidates(bool)); verify with ballistic.available() /
 // reader ballistic.gpuCandidates() / status().plain. Exit-nonzero truth lives
 // host-side: this returns the read-backs for the driver to gate on.
 function __setCandidates(on) {
   const el = document.getElementById('vf');
   const T = el.__test || {};
   const tried = [];
   try {
     if (T.ballistic && typeof T.ballistic.setGpuCandidates === 'function') {
       const r = T.ballistic.setGpuCandidates(!!on);
       tried.push('ballistic.setGpuCandidates(' + !!on + ')=' + JSON.stringify(r));
     } else if (T.ballistic && typeof T.ballistic.setGpu === 'function') {
       const r = T.ballistic.setGpu(!!on);
       tried.push('ballistic.setGpu(' + !!on + ')=' + JSON.stringify(r));
     } else tried.push('NO-SETTER: setGpuCandidates/setGpu absent');
   } catch (e) { tried.push('SETTER-ERR:' + String((e && e.message) || e).slice(0, 120)); }
   let plain = null, plainError = null, gpuFlag = null, available = null, availableError = null;
   try { plain = T.ballistic.status().plain; }
   catch (e) { plainError = String((e && e.message) || e).slice(0, 120); }
   try { if (typeof T.ballistic.gpuCandidates === 'function') gpuFlag = T.ballistic.gpuCandidates(); }
   catch (e) { /* reader absent */ }
   try { if (typeof T.ballistic.available === 'function') available = T.ballistic.available(); }
   catch (e) { availableError = String((e && e.message) || e).slice(0, 120); }
   return { tried, plain, plainError, gpuFlag, available, availableError };
 }

 // Serialized: snapshot cumulative page-session counters. Impact/family/parity
 // counters are cumulative per page session; each leg records before/after and
 // the driver compares DELTAS, never absolutes. NOTE: ballistic.shadow() is
 // async and REJECTS when candidates are unavailable — it must never be called
 // un-awaited here (unhandled rejection = pageerror). Shadow execution is a
 // separate awaited __runShadow() step after the measured window.
 function __snapCounters() {
   const el = document.getElementById('vf');
   const T = el.__test;
   const snap = { at: null, impact: null, families: null, parity: null, gpuImpacts: null, plain: null, errors: [] };
   try { snap.at = T.state().tick; } catch (e) { snap.errors.push('tick:' + String((e && e.message) || e).slice(0, 60)); }
   try { snap.impact = T.impact.check(); } catch (e) { snap.errors.push('impact:' + String((e && e.message) || e).slice(0, 60)); }
   try { snap.families = T.ballistic.families(); snap.plain = T.ballistic.status().plain; }
   catch (e) { snap.errors.push('families:' + String((e && e.message) || e).slice(0, 60)); }
   try { if (T.ballistic.parity) snap.parity = T.ballistic.parity(); } catch (e) { /* optional */ }
   try { if (T.ballistic.impacts) snap.gpuImpacts = T.ballistic.impacts(); } catch (e) { /* optional */ }
   return snap;
 }

 // Serialized: awaited async kernel shadow. Runs emit_impacts on the ready
 // engine against live state, validates every record through the host gate
 // (failures count impactStats.dropped by design, never applied). Awaited
 // inside try/catch so a rejection is DATA, never a pageerror. Runs AFTER the
 // digest so its by-design dropped++ side effects never perturb the gate.
 async function __runShadow() {
   const el = document.getElementById('vf');
   const T = el.__test;
   const before = (T.ballistic.impacts) ? T.ballistic.impacts() : null;
   try {
     const result = await T.ballistic.shadow();
     const after = (T.ballistic.impacts) ? T.ballistic.impacts() : null;
     return { ok: true, result, countersBefore: before, countersAfter: after };
   } catch (e) { return { ok: false, error: String((e && e.message) || e).slice(0, 200) }; }
 }

// Serialized: step n GPU-path ticks (computeTick via __compute.step).
function __stepChunk(n) {
  const el = document.getElementById('vf');
  return el.__compute.step(n).then(() => {
    const st = el.__test.state();
    return { tick: st.tick, ships: st.ships.filter(s => s.alive).length, rounds: st.rounds.length, wrecks: st.wrecks.length };
  });
}

 // Serialized: compact end-of-leg digest. Sorted ship [id,x,y,hp] + sorted round
 // [x,y] + counts + tick/sim/rngState + BEHAVIORAL impact/family fields only.
 // Excluded by design: toggle state (plain) and leg-local journal counters
 // (ticks/chunks/window/applied) — the ON leg is SUPPOSED to report
 // plain='candidate-gpu' and the sync parity hook opens the impact journal each
 // tick, so including them would fail the gate on label rather than behavior.
 // No golden_detail import: honest in-page JSON.
 function __digest() {
   const el = document.getElementById('vf');
   const T = el.__test;
   const st = T.state();
   const ships = st.ships.filter(s => s.alive)
     .map(s => [s.id, s.x, s.y, s.hp])
     .sort((a, b) => a[0] - b[0]);
   const rounds = st.rounds.map(q => [q.x, q.y])
     .sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
   let rng = null;
   try { rng = T.rngState(); } catch (e) { rng = 'unavailable:' + String((e && e.message) || e).slice(0, 60); }
   let impact = null;
   try {
     const c = T.impact.check();
     impact = { produced: c.produced, committed: c.committed, dropped: c.dropped, duplicates: c.duplicates, overflows: c.overflows, unordered: c.unordered, ordered: c.ordered, stragglers: c.stragglers, violations: c.violations };
   } catch (e) { impact = { error: String((e && e.message) || e).slice(0, 120) }; }
   let families = null;
   try { families = T.ballistic.families(); }
   catch (e) { families = { error: String((e && e.message) || e).slice(0, 120) }; }
   return {
     ships, rounds,
     shipsAlive: st.ships.filter(s => s.alive).length,
     shipsTotal: st.ships.length,
     roundsTotal: st.rounds.length,
     wrecks: st.wrecks.length,
     tick: st.tick,
     sim: Math.round(st.sim * 1e6) / 1e6,
     rngState: rng,
     impact, families,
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
  await fail(browser, 2, `NOT hardware: compute=${meta.simulation.active} render=${meta.renderer.active} fallback=${fallbackAdapter} adapter=${adapter.label}\nStep 5 impact evidence requires real-GPU webgpu/webgpu on a non-fallback adapter. Refusing to write evidence.`);
}

 // Toggle availability probe (read-only). Decides whether the ON leg is possible.
 const probe = await page.evaluate(__probeToggle);
 console.log(`toggle probe: ballistic=[${probe.ballisticKeys.join(',')}] plain=${probe.plain} gpuFlag=${probe.gpuFlag} available=${probe.available}${probe.availableError ? ' availErr=' + probe.availableError : ''}`);
 if (probe.plainError && probe.plain === null) {
   console.log(`note: ballistic status unreadable (${probe.plainError})`);
 }

async function runLeg(label, gpuOn) {
  // Fresh page state per leg so impact journals/family counters never leak across legs.
  await page.goto(BASE_URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction('vf() && vf().__test && vf().__v3 && vf().__graphics && vf().__compute', { timeout: 90000 });
  await page.evaluate(() => vf().__test.pause(false));
  await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });
  await page.evaluate(() => vf().__test.pause(true));
  await page.evaluate(() => vf().__compute.select('webgpu'));
  await page.waitForFunction('vf().__compute.status().checking===false && vf().__compute.status().inFlight===false', { timeout: 120000 });
  await page.evaluate(() => vf().__graphics.select('webgpu'));
  await page.waitForFunction('vf().__graphics.status().checking===false', { timeout: 120000 });

  const setup = await page.evaluate(__setupDuel, { world: WORLD, factions: ['aegis', 'xenohive'] });
  console.log(`${label}: setup duelOk=${setup.duelOk} ids=${JSON.stringify(setup.duelIds)} ships=${setup.ships} trace=${setup.trace.join(' | ')}`);
  if (!setup.duelOk) await fail(browser, 1, `${label}: duel battleship pair failed to spawn — not writing evidence.`);

   // Toggle AFTER setup, BEFORE any measured tick. Landed contract: ON leg
   // requires available()===true AND plain==='candidate-gpu'; OFF leg requires
   // flag falsy AND plain==='candidate'. Anything else = 'GPU candidates
   // unavailable' (honest missing-prerequisite, exit 2, never a fake pass).
   const set = await page.evaluate(__setCandidates, gpuOn);
   console.log(`${label}: toggle tried=[${set.tried.join(' ; ') || 'none'}] plain=${set.plain} gpuFlag=${set.gpuFlag} available=${set.available}${set.availableError ? ' availErr=' + set.availableError : ''}`);
   const okToggle = gpuOn
     ? (set.available === true && set.plain === 'candidate-gpu')
     : (set.gpuFlag !== true && set.plain === 'candidate');
   if (!okToggle) {
     await fail(browser, 2, `${label}: GPU candidates unavailable (plain=${set.plain}, gpuFlag=${set.gpuFlag}, available=${set.available}). Refusing to write evidence.`);
   }
   // Snapshot cumulative counters BEFORE the pre-roll: impact/family/parity
   // counters are cumulative per page session, so legs compare DELTAS.
   const before = await page.evaluate(__snapCounters);

   // Step-until-rounds (mirror perf_fixtures: 60-step chunks until threshold).
   let stepped = 0, rounds = 0;
   for (let c = 0; c < MAXCHUNKS; c++) {
     const r = await page.evaluate(__stepChunk, 60);
     stepped += 60; rounds = r.rounds;
     if (rounds >= THRESHOLD) break;
   }
   const thresholdMet = rounds >= THRESHOLD;
   console.log(`${label}: stepped=${stepped} rounds=${rounds} threshold=${THRESHOLD} met=${thresholdMet}`);
   if (!thresholdMet) await fail(browser, 1, `${label}: round threshold not met (${rounds}/${THRESHOLD} after ${stepped} steps) — not writing evidence.`);

   // Measured window with the perf recorder armed (updateRounds p50).
   const armed = await page.evaluate(() => vf().__test.perf(true));
   if (armed !== true) await fail(browser, 1, `${label}: perf(true) not confirmed — updateRounds stage stats unavailable.`);
   for (let done = 0; done < TICKS; done += CHUNK) {
     const n = Math.min(CHUNK, TICKS - done);
     const r = await page.evaluate(__stepChunk, n);
     if ((done + n) % 120 === 0 || done + n === TICKS) console.log(`${label}: measured ${done + n}/${TICKS} (tick=${r.tick} rounds=${r.rounds})`);
   }
   const perfReport = await page.evaluate(() => vf().__test.perf());
   await page.evaluate(() => vf().__test.perf(false));
   const updateRoundsStage = (perfReport && perfReport.stages && perfReport.stages.updateRounds) || null;

   const after = await page.evaluate(__snapCounters);
   const detail = await page.evaluate(__digest);
   const fingerprint = crypto.createHash('sha256').update(JSON.stringify(detail)).digest('hex');
   // Awaited shadow AFTER the digest: its by-design dropped++ side effects (host
   // validation discards) never perturb the gate; the result is evidence only.
   const shadow = await page.evaluate(__runShadow);
   console.log(`${label}: shadow ok=${shadow.ok} ${shadow.ok ? 'records=' + (shadow.result && shadow.result.records) + ' validated=' + (shadow.result && shadow.result.validated) + ' discarded=' + (shadow.result && shadow.result.discarded) : 'err=' + shadow.error}`);
   return { setup, toggle: set, stepped, thresholdMet, updateRoundsStage, detail, fingerprint, shadow, counters: { before, after } };
}

const off = await runLeg('OFF', false);
const on = await runLeg('ON', true);

await browser.close();

if (errors.length) {
  console.error(`page errors: ${errors.length}\n${errors.slice(0, 5).join('\n')}`);
  console.error('Refusing to write evidence with page errors.');
  process.exit(1);
}

 const canon = o => JSON.stringify(o, Object.keys(o || {}).sort());
 const digestEqual = off.fingerprint === on.fingerprint;
 // Cumulative-counter deltas per leg (before/after snapshots in-page).
 const deltaOf = (snapBefore, snapAfter, pick) => {
   const a = pick(snapBefore), b = pick(snapAfter);
   if (a == null || b == null) return null;
   if (typeof a === 'object' && typeof b === 'object') {
     const out = {};
     for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
       if (typeof a[k] === 'number' && typeof b[k] === 'number') out[k] = b[k] - a[k];
       else out[k] = b[k];
     }
     return out;
   }
   return (typeof a === 'number' && typeof b === 'number') ? b - a : null;
 };
 const famDelta = leg => deltaOf(leg.counters.before, leg.counters.after, s => s.families);
 const offFamDelta = famDelta(off), onFamDelta = famDelta(on);
 const familiesEqual = canon(offFamDelta) === canon(onFamDelta) && canon(off.detail.families) === canon(on.detail.families);
 const offOrdered = !!(off.detail.impact && off.detail.impact.ordered === true);
 const onOrdered = !!(on.detail.impact && on.detail.impact.ordered === true);
 const offDroppedDelta = deltaOf(off.counters.before, off.counters.after, s => s.impact && s.impact.dropped);
 const onDroppedDelta = deltaOf(on.counters.before, on.counters.after, s => s.impact && s.impact.dropped);

const offP50 = off.updateRoundsStage ? off.updateRoundsStage.p50 : null;
const onP50 = on.updateRoundsStage ? on.updateRoundsStage.p50 : null;
const deltaMs = (typeof offP50 === 'number' && typeof onP50 === 'number') ? onP50 - offP50 : null;
const deltaPct = (deltaMs !== null && offP50) ? 100 * deltaMs / offP50 : null;

 let failed = 0;
 if (!digestEqual) { console.error(`FAIL: OFF-vs-ON digests differ\n  OFF=${off.fingerprint}\n  ON =${on.fingerprint}`); failed = 1; }
 if (!familiesEqual) { console.error(`FAIL: families differ (delta + end-state)\n  OFF delta=${canon(offFamDelta)} end=${canon(off.detail.families)}\n  ON  delta=${canon(onFamDelta)} end=${canon(on.detail.families)}`); failed = 1; }
 if (!offOrdered || !onOrdered) { console.error(`FAIL: ordered OFF=${off.detail.impact && off.detail.impact.ordered} ON=${on.detail.impact && on.detail.impact.ordered}`); failed = 1; }
 if (offDroppedDelta !== 0 || onDroppedDelta !== 0) { console.error(`FAIL: dropped-delta OFF=${offDroppedDelta} ON=${onDroppedDelta} (want 0/0 per leg)`); failed = 1; }
 if (offP50 === null || onP50 === null) { console.error('FAIL: updateRounds p50 missing on a leg (perf recorder stage absent)'); failed = 1; }

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const evidencePath = path.join(EVIDENCE_DIR, `resident-step5-${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/resident_step5_check.mjs (Step 5 ordered-impact-protocol hardware qualification)',
  step: 5,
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
    scenario: 'projectile-heavy mirror (aegis vs xenohive battleship duel, CX±700, attack orders)',
    seed: { value: SEED, controllable: false, note: 'reset() hard-codes the seed; determinism means same reset seed + same setup + same step counts.' },
    threshold: THRESHOLD, measuredTicks: TICKS, chunk: CHUNK,
  },
   toggle: {
     probe: { ballisticKeys: probe.ballisticKeys, prePlain: probe.plain, prePlainError: probe.plainError, preGpuFlag: probe.gpuFlag, preAvailable: probe.available, preAvailableError: probe.availableError },
     off: { tried: off.toggle.tried, plain: off.toggle.plain, gpuFlag: off.toggle.gpuFlag, available: off.toggle.available },
     on: { tried: on.toggle.tried, plain: on.toggle.plain, gpuFlag: on.toggle.gpuFlag, available: on.toggle.available },
     note: 'Landed contract: ballistic.setGpuCandidates(bool); verified by ballistic.available() + status().plain (candidate OFF / candidate-gpu ON).',
   },
   legs: {
     off: {
       fingerprint: off.fingerprint, digest: off.detail,
       families: off.detail.families, familiesDelta: offFamDelta, impact: off.detail.impact,
       impactDroppedDelta: offDroppedDelta,
       gpuImpacts: off.counters.after.gpuImpacts, parity: off.counters.after.parity,
       shadowRun: off.shadow,
       countersBefore: off.counters.before, countersAfter: off.counters.after,
       updateRounds: off.updateRoundsStage,
       stepped: off.stepped, thresholdMet: off.thresholdMet, setupTrace: off.setup.trace,
     },
     on: {
       fingerprint: on.fingerprint, digest: on.detail,
       families: on.detail.families, familiesDelta: onFamDelta, impact: on.detail.impact,
       impactDroppedDelta: onDroppedDelta,
       gpuImpacts: on.counters.after.gpuImpacts, parity: on.counters.after.parity,
       shadowRun: on.shadow,
       countersBefore: on.counters.before, countersAfter: on.counters.after,
       updateRounds: on.updateRoundsStage,
       stepped: on.stepped, thresholdMet: on.thresholdMet, setupTrace: on.setup.trace,
     },
   },
   agreement: {
     digestsEqual: digestEqual, offFingerprint: off.fingerprint, onFingerprint: on.fingerprint,
     familiesEqual: familiesEqual,
     familiesDelta: { off: offFamDelta, on: onFamDelta },
     ordered: { off: offOrdered, on: onOrdered },
     droppedDelta: { off: offDroppedDelta, on: onDroppedDelta },
     unordered: { off: off.detail.impact && off.detail.impact.unordered, on: on.detail.impact && on.detail.impact.unordered },
   },
  updateRoundsMs: {
    p50off: offP50, p50on: onP50, deltaMs, deltaPct,
    note: 'Either direction is an honest finding: Step 5 buys correctness-of-path (ordered commit gate for GPU candidates); Step 6 buys the host-ms reduction.',
  },
  errors: { count: 0, messages: [] },
  notes: [
    'Hardware run: no SwiftShader flags; evidence refused unless compute=webgpu (device ready) + render=webgpu on a non-fallback adapter.',
    'Ticks driven by __compute.step with RAF paused; fresh page load per leg so impact journals and family counters never leak across legs.',
    'Golden fingerprint is STALE pre-existing and out of scope: no golden claims are made; the gate is OFF-vs-ON agreement.',
  ],
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

const f3 = v => (v === null || v === undefined ? 'null' : Number(v).toFixed(3));
console.log(`\nresident step5: projectile-heavy duel, seed ${SEED}, threshold ${THRESHOLD}, ${TICKS} measured ticks/leg  commit=${commitShort}${gitDirty ? ' (dirty)' : ''}`);
console.log(`browser: ${browserVersion}  dpr=${meta.dpr}  viewport=${VIEWPORT.width}x${VIEWPORT.height}`);
console.log(`adapter: ${adapter.label}  features=${(adapter.features || []).length}`);
 console.log(`toggle: OFF plain=${off.toggle.plain} gpuFlag=${off.toggle.gpuFlag} available=${off.toggle.available} | ON plain=${on.toggle.plain} gpuFlag=${on.toggle.gpuFlag} available=${on.toggle.available}`);
 console.log(`digests EQUAL: ${digestEqual}  OFF=${off.fingerprint.slice(0, 16)}… ON=${on.fingerprint.slice(0, 16)}…`);
 console.log(`families delta OFF: ${canon(offFamDelta)}`);
 console.log(`families delta ON : ${canon(onFamDelta)}  EQUAL: ${familiesEqual}`);
 console.log(`impactCheck ordered: OFF=${offOrdered} ON=${onOrdered}  droppedDelta: OFF=${offDroppedDelta} ON=${onDroppedDelta}  unordered: OFF=${off.detail.impact && off.detail.impact.unordered} ON=${on.detail.impact && on.detail.impact.unordered}`);
 console.log(`gpuImpacts sync-parity ON: ${JSON.stringify(on.counters.after.gpuImpacts)}  parity: ${JSON.stringify(on.counters.after.parity)}`);
 console.log(`shadow ON: ok=${on.shadow.ok} ${on.shadow.ok ? JSON.stringify(on.shadow.result) : on.shadow.error}`);
 console.log(`shadow OFF (expected unavailable): ok=${off.shadow.ok} ${off.shadow.ok ? JSON.stringify(off.shadow.result) : off.shadow.error}`);
console.log(`updateRounds p50: OFF=${f3(offP50)} ms ON=${f3(onP50)} ms  delta=${deltaMs === null ? 'n/a' : (deltaMs >= 0 ? '+' : '') + f3(deltaMs) + ' ms (' + (deltaPct === null ? 'n/a' : (deltaPct >= 0 ? '+' : '') + deltaPct.toFixed(2) + '%') + ')'}`);
console.log(`evidence: ${evidencePath}`);
console.log('page errors: 0');
process.exitCode = failed;
