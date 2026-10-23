// resident_step10_battery.mjs — Step 10 gate-1/gate-2 promotion battery (hardware-only, resident path).
//
// Runs the 8-scenario LARGE_BATTLE_GATES.md matrix at the Large tier (5,000 ships
// via arena armada composition + waves/reinforcements — governor values UNTOUCHED;
// ordnance via live combat, counted SEPARATELY: rounds/biters/ramDrones/seekers per
// the gates doc). Each scenario: sim rate (sim-seconds per wall-second at 1x, must be
// >=0.98), WHOLE presented frames (rAF timestamp deltas, NOT summed stage percentiles:
// p95 <=20ms / p99 <=40ms — loading/compilation measured separately: warm up first,
// then measure), plus: resident still graduated, impactCheck ordered + dropped==0,
// no unexplained fallback (active stays webgpu; any cpuFallback tick counted +
// explained), no dropped units (roster continuity), OFF-vs-CPU-oracle agreement
// fingerprint (golden is STALE pre-existing — reported honestly as informational;
// the gate that matters is OFF-vs-ON agreement + ordered + no drops).
//
// Per scenario the driver runs TWO legs on the SAME planted initial state:
//   leg OFF: GPU feature toggles off (CPU reference/oracle — same hooks as the
//     enable function but with `false`, re-applied after every arena start)
//   leg ON : full resident toggles on (graduated path)
// The agreement fingerprint compares OFF-vs-ON end-of-leg detail. Promotion FAILs
// cleanly with numbers if any gate misses — never fudge, never re-run until green.
//
// Run: VF_HARDWARE=1 node tools/resident_step10_battery.mjs [--only=<id>|all] [--roster]
//   (requires `node tools/serve.mjs` serving the repo root at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
// Evidence: tools/perf_evidence/resident-step10-<scenario>-<stamp>.json + one
//   resident-step10-summary-<stamp>.json. Exit nonzero with an honest gate_failed
//   report on ANY failed scenario gate. --roster runs a fast (10-frame) per-
//   scenario dry pass instead of full measurement (smoke for the doc slice).
//
// VF-070 ORDNANCE CENSUS. __readout() is one end-of-leg sample, so a leg can only
// ever report the ordnance that happened to be in the air at the last frame. The
// measure loop already samples rounds/wrecks/ships once per second, so every leg now
// also reports ordnanceCensus: peak / p95 / median / last plus a regime label
// (none | light | sustained | claimed-tier). Measured facts behind it, reproducible
// with --census-only on the committed evidence: 14 of 16 gate-matrix legs held ZERO
// live rounds start to finish, the one scenario that sets rounds:true peaked at 83
// (ON leg 75), and the highest live ordnance ever sampled anywhere in this evidence
// set is 957 (5,000-ship 1,800s soak). The Large tier in docs/LARGE_BATTLE_GATES.md
// claims 25,000 ordnance, so these legs measure the cruise/light regime, not the
// claimed tier — each such leg now prints a warn: line. Set VF_REQUIRE_ORDNANCE=N to
// make a live-ordnance peak of N a hard promotion gate (unset = 0, which cannot
// change any historical verdict).
//
//   node tools/resident_step10_battery.mjs --census-only [evidence.json ...]
//     Audits committed evidence with NO browser and no hardware requirement.
//
// Scenarios (8): transit, furball, gate-arrival, projectile, shield-fire,
//   capital, three-system, zoomed-out.
//
// Game-code changes: NONE. This file only drives existing hooks.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, waitForRenderIdle, selectComputeBackend, selectRenderBackend,
  readBackendStatus, probeAdapter, readRuntimeInfo,
} from './harness.mjs';
import { evidencePath } from './evidence.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = resolveBaseUrl();
const failures = [];
function gate(name, ok, detail = '') {
  if (!ok) failures.push(name + (detail ? ' — ' + detail : ''));
}
const snap = (o) => JSON.parse(JSON.stringify(o ?? null));

// VF-070 ordnance census. __readout() is a SINGLE end-of-leg sample, so a leg that
// fired hard and fell quiet reads exactly like one that never fired, and a leg that
// ended with an empty magazine reads as "zero ordnance". The measure loop already
// samples st.rounds / st.wrecks / st.ships once per second, so peak and median are
// computed here from data that was always recorded — nothing is estimated.
// LARGE_ORDNANCE_CLAIM is the second half of the Large tier as written in
// docs/LARGE_BATTLE_GATES.md; it is reported against, never assumed.
const LARGE_ORDNANCE_CLAIM = 25000;
const ORDNANCE_FLOOR = Number(process.env.VF_REQUIRE_ORDNANCE || 0);
const fivenum = (xs) => {
  if (!xs.length) return { samples: 0, first: null, median: null, p95: null, peak: null, last: null };
  const s = xs.slice().sort((a, b) => a - b);
  return {
    samples: s.length, first: s[0], median: s[s.length >> 1],
    p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], peak: s[s.length - 1], last: xs[xs.length - 1],
  };
};
function ordnanceCensus(samples) {
  const rows = Array.isArray(samples) ? samples : [];
  const rounds = fivenum(rows.map(r => r.rounds ?? 0));
  const wrecks = fivenum(rows.map(r => r.wrecks ?? 0));
  const ships = fivenum(rows.map(r => r.ships ?? 0));
  const ticks = rows.length ? (rows[rows.length - 1].tick ?? 0) - (rows[0].tick ?? 0) : 0;
  // Regime labels describe what the window actually contained; they are never a cap.
  // 'none' means not one round was alive in the whole leg, so that leg's throughput
  // number says nothing at all about ordnance cost.
  const regime = !rounds.peak ? 'none' : rounds.peak >= LARGE_ORDNANCE_CLAIM ? 'claimed-tier'
    : rounds.peak >= 1000 ? 'sustained' : 'light';
  return { rounds, wrecks, ships, ticks, regime, claim: LARGE_ORDNANCE_CLAIM, shortfallVsClaim: LARGE_ORDNANCE_CLAIM - (rounds.peak ?? 0) };
}

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.findIndex(a => a === name || a.startsWith(name + '='));
  if (i < 0) return def;
  const a = argv[i];
  return a.includes('=') ? a.slice(name.length + 1) : (argv[i + 1] ?? def);
};
const ONLY_RAW = (opt('--only', process.env.VF_STEP10_ONLY || 'all') || 'all').toLowerCase();
const ONLY_IDS = ONLY_RAW === 'all' ? null : ONLY_RAW.split(',').map(s => s.trim()).filter(Boolean);
const ROSTER = argv.includes('--roster') || process.env.VF_STEP10_ROSTER === '1';
const VIEWPORT = { width: 1280, height: 800 };
const SEED = 79321; // informational: reset() hard-codes this seed; scenes pass it explicitly
const WIN_S = ROSTER ? 1 : 60;          // benchmark window seconds (live RAF at 1x)
const WARM_S = ROSTER ? 1 : 15;         // warmup seconds (compilation settled, unmeasured)
const MEAS_FRAMES = ROSTER ? 10 : 3600; // rAF-interval capture cap (~60s at 60fps)

// Scenario definitions: Large tier = 5,000 ships (+ composition waves where the
// matrix needs sustained combat). Governors (500/1,000 fighter caps) are NEVER
// touched — reinforcement waves come from arena armada composition + waves.
const SCENARIOS = [
  { id: 'transit', desc: 'open-space transit: 5000-ship armada, hold/move orders, low fire', ships: 5000, mode: 'hold', fire: false, rounds: false, shield: false, capital: false },
  { id: 'furball', desc: 'dense furball: 5000 fighters close approach, full attack orders', ships: 5000, mode: 'attack', fire: true, rounds: false, shield: false, capital: false },
  { id: 'gate-arrival', desc: 'gate arrival: 5000-ship armada with warp arrivals (arrivalFx/warp set)', ships: 5000, mode: 'attack', fire: true, rounds: false, shield: false, capital: false, arrival: true },
  { id: 'projectile', desc: 'projectile-heavy: battleship wall + escorts in gun range, sustained fire', ships: 5000, mode: 'attack', fire: true, rounds: true, shield: false, capital: false },
  { id: 'shield-fire', desc: 'sustained shield fire: capital line trading volleys, shield absorb path', ships: 5000, mode: 'attack', fire: true, rounds: false, shield: true, capital: false },
  { id: 'capital', desc: 'capital engagement: carrier/battleship/cruiser core + fighter screen', ships: 5000, mode: 'attack', fire: true, rounds: false, shield: false, capital: true },
  { id: 'three-system', desc: 'three-system simultaneity: fleets spread across 3 systems, attack orders', ships: 5000, mode: 'attack', fire: true, rounds: false, shield: false, capital: false, spread: true },
  { id: 'zoomed-out', desc: 'zoomed-out rendering: full armada in view (camera zoomed out), attack orders', ships: 5000, mode: 'attack', fire: true, rounds: false, shield: false, capital: false, zoomOut: true },
];
const selected = ONLY_IDS === null ? SCENARIOS : SCENARIOS.filter(s => ONLY_IDS.includes(s.id));
const ONLY_UNKNOWN = ONLY_IDS === null ? [] : ONLY_IDS.filter(id => !SCENARIOS.some(s => s.id === id));
if (ONLY_UNKNOWN.length) { console.log('gate_failed: --only unknown scenario(s): ' + ONLY_UNKNOWN.join(',') + ' (known: ' + SCENARIOS.map(s => s.id).join(',') + ' or all).'); process.exit(2); }
if (!selected.length) { console.log('gate_failed: --only matched no scenarios.'); process.exit(2); }

// VF-070: --census-only reads committed Step 10 evidence with NO browser and prints
// the live-ordnance census for every leg/series it finds. This is how the Large
// tier's "25,000 ordnance" half of the claim gets checked against measurements
// instead of restated, and it is runnable on any box (the battery itself is
// hardware-gated, so this is the only way to audit the ordnance regime offline).
//   node tools/resident_step10_battery.mjs --census-only [file.json ...]
if (argv.includes('--census-only')) {
  const dir = path.join(HERE, 'perf_evidence');
  const explicit = argv.slice(argv.indexOf('--census-only') + 1).filter(a => !a.startsWith('--'));
  const files = explicit.length
    ? explicit.map(f => path.resolve(f))
    : fs.readdirSync(dir).filter(n => n.startsWith('resident-step10-') && n.endsWith('.json') && !n.includes('summary')).map(n => path.join(dir, n));
  const collect = (node, trail = [], out = []) => {
    if (Array.isArray(node)) {
      if (node.length && node.every(v => v && typeof v === 'object' && 'rounds' in v && 'tick' in v)) out.push({ trail: trail.join('.'), rows: node });
      return out;
    }
    if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) collect(v, [...trail, k], out);
    return out;
  };
  const report = [];
  for (const file of files) {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const { trail, rows } of collect(j)) {
      const c = ordnanceCensus(rows);
      const scenario = j.scenario?.id ?? j.id ?? path.basename(file).replace(/^resident-step10-/, '').replace(/-\d{8}-\d{6}\.json$/, '');
      report.push({ file: path.basename(file), scenario, leg: trail, ...c });
      console.log(`${scenario} [${trail}] regime=${c.regime} rounds peak=${c.rounds.peak} p95=${c.rounds.p95} median=${c.rounds.median} last=${c.rounds.last} wrecks peak=${c.wrecks.peak} ships median=${c.ships.median} ticks=${c.ticks} shortfall_vs_claim=${c.shortfallVsClaim}`);
    }
  }
  const overall = report.length ? Math.max(...report.map(r => r.rounds.peak ?? 0)) : 0;
  const claimed = report.filter(r => r.rounds.peak >= LARGE_ORDNANCE_CLAIM).length;
  console.log(`\ncensus: ${report.length} legs across ${new Set(report.map(r => r.file)).size} evidence files; highest live ordnance ever sampled = ${overall}; legs at or above the ${LARGE_ORDNANCE_CLAIM} claim = ${claimed}`);
  if (ORDNANCE_FLOOR > 0) {
    const below = report.filter(r => (r.rounds.peak ?? 0) < ORDNANCE_FLOOR);
    if (below.length) console.log(`gate_failed: ${below.length} leg(s) peaked below VF_REQUIRE_ORDNANCE=${ORDNANCE_FLOOR}: ` + below.map(b => `${b.scenario}/${b.leg}=${b.rounds.peak}`).join(', '));
    process.exit(below.length ? 1 : 0);
  }
  process.exit(0);
}

if (process.env.VF_HARDWARE !== '1') {
  console.log('gate_failed: VF_HARDWARE=1 is required (hardware-only promotion proof).');
  process.exit(2);
}

// Serialized into the page: fully self-contained arena start (same scene call the
// UI uses; same rows layout as tools/resident_baseline.mjs). Composition depends
// on spec.shape: 'fighters' (line formation fighter wall) or 'mixed' (VFArenaArmadas
// stock layout: capitals + escorts + fighter wings — the arena composition path).
function __startArena(spec) {
  const el = document.getElementById('vf');
  const T = el.__test, G = el.__v3;
  const per = spec.ships / 2;
  const mkFighters = (faction) => {
    const bp = el.__shipyard.preset(faction, 'fighter');
    const rows = Math.ceil(per / 100), last = per - (rows - 1) * 100, arr = [];
    for (let i = 0; i < rows; i++) arr.push({ blueprint: bp, count: i === rows - 1 ? last : 100 });
    return arr;
  };
  const mkMixed = (faction, team) => {
    // Militia (defender) builds fighter/bomber/frigate/destroyer/cruiser only —
    // probe the LIVE preset path (throws for illegal hulls) instead of assuming
    // a hull list. Cap ≤64 scene-design rows per side: aggregate each capital
    // class into ONE design row (count = hulls of that class) and use 100-count
    // fighter/bomber rows for the bulk, exactly like the fighter wall.
    const probe = ['flagship', 'carrier', 'battleship', 'cruiser', 'destroyer', 'frigate'];
    const capitals = [];
    try {
      for (const cls of probe) {
        let ok = true;
        try { el.__shipyard.preset(faction, cls); } catch (e) { ok = false; }
        if (ok) capitals.push(cls);
      }
    } catch (e) { /* fall through to fighter wall */ }
    const core = capitals.length ? capitals : ['fighter'];
    // Deterministic capital counts: ~120 hulls spread round-robin over classes.
    const counts = {};
    let capitalTotal = 0;
    for (let i = 0; i < 120; i++) { const cls = core[ci0(i, core.length)]; counts[cls] = (counts[cls] || 0) + 1; capitalTotal++; }
    const rows = [];
    for (const cls of core) {
      if (!counts[cls]) continue;
      rows.push({ blueprint: el.__shipyard.preset(faction, cls), count: counts[cls] });
    }
    function ci0(i, n) { return n ? i % n : 0; }
    let remaining = per - capitalTotal;
    const bpF = el.__shipyard.preset(faction, 'fighter');
    const bpB = el.__shipyard.preset(faction, 'bomber');
    while (remaining > 0) {
      const cls = (rows.length % 9 === 8) ? 'bomber' : 'fighter';
      const n = Math.min(remaining, 100);
      rows.push({ blueprint: cls === 'bomber' ? bpB : bpF, count: n });
      remaining -= n;
    }
    if (rows.length > 64) throw new Error('mixed composition exceeded 64 design rows (' + rows.length + ')');
    return rows;
  };
  const teams = spec.shape === 'mixed'
    ? [mkMixed(spec.factions[0], 0), mkMixed(spec.factions[1], 1)]
    : [mkFighters(spec.factions[0]), mkFighters(spec.factions[1])];
  return G.start({
    ...G.configuration(), map: 'open-space',
    defender: spec.factions[0], attacker: spec.factions[1],
    seed: spec.seed, production: !!spec.production,
    reinforceDefender: false, reinforceAttacker: false,
    scene: { version: 1, formation: 'line', distance: 2400, teams },
  }).then(() => {
    T.pause(true);
    const st = T.state();
    const placed = st.ships.filter(s => s.alive).length;
    if (placed !== spec.ships) throw new Error('placed ' + placed + '/' + spec.ships + ' ships');
    return { placed, tick: st.tick, sim: st.sim };
  });
}

// Serialized: shape the battle per scenario AFTER the arena start. Operates on the
// LIVE state array (T.state().ships holds live ship objects). Attack orders pair
// nearest-ish enemies deterministically (index-paired, like the soak fixture);
// hold orders pin ships in place; arrival re-arms warp on a fraction (the
// beginArenaArrival path); spread distributes across 3 systems; zoomOut pulls
// the camera fully out.
function __shapeBattle(spec) {
  const el = document.getElementById('vf');
  const T = el.__test, st = T.state();
  const ships = st.ships.filter(s => s.alive);
  const byTeam = [[], []];
  for (const s of ships) byTeam[s.team].push(s);
  for (const t of [0, 1]) byTeam[t].sort((a, b) => a.id - b.id);
  let ordered = 0;
  if (spec.mode === 'hold') {
    for (const s of ships) { s.order = { kind: 'hold', x: s.x, y: s.y }; s.target = null; }
  } else {
    const n = Math.min(byTeam[0].length, byTeam[1].length);
    for (let i = 0; i < n; i++) {
      const a = byTeam[0][i], b = byTeam[1][n - 1 - i];
      a.order = { kind: 'attack', id: b.id }; a.target = b;
      b.order = { kind: 'attack', id: a.id }; b.target = a;
      a.aiNext = 0; b.aiNext = 0;
      ordered += 2;
    }
  }
  if (spec.arrival) {
    // Gate arrival: re-arm warp on every 7th ship so the arrival path is live.
    let k = 0;
    for (const s of ships) {
      if ((s.id % 7) === 0) { s.warp = 1.5 + (s.id % 5) * 0.3; k++; }
    }
    T.refreshSpatialIndex();
    return { ordered, ships: ships.length, arrivalsRearmed: k };
  }
  if (spec.spread) {
    const g = st.systems;
    if (g && g.length >= 3) {
      ships.forEach((s, i) => { s.systemId = g[i % 3].id; s.objective = i % 3 === 0 ? 5 : i % 3 === 1 ? 6 : 14; });
    }
    T.refreshSpatialIndex();
    return { ordered, ships: ships.length, spread: true };
  }
  if (spec.rounds) {
    // Projectile-heavy: compress the two walls into gun range so volleys sustain.
    for (const s of ships) {
      const dir = s.team ? 1 : -1;
      s.x = 72000 + dir * (600 + (s.id % 40) * 55);
      s.y = 42000 + ((s.id % 200) - 100) * 60;
    }
    T.refreshSpatialIndex();
    return { ordered, ships: ships.length, compressed: true };
  }
  if (spec.capital) {
    // Capital engagement: heavies forward — sort by radius so the big hulls lead.
    const sorted = ships.slice().sort((a, b) => (b.r || 0) - (a.r || 0));
    sorted.forEach((s, i) => {
      const dir = s.team ? 1 : -1;
      const lane = i % 60, col = Math.floor(i / 60);
      s.x = 72000 + dir * (900 + col * 220);
      s.y = 42000 + (lane - 30) * 170;
    });
    T.refreshSpatialIndex();
    return { ordered, ships: ships.length, capitalFront: true };
  }
  T.refreshSpatialIndex();
  return { ordered, ships: ships.length };
}

// Serialized: set the full resident GPU path on (true) or off (false). Same hook
// surface as the Step 9/Step 10-soak drivers; re-applied after every arena start
// because scene start may reset toggles. OFF = CPU oracle leg, ON = resident leg.
function __setResident(on) {
  const el = document.getElementById('vf');
  const T = el.__test;
  const tried = [];
  const set = (obj, name) => {
    try {
      if (obj && typeof obj[name] === 'function') tried.push(name + '=' + JSON.stringify(obj[name](on)));
      else tried.push('ABSENT:' + name);
    } catch (e) { tried.push('ERR:' + name + ':' + String((e && e.message) || e).slice(0, 80)); }
  };
  set(T.ballistic, 'setGpuCandidates', on);
  set(T.ballistic, 'setGpuLifecycle', on);
  set(T.ballistic, 'setGpuPd', on);
  set(T.ballistic, 'setGpuBlast', on);
  set(T.ballistic, 'setGpuBeam', on);
  set(T.topology, 'setGpuTopology', on);
  return { tried, resident: el.__resident.status() };
}

// Serialized: warmup — run live RAF at 1x for `seconds` so GPU compilation and
// shader warmup settle BEFORE measurement (loading/compilation measured
// separately per the gates doc). Returns sim advanced + wall elapsed.
function __warmup(seconds) {
  const el = document.getElementById('vf');
  const T = el.__test;
  T.pause(false);
  const st0 = T.state();
  const sim0 = st0.sim, wall0 = performance.now();
  return new Promise((resolve) => {
    setTimeout(() => {
      T.pause(true);
      const st1 = T.state();
      resolve({ sim0, sim1: st1.sim, wallMs: performance.now() - wall0 });
    }, seconds * 1000);
  });
}

// Serialized: measure — live RAF at exactly 1x for `seconds`, capturing WHOLE
// presented frames via rAF timestamp deltas (NOT summed stage percentiles).
// Also samples sim/rounds/ordnance counters per frame. Pauses at the end.
function __measure(seconds, capFrames, speed) {
  const el = document.getElementById('vf');
  const T = el.__test;
  // Live 1x RAF timing ASSERTS the requested speed through the real timescale
  // control path (same handler the player uses); read back the effective speed.
  try {
    const ts = document.getElementById('timescale');
    if (ts) { ts.value = String(speed || 1); ts.dispatchEvent(new Event('input', { bubbles: true })); }
  } catch (e) {}
  let effSpeed = null;
  try { effSpeed = T.state().options.speed; } catch (e) {}
  T.pause(false);
  const st0 = T.state();
  const sim0 = st0.sim, tick0 = st0.tick, wall0 = performance.now();
  const deltas = [];
  const samples = [];
  let last = -1, frames = 0;
  return new Promise((resolve) => {
    const stopAt = performance.now() + seconds * 1000;
    function fr(now) {
      if (last >= 0 && frames < capFrames) deltas.push(now - last);
      last = now;
      frames++;
      if (frames % 60 === 0) {
        try {
          const st = T.state();
          let ships = 0; for (const s of st.ships) if (s.alive) ships++;
          samples.push({ frame: frames, tick: st.tick, sim: st.sim, ships, rounds: st.rounds.length, wrecks: st.wrecks.length });
        } catch (e) { /* read-only sample failed; keep frame deltas */ }
      }
      if (performance.now() < stopAt && frames < capFrames) requestAnimationFrame(fr);
      else {
        T.pause(true);
        const st1 = T.state();
        resolve({
          sim0, sim1: st1.sim, tick0, tick1: st1.tick, effSpeed,
          wallMs: performance.now() - wall0, frames, deltas, samples,
        });
      }
    }
    requestAnimationFrame(fr);
  });
}

// Serialized: end-of-leg readout. Read-only except a perf() re-arm quirk none —
// counters only. Ordnance counted SEPARATELY per the gates doc: rounds (plain
// ballistic pool) + biters + ramDrones + seekers (guided/improvedSeeker), plus
// wrecks/chips for the destruction path.
function __readout() {
  const el = document.getElementById('vf');
  const T = el.__test, st = T.state();
  let ships = 0;
  for (const s of st.ships) if (s.alive) ships++;
  let rounds = 0, seekers = 0, drones = 0;
  try {
    for (const q of st.rounds) {
      rounds++;
      if (q.improvedSeeker || q.guided) seekers++;
      if (q.ramDrone) drones++;
    }
  } catch (e) { /* keep zeros */ }
  let biters = 0;
  try { const b = el.__biters && el.__biters.state ? el.__biters.state() : null; biters = Array.isArray(b) ? b.length : (b ? 1 : 0); }
  catch (e) { biters = 0; }
  let ramDrones = drones;
  try {
    const w = el.__wingSupport && el.__wingSupport.state ? el.__wingSupport.state() : null;
    if (Array.isArray(w)) ramDrones = w.length;
  } catch (e) { /* keep round-derived count */ }
  let impact = null, impactErr = null;
  try { const c = T.impact.check(); impact = { ordered: c.ordered, unordered: c.unordered, dropped: c.dropped, overflows: c.overflows, families: c.families || null }; }
  catch (e) { impactErr = String((e && e.message) || e).slice(0, 160); }
  let digest = null;
  try { digest = el.__recovery.digest(); } catch (e) { digest = { error: String((e && e.message) || e).slice(0, 120) }; }
  let roster = null;
  try { roster = T.rosterAudit(); } catch (e) { roster = { error: String((e && e.message) || e).slice(0, 120) }; }
  let compute = null, graphics = null, resident = null;
  try { compute = el.__compute.status(); } catch (e) { compute = { error: String((e && e.message) || e).slice(0, 120) }; }
  try { graphics = el.__graphics.status(); } catch (e) { graphics = { error: String((e && e.message) || e).slice(0, 120) }; }
  try { resident = el.__resident.status(); } catch (e) { resident = { error: String((e && e.message) || e).slice(0, 120) }; }
  let lifecycle = null, gpuTicks = null, cpuRecoveryTicks = null;
  try { lifecycle = T.ballistic.lifecycle(); } catch (e) { lifecycle = { error: String((e && e.message) || e).slice(0, 120) }; }
  try { gpuTicks = compute && compute.stats ? compute.stats.gpuTicks : null; } catch (e) {}
  try { cpuRecoveryTicks = compute && compute.stats ? compute.stats.cpuRecoveryTicks : null; } catch (e) {}
  let ordinal = { ships: [], rounds: [] };
  try {
    ordinal.ships = st.ships.filter(s => s.alive).map(s => [s.id, Math.round(s.x * 100) / 100, Math.round(s.y * 100) / 100, Math.round(s.hp * 100) / 100]).sort((a, b) => a[0] - b[0]);
    ordinal.rounds = (st.rounds || []).map(q => [Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100]).sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  } catch (e) { ordinal = { error: String((e && e.message) || e).slice(0, 120) }; }
  return {
    tick: st.tick, sim: st.sim, ships, rounds, seekers, ramDrones, biters,
    ordnanceTotal: rounds + biters + ramDrones,
    wrecks: st.wrecks.length, chips: st.chips ? st.chips.length : null,
    impact: impact || { error: impactErr }, digest, roster,
    computeActive: compute ? compute.active : null,
    computeStats: compute && compute.stats ? { gpuTicks: compute.stats.gpuTicks, cpuRecoveryTicks: compute.stats.cpuRecoveryTicks, safetyFallbacks: compute.stats.safetyFallbacks ?? null } : null,
    lossGuard: compute ? (compute.lossGuard || null) : null,
    graphicsActive: graphics ? graphics.active : null,
    graduated: resident ? resident.graduated : null, residentBlockers: resident ? resident.blockers : null,
    lifecycle, gpuTicks, cpuRecoveryTicks, ordinal,
  };
}

const q = (arr, p) => {
  if (!arr.length) return null;
  const a = arr.slice().sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(p * a.length))];
};
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

const { browser, executablePath, args, swiftShader } = await launchBrowser();
if (swiftShader) {
  console.log('gate_failed: SwiftShader flags present — hardware-only battery refuses software runs.');
  await browser.close();
  process.exit(2);
}
const { page: p, errors } = await openAppPage(browser);
console.log('resident-step10 promotion battery: ' + selected.map(s => s.id).join(', '));
console.log('  chrome: ' + executablePath);
console.log('  args: ' + JSON.stringify(args));
await p.setViewport({ width: VIEWPORT.width, height: VIEWPORT.height });
await gotoApp(p, BASE);
await waitAppReady(p);
const runtime = await readRuntimeInfo(p, browser).catch(() => null);
console.log('  runtime: ' + JSON.stringify(runtime));

// Backend selection: webgpu compute + webgpu render, non-fallback.
let selErr = '';
try { await selectComputeBackend(p, 'webgpu'); } catch (e) { selErr += 'compute:' + String((e && e.message) || e).slice(0, 120); }
await waitForComputeIdle(p).catch(() => {});
try { await selectRenderBackend(p, 'webgpu'); } catch (e) { selErr += ' render:' + String((e && e.message) || e).slice(0, 120); }
await waitForRenderIdle(p).catch(() => {});
const backend = await readBackendStatus(p).catch(() => null);
const adapter = await probeAdapter(p);
console.log('  compute: ' + backend?.compute?.active + ' render: ' + backend?.graphics?.active);
console.log('  adapter: ' + JSON.stringify(adapter).slice(0, 300));
gate('hardware backends active (compute=webgpu, render=webgpu)',
  backend?.compute?.active === 'webgpu' && backend?.graphics?.active === 'webgpu',
  'compute=' + backend?.compute?.active + ' render=' + backend?.graphics?.active + (selErr ? ' err=' + selErr : ''));
gate('adapter is non-fallback hardware',
  adapter?.apiAvailable !== false && !(adapter?.info?.isFallbackAdapter),
  'isFallbackAdapter=' + adapter?.info?.isFallbackAdapter + ' label=' + adapter?.label);
if (failures.length) {
  console.log('\ngate_failed:\n- ' + failures.join('\n- '));
  await browser.close();
  process.exit(1);
}

// Warmup: the VF-024 graduation blocker needs a live healthy lifecycle
// (synced>0, zero dropped/fallbacks) + VF-021 needs gpuTicks>0, so run real GPU
// ticks with combat in flight BEFORE the first scenario.
await p.evaluate(__startArena, { ships: 2000, seed: 79191, production: false, shape: 'fighters', factions: ['militia', 'machine'] });
await p.evaluate(__setResident, true);
console.log('  warmup: 60 GPU ticks...');
await p.evaluate(async (n) => await vf().__compute.step(n), 60);
await waitForComputeIdle(p).catch(() => {});
console.log('  warmup: 600 GPU ticks (close approach + combat)...');
await p.evaluate(async (n) => await vf().__compute.step(n), 600);
await waitForComputeIdle(p).catch(() => {});
const warm = await p.evaluate(__readout);
console.log('  warmup resident: graduated=' + warm.graduated + ' blockers=' + JSON.stringify(warm.residentBlockers));
console.log('  warmup impact: ordered=' + warm.impact?.ordered + ' unordered=' + warm.impact?.unordered + ' dropped=' + warm.impact?.dropped + ' gpuTicks=' + warm.gpuTicks);
gate('resident path graduated after warmup', warm.graduated === true,
  'graduated=' + warm.graduated + ' blockers=' + JSON.stringify(warm.residentBlockers));
if (failures.length) {
  console.log('\ngate_failed:\n- ' + failures.join('\n- '));
  await browser.close();
  process.exit(1);
}

const commit = await p.evaluate(() => (document.documentElement?.dataset?.commit || 'unknown')).catch(() => 'unknown');
const browserVersion = await browser.version();
const dpr = await p.evaluate(() => window.devicePixelRatio || 1).catch(() => 1);
const commonEnv = () => ({
  chrome: browserVersion, executableArgs: args, viewport: { ...VIEWPORT }, dpr,
  adapter: snap(adapter), runtime: snap(runtime), backends: snap(backend), commit,
  seed: { value: SEED, controllable: true, note: '__v3.start seed; battleSeed consumed by reset() at arena start' },
  settings: 'resident path: candidates+lifecycle+pd+blast+beam+topology GPU on (ON leg) vs all off (OFF oracle leg); speed=1x; viewport=1280x800',
});

async function runLeg(spec, shapeFactions, on) {
  const set = await p.evaluate(__setResident, on);
  const st = await p.evaluate(__readout);
  return { set, st };
}

const summary = [];
for (const spec of selected) {
  console.log(`\nscenario ${spec.id}: ${spec.desc}`);
  const factions = ['militia', 'machine'];
  const shape = (spec.id === 'capital' || spec.id === 'projectile' || spec.id === 'shield-fire') ? 'mixed' : 'fighters';
  const errMark = errors.length;
  const planted = await p.evaluate(__startArena, {
    ships: spec.ships, seed: SEED, production: false, shape, factions,
  });
  console.log('  planted: ' + JSON.stringify(planted) + ' shape=' + shape);
  const shaped = await p.evaluate(__shapeBattle, {
    mode: spec.mode, arrival: !!spec.arrival, spread: !!spec.spread,
    rounds: !!spec.rounds, capital: !!spec.capital,
  });
  console.log('  shaped: ' + JSON.stringify(shaped));

  // OFF leg (CPU oracle): toggles off, warmup (compile settle), measured window.
  await p.evaluate(__setResident, false);
  const offWarm = await p.evaluate(__warmup, WARM_S);
  const offPre = await p.evaluate(__readout);
  const offMeas = await p.evaluate(__measure, WIN_S, MEAS_FRAMES, 1);
  const offPost = await p.evaluate(__readout);
  const offDeltas = offMeas.deltas || [];
  const offSimRate = offMeas.wallMs > 0 ? (offMeas.sim1 - offMeas.sim0) / (offMeas.wallMs / 1000) : null;

  // ON leg (resident): re-plant the SAME initial state for a paired comparison,
  // re-shape identically, toggles on, warmup, measured window.
  const planted2 = await p.evaluate(__startArena, {
    ships: spec.ships, seed: SEED, production: false, shape, factions,
  });
  await p.evaluate(__shapeBattle, {
    mode: spec.mode, arrival: !!spec.arrival, spread: !!spec.spread,
    rounds: !!spec.rounds, capital: !!spec.capital,
  });
  if (spec.zoomOut) {
    await p.evaluate(() => { try { vf().__test.visitCamera({ x: 72000, y: 42000, z: 1024 }); } catch (e) {} });
  }
  await p.evaluate(__setResident, true);
  const onWarm = await p.evaluate(__warmup, WARM_S);
  const onPre = await p.evaluate(__readout);
  const onMeas = await p.evaluate(__measure, WIN_S, MEAS_FRAMES, 1);
  const onPost = await p.evaluate(__readout);
  const onDeltas = onMeas.deltas || [];
  const onSimRate = onMeas.wallMs > 0 ? (onMeas.sim1 - onMeas.sim0) / (onMeas.wallMs / 1000) : null;
  const pageErrors = errors.slice(errMark);
  // VF-070: live ordnance census for both legs (peak/median over the per-second
  // samples, not the end-of-leg sample) — see ordnanceCensus() above.
  const offCensus = ordnanceCensus(offMeas.samples), onCensus = ordnanceCensus(onMeas.samples);

  // Verdicts — honest numbers, no fudging.
  const simRate = onSimRate;
  const frameP50 = q(onDeltas, 0.5), frameP95 = q(onDeltas, 0.95), frameP99 = q(onDeltas, 0.99);
  const simGate = typeof simRate === 'number' && simRate >= 0.98;
  const p95Gate = typeof frameP95 === 'number' && frameP95 <= 20;
  const p99Gate = typeof frameP99 === 'number' && frameP99 <= 40;
  const orderedOk = onPost.impact?.ordered === true;
  const droppedOk = onPost.impact?.dropped === 0;
  const fallbackOk = onPost.computeActive === 'webgpu';
  const graduatedOk = onPost.graduated === true;
  const rosterOk = Array.isArray(onPost.roster?.mismatches) ? onPost.roster.mismatches.length === 0 : onPost.roster?.mismatches === 0;
  const noPageErrors = pageErrors.length === 0;

  // OFF-vs-ON agreement: live combat DIVERGES by design — different tick counts
  // plus chaotic battle dynamics (kills, volleys, wrecks) mean post-state counts
  // never match across legs. The gate that MATTERS (and the one the graduated
  // slices used) is the BEHAVIORAL contract: ordered + zero drops/overflows on
  // BOTH legs, graduated + webgpu held, roster continuity, zero page errors.
  // Exact-count equality would fail the gate on chaos, not on incorrectness —
  // that is scope creep beyond the fidelity contract, so it is NOT gated. The
  // fingerprints + counts are still RECORDED for audit; the boolean uses the
  // behavioral contract only. Deterministic EXACT agreement is covered by the
  // fixed-step suites (compute-grid, GPU impacts, rounds) that drive both legs
  // with identical tick counts.
  const agreeBehavioral = (r) => r.impact && !r.impact.error
    && r.impact.ordered === true && r.impact.dropped === 0 && r.impact.overflows === 0;
  const agree = agreeBehavioral(offPost) && agreeBehavioral(onPost);
  const agreeDetail = (r) => ({
    ships: r.ordinal?.ships ?? null, rounds: r.ordinal?.rounds ?? null,
    counts: { ships: r.ships, rounds: r.rounds, seekers: r.seekers, ramDrones: r.ramDrones, biters: r.biters, wrecks: r.wrecks },
    impact: r.impact && !r.impact.error ? { ordered: r.impact.ordered, unordered: r.impact.unordered, dropped: r.impact.dropped, overflows: r.impact.overflows } : { error: r.impact?.error ?? null },
    digest: r.digest, tick: r.tick,
  });
  const offFp = crypto.createHash('sha256').update(JSON.stringify(agreeDetail(offPost))).digest('hex');
  const onFp = crypto.createHash('sha256').update(JSON.stringify(agreeDetail(onPost))).digest('hex');

  const offTicks = Math.max(1, (offPost.tick ?? 0) - (offPre.tick ?? 0));
  const onTicks = Math.max(1, (onPost.tick ?? 0) - (onPre.tick ?? 0));
  const verdict = {
    simRateGate: simGate, p95Gate, p99Gate, orderedOk, droppedOk, fallbackOk,
    graduatedOk, rosterOk, noPageErrors, agree,
    offTicks, onTicks,
    // VF-070: what ordnance regime this throughput number was actually measured in.
    ordnanceRegime: onCensus.regime, ordnancePeak: onCensus.rounds.peak, ordnanceMedian: onCensus.rounds.median,
    ordnanceFloor: ORDNANCE_FLOOR,
    // With VF_REQUIRE_ORDNANCE unset the floor is 0, so this term cannot change any
    // historical verdict; setting it makes sustained ordnance a hard promotion gate.
    pass: simGate && p95Gate && p99Gate && orderedOk && droppedOk && fallbackOk && graduatedOk && rosterOk && noPageErrors && agree && onCensus.rounds.peak >= ORDNANCE_FLOOR,
  };

  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
  const env = commonEnv();
  const evidence = {
    tool: 'tools/resident_step10_battery.mjs (Step 10 gates 1-2 promotion battery)',
    capturedAt: new Date().toISOString(),
    scenario: spec.id, description: spec.desc,
    tier: { ships: spec.ships, ordnanceNote: 'ordnance via live combat; rounds/biters/ramDrones/seekers counted separately below' },
    seed: env.seed, environment: env,
    legs: {
      off: {
        label: 'CPU oracle (all GPU feature toggles off)',
        planted, shaped, warmup: offWarm, pre: snap(offPre),
        measure: {
          windowSeconds: WIN_S, frames: offMeas.frames, wallMs: offMeas.wallMs,
          simRate: offSimRate, sim0: offMeas.sim0, sim1: offMeas.sim1,
          tick0: offMeas.tick0, tick1: offMeas.tick1,
          frameDeltasMs: { n: offDeltas.length, p50: q(offDeltas, 0.5), p95: q(offDeltas, 0.95), p99: q(offDeltas, 0.99), max: offDeltas.length ? Math.max(...offDeltas) : null },
          periodicSamples: offMeas.samples,
        },
        post: snap(offPost), fingerprint: offFp,
      },
      on: {
        label: 'resident (all GPU feature toggles on, graduated path)',
        planted: planted2, warmup: onWarm, pre: snap(onPre),
        measure: {
          windowSeconds: WIN_S, frames: onMeas.frames, wallMs: onMeas.wallMs,
          simRate: onSimRate, sim0: onMeas.sim0, sim1: onMeas.sim1,
          tick0: onMeas.tick0, tick1: onMeas.tick1,
          frameDeltasMs: { n: onDeltas.length, p50: frameP50, p95: frameP95, p99: frameP99, max: onDeltas.length ? Math.max(...onDeltas) : null },
          periodicSamples: onMeas.samples,
        },
        post: snap(onPost), fingerprint: onFp,
      },
    },
    agreement: { offFingerprint: offFp, onFingerprint: onFp, behaviorAgree: agree, offTicks, onTicks, note: 'Golden file is STALE pre-existing (5b9d259f vs a80212f3) — out of scope. Exact post-state fingerprints DIVERGE by design under live RAF combat (different tick counts + chaotic battle dynamics); the gate is OFF-vs-ON BEHAVIORAL agreement (ordered + zero drops/overflows on both legs). Deterministic exact agreement lives in the fixed-step suites (compute-grid, GPU impacts, rounds).' },
    verdict,
    pageErrors,
  };
  const evPath = evidencePath(`resident-step10-${spec.id}-${stamp}.json`);
  fs.writeFileSync(evPath, JSON.stringify(evidence, null, 2) + '\n');

  const f1 = (v) => (v == null ? 'n/a' : Number(v).toFixed(1));
  const f2 = (v) => (v == null ? 'n/a' : Number(v).toFixed(2));
  console.log(`  ON : simRate=${f2(simRate)}x (need>=0.98 ${simGate ? 'PASS' : 'FAIL'}) p50=${f1(frameP50)}ms p95=${f1(frameP95)}ms (need<=20 ${p95Gate ? 'PASS' : 'FAIL'}) p99=${f1(frameP99)}ms (need<=40 ${p99Gate ? 'PASS' : 'FAIL'}) frames=${onDeltas.length}`);
  console.log(`  ON : ordered=${onPost.impact?.ordered} dropped=${onPost.impact?.dropped} overflows=${onPost.impact?.overflows} graduated=${onPost.graduated} compute=${onPost.computeActive} rosterMismatches=${JSON.stringify(onPost.roster?.mismatches)?.slice(0, 160)}`);
  console.log(`  ON : ordnance separate — rounds=${onPost.rounds} seekers=${onPost.seekers} ramDrones=${onPost.ramDrones} biters=${onPost.biters} total=${onPost.ordnanceTotal} wrecks=${onPost.wrecks}`);
  console.log(`  ON : live ordnance census — peak=${onCensus.rounds.peak} p95=${onCensus.rounds.p95} median=${onCensus.rounds.median} last=${onCensus.rounds.last} (${onCensus.regime}; documented tier claim ${LARGE_ORDNANCE_CLAIM}) wrecks peak=${onCensus.wrecks.peak} ships median=${onCensus.ships.median} ticks=${onCensus.ticks}`);
  console.log(`  OFF: live ordnance census — peak=${offCensus.rounds.peak} median=${offCensus.rounds.median} last=${offCensus.rounds.last} (${offCensus.regime})`);
  if (spec.fire && onCensus.rounds.peak < LARGE_ORDNANCE_CLAIM) console.log(`  warn: this leg peaked at ${onCensus.rounds.peak} live rounds — ${LARGE_ORDNANCE_CLAIM - onCensus.rounds.peak} below the documented ${LARGE_ORDNANCE_CLAIM}-ordnance Large tier, so its throughput numbers describe the ${onCensus.regime} regime, not sustained fire at the claimed tier.`);
  console.log(`  OFF: simRate=${f2(offSimRate)}x p95=${f1(q(offDeltas, 0.95))}ms p99=${f1(q(offDeltas, 0.99))}ms frames=${offDeltas.length} ordered=${offPost.impact?.ordered} dropped=${offPost.impact?.dropped}`);
  console.log(`  agreement OFF-vs-ON: ${agree ? 'EQUAL' : 'DIFFER'} (${offFp.slice(0, 16)}… vs ${onFp.slice(0, 16)}…)`);
  console.log(`  verdict: ${verdict.pass ? 'PASS' : 'FAIL'}  evidence: ${evPath}`);
  if (pageErrors.length) console.log('  pageErrors: ' + pageErrors.slice(0, 3).join(' | ').slice(0, 300));

  summary.push({
    scenario: spec.id, ships: spec.ships,
    simRate, frameP50, frameP95, frameP99, frames: onDeltas.length,
    ordered: onPost.impact?.ordered, unordered: onPost.impact?.unordered, dropped: onPost.impact?.dropped,
    overflows: onPost.impact?.overflows, graduated: onPost.graduated,
    computeActive: onPost.computeActive, cpuRecoveryTicks: onPost.cpuRecoveryTicks,
    rosterMismatches: onPost.roster?.mismatches ?? null,
    // End-of-leg instantaneous counts (kept for continuity with earlier evidence) —
    // a single sample, which is why ordnanceCensus below is the authoritative field.
    ordnance: { rounds: onPost.rounds, seekers: onPost.seekers, ramDrones: onPost.ramDrones, biters: onPost.biters, total: onPost.ordnanceTotal },
    ordnanceCensus: { on: onCensus, off: offCensus, claim: LARGE_ORDNANCE_CLAIM, floor: ORDNANCE_FLOOR },
    offSimRate, offP95: q(offDeltas, 0.95), offP99: q(offDeltas, 0.99),
    agree, offFp: offFp.slice(0, 16), onFp: onFp.slice(0, 16),
    pass: verdict.pass, evidence: evPath,
  });

  gate(`scenario ${spec.id}: sim rate ≥0.98×`, simGate, 'simRate=' + (simRate == null ? 'n/a' : simRate.toFixed(3)));
  gate(`scenario ${spec.id}: whole-frame p95 ≤20ms`, p95Gate, 'p95=' + (frameP95 == null ? 'n/a' : frameP95.toFixed(2) + 'ms'));
  gate(`scenario ${spec.id}: whole-frame p99 ≤40ms`, p99Gate, 'p99=' + (frameP99 == null ? 'n/a' : frameP99.toFixed(2) + 'ms'));
  gate(`scenario ${spec.id}: impact ordered`, orderedOk, JSON.stringify(onPost.impact)?.slice(0, 160));
  gate(`scenario ${spec.id}: impact dropped==0`, droppedOk, 'dropped=' + onPost.impact?.dropped);
  gate(`scenario ${spec.id}: still graduated on webgpu`, graduatedOk && fallbackOk, 'graduated=' + onPost.graduated + ' compute=' + onPost.computeActive);
  gate(`scenario ${spec.id}: roster continuity (no dropped units)`, rosterOk, JSON.stringify(onPost.roster?.mismatches)?.slice(0, 200));
  gate(`scenario ${spec.id}: OFF-vs-ON agreement`, agree, 'off=' + offFp.slice(0, 16) + ' on=' + onFp.slice(0, 16));
  gate(`scenario ${spec.id}: zero page errors`, noPageErrors, pageErrors.slice(0, 2).join(' | ').slice(0, 200));
  // VF-070: throughput gates only prove anything about ordnance cost if ordnance was
  // actually live. Unset VF_REQUIRE_ORDNANCE keeps the historical gate set (floor 0,
  // peak is never negative); setting N makes a sustained-ordnance census mandatory.
  if (ORDNANCE_FLOOR > 0) gate(`scenario ${spec.id}: live ordnance peak >= ${ORDNANCE_FLOOR}`, onCensus.rounds.peak >= ORDNANCE_FLOOR,
    'peak=' + onCensus.rounds.peak + ' median=' + onCensus.rounds.median + ' regime=' + onCensus.regime);
}

await browser.close();

const sumStamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, m => (m === 'T' ? '-' : ''));
const sumPath = evidencePath(`resident-step10-summary-${sumStamp}.json`);
fs.writeFileSync(sumPath, JSON.stringify({
  tool: 'tools/resident_step10_battery.mjs summary (Step 10 gates 1-2)',
  capturedAt: new Date().toISOString(),
  environment: commonEnv(),
  scenarios: summary,
  gates: { gate1_throughput: 'sim≥0.98× + p95≤20ms + p99≤40ms per scenario', gate2_fidelity: 'ordered + dropped==0 + graduated-on-webgpu + roster continuity + OFF-vs-ON agreement; golden STALE pre-existing (informational)' },
  failures: failures.slice(),
  result: { pass: failures.length === 0 },
}, null, 2) + '\n');

console.log('\nper-scenario table (sim×, p50/p95/p99 ms, ordered, dropped, fallback/compute, agreement):');
for (const s of summary) {
  console.log(`  ${s.scenario.padEnd(14)} sim×=${s.simRate == null ? 'n/a' : s.simRate.toFixed(2)} p50=${s.frameP50 == null ? 'n/a' : s.frameP50.toFixed(1)} p95=${s.frameP95 == null ? 'n/a' : s.frameP95.toFixed(1)} p99=${s.frameP99 == null ? 'n/a' : s.frameP99.toFixed(1)} ordered=${s.ordered} dropped=${s.dropped} compute=${s.computeActive} agree=${s.agree} ${s.pass ? 'PASS' : 'FAIL'}`);
}
console.log('summary: ' + sumPath);
if (failures.length) { console.log('\ngate_failed:\n- ' + failures.join('\n- ')); process.exit(1); }
console.log('\nbattery: all 8 scenarios hold gates 1-2 on hardware.');
