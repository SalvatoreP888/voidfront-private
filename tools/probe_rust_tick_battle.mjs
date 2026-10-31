// Supplemental engaged-battle probe for the tick-core kernels (port #6).
//
// The parity gate (regress_rust_tick_kernels.mjs) proves the kernels answer
// bit-exactly on driven inputs. This probe proves they actually answered
// inside a real autonomous swarm battle: the swept rock scan of
// `updateRounds`, the elliptical shield test `rayShield`, the voxel hull
// trace `traceHullWide` and the integration glue of `integrateThrusters`
// and the legacy inertial tail all run from the shipped page's own tick
// loop, so the counters are read around the whole battle recipe and split
// per entry point:
//
//   * the candidate's bridge answered on `rust-wasm` with zero fallbacks
//     and zero arena growth, and every entry point that the live battle
//     reaches has a nonzero call delta;
//   * the complete saved-state fingerprint of the same autonomous battle is
//     identical between the Rust-wasm candidate and the clean baseline, so
//     the engaged paths are bit-exact, not merely busy. That fingerprint is
//     the same battle every port has archived
//     (3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26),
//     which is exactly what a parity port must not disturb.
//
// Autoplay stays pinned off; the simulation advances only through the
// deterministic stepped ticks of __test.bench. The saved state crosses the
// CDP boundary as one JSON string for the same reason the paired gate does.
//
// Usage (two served roots, modular/ as the web root):
//   node tools/serve.mjs 8742                                  # candidate
//   VF_SERVE_ROOT=../baseline/modular node tools/serve.mjs 8747 # pre-port archive
//   VF_BASE_URL=http://127.0.0.1:8742/ VF_BASELINE_URL=http://127.0.0.1:8747/ \
//     VF_EVIDENCE_NAME=port6-engaged-tick.json node tools/probe_rust_tick_battle.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import {evidencePath, launchBrowser, openIsolatedSample, gotoApp, waitAppReady, selectComputeBackend} from './harness.mjs';

const codec = fs.readFileSync(new URL('../modular/js/05-save-codec.js', import.meta.url), 'utf8');
const variants = {
  candidate: process.env.VF_BASE_URL || 'http://127.0.0.1:8742/',
  baseline: process.env.VF_BASELINE_URL || 'http://127.0.0.1:8747/',
};
if(!process.env.VF_BASELINE_URL) throw new Error('VF_BASELINE_URL must point to the unmodified baseline app');

// Serialized into the page: the tick kernel bridge, or null where the
// baseline predates it.
const kernels = () => (vf().__test.tickKernels ? vf().__test.tickKernels.status() : null);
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
// The entry points the golden swarm battle reaches: component capitals and
// escorts fly integrateThrusters' two kernels, and every round contact runs
// the shield test and hull trace of the body it can hit.
const ENGAGED_BATTLE = ['shield', 'hulltrace', 'thrustPre', 'thrustPost'];
// The rock scan and the legacy inertial tail are not reachable on the golden
// battlefield (no rocks cross the engagement zone, and every ship of a v3
// component fleet flies the thruster path). Two extra windows drive them
// through the shipped page's own tick loop: game-shaped rocks injected into
// the live world's rocks/statics arrays plus its spatial index, and a stock
// battle relaunched through __v2.start with `thrusters:false` — the legacy
// flight model an old save loads under. Both run identically on every
// variant; the rock window happens after the golden fingerprint is hashed,
// and the legacy window carries its own candidate-vs-baseline fingerprint.
const ENGAGED_ROCK = 'rocks';
const ENGAGED_LEGACY = 'inertial';
// Rocks across the corridor the fixture fleets shoot through (they spawn at
// 72000∓850..1450 around y=42000). Fixed positions: no RNG is consumed, so
// every variant injects the identical field.
const injectRocks = () => {
  const st = vf().__test.state();
  for (let i = 0; i < 28; i++) {
    const x = 72000 + (i % 2 ? 1 : -1) * (420 + (i % 9) * 90), y = 42000 + ((i * 7) % 11 - 5) * 240;
    const rock = {x, y, r: 22 + (i % 5) * 9, system: 1, seed: (i % 30) * 4517 + 7393, angle: 0, alive: true};
    st.rocks.push(rock); st.statics.push(rock);
  }
  vf().__test.refreshSpatialIndex();
  return st.rocks.length;
};
const startLegacyBattle = () => {
  const cfg = vf().__v2.configuration();
  cfg.rules.thrusters = false;
  vf().__v2.start(cfg);
  vf().__test.pause(true);
  return vf().__test.state().ships.filter(s => s.alive).length;
};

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
      const before = await page.evaluate(kernels);
      await page.evaluate(setupSwarmBattle);
      await page.evaluate(() => vf().__test.bench(60, 2));
      await page.evaluate(setupSwarmBattle);
      const bench = await page.evaluate(() => vf().__test.bench(300, 120));
      const after = await page.evaluate(kernels);
      const normalizedState = await page.evaluate(savedState);
      const iv = await page.evaluate(() => vf().__test.invariants());
      // Rock window (after the golden hash): rounds must cross the injected
      // rocks for the swept scan to answer.
      const injected = await page.evaluate(injectRocks);
      await page.evaluate(() => vf().__test.bench(120, 20));
      const afterRocks = await page.evaluate(kernels);
      // Legacy window: old-save flight model (thrusters:false) — every ship
      // flies the inertial tail the page's own moveShip selects.
      const legacyShips = await page.evaluate(startLegacyBattle);
      await page.evaluate(() => vf().__test.bench(240, 60));
      const afterLegacy = await page.evaluate(kernels);
      const normalizedLegacy = await page.evaluate(savedState);
      const delta = (name, from, to) => (to?.entries?.[name] ?? 0) - (from?.entries?.[name] ?? 0);
      results[key] = {
        url: variants[key],
        fingerprint: crypto.createHash('sha256').update(normalizedState).digest('hex'),
        ships: bench.ships, wrecks: bench.wrecks, rounds: bench.rounds, finite: iv.finite,
        kernelCalls: (after?.calls ?? 0) - (before?.calls ?? 0),
        entries: Object.fromEntries(ENGAGED_BATTLE.map(name => [name, delta(name, before, after)])),
        rockWindow: {injected, calls: delta(ENGAGED_ROCK, after, afterRocks)},
        legacyWindow: {
          ships: legacyShips,
          calls: delta(ENGAGED_LEGACY, afterRocks, afterLegacy),
          fingerprint: crypto.createHash('sha256').update(normalizedLegacy).digest('hex'),
        },
        entriesSinceLoad: afterLegacy?.entries ?? null,
        after: afterLegacy,
      };
    } finally { await context.close().catch(() => {}); }
  }
} finally { await browser.close().catch(() => {}); }

if (results.candidate.fingerprint !== results.baseline.fingerprint)
  fail.push(`engaged battle fingerprint diverged: ${results.candidate.fingerprint} vs ${results.baseline.fingerprint}`);
if (results.candidate.legacyWindow.fingerprint !== results.baseline.legacyWindow.fingerprint)
  fail.push(`legacy-flight battle fingerprint diverged: ${results.candidate.legacyWindow.fingerprint} vs ${results.baseline.legacyWindow.fingerprint}`);
for (const key of ['candidate', 'baseline']) {
  const r = results[key];
  if (!r?.finite || !(r?.rounds > 100)) fail.push(`${key} battle not engaged`);
}
{
  const k = results.candidate.after;
  if (!k) fail.push('the candidate exposes no tick kernel bridge');
  else {
    if (k.engine !== 'rust-wasm') fail.push(`tick engine ${k.engine}: ${k.reason}`);
    if (k.fallbacks !== 0) fail.push(`the tick kernel fell back ${k.fallbacks} times`);
    if (k.arenaGrows !== 0) fail.push(`the tick arena grew ${k.arenaGrows} times`);
  }
  for (const name of ENGAGED_BATTLE)
    if (results.candidate.entries[name] <= 0) fail.push(`${name} answered no engaged battle calls`);
  if (results.candidate.rockWindow.calls <= 0) fail.push('rocks answered no engaged calls against the injected rocks');
  if (results.candidate.legacyWindow.calls <= 0) fail.push('inertial answered no engaged calls in the legacy-flight battle');
}
const report = {capturedAt: new Date().toISOString(), variants, ...results, checksFailed: fail.length, fail};
console.log(JSON.stringify(report, null, 1));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence filename');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(report, null, 2) + '\n');
}
if (fail.length) { console.error('PROBE FAIL: ' + fail.join('; ')); process.exitCode = 1; }
else console.error(`PROBE OK — engaged fingerprint ${results.candidate.fingerprint}, `
  + `${results.candidate.kernelCalls} tick kernel calls in the golden battle `
  + `(shield ${results.candidate.entries.shield}, hulltrace ${results.candidate.entries.hulltrace}, `
  + `thrustPre ${results.candidate.entries.thrustPre}, thrustPost ${results.candidate.entries.thrustPost}), `
  + `plus rocks ${results.candidate.rockWindow.calls} against the injected field and `
  + `inertial ${results.candidate.legacyWindow.calls} in legacy flight (${results.candidate.legacyWindow.ships} ships), `
  + `${results.candidate.legacyWindow.fingerprint}, 0 fallbacks`);
