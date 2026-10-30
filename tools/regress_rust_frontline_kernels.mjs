// Bit-exact parity gate for the Rust frontline and fleet-teamwork kernels
// (the navigation maths of 15-frontline.js and the fleet planning, lane
// weighting, decision and approach maths of 17-fleet-teamwork.js).
//
// Both shipped modules carry the JavaScript reference bodies plus the same
// embedded Rust WebAssembly (one artifact, two homes, one instance per
// module). This gate drives each module's exported API twice — once with the
// kernel bridge active and once with `setEngine('js')` forcing the reference —
// and compares every produced value: the `{x,y,stop}` triples and the
// `combatPosition` null sentinel under `Object.is`, the `select` winner and
// `assignment` element by object identity, and the teamwork plan and
// decision objects by a key-ordered, NaN-and-negative-zero-tagged
// serialization (which also locks the key order the saves serialize).
//
// Cache discipline matters more here than in the other kernel gates: the
// teamwork `derived`/`weights` WeakMap caches live in the module closure and
// survive an engine flip, so every teamwork case builds its plan object
// *inside* the run that consumes it. No cache can hand one engine's answer
// to the other.
//
// The identity-keyed pieces stay JavaScript by design — `derived`/`weights`,
// the threat `targetWeight`, `targetContext`, the profile tables and the
// validators — so this gate covers the wrapped entry points: frontline
// `select`, `advance`, `patrol`, `capture`, `plan`, `assignment`,
// `approach`, `combatPosition`, `targetWeight`/`contactWeight`, and teamwork
// `plan`, `decision`, `approach`.
//
// Delegation must be exact and must not count as a kernel fallback: a
// non-array candidate list, a nullish candidate (where the reference loop
// itself throws), a null anchor, a non-function `sensorRange` and a plan
// without contacts all take the reference path at both engines with the
// identical result or thrown message. The final counters are part of the
// gate: kernel `calls > 2000` per module proves the kernel actually
// answered, `fallbacks === 0` proves no comparison passed because a bridge
// declined to run, and `arenaGrows === 0` proves the candidate fields stayed
// inside the arena the instantiation grew. The footer hashes both embeds and
// requires them to be the same artifact.
//
// Usage: node tools/regress_rust_frontline_kernels.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {evidencePath} from './evidence.mjs';

const require = createRequire(import.meta.url);
const F = require('../modular/js/15-frontline.js');
const T = require('../modular/js/17-fleet-teamwork.js');
assert.equal(F.kernels().engine, 'rust-wasm',
  'the frontline kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first)');
assert.equal(T.kernels().engine, 'rust-wasm',
  'the teamwork kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first)');

// A deterministic LCG; the same generator style as the other kernel gates.
let randomSeed = 47117;
const random = () => ((randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = list => list[Math.floor(random() * list.length) % list.length];
const CORNERS = [NaN, Infinity, -Infinity, 0, -0, 5e-324, 1.7976931348623157e308,
  -1.7976931348623157e308, 1e-8, 12000, -12000];
const coord = () => (random() < 0.25 ? pick(CORNERS) : (random() - 0.5) * 26000);
const IDS = [1, 2, 42, 4095, 4096, 65535, 2147483647, 2147483648, 4294967296, 9007199254740991,
  -7, 0.5, -0.5, NaN, Infinity];
const shipId = () => (random() < 0.2 ? pick(IDS) : Math.floor(1 + random() * 500000));
const RADII = [8, 12.5, 19.9, 20, 20.1, 34, 78, 90];
const KEYS = ['generic', 'stormglass', 'loom', 'inertial', 'aegis', 'martian', 'nomad',
  'imperium', 'aurora', 'militia', 'federation', 'xenohive', 'machine', 'reavers', 'veyra',
  'pirates', 'no-such-faction'];
const TW_KEYS = ['generic', 'loom', 'inertial', 'machine', 'veyra', 'federation', 'xenohive',
  'militia', 'stormglass', 'no-such-faction'];

// Runs `body` once per engine of module `M` and hands back both results.
// Anything the body throws is captured as {error: message} so throws compare.
function both(M, body) {
  const run = () => {
    try {
      return {value: body()};
    } catch (error) {
      return {error: error.message};
    }
  };
  M.setEngine('wasm');
  const wasm = run();
  M.setEngine('js');
  const reference = run();
  M.setEngine('wasm');
  return {wasm, reference};
}
// A serializer that keeps NaN, null and -0 distinct and preserves key order,
// so a decision or plan object that merely re-arranged its keys fails.
const tag = v => JSON.stringify(v, (k, x) =>
  typeof x === 'number' ? (Object.is(x, -0) ? '-0' : Number.isNaN(x) ? 'NaN' : x) : x);
const ok = (res, label) => assert.deepEqual(res.wasm, res.reference, label);
const results = {advanceChecks: 0, patrolChecks: 0, captureChecks: 0, approachChecks: 0,
  combatChecks: 0, contactChecks: 0, assignmentChecks: 0, selectChecks: 0, planChecks: 0,
  twPlanChecks: 0, decisionChecks: 0, twApproachChecks: 0, throws: 0, sequenceChecks: 0};

// ------------------------------------------------------------- frontline -----
// Named branch coverage: the r<20 lane scale, the NaN-hash id corners, the
// truthy-team capture side and the hypot||1 degenerate distance.
for (const [s, target, anchor] of [
  [{id: 4211, r: 34, x: -1200, y: 900, team: 1}, {x: 400, y: -600}, {x: 300, y: 250, r: 1400}],
  [{id: 907, r: 8, x: 350, y: -1100, team: 0}, {x: 350, y: -1100}, {x: 0, y: 0, r: 900}], // distance 0 -> ||1
  [{id: NaN, r: 20, x: Infinity, y: -Infinity, team: 2}, {x: NaN, y: 0}, {x: 0, y: NaN, r: NaN}], // corner soup
  [{id: -0.5, r: 19.999999, x: 1e-8, y: -0, team: -1}, {x: -0, y: 1e-8}, {x: 0, y: 0, r: 5e-324}],
]) {
  for (const time of [0, 987654.25, NaN]) {
    ok(both(F, () => F.advance(s, target)), 'advance named');
    results.advanceChecks++;
    ok(both(F, () => F.patrol(s, anchor, time)), 'patrol named');
    results.patrolChecks++;
  }
  ok(both(F, () => F.capture(s, anchor)), 'capture named');
  results.captureChecks++;
}
for (let caseIndex = 0; caseIndex < 3400; caseIndex++) {
  const s = {id: shipId(), r: random() < 0.2 ? pick(CORNERS) : pick(RADII),
    x: coord(), y: coord(), team: pick([0, 1, 2, NaN, 'x', null])};
  const target = {x: coord(), y: coord()};
  const anchor = {x: coord(), y: coord(), r: random() < 0.15 ? pick(CORNERS) : 200 + random() * 2400};
  ok(both(F, () => F.advance(s, target)), `advance fuzz ${caseIndex}`);
  results.advanceChecks++;
  const time = (random() - 0.2) * 4e6;
  ok(both(F, () => F.patrol(s, anchor, time)), `patrol fuzz ${caseIndex}`);
  results.patrolChecks++;
  ok(both(F, () => F.capture(s, anchor)), `capture fuzz ${caseIndex}`);
  results.captureChecks++;
  // Doctrine-driven helpers across every faction key (plus the unknown-key
  // generic fallback): the wing lane, the approach fade, the combat bearing
  // (with the broadside null sentinel), the contact weight and assignment.
  const key = pick(KEYS);
  ok(both(F, () => F.approach(s, target, anchor, key)), `approach fuzz ${caseIndex} ${key}`);
  results.approachChecks++;
  const range = random() < 0.2 ? pick(CORNERS) : 900;
  ok(both(F, () => F.combatPosition(s, target, range, key)),
    `combatPosition fuzz ${caseIndex} ${key}`);
  results.combatChecks++;
  const other = {id: shipId()};
  ok(both(F, () => F.contactWeight(F.targetContext(s, key), other)), `contactWeight fuzz ${caseIndex} ${key}`);
  results.contactChecks++;
  ok(both(F, () => F.targetWeight(s, other, key)), `targetWeight fuzz ${caseIndex} ${key}`);
  results.contactChecks++;
  const ids = Array.from({length: Math.floor(random() * 8)}, () => Math.floor(random() * 1000));
  const got = [];
  const ares = both(F, () => {
    got.push(F.assignment(s, ids, key));
    return null;
  });
  ok(ares, `assignment fuzz ${caseIndex} ${key}`);
  assert.equal(got.length, 2, `assignment fuzz ${caseIndex}: both engines must reach the capture`);
  assert.ok(Object.is(got[0], got[1]), `assignment identity fuzz ${caseIndex} ${key}: ${got[0]} vs ${got[1]}`);
  results.assignmentChecks++;
}
// Non-numeric arguments route through ToNumber in the reference; the kernel
// path sees the identical Float64 coercion, and both must agree.
for (const s of [{id: '7', r: '30', x: '10', y: '20', team: true},
  {id: {}, r: [], x: null, y: undefined, team: 1},
  {id: 3, r: true, x: false, y: 0, team: 0}]) {
  const target = {x: '100', y: null};
  ok(both(F, () => F.advance(s, target)), `advance coercion ${tag(s)}`);
  results.advanceChecks++;
}

// Bulk select/plan: candidate fields through the skip predicate, duplicate
// ids through the tie-break, coordinates on the 12000-radius boundary, and
// the winner compared by object identity.
const caseDuplicateIds = (n, i) => (random() < 0.3 ? Math.floor(i / 2) + 1 : i + 1);
const fleet = (n, team, system, anchor) => Array.from({length: n}, (void0, i) => {
  const edge = random() < 0.12; // park candidates right on the search radius
  const angle = random() * Math.PI * 2, radius = edge ? 12000 * pick([0.9999999, 1, 1.0000001]) : random() * 14000;
  return {
    id: caseDuplicateIds(n, i), team: random() < 0.5 ? team : pick([team === 0 ? 1 : 0, 2, NaN]),
    alive: random() < 0.85, transit: random() < 0.06, warp: random() < 0.05 ? random() * 4 : 0,
    systemId: random() < 0.8 ? system : pick([system + 1, NaN]),
    r: pick(RADII),
    x: anchor.x + Math.cos(angle) * radius + (random() < 0.08 ? NaN : 0),
    y: anchor.y + Math.sin(angle) * radius,
  };
});
for (let caseIndex = 0; caseIndex < 760; caseIndex++) {
  const team = caseIndex % 2, system = caseIndex % 3;
  const anchor = {id: 3, x: coord(), y: coord(), r: 1800};
  const candidates = caseIndex % 9 === 0 ? [] : fleet(Math.floor(random() * 60), team, system, anchor);
  const sel = [];
  const res = both(F, () => {
    sel.push(F.select(candidates, team, system, anchor));
    return null;
  });
  ok(res, `select fuzz ${caseIndex}`);
  assert.equal(sel.length, 2, `select fuzz ${caseIndex}: both engines must reach the capture`);
  assert.ok(Object.is(sel[0], sel[1]), `select identity fuzz ${caseIndex}: ${sel[0]} vs ${sel[1]}`);
  results.selectChecks++;
  const plans = [];
  const pres = both(F, () => {
    plans.push(F.plan(candidates, team, system, anchor));
    return null;
  });
  ok(pres, `plan fuzz ${caseIndex}`);
  assert.equal(plans.length, 2, `plan fuzz ${caseIndex}: both engines must reach the capture`);
  assert.equal(plans[0].length, plans[1].length, `plan length fuzz ${caseIndex}`);
  for (let i = 0; i < plans[0].length; i++) {
    assert.ok(Object.is(plans[0][i], plans[1][i]), `plan fuzz ${caseIndex} item ${i}`);
  }
  results.planChecks++;
}
// Delegation and throw parity: a Set (iterable but not an array) runs the
// reference at both engines; nullish candidates, null anchors and non-array
// lists produce the reference's own TypeError from both paths without a
// single kernel fallback.
{
  const before = F.kernels();
  const base = {id: 5, alive: true, team: 1, transit: false, warp: 0, systemId: 0, r: 30, x: 40, y: -60};
  const set = new Set([base]);
  ok(both(F, () => [...F.plan(set, 0, 0, {id: 1, x: 0, y: 0})]), 'plan Set iterable delegation');
  results.planChecks++;
  ok(both(F, () => F.select(String('x'), 0, 0, {id: 1, x: 0, y: 0})), 'select non-array delegation');
  results.selectChecks++;
  for (const anchor of [null, undefined]) {
    ok(both(F, () => F.select([base], 0, 0, anchor)), 'select null anchor delegation');
    ok(both(F, () => F.plan([base], 0, 0, anchor)), 'plan null anchor delegation');
    results.selectChecks++;
    results.planChecks++;
  }
  for (const cands of [[base, null], [undefined, base]]) {
    const res = both(F, () => F.select(cands, 0, 0, {id: 1, x: 0, y: 0}));
    assert.ok(res.reference.error, 'a nullish candidate must throw at both engines (select)');
    ok(res, 'select nullish candidate throw parity');
    const pres = both(F, () => F.plan(cands, 0, 0, {id: 1, x: 0, y: 0}));
    assert.ok(pres.reference.error, 'a nullish candidate must throw at both engines (plan)');
    ok(pres, 'plan nullish candidate throw parity');
    results.throws += 2;
    results.selectChecks++;
    results.planChecks++;
  }
  const after = F.kernels();
  assert.equal(after.fallbacks, before.fallbacks,
    `reference delegation and throws must not count as kernel fallbacks, saw ${after.fallbacks - before.fallbacks}`);
}

// ------------------------------------------------------------- teamwork ------
// Ships carry component masses, structures, weapon states, bomber types,
// retreat flags (truthy variants versus the strict `=== true` damaged test)
// and locks, including self-locks, off-list synthetic locks and locks whose
// subject sits outside the search radius. Every plan object is built inside
// the run that consumes it (see the cache-discipline note at the top).
const mkShip = (i, anchor) => {
  const ship = {
    id: i, team: random() < 0.5 ? 0 : 1, alive: random() < 0.9, transit: random() < 0.05,
    warp: random() < 0.04 ? random() * 3 : 0, systemId: random() < 0.92 ? 0 : 1,
    r: random() < 0.25 ? pick([8, 9, 19.9, 20, 20.1]) : pick(RADII),
    x: random() < 0.05 ? pick([NaN, Infinity]) : anchor.x + (random() - 0.5) * 22000,
    y: random() < 0.05 ? pick([NaN, Infinity]) : anchor.y + (random() - 0.5) * 8600,
  };
  if (random() < 0.8) ship.d = {mass: random() < 0.1 ? pick([0, NaN, Infinity, -200]) : 24 + random() * 576};
  if (random() < 0.85) ship.structure = random() < 0.12 ? pick([NaN, 0, 0.69, 0.7]) : random();
  else delete ship.structure;
  if (random() < 0.85) ship.systems = {weapons: random() < 0.1 ? pick([NaN, -1]) : random()};
  else delete ship.systems;
  if (random() < 0.15) ship.type = 'bomber';
  const ret = random();
  ship.retreating = ret < 0.1 ? true : ret < 0.14 ? 1 : ret < 0.17 ? 'yes' : ret < 0.2 ? undefined : false;
  if (random() < 0.45) ship.group = {id: Math.floor(random() * 400) - 60};
  return ship;
};
let decisionFuel = 0;
for (let caseIndex = 0; caseIndex < 560; caseIndex++) {
  const team = 0, system = 0;
  const anchor = {id: 2 + (caseIndex % 4), x: (random() - 0.5) * 5200, y: (random() - 0.5) * 10400, r: 1500};
  const n = Math.floor(random() * 130);
  const candidates = Array.from({length: n}, (void0, i) => mkShip(caseDuplicateIds(n, i), anchor));
  for (const s of candidates) {
    const roll = random();
    if (roll < 0.4 && n) {
      // Locks sit inside the locking ship's own sensors (the reference only
      // lets a fleet observe what a live ally lock covers), so the plan the
      // kernel rebuilds carries real contacts, lanes and support requests.
      const t = candidates[Math.floor(random() * n)];
      const ang = random() * Math.PI * 2, dist = random() * 950;
      s.target = {...t, x: s.x + Math.cos(ang) * dist, y: s.y + Math.sin(ang) * dist,
        team: random() < 0.8 ? 1 : 0};
    } else if (roll < 0.5) {
      // Self-lock on own team: must never create a contact.
      s.target = candidates.length && candidates.indexOf(s) >= 0 ? {...s} : undefined;
    } else if (roll < 0.58) {
      // Off-list synthetic lock far outside every sensor.
      s.target = {id: 900000 + s.id, team: pick([0, 1, team, NaN]), alive: true,
        x: anchor.x + (random() - 0.5) * 30000, y: anchor.y + (random() - 0.5) * 30000};
    }
  }
  const sensorRange = caseIndex % 11 === 0 ? (s => (s.id % 7 === 0 ? NaN : 600 + (s.id % 5) * 120))
    : (s => 600 + (s.id % 5) * 120);
  const keys = [pick(TW_KEYS), TW_KEYS[caseIndex % TW_KEYS.length]];
  const ships = candidates.filter((void0, i) => i % 7 === 0).slice(0, 12);
  // plan and decisions in ONE body: the plan object this run builds is the
  // only plan this run's decisions may see, so the profile-weight caches
  // cannot carry a value across the engine flip. Both keys are evaluated
  // against the same run-built plan, so each is its own cache miss per engine.
  const res = both(T, () => {
    const p = T.plan(candidates, team, system, anchor, sensorRange);
    return tag(p) + ' || ' + keys.map(key =>
      ships.map(s => tag(T.decision(s, p, key, anchor))).join(' ; ')).join(' || ');
  });
  ok(res, `teamwork plan fuzz ${caseIndex} ${keys}`);
  assert.equal(res.wasm.error, undefined, `teamwork plan fuzz ${caseIndex} must not throw`);
  results.twPlanChecks++;
  results.decisionChecks += ships.length * keys.length;
  decisionFuel += ships.length * keys.length;
}
// Decision corners and delegation: a plan with no contacts is the reference
// null without touching the kernel; a malformed plan throws the reference
// TypeError at both engines without declining; a Set of candidates, a
// non-function sensorRange and a null anchor delegate untouched.
{
  const before = T.kernels();
  const anchor = {id: 5, x: 900, y: -250, r: 1500};
  const s = {id: 77, team: 0, r: 30, x: 400, y: 100, group: {id: 9}};
  const emptyish = {team: 0, system: 0, site: 5, contacts: [], pressure: Array(9).fill(0),
    friendly: Array(9).fill(0), lanes: Array.from({length: 9}, () => []), supports: Array(9).fill(null)};
  ok(both(T, () => T.decision(s, emptyish, 'generic', anchor)), 'decision empty-contacts null');
  results.decisionChecks++;
  for (const bad of [{}, 5]) {
    const res = both(T, () => T.decision(s, bad, 'generic', anchor));
    assert.ok(res.reference.error, `plan ${tag(bad)} must throw the reference TypeError`);
    ok(res, `decision malformed-plan throw parity ${tag(bad)}`);
    results.throws++;
    results.decisionChecks++;
  }
  const ship = {...s, alive: true, transit: false, warp: 0, systemId: 0, structure: 1};
  ok(both(T, () => [...T.plan(new Set([ship]), 0, 0, anchor, () => 900)]), 'teamwork plan Set delegation');
  results.twPlanChecks++;
  ok(both(T, () => T.plan([ship], 0, 0, anchor, 'not-a-function')), 'sensorRange non-function delegation');
  results.twPlanChecks++;
  for (const badAnchor of [null, undefined]) {
    ok(both(T, () => T.plan([ship], 0, 0, badAnchor, () => 900)), 'teamwork plan null anchor delegation');
    results.twPlanChecks++;
  }
  const after = T.kernels();
  assert.equal(after.fallbacks, before.fallbacks,
    `teamwork delegation and throws must not count as kernel fallbacks, saw ${after.fallbacks - before.fallbacks}`);
}
// approach: lane offsets through the fade, including degenerate distances.
for (let caseIndex = 0; caseIndex < 900; caseIndex++) {
  const s = {x: coord(), y: coord()};
  const target = {x: coord(), y: coord()};
  const base = {x: coord(), y: coord()};
  const decision = {kind: 'breach', targetId: 1, allyId: 0,
    lane: random() < 0.15 ? pick(CORNERS) : Math.floor(random() * 9),
    sourceLane: random() < 0.15 ? pick(CORNERS) : Math.floor(random() * 9)};
  ok(both(T, () => T.approach(s, target, base, decision)), `teamwork approach fuzz ${caseIndex}`);
  results.twApproachChecks++;
}
for (const args of [[{x: 0, y: 0}, {x: 300, y: 0}, {x: 0, y: 100}, null],
  [null, {x: 1, y: 1}, {x: 2, y: 2}, {lane: 0, sourceLane: 0}]]) {
  const res = both(T, () => T.approach(...args));
  assert.ok(res.reference.error, 'a null ship or decision must throw at both engines');
  ok(res, `teamwork approach delegation ${tag(args[3])}`);
  results.throws++;
  results.twApproachChecks++;
}

// ------------------------------------------------- pinned-engine sequence ----
// A fixed interleaving across both modules: the same 40-call choreography is
// run through both engines in order, so any cross-instance interference (the
// two modules share one artifact but must never share state, caches or
// scratch memory) shows up as the sequence diverging between the runs.
{
  const anchor = {id: 6, x: 800, y: -300, r: 1600};
  const candidates = fleet(80, 0, 0, anchor).map((s, i) => ({...s, id: i + 1}));
  const choreography = [];
  for (let i = 0; i < 8; i++) {
    const s = candidates[i * 4], key = KEYS[(i * 3) % KEYS.length];
    choreography.push(() => F.advance(s, candidates[i * 7 + 1]));
    choreography.push(() => F.combatPosition(s, candidates[i * 5 + 2], 950 + i * 40, key));
    choreography.push(() => F.select(candidates, i % 2, 0, anchor));
    choreography.push(() => T.plan(candidates, 0, 0, anchor, ship => 700 + (ship.id % 5) * 100));
    choreography.push(() => T.approach(s, candidates[(i * 9) % candidates.length], anchor, {lane: i % 9, sourceLane: (i + 4) % 9}));
  }
  const run = engine => {
    F.setEngine(engine); T.setEngine(engine);
    return choreography.map(fn => {
      try {
        return tag(fn()) ?? 'undefined';
      } catch (error) {
        return `error:${error.message}`;
      }
    });
  };
  const wasm = run('wasm'), reference = run('js');
  F.setEngine('wasm'); T.setEngine('wasm');
  assert.equal(wasm.length, reference.length);
  for (let i = 0; i < wasm.length; i++)
    assert.equal(wasm[i], reference[i], `sequence step ${i}`);
  results.sequenceChecks = wasm.length;
}

// ------------------------------------------------------------- gate counters --
const frontlineStatus = F.kernels(), teamworkStatus = T.kernels();
assert.ok(frontlineStatus.calls > 2000, `the frontline kernel must have answered for real, saw ${frontlineStatus.calls} calls`);
assert.ok(teamworkStatus.calls > 2000, `the teamwork kernel must have answered for real, saw ${teamworkStatus.calls} calls`);
assert.equal(frontlineStatus.fallbacks, 0, `no comparison may pass by silently falling back, saw ${frontlineStatus.fallbacks} frontline fallbacks`);
assert.equal(teamworkStatus.fallbacks, 0, `no comparison may pass by silently falling back, saw ${teamworkStatus.fallbacks} teamwork fallbacks`);
assert.equal(frontlineStatus.engine, 'rust-wasm');
assert.equal(teamworkStatus.engine, 'rust-wasm');
assert.equal(frontlineStatus.reason, '');
assert.equal(teamworkStatus.reason, '');
assert.equal(frontlineStatus.arenaGrows, 0, 'the frontline candidate arena must have fitted the gate field without growing');
assert.equal(teamworkStatus.arenaGrows, 0, 'the teamwork candidate arena must have fitted the gate field without growing');

const result = {
  kernelAbi: frontlineStatus.abi,
  ...results,
  decisions: decisionFuel,
  frontlineCalls: frontlineStatus.calls,
  teamworkCalls: teamworkStatus.calls,
};
{
  // Both embeds must be present, wasm-shaped and the very same artifact.
  const hash = (file, marker, name) => {
    const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
    const embed = new RegExp(`// BEGIN GENERATED ${marker}[\\s\\S]*?const ${name}=new Uint8Array\\(\\[([\\d,]+)\\]\\)[\\s\\S]*?// END GENERATED ${marker}`).exec(source);
    assert.ok(embed, `the ${marker} embed was not found to hash`);
    const bytes = Uint8Array.from(embed[1].split(',').map(Number));
    assert.ok(bytes.length > 1000 && bytes[0] === 0 && bytes[1] === 97, `the ${marker} embed does not look like a wasm module`);
    return {bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex')};
  };
  const frontline = hash('../modular/js/15-frontline.js', 'FRONTLINE WASM', 'FRONTLINE_WASM');
  const teamwork = hash('../modular/js/17-fleet-teamwork.js', 'TEAMWORK WASM', 'TEAMWORK_WASM');
  assert.equal(frontline.sha256, teamwork.sha256, 'the frontline and teamwork embeds must be the same artifact');
  result.wasmBytes = frontline.bytes;
  result.wasmSHA256 = frontline.sha256;
}
console.log(JSON.stringify(result));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(result, null, 2) + '\n');
}
