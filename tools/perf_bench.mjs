// perf_bench.mjs — numeric performance gate for Voidfront.
//   node tools/perf_bench.mjs            compare against tools/perf_baseline.json (exit 1 on regression)
//   node tools/perf_bench.mjs --update   rewrite the baseline from this run
//   node tools/perf_bench.mjs --repeat 7 repeats, default 7
//
// Determinism: pause + reset + pause + measure all happen inside ONE page.evaluate so the
// live RAF loop cannot consume ticks between them (that race was the source of the
// 368-vs-370 ship-count variance in the first version of this harness).
// Estimator is the MINIMUM across repeats — the fastest observed run is the least
// contaminated by scheduler jitter, the standard estimator for "how fast can this code
// run". Spread is printed so the noise floor stays visible and the TOL values below stay
// honest rather than guessed.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = new URL('./perf_baseline.json', import.meta.url);
const argv = process.argv.slice(2);
const UPDATE = argv.includes('--update');
const REPEAT = Number(argv[argv.indexOf('--repeat') + 1]) || 7;
// Tolerances are derived from the measured run-to-run spread recorded in docs/PERF.md
// ("Noise floor"): each sits comfortably above the spread for its metric. A metric may
// not get worse than this fraction.
const TOL = { simMsPerTick: 0.06, renderMsPerFrame: 0.08, hudMsPerCall: 0.12 };
const min = a => Math.min(...a);
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.evaluateOnNewDocument(() => { globalThis.vf = () => document.getElementById('vf'); });
await page.goto('http://127.0.0.1:8742/', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction('vf() && vf().__test && vf().__test.bench', { timeout: 90000 });

// Warm the JIT and the sprite caches once; never record a measurement from a cold pass.
await page.evaluate(() => {
  vf().__test.pause(true); document.getElementById('reset').click(); vf().__test.bench(600, 180);
});

const runs = [];
for (let k = 0; k < REPEAT; k++) {
  // pause -> reset -> pause -> measure, all in one evaluate: the RAF loop cannot interleave.
  runs.push(await page.evaluate(() => {
    vf().__test.pause(true);
    document.getElementById('reset').click();
    vf().__test.pause(true);
    return vf().__test.bench(600, 400);
  }));
}
const KEYS = ['simMsPerTick', 'renderMsPerFrame', 'hudMsPerCall'];
const m = {}, spread = {};
for (const key of KEYS) {
  const vals = runs.map(r => r[key]);
  m[key] = min(vals);
  spread[key] = (Math.max(...vals) - m[key]) / m[key];
}
m.ships = median(runs.map(r => r.ships));
m.wrecks = median(runs.map(r => r.wrecks));
m.rounds = median(runs.map(r => r.rounds));
await browser.close();

console.log('backend errors: ' + errors.length);
console.log('ships=' + m.ships + ' wrecks=' + m.wrecks + ' rounds=' + m.rounds +
  '  (repeats=' + REPEAT + ', estimator=min)');
for (const key of KEYS)
  console.log(key.padEnd(18) + m[key].toFixed(4) + ' ms   spread=' + (spread[key] * 100).toFixed(1) + '%');

if (UPDATE) {
  fs.writeFileSync(BASE, JSON.stringify({ capturedAt: new Date().toISOString(), metrics: m }, null, 2) + '\n');
  console.log('baseline written');
  process.exit(0);
}
if (!fs.existsSync(BASE)) { console.error('no baseline; run with --update'); process.exit(1); }
const base = JSON.parse(fs.readFileSync(BASE, 'utf8')).metrics;
let regressed = 0;
for (const key of KEYS) {
  const delta = (m[key] - base[key]) / base[key];
  const ok = delta <= TOL[key];
  if (!ok) regressed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + key + ' ' + (delta >= 0 ? '+' : '') + (delta * 100).toFixed(1) + '% vs baseline');
}
if (m.ships < base.ships * 0.98) { console.log('FAIL ship count dropped — state diverged'); regressed++; }
if (errors.length) { console.log('FAIL ' + errors.length + ' console/page errors'); regressed++; }
process.exitCode = regressed ? 1 : 0;