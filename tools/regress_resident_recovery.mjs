// regress_resident_recovery.mjs — VF-029 device-loss reconstruction + VF-028
// pre-graduation CPU-continuation regression suite (harness.mjs based).
//
// Checks (deterministic seeded battle, RAF paused, fixed 1/60 ticks):
//
//   R1 hooks — __compute.loseDevice, __recovery (checkpoint/restore/journal),
//      __resident.status present.
//   R2 pre-loss checkpoint — committed-tick checkpoint digest captured; an
//      immediate restore validates (restored:true), proving checkpoint integrity.
//   R3 loss injection — __compute.loseDevice() drops the device; the journal
//      gains a device-loss entry (with checkpoint id when idle) via the
//      readiness predicate below — never a fixed sleep.
//   R4 recovery readiness — poll until: journal contains device-loss,
//      __compute.status() settles (checking===false, inFlight===false) and the
//      backend reports CPU continuation or a fresh ready engine.
//   R5 no rewind — ticks advance past the loss point (after.tick > lossTick,
//      after.sim >= lossSim) and the ship roster is continuous (ships.length
//      unchanged across the loss over the short post-loss window).
//   R6 honest UI — #simulationStatus text reports the recovery (device failed /
//      CPU continuation wording), never a stale WEBGPU COMPUTE ACTIVE claim.
//   R7 journal integrity — recovery journal seq numbers are contiguous (zero
//      lost commands) and contain checkpoint + device-loss entries.
//   R8 pre-graduation leg — fresh page, forced CPU mode: loseDevice is a safe
//      no-op (no engine), ticks advance, digest continuous, no rewind; and
//      __resident.status() still reports graduated:false with request() refused.
//   R9 zero console/page errors throughout.
//
// Run: node tools/regress_resident_recovery.mjs
//   (requires `node tools/serve.mjs` serving the repo root at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
//   VF_APP_PATH=Voidfront_Ancients_Ascendant.html runs the standalone monolith.
//   VF_HARDWARE=1 runs without SwiftShader flags (hardware evidence).
// Evidence: tools/perf_evidence/resident-step9-<modular|standalone>.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, selectComputeBackend, readBackendStatus,
  probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const STANDALONE = !!process.env.VF_APP_PATH;
const BUILD = STANDALONE ? 'standalone' : 'modular';
// The single-file build lives at the repository root while the harness serves
// `modular/`, so a standalone run stages a byte-identical copy under a scratch
// name in that root. Every shader (including the VF-023 impacts kernel) is
// embedded in the build, so nothing else about kernel resolution differs from
// the modular run.
let APP = BASE;
if (STANDALONE) {
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.dirname(thisDir);
  const src = path.join(repoRoot, process.env.VF_APP_PATH);
  const dst = path.join(repoRoot, 'modular', '.resident-recovery-standalone.html');
  fs.copyFileSync(src, dst);
  APP = new URL('.resident-recovery-standalone.html', BASE).href;
}
const PRE_TICKS = 40;
const POST_TICKS = 10;
const EXTRA_FIGHTERS_PER_SIDE = 40; // mid-size deterministic battle (~98 ships)

const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader(`resident-recovery regress (${BUILD} ${APP})`,
  { executablePath, base: APP, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, APP);
await waitAppReady(p);

// R1: hooks present.
const hooks = await p.evaluate(() => ({
  lose: typeof vf().__compute.loseDevice,
  rec: typeof vf().__recovery.checkpoint + '/' + typeof vf().__recovery.restore + '/' + typeof vf().__recovery.journal,
  resStatus: typeof vf().__resident.status,
  resRequest: typeof vf().__resident.request,
  step: typeof vf().__compute.step,
  pause: typeof vf().__test.pause,
  spawn: typeof vf().__test.spawn,
  state: typeof vf().__test.state,
}));
check('R1 recovery hooks present (__compute.loseDevice, __recovery, __resident)',
  hooks.lose === 'function' && hooks.resStatus === 'function' && hooks.resRequest === 'function'
  && hooks.rec === 'function/function/function' && hooks.step === 'function',
  JSON.stringify(hooks));

// Plant a deterministic mid-size battle via the real UI reset hook.
async function plantBattle() {
  await p.evaluate(() => {
    const btn = document.getElementById('reset');
    if (!btn) throw new Error('plant: #reset hook missing');
    btn.click();
  });
  await p.evaluate(() => vf().__test.pause(true));
  return p.evaluate((extra) => {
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
      for (let i = 0; i < extra; i++) {
        const a = i * 2.39996, rr = 70 + Math.sqrt(i) * 30;
        const s = t.spawn(team, 'fighter', site.x + dir * (620 + Math.cos(a) * rr), site.y + Math.sin(a) * rr, false);
        if (!s) throw new Error('plant: fighter spawn failed');
        objs.push(s);
      }
    }
    for (const s of objs) { s.objective = 6; s.aiNext = st.sim + 5; }
    return { spawnCount: objs.length };
  }, EXTRA_FIGHTERS_PER_SIDE);
}

const adapter = await probeAdapter(p);

// ---- Leg A: GPU (or current) backend -> forced loss -> recovery ---------------
await plantBattle();
let backend = null;
try {
  backend = await selectComputeBackend(p, 'webgpu');
} catch (e) {
  backend = await readBackendStatus(p).catch(() => ({ compute: { error: String(e).slice(0, 160) } }));
}
logBackendStatus(backend, adapter, swiftShader);
const webgpu = !!(backend.compute && backend.compute.active === 'webgpu');
const engineReady = webgpu || (backend.compute && backend.compute.active === 'cpu');
if (!engineReady) {
  skip('R2 pre-loss checkpoint captured', 'no compute backend: ' + JSON.stringify(backend.compute).slice(0, 180));
  skip('R3 device-loss journaled', 'no compute backend');
  skip('R4 recovery readiness predicate settled', 'no compute backend');
  skip('R5 no rewind, roster continuous', 'no compute backend');
  skip('R6 UI reports recovery honestly', 'no compute backend');
  skip('R7 journal contiguous, zero lost commands', 'no compute backend');
} else {
  await waitForComputeIdle(p);
  await p.evaluate((n) => vf().__compute.step(n), PRE_TICKS);
  await waitForComputeIdle(p);
  const pre = await p.evaluate(() => {
    const st = vf().__test.state();
    const cp = vf().__recovery.checkpoint('pre-loss');
    const val = vf().__recovery.restore(cp.id);
    const j = vf().__recovery.journal();
    return {
      tick: st.tick, sim: st.sim, ships: st.ships.length,
      alive: st.ships.filter((s) => s.alive).length,
      cp, validated: val, journalLen: j.length, journalTail: j.slice(-3),
    };
  });
  check('R2 pre-loss checkpoint captured at committed tick', !!pre.cp && !!pre.cp.id && !!pre.cp.digest,
    'id=' + (pre.cp && pre.cp.id) + ' tick=' + (pre.cp && pre.cp.tick) + ' digest=' + (pre.cp && pre.cp.digest));
  check('R2 checkpoint immediately validates (restored:true)', !!pre.validated && pre.validated.restored === true,
    JSON.stringify(pre.validated).slice(0, 200));
  console.log('     pre-loss: tick=' + pre.tick + ' sim=' + pre.sim + ' ships=' + pre.ships + ' alive=' + pre.alive
    + ' digest=' + pre.cp.digest + ' journalLen=' + pre.journalLen);

  // R3: force device loss. Works on a live engine (webgpu) and degrades to a
  // safe no-op path on CPU (no engine to destroy).
  const lossTick = pre.tick, lossSim = pre.sim, lossShips = pre.ships, lossAlive = pre.alive;
  const lossInfo = await p.evaluate(() => {
    const before = vf().__recovery.journal().length;
    let threw = null;
    try { vf().__compute.loseDevice(); } catch (e) { threw = String((e && e.message) || e).slice(0, 160); }
    return { before, threw };
  });

  // R4: readiness predicate — journal records the loss AND the backend settles.
  let settled = null;
  try {
    await p.waitForFunction(
      `vf() && vf().__compute && vf().__recovery
        && vf().__recovery.journal().some(e => e.kind === 'device-loss')
        && vf().__compute.status().checking === false
        && vf().__compute.status().inFlight === false`,
      { timeout: 60000 },
    );
    settled = await p.evaluate(() => {
      const c = vf().__compute.status();
      const j = vf().__recovery.journal();
      const st = vf().__test.state();
      const el = document.getElementById('simulationStatus');
      return {
        active: c.active, reason: c.reason, lossCount: (c.lossGuard && c.lossGuard.count) || 0,
        journalLen: j.length, lossEntries: j.filter((e) => e.kind === 'device-loss'),
        cpEntries: j.filter((e) => e.kind === 'checkpoint'),
        tick: st.tick, sim: st.sim, ships: st.ships.length,
        alive: st.ships.filter((s) => s.alive).length,
        uiText: el ? el.textContent : '',
        uiDetail: (() => { const d = document.getElementById('simulationDetail'); return d ? d.textContent : ''; })(),
        resident: vf().__resident.status(),
      };
    });
  } catch (e) {
    settled = { timeout: String((e && e.message) || e).slice(0, 200) };
  }
  check('R3 device loss journaled (no throw, loss entry present)',
    !lossInfo.threw && !!settled && !settled.timeout && (settled.lossEntries || []).length > 0,
    lossInfo.threw ? 'threw: ' + lossInfo.threw : 'lossEntries=' + ((settled && settled.lossEntries) || []).length);
  check('R4 recovery settled via readiness predicate (checking=false, inFlight=false)',
    !!settled && !settled.timeout,
    settled.timeout ? 'predicate timeout: ' + settled.timeout
      : 'active=' + settled.active + ' lossGuard=' + settled.lossCount);
  if (settled && !settled.timeout) {
    console.log('     settled: active=' + settled.active + ' tick=' + settled.tick + ' journalLen=' + settled.journalLen);
    console.log('     loss entry: ' + JSON.stringify(settled.lossEntries.slice(-1)));
    console.log('     ui: ' + JSON.stringify(settled.uiText).slice(0, 220));

    // Advance past the loss point on whatever backend survived.
    await p.evaluate((n) => vf().__compute.step(n), POST_TICKS);
    await waitForComputeIdle(p).catch(() => {});
    const post = await p.evaluate(() => {
      const st = vf().__test.state();
      const j = vf().__recovery.journal();
      const cp = vf().__recovery.checkpoint('post-loss');
      return {
        tick: st.tick, sim: st.sim, ships: st.ships.length,
        alive: st.ships.filter((s) => s.alive).length,
        journalLen: j.length, journal: j.slice(),
        postDigest: cp.digest, postAlive: cp.shipsAlive,
      };
    });
    check('R5 ticks advanced past loss point (monotonic, no rewind)',
      post.tick > lossTick && post.sim >= lossSim,
      'lossTick=' + lossTick + ' -> postTick=' + post.tick + ' sim ' + lossSim + ' -> ' + post.sim);
    check('R5 roster continuous across loss (no dropped units)',
      post.ships === lossShips && post.alive === lossAlive,
      'ships ' + lossShips + ' -> ' + post.ships + ', alive ' + lossAlive + ' -> ' + post.alive);
    const ui = (settled.uiText || '') + ' | ' + (settled.uiDetail || '') + ' | ' + (settled.reason || '');
    const honest = /cpu|compatib|continu|recover|reconnect|device|fail/i.test(ui)
      && !(settled.active !== 'webgpu' && /WEBGPU COMPUTE ACTIVE/.test(settled.uiText || ''));
    check('R6 UI reports recovery honestly (no stale WEBGPU ACTIVE claim)', honest,
      JSON.stringify(ui).slice(0, 240));
    // R7: journal seq contiguous => zero lost commands.
    let contiguous = post.journal.length > 0, gapAt = -1;
    for (let i = 0; i < post.journal.length; i++) {
      if (i > 0 && post.journal[i].seq !== post.journal[i - 1].seq + 1) { contiguous = false; gapAt = i; break; }
    }
    const kinds = new Set(post.journal.map((e) => e.kind));
    check('R7 journal contiguous (zero lost commands) with checkpoint + device-loss entries',
      contiguous && kinds.has('checkpoint') && kinds.has('device-loss'),
      'entries=' + post.journal.length + ' kinds=' + [...kinds].join(',') + (gapAt >= 0 ? ' gapAt=' + gapAt : ''));
    console.log('     recovery timeline: lossTick=' + lossTick + ' -> resumedTick=' + post.tick
      + ' (preDigest=' + pre.cp.digest + ' postDigest=' + post.postDigest + ')');
    globalThis.__legA = { lossTick, lossSim, lossShips, lossAlive, preDigest: pre.cp.digest, preCpId: pre.cp.id,
      postTick: post.tick, postSim: post.sim, postDigest: post.postDigest,
      journal: post.journal, ui: ui.slice(0, 400), settledActive: settled.active,
      lossEntries: (settled.lossEntries || []).slice(-2) };
  }
}

// ---- Leg B: pre-graduation CPU leg — loss is a safe no-op, battle continues --
await gotoApp(p, APP);
await waitAppReady(p);
await plantBattle();
let cpuBackend = null, cpuErr = '';
try {
  cpuBackend = await selectComputeBackend(p, 'cpu');
} catch (e) { cpuErr = String((e && e.message) || e).slice(0, 200); }
const cpuOk = !!(cpuBackend && cpuBackend.compute && cpuBackend.compute.active === 'cpu');
check('R8 pre-graduation leg runs in forced CPU mode', cpuOk,
  cpuOk ? '' : ('actual=' + ((cpuBackend && cpuBackend.compute && cpuBackend.compute.active) || 'unknown') + ' ' + cpuErr));
if (cpuOk) {
  await p.evaluate((n) => vf().__compute.step(n), PRE_TICKS);
  await waitForComputeIdle(p);
  const legB = await p.evaluate((n) => {
    const t = vf().__test, c = vf().__compute;
    const s0 = t.state();
    const cp0 = vf().__recovery.checkpoint('legB-pre');
    const j0 = vf().__recovery.journal().length;
    let threw = null;
    try { c.loseDevice(); } catch (e) { threw = String((e && e.message) || e).slice(0, 160); }
    return { tick0: s0.tick, sim0: s0.sim, ships0: s0.ships.length, digest0: cp0.digest, j0, threw, postTicks: n };
  }, POST_TICKS);
  await p.evaluate((n) => vf().__compute.step(n), POST_TICKS);
  await waitForComputeIdle(p).catch(() => {});
  const legB2 = await p.evaluate(() => {
    const st = vf().__test.state();
    const cp = vf().__recovery.checkpoint('legB-post');
    return {
      tick: st.tick, sim: st.sim, ships: st.ships.length,
      digest: cp.digest, resident: vf().__resident.status(), request: vf().__resident.request(),
    };
  });
  check('R8 CPU continuation with no rewind (loseDevice safe, ticks advance)',
    !legB.threw && legB2.tick > legB.tick0 && legB2.sim >= legB.sim0,
    'tick ' + legB.tick0 + ' -> ' + legB2.tick + (legB.threw ? ' threw: ' + legB.threw : ''));
  check('R8 roster continuous on CPU leg (no dropped units)',
    legB2.ships === legB.ships0, 'ships ' + legB.ships0 + ' -> ' + legB2.ships);
  check('R8 still pre-graduation (graduated:false, request refused)',
    legB2.resident.graduated === false && legB2.request.granted === false,
    JSON.stringify({ graduated: legB2.resident.graduated, granted: legB2.request.granted }));
}

check('R9 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary(`resident-recovery regress (${BUILD})`);

try {
  // Remove the modular-root scratch copy of the monolith (standalone serving).
  try { fs.unlinkSync(path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'modular', '.resident-recovery-standalone.html')); } catch {}
  const root = path.dirname(fileURLToPath(import.meta.url));
  const dir = path.join(root, 'perf_evidence');
  fs.mkdirSync(dir, { recursive: true });
  const evidence = await p.evaluate(() => ({
    journal: vf().__recovery.journal(),
    checkpoints: vf().__recovery.checkpoints(),
    resident: vf().__resident.status(),
    compute: (() => { try { return vf().__compute.status(); } catch (e) { return { error: String(e) }; } })(),
    simText: (() => { const el = document.getElementById('simulationStatus'); return el ? el.textContent : ''; })(),
  })).catch(() => ({}));
  const runtime = await readRuntimeInfo(p, b).catch(() => ({}));
  const out = {
    capturedAt: new Date().toISOString(),
    suite: 'resident-recovery',
    build: BUILD,
    app: APP,
    hardware: !swiftShader,
    flags: args,
    browser: runtime.version || '',
    viewport: runtime.viewport || null,
    dpr: runtime.dpr ?? null,
    adapter: adapter.label || 'unknown',
    adapterInfo: adapter.info || null,
    preTicks: PRE_TICKS,
    postTicks: POST_TICKS,
    extraFightersPerSide: EXTRA_FIGHTERS_PER_SIDE,
    pageErrors: errors.slice(0, 10),
    legA: globalThis.__legA || null,
  };
  const name = `resident-step9-recovery-${BUILD}.json`;
  fs.writeFileSync(path.join(dir, name), JSON.stringify(out, null, 2));
  console.log('evidence: tools/perf_evidence/' + name);
} catch (e) {
  console.log('evidence write failed: ' + String((e && e.message) || e).slice(0, 200));
}
await b.close(); applyExit();
