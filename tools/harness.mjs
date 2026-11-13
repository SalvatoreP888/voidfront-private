// harness.mjs — shared portable harness for Voidfront regression suites (VF-002, test-only).
//
// Both tools/regress_alpha.mjs and tools/regress_imperium.mjs use this helper and
// still run via plain `node tools/regress_*.mjs`.
//
// Environment:
//   CHROME_BIN   Path to the Chrome/Chromium executable.
//                Default: C:/Program Files/Google/Chrome/Application/chrome.exe
//                If the resolved binary is missing, a clear error naming the
//                env var is printed and the process exits non-zero.
//   VF_BASE_URL  Base URL of the served modular app.
//                Default: http://127.0.0.1:<VF_PORT>/
//   VF_PORT      Port used by `node tools/serve.mjs` (default 8742). Only used
//                to derive the default VF_BASE_URL when VF_BASE_URL is unset.
//
// Backend honesty (VF-002 §2 / master-plan §4.1):
//   - The suites launch with software-rendering flags (see DEFAULT_ARGS) so the
//     local runs work without a physical GPU. Every run MUST be labeled
//     software when those flags are present — NEVER claim hardware GPU from a
//     SwiftShader run.
//   - After selecting a backend, the ACTUAL compute backend and the ACTUAL
//     render backend are read back separately from what the app exposes
//     (vf().__compute / vf().__graphics status plus #rendererStatus,
//     #simulationStatus, #simulationCoverage DOM text).
//   - Adapter info is captured via navigator.gpu.requestAdapter() where
//     available; the label is 'unknown' when the platform does not disclose it.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
export {evidencePath} from './evidence.mjs';

export const DEFAULT_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// Software-rendering flags: keep local/headless runs working without a GPU.
// Any run launched with these flags is SOFTWARE rendering, not hardware GPU.
// VF_HARDWARE=1 drops --enable-unsafe-swiftshader so WebGPU binds the real
// adapter (resident-plan hardware gates). backendKindLabel still reports
// honestly from the actual flag set; suites must still read back actual
// backends and never claim hardware from a flagged run.
export const DEFAULT_ARGS = ['--no-sandbox', '--disable-gpu-sandbox', '--enable-unsafe-swiftshader'];
export const HARDWARE_ARGS = ['--no-sandbox', '--disable-gpu-sandbox'];
export function hardwareFlags() { return process.env.VF_HARDWARE === '1'; }
// This is a capability gate, not a hardware claim: SwiftShader stays software.
export function gpuRequired() { return process.env.VF_REQUIRE_GPU === '1'; }

export function assertGpuBackend(status, kind, required = gpuRequired()) {
  const selected = kind === 'compute' ? status?.compute : status?.graphics;
  if (required && selected?.active !== 'webgpu') {
    throw new Error(`VF_REQUIRE_GPU=1: actual ${kind} backend is ${selected?.active || 'unknown'}; ${selected?.reason || 'WebGPU did not activate'}`);
  }
  return selected?.active === 'webgpu';
}

export function isGpuSkip(name, detail = '') {
  return /webgpu|\bgpu\b|adapter|device|both-webgpu|(?:render|compute)[^\n]*(?:unavailable|not active|did not activate)/i.test(name + ' ' + detail);
}

export function resolveChrome() {
  const fromEnv = process.env.CHROME_BIN;
  const resolved = fromEnv || DEFAULT_CHROME;
  if (!fs.existsSync(resolved)) {
    console.error(`CHROME_BIN: Chrome executable not found at "${resolved}".`);
    if (!fromEnv) {
      console.error(`Set the CHROME_BIN env var to your Chrome/Chromium binary (default: ${DEFAULT_CHROME}).`);
    } else {
      console.error('Check the CHROME_BIN env var value — it must point at a Chrome/Chromium binary.');
    }
    process.exit(1);
  }
  return resolved;
}

export function resolvePort() {
  return Number(process.env.VF_PORT || 8742);
}

export function resolveBaseUrl() {
  const base = process.env.VF_BASE_URL || `http://127.0.0.1:${resolvePort()}/`;
  return base.endsWith('/') ? base : base + '/';
}

export function backendKindLabel(swiftShader) {
  return swiftShader
    ? 'software (SwiftShader flags in use — NOT hardware GPU)'
    : 'hardware-capable flags (no SwiftShader override detected)';
}

export async function launchBrowser(extraArgs = [], {protocolTimeout} = {}) {
  const executablePath = resolveChrome();
  const args = [...(hardwareFlags() ? HARDWARE_ARGS : DEFAULT_ARGS), ...extraArgs];
  const swiftShader = args.some((a) => /swiftshader/i.test(a));
  const browser = await puppeteer.launch({ executablePath, headless: process.env.VF_HEADED==='1'?false:'new', args, ...(protocolTimeout === undefined ? {} : {protocolTimeout}) });
  return { browser, executablePath, args, swiftShader };
}

// Opens a page for the app under test. `target` may be a Browser or a
// BrowserContext; a context gets its own renderer process, which is what a suite
// wants when it replays heavy scenes (see tools/regress_battle_perf.mjs). Pass an
// existing `errors` array to keep collecting page errors from several pages into
// one list instead of starting a fresh list per page.
export async function openAppPage(target, sharedErrors) {
  const page = await target.newPage();
  await page.evaluateOnNewDocument((rules, execution) => {
    globalThis.vf = () => document.getElementById('vf');
    // Historical suites keep testing their original rules and synchronous
    // hooks. The new expansion suites explicitly opt into format 3/worker.
    if (rules || execution) {
      const url = new URL(location.href);
      if (rules === '2') url.searchParams.set('clean','1');
      if (rules === '1') url.searchParams.set('legacy','1');
      if (rules === '3') { url.searchParams.delete('clean'); url.searchParams.delete('legacy'); }
      if (execution === 'sync') url.searchParams.set('execution','sync');
      try { history.replaceState(null,'',url.href); } catch {}
    }
  },process.env.VF_RULES_FORMAT||'',process.env.VF_TEST_EXECUTION||'');
  const errors = sharedErrors || [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return { page, errors };
}

export async function gotoApp(page, base) {
  await page.goto(base, { waitUntil: 'load', timeout: 90000 });
}

// One isolated page for one measurement. A fresh context owns its own renderer
// process, so heavy scenes cannot accumulate handles across samples: measured on
// Chrome 156, replaying the 450-ship swarm battle in a single page exhausts the
// renderer after a few samples and module requests start failing with
// net::ERR_INSUFFICIENT_RESOURCES, which then looks like the app never booted.
// Close the returned context when the sample is finished.
export async function openIsolatedSample(browser, sharedErrors) {
  const context = await browser.createBrowserContext();
  const {page} = await openAppPage(context, sharedErrors);
  await page.setViewport({width: 1280, height: 800});
  return {context, page};
}

// Readiness predicate: wait for the app's own hooks, never a fixed sleep.
export async function waitAppReady(page, { needTriad = false, timeout = 90000 } = {}) {
  await page.waitForFunction(
    needTriad ? 'vf() && vf().__test && vf().__triad && (!vf().__physics?.enabled() || vf().__physics.ready())' : 'vf() && vf().__test && (!vf().__physics?.enabled() || vf().__physics.ready())',
    { timeout, polling:50 },
  );
}

// Readiness predicate for the compute backend settling (compile/check done,
// no transaction in flight). Replaces fixed sleeps after backend selection.
export async function waitForComputeIdle(page, { timeout = 60000 } = {}) {
  await page.waitForFunction(
    'vf() && vf().__compute && vf().__compute.status().checking === false && vf().__compute.status().inFlight === false',
    { timeout, polling:50 },
  );
}

export async function waitForRenderIdle(page, { timeout = 60000 } = {}) {
  await page.waitForFunction(
    'vf() && vf().__graphics && vf().__graphics.status().checking === false',
    { timeout, polling:50 },
  );
}

// Read the ACTUAL backends separately from whatever status the app exposes.
export async function readBackendStatus(page) {
  return page.evaluate(() => {
    const vf = document.getElementById('vf');
    const out = { compute: null, graphics: null, dom: {} };
    try { out.compute = vf.__compute ? vf.__compute.status() : null; }
    catch (e) { out.compute = { error: String(e) }; }
    try { out.graphics = vf.__graphics ? vf.__graphics.status() : null; }
    catch (e) { out.graphics = { error: String(e) }; }
    const text = (id) => { const el = document.getElementById(id); return el ? el.textContent : ''; };
    const ds = (id) => { const el = document.getElementById(id); return (el && el.dataset) ? { ...el.dataset } : {}; };
    out.dom = {
      rendererStatusText: text('rendererStatus'),
      rendererBackend: ds('rendererStatus').backend || '',
      rendererDetail: text('rendererDetail'),
      rendererBadge: text('rendererBadge'),
      simulationStatusText: text('simulationStatus'),
      simulationEngine: ds('simulationStatus').engine || '',
      simulationCoverage: text('simulationCoverage'),
      simulationBadge: text('simulationBadge'),
      simulationDetail: text('simulationDetail'),
      simulationTests: text('simulationTests'),
    };
    return out;
  });
}

// Capture adapter information where the platform exposes it. The label is
// 'unknown' when undisclosed — never infer hardware from a resolve/flag.
export async function probeAdapter(page) {
  return page.evaluate(async () => {
    if (!navigator.gpu) return { apiAvailable: false, label: 'unknown (no navigator.gpu)', info: null };
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) return { apiAvailable: true, adapterPresent: false, label: 'unknown (requestAdapter returned null)', info: null };
      let info = null;
      try {
        const i = adapter.info;
        info = {
          vendor: (i && i.vendor) || '',
          architecture: (i && i.architecture) || '',
          device: (i && i.device) || '',
          description: (i && i.description) || '',
          isFallbackAdapter: !!(i && i.isFallbackAdapter),
        };
      } catch { info = null; }
      const label = (info && (info.description || info.device || info.architecture || info.vendor))
        || 'unknown (adapter info undisclosed by platform)';
      return { apiAvailable: true, adapterPresent: true, label, info };
    } catch (e) {
      return { apiAvailable: true, adapterPresent: false, label: 'unknown (requestAdapter threw)', error: String(e).slice(0, 200) };
    }
  });
}

// Select a compute backend, then wait for the app's own idle predicate.
export async function selectComputeBackend(page, value, { timeout = 60000 } = {}) {
  await page.evaluate(async (v) => {
    const vf = document.getElementById('vf');
    if (vf.__compute && typeof vf.__compute.select === 'function') return vf.__compute.select(v);
    const sel = document.getElementById('simulationSelect');
    if (!sel) throw new Error('no simulation backend hook (#simulationSelect / __compute.select)');
    sel.value = v;
    sel.dispatchEvent(new Event('change'));
  }, value);
  await waitForComputeIdle(page, { timeout });
  const status = await readBackendStatus(page);
  if (value === 'webgpu') assertGpuBackend(status, 'compute');
  return status;
}

export async function selectRenderBackend(page, value, { timeout = 60000 } = {}) {
  await page.evaluate(async (v) => {
    const vf = document.getElementById('vf');
    if (vf.__graphics && typeof vf.__graphics.select === 'function') return vf.__graphics.select(v);
    const sel = document.getElementById('rendererSelect');
    if (!sel) throw new Error('no renderer backend hook (#rendererSelect / __graphics.select)');
    sel.value = v;
    sel.dispatchEvent(new Event('change'));
  }, value);
  await waitForRenderIdle(page, { timeout });
  const status = await readBackendStatus(page);
  if (value === 'webgpu') assertGpuBackend(status, 'render');
  return status;
}

export async function readRuntimeInfo(page, browser) {
  let version = '';
  try { version = await browser.version(); } catch { version = 'unknown'; }
  const vp = await page.evaluate(() => ({
    viewport: { w: window.innerWidth, h: window.innerHeight },
    dpr: window.devicePixelRatio || 1,
  })).catch(() => ({ viewport: null, dpr: null }));
  return { version, ...vp };
}

export function createReporter() {
  let fails = 0;
  let skips = 0;
  return {
    check(name, cond, detail = '') {
      console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
      if (!cond) fails++;
      return !!cond;
    },
    skip(name, detail = '') {
      if (gpuRequired() && isGpuSkip(name, detail)) {
        console.log('FAIL ' + name + ' — VF_REQUIRE_GPU=1 forbids skipping this GPU assertion' + (detail ? ': ' + detail : ''));
        fails++;
        return;
      }
      console.log('SKIP ' + name + (detail ? ' — ' + detail : ''));
      skips++;
    },
    get fails() { return fails; },
    get skips() { return skips; },
    summary(label) {
      console.log(`${label}: ${fails} fail, ${skips} skip`);
    },
    applyExit() {
      process.exitCode = fails ? 1 : 0;
    },
  };
}

export function printRunHeader(label, { executablePath, base, args, swiftShader, runtime }) {
  console.log(`${label} — ${base} — ${executablePath}`);
  console.log(`flags: ${args.join(' ')}`);
  console.log(`rendering claim: ${backendKindLabel(swiftShader)}`);
  if (runtime) console.log(`browser: ${runtime.version} viewport=${JSON.stringify(runtime.viewport)} dpr=${runtime.dpr}`);
}

export function logBackendStatus(status, adapter, swiftShader) {
  const kind = backendKindLabel(swiftShader);
  const compute = (status && status.compute && status.compute.active) || 'unknown';
  const render = (status && status.graphics && status.graphics.active) || 'unknown';
  console.log(`actual compute backend: ${compute} — actual render backend: ${render} (${kind})`);
  if (status && status.dom) {
    if (status.dom.rendererStatusText) console.log(`rendererStatus: ${status.dom.rendererStatusText}`);
    if (status.dom.simulationStatusText) console.log(`simulationStatus: ${status.dom.simulationStatusText}`);
    if (status.dom.simulationCoverage) console.log(`simulationCoverage: ${String(status.dom.simulationCoverage).slice(0, 160)}`);
  }
  if (adapter) console.log(`adapter: ${adapter.label}${adapter.info && adapter.info.isFallbackAdapter ? ' (fallback adapter)' : ''}`);
  if (status && status.compute && status.compute.reason) console.log(`compute reason: ${String(status.compute.reason).slice(0, 200)}`);
  if (status && status.graphics && status.graphics.reason) console.log(`render reason: ${String(status.graphics.reason).slice(0, 200)}`);
}
