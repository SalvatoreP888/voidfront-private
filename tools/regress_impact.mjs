// regress_impact.mjs — VF-023..026 ordered impact + ballistic candidate +
// weapon families + topology/damage-bake regression suite (harness.mjs based).
//
// Checks (forced CPU mode; additive observe-only protocol over the reference):
//
//   I1 golden — the SAME deterministic scenario as tools/golden_rounds.mjs
//      compared against tools/golden/rounds_cpu.json. The protocol must not
//      change one bit of gameplay (no RNG, order, or damage-path edits).
//   I2 journal — __test.impact.check(): produced == committed, dropped == 0,
//      duplicates == 0, unordered == 0, ordered true, plain family committed > 0.
//   I3 overflow — buffer capacity forced to 2, full scenario re-run: fingerprint
//      STILL matches golden (overflow path is behavior-identical), overflows > 0,
//      produced == committed, dropped == 0. Capacity restored afterwards.
//   I4 replay — replay() on the previous tick commits nothing new (fresh == 0);
//      dropKey() fault injection re-commits exactly one remainder (fresh == 1,
//      journal-only: gameplay cannot double-apply by construction).
//   I5 ballistic — repeated ballisticSweep() over live battle state: checks > 0,
//      mismatches == 0, every sweep deterministic (candidate purity).
//   I6 topology — topologyCheck(): compared > 0, identical == compared (cache by
//      occupancy/topology revision matches the CPU reference), marked > 0,
//      resolved <= marked, pendingNow == 0 (never undamaged-while-pending: the
//      bake tracker resolves every live hull by flush time).
//
// Run: node tools/regress_impact.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL, default
//    http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
// SwiftShader-flagged runs are labeled software, never hardware GPU.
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
printRunHeader('impact regress (forced CPU)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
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
if (!check('I0 compute backend is cpu (forced CPU mode)', cpuOk,
  'actual=' + ((backend && backend.compute && backend.compute.active) || 'unknown') + (selErr ? ' — ' + selErr : ''))) {
  summary('impact regress');
  await b.close();
  applyExit();
  process.exit();
}

const golden = readGolden();
if (!golden || !golden.fingerprint) {
  skip('I1 fingerprint vs tools/golden/rounds_cpu.json',
    'golden not captured yet — the orchestrator captures it first: node tools/golden_rounds.mjs > tools/golden/rounds_cpu.json');
} else {
  // ---- I1+I2: full deterministic battle + golden + journal -----------------
  let run = null, scenarioErr = '';
  try {
    run = await captureScenario(p, errors);
  } catch (e) { scenarioErr = String((e && e.message) || e).slice(0, 300); }
  check('I1 deterministic scenario ran (' + SCENARIO.steps + ' ticks)', !!run, scenarioErr);
  if (run) {
    const fp = computeFingerprint(run.detail);
    const ok = check('I1 fingerprint matches tools/golden/rounds_cpu.json', fp === golden.fingerprint,
      'actual=' + fp + ' expected=' + golden.fingerprint);
    if (!ok && golden.detail) printDetailDiff('golden', golden.detail, 'current', run.detail);
    console.log('     fingerprint: ' + fp);
    check('I1 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

    const jc = await p.evaluate(() => vf().__test.impact.check());
    check('I2 journal produced > 0 (battle committed impacts)', jc.produced > 0, JSON.stringify(jc.families));
    check('I2 produced == committed (nothing left pending)', jc.produced === jc.committed,
      'produced=' + jc.produced + ' committed=' + jc.committed);
    check('I2 dropped == 0 (never drop)', jc.dropped === 0, 'dropped=' + jc.dropped);
    check('I2 duplicates == 0 (exactly-once gate)', jc.duplicates === 0, 'duplicates=' + jc.duplicates);
    check('I2 unordered == 0 and window ordered (compatibility key)', jc.unordered === 0 && jc.ordered === true,
      'unordered=' + jc.unordered + ' ordered=' + jc.ordered + ' window=' + jc.window);
    check('I2 plain family committed > 0 (VF-025 first family live)', (jc.families.plain || 0) > 0,
      JSON.stringify(jc.families));

    // ---- I3: forced-overflow replay, still bit-identical --------------------
    const oldCap = await p.evaluate(() => vf().__test.impact.setCapacity(2));
    let run2 = null, scenario2Err = '';
    try {
      run2 = await captureScenario(p, errors);
    } catch (e) { scenario2Err = String((e && e.message) || e).slice(0, 300); }
    check('I3 overflow scenario ran (capacity forced to 2)', !!run2, scenario2Err);
    if (run2) {
      const fp2 = computeFingerprint(run2.detail);
      const ok2 = check('I3 fingerprint STILL matches golden under overflow chunks', fp2 === golden.fingerprint,
        'actual=' + fp2 + ' expected=' + golden.fingerprint);
      if (!ok2 && golden.detail) printDetailDiff('golden', golden.detail, 'overflow', run2.detail);
      const jc2 = await p.evaluate(() => vf().__test.impact.check());
      check('I3 overflows > 0 (chunk path actually exercised)', jc2.overflows > 0, 'overflows=' + jc2.overflows);
      check('I3 produced == committed after chunked drain', jc2.produced === jc2.committed,
        'produced=' + jc2.produced + ' committed=' + jc2.committed + ' chunks=' + jc2.chunks);
      check('I3 dropped == 0 under overflow (chunk/replay, never drop)', jc2.dropped === 0,
        'dropped=' + jc2.dropped);
      check('I3 overflow window still ordered', jc2.unordered === 0 && jc2.ordered === true,
        'unordered=' + jc2.unordered + ' ordered=' + jc2.ordered);
    }
    await p.evaluate((c) => vf().__test.impact.setCapacity(c), oldCap);

    // ---- I4: replay exactly-once + fault injection --------------------------
    const rp = await p.evaluate(() => vf().__test.impact.replay());
    check('I4 replay commits nothing new (fresh == 0, exactly-once)', rp.fresh === 0 && rp.dropped === 0,
      'replayed=' + rp.replayed + ' fresh=' + rp.fresh);
    const dropped = await p.evaluate(() => vf().__test.impact.dropKey());
    check('I4 fault injection retired one key', typeof dropped === 'string' && dropped.length > 0,
      String(dropped).slice(0, 80));
    const rp2 = await p.evaluate(() => vf().__test.impact.replay());
    check('I4 replay re-commits exactly the remainder (fresh == 1, journal-only)', rp2.fresh === 1,
      'replayed=' + rp2.replayed + ' fresh=' + rp2.fresh);
    const jc3 = await p.evaluate(() => vf().__test.impact.check());
    check('I4 committed == produced + recommits (no silent double)', jc3.committed === jc3.produced + jc3.recommits,
      'produced=' + jc3.produced + ' committed=' + jc3.committed + ' recommits=' + jc3.recommits);

    // ---- I5: ballistic candidate parity over live battle state ---------------
    let totChecks = 0, totMismatch = 0, totSweeps = 0, totDet = 0, sweepNotes = [];
    for (let k = 0; k < 4; k++) {
      await p.evaluate((n) => vf().__test.step(n), 150);
      const sw = await p.evaluate(() => vf().__test.ballistic.sweep());
      totChecks += sw.checks; totMismatch += sw.mismatches; totSweeps++;
      totDet += sw.deterministic;
      if (sw.notes && sw.notes.length && !sweepNotes.length) sweepNotes = sw.notes;
    }
    check('I5 ballistic sweeps ran over live plain rounds (checks > 0)', totChecks > 0,
      'checks=' + totChecks + ' sweeps=' + totSweeps);
    check('I5 zero candidate/reference mismatches (plain-rounds CPU equivalence)', totMismatch === 0,
      'mismatches=' + totMismatch + ' ' + JSON.stringify(sweepNotes).slice(0, 300));
    check('I5 every sweep deterministic (candidate purity)', totDet === totChecks,
      'deterministic=' + totDet + '/' + totChecks);
    const fams = await p.evaluate(() => vf().__test.ballistic.families());
    check('I5 non-plain families still journaled on reference path', (fams.hull || 0) + (fams.special || 0) > 0,
      JSON.stringify(fams));

    // ---- I6: topology cache + damage-bake pipeline ----------------------------
    const tc = await p.evaluate(() => vf().__test.topology.check());
    check('I6 topology compared > 0 (damaged hulls present)', tc.compared > 0, JSON.stringify(tc.cache));
    check('I6 cache identical to CPU reference (revision-keyed, never stale)', tc.identical === tc.compared,
      'identical=' + tc.identical + '/' + tc.compared + ' notes=' + JSON.stringify(tc.notes));
    check('I6 damage-bake marked > 0 (hull fractures tracked)', tc.marked > 0, 'marked=' + tc.marked);
    check('I6 resolved <= marked and no live hull left pending (never undamaged-while-pending)',
      tc.resolved <= tc.marked && tc.pendingNow === 0,
      'marked=' + tc.marked + ' resolved=' + tc.resolved + ' pendingNow=' + tc.pendingNow);
    const iv = await p.evaluate(() => vf().__test.invariants());
    check('I6 all ship + projectile positions finite', iv.finite === true, JSON.stringify(iv).slice(0, 220));
    check('I6 zero console/page errors at end', errors.length === 0, errors.slice(0, 3).join(' | '));
  }
}

summary('impact regress');
await b.close();
applyExit();
