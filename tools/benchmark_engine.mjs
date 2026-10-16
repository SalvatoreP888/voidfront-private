// VF069: serial, alternating pairs from immutable builds and one real checkpoint.
// Profiling and live-frame probes are separate from uninstrumented tick timings.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import zlib from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {launchBrowser, openAppPage, gotoApp, waitAppReady, selectComputeBackend,
  selectRenderBackend, readBackendStatus, resolveBaseUrl} from './harness.mjs';
import {engineBattle} from './fixtures/vf069-engine-battles.mjs';

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const referenceRoot = process.env.VF_ENGINE_REFERENCE;
if (!referenceRoot) throw Error('VF_ENGINE_REFERENCE must name a frozen source directory');
const candidateRoot = process.env.VF_ENGINE_CANDIDATE || '.';
const directory = path.resolve(process.env.VF_EVIDENCE_DIR || '_scratch/vf069/benchmark');
fs.mkdirSync(directory, {recursive: true});
const mode = process.env.VF_ENGINE_MODE || 'ab', off = process.env.VF_ENGINE_JS === '1';
if (!['ab', 'profile', 'live'].includes(mode)) throw Error('Choose ab, profile or live mode');
const number = (name, fallback, minimum = 1, maximum = 10000) => {
  const value = Number(process.env[name] || fallback);
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) throw Error('Invalid ' + name);
  return value;
};
const pairs = number('VF_ENGINE_PAIRS', 5, mode === 'profile' ? 1 : 5, 30);
const ticks = number('VF_ENGINE_TICKS', 180), frames = number('VF_ENGINE_FRAMES', 40);
const prepareTicks = number('VF_ENGINE_PREPARE_TICKS', 0, 0, 54000);
const liveMs = number('VF_ENGINE_LIVE_MS', 6000, 1000, 30000);
const cases = (process.env.VF_ENGINE_CASES || 'synod:dominion:1000:dense,synod:dominion:2000:dense,freeworlds:sporehost:1000:dense,freeworlds:sporehost:2000:dense,conclave:synod:1000:distributed,conclave:synod:2000:distributed')
  .split(',').map(text => {
    const [left, right, count, density] = text.split(':'), ships = Number(count);
    if (!left || !right || !['dense', 'distributed'].includes(density) || !Number.isSafeInteger(ships) || ships < 100 || ships > 10000 || ships % 2) throw Error('Invalid battle case: ' + text);
    return {left, right, ships, density};
  });
function snapshot(root) {
  root = path.resolve(root);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'tools/build_manifest.json')));
  const files = [...Object.keys(manifest.inputs), manifest.output.path, 'tools/build_manifest.json'];
  const bytes = new Map(files.map(file => [file, fs.readFileSync(path.join(root, file))]));
  for (const [file, expected] of Object.entries(manifest.inputs)) if (sha(bytes.get(file)) !== expected) throw Error('Stale input: ' + root + '/' + file);
  if (sha(bytes.get(manifest.output.path)) !== manifest.output.sha256) throw Error('Stale standalone: ' + root);
  return {root, bytes, hashes: Object.fromEntries([...bytes].map(([file, value]) => [file, sha(value)]))};
}
const reference = snapshot(referenceRoot), candidate = snapshot(candidateRoot);
const harnessFiles = ['tools/benchmark_engine.mjs', 'tools/fixtures/vf069-engine-battles.mjs', 'tools/harness.mjs'];
const harnessHashes = Object.fromEntries(harnessFiles.map(file => [file, sha(fs.readFileSync(file))]));
const report = {schemaVersion: 2, createdAt: new Date().toISOString(), label: 'Managed Linux CPU/Canvas; software renderer, no hardware FPS qualification',
  mode, off, pairs, ticks, frames, prepareTicks, liveMs, seed: 69021, sourceParent: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
  host: {cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, arch: os.arch(), platform: os.platform()},
  viewport: {width: 1280, height: 800, dpr: 1},
  sources: {reference: reference.hashes, candidate: candidate.hashes}, harnessHashes,
  checkpoints: [], samples: [], checks: [], errors: [],
  notes: ['Same seed prepares the procedural backdrop; both builds then load the exact same reference checkpoint.',
    'Only the pre-existing derived _staticMark is excluded from full canonical archive fingerprints.',
    'Pixels cover the entire battlefield and minimap without masking or cropping.',
    'The unchanged __test.bench API times raw simulation loops, rendering and HUD separately; instrumentation is off for timing batches.',
    'Each bench call performs 120 untimed warmup ticks. First and warm batches measure 60 and the configured number of ticks respectively.',
    'Recorded simulation/render values are batch means, not per-tick/per-frame percentile samples. HUD timing is recorded separately.',
    'Live frame work measures the complete synchronous application RAF callback; browser compositing and asynchronous GPU work are outside it.',
    'Live RAF intervals and actual simulation/wall speed are recorded separately. Tick/render burst timings are never converted into FPS.']};
const check = (name, ok, detail) => {
  report.checks.push({name, ok: !!ok, detail});
  if (!ok) console.error('FAIL ' + name);
};
const save = () => fs.writeFileSync(path.join(directory, 'report.json'), JSON.stringify(report, null, 2) + '\n');
const base = resolveBaseUrl(), {browser, args} = await launchBrowser();
Object.assign(report, {args, browser: await browser.version()});
let page;
async function open(build) {
  const context = await browser.createBrowserContext(), opened = await openAppPage(context);
  page = opened.page;
  await page.setViewport(report.viewport);
  await page.evaluateOnNewDocument(disable => {
    if (disable) window.WebAssembly = undefined;
    // One bounded probe per observation; disabled during ordinary timing runs.
    const raf = window.requestAnimationFrame.bind(window);
    window.__vfFrameProbe = {enabled: false, workMs: []};
    window.requestAnimationFrame = callback => raf(now => {
      const start = performance.now(); callback(now);
      if (window.__vfFrameProbe.enabled && callback.name === 'frame') window.__vfFrameProbe.workMs.push(performance.now() - start);
    });
  }, off);
  const served = {}, responseReads = [], origin = new URL(base);
  const expected = ['modular/index.html', ...Array.from(build.bytes.get('modular/index.html').toString().matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g), m => 'modular/' + m[1])];
  await page.setRequestInterception(true);
  const keyFor = url => {
    const u = new URL(url);
    return u.origin === origin.origin && u.pathname.startsWith(origin.pathname) ? 'modular/' + (u.pathname.slice(origin.pathname.length) || 'index.html') : null;
  };
  page.on('response', response => {
    const key = keyFor(response.url());
    if (build.bytes.has(key)) responseReads.push(response.buffer().then(bytes => { served[key] = sha(bytes); }));
  });
  page.on('request', request => {
    const key = keyFor(request.url());
    if (build.bytes.has(key)) request.respond({status: 200,
      contentType: key.endsWith('.js') ? 'text/javascript' : key.endsWith('.css') ? 'text/css' : 'text/html', body: build.bytes.get(key)});
    else request.continue();
  });
  await gotoApp(page, base); await waitAppReady(page);
  await selectComputeBackend(page, 'cpu'); await selectRenderBackend(page, 'canvas');
  await Promise.all(responseReads);
  if (!expected.every(key => served[key] === build.hashes[key])) throw Error('Served bytes differ from ' + build.root);
  return {context, errors: opened.errors, served};
}
async function fingerprint() {
  return page.evaluate(async () => {
    const normalize = v => Array.isArray(v) ? v.map(normalize) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => k !== '_staticMark').map(k => [k, normalize(v[k])])) : v;
    const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
    const text = JSON.stringify(normalize(await vf().__v3.capture())), pixels = {};
    for (const id of ['space', 'map']) {
      const canvas = document.getElementById(id), bytes = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      const colors = new Set(); let opaque = 0;
      for (let i = 0; i < bytes.length; i += 4) { if (bytes[i + 3]) opaque++; if (colors.size < 64) colors.add(bytes[i] + bytes[i + 1] * 256 + bytes[i + 2] * 65536); }
      pixels[id] = {width: canvas.width, height: canvas.height, sha256: await digest(bytes), opaque, colors: colors.size};
    }
    const state = vf().__test.state(), canvas = document.getElementById('space');
    const scale = Math.min(canvas.width / 144000, canvas.height / 84000) * state.camera.z;
    return {state: await digest(new TextEncoder().encode(text)), bytes: text.length, rng: vf().__test.rngState(), pixels,
      visible: state.ships.filter(s => s.alive && Math.abs(s.x - state.camera.x) < canvas.width / scale / 2 + s.r && Math.abs(s.y - state.camera.y) < canvas.height / scale / 2 + s.r).length};
  });
}
async function counters() {
  return page.evaluate(() => ({wasm: typeof WebAssembly === 'object', steering: vf().__test.steeringKernelStats(),
    contact: vf().__spatial.contactKernel.stats(), heap: performance.memory?.usedJSHeapSize}));
}
async function batch(count) {
  return page.evaluate(({count, frames}) => {
    const t = vf().__test; t.perf(false);
    // step(1) synchronizes the HUD after every call. Use the existing raw-loop
    // timing API on BOTH untouched builds, keeping UI work outside simMs.
    const startTick = t.state().tick, measured = t.bench(count, frames);
    const st = t.state();
    return {tickMeanMs: measured.simMsPerTick, timedTicks: count, warmupTicks: 120,
      firstTimedTick: startTick + 121, lastTimedTick: st.tick, actualAdvancedTicks: st.tick - startTick,
      renderMeanMs: measured.renderMsPerFrame, timedFrames: frames, hudMeanMs: measured.hudMsPerCall, hudCalls: 20,
      actors: st.ships.filter(s => s.alive).length, rounds: st.rounds.length, wrecks: st.wrecks.length,
      shots: st.ships.reduce((n, s) => n + (s.componentState?.shots || 0), 0), invariants: t.invariants(), roster: t.rosterAudit(), pool: t.poolStats()};
  }, {count, frames});
}
async function live() {
  return page.evaluate(async duration => {
    const t = vf().__test, intervalsMs = [], probe = window.__vfFrameProbe;
    const before = t.state(), startSim = before.sim, startTick = before.tick, started = performance.now();
    probe.workMs = []; probe.enabled = true; t.perf(true); t.pause(false);
    let previous;
    await new Promise(resolve => { const observe = now => {
      if (previous !== undefined) intervalsMs.push(now - previous); previous = now;
      if (performance.now() - started >= duration) resolve(); else requestAnimationFrame(observe);
    }; requestAnimationFrame(observe); });
    t.pause(true); probe.enabled = false;
    const wallMs = performance.now() - started, end = t.state(), stages = t.perf(); t.perf(false);
    return {wallMs, advancedTicks: end.tick - startTick, advancedSeconds: end.sim - startSim,
      requestedSpeed: end.options.speed, actualSpeed: (end.sim - startSim) / (wallMs / 1000),
      workMs: probe.workMs, intervalsMs, stages, actors: end.ships.filter(s => s.alive).length, rounds: end.rounds.length, wrecks: end.wrecks.length};
  }, liveMs);
}
async function profile(key) {
  const session = await page.createCDPSession();
  try {
    await session.send('Profiler.enable'); await session.send('Profiler.setSamplingInterval', {interval: 1000});
    await page.evaluate(() => vf().__test.perf(true)); await session.send('Profiler.start');
    await page.evaluate(({ticks, frames}) => { vf().__test.step(ticks); for (let i = 0; i < frames; i++) vf().__test.render(); }, {ticks, frames});
    const {profile} = await session.send('Profiler.stop');
    const filename = key + '.cpuprofile.gz'; fs.writeFileSync(path.join(directory, filename), zlib.gzipSync(JSON.stringify(profile)));
    return {filename, sha256: sha(fs.readFileSync(path.join(directory, filename))), stages: await page.evaluate(() => vf().__test.perf())};
  } finally { await session.detach(); }
}
try {
  for (const spec of cases) {
    const key = Object.values(spec).join('-');
    let opened = await open(reference);
    const setup = await page.evaluate(engineBattle, spec);
    check(key + ': full physical fixture and production', setup.ships === spec.ships && setup.teams.every(n => n === spec.ships / 2) && setup.production && setup.reinforcements.every(Boolean), setup);
    // Advance only the pinned reference, then load its real checkpoint on both
    // builds. Paused chunk boundaries keep long preparation responsive.
    for (let done = 0; done < prepareTicks; done += 120) await page.evaluate(n => vf().__test.step(n), Math.min(120, prepareTicks - done));
    const checkpoint = await page.evaluate(() => vf().__v3.capture());
    const filename = key + '.checkpoint.json.gz', bytes = zlib.gzipSync(JSON.stringify(checkpoint));
    fs.writeFileSync(path.join(directory, filename), bytes); report.checkpoints.push({spec, filename, sha256: sha(bytes)});
    report.errors.push(...opened.errors); await opened.context.close();
    for (let run = 0; run < (mode === 'profile' ? 1 : pairs); run++) {
      const variants = mode === 'profile' ? [{name: 'reference', build: reference}, {name: 'candidate', build: candidate}] :
        run % 2 ? [{name: 'candidate', build: candidate}, {name: 'reference', build: reference}] : [{name: 'reference', build: reference}, {name: 'candidate', build: candidate}];
      const pair = [];
      for (const variant of variants) {
        opened = await open(variant.build);
        await page.evaluate(engineBattle, spec);
        await page.evaluate(async doc => { await vf().__v3.load(doc); vf().__test.pause(true); vf().__test.perf(false); vf().__test.render(); }, checkpoint);
        const initial = await fingerprint(), before = await counters(), first = await batch(60), warmBefore = await counters();
        const warm = await batch(ticks), after = await counters(), future = await fingerprint(), backends = await readBackendStatus(page);
        const sample = {spec, run, variant: variant.name, served: opened.served, initial, first, warm, before, warmBefore, after, future, backends};
        const steering = after.steering.calls - warmBefore.steering.calls, contacts = after.contact.stages - warmBefore.contact.stages;
        check(key + '/' + run + '/' + variant.name + ': actual requested kernels', off ? !after.wasm && steering === 0 && contacts === 0 : after.wasm && after.steering.ready && after.contact.ready && steering > 0 && contacts > 0, {steering, contacts});
        check(key + '/' + run + '/' + variant.name + ': finite physical battle and exact timed workload', initial.visible > 0 && warm.invariants.finite && !warm.roster.mismatches.length && warm.shots > 0 && warm.actualAdvancedTicks === ticks + 120 && first.actualAdvancedTicks === 180 && backends.compute.active === 'cpu' && backends.graphics.active === 'canvas', {visible: initial.visible, actors: warm.actors, shots: warm.shots, firstTimedTick: warm.firstTimedTick, lastTimedTick: warm.lastTimedTick, actualAdvancedTicks: warm.actualAdvancedTicks});
        if (mode === 'profile') sample.profile = await profile(key + '-' + variant.name);
        if (mode === 'live') {
          sample.live = await live();
          const l = sample.live;
          check(key + '/' + run + '/' + variant.name + ': complete live frame probe and fixed time', l.workMs.length > 10 && l.intervalsMs.length > 10 && l.requestedSpeed === 1 && l.advancedTicks > 0 && Math.abs(l.advancedSeconds - l.advancedTicks / 60) < 1e-8, {frames: l.workMs.length, actualSpeed: l.actualSpeed});
        }
        report.samples.push(sample); pair.push(sample); report.errors.push(...opened.errors); await opened.context.close();
      }
      check(key + '/' + run + ': exact initial state/RNG/full pixels', JSON.stringify(pair[0].initial) === JSON.stringify(pair[1].initial), pair.map(s => s.initial));
      check(key + '/' + run + ': exact future state/RNG/full pixels', JSON.stringify(pair[0].future) === JSON.stringify(pair[1].future), pair.map(s => s.future));
      save();
      const mean = a => a.reduce((n, x) => n + x, 0) / a.length;
      console.log(JSON.stringify({spec, run, results: pair.map(s => ({variant: s.variant, tickMs: s.warm.tickMeanMs, renderMs: s.warm.renderMeanMs, hudMs: s.warm.hudMeanMs, actors: s.warm.actors, ...(s.live ? {frameWorkMs: mean(s.live.workMs), actualSpeed: s.live.actualSpeed} : {})}))}));
    }
  }
} catch (error) { report.fatal = error.stack; throw error; }
finally {
  check('All source and harness bytes remain frozen', [reference, candidate].every(build => [...build.bytes].every(([file, bytes]) => bytes.equals(fs.readFileSync(path.join(build.root, file))))) && harnessFiles.every(file => sha(fs.readFileSync(file)) === harnessHashes[file]));
  check('No console or browser errors', !report.errors.length, report.errors);
  report.completedAt = new Date().toISOString(); save(); await browser.close();
}
if (report.checks.some(row => !row.ok)) process.exitCode = 1;
