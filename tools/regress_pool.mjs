// regress_pool.mjs — VF-008 generation-safe projectile pool (test-only).
//
// Checks:
//   C1  __test.poolStats exists (RED before the VF-008 patch lands).
//   C2  CPU-mode heavy battle (fighters + capitals) for 1500 ticks:
//       poolStats().reused > 0, pooled >= 0, counters sane, all round/ship
//       positions finite, zero page/console errors.
//   C3  Golden parity: if tools/golden/rounds_cpu.json exists, run the SAME
//       deterministic scenario as tools/golden_rounds.mjs (imported from that
//       module so the suite and the capture can never drift apart) and assert
//       the fingerprint MATCHES. If the golden file is absent, SKIP with a
//       message; if the module is absent, an inline replica of the spec
//       (reset, mirrored 3-capital battle, 2400 steps) is used instead.
//   C3b Always-run self-consistency: the same deterministic scenario is run
//       twice; fingerprints must be identical even though the second run draws
//       recycled round objects from the warmed pool. Any stale-reference bug
//       that changes observable behavior fails this check.
//
// Run: node tools/regress_pool.mjs   (requires `node tools/serve.mjs` on
// http://127.0.0.1:${VF_PORT}/ ; CHROME_BIN / VF_BASE_URL via tools/harness.mjs).
// Software-rendering flags are used; the run is labeled software, never
// hardware GPU. The golden reference is forced-CPU; a non-CPU run skips
// C3/C3b (it can never legitimately match a forced-CPU capture).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, readBackendStatus, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN_PATH = path.join(HERE, 'golden', 'rounds_cpu.json');

// The canonical golden module (scenario + fingerprint recipe). Imported
// dynamically so a checkout without it degrades to SKIP/inline replica
// instead of a hard load failure.
let goldenMod = null;
try { goldenMod = await import('./golden_rounds.mjs'); }
catch (e) { console.log('golden module tools/golden_rounds.mjs not importable: ' + String((e && e.message) || e).slice(0, 180)); }

const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('pool regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();

await gotoApp(p, BASE);
await waitAppReady(p);

// Backend honesty: report the ACTUAL compute backend; force CPU mode for the
// golden checks (the suite never claims GPU from a flag run).
let backend = null;
try { backend = await selectComputeBackend(p, 'cpu'); }
catch (e) {
  console.log('compute select note: ' + String((e && e.message) || e).slice(0, 160));
  backend = await readBackendStatus(p);
}
logBackendStatus(backend, null, swiftShader);
const actualCompute = (backend && backend.compute && backend.compute.active) || 'unknown';
const cpuOk = actualCompute === 'cpu';
console.log('actual compute backend for this run: ' + actualCompute + (cpuOk ? '' : ' — WARNING: golden checks require forced CPU'));

// Freeze the RAF loop; determinism comes from __test.step(), never from timers.
await p.evaluate(() => vf().__test.pause(true));

// ------------------------------------------------------------------ helpers
async function resetWorld() {
  // #reset is the app's own reset hook; if a game action is deferred, wait for
  // it to land (sim/rounds return to zero) instead of stepping blind.
  await p.evaluate(() => document.getElementById('reset').click());
  try {
    await p.waitForFunction(
      "(()=>{const st=vf().__test.state();return st.sim===0&&st.rounds.length===0;})()",
      { timeout: 20000 });
    return true;
  } catch {
    return false;
  }
}

async function stepChunks(total, chunk = 600) {
  for (let done = 0; done < total; done += chunk) {
    const n = Math.min(chunk, total - done);
    await p.evaluate((k) => vf().__test.step(k), n);
  }
}

// ---- canonical scenario runner (shared golden module) -----------------------
// Returns {fingerprint, detail, meta}. Uses tools/golden_rounds.mjs when
// importable; otherwise the inline spec replica below.
async function runCanonicalScenario() {
  if (goldenMod) {
    const run = await goldenMod.captureScenario(p, errors);
    return { fingerprint: goldenMod.computeFingerprint(run.detail), detail: run.detail, meta: run };
  }
  return runSpecReplica();
}

// ---- inline replica of the golden scenario + recipe (only used when
// tools/golden_rounds.mjs is absent): reset, mirrored 3-capital battle around
// site 6, 2400 fixed 1/60 ticks in 300-tick chunks; same detail fields.
const REPLICA = Object.freeze({
  site: 6, steps: 2400, chunk: 300,
  caps: ['flagship', 'bastion', 'carrier'],
  offsets: [[760, -320], [1000, 60], [840, 520]],
  fightersPerSide: 6,
});

function canonicalizeLocal(value) {
  if (Array.isArray(value)) return value.map(canonicalizeLocal);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonicalizeLocal(value[key]);
    return out;
  }
  return value;
}

async function runSpecReplica() {
  await p.evaluate(() => {
    const btn = document.getElementById('reset');
    if (!btn) throw new Error('replica: #reset hook missing');
    btn.click();
  });
  await p.evaluate(() => vf().__test.pause(true));
  const planted = await p.evaluate((cfg) => {
    const t = vf().__test;
    const st = t.state();
    const site = st.sites[cfg.site];
    if (!site) throw new Error('replica: site ' + cfg.site + ' missing');
    const objs = [];
    for (let team = 0; team < 2; team++) {
      const dir = team ? 1 : -1;
      for (let i = 0; i < cfg.caps.length; i++) {
        const s = t.spawn(team, cfg.caps[i], site.x + cfg.offsets[i][0] * dir, site.y + cfg.offsets[i][1], false);
        if (!s) throw new Error('replica: spawn failed for team ' + team + ' ' + cfg.caps[i]);
        objs.push(s);
      }
      for (let i = 0; i < cfg.fightersPerSide; i++) {
        const a = i * 2.39996, rr = 70 + Math.sqrt(i) * 30;
        const s = t.spawn(team, 'fighter', site.x + dir * (620 + Math.cos(a) * rr), site.y + Math.sin(a) * rr, false);
        if (!s) throw new Error('replica: fighter spawn failed for team ' + team);
        objs.push(s);
      }
    }
    for (const s of objs) { s.objective = cfg.site; s.aiNext = st.sim + 5; }
    return { spawnCount: objs.length, ids: objs.map((s) => s.id), site: { x: site.x, y: site.y } };
  }, { site: REPLICA.site, caps: REPLICA.caps, offsets: REPLICA.offsets, fightersPerSide: REPLICA.fightersPerSide });
  let done = 0, maxRounds = 0;
  while (done < REPLICA.steps) {
    const n = Math.min(REPLICA.chunk, REPLICA.steps - done);
    await p.evaluate((k) => vf().__test.step(k), n);
    done += n;
    const snap = await p.evaluate(() => vf().__test.state().rounds.length);
    maxRounds = Math.max(maxRounds, snap);
  }
  const detail = await p.evaluate(() => {
    const t = vf().__test;
    const st = t.state();
    const ws = (vf().__wingSupport && vf().__wingSupport.stats) || {};
    const es = st.escalationStats || {};
    const pick = (obj, keys) => {
      const out = {};
      for (const k of keys) out[k] = obj && typeof obj[k] === 'number' ? obj[k] : null;
      return out;
    };
    return {
      kills: Array.isArray(st.kills) ? st.kills.slice() : [0, 0],
      combat: pick(st.combatStats, ['ricochets', 'penetrations', 'shieldHits', 'shieldBreaks', 'explosions', 'spall']),
      wing: pick(ws, ['proximityBursts', 'seekerShieldHits', 'droneImpacts', 'missilesIntercepted', 'seekerHits']),
      escalation: pick(es, ['shots', 'railShots', 'bioShots', 'clusters', 'children', 'combos', 'machineIntercepts', 'cancelled']),
      rounds: st.rounds.length,
      wrecks: st.wrecks.length,
      chips: st.chips.length,
      ships: st.ships.length,
      shipsAlive: st.ships.filter((s) => s.alive).length,
      sim: Math.round(st.sim * 1e6) / 1e6,
      rngState: t.rngState(),
    };
  });
  const invariants = await p.evaluate(() => vf().__test.invariants());
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify(canonicalizeLocal(detail))).digest('hex');
  return { fingerprint, detail, meta: { planted, maxRounds, invariants } };
}

function digest(fp) {
  return crypto.createHash('sha256').update(String(fp)).digest('hex').slice(0, 16);
}

// ------------------------------------------------------------------ C1
const hooks = await p.evaluate(() => {
  const t = vf().__test;
  return { poolStats: typeof t.poolStats, step: typeof t.step, state: typeof t.state };
});
check('C1 __test.poolStats exists', hooks.poolStats === 'function',
  'typeof poolStats=' + hooks.poolStats + ' (RED until VF-008 lands)');

// ------------------------------------------------------------------ C2
// CPU-mode heavy battle: fighters + capitals on both sides, 1500 ticks.
const c2reset = await resetWorld();
check('C2 reset applied before heavy battle', c2reset,
  c2reset ? 'sim=0, rounds=0' : '#reset did not settle within 20s');

const c2made = await p.evaluate(() => {
  const t = vf().__test;
  const X = 30000, Y = 30000;
  let made = 0;
  const put = (team, type, x, y) => { if (t.spawn(team, type, x, y, false)) made++; };
  for (const team of [0, 1]) {
    const m = team ? 1 : -1;
    put(team, 'battleship', X + m * 700, Y);
    put(team, 'cruiser', X + m * 1150, Y - 420);
    put(team, 'cruiser', X + m * 1150, Y + 420);
    for (let i = 0; i < 20; i++) {
      put(team, 'fighter', X + m * (350 + i * 20), Y + ((i % 10) - 4.5) * 95);
    }
  }
  return made;
});
check('C2 heavy-battle force spawned', c2made >= 40, 'spawned=' + c2made);

await stepChunks(1500);

const c2 = await p.evaluate(() => {
  const t = vf().__test, st = t.state();
  const ps = typeof t.poolStats === 'function' ? t.poolStats() : null;
  const inv = t.invariants();
  const finite = st.rounds.every((r) => [r.x, r.y, r.vx, r.vy].every(Number.isFinite));
  const ghosts = st.rounds.filter((r) => r._gone || r._intercepted).length;
  return { ps, inv, finite, ghosts, live: st.rounds.length, sim: +st.sim.toFixed(2) };
});
check('C2 poolStats shape', !!c2.ps && ['created', 'reused', 'pooled', 'retired'].every((k) => typeof c2.ps[k] === 'number'),
  JSON.stringify(c2.ps));
check('C2 retired rounds are actually reused (reused>0)', !!c2.ps && c2.ps.reused > 0,
  JSON.stringify(c2.ps));
check('C2 pool counters sane (non-negative; pooled within cap)',
  !!c2.ps && c2.ps.created >= 0 && c2.ps.reused >= 0 && c2.ps.pooled >= 0 && c2.ps.pooled <= 4096 && c2.ps.retired >= 0,
  JSON.stringify(c2.ps));
check('C2 heavy-battle invariants finite + zero overlap', c2.inv.finite && c2.inv.visualOverlapPairs === 0,
  JSON.stringify(c2.inv).slice(0, 200));
check('C2 all round positions finite after 1500 ticks', c2.finite,
  'liveRounds=' + c2.live + ' sim=' + c2.sim + ' backend=' + actualCompute);
check('C2 no tombstoned rounds left in rounds[]', c2.ghosts === 0, 'ghosts=' + c2.ghosts);
check('C2 zero page/console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

// ------------------------------------------------------------------ C3
// Golden parity against tools/golden/rounds_cpu.json (SKIP when absent).
// The scenario + fingerprint recipe come from tools/golden_rounds.mjs (the
// canonical producer) so the suite and the capture can never drift apart.
let golden = null;
if (fs.existsSync(GOLDEN_PATH)) {
  try {
    const text = fs.readFileSync(GOLDEN_PATH, 'utf8');
    golden = JSON.parse(text.trim().split(/\r?\n/).filter(Boolean).pop());
  } catch (e) { console.log('golden file unreadable/invalid: ' + e.message); golden = null; }
}

if (!golden) {
  skip('C3 golden parity (tools/golden/rounds_cpu.json)',
    'golden not captured yet — capture it first: node tools/golden_rounds.mjs > tools/golden/rounds_cpu.json');
} else if (typeof golden.fingerprint !== 'string') {
  check('C3 golden parity (tools/golden/rounds_cpu.json)',
    false, 'file present but not the single-JSON-line format with a string .fingerprint');
} else if (!cpuOk) {
  skip('C3 golden parity (forced-CPU golden vs non-CPU run)',
    'actual compute backend=' + actualCompute + ' — a non-CPU run can never legitimately match the forced-CPU capture');
} else {
  let c3 = null, c3err = '';
  try { c3 = await runCanonicalScenario(); }
  catch (e) { c3err = String((e && e.message) || e).slice(0, 300); }
  if (!c3) {
    check('C3 golden parity (pool reuse preserves the fingerprint)', false, 'scenario failed: ' + c3err);
  } else {
    const match = c3.fingerprint === golden.fingerprint;
    if (!match && golden.detail) {
      if (goldenMod && goldenMod.printDetailDiff) {
        goldenMod.printDetailDiff('golden', golden.detail, 'current', c3.detail);
      } else {
        console.log('golden.detail=' + JSON.stringify(golden.detail));
        console.log('observed.detail=' + JSON.stringify(c3.detail));
      }
    }
    check('C3 golden parity (pool reuse preserves the fingerprint)', match,
      match ? ('fingerprint=' + c3.fingerprint + ' maxRounds=' + (c3.meta && c3.meta.maxRounds))
        : ('MISMATCH golden=' + golden.fingerprint + ' observed=' + c3.fingerprint
          + ' (goldenSha=' + digest(golden.fingerprint) + ' observedSha=' + digest(c3.fingerprint) + ')'));
    console.log('     fingerprint: ' + c3.fingerprint);
  }
}

// C3b — self-consistency: identical canonical scenario twice in one session;
// the second run reuses objects recycled by the first. Behavior (and
// fingerprint) must not change.
if (!cpuOk) {
  skip('C3b deterministic scenario self-consistency', 'requires forced CPU mode; actual=' + actualCompute);
} else {
  let runA = null, runB = null, err = '';
  try { runA = await runCanonicalScenario(); runB = await runCanonicalScenario(); }
  catch (e) { err = String((e && e.message) || e).slice(0, 300); }
  const same = !!(runA && runB && runA.fingerprint === runB.fingerprint);
  check('C3b deterministic scenario self-consistency (reuse must not change behavior)', same,
    same ? ('both runs fingerprint=' + runA.fingerprint)
      : ('err=' + err + ' shaA=' + (runA ? digest(runA.fingerprint) : 'none')
        + ' shaB=' + (runB ? digest(runB.fingerprint) : 'none')));
  const after = await p.evaluate(() => {
    const t = vf().__test;
    return typeof t.poolStats === 'function' ? t.poolStats() : null;
  });
  console.log('pool stats after C3b: ' + JSON.stringify(after));
}

check('zero page/console errors (final)', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('pool regress');
await b.close();
applyExit();
