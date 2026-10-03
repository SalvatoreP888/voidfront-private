// regress_spatial.mjs — VF-016/017/018 spatial & collision gate (test-only).
// Run: node tools/regress_spatial.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — see VF_PORT in tools/serve.mjs).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL (default http://127.0.0.1:<VF_PORT>/).
//
// RED-FIRST: BEFORE the _scratch/apply_vf016.py hunks are applied this suite
// MUST fail at S0 — `vf().__spatial` does not exist yet, so the hooks assertion
// is false. Never edit application source to make this suite pass; apply the
// applier hunks (via the VF010-serialized window) instead.
//
// Contract under test (modular/js/03-main.js, host-only, behavior-preserving):
//   VF-016 static broadphase: staticSweptCandidates() coverage has no false
//     negatives vs the bruteStaticHit() reference (grazing hits, fast sweeps,
//     giant bodies, world-boundary segments, warp-arrival zero-length
//     segments); nearest-hit tie rule (strict `<`, earliest in rg.near order)
//     is deterministic across repeated queries.
//   VF-017 dynamic grid: benchmarkGridLayouts() Grid-vs-CompactGrid agreement at
//     dense + sparse densities and fighter/capital size-class cells; never
//     truncate (equal lengths); max occupancy exposed and equal.
//   VF-018 island repair: repairContactIsland() leaves no solve-overlaps
//     (dense pile, capital/fighter interface, zero-distance pair), is
//     deterministic (second run reports clean), and instruments safety stats.
//
// Checks:
//   S0  `vf().__spatial` hooks exist (RED pre-implementation).
//   S1  static coverage: every brute-force hitter is in the swept candidate
//       set; staticHit winner matches the brute min-t (grazing/fast/giant/
//       boundary/warp cases over the LIVE world statics).
//   S2  tie determinism: repeated staticHit calls agree (object + t).
//   S3  grid parity: dense/sparse × cells 64/220/360 — match, equal occupancy,
//       candidate totals > 0, no truncation.
//   S4  island repair on live ships (positions saved + restored exactly):
//       dense pile + capital interface + zero-distance pair resolve with no
//       residual solve-overlaps; second run is clean; restore is bit-exact.
//   S5  instrumentation: spatialStats() shape, rg revision/count, safety stats.
//   S6  zero console/page errors throughout.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus, waitForComputeIdle,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('spatial regress (VF-016/017/018)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

await p.evaluate(() => vf().__test.pause(false));
await waitForComputeIdle(p, { timeout: 120000 });
await p.evaluate(() => vf().__test.pause(true));

const adapter = await probeAdapter(p);
logBackendStatus(await readBackendStatus(p), adapter, swiftShader);

// S0 — hooks exist (RED pre-implementation).
const hooks = await p.evaluate(() => {
  const sp = vf().__spatial;
  if (!sp) return null;
  return Object.fromEntries(Object.entries({
    Grid: sp.Grid, StaticGrid: sp.StaticGrid, CompactGrid: sp.CompactGrid,
    benchmarkGridLayouts: sp.benchmarkGridLayouts, staticHit: sp.staticHit,
    staticSweptCandidates: sp.staticSweptCandidates, bruteStaticHit: sp.bruteStaticHit,
    segCircle: sp.segCircle, separateShips: sp.separateShips,
    collectContactIsland: sp.collectContactIsland, solveContactIsland: sp.solveContactIsland,
    repairContactIsland: sp.repairContactIsland, spatialStats: sp.spatialStats,
  }).map(([k, v]) => [k, typeof v]));
});
check('S0 __spatial hooks exist (RED pre-implementation)',
  !!hooks && Object.values(hooks).every((t) => t === 'function'),
  hooks ? JSON.stringify(hooks) : '__spatial is undefined');

if (!hooks) {
  summary('spatial regress');
  await b.close(); applyExit(); process.exit(process.exitCode || 1);
}

// S1 — static coverage vs brute reference over the LIVE world statics.
const s1 = await p.evaluate(() => {
  const sp = vf().__spatial, out = { cases: [], fail: '' };
  try {
    const { statics, W, H } = sp.world();
    const obs = statics.filter((o) => o && Number.isFinite(o.x) && Number.isFinite(o.r) && o.r > 0);
    if (obs.length < 8) { out.fail = 'too few statics: ' + obs.length; return out; }
    const sorted = [...obs].sort((a, b) => b.r - a.r);
    const giant = sorted[0];
    const mid = sorted.find((o) => o.r > 60 && o.r < 400) || sorted[sorted.length - 1];
    const small = sorted[sorted.length - 1];
    // Deterministic segments: through-center, grazing (offset = r+mover+.6-eps
    // so it still touches), fast sweep across the map, boundary, warp arrival.
    const R = 20;
    const edge = [...obs].sort((a, b) => (a.x - a.r) - (b.x - b.r))[0];
    const segs = [
      { name: 'through-giant', x: giant.x - giant.r - 500, y: giant.y, ex: giant.x + giant.r + 500, ey: giant.y, r: R },
      { name: 'grazing', x: mid.x - mid.r - 800, y: mid.y + (mid.r + R + 0.6) - 0.05, ex: mid.x + mid.r + 800, ey: mid.y + (mid.r + R + 0.6) - 0.05, r: R },
      { name: 'fast-sweep', x: 100, y: 100, ex: W - 100, ey: H - 100, r: R },
      // Boundary: segment starts outside the world (negative cell keys) and
      // flies into the leftmost static.
      { name: 'boundary', x: Math.min(-100, edge.x - edge.r - 1500), y: edge.y, ex: edge.x, ey: edge.y, r: R },
      { name: 'warp-arrival', x: small.x, y: small.y, ex: small.x, ey: small.y, r: small.r * 0.5 },
      { name: 'short-hop', x: mid.x - 300, y: mid.y - 300, ex: mid.x + 300, ey: mid.y + 300, r: 5 },
    ];
    const cand = [];
    for (const s of segs) {
      sp.staticSweptCandidates(s.x, s.y, s.ex, s.ey, s.r, cand);
      const inSet = new Set(cand);
      const ref = sp.bruteStaticHit(obs, s.x, s.y, s.ex, s.ey, s.r) || { t: Infinity, o: null };
      // Every brute hitter (t<=1) must be covered by the candidate set.
      let missed = 0, hitters = 0;
      for (const q of obs) {
        const t = sp.segCircle(s.x, s.y, s.ex, s.ey, q.x, q.y, q.r + s.r + 0.6);
        if (t <= 1) { hitters++; if (!inSet.has(q)) missed++; }
      }
      const hit = sp.staticHit(s.x, s.y, s.ex, s.ey, s.r);
      const tAgree = (ref.o === null && hit === null)
        || (ref.o !== null && hit !== null && Math.abs(ref.t - hit.t) <= 1e-9);
      // Non-tie winner identity: same object unless several share the min t.
      let sameWinner = true;
      if (ref.o && hit && hit.o !== ref.o) {
        const ht = sp.segCircle(s.x, s.y, s.ex, s.ey, hit.o.x, hit.o.y, hit.o.r + s.r + 0.6);
        sameWinner = Math.abs(ht - ref.t) <= 1e-9; // exact tie: earliest-in-order wins
      }
      out.cases.push({ name: s.name, hitters, cand: cand.length, missed, tAgree, sameWinner });
    }
  } catch (e) { out.fail = String((e && e.message) || e).slice(0, 300); }
  return out;
});
if (s1.fail) check('S1 static coverage evaluated', false, s1.fail);
else for (const c of s1.cases) {
  check(`S1 no missed candidates (${c.name})`, c.missed === 0, `hitters=${c.hitters} cand=${c.cand} missed=${c.missed}`);
  check(`S1 nearest-hit agreement (${c.name})`, c.tAgree && c.sameWinner, `tAgree=${c.tAgree} sameWinner=${c.sameWinner}`);
}

// S2 — tie determinism: repeat the grazing query; same object and same t.
const s2 = await p.evaluate(() => {
  const sp = vf().__spatial, out = { fail: '' };
  try {
    const { statics } = sp.world();
    const mid = [...statics].filter((o) => o.r > 60 && o.r < 400).sort((a, b) => a.x - b.x)[0]
      || statics[0];
    const R = 20, args = [mid.x - 2000, mid.y, mid.x + 2000, mid.y, R];
    const a = sp.staticHit(...args), c = sp.staticHit(...args);
    out.sameNull = (a === null) === (c === null);
    out.sameObj = a === null ? true : a.o === c.o;
    out.sameT = a === null ? true : a.t === c.t;
    out.t = a === null ? null : a.t;
  } catch (e) { out.fail = String((e && e.message) || e).slice(0, 200); }
  return out;
});
check('S2 tie determinism evaluated', !s2.fail, s2.fail || `t=${s2.t}`);
if (!s2.fail) {
  check('S2 repeated staticHit agrees (null/object/t)', s2.sameNull && s2.sameObj && s2.sameT,
    `null=${s2.sameNull} obj=${s2.sameObj} t=${s2.sameT}`);
}

// S3 — Grid vs CompactGrid parity (dense/sparse × size-class cells).
const s3 = await p.evaluate(() => {
  const sp = vf().__spatial, out = { runs: [], fail: '' };
  try {
    // Local LCG: never consume the game RNG.
    let s = 123456789;
    const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const mkItems = (n, spread) => {
      const arr = [];
      for (let i = 0; i < n; i++) {
        const cx = spread.cx + (rnd() - 0.5) * spread.w, cy = spread.cy + (rnd() - 0.5) * spread.h;
        arr.push({ id: 100000 + i, x: cx, y: cy, r: 5 + rnd() * 200, vx: 0, vy: 0 });
      }
      return arr;
    };
    const mkQueries = (n, spread) => {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push({ x: spread.cx + (rnd() - 0.5) * spread.w, y: spread.cy + (rnd() - 0.5) * spread.h, r: 50 + rnd() * 500 });
      }
      return arr;
    };
    const dense = { cx: 72000, cy: 42000, w: 1500, h: 1500 };
    const sparse = { cx: 72000, cy: 42000, w: 60000, h: 30000 };
    for (const [label, spread, cell] of [
      ['dense-64', dense, 64], ['dense-220', dense, 220], ['dense-360', dense, 360],
      ['sparse-64', sparse, 64], ['sparse-220', sparse, 220], ['sparse-360', sparse, 360],
    ]) {
      const rep = sp.benchmarkGridLayouts(mkItems(1500, spread), mkQueries(60, spread), cell);
      out.runs.push({
        label, match: rep.match, baseCand: rep.base.candidates, candCand: rep.compact.candidates,
        baseOcc: rep.base.maxOccupancy, candOcc: rep.compact.maxOccupancy,
        baseMs: +rep.base.queryMs.toFixed(3), candMs: +rep.compact.queryMs.toFixed(3),
      });
    }
  } catch (e) { out.fail = String((e && e.message) || e).slice(0, 300); }
  return out;
});
if (s3.fail) check('S3 grid comparison evaluated', false, s3.fail);
else for (const r of s3.runs) {
  check(`S3 candidate agreement (${r.label})`, r.match, `base=${r.baseCand} compact=${r.candCand}`);
  check(`S3 max occupancy exposed+equal (${r.label})`, r.baseOcc > 0 && r.baseOcc === r.candOcc,
    `occ=${r.baseOcc}/${r.candOcc} baseMs=${r.baseMs} compactMs=${r.candMs}`);
}

// S4 — island repair on live ships (save → pile → repair → verify → restore).
const s4 = await p.evaluate(() => {
  const sp = vf().__spatial, out = { fail: '', detail: '' };
  try {
    const w = sp.world();
    const alive = w.ships.filter((s) => s.alive && !s.transit && Number.isFinite(s.x));
    const fighters = alive.filter((s) => s.r < 20).slice(0, 12);
    const capital = alive.find((s) => s.r >= 60 && s.r < 300);
    if (fighters.length < 12 || !capital) { out.fail = 'SKIP-NEED: only ' + fighters.length + ' fighters / capital=' + !!capital; return out; }
    // Pile center: first candidate far from ships and statics (deterministic list).
    const spots = [[w.W / 2, w.H / 2], [w.W * 0.25, w.H * 0.3], [w.W * 0.75, w.H * 0.7], [w.W * 0.5, w.H * 0.2]];
    let cx = spots[0][0], cy = spots[0][1];
    for (const [px, py] of spots) {
      let ok = true;
      for (const s of alive) { if ((s.x - px) ** 2 + (s.y - py) ** 2 < 1200 ** 2) { ok = false; break; } }
      if (ok) for (const o of w.statics) { if ((o.x - px) ** 2 + (o.y - py) ** 2 < (o.r + 900) ** 2) { ok = false; break; } }
      if (ok) { cx = px; cy = py; break; }
    }
    const moved = [...fighters, capital];
    const saved = new Map(moved.map((s) => [s.id, [s.x, s.y, s.vx, s.vy, s.px, s.py, s.pvx, s.pvy]]));
    const pile = () => {
      fighters.forEach((s, i) => {
        // Dense pile: 8px lattice (fighter r=5.5 → guaranteed overlaps) plus a
        // zero-distance pair on slots 0/1; capital/fighter interface at +60.
        s.x = cx + (i % 4) * 8; s.y = cy + Math.floor(i / 4) * 8; s.vx = 0; s.vy = 0;
      });
      fighters[1].x = fighters[0].x; fighters[1].y = fighters[0].y;
      capital.x = cx + 60; capital.y = cy + 20; capital.vx = 0; capital.vy = 0;
      vf().__test.refreshSpatialIndex();
    };
    const residuals = () => {
      // Moved ships vs everything (solve predicate +1.2), counted per pair.
      const sg = sp.grids.sg(); let n = 0;
      const seen = new Set();
      for (const a of moved) {
        for (const q of sg.near(a.x, a.y, a.r + w.MAX_R + 4, [])) {
          if (q === a || !q.alive || q.transit) continue;
          const min = a.r + q.r + 1.2;
          if ((a.x - q.x) ** 2 + (a.y - q.y) ** 2 < min * min) {
            const key = a.id < q.id ? a.id + ':' + q.id : q.id + ':' + a.id;
            if (!seen.has(key)) { seen.add(key); n++; }
          }
        }
      }
      return n;
    };
    const snap = () => moved.map((s) => [s.id, s.x, s.y, s.vx, s.vy].join(',')).join(';');
    pile();
    const before = sp.collectContactIsland();
    out.islandSize = before ? before.length : 0;
    const verdict = sp.repairContactIsland();
    out.verdict = verdict;
    const rIsland = residuals(), snapIsland = snap();
    out.rIsland = rIsland;
    // Baseline for the same pile: global 3-pass solver. The island path must
    // never leave more overlaps (fallback routes to the same global solver).
    pile();
    sp.separateShips();
    const rGlobal = residuals(), snapGlobal = snap();
    out.rGlobal = rGlobal;
    // Determinism: same pile → same verdict, same residuals, same positions.
    pile();
    const verdict2 = sp.repairContactIsland();
    const rIsland2 = residuals(), snapIsland2 = snap();
    out.verdict2 = verdict2;
    // Exact restore + reindex.
    for (const s of moved) {
      const v = saved.get(s.id);
      s.x = v[0]; s.y = v[1]; s.vx = v[2]; s.vy = v[3]; s.px = v[4]; s.py = v[5]; s.pvx = v[6]; s.pvy = v[7];
    }
    vf().__test.refreshSpatialIndex();
    out.restored = moved.every((s) => {
      const v = saved.get(s.id);
      return s.x === v[0] && s.y === v[1] && s.vx === v[2] && s.vy === v[3];
    });
    out.sameAsGlobal = (verdict === 'fallback') ? (snapIsland === snapGlobal) : (rIsland === 0);
    out.deterministic = (verdict2 === verdict && rIsland2 === rIsland && snapIsland2 === snapIsland);
    out.detail = `island=${out.islandSize} verdict=${verdict}/${verdict2} rIsland=${rIsland} rGlobal=${rGlobal} restored=${out.restored}`;
  } catch (e) { out.fail = String((e && e.message) || e).slice(0, 300); }
  return out;
});
if (s4.fail) {
  if (String(s4.fail).startsWith('SKIP-NEED')) skip('S4 island repair (live pile)', s4.fail);
  else check('S4 island repair evaluated', false, s4.fail);
} else {
  check('S4 island collected (dense pile+capital+zero-distance)', (s4.islandSize || 0) >= 13, s4.detail);
  check('S4 never worse than global solver (residuals)', s4.rIsland <= s4.rGlobal, s4.detail);
  check('S4 fallback equals global / island fully resolves', s4.sameAsGlobal === true, s4.detail);
  check('S4 deterministic (same pile, same result)', s4.deterministic === true, s4.detail);
  check('S4 positions restored bit-exactly', s4.restored === true, s4.detail);
  check('S4 verdict island or fallback', s4.verdict === 'island' || s4.verdict === 'fallback', s4.detail);
}

// S5 — instrumentation shape.
const s5 = await p.evaluate(() => {
  const sp = vf().__spatial;
  try {
    const st = sp.spatialStats(), w = sp.world();
    return {
      ok: true, sgBuilds: st.sg.builds, sgOcc: st.sg.maxOccupancy,
      rgRev: st.rg.revision, rgCount: st.rg.count, staticsLen: w.statics.length,
      scans: st.safety.scans, islands: st.safety.islands,
      keys: Object.keys(st).sort().join(','),
    };
  } catch (e) { return { ok: false, err: String((e && e.message) || e).slice(0, 200) }; }
});
check('S5 spatialStats evaluated', !!s5.ok, s5.err || JSON.stringify(s5));
if (s5.ok) {
  check('S5 dynamic grids tracked (builds/occupancy)', s5.sgBuilds > 0 && s5.sgOcc > 0, `builds=${s5.sgBuilds} occ=${s5.sgOcc}`);
  check('S5 static revision tracked (count matches world)', s5.rgRev >= 1 && s5.rgCount === s5.staticsLen,
    `rev=${s5.rgRev} count=${s5.rgCount}/${s5.staticsLen}`);
  check('S5 safety counters present', Number.isInteger(s5.scans) && Number.isInteger(s5.islands),
    `scans=${s5.scans} islands=${s5.islands} keys=${s5.keys}`);
}

check('S6 zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('spatial regress');
await b.close(); applyExit();
