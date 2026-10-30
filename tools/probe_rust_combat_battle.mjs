// Supplemental engaged-battle probe for the warship-combat kernels (port #5).
//
// The paired battle gate (regress_battle_perf.mjs) proves the whole battle a
// player would save is unchanged. This probe proves the kernels actually
// answered inside that battle: `Combat.evade` and the per-tick
// `ThreatField.nearest` run for every agile fighter pilot
// (03-main.js `flightVelocity`), and `Combat.reinforceBlueprint` runs while the
// shipyards stage each capital blueprint, so the counters are read around the
// whole recipe - fixture setup included - and split per entry point:
//
//   * the candidate's bridge answered on `rust-wasm` with zero fallbacks and
//     zero arena growth, and every entry point that the live battle reaches
//     (the field scan, the evasion turn, the bridge-redundancy search) has a
//     nonzero call delta;
//   * the complete saved-state fingerprint of the same autonomous battle is
//     identical between the Rust-wasm candidate and the clean baseline, so the
//     engaged paths are bit-exact, not merely busy.
//
// Autoplay stays pinned off; the simulation advances only through the
// deterministic stepped ticks of __test.bench. The saved state crosses the CDP
// boundary as one JSON string for the same reason the paired gate does.
//
// Usage (two served roots, modular/ as the web root):
//   node tools/serve.mjs 8742                                  # candidate
//   VF_SERVE_ROOT=../baseline/modular node tools/serve.mjs 8747 # git archive of the pre-port commit
//   VF_BASE_URL=http://127.0.0.1:8742/ VF_BASELINE_URL=http://127.0.0.1:8747/ \
//     VF_EVIDENCE_NAME=port5-engaged-combat.json node tools/probe_rust_combat_battle.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import {evidencePath, launchBrowser, openIsolatedSample, gotoApp, waitAppReady, selectComputeBackend} from './harness.mjs';

const codec = fs.readFileSync(new URL('../modular/js/05-save-codec.js', import.meta.url), 'utf8');
const variants = {
  candidate: process.env.VF_BASE_URL || 'http://127.0.0.1:8742/',
  baseline: process.env.VF_BASELINE_URL || 'http://127.0.0.1:8747/',
};
if(!process.env.VF_BASELINE_URL) throw new Error('VF_BASELINE_URL must point to the unmodified baseline app');

// Serialized into the page: the combat kernel bridge, or null where the
// baseline predates it.
const kernels = () => (typeof VFCombatRefinement.kernels === 'function' ? VFCombatRefinement.kernels() : null);
// Serialized into the page: the captured save as key-normalized JSON text (the
// codec's own representation, with the same key sorting the paired gate hashes
// over). Normalizing and serializing in the page keeps the host's share of this
// multi-megabyte state to a single hash, which matters on a host where large
// V8 work in Node has been fast-failing mid-run.
const savedState = () => {
  const norm = v => Array.isArray(v) ? v.map(norm)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.keys(v).sort().filter(k => k !== '_staticMark').map(k => [k, norm(v[k])])) : v;
  const t = vf().__test;
  return JSON.stringify(norm(VFSaveCodec.capture(t.state(),
    {rng: t.rngState(), extras: t.__save.getExtra(), wing: vf().__wingSupport.stats})));
};
const {setupSwarmBattle} = await import(new URL('./swarm_fixture.mjs', import.meta.url).href);
// The entry points the live battle is expected to reach, and where the counter
// is read. `scan` and `evade` run per fighter per tick, so their measured
// window is the battle itself. `reinforce` is the shipyards staging a capital
// blueprint, which the app does while it builds its presets at startup — before
// any probe snapshot can exist — so it is read from module load. `time` is not
// among them: the field scan is the only threat caller in 03-main.js, and it
// evaluates candidates inside the kernel rather than through the exported
// helper.
const ENGAGED_BATTLE = ['scan', 'evade'];
const ENGAGED_FROM_LOAD = ['reinforce'];

const {browser} = await launchBrowser();
const results = {}, fail = [];
try {
  for (const key of ['candidate', 'baseline']) {
    const {context, page} = await openIsolatedSample(browser, []);
    page.setDefaultTimeout(1200000);
    try {
      await gotoApp(page, variants[key]);
      await waitAppReady(page);
      await selectComputeBackend(page, 'cpu');
      await page.evaluate(() => { const t = vf().__test; t.pause(true); t.setPilotMode('tactical'); });
      await page.evaluate(codec);
      // Before the shipyards stage a single blueprint, so the capital
      // reinforcement search is inside the measured window.
      const before = await page.evaluate(kernels);
      await page.evaluate(setupSwarmBattle);
      await page.evaluate(() => vf().__test.bench(60, 2));
      await page.evaluate(setupSwarmBattle);
      const bench = await page.evaluate(() => vf().__test.bench(300, 120));
      const after = await page.evaluate(kernels);
      const normalizedState = await page.evaluate(savedState);
      const iv = await page.evaluate(() => vf().__test.invariants());
      const delta = (name) => (after?.entries?.[name] ?? 0) - (before?.entries?.[name] ?? 0);
      results[key] = {
        url: variants[key],
        fingerprint: crypto.createHash('sha256').update(normalizedState).digest('hex'),
        ships: bench.ships, wrecks: bench.wrecks, rounds: bench.rounds, finite: iv.finite,
        kernelCalls: (after?.calls ?? 0) - (before?.calls ?? 0),
        entries: Object.fromEntries(['time', 'scan', 'evade', 'reinforce'].map(name => [name, delta(name)])),
        entriesSinceLoad: after?.entries ?? null,
        after,
      };
    } finally { await context.close().catch(() => {}); }
  }
} finally { await browser.close().catch(() => {}); }

if (results.candidate.fingerprint !== results.baseline.fingerprint)
  fail.push(`engaged battle fingerprint diverged: ${results.candidate.fingerprint} vs ${results.baseline.fingerprint}`);
for (const key of ['candidate', 'baseline']) {
  const r = results[key];
  if (!r?.finite || !(r?.rounds > 100)) fail.push(`${key} battle not engaged`);
}
{
  const k = results.candidate.after;
  if (!k) fail.push('the candidate exposes no combat kernel bridge');
  else {
    if (k.engine !== 'rust-wasm') fail.push(`combat engine ${k.engine}: ${k.reason}`);
    if (k.fallbacks !== 0) fail.push(`combat fell back ${k.fallbacks} times`);
    if (k.arenaGrows !== 0) fail.push(`the combat arena grew ${k.arenaGrows} times`);
  }
  for (const name of ENGAGED_BATTLE)
    if (results.candidate.entries[name] <= 0) fail.push(`${name} answered no engaged battle calls`);
  for (const name of ENGAGED_FROM_LOAD)
    if ((results.candidate.after?.entries?.[name] ?? 0) <= 0)
      fail.push(`${name} answered no blueprint staging since load`);
}
const report = {capturedAt: new Date().toISOString(), variants, ...results, checksFailed: fail.length, fail};
console.log(JSON.stringify(report, null, 1));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence filename');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(report, null, 2) + '\n');
}
if (fail.length) { console.error('PROBE FAIL: ' + fail.join('; ')); process.exitCode = 1; }
else console.error(`PROBE OK — engaged fingerprint ${results.candidate.fingerprint}, `
  + `${results.candidate.kernelCalls} combat kernel calls in the battle `
  + `(scan ${results.candidate.entries.scan}, evade ${results.candidate.entries.evade}, `
  + `reinforce ${results.candidate.after.entries.reinforce} since load), 0 fallbacks`);
