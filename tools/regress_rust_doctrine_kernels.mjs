// Bit-exact parity gate for the Rust doctrine kernels (the pacing angular
// controller from 12-battle-pacing.js and the capital line spacing, station
// tightening and broadside facing from 39-capital-tactics.js).
//
// Both shipped modules carry the JavaScript reference bodies plus the same
// embedded Rust WebAssembly (one artifact, two homes, one instance per
// module). This gate drives each module's exported API twice — once with the
// kernel bridge active and once with `setEngine('js')` forcing the reference —
// and compares every produced value with `Object.is`, including signed zero,
// NaN, thrown messages, the `tighten` object-identity semantics (`base`
// itself versus a `{...base,x,y}` copy) and the `facing` `null` sentinel.
// No tolerance is used anywhere.
//
// The string/flag predicates stay JavaScript by design — `eligible`,
// `guardian`, `adjustable`, the pacing profile table and the phase name set —
// so this gate covers the four wrapped entry points and nothing else:
// `angularControl`, `spacing`, `tighten`, `facing`.
//
// Ship objects are built fresh inside each engine's run, so no cache can
// hand one engine's answer to the other. The final counters are part of the
// gate: kernel `calls > 2000` per module proves the kernel actually answered,
// and `fallbacks === 0` proves no comparison passed because a bridge declined
// to run. The footer hashes both embeds and requires them to be the same
// artifact.
//
// Usage: node tools/regress_rust_doctrine_kernels.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {evidencePath} from './evidence.mjs';

const require = createRequire(import.meta.url);
const P = require('../modular/js/12-battle-pacing.js');
const C = require('../modular/js/39-capital-tactics.js');
assert.equal(P.kernels().engine, 'rust-wasm',
  'the pacing kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first)');
assert.equal(C.kernels().engine, 'rust-wasm',
  'the capital tactics kernel must be embedded for this gate (run node tools/build_rust_wasm.mjs first)');

// A deterministic LCG; the same generator style as the other kernel gates.
let randomSeed = 20523;
const random = () => ((randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = list => list[Math.floor(random() * list.length) % list.length];
const CORNERS = [NaN, Infinity, -Infinity, 0, -0, 5e-324, 1.7976931348623157e308,
  -1.7976931348623157e308, 1e-8, 2600, -2600];
const coord = () => (random() < 0.3 ? pick(CORNERS) : (random() - 0.5) * 8000);
const TYPES = ['fighter', 'bomber', 'frigate', 'destroyer', 'cruiser', 'battleship', 'carrier',
  'flagship', 'bastion', 'spear', 'no-such-type', 'toString', 'constructor', 'valueOf', ''];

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
function sameValue(a, b, label) {
  assert.ok(Object.is(a, b), `${label}: ${a} !== ${b}`);
}
function deepSame(a, b, label) {
  if (typeof a === 'number' || typeof b === 'number') return sameValue(a, b, label);
  if (a && b && typeof a === 'object') {
    assert.deepEqual(Object.keys(a), Object.keys(b), `${label}: keys`);
    for (const k of Object.keys(a)) deepSame(a[k], b[k], `${label}.${k}`);
    return;
  }
  assert.strictEqual(a, b, `${label}: ${a} !== ${b}`);
}
const results = {angularChecks: 0, spacingChecks: 0, tightenChecks: 0, facingChecks: 0,
  identityChecks: 0, throws: 0, sequenceChecks: 0};

// ---------------------------------------------------------------- pacing ----
// Named branch coverage first: hold, the |error| < .025 pin, the velocity
// heading, finite facing, both damping profiles and a missing profile.
for (const [angle, vx, vy, facing, maxSpeed, maxTurn, type, agile] of [
  [1.0, 0.05, 0.05, NaN, 0.5, 0.4, 'cruiser', false], // heavy hold
  [1.0, 300, -120, NaN, 0.5, 0.4, 'battleship', false], // heading from velocity
  [2.0, 0.01, 0.0, NaN, 0.9, 0.3, 'flagship', true], // |error| < .025 pin
  [0.4, 12, 40, 1.25, 0.72, 0.85, 'fighter', true], // finite facing, light agile
  [3.0, 0, 0, NaN, 0.44, 0.32, 'spear', false], // zero velocity, slow heading
  [0.7, -40, 90, NaN, 0.62, 0.55, 'no-such-type', true], // profile missing -> light
  [0.7, -40, 90, NaN, 0.62, 0.55, 'toString', true], // prototype key -> light
  [-2.5, NaN, 0.2, NaN, NaN, NaN, 'bastion', true], // NaN speed and clamp
  [0.5, Infinity, Infinity, NaN, 0.4, 0.25, 'bastion', false],
]) {
  const {wasm, reference} = both(P, () => P.angularControl(angle, vx, vy, facing, maxSpeed, maxTurn, type, agile));
  assert.deepEqual(wasm, reference, `angularControl named case ${[angle, vx, vy, facing, maxSpeed, maxTurn, type, agile]}`);
  results.angularChecks++;
}
// Fuzz: every argument through plain values and the hostile corners the game
// can actually deliver (NaN facing at a station, infinite velocities in a
// broken save, zero turn budgets).
for (let caseIndex = 0; caseIndex < 4096; caseIndex++) {
  const angle = coord();
  const vx = coord(), vy = coord();
  const facing = caseIndex % 4 === 1 ? NaN : caseIndex % 16 === 2 ? Infinity : coord();
  const maxSpeed = caseIndex % 32 === 3 ? NaN : random();
  const maxTurn = caseIndex % 32 === 8 ? NaN : random() * 2;
  const type = pick(TYPES);
  const agile = random() < 0.5;
  const {wasm, reference} = both(P, () => P.angularControl(angle, vx, vy, facing, maxSpeed, maxTurn, type, agile));
  assert.deepEqual(wasm, reference, `angularControl fuzz ${caseIndex}`);
  results.angularChecks++;
}
// Non-numeric arguments route to the reference body on both paths; the
// delegation must be exact, including object coercion through ToPrimitive.
for (const args of [[{}, 0, 0, 0, 1, 1, 'cruiser', false], [0, '2', 0, 0, 1, 1, 'cruiser', false],
  [0, 0, null, 0, 1, 1, 'cruiser', false], [0, 0, 0, undefined, 1, 1, 'fighter', true]]) {
  const {wasm, reference} = both(P, () => P.angularControl(...args));
  assert.deepEqual(wasm, reference, `angularControl delegation ${JSON.stringify(args)}`);
  results.angularChecks++;
}

// ------------------------------------------------------------- capital ------
const ship = (r, type, extra = {}) => ({r, type, team: 0, alive: true, x: 0, y: 0, ...extra});
// `spacing`: hull radii, gun range and doctrine range through the corners,
// all three guardian fields (a `carrier` type, a truthy `droneTender`, a
// truthy `biterBroodship`) and the nullish doctrine fallback.
for (let caseIndex = 0; caseIndex < 2048; caseIndex++) {
  const s_r = random() < 0.2 ? pick(CORNERS) : 20 + random() * 60;
  const t_r = random() < 0.2 ? pick(CORNERS) : 12 + random() * 40;
  const d_range = random() < 0.3 ? pick(CORNERS) : 100 + random() * 4000;
  const doctrine = caseIndex % 5 === 0 ? undefined
    : caseIndex % 5 === 1 ? null
      : caseIndex % 5 === 2 ? {}
        : {range: random() < 0.25 ? pick(CORNERS) : random()};
  const guardianKind = caseIndex % 3;
  const s = guardianKind === 0 ? ship(s_r, 'carrier') : guardianKind === 1 ? ship(s_r, 'bastion', {droneTender: true}) : ship(s_r, 'destroyer');
  const t = ship(t_r, 'cruiser');
  const d = {range: d_range};
  const {wasm, reference} = both(C, () => C.spacing(s, t, d, doctrine));
  sameValue(wasm.value, reference.value, `spacing fuzz ${caseIndex}`);
  results.spacingChecks++;
}
// `tighten` identity semantics: the changed bit must decide between the very
// `base` object and a `{...base,x,y}` copy exactly as the reference does, with
// base fields beyond x/y preserved by the spread.
{
  const contact = {alive: true, r: 30, x: 0, y: 0};
  const escortLive = {alive: true, r: 30, x: 100, y: 0, team: 0, transit: false, warp: 0};
  const named = [
    // [s, base, escort, phase]
    [ship(34, 'destroyer'), {x: 1800, y: 0, tag: 1}, null, 'Approach'], // pulled, tag kept
    [ship(34, 'destroyer'), {x: 400, y: 0}, null, 'Approach'], // untouched
    [ship(40, 'carrier', {droneTender: true}), {x: 1800, y: 0}, escortLive, 'Approach'], // stand-off
    [ship(40, 'carrier', {droneTender: true}), {x: 1800, y: 0}, null, 'Approach'], // guardian, no escort
    [ship(40, 'carrier', {droneTender: true}), {x: 1800, y: 0}, {...escortLive, x: 0, y: 0}, 'Approach'], // ed === 0
    [ship(34, 'destroyer'), {x: NaN, y: 0}, null, 'Approach'], // NaN extent -> base
    [ship(34, 'fighter'), {x: 1800, y: 0}, null, 'Approach'], // ineligible -> base, untouched
    [ship(34, 'destroyer'), {x: 1800, y: 0}, null, 'Ram the line'], // phase not adjustable
    [ship(34, 'destroyer'), {x: 1800, y: 0}, {alive: true, r: 30, x: 100, y: 0, team: 1, transit: false, warp: 0}, 'Approach'], // enemy escort ignored
    [ship(34, 'destroyer'), {x: 1800, y: 0}, {alive: false, r: 30, x: 100, y: 0, team: 0, transit: false, warp: 0}, 'Approach'], // dead escort ignored
    [ship(34, 'destroyer'), {x: 1800, y: 0}, {alive: true, r: 12, x: 100, y: 0, team: 0, transit: false, warp: 0}, 'Approach'], // small escort ignored
  ];
  for (const [s, baseSpec, escort, phase] of named) {
    const identities = [];
    const {wasm, reference} = both(C, () => {
      const base = {...baseSpec};
      const result = C.tighten(s, contact, {range: 2400}, undefined, phase, base, escort);
      identities.push(result === base);
      return result;
    });
    assert.deepEqual(wasm, reference, 'tighten named case');
    deepSame(wasm.value, reference.value, 'tighten named values');
    assert.equal(identities.length, 2, 'tighten named: both engines must reach the identity check');
    assert.equal(identities[0], identities[1], 'tighten named identity');
    results.tightenChecks++;
    results.identityChecks++;
  }
}
// Fuzz tighten with the full guard surface, tracking identity separately.
for (let caseIndex = 0; caseIndex < 2048; caseIndex++) {
  const s = ship(random() < 0.15 ? pick(CORNERS) : 20 + random() * 60,
    caseIndex % 4 === 0 ? 'carrier' : caseIndex % 7 === 0 ? 'fighter' : 'destroyer',
    caseIndex % 4 === 1 ? {droneTender: caseIndex % 8 === 1 ? 1 : 0} : {});
  const t = caseIndex % 23 === 0 ? {alive: false, r: 30, x: coord(), y: coord()}
    : {alive: true, r: random() < 0.15 ? pick(CORNERS) : 20 + random() * 40, x: coord(), y: coord()};
  const d = {range: random() < 0.25 ? pick(CORNERS) : 100 + random() * 4000};
  const doctrine = caseIndex % 6 === 0 ? undefined : {range: random() < 0.2 ? pick(CORNERS) : random()};
  const phase = caseIndex % 9 === 0 ? 'Ram the line' : pick(['Approach', 'Hold range',
    'Establish accelerator line', 'Accelerator firing lane', 'Form siege wall', 'Hold siege wall']);
  const baseSpec = {x: coord(), y: coord()};
  if (caseIndex % 17 === 0) delete baseSpec.x; // missing base coordinate -> delegated
  const escortSpec = caseIndex % 3 === 0
    ? {alive: true, r: 20 + random() * 40, x: coord(), y: coord(), team: caseIndex % 5 === 0 ? 1 : 0,
      transit: caseIndex % 11 === 0, warp: caseIndex % 13 === 0 ? 1 : 0}
    : null;
  const identities = [];
  const {wasm, reference} = both(C, () => {
    const base = {...baseSpec};
    const escort = escortSpec ? {...escortSpec} : null;
    const result = C.tighten(s, t, d, doctrine, phase, base, escort);
    identities.push(result === base);
    return result;
  });
  assert.deepEqual(wasm, reference, `tighten fuzz ${caseIndex}`);
  deepSame(wasm.value, reference.value, `tighten fuzz values ${caseIndex}`);
  assert.equal(identities.length, 2, `tighten fuzz ${caseIndex}: both engines must reach the identity check`);
  assert.equal(identities[0], identities[1], `tighten identity ${caseIndex}`);
  results.identityChecks++;
  results.tightenChecks++;
  if (reference.error) results.throws++;
}
// Guard throws: `tighten` with a missing ship must throw the reference's own
// TypeError from both paths, without counting a fallback.
{
  const before = C.kernels();
  const {wasm, reference} = both(C, () => C.tighten(null, {alive: true, r: 30}, {range: 2400}, undefined, 'Approach', {x: 1, y: 2}));
  assert.deepEqual(wasm, reference, 'tighten(null) throw parity');
  assert.ok(reference.error, 'tighten(null) must throw');
  results.throws++;
  assert.equal(C.kernels().fallbacks, before.fallbacks, 'a reference throw must not count as a kernel fallback');
}
// `facing`: the rotation branch wins over broadside, the nullish sentinel must
// survive, and non-null non-number rotations (which the reference coerces)
// must delegate untouched.
for (let caseIndex = 0; caseIndex < 2048; caseIndex++) {
  const s = {x: coord(), y: coord()};
  const t = {x: coord(), y: coord()};
  const range = random() < 0.25 ? pick(CORNERS) : 100 + random() * 4000;
  const rotation = caseIndex % 4 === 0 ? null
    : caseIndex % 16 === 1 ? undefined   // !== null in the reference; delegates
      : caseIndex % 16 === 2 ? '1'       // coerced by the reference; delegates
        : (random() - 0.5) * 8;
  const broadside = random() < 0.5;
  const side = caseIndex % 4 === 3 ? -1 : 1;
  const {wasm, reference} = both(C, () => C.facing(s, t, range, rotation, broadside, side));
  sameValue(wasm.value, reference.value, `facing fuzz ${caseIndex}`);
  results.facingChecks++;
}
// facing delegation and sentinel corners.
for (const args of [[{x: 0, y: 0}, {x: 100, y: 0}, 1000, null, false, 1],
  [{x: 0, y: 0}, {x: 100, y: 0}, 1000, null, true, -1],
  [{x: NaN, y: 0}, {x: Infinity, y: 0}, 1000, null, true, 1],
  [{x: 0, y: 0}, {x: 100, y: 0}, '1000', null, true, 1], // non-number range delegates
  [{x: 0, y: 0}, {x: 100, y: 0}, 1000, null, true, undefined], // side defaults to 1
  [{x: 0, y: 0}, {x: 100, y: 0}, 1000, -0, false, 1]]) {
  const {wasm, reference} = both(C, () => C.facing(...args));
  sameValue(wasm.value, reference.value, `facing corner ${JSON.stringify(args)}`);
  results.facingChecks++;
}

// ------------------------------------------------- pinned-engine sequence ----
// A fixed interleaving across both modules: the same 40-call choreography is
// run through both engines in order, so any cross-instance interference (the
// two modules share one artifact but must never share state) shows up as the
// sequence diverging between the runs.
{
  const choreography = [];
  for (let i = 0; i < 10; i++) {
    const s = ship(30 + i, i % 3 === 0 ? 'carrier' : 'destroyer', {team: 0, x: i * 30, y: -i * 20});
    const t = {alive: true, r: 30, x: 900 + i * 3, y: 400 - i};
    choreography.push(() => P.angularControl(i * 0.31, 120 - i, -80 + i, NaN, 0.5, 0.35, i % 2 ? 'cruiser' : 'fighter', i % 4 === 0));
    choreography.push(() => C.spacing(s, t, {range: 1800 + i * 90}, {range: 0.4 + i * 0.02}));
    choreography.push(() => C.tighten(s, t, {range: 2000}, undefined, 'Accelerator firing lane',
      {x: 4000 - i * 33, y: 210}, s.team === 0 ? {...t, x: t.x - 90, r: 26, transit: false, warp: 0} : null));
    choreography.push(() => C.facing(s, t, 1900, i % 2 ? null : i * 0.1, i % 3 === 0, i % 5 === 0 ? -1 : 1));
  }
  const run = engine => {
    P.setEngine(engine); C.setEngine(engine);
    // A serializer that keeps NaN, null and -0 distinct (JSON.stringify alone
    // collapses NaN and -0, which could mask a real divergence).
    const tag = v => v === null ? 'null'
      : typeof v === 'number' ? (Object.is(v, -0) ? '-0' : String(v))
        : typeof v === 'object' ? JSON.stringify(Object.entries(v)
          .map(([k, x]) => [k, Object.is(x, -0) ? '-0' : Number.isNaN(x) ? 'NaN' : x]))
          : typeof v + ':' + String(v);
    return choreography.map(fn => {
      try {
        return tag(fn());
      } catch (error) {
        return `error:${error.message}`;
      }
    });
  };
  const wasm = run('wasm'), reference = run('js');
  P.setEngine('wasm'); C.setEngine('wasm');
  assert.equal(wasm.length, reference.length);
  for (let i = 0; i < wasm.length; i++)
    assert.equal(wasm[i], reference[i], `sequence step ${i}: ${wasm[i]} !== ${reference[i]}`);
  results.sequenceChecks = wasm.length;
}

// ------------------------------------------------------------- gate counters --
const pacingStatus = P.kernels(), capitalStatus = C.kernels();
assert.ok(pacingStatus.calls > 2000, `the pacing kernel must have answered for real, saw ${pacingStatus.calls} calls`);
assert.ok(capitalStatus.calls > 2000, `the capital tactics kernel must have answered for real, saw ${capitalStatus.calls} calls`);
assert.equal(pacingStatus.fallbacks, 0, `no comparison may pass by silently falling back, saw ${pacingStatus.fallbacks} pacing fallbacks`);
assert.equal(capitalStatus.fallbacks, 0, `no comparison may pass by silently falling back, saw ${capitalStatus.fallbacks} capital fallbacks`);
assert.equal(pacingStatus.engine, 'rust-wasm');
assert.equal(capitalStatus.engine, 'rust-wasm');
assert.equal(pacingStatus.reason, '');
assert.equal(capitalStatus.reason, '');

const result = {
  kernelAbi: pacingStatus.abi,
  ...results,
  pacingCalls: pacingStatus.calls,
  capitalCalls: capitalStatus.calls,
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
  const pacing = hash('../modular/js/12-battle-pacing.js', 'PACING WASM', 'PACING_WASM');
  const capital = hash('../modular/js/39-capital-tactics.js', 'CAPITAL WASM', 'CAPITAL_WASM');
  assert.equal(pacing.sha256, capital.sha256, 'the pacing and capital embeds must be the same doctrine artifact');
  result.wasmBytes = pacing.bytes;
  result.wasmSHA256 = pacing.sha256;
}
console.log(JSON.stringify(result));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(result, null, 2) + '\n');
}
