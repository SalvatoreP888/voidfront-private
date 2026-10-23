// regress_physics_invariants.mjs — VF-070 physics insurance, part 2: assert what the
// contact solver must do physically, independent of which constants it uses.
//
// Why this exists next to tools/regress_physics_parity.mjs. The parity guard ties the
// JS and WGSL copies of each literal together, so a one-sided edit is caught. It cannot
// catch an edit that keeps both copies in sync but breaks the physics — e.g. applying a
// contact impulse to one actor only, or changing the impulse split. Those preserve
// every constant and still destroy conservation. This tool therefore tests behaviour,
// not numbers, using the surface the game already exposes (vf().__spatial.separateShips
// and .world), so it needs no production-only hooks.
//
// The invariants, measured on an isolated planted pair:
//   V2a momentum is conserved. resolveShipContact splits the impulse with inverse
//       effective masses wa = 1/(mass*(0.25+0.75*structure)), so with
//       m_eff = mass*(0.25+0.75*structure) the sum m_eff_a*v_a + m_eff_b*v_b must be
//       constant, exactly (the two velocity changes are -j*n and +j*n). A solver that
//       damped only one actor, or reused one inverse mass, passes the parity table and
//       fails here.
//   V2b the normal closing velocity is removed, not reversed. The shipped impulse is
//       j = -v_n/sum, i.e. restitution 0 along the contact normal (there is no (1+e)
//       factor). After the resolve the pair must no longer close and v_n must be ~0.
//       Pinning this is deliberate: "make contacts bouncier" is a balance decision that
//       needs the owner's sign-off, not a side effect of a physics or perf change.
//   V2c the pair separates (overlap is resolved) and stays finite.
//   V1  the fixture is really isolated: exactly the two planted ships change velocity.
//       If anything else moved, V2's numbers would be meaningless, so isolation is
//       asserted first and the pair result is only claimed when it holds.
//   I0  the mass-floor question, measured: the kernel clamps actor mass with
//       max(0.001, mass); host JS does not. Scan the live roster to say whether that gap
//       is latent (no shipped definition is that light) or reachable.
//   I2  finiteness under a near-zero-mass contact. Host JS computes
//       wa = 1/(0*(...)) = Infinity, then wa/sum = Infinity/Infinity = NaN and calls
//       moveSafe with NaN. Reported as a KNOWN DEFECT, matching the parity guard's
//       contact_inverse_mass_floor entry: the fix (the same 0.001 floor the kernel uses)
//       changes contact outcomes for light actors, so it needs an owner decision rather
//       than a silent patch under cover of a performance branch. --strict fails on it.
//
// Run: node tools/regress_physics_invariants.mjs [--strict] [settleTicks]
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL, default
//    http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  probeAdapter, readRuntimeInfo, createReporter, printRunHeader, logBackendStatus,
  readBackendStatus,
} from './harness.mjs';

const argv = process.argv.slice(2);
const STRICT = argv.includes('--strict');
const SETTLE = argv.map(Number).find((n) => Number.isFinite(n) && n > 0) || 240;
const BASE = resolveBaseUrl();
let warned = 0;
// A broken solve yields NaN, and JSON turns NaN into null on the way out of the page,
// so every report string has to survive that.
const num = (v, d = 6) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : String(v));
const expo = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toExponential(2) : String(v));

const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('contact-solver physics invariants', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);
logBackendStatus(await readBackendStatus(p), await probeAdapter(p), swiftShader);

const surface = await p.evaluate(() => !!(vf().__spatial && typeof vf().__spatial.separateShips === 'function'
  && typeof vf().__spatial.world === 'function' && vf().__spatial.contactKernel));
check('V0 vf().__spatial exposes separateShips/world/contactKernel', surface === true,
  surface ? '__spatial.*' : 'surface missing — cannot test the solver without production hooks');
if (!surface) { summary('contact-solver physics invariants'); await b.close(); process.exit(2); }

// Settle a real battle so the roster, structures and grids are in a normal state.
await p.evaluate((ticks) => {
  const t = vf().__test;
  t.pause(true);
  t.resetWithArmaments(true);
  t.step(ticks);
}, SETTLE);

// I3: the ordinary state sweep (the same oracle the other suites use) — a cheap guard
// against a NaN class arriving through any path, before this tool starts planting.
const inv = await p.evaluate(() => vf().__test.invariants());
check('I3 no non-finite state after ' + SETTLE + ' ticks of the default battle',
  inv && inv.finite === true, JSON.stringify(inv).slice(0, 220));

// I0: which masses actually exist, and how far they are from the kernel's 0.001 floor.
const masses = await p.evaluate(() => {
  const { ships } = vf().__spatial.world();
  const seen = new Map();
  let min = Infinity, minLabel = '';
  for (const s of ships) {
    if (!s || !s.alive || !s.d || !Number.isFinite(s.d.mass)) continue;
    const key = s.d.label || s.d.id || 'ship';
    seen.set(key, Math.min(seen.get(key) ?? Infinity, s.d.mass));
    if (s.d.mass < min) { min = s.d.mass; minLabel = key; }
  }
  return { min, minLabel, atOrBelowKernelFloor: min <= 0.001, classes: [...seen.entries()].sort((a, x) => a[1] - x[1]) };
});
check('I0 every live ship definition is heavier than the kernel floor (so the gap is latent)',
  masses.atOrBelowKernelFloor === false,
  'min mass=' + masses.min + ' (' + masses.minLabel + '); kernel clamps at 0.001, host JS does not; classes='
  + masses.classes.map(([k, v]) => k + '=' + v).join(' '));

// ---- V1/V2: an isolated planted pair ------------------------------------------
// Placed horizontally (b to the right of a), so the contact normal is exactly (1,0) and
// the degenerate-overlap branch cannot be involved; both are fighters with r < 20 and
// a.id < b.id, which is the ordering resolveShipContact requires to handle a pair once.
const plantAndSolve = (zeroMassOnA) => p.evaluate((zeroMass) => {
  const { ships, statics, W, H } = vf().__spatial.world();
  const alive = ships.filter((s) => s && s.alive && !s.transit && s.r < 20);
  if (alive.length < 2) return { error: 'need two alive non-transit fighters, have ' + alive.length };
  let best = null;
  for (let gy = 1; gy < 20; gy++) for (let gx = 1; gx < 32; gx++) {
    const x = (gx / 32) * W, y = (gy / 20) * H;
    let nearest = Infinity;
    for (const s of alive) { const d = Math.hypot(s.x - x, s.y - y); if (d < nearest) nearest = d; }
    for (const a of statics) { if (!a || a.x === undefined) continue; const d = Math.hypot(a.x - x, a.y - y) - (a.r || 0); if (d < nearest) nearest = d; }
    if (!best || nearest > best.nearest) best = { x, y, nearest };
  }
  alive.sort((a, x) => a.id - x.id);
  const a = alive[0];
  let bb = null;
  for (let i = 1; i < alive.length; i++) { if (alive[i].r < 20) { bb = alive[i]; break; } }
  if (!bb) return { error: 'no second fighter to pair with' };
  const bShip = bb;
  const min = a.r + bShip.r + 1.2;
  a.x = best.x; a.y = best.y; a.vx = 60; a.vy = 0; a.transit = false; a.warp = 0;
  bShip.x = best.x + min * 0.5; bShip.y = best.y; bShip.vx = -60; bShip.vy = 0; bShip.transit = false; bShip.warp = 0;
  // Both classes here are the same fighter, so clone A heavier: with equal effective
  // mass and opposite velocities the pair momentum is exactly zero and V2a would pass
  // vacuously. 7:1 makes the conservation sum and the impulse split observable.
  a.d = Object.assign({}, a.d, { mass: zeroMass ? 0 : a.d.mass * 7 });
  const eff = (s) => s.d.mass * (0.25 + 0.75 * s.structure);
  const snapshot = () => ships.filter((s) => s && s.alive && !s.transit)
    .map((s) => ({ id: s.id, vx: s.vx, vy: s.vy }));
  const before = snapshot();
  const paX = eff(a) * a.vx + eff(bShip) * bShip.vx;
  const paY = eff(a) * a.vy + eff(bShip) * bShip.vy;
  const distBefore = Math.hypot(bShip.x - a.x, bShip.y - a.y);
  const closing = bShip.vx - a.vx;            // v_n with n = (1,0)
  const kernelActive = !!vf().__spatial.contactKernel.active;
  vf().__spatial.separateShips();
  const after = snapshot();
  const qaX = eff(a) * a.vx + eff(bShip) * bShip.vx;
  const qaY = eff(a) * a.vy + eff(bShip) * bShip.vy;
  const moved = after.filter((r, i) => Math.abs(r.vx - before[i].vx) > 1e-12 || Math.abs(r.vy - before[i].vy) > 1e-12);
  return {
    ids: [a.id, bShip.id], spot: best, isolation: moved.length, movedIds: moved.map((r) => r.id).slice(0, 8),
    pBefore: [paX, paY], pAfter: [qaX, qaY],
    momentumErr: Math.hypot(qaX - paX, qaY - paY) / Math.max(1, Math.hypot(paX, paY)),
    closing, separating: bShip.vx - a.vx,
    distBefore, distAfter: Math.hypot(bShip.x - a.x, bShip.y - a.y), minDist: min,
    eff: [eff(a), eff(bShip)],
    finite: [a.x, a.y, a.vx, a.vy, bShip.x, bShip.y, bShip.vx, bShip.vy].every((v) => Number.isFinite(v)),
    vals: { ax: a.x, avx: a.vx, bx: bShip.x, bvx: bShip.vx },
    kernelActive, jsCalls: (vf().__spatial.contactKernel.counters && vf().__spatial.contactKernel.counters.jsCalls) | 0,
    massA: a.d.mass, massB: bShip.d.mass,
  };
}, zeroMassOnA === true);

const r = await plantAndSolve(false);
if (r.error) {
  check('V1 isolated pair fixture planted', false, r.error);
} else {
  console.log('     fixture: ships ' + r.ids.join('/') + ' at (' + r.spot.x.toFixed(0) + ',' + r.spot.y.toFixed(0)
    + '), nearest other actor ' + r.spot.nearest.toFixed(0) + ' px away, m_eff=' + r.eff.map((v) => v.toFixed(3)).join('/'));
  check('V1 the planted pair is the only thing that changed velocity (fixture is isolated)',
    r.isolation === 2, 'ships with changed velocity=' + r.isolation + ' ids=' + r.movedIds.join(',')
    + ' (contact kernel active=' + r.kernelActive + ', jsCalls=' + r.jsCalls + ')');
  check('V2a momentum m*(0.25+0.75*structure)*v is conserved by the contact solve',
    Number.isFinite(r.momentumErr) && r.momentumErr < 1e-9,
    'before=' + r.pBefore.map((v) => num(v)).join(',') + ' after=' + r.pAfter.map((v) => num(v)).join(',')
    + ' relative err=' + expo(r.momentumErr));
  check('V2b closing velocity is removed, not reversed (restitution 0 along the normal)',
    Math.abs(r.separating) < 1e-6, 'v_n before=' + num(r.closing) + ' after=' + num(r.separating)
    + ' (j = -v_n/sum carries no (1+e) factor; making contacts bouncy is a balance decision)');
  check('V2c the overlap is resolved and positions stay finite',
    r.finite && r.distAfter > r.distBefore, 'distance ' + r.distBefore.toFixed(2) + ' -> ' + r.distAfter.toFixed(2)
    + ' (contact triggers at ' + r.minDist.toFixed(2) + ') finite=' + r.finite);
}

// ---- I2: the near-zero-mass contact (known host/kernel divergence) --------------
const z = await plantAndSolve(true);
if (z.error) {
  check('I2 degenerate-mass fixture planted', false, z.error);
} else {
  const line = 'mass A=' + z.massA + ' (kernel floors mass at 0.001, host JS does not); after the solve a=('
    + z.vals.ax + ',' + z.vals.avx + ') b=(' + z.vals.bx + ',' + z.vals.bvx + ') finite=' + z.finite
    + '; momentum relative err=' + expo(z.momentumErr)
    + '; contact kernel active=' + z.kernelActive;
  const label = 'I2 a near-zero-mass contact stays finite on the host path';
  if (z.finite && z.momentumErr < 1e-9) check(label, true, line);
  else if (STRICT) check(label, false, 'KNOWN DEFECT — ' + line);
  else { warned++; console.log('KNOWN DEFECT ' + label + ' — ' + line); }
}

const cleanErrors = errors.filter((e) => !/favicon|DevTools/i.test(e));
check('V3 zero console or page errors', cleanErrors.length === 0, cleanErrors.slice(0, 2).join(' | ').slice(0, 220));

console.log('');
console.log('invariants: ' + (STRICT ? '--strict (known defect counted as a failure)'
  : 'default (known defect reported, not failed)') + '; ' + warned + ' known defect(s)');
summary('contact-solver physics invariants');
await b.close();
applyExit();
