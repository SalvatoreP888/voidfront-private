// Rotating single-page A/B: the rig whose wall-clock numbers can actually be trusted here.
//
// Two candidate builds must never share a browser while being compared. That was learned the
// hard way, in three steps:
//   1. Fixed A-then-B order made the second arm win every round, even when it did strictly MORE
//      work. Fix attempt: alternate measurement position within each round (ABBA/BAAB).
//   2. Null control - the IDENTICAL build on both arms - still reported -2.243 ms/tick and
//      -14.8% on a difference that does not exist. The bias belongs to the PAGE (only one page
//      is foreground; a second live 1,000-ship world changes memory and GC for both), so
//      position alternation cannot cancel it.
//   3. Fix attempt: run the pair twice with the arms trading pages and take (d1-d2)/2. That
//      assumes the machine holds still across phases; one phase ran ~1.8x slower end to end and
//      the correction flipped the sign. Drift was bigger than the effect.
//
// So each measurement opens its own page, runs the deterministic fixture, measures ONE segment,
// closes the page. Exactly one page is alive during a measurement, so there is no
// foreground/background asymmetry to cancel. Arms alternate per replicate so slow drift is
// shared, and position residue is reported rather than assumed away.
//
// Two more things this rig does because they were needed, not because they are elegant:
//   - Every measurement carries an in-page CPU calibration (a fixed arithmetic loop). Absolute
//     ms/tick only means something when the calibration is flat across replicates; a loaded box
//     produces the same fixture at 2x the time, and 20-rep runs have been lost that way. The
//     summary reports calibration spread and, when it exceeds VF_CALIB_TOLERANCE (default 18%),
//     marks the run UNUSABLE rather than reporting a confident number.
//   - Results are written after every replicate, so a crash in rep 18 does not lose reps 1-17.
//
// Run the null control too (same URL on both arms) and treat its spread as the noise floor: an
// effect smaller than that is not measurable on this host, whatever a profiler claims.
//
// Environment: VF_A_URL and VF_B_URL (both required), VF_KIND fixture (mixed), VF_SHIPS (1000),
// VF_WARM (120), VF_TICKS per measurement (200), VF_REPS (10), VF_WRAP Class.method on
// vf().__spatial to also report that function's self time under an identical wrapper on both
// arms (default Grid.nearHull; use none for wall time only), VF_OUT incremental JSON path,
// VF_CALIB_TOLERANCE (0.18). CHROME_BIN / VF_BASE_URL / VF_PORT per tools/harness.mjs.
import fs from 'node:fs';
import {execSync} from 'node:child_process';
import {launchBrowser, openAppPage, gotoApp, waitAppReady, selectComputeBackend, selectRenderBackend} from './harness.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';

const A_URL = process.env.VF_A_URL, B_URL = process.env.VF_B_URL;
const KIND = process.env.VF_KIND || 'mixed';
const SHIPS = Number(process.env.VF_SHIPS || 1000);
const TICKS = Number(process.env.VF_TICKS || 200);
const WARM = Number(process.env.VF_WARM || 120);
const REPS = Number(process.env.VF_REPS || 10);
const WRAP = process.env.VF_WRAP || 'Grid.nearHull';
const OUT = process.env.VF_OUT;
const CALIB_TOL = Number(process.env.VF_CALIB_TOLERANCE || 0.18);
if (!A_URL || !B_URL) throw Error('VF_A_URL and VF_B_URL are required');
if (!['mixed', 'swarm', 'militia', 'capital', 'machine'].includes(KIND)) throw Error('Unknown fixture ' + KIND);
const wrap = WRAP === 'none' ? null : WRAP.split('.');
if (wrap && wrap.length !== 2) throw Error('VF_WRAP must be Class.method or none');

// How many browsers are alive on this box right now. Not a guess: a leftover harness browser from
// an interrupted run is what made a previous 20-rep session unusable.
function chromeCount() {
  try {
    const out = execSync('tasklist /FI "IMAGENAME eq chrome.exe" /NH', {encoding: 'utf8'});
    return out.split(/\r?\n/).filter((l) => /^\s*chrome\.exe/i.test(l)).length;
  } catch {
    return -1;
  }
}

const {browser} = await launchBrowser();


async function measureFresh(url) {
  const {page, errors} = await openAppPage(browser);
  try {
    await page.setViewport({width: 1280, height: 800});
    await gotoApp(page, url);
    await waitAppReady(page);
    await selectComputeBackend(page, 'cpu');
    await selectRenderBackend(page, 'canvas');
    await page.evaluate(setupSustainedBattle, {kind: KIND, ships: SHIPS});
    const m = await page.evaluate(({warm, ticks, wrap}) => {
      const t = vf().__test;
      t.pause(true);
      t.setPilotMode('classic');
      t.state().options.shakes = false;
      // Autonomous free-fight: the round population - and therefore what costs what - depends
      // on the fleets actually shooting at each other.
      for (const s of t.state().ships) if (s.alive) { s.order = null; s.scan = 0; }
      t.refreshSpatialIndex();
      t.step(warm);
      let st = null;
      if (wrap) {
        const cls = vf().__spatial[wrap[0]];
        if (!cls || typeof cls.prototype[wrap[1]] !== 'function') throw Error('VF_WRAP target ' + WRAP + ' is not exposed on vf().__spatial');
        const orig = cls.prototype[wrap[1]];
        st = {ms: 0, calls: 0};
        cls.prototype[wrap[1]] = function (...args) {
          const t0 = performance.now();
          const res = orig.apply(this, args);
          st.ms += performance.now() - t0; st.calls++;
          return res;
        };
      }
      const calib = () => {
        // Fixed arithmetic, no allocation, result returned so it cannot be optimised away. Two
        // samples bracket the segment: a rep where the box got busy mid-measurement shows up as
        // calibration drift rather than hiding inside ms/tick.
        let a = 1;
        const t = performance.now();
        for (let i = 0; i < 3e6; i++) a = a * 1.0000001 + 1e-9;
        return {ms: performance.now() - t, sink: a};
      };
      const c1 = calib();
      const t0 = performance.now();
      t.step(ticks);
      const tick = (performance.now() - t0) / ticks;
      const c2 = calib();
      // Order-sensitive fingerprint: identical only while both arms run the same events in the
      // same order, which is what makes a cost-only comparison legitimate.
      let fp = 0;
      for (const s of t.state().ships) fp = (Math.imul(fp, 31) + Math.round(s.x * 64) + Math.imul(Math.round(s.y * 64), 7) + Math.imul(Math.round(s.hp * 100), 13)) | 0;
      const st2 = vf().__v3.status();
      return {
        tick, wrapMs: st ? st.ms / ticks : null, wrapCalls: st ? st.calls : null,
        calibMs: +Math.max(c1.ms, c2.ms).toFixed(2), calibDriftMs: +Math.abs(c1.ms - c2.ms).toFixed(2),
        calibSink: c1.sink + c2.sink,
        rounds: st2.rounds, ships: st2.ships, wrecks: st2.wrecks, fp,
      };
    }, {warm: WARM, ticks: TICKS, wrap});
    return {...m, errors: errors.length};
  } finally {
    await page.close();
  }
}

const med = (xs) => xs.slice().sort((p, q) => p - q)[Math.floor(xs.length / 2)];
const grouped = (rows, key) => rows.map((r) => r[key]).filter((v) => v !== null);
const residue = (rows, k) => {
  const first = rows.map((r) => r[(r.order[0] === 'A' ? 'a' : 'b') + k]);
  const second = rows.map((r) => r[(r.order[1] === 'A' ? 'a' : 'b') + k]);
  return {firstMedian: +med(first).toFixed(3), secondMedian: +med(second).toFixed(3)};
};
const block = (a, b) => ({
  aMedian: +med(a).toFixed(3), bMedian: +med(b).toFixed(3),
  medianDelta: +(med(b) - med(a)).toFixed(3),
  medianPctOfA: +((100 * (med(b) - med(a))) / med(a)).toFixed(1),
  perReplicateDelta: a.map((av, i) => +(b[i] - av).toFixed(3)),
  replicatesWithBLower: b.filter((v, i) => v < a[i]).length,
});

// Recomputed from scratch after every replicate so an interrupted run still leaves a usable file.
function summarise(rows) {
  const calibs = rows.flatMap((r) => [r.aCalib, r.bCalib]);
  const calibMedian = med(calibs);
  const spread = (Math.max(...calibs) - Math.min(...calibs)) / calibMedian;
  const summary = {
    method: 'rotating single-page A/B: one page alive per measurement, arms alternate per replicate',
    config: {fixture: KIND, ships: SHIPS, ticksPerMeasurement: TICKS, warmTicks: WARM, replicates: REPS, wrap: WRAP, armA: A_URL, armB: B_URL},
    usable: spread <= CALIB_TOL && rows.every((r) => r.worldIdentical),
    unusableReason: spread > CALIB_TOL
      ? 'CPU calibration varies ' + (100 * spread).toFixed(0) + '% across replicates (tolerance ' + (100 * CALIB_TOL).toFixed(0) + '%): the box was busy, so ms/tick here is not comparable. Re-run when quiet.'
      : (!rows.every((r) => r.worldIdentical) ? 'the arms simulated different worlds; the comparison is void' : null),
    calibration: {
      description: '3e6-iteration float loop bracketing each measured segment, max of the two samples. Flat calibration is what makes absolute ms/tick mean anything.',
      medianMs: +calibMedian.toFixed(2), minMs: +Math.min(...calibs).toFixed(2), maxMs: +Math.max(...calibs).toFixed(2),
      spreadFraction: +spread.toFixed(3), toleranceFraction: CALIB_TOL,
    },
    browsersAliveAtStart: rows.length ? rows[0].chromeStart : null,
    browsersAliveAtEnd: rows.length ? rows.at(-1).chromeStart : null,
    worldsIdenticalEveryReplicate: rows.every((r) => r.worldIdentical),
    wrapCallCountsIdenticalEveryReplicate: wrap ? rows.every((r) => r.aCalls === r.bCalls) : null,
    tick: block(rows.map((r) => r.aTick), rows.map((r) => r.bTick)),
    wrapped: wrap ? block(grouped(rows, 'aWrap'), grouped(rows, 'bWrap')) : null,
    positionResidueTick: residue(rows, 'Tick'),
    positionResidueWrapped: wrap ? residue(rows, 'Wrap') : null,
    replicateCount: rows.length,
    rows,
  };
  return summary;
}

const rows = [];
for (let r = 0; r < REPS; r++) {
  const chromeStart = chromeCount();
  const order = r % 2 === 0 ? ['A', 'B'] : ['B', 'A'];
  const got = {};
  for (let pos = 0; pos < order.length; pos++) {
    got[order[pos]] = await measureFresh(order[pos] === 'A' ? A_URL : B_URL);
  }
  const row = {
    rep: r + 1, order: order.join(''), chromeStart,
    aTick: +got.A.tick.toFixed(3), bTick: +got.B.tick.toFixed(3),
    aWrap: got.A.wrapMs === null ? null : +got.A.wrapMs.toFixed(3),
    bWrap: got.B.wrapMs === null ? null : +got.B.wrapMs.toFixed(3),
    aCalib: got.A.calibMs, bCalib: got.B.calibMs,
    aCalls: got.A.wrapCalls, bCalls: got.B.wrapCalls,
    aRounds: got.A.rounds, bRounds: got.B.rounds,
    worldIdentical: got.A.fp === got.B.fp && got.A.rounds === got.B.rounds && got.A.ships === got.B.ships,
  };
  rows.push(row);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(summarise(rows), null, 1) + '\n');
  console.error('rep ' + row.rep + ' [' + row.order + '] tick A ' + row.aTick + ' B ' + row.bTick +
    ' (B-A ' + (row.bTick - row.aTick).toFixed(3) + ')' +
    (row.aWrap === null ? '' : ' | ' + WRAP + ' A ' + row.aWrap + ' B ' + row.bWrap + ' (' + (100 * (row.bWrap - row.aWrap) / row.aWrap).toFixed(1) + '%)') +
    ' | calib ' + row.aCalib + '/' + row.bCalib + ' | chrome ' + row.chromeStart +
    ' | world ' + (row.worldIdentical ? 'identical' : 'DIFFER'));
}

const summary = summarise(rows);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(summary, null, 1) + '\n');
console.log(JSON.stringify({...summary, rows: undefined}, null, 1));
if (!summary.usable) console.error('UNUSABLE: ' + summary.unusableReason);
await browser.close();
