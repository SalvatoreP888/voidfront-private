// Matched-throughput comparison between the shipped Rust kernels and the frozen
// AssemblyScript module they replaced.
//
// Both modules run the identical workload over identical memory images in this one
// process, so the numbers are a like-for-like kernel cost rather than two browsers
// on two different days. Two estimators keep the noise honest: inside a run the
// fastest of `--repeat` timed attempts wins (the least contaminated by scheduler
// jitter, as in perf_bench.mjs), and across runs the median wins, because a single
// process can still be unlucky. Each workload also reports its own call count and
// the two modules must agree on it — otherwise the comparison would be two
// different amounts of work rather than two implementations of the same work.
//
// Usage: node tools/perf_kernels.mjs [--repeat 9] [--runs 1] [--wasm <path>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {evidencePath} from './evidence.mjs';

const require = createRequire(import.meta.url);
const self = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const repeats = Number(argv[argv.indexOf('--repeat') + 1]) || 9;
const runs = Number(argv[argv.indexOf('--runs') + 1]) || 1;
const wasmFile = argv.includes('--wasm')
  ? path.resolve(argv[argv.indexOf('--wasm') + 1])
  : path.join(root, 'rust/target/wasm32-unknown-unknown/release/vf_kernels_wasm.wasm');

// Both hypot names plus the host trap: each module binds only what it declares.
const IMPORTS = {vf: {hypot: Math.hypot, exactHypot: Math.hypot}, env: {abort() { throw Error('kernel rejected its input'); }}};

// Steering: 1600 live actors, one ordered 200-candidate query per owner, with the
// candidate window rotating by one ordinal per owner so every query costs the same.
const STEER = {actors: 1600, capacity: 2048, candidates: 200};
// Contacts and motion: 800 bodies in a 1500x1500 world with 48 static circles —
// dense enough that a solve is real work, loose enough that each round settles in
// the number of resumable stages the host normally sees. The returned count is the
// total stage count over 200 rounds, so a module that needed a different number of
// resumable steps would be caught rather than silently timed differently. The
// blocked-pair handling below mirrors what `ContactKernel` does when a stage hands
// a pair back; this scene does not need it, and it is here so a scene change
// cannot quietly give one module more host work than the other.
const CONTACT = {capacity: 1024, actors: 800, staticCount: 48, W: 1500, H: 1500, maxR: 120, passes: 25};

// One arena holding both kernels' address regions, laid out the way the host
// bridge lays them out: output slots at 65536, records above the module's own
// reservation, every table after them.
const layout = {output: 65536, steerBase: 65600};
layout.steerIndex = layout.steerBase + STEER.capacity * 128;
const steeringEnd = layout.steerIndex + STEER.capacity * 4;
layout.contactBase = 65792;
let at = layout.contactBase + CONTACT.capacity * 128;
const region = size => { const start = at; at += size; return start; };
layout.list = region(CONTACT.capacity * 4);
layout.nextN = region(CONTACT.capacity * 4);
layout.nextS = region(CONTACT.capacity * 4);
layout.gridN = region(CONTACT.capacity * 12);
layout.gridS = region(CONTACT.capacity * 12);
layout.statics = region(CONTACT.staticCount * 64);
layout.local = region(CONTACT.staticCount * 4);
const arenaBytes = Math.max(steeringEnd, at);

// Writes the same deterministic scene into a fresh instance, so both modules are
// timed on identical bytes rather than on whatever the previous run left behind.
function prepare(module) {
  const instance = new WebAssembly.Instance(module, IMPORTS);
  const memory = instance.exports.memory;
  const pages = Math.ceil(arenaBytes / 65536);
  if (pages > memory.buffer.byteLength / 65536) memory.grow(pages - memory.buffer.byteLength / 65536);
  new Uint8Array(memory.buffer, layout.output, arenaBytes - layout.output).fill(0);

  let state = 20261029;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);

  const records = new Float64Array(memory.buffer, layout.steerBase, STEER.capacity * 16);
  for (let i = 0; i < STEER.actors; i++) {
    const k = i * 16;
    records[k] = 72000 + (random() - .5) * 1200; records[k + 1] = 42000 + (random() - .5) * 1200;
    records[k + 2] = (random() - .5) * 200; records[k + 3] = (random() - .5) * 200;
    records[k + 4] = i % 11 ? 5.5 : 90;
    records[k + 5] = records[k]; records[k + 6] = records[k + 1]; records[k + 7] = records[k + 2]; records[k + 8] = records[k + 3];
    records[k + 9] = i % 7 ? (i % 5) + 1 : 0; records[k + 10] = i % 3; records[k + 11] = i % 2;
    records[k + 12] = 1;
  }
  const ordinals = new Uint32Array(memory.buffer, layout.steerIndex, STEER.capacity);
  for (let i = 0; i < STEER.capacity; i++) ordinals[i] = i;

  const contact = new Float64Array(memory.buffer, layout.contactBase, CONTACT.capacity * 16);
  for (let i = 0; i < CONTACT.actors; i++) {
    const k = i * 16;
    contact[k] = 200 + random() * (CONTACT.W - 400); contact[k + 1] = 200 + random() * (CONTACT.H - 400);
    contact[k + 2] = (random() - .5) * 180; contact[k + 3] = (random() - .5) * 180;
    contact[k + 4] = random() < .6 ? 5.5 + random() * 12 : 24 + random() * 90;
    contact[k + 5] = i + 1; contact[k + 6] = 0.002 + random() * 0.05; contact[k + 7] = 1;
    contact[k + 9] = 0; contact[k + 10] = CONTACT.W; contact[k + 11] = 0; contact[k + 12] = CONTACT.H;
    contact[k + 14] = layout.local; contact[k + 15] = CONTACT.staticCount;
  }
  const circles = new Float64Array(memory.buffer, layout.statics, CONTACT.staticCount * 8);
  for (let j = 0; j < CONTACT.staticCount; j++) {
    const x = 300 + random() * (CONTACT.W - 600), y = 300 + random() * (CONTACT.H - 600), r = 30 + random() * 130;
    circles.set([x, y, r, Math.floor((x - r) / 360), Math.floor((x + r) / 360), Math.floor((y - r) / 360), Math.floor((y + r) / 360), j], j * 8);
  }
  const list = new Int32Array(memory.buffer, layout.list, CONTACT.capacity);
  for (let i = 0; i < CONTACT.actors; i++) list[i] = i;
  const local = new Int32Array(memory.buffer, layout.local, CONTACT.staticCount);
  for (let j = 0; j < CONTACT.staticCount; j++) local[j] = j;
  return {instance, memory, header: new Float64Array(memory.buffer, layout.output, 24)};
}

// Each workload returns the number of kernel calls it made.
const workloads = {
  steering(packet) {
    const window = STEER.candidates, span = STEER.actors - window;
    for (let owner = 0; owner < STEER.actors; owner++) {
      packet.instance.exports.neighbors(layout.steerBase, layout.steerIndex + (owner % span) * 4,
        window, owner, 70, 1, 1, 1, 1, 0, 0.6, -0.8, 1, layout.output);
    }
    return STEER.actors;
  },
  contacts(packet) {
    // 200 consecutive solves, i.e. 200 simulation ticks: each round rebuilds the
    // contact grid from the positions the previous round left behind, which is how
    // the host calls this stage. Positions are only moved by the solver itself.
    let stages = 0;
    for (let round = 0; round < 200; round++) {
      let within = 0;
      do {
        packet.instance.exports.contacts(layout.contactBase, layout.list, CONTACT.actors, layout.nextN, layout.nextS,
          layout.gridN, layout.gridS, CONTACT.capacity, CONTACT.W, CONTACT.H, CONTACT.maxR, layout.output, within === 0 ? 0 : 1, layout.statics);
        within++;
        if (packet.header[11] === 1) break;
        // Host fallback, identical for both modules: separate the blocked pair the
        // way ContactKernel hands a blocked pair back to JavaScript.
        const records = new Float64Array(packet.memory.buffer, layout.contactBase, CONTACT.capacity * 16);
        const [first, second] = [packet.header[9], packet.header[10]];
        for (const [slot, sign] of [[first, -1], [second, 1]]) {
          if (!(slot >= 0)) continue;
          const k = slot * 16;
          records[k] += sign * 460; records[k + 1] += sign * 410;
        }
      } while (within < 400);
      if (packet.header[11] !== 1) throw Error(`contact round ${round} did not complete in ${within} stages`);
      stages += within;
    }
    return stages;
  },
  motion(packet) {
    for (let i = 0; i < CONTACT.actors; i++) {
      const record = layout.contactBase + i * 128;
      for (let pass = 0; pass < CONTACT.passes; pass++)
        packet.instance.exports.motion(record, (pass % 5 - 2) * 90.5, (pass % 3 - 1) * 61.25, CONTACT.W, CONTACT.H, layout.statics);
    }
    return CONTACT.actors * CONTACT.passes;
  },
};

function measureOnce() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-kernel-perf-'));
  try {
    const referencePath = path.join(temp, 'vf056.wasm');
    execFileSync(process.execPath, [require.resolve('assemblyscript/bin/asc.js'),
      path.join(root, 'tools/fixtures/vf056-steering-kernel.ts'),
      '--runtime', 'stub', '--optimize', '--noAssert', '--outFile', referencePath], {stdio: 'pipe'});

    const modules = [
      {label: 'assemblyscript', bytes: fs.readFileSync(referencePath)},
      {label: 'rust', bytes: fs.readFileSync(wasmFile)},
    ].map(module => ({...module, compiled: new WebAssembly.Module(module.bytes)}));

    const results = {};
    for (const [name, run] of Object.entries(workloads)) {
      const byModule = {};
      for (const module of modules) {
        const calls = run(prepare(module.compiled));  // warm the engine and caches
        const timed = [];
        for (let trial = 0; trial < repeats; trial++) {
          // The scene is written before the clock starts, so this measures kernel
          // calls rather than the cost of filling an arena.
          const packet = prepare(module.compiled);
          const started = performance.now();
          const observed = run(packet);
          timed.push(performance.now() - started);
          if (observed !== calls) throw Error(`${module.label} ${name} repeated ${observed} calls, expected ${calls}`);
        }
        byModule[module.label] = {calls, ms: Math.min(...timed)};
      }
      const before = byModule.assemblyscript, after = byModule.rust;
      if (before.calls !== after.calls) throw Error(`${name} ran different call counts: ${before.calls} vs ${after.calls}`);
      results[name] = {
        calls: after.calls,
        assemblyscriptMs: Number(before.ms.toFixed(3)),
        rustMs: Number(after.ms.toFixed(3)),
        speedup: Number((before.ms / after.ms).toFixed(3)),
        assemblyscriptNsPerCall: Math.round(before.ms * 1e6 / before.calls),
        rustNsPerCall: Math.round(after.ms * 1e6 / after.calls),
      };
    }
    return {repeats, rustBytes: modules[1].bytes.length, assemblyscriptBytes: modules[0].bytes.length, workloads: results};
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
}

// The median of an odd count is the middle sample; of an even count, the mean of
// the two middle samples. Median rather than mean so one contaminated run cannot
// move a published number.
const median = values => {
  const sorted = values.slice().sort((left, right) => left - right);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

let summary;
if (runs > 1) {
  // Each measurement gets its own process: one busy background task should not be
  // able to decide every number in the table.
  const samples = [];
  for (let run = 0; run < runs; run++) samples.push(JSON.parse(execFileSync(process.execPath,
    [self, '--repeat', String(repeats), ...(argv.includes('--wasm') ? ['--wasm', wasmFile] : [])],
    // Only the aggregate is evidence; a child must not overwrite it mid-sweep.
    {encoding: 'utf8', env: {...process.env, VF_EVIDENCE_NAME: ''}})));
  const names = Object.keys(samples[0].workloads);
  const workloads2 = {};
  for (const name of names) {
    const speedups = samples.map(sample => sample.workloads[name].speedup);
    const assemblyscriptMs = median(samples.map(sample => sample.workloads[name].assemblyscriptMs));
    const rustMs = median(samples.map(sample => sample.workloads[name].rustMs));
    const calls = samples[0].workloads[name].calls;
    if (samples.some(sample => sample.workloads[name].calls !== calls)) throw Error(`${name} call count varied between runs`);
    workloads2[name] = {
      calls,
      assemblyscriptMs: Number(assemblyscriptMs.toFixed(3)),
      rustMs: Number(rustMs.toFixed(3)),
      speedup: Number(median(speedups).toFixed(3)),
      speedupRange: [Math.min(...speedups), Math.max(...speedups)],
      assemblyscriptNsPerCall: Math.round(assemblyscriptMs * 1e6 / calls),
      rustNsPerCall: Math.round(rustMs * 1e6 / calls),
    };
  }
  summary = {runs, repeats, estimator: `median of ${runs} process runs, each the minimum of ${repeats} timed repeats`,
    rustBytes: samples[0].rustBytes, assemblyscriptBytes: samples[0].assemblyscriptBytes, workloads: workloads2};
} else {
  summary = {...measureOnce(), runs: 1, estimator: `minimum of ${repeats} timed repeats in one process`};
}
console.log(JSON.stringify(summary, null, 2));
if (process.env.VF_EVIDENCE_NAME) {
  if (!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME)) throw Error('Invalid evidence name');
  fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME), JSON.stringify(summary, null, 2) + '\n');
}
