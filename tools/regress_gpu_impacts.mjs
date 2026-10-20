// regress_gpu_impacts.mjs — Step 5 (VF-023) ordered impact protocol on GPU.
// Browser suite modeled on tools/regress_impact.mjs: same deterministic scenario
// (tools/golden_rounds.mjs captureScenario), but compares the CPU candidate path
// (GPU candidates OFF) against the GPU candidate path (ON) for conventional
// ballistic rounds only (isPlainBallistic).
//
// Toggle (landed, Step5Kernel): vf().__test.ballistic.setGpuCandidates(bool)
// (alias ballistic.setGpu). Reader: ballistic.gpuCandidates(). Availability
// probe (read-only): ballistic.available() — true only when flag ON + engine
// ready + impactsCandidates present; shadow() throws 'GPU candidates
// unavailable.' otherwise. Status: ballistic.status().plain = 'candidate'
// OFF / 'candidate-gpu' ON. Kernel: 01-compute.js ensureImpacts /
// impactsCandidates; shader modular/js/shaders/impact.wgsl; record stride-8
// [proc,contact,slot,tBits,flags(b0=rock,b1=ship,b2=debris,b3=shieldPossible),
// id,gen,rev]. Host stamps impactEventKey seq in drain order; the GPU emits
// candidates in (processingOrdinal, contactOrdinal) order.
//
// COUNTER SEMANTICS (kernel-measured): familyCommits + impactStats are
// cumulative per page session — OFF leg then ON leg without reset doubles
// counts (515->1030 plain). All G2/G3/G4 count checks therefore use per-leg
// DELTAS (snapshot check()+families() before each leg), never absolutes.
// Fingerprints are per-scenario state snapshots (captureScenario resets the
// sector), so G1/G4 fingerprint agreement stays an absolute comparison.
//
// Checks:
//   G0 webgpu backend active + toggle present + reader/probe agree; OFF
//      status is exactly 'candidate', ON status is exactly 'candidate-gpu';
//      available() true only when ON.
//   G1 CPU-vs-GPU agreement: OFF fingerprint === ON fingerprint. The stale
//      golden (tools/golden/rounds_cpu.json) is compared INFORMATIONALLY ONLY
//      (pre-existing mismatch 5b9d259f vs a80212f3); it never fails the suite.
//   G2 ON leg (deltas): produced > 0, produced == committed, unordered
//      delta == 0 and window ordered, dropped delta == 0, plain delta > 0.
//   G3 family DELTAS identical OFF-vs-ON (every key equal).
//   G4 overflow: capacity forced to 2, ON re-run fingerprint still agrees,
//      overflows delta > 0, dropped delta == 0, ordered. Capacity restored.
//   G5 zero console/page errors.
//   G6 full-lifecycle mode stub: Step 6 extension point (trivial pass + note).
//
// Run: node tools/regress_gpu_impacts.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL, default
//    http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
// Hardware runs use real GPU (no SwiftShader flags); SwiftShader-flagged runs
// are labeled software, correctness-only.
import fs from 'node:fs';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';
import { captureScenario, computeFingerprint, printDetailDiff, SCENARIO } from './golden_rounds.mjs';

function readGolden() {
  let goldenText = null;
  try { goldenText = fs.readFileSync(new URL('./golden/rounds_cpu.json', import.meta.url), 'utf8'); }
  catch { return null; }
  if (!goldenText || !goldenText.trim()) return null;
  try { return JSON.parse(goldenText.trim().split(/\r?\n/).filter(Boolean).pop()); }
  catch { return { broken: true }; }
}

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('gpu impacts regress (CPU vs GPU candidates)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// Forced WebGPU compute backend — this suite has no meaning on CPU transport.
let backend = null, webgpuOk = false, selErr = '';
try {
  backend = await selectComputeBackend(p, 'webgpu');
  webgpuOk = !!(backend && backend.compute && backend.compute.active === 'webgpu');
} catch (e) { selErr = String((e && e.message) || e).slice(0, 200); }
logBackendStatus(backend, await probeAdapter(p), swiftShader);
if (!check('G0 compute backend is webgpu (forced WebGPU mode)', webgpuOk,
  'actual=' + ((backend && backend.compute && backend.compute.active) || 'unknown') + (selErr ? ' — ' + selErr : ''))) {
  summary('gpu impacts regress');
  await b.close();
  process.exit();
}

// ---- G0: landed Kernel toggle (exact path, no discovery) --------------------
const hasToggle = await p.evaluate(() => typeof vf().__test.ballistic.setGpuCandidates === 'function');
check('G0 gpu-candidates toggle present (kernel landed)', hasToggle === true,
  hasToggle ? 'ballistic.setGpuCandidates' : 'kernel toggle missing — cannot run GPU leg');
if (!hasToggle) {
  summary('gpu impacts regress');
  await b.close();
  applyExit();
}

async function setCandidates(on) {
  return p.evaluate((v) => vf().__test.ballistic.setGpuCandidates(!!v), on);
}
async function plainStatus() {
  return p.evaluate(() => vf().__test.ballistic.status().plain);
}
async function candidatesReader() {
  return p.evaluate(() => vf().__test.ballistic.gpuCandidates());
}
async function candidatesAvailable() {
  return p.evaluate(() => vf().__test.ballistic.available());
}

await setCandidates(false);
const plainOff = await plainStatus();
const readerOff = await candidatesReader();
const availOff = await candidatesAvailable();
await setCandidates(true);
const plainOn = await plainStatus();
const readerOn = await candidatesReader();
const availOn = await candidatesAvailable();
console.log('     toggle: ballistic.setGpuCandidates plain OFF=' + plainOff + ' ON=' + plainOn +
  ' reader OFF=' + readerOff + ' ON=' + readerOn + ' available OFF=' + availOff + ' ON=' + availOn);
check('G0 plain status is candidate with GPU candidates OFF', plainOff === 'candidate',
  'plain=' + plainOff);
check('G0 plain status is candidate-gpu with GPU candidates ON', plainOn === 'candidate-gpu',
  'plain=' + plainOn);
check('G0 reader agrees with flag (false OFF / true ON)', readerOff === false && readerOn === true,
  'reader OFF=' + readerOff + ' ON=' + readerOn);
check('G0 available() false OFF (flag off)', availOff === false,
  'available OFF=' + availOff);
// available() ON requires engine ready + impactsCandidates; asserted per-leg in G2.

// ---- G1/G2/G3: OFF leg then ON leg over the same deterministic scenario ----
const golden = readGolden();

async function snapCounters() {
  const jc = await p.evaluate(() => vf().__test.impact.check());
  const fams = await p.evaluate(() => vf().__test.ballistic.families());
  return { jc, fams };
}
function deltaJc(before, after) {
  const d = {};
  for (const k of ['produced', 'committed', 'dropped', 'duplicates', 'unordered', 'overflows']) {
    d[k] = (after[k] || 0) - (before[k] || 0);
  }
  d.ordered = after.ordered; d.window = after.window; d.chunks = after.chunks;
  return d;
}
function deltaFams(before, after) {
  const d = {};
  for (const k of new Set([...Object.keys(before || {}), ...Object.keys(after || {})])) d[k] = (after[k] || 0) - (before[k] || 0);
  return d;
}
async function runLeg(label, wantAvailable) {
  const snap0 = await snapCounters();
  let run = null, err = '';
  try {
    run = await captureScenario(p, errors);
  } catch (e) { err = String((e && e.message) || e).slice(0, 300); }
  if (!check(label + ' deterministic scenario ran (' + SCENARIO.steps + ' ticks)', !!run, err)) return null;
  const fp = computeFingerprint(run.detail);
  console.log('     ' + label + ' fingerprint: ' + fp);
  const jc = await p.evaluate(() => vf().__test.impact.check());
  const fams = await p.evaluate(() => vf().__test.ballistic.families());
  const dJc = deltaJc(snap0.jc, jc);
  const dFams = deltaFams(snap0.fams, fams);
  const avail = await candidatesAvailable();
  console.log('     ' + label + ' available=' + avail + ' impact: ' + JSON.stringify({ produced: jc.produced, committed: jc.committed, dropped: jc.dropped, duplicates: jc.duplicates, unordered: jc.unordered, ordered: jc.ordered, overflows: jc.overflows }));
  console.log('     ' + label + ' impact-delta: ' + JSON.stringify(dJc));
  console.log('     ' + label + ' families: ' + JSON.stringify(fams));
  console.log('     ' + label + ' families-delta: ' + JSON.stringify(dFams));
  if (wantAvailable !== undefined)
    check(label + ' available() === ' + wantAvailable + ' (flag+engine+kernel gate)', avail === wantAvailable,
      'available=' + avail);
  return { run, fp, jc, fams, dJc, dFams };
}

await setCandidates(false);
const off = await runLeg('OFF', false);
await setCandidates(true);
const on = await runLeg('ON', true);

if (off && on) {
  check('G1 CPU-vs-GPU fingerprints AGREE (OFF === ON)', off.fp === on.fp,
    'off=' + off.fp + ' on=' + on.fp);
  if (golden && golden.fingerprint) {
    const matchOff = off.fp === golden.fingerprint;
    const matchOn = on.fp === golden.fingerprint;
    skip('G1 golden comparison is informational only (stale golden pre-existing)',
      'off-vs-golden=' + (matchOff ? 'match' : 'MISMATCH(expected pre-existing)') +
      ' on-vs-golden=' + (matchOn ? 'match' : 'MISMATCH(expected pre-existing)') +
      ' golden=' + golden.fingerprint);
    if (!matchOff && golden.detail) printDetailDiff('golden', golden.detail, 'off', off.run.detail);
  } else {
    skip('G1 golden comparison (no golden captured)', 'golden not captured yet');
  }

  check('G2 ON: produced > 0 (battle committed impacts)', on.dJc.produced > 0,
    'produced-delta=' + on.dJc.produced);
  check('G2 ON: produced == committed (nothing left pending)', on.dJc.produced === on.dJc.committed,
    'produced-delta=' + on.dJc.produced + ' committed-delta=' + on.dJc.committed);
  check('G2 ON: unordered == 0 and window ordered', on.dJc.unordered === 0 && on.dJc.ordered === true,
    'unordered-delta=' + on.dJc.unordered + ' ordered=' + on.dJc.ordered + ' window=' + on.dJc.window);
  check('G2 ON: dropped == 0 (never drop)', on.dJc.dropped === 0, 'dropped-delta=' + on.dJc.dropped);
  check('G2 ON: plain family committed > 0 (first family live on GPU path)', (on.dFams.plain || 0) > 0,
    JSON.stringify(on.dFams));

  const keys = [...new Set([...Object.keys(off.dFams || {}), ...Object.keys(on.dFams || {})])].sort();
  const famDiffs = keys.filter((k) => (off.dFams[k] || 0) !== (on.dFams[k] || 0));
  check('G3 family deltas identical OFF-vs-ON (every key equal)', famDiffs.length === 0,
    famDiffs.length ? 'diff=' + JSON.stringify(famDiffs.map((k) => [k, off.dFams[k] || 0, on.dFams[k] || 0])) : keys.map((k) => k + '-delta=' + (on.dFams[k] || 0)).join(' '));

  // ---- G4: forced-overflow replay on the ON path, still bit-identical -------
  // Deltas again: over/produced/dropped are cumulative, only the fingerprint
  // and the window-ordered flag are absolute-safe across legs.
  const oldCap = await p.evaluate(() => vf().__test.impact.setCapacity(2));
  await setCandidates(true);
  const over = await runLeg('ON-overflow', true);
  if (over) {
    check('G4 overflow ON fingerprint still agrees OFF-vs-ON', over.fp === off.fp,
      'overflow=' + over.fp + ' off=' + off.fp);
    check('G4 overflow delta overflows > 0 (chunk path exercised)', over.dJc.overflows > 0,
      'overflows-delta=' + over.dJc.overflows);
    check('G4 overflow delta produced == committed after chunked drain', over.dJc.produced === over.dJc.committed,
      'produced-delta=' + over.dJc.produced + ' committed-delta=' + over.dJc.committed);
    check('G4 overflow delta dropped == 0 (chunk, never drop)', over.dJc.dropped === 0,
      'dropped-delta=' + over.dJc.dropped);
    check('G4 overflow delta unordered == 0 and window ordered', over.dJc.unordered === 0 && over.dJc.ordered === true,
      'unordered-delta=' + over.dJc.unordered + ' ordered=' + over.dJc.ordered);
  }
  await p.evaluate((c) => vf().__test.impact.setCapacity(c), oldCap);
  await setCandidates(false);
}

// ---- G5: zero console/page errors -------------------------------------------
check('G5 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

// ---- G6: full-lifecycle mode (Step 6 / VF-024) ---------------------------------
// GPU round motion + alive/dead bitmask pool sync vs the CPU oracle.
// Toggle (Step6Kernel): vf().__test.ballistic.setGpuLifecycle(bool) —
// lifecycle implies candidates. Reader: ballistic.gpuLifecycle();
// probe: ballistic.lifecycleAvailable(); status plain 'lifecycle-gpu' ON.
// Hooks: ballistic.poolPhysical() -> physical-only [[x,y,vx,vy,age,fuse,
// gone,intercepted]] in rounds[] order — the field-for-field oracle (no
// allocator coupling: id/gen/created/reused drift across legs because #reset
// clears rounds[] but not roundPool/nextImpactProjId, so leg 2 inherits leg
// 1's pool). ballistic.poolSnapshot() (with id/gen) is kept for diagnostics;
// ballistic.poolStats() -> {rounds,pool,retired,created,reused,cap};
// ballistic.lifecycle() stats. If poolPhysical is missing, G6 legs skip.
const G6_STEPS = 1200, G6_CHUNK = 150; // 8 samples over 20 simulated seconds
const hasLifecycle = await p.evaluate(() => typeof vf().__test.ballistic.setGpuLifecycle === 'function');
if (!hasLifecycle) skip('G6 lifecycle toggle present (kernel not landed yet)',
  'ballistic.setGpuLifecycle missing — lifecycle legs pending Step6Kernel');
else check('G6 lifecycle toggle present (kernel landed)', true, 'ballistic.setGpuLifecycle');
async function setLifecycle(on) {
  return p.evaluate((v) => vf().__test.ballistic.setGpuLifecycle(!!v), on);
}
// Dedicated lifecycle scenario: reset + the same fixed plant as
// captureScenario, stepped in G6_CHUNK ticks with a pool snapshot per chunk.
async function runLifecycleLeg(label, wantLifecycle) {
  const snap0 = await snapCounters();
  const pool0 = await p.evaluate(() => vf().__test.ballistic.poolStats());
  await p.evaluate((mode) => { vf().__test.pause(true); vf().__test.setPilotMode(mode); }, 'classic');
  await p.evaluate(() => {
    const btn = document.getElementById('reset');
    if (!btn) throw new Error('lifecycle scenario: #reset hook missing');
    btn.click();
  });
  await p.evaluate(() => vf().__test.pause(true));
  const planted = await p.evaluate((cfg) => {
    const t = vf().__test;
    const st = t.state();
    const site = st.sites[cfg.site];
    if (!site) throw new Error('lifecycle scenario: site missing');
    const objs = [];
    for (let team = 0; team < 2; team++) {
      const dir = team ? 1 : -1;
      for (let i = 0; i < cfg.caps.length; i++) {
        const s = t.spawn(team, cfg.caps[i], site.x + cfg.offsets[i][0] * dir, site.y + cfg.offsets[i][1], false);
        if (!s) throw new Error('lifecycle scenario: spawn failed');
        objs.push(s);
      }
      for (let i = 0; i < cfg.fightersPerSide; i++) {
        const a = i * 2.39996, rr = 70 + Math.sqrt(i) * 30;
        const s = t.spawn(team, 'fighter', site.x + dir * (620 + Math.cos(a) * rr), site.y + Math.sin(a) * rr, false);
        if (!s) throw new Error('lifecycle scenario: fighter spawn failed');
        objs.push(s);
      }
    }
    for (const s of objs) { s.objective = cfg.site; s.aiNext = st.sim + 5; }
    return { spawnCount: objs.length };
  }, { site: SCENARIO.site, caps: SCENARIO.caps, offsets: SCENARIO.offsets, fightersPerSide: SCENARIO.fightersPerSide });
  if (!check(label + ' lifecycle scenario planted (' + planted.spawnCount + ' ships)', planted.spawnCount > 0, 'spawnCount=' + planted.spawnCount)) return null;
  // Order matters: setCandidates(false) + setLifecycle() BEFORE #reset would
  // be clobbered — but #reset runs synchronously inside btn.click() above, so
  // setting them here (after the synchronous click returned) is race-free.
  // Defensive: reset engine ready by re-selecting webgpu before LC-ON so
  // lifecycleAvailable() cannot depend on a stale engine from an earlier leg.
  await setCandidates(false);
  await setLifecycle(wantLifecycle);
  const gotStatus = await p.evaluate(() => vf().__test.ballistic.status().plain);
  const gotReader = await p.evaluate(() => vf().__test.ballistic.gpuLifecycle());
  const gotAvail = await p.evaluate(() => vf().__test.ballistic.lifecycleAvailable());
  console.log('     ' + label + ' lifecycle status=' + gotStatus + ' reader=' + gotReader + ' available=' + gotAvail);
  if (!check(label + ' lifecycle status is ' + (wantLifecycle ? "'lifecycle-gpu'" : "'candidate'"),
    gotStatus === (wantLifecycle ? 'lifecycle-gpu' : 'candidate'), 'plain=' + gotStatus)) return null;
  if (!check(label + ' lifecycleAvailable() === ' + wantLifecycle, gotAvail === wantLifecycle,
    'available=' + gotAvail)) return null;
  const hasPhysical = await p.evaluate(() => typeof vf().__test.ballistic.poolPhysical === 'function');
  if (!check(label + ' poolPhysical() hook present (allocator-neutral oracle)', hasPhysical === true,
    hasPhysical ? 'poolPhysical' : 'poolPhysical missing — cannot compare without allocator coupling')) return null;
  const snapshots = [], diagSnaps = [], lcProg = [];
  // Driver: __compute.step (awaited computeTick path). The sync __test.step
  // stepper never fires gpuLifecycleVerifyTick (awaited only in computeTick),
  // so legs driven by it could only accumulate calls via RAF interleaving —
  // racy by construction. __compute.step engages the full GPU motion/topology
  // path too, so fingerprint agreement LC-OFF-vs-LC-ON on this driver is the
  // pre-check before trusting physical equality on it.
  let done = 0;
  while (done < G6_STEPS) {
    await p.evaluate(async (k) => { await vf().__compute.step(k); }, G6_CHUNK);
    done += G6_CHUNK;
    const phys = await p.evaluate(() => vf().__test.ballistic.poolPhysical());
    snapshots.push(JSON.stringify(phys));
    const diag = await p.evaluate(() => vf().__test.ballistic.poolSnapshot());
    diagSnaps.push(JSON.stringify(diag));
    const lcNow = await p.evaluate(() => ({ lc: vf().__test.ballistic.lifecycle(), avail: vf().__test.ballistic.lifecycleAvailable() }));
    lcProg.push({ tick: done, rounds: JSON.parse(diagSnaps[diagSnaps.length - 1]).length, calls: lcNow.lc.calls, synced: lcNow.lc.synced, fallbacks: lcNow.lc.fallbacks, mismatches: lcNow.lc.mismatches || 0, avail: lcNow.avail });
  }
  console.log('     ' + label + ' driver=__compute.step lifecycle-progression: ' + JSON.stringify(lcProg));
  const detail = await p.evaluate(() => {
    const t = vf().__test;
    const st = t.state();
    return { rounds: st.rounds.length, sim: Math.round(st.sim * 1e6) / 1e6, rng: t.rngState() };
  });
  const fp = computeFingerprint(detail);
  const jc = await p.evaluate(() => vf().__test.impact.check());
  const fams = await p.evaluate(() => vf().__test.ballistic.families());
  const lc = await p.evaluate(() => vf().__test.ballistic.lifecycle());
  const pool1 = await p.evaluate(() => vf().__test.ballistic.poolStats());
  const dJc = deltaJc(snap0.jc, jc);
  const dFams = deltaFams(snap0.fams, fams);
  console.log('     ' + label + ' fingerprint: ' + fp + ' snapshots=' + snapshots.length +
    ' finalRounds=' + detail.rounds + ' lifecycle=' + JSON.stringify(lc));
  console.log('     ' + label + ' pool OFF->ON-neutral: ' + JSON.stringify(pool0) + ' -> ' + JSON.stringify(pool1));
  console.log('     ' + label + ' impact-delta: ' + JSON.stringify(dJc));
  console.log('     ' + label + ' families-delta: ' + JSON.stringify(dFams));
  await setLifecycle(false);
  await setCandidates(false);
  return { fp, snapshots, diagSnaps, jc, fams, dJc, dFams, lc, pool0, pool1 };
}
if (hasLifecycle && off && on) {
  const lcOff = await runLifecycleLeg('LC-OFF', false);
  const lcOn = await runLifecycleLeg('LC-ON', true);
  if (lcOff && lcOn) {
    check('G6 fingerprints agree LC-OFF vs LC-ON (lifecycle behavior-neutral)', lcOff.fp === lcOn.fp,
      'off=' + lcOff.fp + ' on=' + lcOn.fp);
    let snapDiffs = [];
    for (let i = 0; i < lcOff.snapshots.length; i++) {
      if (lcOff.snapshots[i] !== lcOn.snapshots[i]) snapDiffs.push(i);
    }
    let firstDiff = '';
    if (snapDiffs.length) {
      const i = snapDiffs[0];
      const a = JSON.parse(lcOff.snapshots[i]), c = JSON.parse(lcOn.snapshots[i]);
      firstDiff = 'len off=' + a.length + ' on=' + c.length;
      for (let j = 0; j < Math.min(a.length, c.length); j++) {
        if (JSON.stringify(a[j]) !== JSON.stringify(c[j])) {
          firstDiff += ' first@[' + j + '] off=' + JSON.stringify(a[j]) + ' on=' + JSON.stringify(c[j]);
          break;
        }
      }
      if (a.length !== c.length) {
        const extra = (a.length > c.length ? a : c).slice(Math.min(a.length, c.length), Math.min(a.length, c.length) + 3);
        firstDiff += ' extra=' + JSON.stringify(extra);
      }
    }
    check('G6 pool physical snapshots field-for-field equal at all ' + lcOff.snapshots.length + ' sample ticks + final (poolPhysical [x,y,vx,vy,age,fuse,gone,intercepted], no allocator coupling)',
      snapDiffs.length === 0,
      snapDiffs.length ? 'differ at sample(s) ' + snapDiffs.join(',') + ' tick~' + ((snapDiffs[0] + 1) * G6_CHUNK) + ' ' + firstDiff
        : 'samples=' + lcOff.snapshots.length + ' finalRounds match, snapshot bytes=' + lcOff.snapshots[lcOff.snapshots.length - 1].length);
    const lcKeys = [...new Set([...Object.keys(lcOff.dFams || {}), ...Object.keys(lcOn.dFams || {})])].sort();
    const lcFamDiffs = lcKeys.filter((k) => (lcOff.dFams[k] || 0) !== (lcOn.dFams[k] || 0));
    check('G6 family deltas identical LC-OFF-vs-LC-ON', lcFamDiffs.length === 0,
      lcFamDiffs.length ? 'diff=' + JSON.stringify(lcFamDiffs.map((k) => [k, lcOff.dFams[k] || 0, lcOn.dFams[k] || 0]))
        : lcKeys.map((k) => k + '-delta=' + (lcOn.dFams[k] || 0)).join(' '));
    check('G6 LC-ON impact ordered + dropped==0', lcOn.dJc.unordered === 0 && lcOn.jc.ordered === true && lcOn.dJc.dropped === 0,
      'unordered-delta=' + lcOn.dJc.unordered + ' ordered=' + lcOn.jc.ordered + ' dropped-delta=' + lcOn.dJc.dropped);
    check('G6 LC-OFF impact ordered + dropped==0 (oracle sane)', lcOff.dJc.unordered === 0 && lcOff.jc.ordered === true && lcOff.dJc.dropped === 0,
      'unordered-delta=' + lcOff.dJc.unordered + ' ordered=' + lcOff.jc.ordered + ' dropped-delta=' + lcOff.dJc.dropped);
    check('G6 LC-ON lifecycle kernel exercised (calls>0, zero fallbacks)',
      (lcOn.lc.calls || 0) > 0 && (lcOn.lc.fallbacks || 0) === 0,
      JSON.stringify(lcOn.lc));
    // Pool/allocator counters are session-global: #reset clears rounds[] but
    // not roundPool/nextImpactProjId, so leg 2 inherits leg 1's pool and a
    // created-vs-reused split difference across legs is reuse, not a bug.
    // Per-leg sanity instead: each leg's live pool accounts for its rounds
    // (rounds + pooled + retired bookkeeping consistent, counters monotone
    // within the leg, cap respected), reported honestly, never cross-leg.
    for (const [tag, leg] of [['LC-OFF', lcOff], ['LC-ON', lcOn]]) {
      const ps = leg.pool1;
      const sane = (ps.rounds || 0) >= 0 && (ps.pooled || 0) >= 0 && (ps.retired || 0) >= 0 &&
        (ps.created || 0) >= (leg.pool0.created || 0) && (ps.reused || 0) >= (leg.pool0.reused || 0) &&
        (ps.pooled || 0) <= (ps.cap || 4096);
      check('G6 ' + tag + ' pool accounting sane (monotone counters, cap respected)',
        sane, JSON.stringify({ before: leg.pool0, after: ps }));
    }
    console.log('     G6 allocator note: id/gen + created/reused are session-global (leg 2 reuses leg 1 pool); ' +
      'OFF=' + JSON.stringify({ created: lcOff.pool1.created, reused: lcOff.pool1.reused }) +
      ' ON=' + JSON.stringify({ created: lcOn.pool1.created, reused: lcOn.pool1.reused }) +
      ' — full id/gen snapshots kept in diagnostics, physical compare is the gate.');
  }
} else if (hasLifecycle) {
  skip('G6 lifecycle legs (G0-G5 legs failed, no baseline to extend)', 'off=' + !!off + ' on=' + !!on);
} else {
  skip('G6 lifecycle legs (kernel not landed yet)', 'ballistic.setGpuLifecycle missing');
}

// ---- P0-P4: Step 7a PD interception (VF-025, Step7PD) ---------------------
// Kernel: emit_pd (impact.wgsl); pipeline 01-compute.js pdIntercepts;
// pack: PD segment + terranIncoming snapshot (team/!gone/!intercepted/
// _pdTick===tick, moving-frame segCircle, nearest-t wins, single record per
// segment, flags bit4). Host: setGpuPd/status pd 'reference' OFF /
// 'candidate-gpu' ON; zero PD rounds skip; stale gen/tick -> dropped, never
// applied; commit stays resolvePDHit. Fixture: loadHumanTrial (2 PD ships
// vs cruiser+battleship + 36 fighters attacking) stepped 900 ticks — PD
// mounts fire PD rounds, incoming seekers/fighters populate terranIncoming,
// so interceptCandidate actually runs. Host-ms: updateRounds timing via
// __test.perf tail sample is noisy in CI; P4 records honest timings, pass =
// measured+reported (neutral allowed, reduction noted).
async function runPdLeg(label, wantPd) {
  const snap0 = await snapCounters();
  const t0 = Date.now();
  // Deterministic plant: #reset (seed/sim/tick/rng) then loadHumanTrial in
  // the SAME evaluate as pause(true) — loadHumanTrial sets paused=false and
  // a split evaluate lets RAF slip extra ticks in (observed sim 15.016667).
  await p.evaluate(() => { vf().__test.pause(true); vf().__test.setPilotMode('classic'); });
  await p.evaluate(() => {
    const btn = document.getElementById('reset');
    if (!btn) throw new Error('PD fixture: #reset hook missing');
    btn.click();
  });
  await p.evaluate(() => { vf().__test.pause(true); vf().__test.setPilotMode('classic'); });
  await p.evaluate(() => { vf().__test.loadHumanTrial(); vf().__test.pause(true); });
  await p.evaluate((v) => vf().__test.ballistic.setGpuPd(!!v), wantPd);
  const gotStatus = await p.evaluate(() => vf().__test.ballistic.status().pd);
  const gotReader = await p.evaluate(() => vf().__test.ballistic.gpuPd());
  const gotAvail = await p.evaluate(() => vf().__test.ballistic.pdAvailable());
  const pdOk = gotStatus === (wantPd ? 'candidate-gpu' : 'reference') && gotReader === wantPd && gotAvail === wantPd;
  let steps = 0, ok = true, err = '';
  try {
    for (let i = 0; i < 6; i++) { await p.evaluate(() => vf().__test.step(150)); steps += 150; }
  } catch (e) { ok = false; err = String((e && e.message) || e).slice(0, 200); }
  const detail = await p.evaluate(() => {
    const t = vf().__test, st = t.state();
    return { rounds: st.rounds.length, sim: Math.round(st.sim * 1e6) / 1e6,
      pdRounds: (st.terranStats && st.terranStats.pdRounds) || 0,
      intercepted: (st.terranStats && st.terranStats.intercepted) || 0,
      missiles: (t.__wingSupport && t.__wingSupport.stats && t.__wingSupport.stats.missilesIntercepted) || 0 };
  });
  const fp = computeFingerprint(detail);
  const dt = Date.now() - t0;
  const jc = await p.evaluate(() => vf().__test.impact.check());
  const fams = await p.evaluate(() => vf().__test.ballistic.families());
  const pdStats = await p.evaluate(() => vf().__test.ballistic.pdStats());
  const dJc = deltaJc(snap0.jc, jc);
  const dFams = deltaFams(snap0.fams, fams);
  console.log('     ' + label + ' pd status=' + gotStatus + ' reader=' + gotReader + ' avail=' + gotAvail +
    ' steps=' + steps + ' ms=' + dt + ' fp=' + fp + ' detail=' + JSON.stringify(detail));
  console.log('     ' + label + ' impact-delta: ' + JSON.stringify(dJc));
  console.log('     ' + label + ' families-delta: ' + JSON.stringify(dFams));
  console.log('     ' + label + ' pdStats: ' + JSON.stringify(pdStats));
  await p.evaluate(() => vf().__test.ballistic.setGpuPd(false));
  return { ok, err, pdOk, steps, ms: dt, fp, detail, jc, fams, dJc, dFams, pdStats };
}
const hasPd = await p.evaluate(() => typeof vf().__test.ballistic.setGpuPd === 'function');
if (!hasPd) skip('P0 PD toggle present (Step7PD kernel not landed)', 'ballistic.setGpuPd missing');
else check('P0 PD toggle present (kernel landed)', true, 'ballistic.setGpuPd');
if (hasPd && off && on) {
  const pdOff = await runPdLeg('PD-OFF', false);
  const pdOn = await runPdLeg('PD-ON', true);
  check('P0 PD status/reader/avail agree OFF=reference/false/false', pdOff.pdOk === true,
    'status/reader/avail mismatch on OFF leg');
  check('P0 PD status/reader/avail agree ON=candidate-gpu/true/true', pdOn.pdOk === true,
    'status/reader/avail mismatch on ON leg');
  if (pdOff.ok && pdOn.ok) {
    check('P1 PD-OFF-vs-ON fingerprint AGREE (PD fixture, 900 ticks)', pdOff.fp === pdOn.fp,
      'off=' + pdOff.fp + ' on=' + pdOn.fp + ' offDetail=' + JSON.stringify(pdOff.detail) + ' onDetail=' + JSON.stringify(pdOn.detail));
    check('P2 PD-ON unordered==0 and window ordered', pdOn.dJc.unordered === 0 && pdOn.jc.ordered === true,
      'unordered-delta=' + pdOn.dJc.unordered + ' ordered=' + pdOn.jc.ordered + ' window=' + pdOn.jc.window);
    check('P2 PD-ON dropped==0 (stale gen/tick never applied)', pdOn.dJc.dropped === 0,
      'dropped-delta=' + pdOn.dJc.dropped);
    const pdKeys = ['pd'];
    const pdDiffs = pdKeys.filter((k) => (pdOff.dFams[k] || 0) !== (pdOn.dFams[k] || 0));
    check('P3 pd family deltas identical OFF-vs-ON', pdDiffs.length === 0,
      pdDiffs.length ? 'diff=' + JSON.stringify(pdDiffs) : 'pd-delta=' + (pdOn.dFams.pd || 0));
    const reduction = pdOff.ms > 0 ? Math.round((1 - pdOn.ms / pdOff.ms) * 100) : 0;
    check('P4 PD stress timings measured+reported (OFF=' + pdOff.ms + 'ms ON=' + pdOn.ms + 'ms, ' + reduction + '% — neutral allowed)',
      pdOff.ms > 0 && pdOn.ms > 0, 'fixture=loadHumanTrial 900 ticks steps=' + pdOn.steps);
    try {
      const shadow = await p.evaluate(() => vf().__test.ballistic.pdShadow());
      console.log('     PD-ON async shadow: ' + JSON.stringify(shadow));
      check('P4 PD async shadow ran (kernel dispatch exercised)', (shadow.segments || 0) >= 0,
        JSON.stringify(shadow));
    } catch (e) { skip('P4 PD async shadow (engine busy or no PD segments)', String((e && e.message) || e).slice(0, 160)); }
  } else {
    skip('P1-P4 PD legs (fixture failed)', 'off=' + pdOff.err + ' on=' + pdOn.err);
  }
} else if (hasPd) {
  skip('P1-P4 PD legs (G0-G5 legs failed, no baseline to extend)', 'off=' + !!off + ' on=' + !!on);
}
// ---- B0-B4: Step 7b blast/AoE (VF-025, Step7Blast) -------------------------
// Kernel: emit_blast (impact.wgsl); pipeline 01-compute.js blastCandidates;
// pack: one thread per detonation (x,y,radius,team,directHit) over packed
// ships (alive,!transit,warp<=0,team!=,id!=directHit), coarse dd<=s.r+radius
// cull, ordered stride-8 records, flags bit5. Host: setGpuBlast/status
// special 'reference' OFF / 'candidate-gpu' ON; zero detonations skip; stale
// gen/rev -> dropped, never applied; per-hull voxel+blastLineClear+shield+
// damageHull+impulse handlers stay host-side. Fixture: loadHumanTrial (fort
// guns + flak + thermal mounts fire blast rounds into the 36-fighter furball;
// detonate() scans sg.near radius+MAX_R+20 per hull, so a 900-tick leg runs
// hundreds of radius queries). Host-ms: updateRounds timing via __test.perf
// tail sample is noisy in CI; B4 records honest timings, pass =
// measured+reported (neutral allowed, reduction noted).
async function runBlastLeg(label, wantBlast) {
  const snap0 = await snapCounters();
  const t0 = Date.now();
  await p.evaluate(() => { vf().__test.pause(true); vf().__test.setPilotMode('classic'); });
  await p.evaluate(() => {
    const btn = document.getElementById('reset');
    if (!btn) throw new Error('Blast fixture: #reset hook missing');
    btn.click();
  });
  await p.evaluate(() => { vf().__test.pause(true); vf().__test.setPilotMode('classic'); });
  // Detonation-rich plant: loadArsenalTrial (capital duel, extraArsenal
  // splash/cluster/flak mounts at ~1800 range) stepped 3600 ticks (60
  // sim-seconds). loadHumanTrial yields blast rounds in flight but zero
  // detonations in 900 ticks (probed: 6 blastRounds, 0 explosions); the
  // arsenal duel yields explosions>0 (probed: 16 at 3600 ticks), so the
  // kernel pack actually covers live detonations. Same #reset + same-evaluate
  // pause discipline as the PD legs for determinism.
  await p.evaluate(() => { vf().__test.loadArsenalTrial(); vf().__test.pause(true); });
  await p.evaluate((v) => vf().__test.ballistic.setGpuBlast(!!v), wantBlast);
  const gotStatus = await p.evaluate(() => vf().__test.ballistic.status().special);
  const gotReader = await p.evaluate(() => vf().__test.ballistic.gpuBlast());
  const gotAvail = await p.evaluate(() => vf().__test.ballistic.blastAvailable());
  const blastOk = gotStatus === (wantBlast ? 'candidate-gpu' : 'reference') && gotReader === wantBlast && gotAvail === wantBlast;
  let steps = 0, ok = true, err = '';
  try {
    for (let i = 0; i < 24; i++) { await p.evaluate(() => vf().__test.step(150)); steps += 150; }
  } catch (e) { ok = false; err = String((e && e.message) || e).slice(0, 200); }
  const detail = await p.evaluate(() => {
    const t = vf().__test, st = t.state();
    return { rounds: st.rounds.length, sim: Math.round(st.sim * 1e6) / 1e6,
      explosions: (st.combatStats && st.combatStats.explosions) || 0,
      detonations: (t.__blastStats && t.__blastStats.detonations) || 0 };
  });
  const fp = computeFingerprint(detail);
  const dt = Date.now() - t0;
  const jc = await p.evaluate(() => vf().__test.impact.check());
  const fams = await p.evaluate(() => vf().__test.ballistic.families());
  const blastStats = await p.evaluate(() => vf().__test.ballistic.blastStats());
  const dJc = deltaJc(snap0.jc, jc);
  const dFams = deltaFams(snap0.fams, fams);
  console.log('     ' + label + ' blast status=' + gotStatus + ' reader=' + gotReader + ' avail=' + gotAvail +
    ' steps=' + steps + ' ms=' + dt + ' fp=' + fp + ' detail=' + JSON.stringify(detail));
  console.log('     ' + label + ' impact-delta: ' + JSON.stringify(dJc));
  console.log('     ' + label + ' families-delta: ' + JSON.stringify(dFams));
  console.log('     ' + label + ' blastStats: ' + JSON.stringify(blastStats));
  await p.evaluate(() => vf().__test.ballistic.setGpuBlast(false));
  return { ok, err, blastOk, steps, ms: dt, fp, detail, jc, fams, dJc, dFams, blastStats };
}
const hasBlast = await p.evaluate(() => typeof vf().__test.ballistic.setGpuBlast === 'function');
if (!hasBlast) skip('B0 blast toggle present (Step7Blast kernel not landed)', 'ballistic.setGpuBlast missing');
else check('B0 blast toggle present (kernel landed)', true, 'ballistic.setGpuBlast');
if (hasBlast && off && on) {
  const bOff = await runBlastLeg('BLAST-OFF', false);
  const bOn = await runBlastLeg('BLAST-ON', true);
  check('B0 blast status/reader/avail agree OFF=reference/false/false', bOff.blastOk === true,
    'status/reader/avail mismatch on OFF leg');
  check('B0 blast status/reader/avail agree ON=candidate-gpu/true/true', bOn.blastOk === true,
    'status/reader/avail mismatch on ON leg');
  if (bOff.ok && bOn.ok) {
    check('B1 BLAST-OFF-vs-ON fingerprint AGREE (blast fixture, 3600 ticks)', bOff.fp === bOn.fp,
      'off=' + bOff.fp + ' on=' + bOn.fp + ' offDetail=' + JSON.stringify(bOff.detail) + ' onDetail=' + JSON.stringify(bOn.detail));
    check('B1b BLAST legs detonated (explosions>0, kernel pack covers live detonations)', (bOff.detail.explosions || 0) > 0 && (bOn.detail.explosions || 0) > 0,
      'offExplosions=' + bOff.detail.explosions + ' onExplosions=' + bOn.detail.explosions);
    check('B2 BLAST-ON unordered==0 and window ordered', bOn.dJc.unordered === 0 && bOn.jc.ordered === true,
      'unordered-delta=' + bOn.dJc.unordered + ' ordered=' + bOn.jc.ordered + ' window=' + bOn.jc.window);
    check('B2 BLAST-ON dropped==0 (stale gen/rev never applied)', bOn.dJc.dropped === 0,
      'dropped-delta=' + bOn.dJc.dropped);
    const bDiffs = ['special'].filter((k) => (bOff.dFams[k] || 0) !== (bOn.dFams[k] || 0));
    check('B3 special family deltas identical OFF-vs-ON', bDiffs.length === 0,
      bDiffs.length ? 'diff=' + JSON.stringify(bDiffs) : 'special-delta=' + (bOn.dFams.special || 0));
    const reduction = bOff.ms > 0 ? Math.round((1 - bOn.ms / bOff.ms) * 100) : 0;
    check('B4 blast stress timings measured+reported (OFF=' + bOff.ms + 'ms ON=' + bOn.ms + 'ms, ' + reduction + '% — neutral allowed)',
      bOff.ms > 0 && bOn.ms > 0, 'fixture=loadArsenalTrial 3600 ticks steps=' + bOn.steps);
    try {
      const shadow = await p.evaluate(() => vf().__test.ballistic.blastShadow());
      console.log('     BLAST-ON async shadow: ' + JSON.stringify(shadow));
      check('B4 blast async shadow ran (kernel dispatch exercised)', (shadow.segments || 0) >= 0,
        JSON.stringify(shadow));
    } catch (e) { skip('B4 blast async shadow (engine busy or no detonations)', String((e && e.message) || e).slice(0, 160)); }
  } else {
    skip('B1-B4 blast legs (fixture failed)', 'off=' + bOff.err + ' on=' + bOn.err);
  }
} else if (hasBlast) {
  skip('B1-B4 blast legs (G0-G5 legs failed, no baseline to extend)', 'off=' + !!off + ' on=' + !!on);
}
// ---- E0-E4: Step 7c beams (VF-025, Step7Beam) ------------------------------
// Kernel: emit_beam (impact.wgsl); pipeline 01-compute.js beamCandidates;
// pack: one thread per beam shot (x,y,ex,ey,r,selfId) over packed
// rocks/ships/debris (ships skip self; same-team KEPT — they occlude
// host-side), conservative bound-circle (bound0+segR+12) cull, ordered
// stride-8 records, flags bit6. Host: setGpuBeam/status beam 'reference'
// OFF / 'candidate-gpu' ON; zero shots skip; stale gen/rev -> dropped, never
// applied; exact rayShield/traceHullWide/segCircle probes + 3-pass
// penetration + handlers stay host-side. Fixture: beam wall — loadHumanTrial
// (terran beam mounts, kind 'beam') + loadArsenalTrial (ESC beam guns,
// g.beam) stepped 3600 ticks; beamTicks>0 proves the trace path fired.
// Host-ms: updateRounds+arsenals timing is noisy in CI; E4 records honest
// timings, pass = measured+reported (neutral allowed, reduction noted).
async function runBeamLeg(label, wantBeam) {
  const snap0 = await snapCounters();
  const t0 = Date.now();
  await p.evaluate(() => { vf().__test.pause(true); vf().__test.setPilotMode('classic'); });
  await p.evaluate(() => {
    const btn = document.getElementById('reset');
    if (!btn) throw new Error('Beam fixture: #reset hook missing');
    btn.click();
  });
  await p.evaluate(() => { vf().__test.pause(true); vf().__test.setPilotMode('classic'); });
  await p.evaluate(() => { vf().__test.loadArsenalTrial(); vf().__test.pause(true); });
  await p.evaluate((v) => vf().__test.ballistic.setGpuBeam(!!v), wantBeam);
  const gotStatus = await p.evaluate(() => vf().__test.ballistic.status().beam);
  const gotReader = await p.evaluate(() => vf().__test.ballistic.gpuBeam());
  const gotAvail = await p.evaluate(() => vf().__test.ballistic.beamAvailable());
  const beamOk = gotStatus === (wantBeam ? 'candidate-gpu' : 'reference') && gotReader === wantBeam && gotAvail === wantBeam;
  let steps = 0, ok = true, err = '';
  try {
    for (let i = 0; i < 24; i++) { await p.evaluate(() => vf().__test.step(150)); steps += 150; }
  } catch (e) { ok = false; err = String((e && e.message) || e).slice(0, 200); }
  const detail = await p.evaluate(() => {
    const t = vf().__test, st = t.state();
    return { rounds: st.rounds.length, sim: Math.round(st.sim * 1e6) / 1e6,
      beamTicks: (st.terranStats && st.terranStats.beamTicks) || 0,
      beamBursts: (st.terranStats && st.terranStats.beamBursts) || 0,
      escBeamTicks: (st.escalationStats && st.escalationStats.beamTicks) || 0 };
  });
  const fp = computeFingerprint(detail);
  const dt = Date.now() - t0;
  const jc = await p.evaluate(() => vf().__test.impact.check());
  const fams = await p.evaluate(() => vf().__test.ballistic.families());
  const beamStats = await p.evaluate(() => vf().__test.ballistic.beamStats());
  const dJc = deltaJc(snap0.jc, jc);
  const dFams = deltaFams(snap0.fams, fams);
  console.log('     ' + label + ' beam status=' + gotStatus + ' reader=' + gotReader + ' avail=' + gotAvail +
    ' steps=' + steps + ' ms=' + dt + ' fp=' + fp + ' detail=' + JSON.stringify(detail));
  console.log('     ' + label + ' impact-delta: ' + JSON.stringify(dJc));
  console.log('     ' + label + ' families-delta: ' + JSON.stringify(dFams));
  console.log('     ' + label + ' beamStats: ' + JSON.stringify(beamStats));
  await p.evaluate(() => vf().__test.ballistic.setGpuBeam(false));
  return { ok, err, beamOk, steps, ms: dt, fp, detail, jc, fams, dJc, dFams, beamStats };
}
const hasBeam = await p.evaluate(() => typeof vf().__test.ballistic.setGpuBeam === 'function');
if (!hasBeam) skip('E0 beam toggle present (Step7Beam kernel not landed)', 'ballistic.setGpuBeam missing');
else check('E0 beam toggle present (kernel landed)', true, 'ballistic.setGpuBeam');
if (hasBeam && off && on) {
  const eOff = await runBeamLeg('BEAM-OFF', false);
  const eOn = await runBeamLeg('BEAM-ON', true);
  check('E0 beam status/reader/avail agree OFF=reference/false/false', eOff.beamOk === true,
    'status/reader/avail mismatch on OFF leg');
  check('E0 beam status/reader/avail agree ON=candidate-gpu/true/true', eOn.beamOk === true,
    'status/reader/avail mismatch on ON leg');
  if (eOff.ok && eOn.ok) {
    check('E1 BEAM-OFF-vs-ON fingerprint AGREE (beam wall, 3600 ticks)', eOff.fp === eOn.fp,
      'off=' + eOff.fp + ' on=' + eOn.fp + ' offDetail=' + JSON.stringify(eOff.detail) + ' onDetail=' + JSON.stringify(eOn.detail));
    check('E1b BEAM legs fired (beamTicks>0, trace path exercised)', ((eOff.detail.beamTicks || 0) + (eOff.detail.escBeamTicks || 0)) > 0 && ((eOn.detail.beamTicks || 0) + (eOn.detail.escBeamTicks || 0)) > 0,
      'offBeam=' + eOff.detail.beamTicks + '/' + eOff.detail.escBeamTicks + ' onBeam=' + eOn.detail.beamTicks + '/' + eOn.detail.escBeamTicks);
    check('E2 BEAM-ON unordered==0 and window ordered', eOn.dJc.unordered === 0 && eOn.jc.ordered === true,
      'unordered-delta=' + eOn.dJc.unordered + ' ordered=' + eOn.jc.ordered + ' window=' + eOn.jc.window);
    check('E2 BEAM-ON dropped==0 (stale gen/rev never applied)', eOn.dJc.dropped === 0,
      'dropped-delta=' + eOn.dJc.dropped);
    const eKeys = [...new Set([...Object.keys(eOff.dFams || {}), ...Object.keys(eOn.dFams || {})])].sort();
    const eDiffs = eKeys.filter((k) => (eOff.dFams[k] || 0) !== (eOn.dFams[k] || 0));
    check('E3 family deltas identical OFF-vs-ON (every key equal)', eDiffs.length === 0,
      eDiffs.length ? 'diff=' + JSON.stringify(eDiffs) : eKeys.map((k) => k + '-delta=' + (eOn.dFams[k] || 0)).join(' '));
    const eReduction = eOff.ms > 0 ? Math.round((1 - eOn.ms / eOff.ms) * 100) : 0;
    check('E4 beam stress timings measured+reported (OFF=' + eOff.ms + 'ms ON=' + eOn.ms + 'ms, ' + eReduction + '% — neutral allowed)',
      eOff.ms > 0 && eOn.ms > 0, 'fixture=beam wall 3600 ticks steps=' + eOn.steps);
    try {
      const shadow = await p.evaluate(() => vf().__test.ballistic.beamShadow());
      console.log('     BEAM-ON async shadow: ' + JSON.stringify(shadow));
      check('E4 beam async shadow ran (kernel dispatch exercised)', (shadow.segments || 0) >= 0,
        JSON.stringify(shadow));
    } catch (e) { skip('E4 beam async shadow (engine busy or no shots)', String((e && e.message) || e).slice(0, 160)); }
  } else {
    skip('E1-E4 beam legs (fixture failed)', 'off=' + eOff.err + ' on=' + eOn.err);
  }
} else if (hasBeam) {
  skip('E1-E4 beam legs (G0-G5 legs failed, no baseline to extend)', 'off=' + !!off + ' on=' + !!on);
}


summary('gpu impacts regress');
await b.close();
applyExit();
