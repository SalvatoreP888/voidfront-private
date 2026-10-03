// regress_atlas.mjs — VF-011 atlas-pinning regression (test-only).
//
// What it proves:
//   G1  over-capacity fixed: one frame with far more unique sprites than the
//       atlas holds completes without throwing; a mid-frame submit boundary
//       (flush) is taken and every recorded vertex is submitted.
//   G2  blend order: source-over/screen/lighter draws keep submission order
//       across page switches (batch blend keys collapse to the draw sequence).
//   G3  fallback: forced exhaustion returns null and drawImage degrades to a
//       recorded untextured quad (ships never vanish, no mid-frame throw).
//   G4  mutable versioning: invalidate() forces re-upload of a repainted canvas.
//   G5  camera sweep (game renderer, WebGPU backend): close/mid/far zoom each
//       render a frame with zero page errors. SKIP when WebGPU render is
//       unavailable in this environment.
//   G6  golden unchanged: tools/golden_rounds.mjs --expect exit 0 (forced CPU;
//       renderer work cannot move the simulation fingerprint).
//
// The GPU checks (G1-G4) drive a private GPUCanvas2D on a detached canvas via
// window.VoidfrontGPU — no game hooks, no interference with the live battle.
// Software-rendering flags are used; the run is labeled software, never
// hardware GPU.
//
// Run: node tools/regress_atlas.mjs   (requires `node tools/serve.mjs` on
// http://127.0.0.1:${VF_PORT}/ ; CHROME_BIN / VF_BASE_URL via tools/harness.mjs).
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  readBackendStatus, readRuntimeInfo, createReporter, printRunHeader,
  logBackendStatus,
} from './harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('atlas regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();

await gotoApp(p, BASE);
await waitAppReady(p);

// ---------------------------------------------------------------- G1..G4 setup
const gpu = await p.evaluate(() => ({
  webgpu: !!navigator.gpu,
  secure: globalThis.isSecureContext,
  hasRenderer: !!(window.VoidfrontGPU && window.VoidfrontGPU.GPUCanvas2D),
}));
check('WebGPU API + renderer present', gpu.webgpu && gpu.secure && gpu.hasRenderer, JSON.stringify(gpu));

let eng = null;
if (gpu.webgpu && gpu.hasRenderer) {
  try {
    eng = await p.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 800; c.height = 600;
      const e = await window.VoidfrontGPU.GPUCanvas2D.create(c);
      window.__atlasEng = e;
      const d = e.atlasDebug();
      return { atlasSize: d.atlasSize, maxPages: d.maxPages };
    });
  } catch (e) {
    eng = null;
    console.log('private engine creation failed: ' + String((e && e.message) || e).slice(0, 200));
  }
}

if (!eng) {
  skip('G1 over-capacity fixed', 'no WebGPU device in this environment');
  skip('G2 blend order preserved', 'no WebGPU device in this environment');
  skip('G3 exhaustion fallback', 'no WebGPU device in this environment');
  skip('G4 mutable versioning', 'no WebGPU device in this environment');
} else {
  // ---- G1: oversubscribe the atlas inside a single frame --------------------
  const g1 = await p.evaluate(({ atlasSize, maxPages }) => {
    const e = window.__atlasEng;
    const cell = 260; // 256px sprite + 4px pad
    const perPage = Math.max(1, Math.floor(atlasSize / cell) ** 2);
    const n = Math.min(2000, perPage * maxPages + 60);
    const mk = (i) => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = `hsl(${i % 360},70%,${20 + (i % 5) * 10}%)`;
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#fff';
      g.fillRect((i * 37) % 200, (i * 53) % 200, 40, 40);
      return c;
    };
    let threw = null;
    try {
      e.beginFrame(800, 600, false);
      for (let i = 0; i < n; i++) {
        const sp = mk(i);
        e.drawImage(sp, (i % 10) * 70, (Math.floor(i / 10) % 8) * 70);
      }
      var pre = e.atlasDebug();
      var verts = e.used;
      e.endFrame();
      var post = e.atlasDebug();
    } catch (err) { threw = String((err && err.message) || err); }
    return { n, threw, pre, post, verts, expectVerts: n * 54 };
  }, eng);
  check('G1 oversubscription never throws', !g1.threw, g1.threw ? g1.threw.slice(0, 200) : `${g1.n} sprites`);
  check('G1 submit boundary taken under pressure', !!g1.pre && g1.pre.flushes > 0,
    g1.pre ? `flushes=${g1.pre.flushes} evictions=${g1.pre.evictions} pages=${g1.pre.pages}` : 'no frame ran');
  check('G1 every recorded vertex submitted', !!g1.pre && g1.verts === g1.expectVerts,
    g1.pre ? `used=${g1.verts} expect=${g1.expectVerts}` : 'no frame ran');

  // ---- G2: blend submission order -------------------------------------------
  const g2 = await p.evaluate(() => {
    const e = window.__atlasEng;
    const ops = ['source-over', 'screen', 'lighter', 'source-over', 'screen', 'lighter'];
    e.beginFrame(800, 600, false);
    const mk = (i) => {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = `rgb(${i * 30 % 256},${i * 60 % 256},200)`;
      g.fillRect(0, 0, 64, 64);
      return c;
    };
    ops.forEach((op, i) => {
      e.globalCompositeOperation = op;
      e.texture(mk(100 + i)); // fresh upload between draws encourages page switches
      e.drawImage(mk(200 + i), 50 + i * 60, 50);
    });
    const seq = e.batches.map((x) => x.blend);
    e.globalCompositeOperation = 'source-over';
    e.endFrame();
    const collapse = (a) => a.filter((v, i) => i === 0 || v !== a[i - 1]);
    return { seq, collapsed: collapse(seq), expect: collapse(ops) };
  });
  check('G2 blend order preserved across pages', JSON.stringify(g2.collapsed) === JSON.stringify(g2.expect),
    `batches=[${g2.seq.join(',')}] expect-collapse=[${g2.expect.join(',')}]`);

  // ---- G4: mutable-image versioning (before the destructive G3) -------------
  const g4 = await p.evaluate(() => {
    const e = window.__atlasEng;
    const c = document.createElement('canvas');
    c.width = 48; c.height = 48;
    const g = c.getContext('2d');
    g.fillStyle = '#f00'; g.fillRect(0, 0, 48, 48);
    e.beginFrame(800, 600, false);
    const a = e.texture(c);
    const up1 = e.atlasDebug().uploads;
    const b = e.texture(c); // same object, untouched -> cache hit
    const up2 = e.atlasDebug().uploads;
    g.fillStyle = '#00f'; g.fillRect(0, 0, 48, 48); // in-place repaint
    e.invalidate(c);
    const d = e.texture(c);
    const up3 = e.atlasDebug().uploads;
    e.endFrame();
    return { hitSame: b === a, up1, up2, up3, reuploaded: d !== a };
  });
  check('G4 untouched image is a cache hit', g4.hitSame && g4.up2 === g4.up1,
    `uploads ${g4.up1} -> ${g4.up2}`);
  check('G4 invalidated repaint re-uploads', g4.reuploaded && g4.up3 === g4.up2 + 1,
    `uploads ${g4.up2} -> ${g4.up3}`);

  // ---- G3: forced exhaustion -> null + recorded fallback quad ----------------
  const g3 = await p.evaluate(() => {
    const e = window.__atlasEng;
    e.beginFrame(800, 600, false);
    const keepPages = e.pages.slice();
    e.pages.length = 0; // force: no page available at all
    e.maxPages = 0;
    e.currentPage = null;
    let threw = null, out = 'unset';
    try { out = e.texture({ width: 8, height: 8 }); }
    catch (err) { threw = String((err && err.message) || err); }
    const fb = e.atlasDebug().fallbacks;
    let drawThrew = null;
    try {
      const c = document.createElement('canvas');
      c.width = 8; c.height = 8;
      e.drawImage(c, 10, 10);
    } catch (err) { drawThrew = String((err && err.message) || err); }
    // restore so endFrame can present
    e.pages.push(...keepPages);
    e.maxPages = keepPages.length;
    e.currentPage = e.pages[0];
    e.endFrame();
    return { threw, nullOut: out === null, fb, drawThrew };
  });
  check('G3 exhaustion returns null, never throws', !g3.threw && g3.nullOut,
    g3.threw ? g3.threw.slice(0, 160) : `fallbacks=${g3.fb}`);
  check('G3 fallback draw never crashes', !g3.drawThrew,
    g3.drawThrew ? g3.drawThrew.slice(0, 160) : 'fallback quad path clean');
  await p.evaluate(() => { window.__atlasEng = null; });
}

// ---- G5: camera sweep on the live game renderer -------------------------------
let backend = null;
try {
  await p.evaluate(() => vf().__graphics.select('webgpu'));
  const t0 = Date.now();
  for (;;) {
    backend = await readBackendStatus(p);
    if (backend && backend.graphics && backend.graphics.active === 'webgpu') break;
    if (Date.now() - t0 > 60000) break;
    await new Promise((r) => setTimeout(r, 500));
  }
} catch (e) { console.log('render select failed: ' + String((e && e.message) || e).slice(0, 160)); }
logBackendStatus(backend, null, swiftShader);
const renderActive = backend && backend.graphics && backend.graphics.active;
if (renderActive !== 'webgpu') {
  skip('G5 camera sweep close/mid/far', `webgpu render unavailable (actual=${renderActive || 'unknown'}) — software run`);
} else {
  const sweep = await p.evaluate(async () => {
    vf().__test.pause(true);
    const out = [];
    for (const z of [38, 2, 0.6]) {
      const st = vf().__test.state();
      st.camera.z = z; st.camera.tz = z;
      const f0 = (vf().__graphics.status().stats || {}).frames || 0;
      try {
        vf().__test.render();
        const f1 = (vf().__graphics.status().stats || {}).frames || 0;
        out.push({ z, ok: true, advanced: f1 > f0 });
      } catch (err) { out.push({ z, ok: false, err: String((err && err.message) || err).slice(0, 160) }); }
    }
    return out;
  });
  for (const s of sweep) {
    check(`G5 ${s.z < 1 ? 'far' : s.z > 10 ? 'close' : 'mid'} zoom renders (z=${s.z})`,
      s.ok && s.advanced, s.ok ? 'frame advanced' : 'ERR ' + s.err);
  }
}

// ---- G6: golden fingerprint unchanged (forced CPU) ------------------------------
const goldenPath = path.join(HERE, 'golden', 'rounds_cpu.json');
{
  const r = spawnSync(process.execPath, [path.join(HERE, 'golden_rounds.mjs'), '--expect', goldenPath],
    { encoding: 'utf8', timeout: 600000 });
  const tail = String(r.stdout || '').trim().split('\n').slice(-3).join(' | ').slice(0, 300)
    + String(r.stderr || '').trim().split('\n').slice(-3).join(' | ').slice(0, 300);
  check('G6 golden fingerprint unchanged', r.status === 0, tail || `exit=${r.status}`);
}

check('zero page/console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('atlas regress');
await b.close();
applyExit();
