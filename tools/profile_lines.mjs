// Line-level CPU attribution for one function: which STATEMENTS inside it cost the ticks.
//
// A function-level profile answers "how much does updateRounds cost" and stops there, so
// anything inlined into it becomes an unexplained block of self time. V8 can report per-line
// ticks (Profiler.start with detailSourcePosition) and this tool turns them into ms per source
// line for one target function, scaled so the lines add up to that function's own self time.
//
// Why not just delete a chunk and see what got cheaper: in a living simulation that changes the
// workload. Fewer hits means fewer wrecks means different ships firing next tick, so the second
// measurement is not the same battle. Sampling asks the question without touching the code.
//
// How to read it, and what it cannot do:
//   - coverage.lineDataUsable must be true. CDP does not guarantee line ticks for optimized
//     frames; if they did not arrive, only the function rows mean anything.
//   - Attribution has line slop. Comment lines inside the swept loop carry ticks (they are where
//     inlined code lands), so treat a line number as "this statement region" and read the
//     commentLineSlop field for the size of that smear on the current run.
//   - Wall time here is profiler-inflated. Use it for relative attribution, never to compare
//     against another build; for that use tools/ab_rotate.mjs.
//
// Environment: VF_TARGET function name regex (default updateRounds), VF_SOURCE (default
// modular/js/03-main.js), VF_KIND fixture (default mixed), VF_SHIPS (1000), VF_WARM (120),
// VF_TICKS (400), VF_INTERVAL sampling microseconds (200), VF_AUTONOMOUS clear orders and let
// the fleets free-fight (1), VF_OUT report path (required). CHROME_BIN / VF_BASE_URL / VF_PORT
// per tools/harness.mjs.
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser, openAppPage, gotoApp, waitAppReady, selectComputeBackend, selectRenderBackend, resolveBaseUrl} from './harness.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';

const base = resolveBaseUrl();
const target = process.env.VF_TARGET || 'updateRounds';
const ships = Number(process.env.VF_SHIPS || 1000);
const kind = process.env.VF_KIND || 'mixed';
const warm = Number(process.env.VF_WARM || 120);
const ticks = Number(process.env.VF_TICKS || 400);
const interval = Number(process.env.VF_INTERVAL || 200);
const autonomous = process.env.VF_AUTONOMOUS !== '0';
const out = process.env.VF_OUT;
if (!out) throw Error('VF_OUT required (report path)');
const sourcePath = path.resolve(process.env.VF_SOURCE || 'modular/js/03-main.js');
const source = fs.readFileSync(sourcePath, 'utf8').split(/\r?\n/);

// Statement regions of updateRounds, for a readable summary. Regions are only reported for the
// function they describe; any other VF_TARGET gets the per-line rows alone.
const GROUPS = {
  updateRounds: [
    ['per-round bookkeeping (O(rounds), independent of contacts)', 3585, 3593],
    ['swept-loop header + segment geometry', 3539, 3543],
    ['asteroid query rg.near + segCircle', 3544, 3544],
    ['hull candidates: per-candidate filters + rayShield/traceHullWide sites', 3545, 3553],
    ['debris query + per-candidate filter + trace', 3554, 3557],
    ['intercept / drone / biter / seeker contacts', 3558, 3561],
    ['advance + hit resolution', 3562, 3584],
  ],
};

const {browser} = await launchBrowser();
const {page, errors} = await openAppPage(browser);
try {
  await page.setViewport({width: 1280, height: 800});
  await gotoApp(page, base);
  await waitAppReady(page);
  await selectComputeBackend(page, 'cpu');
  await selectRenderBackend(page, 'canvas');
  await page.evaluate(setupSustainedBattle, {kind, ships});
  await page.evaluate(({warm, autonomous}) => {
    const t = vf().__test;
    t.pause(true);
    t.setPilotMode('classic');
    t.state().options.shakes = false;
    if (autonomous) for (const s of t.state().ships) if (s.alive) { s.order = null; s.scan = 0; }
    t.refreshSpatialIndex();
    t.step(warm);
  }, {warm, autonomous});

  const session = await page.createCDPSession();
  await session.send('Profiler.enable');
  await session.send('Profiler.setSamplingInterval', {interval});
  let detail = true;
  try {
    await session.send('Profiler.start', {detailSourcePosition: true});
  } catch {
    detail = false;
    await session.send('Profiler.start');
  }
  // Stepping in chunks so the round population is recorded alongside the time: the cost under
  // study is O(rounds), so ms/tick without the population it served is not interpretable.
  const measured = await page.evaluate(({ticks}) => {
    const t = vf().__test, chunks = [];
    const start = performance.now();
    for (let done = 0; done < ticks; done += 100) {
      const n = Math.min(100, ticks - done), mark = performance.now();
      t.step(n);
      const st = vf().__v3.status();
      chunks.push({ticks: n, msPerTick: +((performance.now() - mark) / n).toFixed(2), ships: st.ships, rounds: st.rounds, wrecks: st.wrecks});
    }
    return {simMsPerTick: (performance.now() - start) / ticks, chunks};
  }, {ticks});
  const {profile} = await session.send('Profiler.stop');
  await session.detach();

  const parents = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parents.set(c, n.id);
  const self = new Map(), inclusive = new Map();
  for (let i = 0; i < profile.samples.length; i++) {
    let id = profile.samples[i];
    const ms = profile.timeDeltas[i] / 1000;
    self.set(id, (self.get(id) || 0) + ms);
    const seen = new Set();
    while (id != null && !seen.has(id)) { seen.add(id); inclusive.set(id, (inclusive.get(id) || 0) + ms); id = parents.get(id); }
  }
  const totalSelfMs = [...self.values()].reduce((a, b) => a + b, 0);

  // Function rows, aggregated across the distinct call-path nodes that share a function.
  const byFn = new Map();
  for (const n of profile.nodes) {
    const key = (n.callFrame.functionName || '(anonymous)') + '@' + (n.callFrame.url || '').split('/').pop() + ':' + (n.callFrame.lineNumber + 1);
    const e = byFn.get(key) || {where: key, fn: n.callFrame.functionName || '(anonymous)', startLine: n.callFrame.lineNumber + 1, selfMs: 0, inclusiveMs: 0, positionTicks: 0};
    e.selfMs += self.get(n.id) || 0;
    e.inclusiveMs += inclusive.get(n.id) || 0;
    e.positionTicks += (n.positionTicks || []).length;
    byFn.set(key, e);
  }
  const fns = [...byFn.values()].sort((a, b) => b.selfMs - a.selfMs);

  // Line rows. Each node's positionTicks are scaled to that node's self time, which sidesteps
  // the unit CDP chose for ticks and makes the lines add up exactly to the function's self time.
  const lineAgg = new Map();
  let nodesWithPositions = 0, nodesWithSelf = 0;
  for (const n of profile.nodes) {
    const ms = self.get(n.id) || 0;
    if (ms > 0) nodesWithSelf++;
    const pt = n.positionTicks || [];
    if (!pt.length) continue;
    nodesWithPositions++;
    const tickSum = pt.reduce((a, p) => a + p.ticks, 0);
    if (tickSum <= 0) continue;
    const scale = ms / tickSum, fn = n.callFrame.functionName || '(anonymous)';
    for (const p of pt) {
      const line = p.line + 1; // CDP line numbers are 0-based
      const key = fn + ':' + line;
      const e = lineAgg.get(key) || {fn, line, ms: 0};
      e.ms += p.ticks * scale;
      lineAgg.set(key, e);
    }
  }
  const lines = [...lineAgg.values()].sort((a, b) => b.ms - a.ms);
  const isComment = (line) => /^\s*(\/\/|\/\*|\*)/.test(source[line - 1] || '');
  const snippet = (line) => (source[line - 1] || '').trim().slice(0, 120);

  const r = (v) => +v.toFixed(3);
  const perTick = (ms) => r(ms / ticks);
  const meanRounds = measured.chunks.reduce((a, c) => a + c.rounds, 0) / measured.chunks.length;
  const targetFns = fns.filter((f) => new RegExp(target).test(f.fn));
  const targetLines = lines.filter((l) => new RegExp(target).test(l.fn));
  const totalTargetMs = targetLines.reduce((a, l) => a + l.ms, 0);
  const defs = GROUPS[target] || [];

  const report = {
    capturedAt: new Date().toISOString(),
    tool: 'tools/profile_lines.mjs',
    base, target, source: path.relative(process.cwd(), sourcePath), ships, kind, warm, ticks,
    autonomous, samplingIntervalUs: interval, detailSourcePositionRequested: detail,
    measured: {
      simMsPerTick: r(measured.simMsPerTick), meanRoundsPerTick: Math.round(meanRounds),
      chunks: measured.chunks, totalProfileMs: r(profile.timeDeltas.reduce((a, b) => a + b, 0) / 1000),
    },
    coverage: {
      nodes: profile.nodes.length, nodesWithSelfTime: nodesWithSelf, nodesWithPositionTicks: nodesWithPositions,
      lineDataUsable: nodesWithPositions > 0 && targetLines.length > 0,
    },
    targetFunctions: targetFns.map((f) => ({
      where: f.where, selfMs: r(f.selfMs), selfMsPerTick: perTick(f.selfMs),
      inclusiveMsPerTick: perTick(f.inclusiveMs),
      nsPerRound: meanRounds ? Math.round(f.selfMs * 1e6 / (ticks * meanRounds)) : null,
      lineRows: f.positionTicks,
    })),
    targetGroups: defs.length ? (() => {
      const rows = defs.map(([label, lo, hi]) => {
        const ms = targetLines.filter((l) => l.line >= lo && l.line <= hi).reduce((a, l) => a + l.ms, 0);
        return {label, lines: lo === hi ? String(lo) : lo + '-' + hi, msPerTick: perTick(ms), shareOfSelf: +(ms / (totalTargetMs || 1)).toFixed(3)};
      });
      const covered = rows.reduce((a, x) => a + x.msPerTick, 0);
      rows.push({label: 'other lines', lines: '', msPerTick: r(perTick(totalTargetMs) - covered), shareOfSelf: null});
      return rows;
    })() : null,
    targetLines: targetLines.slice(0, 40).map((l) => ({line: l.line, ms: r(l.ms), msPerTick: perTick(l.ms), isComment: isComment(l.line), code: snippet(l.line)})),
    commentLineSlop: {
      msPerTick: perTick(targetLines.filter((l) => isComment(l.line)).reduce((a, l) => a + l.ms, 0)),
      why: 'Ticks land on comment lines because inlined code has no other position to report. This is the smear width of the per-line rows below.',
    },
    topFunctions: fns.slice(0, 30).map((f) => ({where: f.where, selfMsPerTick: perTick(f.selfMs), inclusiveMsPerTick: perTick(f.inclusiveMs), hasLineData: f.positionTicks > 0})),
    profileTotals: {sumSelfMs: r(totalSelfMs), sumSelfMsPerTick: perTick(totalSelfMs), samples: profile.samples.length},
    errors,
  };
  fs.mkdirSync(path.dirname(path.resolve(out)), {recursive: true});
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({
    wrote: out, lineDataUsable: report.coverage.lineDataUsable, coverage: report.coverage,
    measured: {simMsPerTick: report.measured.simMsPerTick, meanRoundsPerTick: report.measured.meanRoundsPerTick},
    targetFunctions: report.targetFunctions,
    targetGroups: report.targetGroups,
    targetLines: report.targetLines.slice(0, 16),
    commentLineSlop: report.commentLineSlop,
    topFunctions: report.topFunctions.slice(0, 12),
  }, null, 1));
  if (errors.length) console.log('errors: ' + JSON.stringify(errors.slice(0, 3)));
} finally {
  await browser.close();
}
