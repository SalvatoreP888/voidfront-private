// golden_rounds.mjs — VF-007 deterministic CPU-mode golden fingerprint (capture/compare).
//
// Purpose: capture one repeatable fingerprint of the fixed-tick CPU simulation so the
// stable-projectile-compaction change (VF-007, updateRounds tombstones + one stable
// compaction) can be proven behavior-preserving against a pinned reference.
//
// Determinism (no GPU path):
//   - forced CPU compute backend ('cpu') — selected via __compute.select('cpu') and asserted;
//   - fresh sector via the real #reset UI hook (reset() sets seed=79321, sim=0, tick=0 and
//     zeroes combatStats / escalationStats / wingUpgradeStats / kills via resetCombat());
//   - RAF stepping paused; exactly SCENARIO.steps fixed 1/60 ticks driven by __test.step(n);
//   - fixed mirrored battle planted with __test.spawn at fixed offsets (3 capitals +
//     6 fighters per side) around site 6 (CENTAURI CONCORD, the contested triad centre);
//   - no wall-clock input (Math.random absent from 03-main.js; timing only feeds the
//     perf recorder, never simulation state);
//   - payload = sha256 over canonical (recursively key-sorted) JSON of: kills, picks from
//     combatStats (ricochets, penetrations, shieldHits, shieldBreaks, explosions, spall),
//     picks from wingUpgradeStats (seekerLaunches and dronesLaunched — the launch counters
//     that make a zero mean "never fired" rather than "fired and missed" — plus
//     proximityBursts, seekerShieldHits, droneImpacts — the 'ramImpacts' counter —
//     missilesIntercepted, seekerHits), escalationStats numeric
//     counters, rounds/wrecks/chips/ships lengths, shipsAlive, sim (rounded 1e-6), rngState.
//
// Usage:
//   node tools/golden_rounds.mjs --capture tools/golden/rounds_cpu.json
//        # runs the scenario TWICE in one session, refuses to write unless both runs
//        # agree, then writes EXACTLY one JSON line {fingerprint, detail:{...}} to the
//        # path. Use this instead of a shell redirect: a redirect happily stores a
//        # baseline that was never checked for within-session determinism.
//   node tools/golden_rounds.mjs > tools/golden/rounds_cpu.json
//        # legacy single-run capture; stdout is still exactly one JSON line
//   node tools/golden_rounds.mjs --expect tools/golden/rounds_cpu.json
//        # re-run the scenario and compare; exit 0 on match, 1 on mismatch (per-key detail
//        # diff on stderr), 2 when the expected file is missing/unreadable/not this format
//   node tools/golden_rounds.mjs --repeat
//        # run the scenario twice via #reset in the same session and assert the two
//        # fingerprints match (proves within-session determinism); exit 0/1
//   node tools/golden_rounds.mjs --variant seekers|ricochet [--capture|--expect|--repeat]
//        # see VARIANTS below; the default variant is the shipped rule set
//
// Every variant carries a coverage floor and it is enforced in ALL modes, including
// capture. That exists because the default scenario silently lost its seeker coverage
// when blaster fighters became the v3 default: five wing counters pinned at zero for
// hundreds of commits, so the golden could no longer detect a seeker bug at all. A
// fingerprint over zero-valued counters proves only that nothing happened.
//
// tools/regress_rounds.mjs imports this module (captureScenario / computeFingerprint) so
// the suite and the golden capture can never drift apart. The CLI runs only when this
// file is executed directly.
//
// Environment: CHROME_BIN / VF_BASE_URL / VF_PORT per tools/harness.mjs; requires
// `node tools/serve.mjs` serving modular/. SwiftShader-flagged runs are labeled software.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, probeAdapter, readRuntimeInfo,
  printRunHeader, logBackendStatus,
} from './harness.mjs';

// ---- fixed scenario definition (single source of truth) --------------------
export const SCENARIO = Object.freeze({
  site: 6, // CENTAURI CONCORD — contested triad node at the world centre
  steps: 2400, // exactly 2400 fixed 1/60 ticks (40 simulated seconds)
  chunk: 300, // 8 chunks of 300 ticks
  caps: ['flagship', 'bastion', 'carrier'], // valid for both default factions (aegis / xenohive)
  offsets: [[760, -320], [1000, 60], [840, 520]], // mirrored pair offsets from the site centre
  fightersPerSide: 6,
});

// ---- rule-set variants ------------------------------------------------------
// A golden is only worth having if the scenario still exercises what its counters
// claim. Two projectile systems became unreachable under the shipped rule set, so
// they get their own variant instead of a comfortable zero in the default pin:
//   seekers  — fighter blasters are on by default in v3, and a blaster fighter never
//              receives an interceptor (tools/regress_fighter_blasters.mjs asserts
//              exactly that), so guided seekers and ram drones need the toggle off.
//   ricochet — the arsenal refit re-arms cannon mounts as burstCannon and every
//              refit-built weapon carries ricochet:false; only an un-refitted
//              'cannon' part can still skip off armor (03-main.js:995 and :2871).
// Measured on this tree: blasters off gives 35 interceptors, 30 seeker launches and
// 13 seeker hits; refit off keeps 'cannon' parts in the faction presets.
export const VARIANTS = Object.freeze({
  default: {
    label: 'shipped v3 rule set',
    golden: 'tools/golden/rounds_cpu.json',
    coverage: [
      { path: 'combat.penetrations', min: 1, why: 'hull penetration must still occur' },
      { path: 'combat.shieldHits', min: 1, why: 'shield damage must still occur' },
    ],
  },
  seekers: {
    label: 'fighter blasters off (interceptor seekers and ram drones)',
    golden: 'tools/golden/rounds_seekers.json',
    fighterBlasters: false,
    coverage: [
      { path: 'wing.seekerLaunches', min: 1, why: 'interceptors must still launch seekers' },
      { path: 'wing.seekerHits', min: 1, why: 'a launched seeker must still reach something' },
    ],
  },
  ricochet: {
    label: 'armament refit off (cannon mounts that can ricochet off armor)',
    golden: 'tools/golden/rounds_ricochet.json',
    armaments: false,
    coverage: [
      { path: 'combat.ricochets', min: 1, why: 'the ricochet mechanic must still fire' },
    ],
  },
});

export function resolveVariant(name) {
  const key = typeof name === 'object' && name ? name.name : (name || 'default');
  const body = VARIANTS[key];
  if (!body) throw new Error('unknown golden variant "' + key + '" (known: ' + Object.keys(VARIANTS).join(', ') + ')');
  return { name: key, ...body };
}

function pathValue(detail, dotted) {
  let node = detail;
  for (const key of dotted.split('.')) {
    if (!node || typeof node !== 'object') return undefined;
    node = node[key];
  }
  return node;
}

// A run that matches its fingerprint but not its coverage floor is worse than a
// failing test: it is green while covering nothing. Name every unmet floor.
export function coverageFailures(variant, detail) {
  const v = resolveVariant(variant);
  const problems = [];
  for (const c of v.coverage || []) {
    const value = pathValue(detail, c.path);
    if (typeof value !== 'number') {
      problems.push(c.path + ' is missing from the fingerprint payload (' + c.why + ')');
    } else if (value < c.min) {
      problems.push('variant "' + v.name + '" ' + c.path + '=' + value + ' < ' + c.min
        + ' — the scenario no longer exercises it (' + c.why + ')');
    }
  }
  return problems;
}

// Scenario shape for a variant: its own steps/caps when declared, else SCENARIO.
export function scenarioConfig(variant) {
  const v = resolveVariant(variant);
  return {
    site: SCENARIO.site,
    steps: v.steps || SCENARIO.steps,
    chunk: v.chunk || SCENARIO.chunk,
    caps: v.caps || SCENARIO.caps,
    offsets: SCENARIO.offsets,
    fightersPerSide: v.fightersPerSide ?? SCENARIO.fightersPerSide,
    rules: { fighterBlasters: v.fighterBlasters, armaments: v.armaments },
  };
}

// ---- canonical JSON + fingerprint ------------------------------------------
export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonicalize(value[key]);
    return out;
  }
  return value;
}

export function computeFingerprint(detail) {
  return crypto.createHash('sha256').update(JSON.stringify(canonicalize(detail))).digest('hex');
}

export function printDetailDiff(labelA, a, labelB, b) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const key of [...keys].sort()) {
    const av = JSON.stringify(a ? a[key] : undefined);
    const bv = JSON.stringify(b ? b[key] : undefined);
    if (av !== bv) console.error('  detail.' + key + ': ' + labelA + '=' + av + '  ' + labelB + '=' + bv);
  }
}

// ---- read the hashed payload from the page ---------------------------------
export async function readFingerprintDetail(page) {
  return page.evaluate(() => {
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
      wing: pick(ws, ['seekerLaunches', 'seekerHits', 'seekerShieldHits', 'dronesLaunched', 'proximityBursts', 'droneImpacts', 'missilesIntercepted']),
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
}

// ---- deterministic scenario -------------------------------------------------
// Resets the sector, plants the mirrored battle, runs exactly `steps` fixed ticks
// in `chunk`-sized calls and returns the fingerprint payload plus run metadata.
export async function captureScenario(page, errors, opts = {}) {
  const variant = resolveVariant(opts.variant);
  const cfg = scenarioConfig(variant);
  if (opts.steps) cfg.steps = opts.steps;
  if (opts.chunk) cfg.chunk = opts.chunk;
  if (opts.caps) cfg.caps = opts.caps;
  if (opts.fightersPerSide != null) cfg.fightersPerSide = opts.fightersPerSide;
  if (opts.fighterBlasters !== undefined) cfg.rules.fighterBlasters = opts.fighterBlasters;
  if (opts.armaments !== undefined) cfg.rules.armaments = opts.armaments;
  if (opts.offsets) cfg.offsets = opts.offsets;
  if (cfg.caps.length > cfg.offsets.length) {
    throw new Error('scenario: ' + cfg.caps.length + ' caps need ' + cfg.caps.length
      + ' offsets, only ' + cfg.offsets.length + ' are declared');
  }
  const steps = cfg.steps;
  const chunk = cfg.chunk;
  // Classic is the historical golden; new tactical fixtures opt in explicitly.
  await page.evaluate((mode) => {
    vf().__test.pause(true);
    vf().__test.setPilotMode(mode);
  }, opts.pilots === 'tactical' ? 'tactical' : 'classic');
  // 1. Fresh deterministic sector. The shipped rule set resets through the real UI
  //    hook (#reset -> reset()). The un-refitted variant has to go through
  //    resetWithArmaments(false) instead: #reset always re-derives the current
  //    defaults, so it would silently re-apply the arsenal refit.
  await page.evaluate((rules) => {
    if (rules.armaments === false) vf().__test.resetWithArmaments(false);
    else {
      const btn = document.getElementById('reset');
      if (!btn) throw new Error('scenario: #reset hook missing');
      btn.click();
    }
    // Set after the reset for the same reason — reset() re-derives
    // newBlasters=newCompact, so anything set before it is thrown away.
    if (rules.fighterBlasters === false) vf().__test.setFighterBlasters(false);
  }, cfg.rules);
  // 2. Pause the RAF driver; all further time is manual fixed 1/60 ticks.
  await page.evaluate(() => vf().__test.pause(true));
  // 3. Plant the fixed mirrored battle (fixed offsets around the triad centre).
  const planted = await page.evaluate((cfg) => {
    const t = vf().__test;
    const st = t.state();
    const site = st.sites[cfg.site];
    if (!site) throw new Error('scenario: site ' + cfg.site + ' missing');
    const objs = [];
    for (let team = 0; team < 2; team++) {
      const dir = team ? 1 : -1;
      for (let i = 0; i < cfg.caps.length; i++) {
        const s = t.spawn(team, cfg.caps[i], site.x + cfg.offsets[i][0] * dir, site.y + cfg.offsets[i][1], false);
        if (!s) throw new Error('scenario: spawn failed for team ' + team + ' ' + cfg.caps[i]);
        objs.push(s);
      }
      for (let i = 0; i < cfg.fightersPerSide; i++) {
        const a = i * 2.39996, rr = 70 + Math.sqrt(i) * 30;
        const s = t.spawn(team, 'fighter', site.x + dir * (620 + Math.cos(a) * rr), site.y + Math.sin(a) * rr, false);
        if (!s) throw new Error('scenario: fighter spawn failed for team ' + team);
        objs.push(s);
      }
    }
    // objective/order fields the way regress_alpha.mjs stages objective ships.
    for (const s of objs) { s.objective = cfg.site; s.aiNext = st.sim + 5; }
    return { spawnCount: objs.length, ids: objs.map((s) => s.id), site: { x: site.x, y: site.y } };
  }, { site: cfg.site, caps: cfg.caps, offsets: cfg.offsets, fightersPerSide: cfg.fightersPerSide });
  // 4. Exactly `steps` fixed ticks in chunks; sample live rounds between chunks.
  let done = 0, maxRounds = 0, zeroSamples = 0;
  const samples = [];
  while (done < steps) {
    const n = Math.min(chunk, steps - done);
    await page.evaluate((k) => vf().__test.step(k), n);
    done += n;
    const snap = await page.evaluate(() => {
      const st = vf().__test.state();
      return { rounds: st.rounds.length, sim: st.sim };
    });
    samples.push(snap);
    maxRounds = Math.max(maxRounds, snap.rounds);
    if (snap.rounds === 0) zeroSamples++;
  }
  // 5. Fingerprint payload + final invariants.
  const detail = await readFingerprintDetail(page);
  const invariants = await page.evaluate(() => vf().__test.invariants());
  return {
    detail, invariants, planted, samples, maxRounds, zeroSamples, pageErrors: errors.length,
    variant: variant.name, variantLabel: variant.label, rules: cfg.rules,
    coverage: coverageFailures(variant, detail),
  };
}

// ---- CLI --------------------------------------------------------------------
function usage() {
  console.error('usage: node tools/golden_rounds.mjs [--capture <path>] [--expect <path>] [--repeat] [--variant '
    + Object.keys(VARIANTS).join('|') + ']');
}

// Every option accepts both "--flag value" and "--flag=value".
function flag(argv, name) {
  const eq = argv.find((a) => a.startsWith('--' + name + '='));
  if (eq !== undefined) return eq.slice(('--' + name + '=').length);
  const i = argv.indexOf('--' + name);
  return i >= 0 ? argv[i + 1] : null;
}

async function main() {
  // All human-readable progress goes to stderr so that capture mode keeps stdout
  // strictly one JSON line:
  //   node tools/golden_rounds.mjs > tools/golden/rounds_cpu.json
  // (harness.mjs loggers use console.log; redirect them here.)
  console.log = (...args) => console.error(...args);
  const argv = process.argv.slice(2);
  const expectPath = flag(argv, 'expect');
  const capturePath = flag(argv, 'capture');
  if ((expectPath && expectPath.startsWith('--')) || (capturePath && capturePath.startsWith('--'))) { usage(); process.exit(2); }
  if (expectPath && capturePath) {
    console.error('FATAL: --capture and --expect are mutually exclusive.');
    usage();
    process.exit(2);
  }
  let variant = null;
  try { variant = resolveVariant(flag(argv, 'variant') || 'default'); }
  catch (e) { console.error('FATAL: ' + ((e && e.message) || e)); usage(); process.exit(2); }
  const repeat = argv.includes('--repeat');

  // These pins predate rigid-v2; explicitly exercise the archived rule set.
  const legacyURL = new URL(resolveBaseUrl());legacyURL.searchParams.set('legacy','1');
  const BASE = legacyURL.href;
  const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
  const { page: p, errors } = await openAppPage(b);
  printRunHeader('rounds golden (forced CPU, variant "' + variant.name + '")', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
  await gotoApp(p, BASE);
  await waitAppReady(p);

  // Forced CPU mode — the golden must never exercise a GPU path.
  let backend = null, cpuOk = false, selErr = '';
  try {
    backend = await selectComputeBackend(p, 'cpu');
    cpuOk = !!(backend && backend.compute && backend.compute.active === 'cpu');
  } catch (e) { selErr = String((e && e.message) || e).slice(0, 200); }
  logBackendStatus(backend, await probeAdapter(p), swiftShader);
  if (!cpuOk) {
    console.error('FATAL: CPU compute backend not active (actual=' + ((backend && backend.compute && backend.compute.active) || 'unknown')
      + (selErr ? ' — ' + selErr : '') + '). The golden requires forced CPU mode.');
    await b.close();
    process.exit(2);
  }

  // --capture always double-runs: a baseline that was never checked against itself
  // is exactly how a stale golden survived hundreds of commits.
  const runCount = (repeat || capturePath) ? 2 : 1;
  const runs = [];
  for (let i = 0; i < runCount; i++) {
    let r = null;
    try { r = await captureScenario(p, errors, { variant }); }
    catch (e) {
      console.error('FATAL: scenario run ' + (i + 1) + ' failed: ' + ((e && e.message) || e));
      await b.close();
      process.exit(2);
    }
    const fingerprint = computeFingerprint(r.detail);
    runs.push({ fingerprint, ...r });
    console.error('run ' + (i + 1) + '/' + runCount + ': fingerprint=' + fingerprint
      + ' maxRounds=' + r.maxRounds + ' spawned=' + r.planted.spawnCount
      + ' ricochets=' + r.detail.combat.ricochets + ' penetrations=' + r.detail.combat.penetrations
      + ' spall=' + r.detail.combat.spall + ' seekerLaunches=' + r.detail.wing.seekerLaunches
      + ' sim=' + r.detail.sim);
    for (const c of r.coverage) console.error('COVERAGE FAIL: ' + c);
    if (r.maxRounds === 0) console.error('WARNING: no live rounds were sampled during the run — the scenario produced no ordnance.');
    if (errors.length) console.error('WARNING: page errors observed (' + errors.length + '): ' + errors.slice(0, 2).join(' | '));
  }

  const problems = [];
  runs.forEach((r, i) => { for (const c of r.coverage) problems.push('run ' + (i + 1) + ': ' + c); });
  if (repeat && runs[0].fingerprint !== runs[1].fingerprint) {
    problems.push('--repeat mismatch: ' + runs[0].fingerprint + ' vs ' + runs[1].fingerprint);
  }
  let expected = null;
  if (expectPath) {
    let text = null;
    try { text = fs.readFileSync(expectPath, 'utf8'); }
    catch (e) {
      console.error('FATAL: cannot read --expect file "' + expectPath + '": ' + ((e && e.message) || e));
      await b.close();
      process.exit(2);
    }
    const lastLine = text.trim().split(/\r?\n/).filter(Boolean).pop();
    try { expected = JSON.parse(lastLine); }
    catch { console.error('FATAL: --expect file is not the single JSON line this script emits.'); await b.close(); process.exit(2); }
    if (!expected || typeof expected.fingerprint !== 'string') {
      console.error('FATAL: --expect file has no "fingerprint" string field.'); await b.close(); process.exit(2);
    }
    for (let i = 0; i < runs.length; i++) {
      if (runs[i].fingerprint !== expected.fingerprint) {
        problems.push('run ' + (i + 1) + ': ' + runs[i].fingerprint + ' != expected ' + expected.fingerprint);
        if (expected.detail) printDetailDiff('expected', expected.detail, 'actual-run' + (i + 1), runs[i].detail);
      }
    }
  }

  const ok = problems.length === 0;
  await b.close();
  if (capturePath) {
    if (!ok) {
      console.error('REFUSING to write ' + capturePath + ':\n  ' + problems.join('\n  '));
      process.exit(1);
    }
    fs.mkdirSync(path.dirname(path.resolve(capturePath)), { recursive: true });
    fs.writeFileSync(capturePath, JSON.stringify({ fingerprint: runs[0].fingerprint, detail: runs[0].detail }) + '\n');
    console.error('captured variant "' + variant.name + '" -> ' + capturePath + ' fingerprint=' + runs[0].fingerprint
      + ' (both runs agreed and every coverage floor was met)');
    process.exit(0);
  }
  if (!expectPath && !repeat) {
    // legacy capture mode: exactly one JSON line on stdout — but never a line that
    // the coverage floors disagree with.
    if (ok) process.stdout.write(JSON.stringify({ fingerprint: runs[0].fingerprint, detail: runs[0].detail }) + '\n');
    else console.error('REFUSING to emit a golden line:\n  ' + problems.join('\n  '));
  } else {
    const out = { ok, variant: variant.name, fingerprints: runs.map((r) => r.fingerprint) };
    if (repeat) out.repeat = true;
    if (expected) out.expected = expected.fingerprint;
    if (problems.length) out.problems = problems;
    out.detail = runs[runs.length - 1].detail;
    process.stdout.write(JSON.stringify(out) + '\n');
  }
  if (!ok) console.error('golden compare FAILED:\n  ' + problems.join('\n  '));
  process.exit(ok ? 0 : 1);
}

const invokedDirectly = (() => {
  try {
    const self = fileURLToPath(import.meta.url);
    const argv1 = process.argv[1] ? path.resolve(process.argv[1]) : '';
    return process.platform === 'win32' ? argv1.toLowerCase() === self.toLowerCase() : argv1 === self;
  } catch { return false; }
})();
if (invokedDirectly) await main();
