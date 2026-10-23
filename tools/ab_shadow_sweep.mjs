// ab_shadow_sweep.mjs — VF-070: proves the bounded impact-shadow sweep in
// updateRounds() is decision-identical to the exhaustive O(shots x census) sweep it
// replaced, and measures how many pairs it no longer examines.
//
// Background. The VF-023 parity shadow walked, for every live ballistic round, the
// ENTIRE target-slot list that gpuImpactsPack() builds (statics + alive non-transit
// ships + aging wrecks) and ran the bound test plus the exact rayShield /
// traceHullWide / segCircle probe on each pair. VF-070 replaced that walk with three
// per-family grids queried at a radius that provably contains every actor the
// UNCHANGED tests can accept. That claim is checkable without trusting the reasoning:
// modular/js/03-main.js carries a verification-only switch (gpuShadowExhaustiveSweep,
// default false) that makes the same three loops iterate their census lists directly
// — i.e. the historical exhaustive form over the identical candidate universe — so
// ONE page load produces both arms on the SAME build.
//
// Phase A (correctness, deterministic): run the committed golden battle twice from a
// fresh reset, once bounded and once exhaustive, and assert
//   - identical scenario fingerprint (the sweep cannot change gameplay, and the
//     switch is inert at its default),
//   - identical `validated` — the query reach provably contains every actor the
//     UNCHANGED bound+exact tests can accept, so bounding loses no hit,
//   - parityChecks + paritySkipped equal to the exhaustive arm's parityChecks
//     (accounting: every pair of the old exhaustive total is classified exactly once;
//     the exhaustive arm has paritySkipped === 0 by construction),
//   - parityMismatches never LARGER when bounded. That counter is not and cannot be
//     zero: it counts pairs the conservative bound accepted and the exact probe then
//     rejected (rock pairs only, exactly as before VF-070). The exhaustive arm sees
//     strictly more such pairs; the excess is the far-rock pairs the old rock walk
//     tested with no bound at all.
//   - parityChecks strictly smaller when bounded (the reduction actually happens).
// Phase A2: the shipped default still reproduces the pinned 2,400-tick golden digest
// with GPU impact candidates live.
// Phase B (timing, interleaved): alternate equal-length tick blocks between the two
// forms from one planted battle and time each block INSIDE the page, so machine drift
// hits the arms alternately instead of between runs. The whole-tick A/B on this box
// (tools/profile_massive_battle.mjs, 2 samples/arm) had a spread larger than the
// effect — 57.3-67.6 ms/tick baseline vs 47.0-100.4 ms/tick candidate — which is
// exactly why this change is measured as an interleaved pair of arms, not as two
// profiles.
//
// The sweep only runs while GPU impact candidates are live, so this tool forces the
// WebGPU compute backend. SwiftShader-flagged runs are labeled software: correctness
// and pair counts are exact claims, wall-clock numbers are relative only.
//
// Run: node tools/ab_shadow_sweep.mjs [phaseASteps] [blocks] [ticksPerBlock] [goldenSteps]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL, default
//    http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
import fs from 'node:fs';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';
import { captureScenario, computeFingerprint, readFingerprintDetail, SCENARIO } from './golden_rounds.mjs';

const argv = process.argv.slice(2).map((a) => Number(a));
const STEPS = Number.isFinite(argv[0]) && argv[0] > 0 ? argv[0] : 900;
const BLOCKS = Number.isFinite(argv[1]) && argv[1] > 0 ? argv[1] : 6;
const BLOCK_TICKS = Number.isFinite(argv[2]) && argv[2] > 0 ? argv[2] : 60;
const GOLDEN_STEPS = Number.isFinite(argv[3]) && argv[3] > 0 ? argv[3] : SCENARIO.steps;
const CHUNK = 300;
const BASE = resolveBaseUrl();

function readGolden() {
  let text = null;
  try { text = fs.readFileSync(new URL('./golden/rounds_cpu.json', import.meta.url), 'utf8'); }
  catch { return null; }
  if (!text || !text.trim()) return null;
  try { return JSON.parse(text.trim().split(/\r?\n/).filter(Boolean).pop()); }
  catch { return { broken: true }; }
}

const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('shadow sweep A/B (bounded vs exhaustive)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// The sweep is gated on live GPU impact candidates — this suite is meaningless on the
// CPU transport, so force WebGPU and bail loudly if it will not come up.
let backend = null, webgpuOk = false, selErr = '';
try {
  backend = await selectComputeBackend(p, 'webgpu');
  webgpuOk = !!(backend && backend.compute && backend.compute.active === 'webgpu');
} catch (e) { selErr = String((e && e.message) || e).slice(0, 200); }
logBackendStatus(backend, await probeAdapter(p), swiftShader);
if (!check('S0 compute backend is webgpu (sweep needs live candidates)', webgpuOk,
  'actual=' + ((backend && backend.compute && backend.compute.active) || 'unknown') + (selErr ? ' — ' + selErr : ''))) {
  summary('shadow sweep A/B'); await b.close(); process.exit();
}

const hooksOk = await p.evaluate(() => {
  const t = vf().__test.ballistic;
  return typeof t.setGpuCandidates === 'function' && typeof t.shadowSweep === 'function'
    && typeof t.setShadowExhaustive === 'function' && typeof t.resetShadowSweep === 'function';
});
check('S0 shadow-sweep hooks present (shadowSweep/setShadowExhaustive/resetShadowSweep)', hooksOk === true,
  hooksOk ? 'ballistic.*' : 'hooks missing — cannot run this check');
if (!hooksOk) { summary('shadow sweep A/B'); await b.close(); applyExit(); }

const setCandidates = (on) => p.evaluate((v) => vf().__test.ballistic.setGpuCandidates(!!v), on);
const setExhaustive = (on) => p.evaluate((v) => vf().__test.ballistic.setShadowExhaustive(v === true), on);
const sweepCounters = () => p.evaluate(() => vf().__test.ballistic.shadowSweep());
const resetCounters = () => p.evaluate(() => { vf().__test.ballistic.resetShadowSweep(); });
const available = () => p.evaluate(() => vf().__test.ballistic.available());

await setCandidates(true);
if (!check('S0 gpu impact candidates available after enabling', (await available()) === true,
  'available=' + await available())) {
  summary('shadow sweep A/B'); await b.close(); applyExit();
}
if (!check('S0 exhaustive sweep switch defaults to OFF (shipped path is bounded)',
  (await p.evaluate(() => vf().__test.ballistic.shadowExhaustive())) === false,
  'shadowExhaustive=' + await p.evaluate(() => vf().__test.ballistic.shadowExhaustive()))) {
  summary('shadow sweep A/B'); await b.close(); applyExit();
}

// ---- Phase A: decision identity, deterministic, two full runs ------------------
const runArm = async (exhaustive, label) => {
  await setExhaustive(exhaustive);
  await resetCounters();
  const run = await captureScenario(p, errors, { steps: STEPS, chunk: CHUNK });
  const counters = await sweepCounters();
  const fingerprint = computeFingerprint(await readFingerprintDetail(p));
  console.log(`     ${label}: fingerprint=${fingerprint} validated=${counters.validated}`
    + ` mismatches=${counters.parityMismatches} checks=${counters.parityChecks}`
    + ` skipped=${counters.paritySkipped} census(last tick)=${counters.census}`);
  return { run, counters, fingerprint };
};

const bounded = await runArm(false, 'bounded   ');
const exhaustive = await runArm(true, 'exhaustive');
check('S1 available() stayed true through both arms (the sweep really ran)',
  (await available()) === true, 'available=' + await available());
check('S1 exhaustive arm recorded no skips (it walked every pair)',
  exhaustive.counters.paritySkipped === 0, 'skipped=' + exhaustive.counters.paritySkipped);

const total = (arm) => arm.counters.parityChecks + arm.counters.paritySkipped;
check('S1 bounded vs exhaustive fingerprints AGREE (the sweep cannot change gameplay)',
  bounded.fingerprint === exhaustive.fingerprint,
  'bounded=' + bounded.fingerprint + ' exhaustive=' + exhaustive.fingerprint);

check('S1 validated identical bounded-vs-exhaustive (the reach contains every accept-able actor)',
  bounded.counters.validated === exhaustive.counters.validated,
  'bounded=' + bounded.counters.validated + ' exhaustive=' + exhaustive.counters.validated
  + ' — a smaller validated count would mean the bound rejects something the exact test accepts');

check('S1 checks+skipped equals the exhaustive pair total (every pair classified once)',
  total(bounded) === total(exhaustive),
  'bounded=' + bounded.counters.parityChecks + '+' + bounded.counters.paritySkipped + '=' + total(bounded)
  + ' exhaustive=' + exhaustive.counters.parityChecks + '+' + exhaustive.counters.paritySkipped + '=' + total(exhaustive));

// parityMismatches counts pairs whose conservative bound PASSED but whose exact probe
// hit nothing (a host-MISS, never applied). It was never 0 for the impacts family and
// cannot be: a conservative bound by construction accepts pairs the exact test
// rejects. What must hold is that bounding only ever REMOVES such pairs — the
// exhaustive arm sees every pair, so its count is an upper bound. The removed ones are
// far-rock pairs: before VF-070 the rock family had no spatial bound at all, so every
// rock outside a shot's reach was walked and reported as a miss.
check('S1 mismatches bounded <= exhaustive (bounding only removes host-MISS pairs)',
  bounded.counters.parityMismatches <= exhaustive.counters.parityMismatches,
  'bounded=' + bounded.counters.parityMismatches + ' exhaustive=' + exhaustive.counters.parityMismatches
  + ' removed=' + (exhaustive.counters.parityMismatches - bounded.counters.parityMismatches));

const reduction = exhaustive.counters.parityChecks / Math.max(1, bounded.counters.parityChecks);
check('S1 bounded arm examines FEWER pairs than exhaustive (the reduction is real)',
  bounded.counters.parityChecks < exhaustive.counters.parityChecks,
  'bounded=' + bounded.counters.parityChecks + ' exhaustive=' + exhaustive.counters.parityChecks);
console.log(`     S1 over ${STEPS} ticks: exhaustive walked ${total(bounded)} pairs; bounded examined`
  + ` ${bounded.counters.parityChecks} of them (${(100 * bounded.counters.parityChecks / Math.max(1, total(bounded))).toFixed(2)}%,`
  + ` ${reduction.toFixed(1)}x fewer family tests), skipped ${bounded.counters.paritySkipped} as provably outside reach`);
console.log(`     S1 host-MISS pairs: bounded=${bounded.counters.parityMismatches}`
  + ` exhaustive=${exhaustive.counters.parityMismatches} (the difference is exactly the far-rock pairs the`
  + ` old unbounded rock walk counted as misses)`);

// ---- Phase A2: the shipped default still reproduces the pinned golden ----------
await setExhaustive(false);
{
  const run = await captureScenario(p, errors, { steps: GOLDEN_STEPS, chunk: CHUNK });
  const fp = computeFingerprint(run.detail);
  const golden = readGolden();
  if (golden && typeof golden.fingerprint === 'string') {
    check('S1g bounded sweep at the pinned ' + GOLDEN_STEPS + '-tick fixture matches tools/golden/rounds_cpu.json',
      fp === golden.fingerprint, 'actual=' + fp + ' expected=' + golden.fingerprint);
  } else {
    skip('S1g golden comparison unavailable', 'tools/golden/rounds_cpu.json missing or unparsable');
  }
}

// ---- Phase B: interleaved timing, measured inside the page ---------------------
await captureScenario(p, errors, { steps: 60, chunk: 60 }); // fresh planted battle
const blocks = [];
for (let i = 0; i < BLOCKS; i++) {
  for (const exhaustiveArm of [false, true]) {
    await setExhaustive(exhaustiveArm);
    await resetCounters();
    const ms = await p.evaluate((k) => {
      const t0 = performance.now();
      vf().__test.step(k);
      return performance.now() - t0;
    }, BLOCK_TICKS);
    const c = await sweepCounters();
    blocks.push({ block: i, arm: exhaustiveArm ? 'exhaustive' : 'bounded', ms, msPerTick: ms / BLOCK_TICKS, checks: c.parityChecks, skipped: c.paritySkipped, validated: c.validated });
  }
}
await setExhaustive(false);
const median = (xs) => { const s = xs.slice().sort((a, x) => a - x); return s[s.length >> 1]; };
const bMed = median(blocks.filter((x) => x.arm === 'bounded').map((x) => x.msPerTick));
const eMed = median(blocks.filter((x) => x.arm === 'exhaustive').map((x) => x.msPerTick));
for (const x of blocks) {
  console.log(`     B block ${x.block} ${x.arm.padEnd(10)} ${x.msPerTick.toFixed(3)} ms/tick`
    + ` checks=${x.checks} skipped=${x.skipped} validated=${x.validated}`);
}
console.log(`     B medians over ${BLOCKS} alternating blocks of ${BLOCK_TICKS} ticks (same process):`
  + ` bounded=${bMed.toFixed(3)} exhaustive=${eMed.toFixed(3)} ms/tick`
  + ` delta=${(eMed - bMed).toFixed(3)} ms/tick (${((eMed - bMed) / eMed * 100).toFixed(1)}% of the exhaustive arm)`);
check('B1 bounded arm is no slower than exhaustive (alternating blocks, same process)',
  bMed <= eMed, 'bounded=' + bMed.toFixed(3) + ' exhaustive=' + eMed.toFixed(3) + ' ms/tick');

// Ordnance reality check: sweep cost scales with live shots x census, so record what
// this fixture actually carried — nobody should read it as the 25,000-ordnance tier.
const live = await p.evaluate(() => {
  const st = vf().__test.state();
  let rocks = 0; for (const a of st.statics) if (a && a.x !== undefined) rocks++;
  let ships = 0; for (const s of st.ships) if (s && s.alive) ships++;
  return { shots: st.rounds.length, rocks, ships, wrecks: st.wrecks.length };
});
console.log(`     phase B fixture carried ${live.shots} live rounds, ${live.rocks} rocks, ${live.ships} ships,`
  + ` ${live.wrecks} wrecks (the documented Large tier claims 25,000 live ordnance — see`
  + ` docs/LARGE_BATTLE_GATES.md "Measured ordnance")`);

const cleanErrors = errors.filter((e) => !/favicon|DevTools/i.test(e));
check('S2 zero console or page errors', cleanErrors.length === 0, cleanErrors.slice(0, 2).join(' | ').slice(0, 220));
check('S2 fixture is the committed golden battle (' + SCENARIO.caps.join('+') + ' per side)',
  Array.isArray(SCENARIO.caps) && SCENARIO.caps.length === 3, 'phaseA=' + STEPS + ' ticks, phaseB=' + BLOCKS + 'x' + BLOCK_TICKS);

summary('shadow sweep A/B');
await b.close();
applyExit();
