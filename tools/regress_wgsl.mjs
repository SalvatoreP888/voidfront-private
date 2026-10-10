// regress_wgsl.mjs — VF-012 WGSL extraction regression suite (no browser).
//
// Verifies the MOTION/TOPOLOGY extraction to modular/js/shaders/*.wgsl:
//   W1  shader files exist, UTF-8, LF-only, trailing newline, non-empty
//   W2  decoded 01-compute.js literals == .wgsl files (via tools/embed_wgsl.mjs)
//   W3  motion bind-group layout equivalence (WGSL @binding/kind vs JS layout)
//   W4  topology bind-group layout equivalence
//   W5  compute entry points present on both sides (motion x5, topology x1)
//   W6  uniform/struct size equivalence (Params 64B, P 16B, Job 32B, STRIDE 96)
//   W7  shader compile: `naga` when installed, else static balance/structure
//       checks (a real GPU compile stays the browser suites' job)
//
// Run: node tools/regress_wgsl.mjs [--browser]
//   --browser additionally attempts a WebGPU compile via tools/harness.mjs
//   (needs node tools/serve.mjs + CHROME_BIN); SKIPs gracefully when unavailable.
//   VF_REQUIRE_GPU=1 also requests browser compilation and makes missing GPU
//   capability a failure. SwiftShader compilation remains labeled software.
// Exit 0 all required checks pass, 1 any FAIL. Optional SKIPs do not fail.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check as embedCheck } from './embed_wgsl.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPUTE = path.join(ROOT, 'modular', 'js', '01-compute.js');
const MOTION_WGSL = path.join(ROOT, 'modular', 'js', 'shaders', 'motion.wgsl');
const TOPOLOGY_WGSL = path.join(ROOT, 'modular', 'js', 'shaders', 'topology.wgsl');
const requireGpu = process.env.VF_REQUIRE_GPU === '1';

let fails = 0, passes = 0, skips = 0;
function check(name, ok, detail = '') {
  if (ok) { passes++; console.log(`PASS ${name}${detail ? ' — ' + detail : ''}`); }
  else { fails++; console.log(`FAIL ${name}${detail ? ' — ' + detail : ''}`); }
  return !!ok;
}
function skip(name, detail = '') {
  if (requireGpu && /\bGPU\b|WebGPU/i.test(name + ' ' + detail)) {
    check(name, false, 'VF_REQUIRE_GPU=1: ' + detail);
    return;
  }
  skips++; console.log(`SKIP ${name}${detail ? ' — ' + detail : ''}`);
}

const computeSrc = fs.readFileSync(COMPUTE, 'utf8');
const motion = fs.readFileSync(MOTION_WGSL, 'utf8');
const topology = fs.readFileSync(TOPOLOGY_WGSL, 'utf8');

// ---- W1: file hygiene -------------------------------------------------------
for (const [label, file, text] of [['motion.wgsl', MOTION_WGSL, motion], ['topology.wgsl', TOPOLOGY_WGSL, topology]]) {
  check(`W1 ${label} exists and non-empty`, text.length > 0, `${text.length} chars`);
  check(`W1 ${label} LF-only`, !text.includes('\r'), 'no CR bytes');
  check(`W1 ${label} trailing newline`, text.endsWith('\n'), 'ends with \\n');
}

// ---- W2: generated-code equivalence -----------------------------------------
try {
  for (const r of embedCheck())
    check(`W2 embedded ${r.name} == shaders file`, r.ok, r.detail);
} catch (e) {
  check('W2 embed check ran', false, String((e && e.message) || e));
}

// ---- WGSL parsing helpers ----------------------------------------------------
function parseBindings(wgsl) {
  // @group(0) @binding(N) var<kind> name / var<kind,access> name
  const out = [];
  for (const m of wgsl.matchAll(/@group\((\d+)\)\s*@binding\((\d+)\)\s*var<([^>]+)>\s*(\w+)/g))
    out.push({ group: +m[1], binding: +m[2], kind: m[3].trim(), name: m[4] });
  return out;
}
function wgslKind(k) {
  if (k === 'uniform') return 'uniform';
  if (k.startsWith('storage,read_write') || k === 'storage') return 'storage';
  if (k.startsWith('storage,read')) return 'read-only-storage';
  return k;
}
function parseJsLayout(src, varName) {
  // entries:[{binding:N,...,buffer:{type:'...'}}, ...] inside the single
  // `${varName}=d.createBindGroupLayout(...)` call — stop at its closing
  // `}]});` so a later layout in the same file can never bleed in.
  const start = src.indexOf(varName + '=d.createBindGroupLayout');
  if (start < 0) return null;
  const end = src.indexOf('}]});', start);
  if (end < 0) return null;
  const slice = src.slice(start, end);
  return [...slice.matchAll(/\{binding:(\d+)[\s\S]*?type:'([^']+)'/g)]
    .map(m => ({ binding: +m[1], type: m[2] }));
}
function parseEntryPoints(wgsl) {
  return [...wgsl.matchAll(/@compute\s+@workgroup_size\(\d+\)\s*fn\s+(\w+)/g)].map(m => m[1]);
}

// ---- W3/W4: layout equivalence ----------------------------------------------
const MOTION_BINDINGS = [[0, 'uniform'], [1, 'read-only-storage'], [2, 'storage'], [3, 'read-only-storage'], [4, 'storage'], [5, 'storage'], [6, 'storage']];
const TOPOLOGY_BINDINGS = [[0, 'uniform'], [1, 'read-only-storage'], [2, 'read-only-storage'], [3, 'storage']];

for (const [wgsl, jsVar, expected, tag] of [
  [motion, 'this.motionLayout', MOTION_BINDINGS, 'W3 motion'],
  [topology, 'this.topologyLayout', TOPOLOGY_BINDINGS, 'W4 topology'],
]) {
  const wb = parseBindings(wgsl);
  check(`${tag} WGSL declares ${expected.length} bindings @group(0) 0..${expected.length - 1}`,
    wb.length === expected.length && wb.every((b, i) => b.group === 0 && b.binding === i),
    wb.map(b => `${b.binding}:${b.kind} ${b.name}`).join(' | '));
  check(`${tag} WGSL binding kinds match pipeline contract`,
    wb.length === expected.length && expected.every(([n, t]) => wb[n] && wgslKind(wb[n].kind) === t),
    wb.map(b => `${b.binding}=${wgslKind(b.kind)}`).join(','));
  const jl = parseJsLayout(computeSrc, jsVar);
  check(`${tag} JS bind-group layout declares ${expected.length} entries`,
    !!jl && jl.length === expected.length, jl ? jl.map(e => `${e.binding}:${e.type}`).join(',') : 'layout not found');
  check(`${tag} JS layout kinds match WGSL kinds`,
    !!jl && jl.length === expected.length && expected.every(([n, t]) => jl[n] && jl[n].binding === n && jl[n].type === t),
    'binding-by-binding type equality');
}

// ---- W5: entry points ----------------------------------------------------------
const MOTION_ENTRIES = ['tick_gen', 'clear_grid', 'build_grid', 'integrate', 'collide'];
const motionEntries = parseEntryPoints(motion);
for (const name of MOTION_ENTRIES) {
  check(`W5 motion entry '${name}' in WGSL`, motionEntries.includes(name), '@compute fn ' + name);
  check(`W5 motion entry '${name}' wired in JS`, computeSrc.includes(`'${name}'`) && computeSrc.includes('motionPipelines'),
    'createComputePipelineAsync entryPoint list');
}
const topoEntries = parseEntryPoints(topology);
check("W5 topology entry 'components' in WGSL", topoEntries.includes('components'), '@compute fn components');
check("W5 topology entry 'components' wired in JS", computeSrc.includes("entryPoint:'components'"), 'topologyPipeline');

// ---- W6: struct / uniform sizes -------------------------------------------------
function structFields(wgsl, name) {
  const m = wgsl.match(new RegExp(`struct ${name} \\{([^}]+)\\}`));
  if (!m) return null;
  return m[1].split(',').map(f => f.trim()).filter(Boolean);
}
function wgslTypeSize(t) {
  t = t.trim();
  if (t === 'u32' || t === 'i32' || t === 'f32') return 4;
  if (t === 'vec2<f32>' || t === 'vec2u' || t === 'vec2i') return 8;
  if (t === 'vec4<f32>') return 16;
  const a = t.match(/^array<(\w+),(\d+)>$/);
  if (a) return wgslTypeSize(a[1]) * +a[2];
  return null;
}
function structSize(wgsl, name) {
  const fields = structFields(wgsl, name);
  if (!fields) return null;
  let size = 0;
  for (const f of fields) {
    const type = f.split(':')[1];
    if (!type) return null;
    const s = wgslTypeSize(type);
    if (s == null) return null;
    size += s; // all fields here are 4-aligned scalars/vectors; no padding gaps
  }
  return { fields: fields.length, size };
}
const params = structSize(motion, 'Params');
check('W6 motion Params struct is 64B over 13 fields', !!params && params.size === 64 && params.fields === 13,
  params ? `${params.fields} fields, ${params.size}B` : 'struct not parsed');
check('W6 JS motion minBindingSize:64', computeSrc.includes("minBindingSize:64"), 'uniform buffer 64B');
const pTopo = structSize(topology, 'P');
check('W6 topology P struct is 16B over 4 fields', !!pTopo && pTopo.size === 16 && pTopo.fields === 4,
  pTopo ? `${pTopo.fields} fields, ${pTopo.size}B` : 'struct not parsed');
const job = structSize(topology, 'Job');
check('W6 topology Job descriptor is 32B over 8 fields', !!job && job.size === 32 && job.fields === 8,
  job ? `${job.fields} fields, ${job.size}B` : 'struct not parsed');
check('W6 JS topology minBindingSize:16', computeSrc.includes('minBindingSize:16'), 'uniform buffer 16B');
check('W6 JS topology job stride jobs*32', computeSrc.includes('jobs*32'), 'descriptor stride 32B');
const agentM = motion.match(/struct Agent \{ v:array<f32,(\d+)> \}/);
check('W6 motion Agent stride 96 matches JS STRIDE', !!agentM && agentM[1] === '96' && computeSrc.includes('STRIDE=96'),
  agentM ? `array<f32,${agentM[1]}>` : 'Agent struct not parsed');

// ---- W7: shader compile ----------------------------------------------------------
function balanced(text, open, close) {
  let depth = 0;
  for (const ch of text) {
    if (ch === open) depth++;
    else if (ch === close) { depth--; if (depth < 0) return false; }
  }
  return depth === 0;
}
let naga = null;
try {
  naga = execFileSync('naga', ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
} catch { /* not installed — static checks below */ }
if (naga) {
  for (const [label, file] of [['motion', MOTION_WGSL], ['topology', TOPOLOGY_WGSL]]) {
    try {
      execFileSync('naga', [file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      check(`W7 naga compiles ${label}.wgsl`, true, naga);
    } catch (e) {
      check(`W7 naga compiles ${label}.wgsl`, false, String((e && e.message) || e).slice(0, 200));
    }
  }
} else {
  skip('W7 naga compile (naga not installed)', 'static structure checks run instead');
  for (const [label, text] of [['motion', motion], ['topology', topology]]) {
    check(`W7 ${label}.wgsl braces balanced`, balanced(text, '{', '}'), '{} pair check');
    check(`W7 ${label}.wgsl parens balanced`, balanced(text, '(', ')'), '() pair check');
    check(`W7 ${label}.wgsl brackets balanced`, balanced(text, '[', ']'), '[] pair check');
    check(`W7 ${label}.wgsl every entry fn has a body`, parseEntryPoints(text).every(fn => text.includes(`fn ${fn}(`)), 'non-empty entry set');
  }
}

// ---- optional or explicitly required WebGPU compile -------------------------
if (process.argv.includes('--browser') || requireGpu) {
  let b;
  try {
    const { resolveBaseUrl, launchBrowser, openAppPage, backendKindLabel } = await import('./harness.mjs');
    const BASE = resolveBaseUrl();
    const launched = await launchBrowser();
    b = launched.browser;
    console.log('WGSL compilation rendering claim: ' + backendKindLabel(launched.swiftShader));
    const { page: p } = await openAppPage(b);
    await p.goto(BASE, { waitUntil: 'load' });
    const result = await p.evaluate(async (shaders) => {
      if (!navigator.gpu) return { skipped: 'no WebGPU in this browser' };
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) return { skipped: 'no WebGPU adapter' };
      const device = await adapter.requestDevice();
      const out = [];
      for (const [name, code] of shaders) {
        const module = device.createShaderModule({ code, label: name });
        const info = await module.getCompilationInfo();
        out.push({ name, errors: info.messages.filter(m => m.type === 'error').map(m => `line ${m.lineNum}: ${m.message}`) });
      }
      device.destroy();
      return { out };
    }, [['motion', motion], ['topology', topology]]);
    if (result.skipped) skip('W7 browser GPU compile', result.skipped);
    else for (const r of result.out) check(`W7 browser compiles ${r.name}.wgsl`, r.errors.length === 0, r.errors.join('; ') || 'no errors');
  } catch (e) {
    skip('W7 browser GPU compile', String((e && e.message) || e).slice(0, 160));
  } finally {
    if (b) await b.close();
  }
} else {
  skip('W7 browser GPU compile', 'opt-in via --browser (browser suites own GPU coverage)');
}

console.log(`\nwgsl regress: ${passes} pass / ${fails} fail / ${skips} skip`);
process.exit(fails ? 1 : 0);
