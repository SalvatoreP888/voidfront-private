// Bit-exact parity gate for the Rust tick-core kernels (port #6): the swept
// rock scan of `updateRounds`, the elliptical shield test `rayShield`, the
// voxel hull trace `traceHullWide`, the scalar glue of `integrateThrusters`
// and the legacy inertial integration tail of `modular/js/03-main.js`.
//
// `03-main.js` is the browser module itself (it starts by resolving
// `document.getElementById('vf')`), so this gate — unlike the earlier kernel
// gates that `require` their module — drives the shipped page through the
// harness and exercises `vf().__test.tickKernels` in the page. Each family
// runs twice per case: once with the embedded Rust WebAssembly answering and
// once with `setEngine('js')` forcing the untouched reference bodies, over
//
//   * the rock scan against hand-built candidate lists (station-site guard,
//     the `1.000001` sentinel and strict first-wins ties);
//   * `rayShield` against plain ship objects with four banks, ancient ward
//     ships with emitter health, and every guard (own-team, no shield, dead
//     core) — hit objects compared with NaN/-0-significant serialization,
//     the ward hit keeping its `innerWard` tag;
//   * `traceHullWide` over synthetic signed `Int8Array` grids (small pass and
//     row pass), real freshly-spawned hull grids, grids the kernel declines
//     (plain-array tops, fractional extents) and t0/t1 window fractions;
//   * `integrateThrusters`' numbers on real fixture ships (the drive-cache
//     `WeakMap`, `Components.propulsion`/`solvePropulsion` and
//     `Visual.rememberDrive` run on both paths), across the
//     `Number.isFinite(facing)` branch and the pacing-control branch;
//   * the inertial tail's numbers on real ships and on hostile-number fakes;
//     the reference tail mutates its ship, so every case snapshots the
//     tail's seven fields and restores them after the reference pass.
//
// The fallback counter must stay at zero — no comparison may pass because
// the kernel quietly did not run — the arena must never grow mid-gate, the
// per-entry counters must account for every call with all six entries
// nonzero, and a second page loaded with `?tick-kernel=js` must report the
// reference engine and still answer identical values.
//
// Usage: node tools/serve.mjs 8742   (or let tools/run_tests.mjs provide it)
//        node tools/regress_rust_tick_kernels.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser, openIsolatedSample, gotoApp, waitAppReady, selectComputeBackend, resolveBaseUrl} from './harness.mjs';
import {evidencePath} from './evidence.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';

const base = resolveBaseUrl();
const {browser, executablePath} = await launchBrowser();
let exitCode = 0;
try {
  const {context, page} = await openIsolatedSample(browser);
  await gotoApp(page, base);
  await waitAppReady(page);
  await selectComputeBackend(page, 'cpu'); // the kernels are host-side; keep the sim quiet and deterministic

  // The kernel must be embedded and instantiated by module load.
  const boot = await page.evaluate(() => {
    const k = document.getElementById('vf').__test.tickKernels;
    return k.status();
  });
  assert.equal(boot.engine, 'rust-wasm',
    `the tick kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first); saw ${boot.engine}: ${boot.reason}`);
  assert.equal(boot.abi, 1, 'tick kernel ABI generation changed');
  const counterBase = {...boot};

  // Fresh paused fixture battle: the same fixed-seed swarm the engaged
  // probe uses; real ships supply component states and hull grids.
  await page.evaluate(setupSwarmBattle, {ships: 126});

  const suite = await page.evaluate(() => {
    const k = document.getElementById('vf').__test.tickKernels;
    // Deterministic LCG, same generator style as the other kernel gates.
    let seed = 773421;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const pick = list => list[Math.floor(random() * list.length) % list.length];
    const CORNERS = [NaN, Infinity, -Infinity, 0, -0, 5e-324, 1.7976931348623157e308, -1.7976931348623157e308, 1e-8];
    const coord = () => (random() < 0.06 ? pick(CORNERS) : (random() - 0.5) * 1800);
    const num = () => (random() < 0.05 ? pick(CORNERS) : (random() - 0.5) * 300);
    // Runs the body under the kernel and under the reference. Thrown
    // messages are captured so throws compare too.
    const fails = [];
    // NaN/-0-significant serialization.
    const tag = v => JSON.stringify(v, (key, x) =>
      typeof x === 'number' ? (Object.is(x, -0) ? '-0' : Number.isNaN(x) ? 'NaN' : x) : x);
    const results = {rocks: 0, shield: 0, hulltrace: 0, thrust: 0, inertial: 0, declined: 0, throws: 0};
    // Runs the body under the kernel and then under the reference and
    // requires the two answers to serialize identically (so -0 and NaN are
    // significant). Identical throws are a parity pass for the fuzz families
    // — the reference itself throws on a NaN bank index — but a throw is
    // never silently accepted on the guard checks, which compare exact
    // strings below. `both` answers the kernel run's value.
    const both = (label, body) => {
      const run = () => {
        try { return {value: body()}; } catch (error) { return {error: String(error && error.message || error)}; }
      };
      k.setEngine('wasm');
      const w = run();
      k.setEngine('js');
      const r = run();
      k.setEngine('wasm');
      if (JSON.stringify(w) !== JSON.stringify(r)) fails.push(`${label}: ${JSON.stringify(w)} vs ${JSON.stringify(r)}`);
      else if (w.error) fails.push(`${label}: both threw ${w.error}`);
      if (w.error) results.throws++;
      return w.value;
    };

    // The fixture battle is already staged (paused, seeded, component ships
    // spawned and targeting). Real ships supply component states, hull
    // grids and shield banks.
    const state = document.getElementById('vf').__test.state();
    const real = state.ships.filter(s => s.alive && s.componentState);

    // ---------------------------------------------------------------- rocks
    for (let caseIndex = 0; caseIndex < 260; caseIndex++) {
      const n = Math.floor(random() * 26);
      const list = [];
      for (let i = 0; i < n; i++) list.push({x: coord(), y: coord(), r: random() < 0.05 ? pick(CORNERS) : 3 + random() * 30,
        station: i % 6 === 0, id: i});
      if (caseIndex % 9 === 0 && list.length) { // explicit tie: identical twins
        const a = list[0];
        list.push({x: a.x, y: a.y, r: a.r});
        if (list.length > 2) list.splice(1, 0, {x: a.x, y: a.y, r: a.r});
      }
      const p = {x: coord(), y: coord(), r: random() < 0.05 ? pick(CORNERS) : 1 + random() * 5,
        vx: (random() - 0.5) * 900, vy: (random() - 0.5) * 900, siteSource: Math.floor(random() * 8)};
      const ex = p.x + p.vx / 60, ey = p.y + p.vy / 60;
      both(`rocks ${caseIndex}`, () => {
        const hit = k.rockBest(list, p, ex, ey);
        return tag(hit === null ? null : {index: list.indexOf(hit.a), t: hit.t});
      });
      results.rocks++;
    }

    // --------------------------------------------------------------- shield
    // Coordinates stay inside the envelope the game produces: a NaN angle or
    // NaN position sends the reference's bank index to NaN and it throws on
    // `shieldBanks[NaN]` — a genuine reference behavior the kernel mirrors
    // via abort-and-replay, but the replay would (by design) count a
    // fallback, so the fuzz does not hand it non-finite geometry. The abort
    // path itself is pinned in the host parity tests.
    const mkShieldShip = ward => {
      const s = {team: 0, shield: ward ? 60 : 40, systems: {core: 1}, angle: (random() - 0.5) * 3,
        px: (random() - 0.5) * 900, py: (random() - 0.5) * 900, x: (random() - 0.5) * 900, y: (random() - 0.5) * 900,
        shieldRx: 30 + random() * 60, shieldRy: 26 + random() * 50,
        shieldBanks: [0, 1, 2, 3].map(() => ({online: random() < 0.8, energy: random() * 80}))};
      if (ward) { s.factionKey = 'ancients'; s.ancient = {emitterHealth: [0, 1, 2, 3].map(() => random() < 0.15 ? random() * .4 : 1)}; }
      return s;
    };
    for (let caseIndex = 0; caseIndex < 260; caseIndex++) {
      const ward = caseIndex % 4 === 0;
      const s = mkShieldShip(ward);
      const inside = caseIndex % 3 === 0;
      const p = {team: 1, friendlyFire: false, x: s.x + (inside ? (random() - .5) * 4 : (random() - .5) * 1200),
        y: s.y + (inside ? (random() - .5) * 4 : (random() - .5) * 1200), r: 1 + random() * 5};
      const ex = s.x + (random() - .5) * 1500, ey = s.y + (random() - .5) * 1500;
      const t0 = caseIndex % 7 === 0 ? random() * 0.5 : 0, t1 = 1;
      both(`shield ${caseIndex}`, () => tag(k.rayShield(s, p, ex, ey, t0, t1)));
      results.shield++;
    }
    // Guards: the reference's own skip line must answer the string 'null'
    // under both engines.
    for (const s of [
      Object.assign(mkShieldShip(false), {shield: 0}),
      Object.assign(mkShieldShip(false), {systems: {core: 0.05}}),
      Object.assign(mkShieldShip(false), {shieldBanks: null}),
    ]) {
      const p = {team: 0, friendlyFire: false, x: 0, y: 0, r: 2};
      const g = both(`shield guard ${tag(s.shield)}`, () => tag(k.rayShield(s, p, 500, 0, 0, 1)));
      if (g !== 'null') fails.push(`shield guard skip answered ${g}`);
      results.shield++;
    }
    {
      const s = mkShieldShip(false), p = {team: 0, friendlyFire: false, x: 0, y: 0, r: 2};
      const g = both('shield own-team', () => tag(k.rayShield(s, p, 500, 0, 0, 1)));
      if (g !== 'null') fails.push(`shield own-team answered ${g}`);
      results.shield++;
    }

    // ---------------------------------------------------------- hulltrace
    const mkGridShip = big => {
      const nx = big ? 12 + Math.floor(random() * 8) : 4 + Math.floor(random() * 3);
      const ny = big ? 12 + Math.floor(random() * 8) : 4 + Math.floor(random() * 3);
      const top = new Int8Array(nx * ny).fill(-1);
      for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) if (random() < 0.5) top[x + y * nx] = Math.floor(random() * 3);
      const cs = 2 + random() * 4;
      return {vox: {top, nx, ny, plane: 1 + Math.floor(random() * 3), cs}, x: nx * cs / 2, y: ny * cs / 2,
        angle: random() < 0.5 ? 0 : (random() - 0.5) * 3, px: nx * cs / 2, py: ny * cs / 2};
    };
    for (let caseIndex = 0; caseIndex < 220; caseIndex++) {
      const s = mkGridShip(caseIndex % 2 === 0);
      const p = {x: (random() - 0.2) * 260, y: (random() - 0.2) * 260, r: caseIndex % 4 === 0 ? 0 : 1 + random() * 4};
      const ex = (random() - 0.2) * 260, ey = (random() - 0.2) * 260;
      const t0 = caseIndex % 8 === 0 ? random() * 0.5 : 0;
      both(`hulltrace ${caseIndex}`, () => tag(k.traceHullWide(s, p, ex, ey, t0, 1)));
      results.hulltrace++;
    }
    // Grids the kernel declines must still answer identically (the wrapper
    // runs the reference on both engines there).
    for (const bad of ['plain-array-top', 'fractional-nx', 'short-top']) {
      const s = mkGridShip(true);
      if (bad === 'plain-array-top') s.vox.top = Array.from(s.vox.top);
      if (bad === 'fractional-nx') { s.vox.nx = 10.5; s.vox.top = new Int8Array(Math.ceil(10.5) * s.vox.ny).fill(0); }
      if (bad === 'short-top') s.vox.top = s.vox.top.slice(0, Math.max(1, s.vox.nx * s.vox.ny - 4));
      const p = {x: 40, y: 40, r: 2};
      both(`declined ${bad}`, () => tag(k.traceHullWide(s, p, 120, 90, 0, 1)));
      results.declined++;
    }
    // Real freshly-spawned hull grids, rays through the hull.
    {
      const withVox = real.filter(s => s.vox instanceof Object || (s.vox && s.vox.top instanceof Int8Array)).slice(0, 14);
      for (const s of withVox) {
        const v = s.vox && s.vox.top instanceof Int8Array ? s.vox : (s.model && s.model.top instanceof Int8Array ? s.model : null);
        if (!v) continue;
        for (let shot = 0; shot < 6; shot++) {
          const p = {x: s.x + (random() - .5) * v.nx * v.cs * 2.4, y: s.y + (random() - .5) * v.ny * v.cs * 2.4, r: 1 + random() * 4};
          const ex = s.x + (random() - .5) * v.nx * v.cs * 2.4, ey = s.y + (random() - .5) * v.ny * v.cs * 2.4;
          both(`hulltrace real ${s.id}/${shot}`, () => tag(k.traceHullWide(s, p, ex, ey, 0, 1)));
          results.hulltrace++;
        }
      }
    }

    // ------------------------------------------------------- thrust numbers
    const ships = real.slice(0, 26);
    for (const s of ships) {
      for (const velocity of [
        {vx: 40 + random() * 120, vy: -30 + random() * 120},
        {vx: 220 + random() * 400, vy: -(220 + random() * 400)},
        {vx: 0, vy: 0},
      ]) {
        for (const facing of [null, random() < 0.5 ? Math.PI * 0.75 : NaN]) {
          both(`thrust ${s.id}`, () => tag(k.thrustNumbers(s, velocity, facing)));
          results.thrust++;
        }
      }
    }

    // ------------------------------------------------------ inertial tail
    const TAIL_FIELDS = ['vx', 'vy', 'flame', 'impactSpin', 'angle', 'omega', 'omegaImpactSpin'];
    const inertialCase = (s, ai, label) => {
      s.aiVel = ai;
      both(label, () => {
        const snap = Object.fromEntries(TAIL_FIELDS.map(f => [f, s[f]]));
        try { return tag(k.inertialNumbers(s)); } finally { Object.assign(s, snap); }
      });
      results.inertial++;
    };
    for (const s of ships.slice(0, 18)) {
      inertialCase(s, {vx: 60 + random() * 160, vy: -40 + random() * 160}, `inertial real ${s.id}`);
      inertialCase(s, {vx: 0, vy: 0}, `inertial real ${s.id} hold`);
    }
    for (let caseIndex = 0; caseIndex < 160; caseIndex++) {
      const s = {vx: num(), vy: num(), angle: num(), impactSpin: random() < 0.3 ? pick(CORNERS) : num(),
        systems: {engine: pick([1, 0, 0.42, random(), 2])}, r: 30, type: 'cruiser', d: {a: 8, turn: 1.2},
        target: null, pilot: null, order: null};
      inertialCase(s, {vx: num(), vy: num()}, `inertial fake ${caseIndex}`);
    }

    return {fails: fails.slice(0, 12), failCount: fails.length, results, status: k.status()};
  });

  assert.equal(suite.failCount, 0, `parity failures: ${JSON.stringify(suite.fails)}`);
  const status = suite.status;
  const delta = key => status[key] - counterBase[key];
  const entryDelta = {};
  for (const key of Object.keys(status.entries)) entryDelta[key] = status.entries[key] - counterBase.entries[key];
  const entrySum = Object.values(entryDelta).reduce((a, b) => a + b, 0);
  assert.ok(delta('calls') > 1000, `the kernel must have answered the whole suite, saw ${delta('calls')} calls`);
  assert.equal(delta('fallbacks'), 0, 'no comparison may pass by the kernel quietly falling back');
  assert.equal(delta('arenaGrows'), 0, 'the arena must be pre-grown; the gate must not grow module memory');
  assert.equal(entrySum, delta('calls'), 'the per-entry counters must account for every kernel call');
  for (const [name, count] of Object.entries(entryDelta))
    assert.ok(count > 0, `the ${name} entry point answered no calls`);

  // A page loaded with `?tick-kernel=js` must boot on the reference and
  // still answer (then be switchable back to the kernel).
  const {context: jsContext, page: jsPage} = await openIsolatedSample(browser);
  await gotoApp(jsPage, base + '?tick-kernel=js');
  await waitAppReady(jsPage);
  const jsBoot = await jsPage.evaluate(() => {
    const k = document.getElementById('vf').__test.tickKernels;
    const before = k.status();
    const s = {team: 0, shield: 40, systems: {core: 1}, angle: 0, px: 0, py: 0, x: 0, y: 0,
      shieldRx: 40, shieldRy: 36, shieldBanks: [0, 1, 2, 3].map(() => ({online: true, energy: 30}))};
    const answer = k.rayShield(s, {team: 1, x: 8, y: 0, r: 2}, 400, 0, 0, 1);
    const switched = k.setEngine('wasm').engine;
    return {before, answer: JSON.stringify(answer), switched};
  });
  assert.equal(jsBoot.before.engine, 'js-reference', '?tick-kernel=js must boot on the reference');
  assert.equal(jsBoot.before.wanted, false, '?tick-kernel=js must mark the kernel unwanted');
  assert.match(jsBoot.before.reason, /disabled by \?tick-kernel=js/, 'the decline must name its source');
  assert.equal(jsBoot.answer, 'null', 'the guard-declined shield answer must still be the reference null');
  assert.equal(jsBoot.switched, 'rust-wasm', 'setEngine(wasm) must bring the kernel back on the JS page');
  await jsContext.close();

  const result = {
    kernelAbi: status.abi,
    ...suite.results,
    tickCalls: delta('calls'),
    tickEntries: entryDelta,
  };
  {
    const source = fs.readFileSync(new URL('../modular/js/03-main.js', import.meta.url), 'utf8');
    const embed = new RegExp('// BEGIN GENERATED TICK WASM[\\s\\S]*?const TICK_WASM=new Uint8Array\\(\\[([\\d,]+)\\]\\)[\\s\\S]*?// END GENERATED TICK WASM').exec(source);
    assert.ok(embed, 'the TICK WASM embed was not found to hash');
    const bytes = Uint8Array.from(embed[1].split(',').map(Number));
    assert.ok(bytes.length > 1000 && bytes[0] === 0 && bytes[1] === 97, 'the TICK WASM embed does not look like a wasm module');
    result.wasmBytes = bytes.length;
    result.wasmSHA256 = crypto.createHash('sha256').update(bytes).digest('hex');
  }
  console.log(JSON.stringify(result));
  if (process.env.VF_EVIDENCE_NAME) {
    if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
    fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(result, null, 2) + '\n');
  }
} catch (error) {
  console.error(String(error && error.stack || error));
  exitCode = 1;
} finally {
  await browser.close();
}
process.exitCode = exitCode;
