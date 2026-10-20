// perf_fixtures.mjs — deterministic performance fixtures + evidence recorder (VF-003).
//
//   node tools/perf_fixtures.mjs [fixture] [baseUrl] [--chrome=PATH] [--repeat=N]
//   CHROME_BIN env (harness convention; CHROME also accepted) overrides the
//   Chrome path. VF_BASE_URL env (or VF_PORT-derived default) overrides baseUrl.
//
//   fixture : opening | dense-fleet | projectile-heavy | machine-production | destruction | large-fleet | all (default)
//   baseUrl : game server URL (default http://127.0.0.1:8742/)
//
// What it does, per fixture:
//   1. Sets factions through the real <select> controls (#humanFaction/#enemyFaction +
//      change event), exactly as a player would. setFaction() is NOT on __test, so the
//      selects are the only game-code-approved path and hard-reset the world.
//   2. Clicks #reset (reseeds the sim RNG), pauses the RAF loop, spawns fixed
//      populations at fixed coordinates via __test.spawn, advances with __test.step.
//   3. Measures with the existing __test.bench(sims, frames) hook — REPEAT times
//      (default 3), each sample from a FRESH setup so every sample starts from the
//      same deterministic state. Reports min/median/max per metric (never p99 —
//      three samples cannot support it) and stores the raw arrays.
//   4. When the app exposes the OPT-IN stage recorder (vf().__test.perf), arms it
//      with perf(true) — enable + counter reset — before each fixture's measurement
//      phase, fetches the raw report with perf() after the REPEAT benches into
//      evidence.stageStats (stored verbatim; stage percentiles stay
//      recorder-computed, never recomputed here), then disarms it with perf(false)
//      so normal runs pay nothing. Missing hook: skip with a note, never crash.
//   5. Writes one JSON evidence file to tools/perf_evidence/<date>-<commit>.json
//      and prints a readable summary table.
//
// Game-code changes: NONE. This file only drives existing hooks/selects/buttons.
//
// SEED HONESTY: the sim RNG seed is fixed at 79321 inside reset() (03-main.js) and no
// hook sets it to an arbitrary value. Determinism here means "same reset seed +
// same setup + same step counts", NOT "user-chosen seed". The evidence file records
// seed.value=79321 with controllable:false.
//
// BACKEND HONESTY: headless Chrome + SwiftShader runs are SOFTWARE rendering/compute.
// Requested selections and ACTUAL backends are recorded separately from
// __graphics.status() / __compute.status(). Never present these numbers as hardware
// performance; label hardware runs as unverified unless run on a physical GPU.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const EVIDENCE_DIR = path.resolve(process.env.VF_EVIDENCE_DIR || path.join(HERE, 'perf_evidence'));

// ---------------------------------------------------------------- CLI ----
const argv = process.argv.slice(2);
const positional = argv.filter(a => !a.startsWith('--'));
const opt = (name, def) => {
  const f = argv.find(a => a.startsWith(name + '='));
  return f ? f.slice(name.length + 1) : def;
};
const FIXTURE_ARG = (positional[0] || 'all').toLowerCase();
const VF_PORT = Number(process.env.VF_PORT || 8742);
const BASE_URL = positional[1] || process.env.VF_BASE_URL || `http://127.0.0.1:${VF_PORT}/`;
const CHROME = opt('--chrome', process.env.CHROME_BIN || process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const REPEAT = Math.max(1, Number(opt('--repeat', process.env.VF_REPEAT || 3)) || 3);
const VIEWPORT = { width: 1280, height: 800 };
// Must match `const W=144000,H=84000,CX=W/2,CY=H/2` in modular/js/03-main.js.
const WORLD = { W: 144000, H: 84000, CX: 72000, CY: 42000 };

// -------------------------------------------------------- fixtures ----
const FIXTURES = {
  'opening': {
    description: 'Default campaign (aegis vs xenohive), reset + short fixed steps.',
    factions: ['aegis', 'xenohive'],
    preSteps: 300, sims: 600, frames: 180,
  },
  'dense-fleet': {
    description: 'Fixed capital + fighter populations spawned per team at fixed coords, then steps.',
    factions: ['aegis', 'xenohive'],
    preSteps: 600, sims: 600, frames: 180,
  },
  'projectile-heavy': {
    description: 'Opposing battleships spawned in gun range; stepped until rounds exceed threshold.',
    factions: ['aegis', 'xenohive'],
    preSteps: 0, sims: 400, frames: 120,
    roundThreshold: 100, maxStepChunks: 40, chunkSteps: 60,
  },
  'machine-production': {
    description: 'Enemy faction machine via select + team-1 carrier spawn + long production steps.',
    factions: ['aegis', 'machine'],
    preSteps: 1800, sims: 600, frames: 180,
  },
  'destruction': {
    description: 'Close battleship duel + large damageHull hits via hook, then settling steps.',
    factions: ['aegis', 'xenohive'],
    preSteps: 600, sims: 600, frames: 180,
    damageEnergy: 20000,
  },
  'large-fleet': {
    description: 'Open-space arena, 5,000 ships (2,500/side via __v3.start scene), close approach (600 steps), then bench. Resident-baseline fixture: expected to miss frame budget on the hybrid path.',
    factions: ['aegis', 'machine'],
    arena: true, ships: 5000, seed: 79321,
    preSteps: 600, sims: 600, frames: 180,
  },
};
const NAMES = Object.keys(FIXTURES);
const WANTED = FIXTURE_ARG === 'all' ? NAMES
  : NAMES.includes(FIXTURE_ARG) ? [FIXTURE_ARG]
  : null;
if (!WANTED) {
  console.error(`unknown fixture "${FIXTURE_ARG}" — want one of: ${NAMES.join(', ')}, all`);
  process.exit(2);
}

// This function is serialized into the page (page.evaluate(fn, spec)), so it must
// be fully self-contained: no Node closures, everything comes via `spec`.
function __fixtureSample(spec) {
  const el = document.getElementById('vf');
  const T = el.__test;
  const CX = spec.world.CX, CY = spec.world.CY;
  const trace = [];
  const info = {};
  // The harness awaits page.evaluate(__fixtureSample, spec), so returning a
  // promise from the arena branch below is fine (puppeteer awaits it).
  const finish = () => {
    const st = T.state();
    const settings = {
      factionChoice: { ...st.factionChoice },
      factionNames: [...st.FACTIONS],
      options: {
        speed: st.options.speed, production: st.options.production,
        reinforce: st.options.reinforce, interval: st.options.interval,
        director: st.options.director,
      },
    };
    const bench = T.bench(spec.sims, spec.frames); // 120 warmup steps inside; restores pause
    return { trace, info, settings, bench };
  };
  const runArena = async () => {
    const G = el.__v3;
    const total = spec.ships, per = total / 2;
    const rows = Math.ceil(per / 100), last = per - (rows - 1) * 100;
    const mk = (faction, cls) => {
      const bp = el.__shipyard.preset(faction, cls);
      const arr = [];
      for (let i = 0; i < rows; i++) arr.push({ blueprint: bp, count: i === rows - 1 ? last : 100 });
      return arr;
    };
    await G.start({
      ...G.configuration(), map: 'open-space',
      defender: spec.factions[0], attacker: spec.factions[1],
      seed: spec.seed, production: false, reinforceDefender: false, reinforceAttacker: false,
      scene: { version: 1, formation: 'line', distance: 2400, teams: [mk(spec.factions[0], 'fighter'), mk(spec.factions[1], 'fighter')] },
    });
    T.pause(true);
    trace.push('arena:open-space ships=' + total + ' seed=' + spec.seed);
    info.arenaShips = T.state().ships.filter(s => s.alive).length;
    T.step(spec.preSteps);
    info.spawnedOk = info.arenaShips; info.spawnedFail = 0;
    return finish();
  };
  if (spec.arena) return runArena();
  T.pause(true);
  const setSel = (id, val) => {
    const el = document.getElementById(id);
    if (!el) { trace.push(id + ':MISSING'); return; }
    if (el.value !== val) {
      el.value = val;
      el.dispatchEvent(new Event('change', { bubbles: true })); // -> setFaction(team, val, hardReset=true)
      trace.push(id + ':set=' + val);
    } else trace.push(id + ':kept=' + val);
  };
  setSel('humanFaction', spec.factions[0]);
  setSel('enemyFaction', spec.factions[1]);
  T.pause(true);
  document.getElementById('reset').click(); // deterministic reseed (seed=79321) + clean world
  T.pause(true);
  let spawnedOk = 0, spawnedFail = 0;
  const put = (team, type, x, y) => {
    const s = T.spawn(team, type, x, y, false); // warp=false: placed immediately, no transit
    if (s) spawnedOk++; else spawnedFail++;
    return s;
  };
  if (spec.name === 'dense-fleet') {
    const capitals = ['battleship', 'battleship', 'cruiser', 'cruiser',
      'destroyer', 'destroyer', 'frigate', 'frigate', 'carrier'];
    for (const team of [0, 1]) {
      const bx = CX + (team ? 9000 : -9000), by = CY + (team ? 3000 : -3000);
      let k = 0;
      for (const t of capitals) {
        put(team, t, bx + (k % 3) * 1200 - 1200, by + Math.floor(k / 3) * 1400 - 1400);
        k++;
      }
      // Deterministic golden-angle fighter ring (no Math.random: reset-seed RNG stays untouched).
      for (let i = 0; i < 24; i++) {
        const a = i * 2.39996, rr = 400 + Math.sqrt(i) * 260;
        put(team, 'fighter', bx + Math.cos(a) * rr, by + Math.sin(a) * rr);
      }
    }
    T.step(spec.preSteps);
    info.spawnedOk = spawnedOk; info.spawnedFail = spawnedFail;
  } else if (spec.name === 'projectile-heavy') {
    const a = put(0, 'battleship', CX - 700, CY);
    const b = put(1, 'battleship', CX + 700, CY); // ~1400 apart: inside capital gun range
    if (a && b) { a.order = { kind: 'attack', id: b.id }; b.order = { kind: 'attack', id: a.id }; a.target = b; b.target = a; }
    let stepped = 0, rounds = 0;
    for (let c = 0; c < spec.maxStepChunks; c++) {
      T.step(spec.chunkSteps);
      stepped += spec.chunkSteps;
      rounds = T.state().rounds.length;
      if (rounds >= spec.roundThreshold) break;
    }
    info.stepped = stepped; info.roundsBeforeBench = rounds;
    info.thresholdMet = rounds >= spec.roundThreshold;
    info.spawnedOk = spawnedOk; info.spawnedFail = spawnedFail;
  } else if (spec.name === 'machine-production') {
    const c = put(1, 'carrier', CX + 6000, CY + 2000);
    info.carrierSpawned = !!c;
    info.spawnedOk = spawnedOk; info.spawnedFail = spawnedFail;
    T.step(spec.preSteps); // let machine production governors build waves
  } else if (spec.name === 'destruction') {
    const a = put(0, 'battleship', CX - 400, CY);
    const b = put(1, 'battleship', CX + 400, CY);
    let hits = 0;
    for (const s of [a, b]) {
      if (s) { T.damageHull(s, s.x, s.y, spec.damageEnergy, 1, 0, 'shell', -1); hits++; }
    }
    info.directHits = hits;
    info.wrecksBeforeSteps = T.state().wrecks.length;
    T.step(spec.preSteps); // duel + wreck settling
    info.wrecksAfterSteps = T.state().wrecks.length;
    info.spawnedOk = spawnedOk; info.spawnedFail = spawnedFail;
  } else { // opening
    T.step(spec.preSteps);
  }
  return finish();
}

// ------------------------------------------------------------ stats ----
const min = a => Math.min(...a);
const max = a => Math.max(...a);
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const stats3 = a => ({ min: min(a), median: median(a), max: max(a), n: a.length, raw: a.slice() });

// -------------------------------------------------------------- run ----
const git = (args, fallback) => {
  try { return execSync(args, { cwd: REPO, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || fallback; }
  catch { return fallback; }
};
const commitHash = git('git rev-parse HEAD', 'unknown');
const commitShort = commitHash !== 'unknown' ? git('git rev-parse --short HEAD', commitHash.slice(0, 12)) : 'unknown';
const gitDirty = git('git status --porcelain', '') !== '';

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: VIEWPORT.width, height: VIEWPORT.height });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.evaluateOnNewDocument(() => { globalThis.vf = () => document.getElementById('vf'); });

try {
  await page.goto(BASE_URL, { waitUntil: 'load', timeout: 90000 });
} catch (e) {
  console.error(`cannot reach ${BASE_URL} — start the server first (node tools/serve.mjs). ${e.message}`);
  await browser.close();
  process.exit(2);
}
await page.waitForFunction('vf() && vf().__test && vf().__test.bench && vf().__graphics', { timeout: 90000 });
// Stage stats are OPT-IN (vf().__test.perf) and may be absent on older builds:
// probe once here, skip with a note, never crash.
const hasPerfHook = await page.evaluate(() => {
  const t = vf() && vf().__test;
  return !!(t && typeof t.perf === 'function');
});
if (!hasPerfHook) console.log('note: vf().__test.perf hook absent — stage stats skipped (recorder is opt-in; run otherwise unaffected).');
const perfToggle = async on => {
  try { return await page.evaluate(enabled => vf().__test.perf(enabled), on); }
  catch { return null; }
};
// JIT/sprite warm-up (mirrors perf_bench.mjs); never recorded.
await page.evaluate(() => {
  vf().__test.pause(true);
  document.getElementById('reset').click();
  vf().__test.pause(true);
  vf().__test.bench(600, 180);
});

const capturedAt = new Date().toISOString();
const meta = await page.evaluate(() => ({
  userAgent: navigator.userAgent,
  dpr: window.devicePixelRatio || 1,
  inner: { w: window.innerWidth, h: window.innerHeight },
  renderer: vf().__graphics.status(),
  simulation: vf().__compute.status(),
}));
const browserVersion = await browser.version();

const results = {};
const stageStats = {}; // raw vf().__test.perf() reports per fixture; stored verbatim, never recomputed
let failed = 0;
for (const name of WANTED) {
  const spec = { name, world: WORLD, ...FIXTURES[name] };
  const samples = [];
  let stageReport = null;
  let perfArmed = false;
  let benchOk = true;
  if (hasPerfHook) {
    const armed = await perfToggle(true); // enable + reset counters for this fixture's measurement phase
    perfArmed = armed === true;
    if (!perfArmed) console.log(`note: vf().__test.perf(true) not confirmed for "${name}" (got ${JSON.stringify(armed)}) — stage stats skipped for this fixture`);
  }
  try {
    for (let k = 0; k < REPEAT; k++) {
      const r = await page.evaluate(__fixtureSample, spec); // fresh deterministic setup each sample
      samples.push(r);
    }
    if (perfArmed) {
      try { stageReport = await page.evaluate(() => vf().__test.perf()); } // raw report; percentiles stay recorder-computed
      catch (e) { console.log(`note: vf().__test.perf() read failed for "${name}": ${e.message} — stage stats skipped for this fixture`); }
    }
  } catch (e) {
    console.error(`FAIL ${name}: ${e.message}`);
    failed++;
    benchOk = false;
  }
  if (perfArmed) await perfToggle(false); // disarm after fetch — and on the failure path — so normal runs pay nothing
  if (!benchOk) continue;
  if (stageReport) stageStats[name] = stageReport;
  const S = field => stats3(samples.map(s => s.bench[field]));
  results[name] = {
    description: FIXTURES[name].description,
    setup: {
      factions: FIXTURES[name].factions,
      preSteps: FIXTURES[name].preSteps,
      sims: FIXTURES[name].sims, frames: FIXTURES[name].frames,
      ...(FIXTURES[name].arena ? {
        arena: true,
        ships: FIXTURES[name].ships,
        seed: FIXTURES[name].seed,
      } : {}),
      ...(FIXTURES[name].roundThreshold ? {
        roundThreshold: FIXTURES[name].roundThreshold,
        maxStepChunks: FIXTURES[name].maxStepChunks, chunkSteps: FIXTURES[name].chunkSteps,
      } : {}),
      ...(FIXTURES[name].damageEnergy ? { damageEnergy: FIXTURES[name].damageEnergy } : {}),
      viewport: { ...VIEWPORT },
    },
    seed: { value: 79321, controllable: false, note: 'reset() reseeds to 79321; no hook sets an arbitrary seed' },
    settings: samples[0].settings,
    setupTrace: samples.map(s => s.trace),
    setupInfo: samples.map(s => s.info),
    samples: samples.map(s => s.bench),
    stats: {
      simMsPerTick: S('simMsPerTick'),
      renderMsPerFrame: S('renderMsPerFrame'),
      hudMsPerCall: S('hudMsPerCall'),
      ships: S('ships'), rounds: S('rounds'), wrecks: S('wrecks'),
    },
    benchWorld: samples[0].bench.world,
  };
}
await browser.close();

// ---------------------------------------------------------- evidence ----
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const stamp = capturedAt.slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : '')); // YYYYMMDD-HHMMSS
const evidencePath = path.join(EVIDENCE_DIR, `${stamp}-${commitShort}.json`);
const evidence = {
  tool: 'tools/perf_fixtures.mjs (VF-003)',
  capturedAt,
  commit: { hash: commitHash, short: commitShort, dirtyWorktree: gitDirty },
  browser: { version: browserVersion, userAgent: meta.userAgent, headless: true },
  viewport: { requested: { ...VIEWPORT }, actualInner: meta.inner },
  dpr: meta.dpr,
  backends: {
    renderer: {
      requested: meta.renderer.preference, actual: meta.renderer.active,
      reason: meta.renderer.reason, adapter: meta.renderer.adapter || null,
    },
    simulation: {
      requested: meta.simulation.preference, actual: meta.simulation.active,
      reason: meta.simulation.reason,
    },
  },
  seed: { value: 79321, controllable: false, note: 'reset() reseeds to 79321; no hook sets an arbitrary seed' },
  samplesPerFixture: REPEAT,
  estimation: 'min/median/max over samples; no p99 (3 samples cannot support tail claims)',
  fixtures: results,
  stageStats,
  errors: { count: errors.length, messages: errors.slice(0, 20) },
  notes: [
    'Headless Chrome + SwiftShader runs are SOFTWARE rendering/compute — never hardware performance.',
    'Each sample re-runs setup (factions via selects, reset, spawns, steps) so samples share one deterministic start.',
    'bench() includes 120 warmup steps internally; a separate unrecorded warm-up precedes all fixtures.',
    `World constants assumed CX=${WORLD.CX} CY=${WORLD.CY} (W=${WORLD.W} H=${WORLD.H}); benchWorld in each fixture verifies.`,
    ...(hasPerfHook
      ? ['stageStats[<fixture>] is the raw vf().__test.perf() report for each fixture that completed with the recorder armed (perf(true) before the REPEAT benches, perf() after, perf(false) to leave it off); stage percentiles are recorder-computed — the harness never recomputes them.']
      : ['vf().__test.perf stage recorder hook absent on this app build — stage stats skipped (stageStats stays empty); all other evidence is unchanged (recorder is opt-in; run otherwise unaffected).']),
  ],
};
fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');

// ------------------------------------------------------------ table ----
const f3 = v => v.toFixed(3);
console.log(`\nperf fixtures: ${WANTED.join(', ')}  (repeat=${REPEAT})  commit=${commitShort}${gitDirty ? ' (dirty)' : ''}`);
console.log(`browser: ${browserVersion}  dpr=${meta.dpr}  viewport=${VIEWPORT.width}x${VIEWPORT.height}`);
console.log(`renderer: requested=${meta.renderer.preference} actual=${meta.renderer.active} | ` +
  `simulation: requested=${meta.simulation.preference} actual=${meta.simulation.active}`);
console.log('fixture'.padEnd(20) + 'sim ms/tick (min/med/max)'.padEnd(32) +
  'render ms/frame'.padEnd(24) + 'hud ms/call'.padEnd(22) + 'ships rounds wrecks');
for (const name of WANTED) {
  const r = results[name];
  if (!r) { console.log(name.padEnd(20) + 'FAILED'); continue; }
  const s = r.stats;
  console.log(
    name.padEnd(20) +
    `${f3(s.simMsPerTick.min)}/${f3(s.simMsPerTick.median)}/${f3(s.simMsPerTick.max)}`.padEnd(32) +
    `${f3(s.renderMsPerFrame.min)}/${f3(s.renderMsPerFrame.median)}/${f3(s.renderMsPerFrame.max)}`.padEnd(24) +
    `${f3(s.hudMsPerCall.min)}/${f3(s.hudMsPerCall.median)}/${f3(s.hudMsPerCall.max)}`.padEnd(22) +
    `${s.ships.median} ${s.rounds.median} ${s.wrecks.median}` +
    `   setup=${JSON.stringify(r.setupInfo[0])}`,
  );
}
console.log(`evidence: ${evidencePath}`);
console.log(`backend errors: ${errors.length}`);
if (errors.length) console.log(errors.slice(0, 5).join('\n'));
process.exitCode = (failed || errors.length) ? 1 : 0;
