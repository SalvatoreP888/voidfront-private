// Supplemental engaged-battle probe for the frontline/teamwork kernels
// (port #4b). The paired battle gate (regress_battle_perf.mjs) pins every
// fixture ship with `s.order`, and every Frontline/Teamwork call site in
// 03-main.js requires `!s.order`, so the golden battle keeps those kernels
// idle by design — its fingerprint parity proves no regression, not kernel
// engagement. This probe runs the same fixed-seed swarm with the orders
// removed, so the ships must decide for themselves through Frontline and
// Teamwork, once per engine variant, and asserts:
//
//   * the candidate's kernel bridges answered the autonomous battle
//     (call deltas > 0) with zero fallbacks on the rust-wasm engine;
//   * the complete saved-state fingerprint of that autonomous battle is
//     identical between the Rust-wasm candidate and the clean baseline —
//     bit-exact parity on the paths the golden fixture never touches.
//
// Autoplay stays pinned off; the simulation advances only through the
// deterministic stepped ticks of __test.bench.
//
// Usage (two served roots, modular/ as the web root):
//   python -m http.server 8742 --directory modular           # candidate
//   python -m http.server 8747 --directory ../clean/modular  # git archive of the pre-port commit
//   VF_BASE_URL=http://127.0.0.1:8742/ VF_BASELINE_URL=http://127.0.0.1:8747/ \
//     VF_EVIDENCE_NAME=port4b-autonomous-probe.json node tools/probe_rust_frontline_battle.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import {evidencePath, launchBrowser, openIsolatedSample, gotoApp, waitAppReady, selectComputeBackend} from './harness.mjs';

const codec = fs.readFileSync(new URL('../modular/js/05-save-codec.js', import.meta.url), 'utf8');
const variants = {
  candidate: process.env.VF_BASE_URL || 'http://127.0.0.1:8742/',
  baseline: process.env.VF_BASELINE_URL || 'http://127.0.0.1:8747/',
};
if(!process.env.VF_BASELINE_URL) throw new Error('VF_BASELINE_URL must point to the unmodified baseline app');

// Serialized into the page: the module kernels, or null where the baseline
// predates the bridge.
const kernels = () => ({
  frontline: typeof VFFrontline.kernels === 'function' ? VFFrontline.kernels() : null,
  teamwork: typeof VFTeamwork.kernels === 'function' ? VFTeamwork.kernels() : null,
});
// Serialized into the page: the same fixture, but every live ship surrenders
// its pinned order and must choose through the doctrine/teamwork paths.
const strip = () => {
  const t = document.getElementById('vf').__test;
  t.pause(true);
  for (const s of t.state().ships) if (s.alive) { s.order = null; s.target = null; s.aiNext = 0; }
  t.refreshSpatialIndex();
};
const norm = v => Array.isArray(v) ? v.map(norm)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => k !== '_staticMark').map(k => [k, norm(v[k])])) : v;
const {setupSwarmBattle} = await import(new URL('./swarm_fixture.mjs', import.meta.url).href);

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
      await page.evaluate(setupSwarmBattle);
      await page.evaluate(strip);
      const before = await page.evaluate(kernels);
      await page.evaluate(() => vf().__test.bench(60, 2));
      await page.evaluate(strip); // the warm-up ticks may already have issued orders
      const bench = await page.evaluate(() => vf().__test.bench(300, 120));
      const after = await page.evaluate(kernels);
      const state = await page.evaluate(() => {
        const t = vf().__test;
        return VFSaveCodec.capture(t.state(), {rng: t.rngState(), extras: t.__save.getExtra(), wing: vf().__wingSupport.stats});
      });
      const iv = await page.evaluate(() => vf().__test.invariants());
      results[key] = {
        url: variants[key],
        fingerprint: crypto.createHash('sha256').update(JSON.stringify(norm(state))).digest('hex'),
        ships: bench.ships, wrecks: bench.wrecks, rounds: bench.rounds, finite: iv.finite,
        frontlineCalls: (after.frontline?.calls ?? 0) - (before.frontline?.calls ?? 0),
        teamworkCalls: (after.teamwork?.calls ?? 0) - (before.teamwork?.calls ?? 0),
        after,
      };
    } finally { await context.close().catch(() => {}); }
  }
} finally { await browser.close().catch(() => {}); }

if (results.candidate.fingerprint !== results.baseline.fingerprint)
  fail.push(`autonomous battle fingerprint diverged: ${results.candidate.fingerprint} vs ${results.baseline.fingerprint}`);
for (const key of ['candidate', 'baseline']) {
  const r = results[key];
  if (!r?.finite || !(r?.rounds > 100)) fail.push(`${key} battle not engaged`);
}
for (const name of ['frontline', 'teamwork']) {
  const k = results.candidate.after[name];
  if (k.engine !== 'rust-wasm') fail.push(`${name} engine ${k.engine}: ${k.reason}`);
  if (k.fallbacks !== 0) fail.push(`${name} fell back ${k.fallbacks} times`);
  if (results.candidate[name + 'Calls'] <= 0) fail.push(`${name} answered no autonomous battle calls`);
}
const report = {capturedAt: new Date().toISOString(), variants, ...results, checksFailed: fail.length, fail};
console.log(JSON.stringify(report, null, 1));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence filename');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(report, null, 2) + '\n');
}
if (fail.length) { console.error('PROBE FAIL: ' + fail.join('; ')); process.exitCode = 1; }
else console.error(`PROBE OK — autonomous fingerprint ${results.candidate.fingerprint}, `
  + `${results.candidate.frontlineCalls} frontline and ${results.candidate.teamworkCalls} teamwork kernel calls, 0 fallbacks`);
