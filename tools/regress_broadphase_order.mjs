// regress_broadphase_order.mjs — candidate-ORDER pin for the hull broadphase.
//
// Why this exists: updateRounds chooses the hull a round strikes with a strict
// `t < best` comparison (03-main.js:3527 onwards), so the ANSWER depends on the
// ORDER in which the hull grid enumerates candidates, not only on which candidates
// qualify. Any broadphase change — size-class grids, per-cell radius pruning, a
// different bucket walk — must reproduce that sequence exactly, or it is a
// behaviour change that belongs in its own correctness PR with a re-baselined
// golden. This suite pins the sequence as a digest so "same answers, fewer
// inspections" is a provable claim rather than an argument.
//
// The hull grid is captured by identity, not by name: nearHull has exactly one
// caller in the whole engine, so the receiver of the first nearHull call IS the
// hull grid. Its plain near() (used by the beam, blast and overlap walks) is then
// wrapped on that one instance, so tactical/fighter/biter grids stay out of the pin.
//
// Checks:
//   B1 the recorder is attached to the hull grid and queries are being seen
//   B2 determinism — two runs of the same scenario digest identically, so the pin
//      cannot be a fingerprint of noise
//   B3 sequence digests match tools/golden/broadphase_order.json
//   B4 coverage floor — queries happened, candidates were accepted, AND at least
//      one query accepted two or more candidates. Order cannot matter for a
//      single-candidate query, so a digest over only single-candidate queries
//      would pin nothing; that is the lesson from the wing counters.
//
// Usage:
//   node tools/regress_broadphase_order.mjs
//   node tools/regress_broadphase_order.mjs --capture tools/golden/broadphase_order.json
//        # capture runs every scenario twice and refuses to write unless the two
//          runs agree and every coverage floor is met

import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { captureScenario } from './golden_rounds.mjs';
import { setupSustainedBattle } from './sustained_fixture.mjs';

const PIN_PATH = new URL('./golden/broadphase_order.json', import.meta.url);
const SCENARIOS = [
  // The deterministic golden battle: same sector, same 18 units, same 2,400 ticks.
  // Capitals and fighter swarms trade broadsides at close range, so several hulls
  // regularly answer one round query — exactly when enumeration order decides the
  // hit. Strongest order pin of the three: 382,655 queries, 7,156 of them with two
  // or more candidates.
  // Floors are ~60% of the measured counters, so a scenario that quietly stops
  // exercising hull ordering fails even if the digest itself is never compared.
  { id: 'golden', kind: 'golden', steps: 2400, floor: { calls: 200000, accepted: 60000, multi: 4000 } },
  // The seekers variant (fighter blasters off, so the wing carries seekers): a
  // different round population, homing with its own hull reach, on the same site.
  // Measured: 204,710 queries, 3,223 multi-candidate.
  { id: 'seekers', kind: 'golden', variant: 'seekers', steps: 1200, floor: { calls: 120000, accepted: 36000, multi: 1900 } },
  // A dense all-capital fleet for query VOLUME. Measured: multi-candidate queries are
  // rare when 300 hulls are spread across a system (4 in 471,831), so this scenario
  // pins breadth of queries; the golden battle covers the ordering decisions.
  { id: 'dense', kind: 'sustained', fixture: { kind: 'capital', ships: 300 }, steps: 600, floor: { calls: 280000, accepted: 66000, multi: 1 } },
];

// ---- in-page recorder -------------------------------------------------------
// Two 32-bit lanes folded over (query geometry, candidate count, candidate ids in
// order). The sequence is folded, not sorted: sorting would hide exactly the
// reordering this test is about. Counters ride along so a digest change can be
// read as "fewer inspections, same answers" instead of an opaque hex diff.
function installOrderRecorder() {
  const proto = vf().__spatial.Grid.prototype;
  if (proto.__orderOriginal) return false;
  const nearHull = proto.nearHull;
  proto.__orderOriginal = nearHull;
  const st = { hullGrid: null, armed: false, hullNearCalls: 0, calls: 0, accepted: 0, multi: 0, h1: 0x811c9dc5, h2: 0x1000193 };
  vf().__broadphaseOrder = st;
  const fold = (v) => {
    st.h1 = Math.imul(st.h1 ^ v, 16777619) >>> 0;
    st.h2 = Math.imul(st.h2 + v, 2654435761) >>> 0;
  };
  // Recording starts at the first fixed tick. Sector resets and ship planting also
  // query the hull grid — placement overlap loops iterate a variable number of times
  // depending on what the previous run left behind — and those queries are not part
  // of the simulation, so pinning them made the digest run-to-run unstable. Only
  // __test.step() advances authoritative time, so arming there is exact.
  const api = vf().__test;
  const step = api.step;
  api.step = function () { st.armed = true; return step.apply(api, arguments); };
  proto.nearHull = function (x, y, r, reach, out) {
    const res = nearHull.call(this, x, y, r, reach, out);
    if (!st.armed) return res;
    if (st.hullGrid !== this) {
      // First armed hull query seen: adopt this instance and pin its near() too.
      st.hullGrid = this;
      const near = proto.near;
      this.near = function (nx, ny, nr, nout) {
        const list = near.call(this, nx, ny, nr, nout);
        if (!st.armed) return list;
        st.hullNearCalls++;
        fold(Math.round(nx * 16)); fold(Math.round(ny * 16)); fold(Math.round(nr * 16));
        fold(list.length); fold(-7);
        for (const b of list) fold(b.id);
        return list;
      };
    }
    st.calls++;
    fold(Math.round(x * 16)); fold(Math.round(y * 16)); fold(Math.round(r * 16)); fold(Math.round(reach * 16));
    fold(res.length);
    if (res.length > 1) st.multi++;
    for (const s of res) { st.accepted++; fold(s.id); }
    fold(-1);
    return res;
  };
  return true;
}

function resetOrderStats() {
  const st = vf().__broadphaseOrder;
  if (!st) throw new Error('order recorder is not installed');
  st.armed = false;
  st.calls = 0; st.accepted = 0; st.multi = 0; st.hullNearCalls = 0;
  st.h1 = 0x811c9dc5; st.h2 = 0x1000193;
}

function readOrderStats() {
  const st = vf().__broadphaseOrder;
  const hex = (v) => (v >>> 0).toString(16).padStart(8, '0');
  return {
    calls: st.calls, accepted: st.accepted, multi: st.multi, hullNearCalls: st.hullNearCalls,
    digest: hex(st.h1) + hex(st.h2),
  };
}

function floorFailures(spec, stats) {
  const bad = [];
  for (const key of ['calls', 'accepted', 'multi']) {
    const min = spec.floor[key];
    if (min === undefined) continue;
    if (typeof stats[key] !== 'number' || stats[key] < min) bad.push(spec.id + '.' + key + '=' + stats[key] + ' < ' + min);
  }
  return bad;
}

const BASE = resolveBaseUrl();
const captureArg = process.argv.find((a) => a.startsWith('--capture'));
const capturePath = captureArg ? (captureArg.includes('=') ? captureArg.slice(captureArg.indexOf('=') + 1) : process.argv[process.argv.indexOf('--capture') + 1]) : null;
if (captureArg && (!capturePath || capturePath.startsWith('--'))) {
  console.error('usage: node tools/regress_broadphase_order.mjs [--capture tools/golden/broadphase_order.json]');
  process.exit(2);
}

const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('broadphase order (forced CPU)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

let backend = null, cpuOk = false, selErr = '';
try {
  backend = await selectComputeBackend(p, 'cpu');
  cpuOk = !!(backend && backend.compute && backend.compute.active === 'cpu');
} catch (e) { selErr = String((e && e.message) || e).slice(0, 200); }
logBackendStatus(backend, await probeAdapter(p), swiftShader);
if (!cpuOk) {
  console.error('FATAL: CPU compute backend not active. The order pin requires forced CPU mode.');
  await b.close();
  process.exit(2);
}

if (!await p.evaluate(installOrderRecorder)) {
  console.error('FATAL: order recorder was already installed — the harness re-entered itself.');
  await b.close();
  process.exit(2);
}

async function runScenario(spec) {
  // Reset before every run: without this the second run folds on top of the first
  // and the digests can never agree.
  await p.evaluate(resetOrderStats);
  if (spec.kind === 'golden') {
    const run = await captureScenario(p, errors, { steps: spec.steps, variant: spec.variant });
    return { stats: await p.evaluate(readOrderStats), ticks: spec.steps, detail: run.detail };
  }
  await p.evaluate(setupSustainedBattle, spec.fixture);
  await p.evaluate(() => { vf().__test.pause(true); vf().__test.setPilotMode('classic'); });
  await p.evaluate(resetOrderStats);
  let done = 0;
  while (done < spec.steps) {
    const n = Math.min(100, spec.steps - done);
    await p.evaluate((k) => vf().__test.step(k), n);
    done += n;
  }
  return { stats: await p.evaluate(readOrderStats), ticks: spec.steps, detail: null };
}

// One scenario, run twice, agreeing or failing: a pin that was never compared
// against itself is how the last golden survived being wrong for months.
const results = {}, problems = [];
for (const spec of SCENARIOS) {
  const runs = [];
  for (let i = 0; i < 2; i++) {
    let r = null;
    try { r = await runScenario(spec); }
    catch (e) {
      console.error('FATAL: scenario ' + spec.id + ' run ' + (i + 1) + ' failed: ' + ((e && e.message) || e));
      await b.close();
      process.exit(2);
    }
    runs.push(r);
    console.log('  ' + spec.id + ' run ' + (i + 1) + ': digest=' + r.stats.digest
      + ' hullQueries=' + r.stats.calls + ' accepted=' + r.stats.accepted
      + ' multiCandidateQueries=' + r.stats.multi + ' hullNear=' + r.stats.hullNearCalls);
  }
  if (runs[0].stats.digest !== runs[1].stats.digest) {
    problems.push(spec.id + ' is not reproducible: ' + runs[0].stats.digest + ' vs ' + runs[1].stats.digest);
  }
  for (const f of floorFailures(spec, runs[0].stats)) problems.push(spec.id + ' coverage floor: ' + f);
  results[spec.id] = { ...runs[0].stats, ticks: runs[0].ticks };
}

check('B1 hull grid recorder saw queries',
  Object.values(results).every((r) => r.calls > 0 && r.hullNearCalls > 0),
  JSON.stringify(Object.fromEntries(Object.entries(results).map(([k, r]) => [k, r.calls + '/' + r.hullNearCalls]))));
check('B2 every scenario reproduces its own digest', !problems.some((pr) => pr.includes('not reproducible')),
  problems.filter((pr) => pr.includes('not reproducible')).join(' | '));
check('B4 coverage floors met (queries, accepts and multi-candidate queries)',
  !problems.some((pr) => pr.includes('coverage floor')),
  problems.filter((pr) => pr.includes('coverage floor')).join(' | '));
check('B1 zero console/page errors while recording', errors.length === 0, errors.slice(0, 2).join(' | '));

let pin = null;
try {
  pin = JSON.parse(fs.readFileSync(PIN_PATH, 'utf8').trim().split(/\r?\n/).filter(Boolean).pop());
} catch { pin = null; }

if (capturePath) {
  if (problems.length) {
    console.error('REFUSING to write ' + capturePath + ':\n  ' + problems.join('\n  '));
  } else {
    fs.mkdirSync(path.dirname(path.resolve(capturePath)), { recursive: true });
    fs.writeFileSync(capturePath, JSON.stringify({
      note: 'Fold digest of the ordered candidate sequence returned by the hull grid, per query. '
        + 'Changing this file means hull candidate enumeration order changed, which changes which '
        + 'hull a round hits under strict t < best tie-breaking.',
      scenarios: results,
    }) + '\n');
    console.log('captured broadphase order pin -> ' + capturePath);
  }
  summary('broadphase order');
  await b.close();
  applyExit();
} else if (!pin || !pin.scenarios) {
  skip('B3 candidate sequence digests match tools/golden/broadphase_order.json',
    'pin not captured yet — node tools/regress_broadphase_order.mjs --capture tools/golden/broadphase_order.json');
} else {
  const moved = [];
  for (const spec of SCENARIOS) {
    const want = pin.scenarios[spec.id];
    const got = results[spec.id];
    if (!want) { moved.push(spec.id + ' is missing from the pin'); continue; }
    if (want.digest !== got.digest) {
      moved.push(spec.id + ' digest ' + want.digest + ' -> ' + got.digest
        + ' (queries ' + want.calls + '->' + got.calls + ', accepted ' + want.accepted + '->' + got.accepted
        + ', multi ' + want.multi + '->' + got.multi + ')');
    }
  }
  check('B3 candidate sequence digests match tools/golden/broadphase_order.json', moved.length === 0, moved.join(' | '));
}

summary('broadphase order');
await b.close();
applyExit();
