// regress_rounds.mjs — VF-007 projectile / rounds regression suite (harness.mjs based).
//
// Checks (run before AND after the VF-007 stable-projectile-compaction change to
// modular/js/03-main.js; C1/C2 are behavior checks, C3 pins the golden reference):
//
//   C1 invariants — forced CPU mode; deterministic mirrored battle (3 capitals +
//      6 fighters per side) plus the live campaign; 2400 fixed 1/60 ticks driven in
//      300-tick chunks via __test.step; asserts all ship/projectile positions finite,
//      zero visual overlap pairs, zero console/page errors, and rounds.length > 0
//      sampled mid-run.
//   C2 activity counters — after the fight: penetrations > 0 and fragments fired
//      (spall > 0), plus pins that ricochets and seeker launches ARE zero under the
//      shipped rule set, because the arsenal refit and blaster fighters make those
//      two paths unreachable by default. Those subsystems are covered by C4/C5.
//   C3 golden compare — the SAME deterministic scenario as tools/golden_rounds.mjs,
//      compared against tools/golden/rounds_cpu.json when present. SKIPs with capture
//      instructions when the golden has not been produced yet (the orchestrator
//      captures it first):
//        node tools/golden_rounds.mjs --capture tools/golden/rounds_cpu.json
//   C4 seeker coverage — re-runs the battle with fighter blasters off (the v3 default
//      gives blaster fighters no interceptor) and pins tools/golden/rounds_seekers.json
//      plus a coverage floor: seekers must actually launch and land.
//   C5 ricochet coverage — re-runs the battle with the armament refit off (only an
//      un-refitted 'cannon' mount can still skip off armor) and pins
//      tools/golden/rounds_ricochet.json plus a coverage floor: ricochets > 0.
//
// Run: node tools/regress_rounds.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL, default
//    http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
// SwiftShader-flagged runs are labeled software, never hardware GPU.
//
// The scenario is imported from tools/golden_rounds.mjs (canonical copy) so the suite
// and the golden capture can never drift apart.
import fs from 'node:fs';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';
import { captureScenario, computeFingerprint, printDetailDiff, coverageFailures, VARIANTS, SCENARIO } from './golden_rounds.mjs';

// This gate pins the pre-rigid save/projectile contract.
const legacyURL=new URL(resolveBaseUrl());legacyURL.searchParams.set('legacy','1');
const BASE=legacyURL.href;
const referenceArg=process.argv.find(arg=>arg.startsWith('--reference='));
const REFERENCE_PATH=referenceArg?referenceArg.slice('--reference='.length):new URL('./golden/rounds_cpu.json',import.meta.url);
const REFERENCE_LABEL=referenceArg?'accepted baseline on this runner':'tools/golden/rounds_cpu.json';
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('rounds regress (forced CPU)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// Forced CPU mode — this suite has no GPU path.
let backend = null, cpuOk = false, selErr = '';
try {
  backend = await selectComputeBackend(p, 'cpu');
  cpuOk = !!(backend && backend.compute && backend.compute.active === 'cpu');
} catch (e) { selErr = String((e && e.message) || e).slice(0, 200); }
logBackendStatus(backend, await probeAdapter(p), swiftShader);
if (!check('C1 compute backend is cpu (forced CPU mode)', cpuOk,
  'actual=' + ((backend && backend.compute && backend.compute.active) || 'unknown') + (selErr ? ' — ' + selErr : ''))) {
  summary('rounds regress');
  await b.close();
  applyExit();
  process.exit();
}

// ---- C1: invariants over the heavy deterministic battle ---------------------
let run = null, scenarioErr = '';
try {
  run = await captureScenario(p, errors);
} catch (e) { scenarioErr = String((e && e.message) || e).slice(0, 300); }
check('C1 deterministic scenario ran (reset, mirrored battle, ' + SCENARIO.steps + ' ticks in ' + SCENARIO.chunk + '-tick chunks)',
  !!run, scenarioErr);
if (run) {
  const iv = run.invariants || {};
  check('C1 18 units planted (3 capitals + ' + SCENARIO.fightersPerSide + ' fighters per side)',
    run.planted.spawnCount === 18, JSON.stringify(run.planted.ids));
  check('C1 rounds.length > 0 mid-run (live ordnance sampled)',
    run.maxRounds > 0, 'maxRounds=' + run.maxRounds + ' zeroSamples=' + run.zeroSamples + '/' + run.samples.length);
  check('C1 all ship + projectile positions finite', iv.finite === true, JSON.stringify(iv).slice(0, 220));
  check('C1 zero visual overlap pairs', iv.visualOverlapPairs === 0, 'pairs=' + iv.visualOverlapPairs);
  check('C1 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

  // ---- C2: activity counters after the fight --------------------------------
  const c = run.detail.combat || {};
  // The shipped rule set cannot ricochet: the arsenal refit re-arms every cannon
  // mount as burstCannon and refit-built weapons carry ricochet:false. That is
  // pinned here so a future loadout that re-enables it is noticed, and the
  // mechanic itself is covered by the C5 un-refitted variant.
  check('C2 ricochets are zero under the refit (coverage lives in C5)', c.ricochets === 0,
    'ricochets=' + c.ricochets + ' combat=' + JSON.stringify(c));
  check('C2 penetrations > 0 (combatStats.penetrations)', c.penetrations > 0, 'penetrations=' + c.penetrations);
  check('C2 fragments fired (combatStats.spall > 0)', c.spall > 0, 'spall=' + c.spall + ' chips=' + run.detail.chips);
  // Guided seekers need a non-blaster fighter, so the default scenario is pinned at
  // zero launches and C4 owns that subsystem.
  check('C2 seeker launches are zero under blaster fighters (coverage lives in C4)',
    run.detail.wing.seekerLaunches === 0, 'seekerLaunches=' + run.detail.wing.seekerLaunches);

  // ---- C3: golden fingerprint compare ---------------------------------------
  let goldenText = null;
  try { goldenText = fs.readFileSync(REFERENCE_PATH, 'utf8'); }
  catch { goldenText = null; }
  if (!goldenText || !goldenText.trim()) {
    (referenceArg?check:skip)('C3 fingerprint vs '+REFERENCE_LABEL, ...(referenceArg?[false]:[]),
      'golden not captured yet — the orchestrator captures it first: node tools/golden_rounds.mjs > tools/golden/rounds_cpu.json');
  } else {
    let golden = null;
    try { golden = JSON.parse(goldenText.trim().split(/\r?\n/).filter(Boolean).pop()); }
    catch { golden = null; }
    if (!golden || typeof golden.fingerprint !== 'string') {
      check('C3 fingerprint vs tools/golden/rounds_cpu.json', false,
        'file present but unreadable (expected the JSON line this script pair emits)');
    } else {
      const fp = computeFingerprint(run.detail);
      const ok = check('C3 fingerprint matches '+REFERENCE_LABEL, fp === golden.fingerprint,
        'actual=' + fp + ' expected=' + golden.fingerprint);
      if (!ok && golden.detail) printDetailDiff('golden', golden.detail, 'current', run.detail);
      console.log('     fingerprint: ' + fp);
    }
  }
}

// ---- C4/C5: subsystems the shipped rule set switches off ---------------------
// The default scenario structurally cannot reach guided seekers (blaster fighters
// carry no interceptor — tools/regress_fighter_blasters.mjs asserts that) or armor
// ricochets (the arsenal refit re-arms cannons with ricochet:false). Both are still
// reachable through their documented toggles, so each gets its own rule-set variant
// and its own pinned golden rather than a comfortable zero in the default fingerprint.
for (const [id, name] of [['C4', 'seekers'], ['C5', 'ricochet']]) {
  const variant = VARIANTS[name];
  const goldenFile = variant.golden.split('/').pop();
  const errorsBefore = errors.length;
  let vrun = null, verr = '';
  try { vrun = await captureScenario(p, errors, { variant: name }); }
  catch (e) { verr = String((e && e.message) || e).slice(0, 300); }
  check(id + ' ' + variant.label + ' scenario ran (' + SCENARIO.steps + ' ticks)', !!vrun, verr);
  if (!vrun) continue;
  check(id + ' zero console/page errors during the variant run', errors.length === errorsBefore,
    errors.slice(errorsBefore, errorsBefore + 2).join(' | '));
  // The whole point of the variant: if its counters fall to zero again, say so
  // loudly instead of shipping a fingerprint that pins "nothing happened".
  const uncovered = coverageFailures(name, vrun.detail);
  check(id + ' scenario still exercises its subsystem', uncovered.length === 0, uncovered.join(' | '));
  let vgolden = null;
  try {
    vgolden = JSON.parse(fs.readFileSync(new URL('./golden/' + goldenFile, import.meta.url), 'utf8')
      .trim().split(/\r?\n/).filter(Boolean).pop());
  } catch { vgolden = null; }
  if (!vgolden || typeof vgolden.fingerprint !== 'string') {
    skip(id + ' fingerprint matches tools/golden/' + goldenFile,
      'golden not captured yet — node tools/golden_rounds.mjs --variant ' + name
      + ' --capture tools/golden/' + goldenFile);
  } else {
    const fp = computeFingerprint(vrun.detail);
    const ok = check(id + ' fingerprint matches tools/golden/' + goldenFile, fp === vgolden.fingerprint,
      'actual=' + fp + ' expected=' + vgolden.fingerprint);
    if (!ok) printDetailDiff('golden', vgolden.detail, 'current', vrun.detail);
    console.log('     ' + name + ' fingerprint: ' + fp
      + ' seekerLaunches=' + vrun.detail.wing.seekerLaunches + ' ricochets=' + vrun.detail.combat.ricochets);
  }
}

summary('rounds regress');
await b.close();
applyExit();
