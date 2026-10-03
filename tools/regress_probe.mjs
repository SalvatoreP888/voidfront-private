// regress_probe.mjs — VF-004 isolated auto-probe + stale-result handling (test-only).
// Run: node tools/regress_probe.mjs  (requires serve.mjs on VF_BASE_URL)
// Env: CHROME_BIN, VF_BASE_URL — see tools/harness.mjs.
// Requires the __test hooks: runReprobe, setTrialDecision, autoTrial, rngState.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  createReporter, printRunHeader, readRuntimeInfo,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('probe regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);
// The boot auto-trial needs LIVE ticks to settle (samples arrive via compute
// ticks while the world runs), so wait for its decision BEFORE pausing — a
// paused boot never settles and would leave active at the init default,
// silently skipping the whole probe-isolation branch. VF-004 suite fix.
await p.evaluate(() => vf().__test.pause(false));
await p.waitForFunction(
  "(()=>{const a=vf().__test.autoTrial();return a.ready&&!a.checking&&a.decision!==null;})()",
  { timeout: 120000 });
await p.waitForFunction(
  "(()=>{const a=vf().__test.autoTrial();return !a.inFlight;})()",
  { timeout: 60000 });
await p.evaluate(() => vf().__test.pause(true));

// Canonical world snapshot: everything the probe must not change.
const snap = () => p.evaluate(() => {
  const t = vf().__test, st = t.state();
  const ships = st.ships.filter(s => s.alive)
    .map(s => [s.id, s.x, s.y, s.vx, s.vy, s.hp, s.angle, s.target ? s.target.id : 0,
      s.aiMode, s.scan, s.transit ? 1 : 0, s.warp, s.retreating ? 1 : 0,
      s.order ? s.order.kind : '-', s.side, s.passUntil, s.passX, s.passY,
      s.battle ? 1 : 0, s.lastDanger, s.route ? [s.route.x, s.route.y] : 0])
    .sort((a, b) => a[0] - b[0]);
  return JSON.stringify({ ships, rng: t.rngState(), sim: st.sim,
    wc: [st.warCounters.formationRegroups, st.warCounters.intercepts],
    rounds: st.rounds.length });
});
const hooks = await p.evaluate(() => { const t = vf().__test;
  return { run: typeof t.runReprobe, set: typeof t.setTrialDecision,
    auto: typeof t.autoTrial, rng: typeof t.rngState }; });
check('probe hooks present', hooks.run === 'function' && hooks.set === 'function'
  && hooks.auto === 'function' && hooks.rng === 'function', JSON.stringify(hooks));

// Force probe conditions deterministically: cpu-selected decision, small actor
// baseline so the growth band is its 750 floor, plus spawned fighters to clear it.
const ready = await p.evaluate(() => { const t = vf().__test;
  t.setTrialDecision({ selected: 'cpu', actors: 1 });
  let made = 0;
  for (let i = 0; i < 600; i++) {
    const s = t.spawn(0, 'fighter', 100000 + (i % 50) * 130, 60000 + Math.floor(i / 50) * 130, false);
    if (s) made++;
  }
  const st = t.state();
  const alive = st.ships.filter(s => s.alive).length;
  const at = t.autoTrial();
  return { made, alive, preference: at.preference, active: at.active };
});
if (ready.alive <= 750 || ready.preference !== 'auto' || ready.active !== 'cpu') {
  const why = `preconditions unmet (alive=${ready.alive} pref=${ready.preference} active=${ready.active})`;
  skip('paused-world probe leaves state unchanged', why);
  skip('probe settles trial state', why);
  skip('probe actually ran the full path', why);
} else {
  const before = await snap();
  await p.evaluate(() => vf().__test.runReprobe());
  const after = await snap();
  check('paused-world probe leaves state unchanged', before === after,
    before === after ? `${ready.alive} ships, rng+counters identical` : 'MISMATCH (truncated)');
  const at = await p.evaluate(() => vf().__test.autoTrial());
  check('probe settles trial state', at.reprobing === false && !!at.decision,
    JSON.stringify(at.decision).slice(0, 160)
    + ' errors=' + JSON.stringify(at.errors || []));
  check('probe actually ran the full path', !!at.decision && at.decision.actors > 750,
    'actors=' + (at.decision && at.decision.actors));
}
check('zero console/page errors so far', errors.length === 0, errors.slice(0, 3).join(' | '));

// Reset/faction/backend invalidation: reset() must clear samples + decision.
await p.evaluate(() => document.getElementById('reset').click());
const cleared = await p.evaluate(() => vf().__test.autoTrial());
check('reset invalidates stale probe results',
  cleared.samples === 0 && cleared.decision === null, JSON.stringify(cleared));

// Reset-during-probe race: probe prepares on the spawned world, reset lands
// mid-await, epoch guard must discard. Either order leaves the new world clean.
const race = await p.evaluate(async () => { const t = vf().__test;
  t.setTrialDecision({ selected: 'cpu', actors: 1 });
  for (let i = 0; i < 600; i++) t.spawn(0, 'fighter', 100000 + (i % 50) * 130, 60000 + Math.floor(i / 50) * 130, false);
  const snapNow = () => { const st = t.state();
    return JSON.stringify(st.ships.filter(s => s.alive).map(s => [s.id, s.x, s.y, s.hp]).sort((a, b) => a[0] - b[0])); };
  const pr = t.runReprobe();
  document.getElementById('reset').click();
  const mid = snapNow();
  await pr;
  const end = snapNow();
  const at = t.autoTrial();
  return { same: mid === end, samples: at.samples, decision: at.decision, reprobing: at.reprobing };
});
check('reset-during-probe leaves the new world unchanged',
  race.same && race.samples === 0 && race.decision === null && race.reprobing === false,
  JSON.stringify(race).slice(0, 200));
check('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('probe regress');
await b.close(); applyExit();
