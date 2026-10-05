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
//   C2 activity counters — after the fight: combatStats.ricochets > 0,
//      combatStats.penetrations > 0, fragments fired (combatStats.spall > 0).
//   C3 golden compare — the SAME deterministic scenario as tools/golden_rounds.mjs,
//      compared against tools/golden/rounds_cpu.json when present. SKIPs with capture
//      instructions when the golden has not been produced yet (the orchestrator
//      captures it first):
//        node tools/golden_rounds.mjs > tools/golden/rounds_cpu.json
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
import { captureScenario, computeFingerprint, printDetailDiff, SCENARIO } from './golden_rounds.mjs';

const BASE = resolveBaseUrl();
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
  check('C2 ricochets > 0 (combatStats.ricochets)', c.ricochets > 0, 'combat=' + JSON.stringify(c));
  check('C2 penetrations > 0 (combatStats.penetrations)', c.penetrations > 0, 'penetrations=' + c.penetrations);
  check('C2 fragments fired (combatStats.spall > 0)', c.spall > 0, 'spall=' + c.spall + ' chips=' + run.detail.chips);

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

summary('rounds regress');
await b.close();
applyExit();
