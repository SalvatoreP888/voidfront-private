import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
const files = process.argv.slice(2);
if (!files.length) throw Error('Usage: node tools/summarize_engine_benchmark.mjs report.json [other-report.json]');
const mean = a => a.reduce((n, x) => n + x, 0) / a.length;
const percentile = (a, p) => a.toSorted((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
const stats = values => ({n: values.length, mean: mean(values), p50: percentile(values, .5), p95: percentile(values, .95), p99: percentile(values, .99), max: Math.max(...values)});
const summaries = [];
for (const file of files) {
  const bytes = fs.readFileSync(file), report = JSON.parse(file.endsWith('.gz') ? zlib.gunzipSync(bytes) : bytes);
  const batched = report.schemaVersion === 2;
  const tickMean = sample => batched ? sample.warm.tickMeanMs : mean(sample.warm.tickMs);
  const renderMean = sample => batched ? sample.warm.renderMeanMs : mean(sample.warm.renderMs);
  const groups = new Map();
  for (const sample of report.samples) {
    const key = Object.values(sample.spec).join('-');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(sample);
  }
  const cases = [];
  for (const [key, samples] of groups) {
    const variants = {};
    for (const name of ['reference', 'candidate']) {
      const rows = samples.filter(s => s.variant === name);
      if (!rows.length) continue;
      const metric = (batch, column) => ({...stats(rows.flatMap(s => batched ? [s[batch][column]] : s[batch][column])), medianRunMean: percentile(rows.map(s => batched ? s[batch][column] : mean(s[batch][column])), .5),
        distribution: batched ? 'per-run batch means; percentiles are NOT individual tick/frame percentiles' : 'legacy debug-hook call samples, including per-tick HUD synchronization'});
      variants[name] = {runs: rows.length, firstTicks: metric(batched ? 'first' : 'cold', batched ? 'tickMeanMs' : 'tickMs'), warmTicks: metric('warm', batched ? 'tickMeanMs' : 'tickMs'), render: metric('warm', batched ? 'renderMeanMs' : 'renderMs'),
        actors: rows.map(s => s.warm.actors), rounds: rows.map(s => s.warm.rounds), wrecks: rows.map(s => s.warm.wrecks), heap: rows.map(s => s.after.heap)};
      if (rows.every(s => s.live)) variants[name].live = {work: stats(rows.flatMap(s => s.live.workMs)), intervals: stats(rows.flatMap(s => s.live.intervalsMs)),
        actualSpeeds: rows.map(s => s.live.actualSpeed), framesAbove16_67ms: rows.flatMap(s => s.live.intervalsMs).filter(n => n > 1000 / 60).length};
    }
    const pairs = [];
    for (const run of [...new Set(samples.map(s => s.run))]) {
      const a = samples.find(s => s.run === run && s.variant === 'reference'), b = samples.find(s => s.run === run && s.variant === 'candidate');
      if (a && b) pairs.push({run, referenceTickMs: tickMean(a), candidateTickMs: tickMean(b), costReductionPercent: (1 - tickMean(b) / tickMean(a)) * 100,
        referenceRenderMs: renderMean(a), candidateRenderMs: renderMean(b), exactInitial: JSON.stringify(a.initial) === JSON.stringify(b.initial), exactFuture: JSON.stringify(a.future) === JSON.stringify(b.future)});
    }
    const a = variants.reference?.warmTicks.medianRunMean, b = variants.candidate?.warmTicks.medianRunMean;
    cases.push({key, variants, pairs, ...(a && b ? {medianCostReductionPercent: (1 - b / a) * 100, throughputGainPercent: (a / b - 1) * 100} : {})});
  }
  summaries.push({file, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), mode: report.mode, off: report.off,
    sourceParent: report.sourceParent, sources: report.sources, harnessHashes: report.harnessHashes,
    schemaVersion: report.schemaVersion || 1, measurement: batched ? 'raw simulation/render/HUD batch means timed separately' : 'legacy debug-hook timings include per-tick HUD synchronization',
    prepareTicks: report.prepareTicks, ticks: report.ticks, frames: report.frames, pairs: report.pairs,
    checks: report.checks.length, failedChecks: report.checks.filter(c => !c.ok), fatal: report.fatal || null, cases});
}
console.log(JSON.stringify({metric: 'Median of per-run mean tick costs; positive reduction means less CPU time. All raw distributions and adverse pairs retained.', summaries}, null, 2));
