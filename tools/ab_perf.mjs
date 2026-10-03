// ab_perf.mjs — interleaved A/B perf comparison.
//   node tools/ab_perf.mjs <fileA> <fileB> [trials]
// Alternates the two candidate versions of modular/js/03-main.js INSIDE one browser
// process and reports the paired difference. This is the only trustworthy way to compare
// on this host: a baseline captured minutes earlier drifts by 2x on its own, because the
// machine's load average is not under our control. Pairing each A run with the B run that
// immediately follows it cancels that drift.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TARGET = 'C:/Users/sal/Desktop/New folder/modular/js/03-main.js';
const [A, B, TRIALS = '4'] = process.argv.slice(2);
if (!A || !B) { console.error('usage: node tools/ab_perf.mjs <fileA> <fileB> [trials]'); process.exit(2); }
const srcA = fs.readFileSync(A, 'utf8'), srcB = fs.readFileSync(B, 'utf8');

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', protocolTimeout: 600000,
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', e => console.log('PAGEERROR ' + e));
await page.evaluateOnNewDocument(() => { globalThis.vf = () => document.getElementById('vf'); });

async function measure(src) {
  fs.writeFileSync(TARGET, src, 'utf8');
  await page.goto('http://127.0.0.1:8742/', { waitUntil: 'load', timeout: 240000 });
  await page.waitForFunction('vf() && vf().__test && vf().__test.bench', { timeout: 240000 });
  // warm, then measure a deterministic pause->reset->measure inside one evaluate
  await page.evaluate(() => { vf().__test.pause(true); document.getElementById('reset').click(); vf().__test.bench(400, 150); });
  return page.evaluate(() => {
    vf().__test.pause(true); document.getElementById('reset').click(); vf().__test.pause(true);
    return vf().__test.bench(600, 300);
  });
}

const aRuns = [], bRuns = [];
for (let t = 0; t < Number(TRIALS); t++) {
  const a = await measure(srcA); aRuns.push(a);
  const b = await measure(srcB); bRuns.push(b);
  console.log(`trial ${t + 1}: A sim=${a.simMsPerTick.toFixed(3)}  B sim=${b.simMsPerTick.toFixed(3)}` +
    `  (A ships=${a.ships} B ships=${b.ships})`);
}
await browser.close();
const med = v => v.slice().sort((x, y) => x - y)[Math.floor(v.length / 2)];
const out = {};
for (const key of ['simMsPerTick', 'renderMsPerFrame', 'hudMsPerCall']) {
  const a = med(aRuns.map(r => r[key])), b = med(bRuns.map(r => r[key]));
  out[key] = { A: +a.toFixed(4), B: +b.toFixed(4), pctChange: +(((b - a) / a) * 100).toFixed(1) };
}
console.log('\nmedian of ' + TRIALS + ' paired trials  (B vs A)');
for (const [k, v] of Object.entries(out))
  console.log(k.padEnd(18) + 'A=' + String(v.A).padEnd(9) + 'B=' + String(v.B).padEnd(9) + (v.pctChange > 0 ? '+' : '') + v.pctChange + '%');
console.log('\nshipCountA=' + med(aRuns.map(r => r.ships)) + ' shipCountB=' + med(bRuns.map(r => r.ships)));