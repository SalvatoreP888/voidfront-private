// regress_physics_parity.mjs — VF-070 physics insurance: guard the numbers and
// predicates that exist twice, once in host JS and once in WGSL, against silent
// drift.
//
// Why this exists. The simulation keeps a CPU oracle and GPU kernels that must agree
// on the same physics: the same contact predicate, the same acceleration blend, the
// same route-repair geometry. Nothing in the build ties those two copies together,
// so a one-sided edit changes the GPU path only and shows up much later as a parity
// mismatch nobody can bisect. This tool reads both sources, extracts each shared
// literal with an anchored regex, and fails when a pair that must be equal stops
// being equal — or when an anchor disappears entirely (a rotted anchor is a failure,
// not a skip).
//
// Two categories:
//   equal     — the literal must be numerically identical in both sources.
//   divergent — a REAL, measured disagreement that is currently unresolved. The tool
//               asserts the divergence still exists (so fixing it flips the entry and
//               forces a spec update) and prints the evidence. Known divergences do
//               not fail the default run; they need an owner decision, exactly like a
//               behavior-changing physics flag would.
//
// Run: node tools/regress_physics_parity.mjs [--strict]
//   default: exit nonzero only on a broken equality or a rotted anchor
//   --strict: exit nonzero while ANY known divergence remains
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const STRICT = process.argv.slice(2).includes('--strict');

const SRC = {
  main: 'modular/js/03-main.js',
  compute: 'modular/js/01-compute.js',
  motion: 'modular/js/shaders/motion.wgsl',
};
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const cache = new Map();
const text = (rel) => {
  if (!cache.has(rel)) cache.set(rel, read(rel));
  return cache.get(rel);
};

// Locate every match of `re` in `rel` with its line number (evidence, not guesswork).
function find(rel, re) {
  const src = text(rel);
  const out = [];
  const flags = re.flags.includes('g') ? re.flags : re.flags + 'g';
  const rx = new RegExp(re.source, flags);
  let m;
  while ((m = rx.exec(src)) !== null) {
    const line = src.slice(0, m.index).split('\n').length;
    out.push({ value: m[1] !== undefined ? m[1] : m[0], line, at: rel + ':' + line, full: m[0] });
    if (m.index === rx.lastIndex) rx.lastIndex++;
  }
  return out;
}
// Compare the number SEQUENCE of the two extracted expressions (see the loop below).

// ---- The parity table ---------------------------------------------------------
// `js`/`wgsl` are extraction specs: {file, re} where group 1 (or the whole match) is
// the shared literal. `min` guards against an anchor silently matching nothing.
const PARITY = [
  {
    id: 'contact_separation_slop', desc: 'ship↔ship contact triggers at r_a + r_b + SLOP',
    js: { file: SRC.main, re: /min=a\.r\+b\.r\+([0-9.]+)/g },
    wgsl: { file: SRC.motion, re: /let minimum=s\.v\[4\]\+o\.v\[4\]\+([0-9.]+)/g },
    jsMin: 2, wgslMin: 1,
  },
  {
    id: 'contact_push_coefficient', desc: 'positional push-apart is (overlap) x COEFF',
    js: { file: SRC.main, re: /push=\(min-len\)\*\.?([0-9]+)/g },
    wgsl: { file: SRC.motion, re: /shift-=normal\*\(minimum-lengthD\)\*0?\.([0-9]+)\*weight/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'contact_inverse_mass_structure_blend', desc: 'inverse mass weights structure: 1/(mass*(A+B*structure))',
    js: { file: SRC.main, re: /wa=1\/\(a\.d\.mass\*\(\.?([0-9]+)\+\.?([0-9]+)\*a\.structure\)\)/g },
    wgsl: { file: SRC.motion, re: /let wa=1\.0\/\(max\(0\.001,s\.v\[5\]\)\*\(([0-9.]+)\+([0-9.]+)\*s\.v\[11\]\)\)/g },
    extract: (hits) => hits.map((h) => h.full.match(/[0-9.]+\+\.?[0-9]+\*a\.structure|[0-9.]+\+[0-9.]+\*s\.v\[11\]/)[0]),
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'contact_degenerate_overlap_threshold', desc: 'exact-overlap fallback triggers below LEN_EPS',
    js: { file: SRC.main, re: /if\(len<([0-9e-]+)\)\{dx=Math\.cos/g },
    wgsl: { file: SRC.motion, re: /if\(lengthD<([0-9e-]+)\)\{let lo=min/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'contact_approach_velocity_gate', desc: 'impulse only applies while closing (v_n < 0)',
    js: { file: SRC.main, re: /if\(vel<([0-9.]+)\)\{const j=-vel\/sum/g },
    wgsl: { file: SRC.motion, re: /if\(vn<([0-9.]+)\)\{impulse\+=/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'segcircle_entry_tolerance', desc: 'swept segment/circle accepts t down to -TOL',
    js: { file: SRC.main, re: /function segCircle[\s\S]{0,400}?t>=(-[0-9e-]+)&&t<=1/g },
    wgsl: { file: SRC.motion, re: /if\(t>=(-[0-9e-]+)&&t<=1\.0\)\{return max\(0\.0,t\);/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'route_abort_radius', desc: 'a committed route is dropped past r + RADIUS',
    js: { file: SRC.main, re: /s\.routeUntil>sim&&Math\.hypot\(s\.x-s\.route\.x,s\.y-s\.route\.y\)>s\.r\+([0-9.]+)/g },
    wgsl: { file: SRC.motion, re: /distance\(pos,vec2<f32>\(s\.v\[28],s\.v\[29]\)\)>s\.v\[4]\+([0-9.]+)/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'route_repair_clamp_margin', desc: 'route-repair waypoint stays r + MARGIN inside the arena',
    js: { file: SRC.main, re: /px=clamp\(a\.x\+Math\.cos\(angle\)\*R,s\.r\+([0-9.]+),/g },
    wgsl: { file: SRC.motion, re: /let q=clamp\(o\.xy\+vec2<f32>\(cos\(angle\),sin\(angle\)\)\*R,vec2<f32>\(s\.v\[4]\+([0-9.]+)\)/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'route_repair_ttl', desc: 'a repaired route is held for TTL simulated seconds',
    js: { file: SRC.main, re: /s\.routeUntil=sim\+([0-9.]+)/g },
    wgsl: { file: SRC.motion, re: /s\.v\[27]=p\.time\+([0-9.]+)/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'rock_avoid_query_radius', desc: 'rock avoidance queries r + RADIUS of statics',
    js: { file: SRC.main, re: /rg\.near\(s\.x,s\.y,s\.r\+([0-9.]+),scratch2\)/g },
    wgsl: { file: SRC.motion, re: /let query=s\.v\[4]\+([0-9.]+)/g },
    jsMin: 1, wgslMin: 1,
  },
  {
    id: 'acceleration_engine_blend', desc: 'thrust authority blends A + B*engine',
    js: { file: SRC.main, re: /flightAcceleration\(s\)\*\(\.?([0-9]+)\+\.?([0-9]+)\*(?:s\.systems\.)?engine\)/g },
    wgsl: { file: SRC.motion, re: /s\.v\[8]\*\(([0-9.]+)\+([0-9.]+)\*s\.v\[10]\)/g },
    extract: (hits, side) => hits.map((h) => (side === 'js'
      ? h.full.match(/\(\.?0?\.?[0-9]+\+\.?[0-9]+\*(?:s\.systems\.)?engine\)/)[0]
      : h.full.match(/\(0?\.[0-9]+\+0?\.[0-9]+\*s\.v\[10]\)/)[0])),
    jsMin: 2, wgslMin: 2,
  },
  {
    id: 'flame_meter_range', desc: 'the flame meter is clamped to [LO, HI]',
    js: { file: SRC.main, re: /s\.flame=clamp\([\s\S]{0,60}?\|\|1\),\.?([0-9]+),([0-9.]+)\)/g },
    wgsl: { file: SRC.motion, re: /clamp\(length\(acceleration\)\/max\(1e-8,limit\),0?\.([0-9]+),([0-9.]+)\)/g },
    extract: (hits) => hits.map((h) => h.full.match(/\.?[0-9]+,[0-9.]+\)$/) ? h.full.match(/\.?[0-9]+,[0-9.]+\)$/)[0] : h.full),
    jsMin: 2, wgslMin: 1,
  },
  // NOTE: the fixed timestep is NOT in this table on purpose. DT is declared once in
  // modular/js/01-compute.js (`const STRIDE=96,DT=1/60;`) and handed to the kernels as
  // a uniform, so there is a single source of truth and nothing to drift. A WGSL entry
  // for it would be vacuous. Same for anything else passed as a uniform.
];

// Entries that are NOT equal today. Each one is a real, located disagreement plus the
// consequence, so it can be decided rather than rediscovered. The tool asserts the
// disagreement still exists; when someone fixes it the entry flips to
// 'resolved' and the spec has to be updated (moved into PARITY).
const DIVERGENT = [
  {
    id: 'contact_inverse_mass_floor', severity: 'correctness',
    desc: 'WGSL floors actor mass, host JS does not',
    js: { file: SRC.main, re: /wa=1\/\(a\.d\.mass\*\(/g }, jsShouldMatch: false, anchor: /max\(\s*0\.001\s*,\s*a\.d\.mass/,
    wgsl: { file: SRC.motion, re: /let wa=1\.0\/\(max\(0\.001,s\.v\[5\]\)/g },
    consequence: 'a contact involving a mass-0 or near-0 actor gives wa=Infinity in JS, so '
      + 'wa/sum is Infinity/Infinity = NaN and moveSafe is called with NaN; the kernel '
      + 'clamps the same actor to mass 0.001 and stays finite. CPU and GPU therefore '
      + 'disagree exactly where the CPU can produce NaN positions.',
  },
  {
    id: 'contact_degenerate_direction', severity: 'correctness',
    desc: 'exact-overlap push direction differs',
    js: { file: SRC.main, re: /dx=Math\.cos\(a\.id\*([0-9.]+)\);dy=Math\.sin\(a\.id\*([0-9.]+)\)/g },
    wgsl: { file: SRC.motion, re: /let lo=min\(s\.v\[18],o\.v\[18]\);let sign=select\(-1\.0,1\.0,[^)]+\);d=vec2<f32>\(cos\(lo\*([0-9.]+)\),sin\(lo\*([0-9.]+)\)\)\*sign/g },
    consequence: 'for a perfectly overlapping pair the host pushes along angle(a.id*k) while '
      + 'the kernel pushes along angle(min(id)*k) with a team-selected sign, so the same '
      + 'degenerate pair separates in different directions on the two paths.',
  },
  {
    id: 'flame_zero_acceleration_guard', severity: 'cosmetic',
    desc: 'flame meter divides by (max||1) in JS and max(1e-8,limit) in WGSL',
    js: { file: SRC.main, re: /s\.flame=clamp\([\s\S]{0,60}?\(max\|\|1\)/g },
    wgsl: { file: SRC.motion, re: /clamp\(length\(acceleration\)\/max\(1e-8,limit\)/g },
    consequence: 'when the acceleration limit is exactly 0 the host reports a small flame '
      + 'while the kernel saturates it to 1. Visual only (flame drives the exhaust draw), '
      + 'no gameplay state, so it is listed for completeness.',
  },
  {
    id: 'contact_iteration_order', severity: 'inherent',
    desc: 'host resolves contacts sequentially, the kernel resolves them simultaneously',
    js: { file: SRC.main, re: /const nx=dx\/len,ny=dy\/len,wa=1\/\(a\.d\.mass/g },
    wgsl: { file: SRC.motion, re: /let o=src\[m\]/g },
    consequence: 'resolveShipContact mutates both actors immediately (Gauss-Seidel), while '
      + 'the kernel reads every neighbour from the source buffer (Jacobi). This is inherent '
      + 'to a parallel resolve and is NOT fixable by keeping constants in sync; it is here '
      + 'so the difference is documented rather than argued about later.',
  },
];

let failed = 0, warned = 0, checked = 0;
const report = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ' — ' + detail : ''}`);
};

console.log('JS <-> WGSL physics parity — ' + Object.values(SRC).join(', '));
console.log(STRICT ? 'mode: --strict (known divergences fail the run)' : 'mode: default (known divergences warn, do not fail)');
console.log('');

for (const e of PARITY) {
  const jsHits = find(e.js.file, e.js.re);
  const wgslHits = find(e.wgsl.file, e.wgsl.re);
  const jsVals = e.extract ? e.extract(jsHits, 'js') : jsHits.map((h) => h.value);
  const wgslVals = e.extract ? e.extract(wgslHits, 'wgsl') : wgslHits.map((h) => h.value);
  const jsOk = jsHits.length >= (e.jsMin ?? 1);
  const wgslOk = wgslHits.length >= (e.wgslMin ?? 1) || e.optionalWgsl === true;
  if (!jsOk) { report(false, e.id + ' anchor present in ' + path.basename(e.js.file), 'no match for ' + e.js.re + ' (anchor rotted?)'); continue; }
  if (!wgslOk) { report(false, e.id + ' anchor present in ' + path.basename(e.wgsl.file), 'no match for ' + e.wgsl.re + ' (anchor rotted?)'); continue; }
  const uniq = (xs) => [...new Set(xs)];
  const jv = uniq(jsVals.map(String)), wv = uniq(wgslVals.map(String));
  // Compare the NUMBER SEQUENCE of every occurrence on BOTH sides and require a single
  // unique sequence: `1` and `1.0` are the same constant, `(.18+.82*s.systems.engine)`
  // and `(.18+.82*engine)` are the same blend against different field spellings, and
  // WGSL struct indices (s.v[11]) are stripped so they cannot masquerade as constants.
  const nums = (s) => String(s)
    .replace(/[A-Za-z_][\w$]*(?:\.[\w$]+)*(?:\[\d+\])?/g, '')
    .match(/(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) || [];
  const forms = [...jsVals, ...wgslVals].map((v) => nums(v).map(Number));
  const uniqueForms = [...new Set(forms.map((f) => f.join('/')))];
  const agree = uniqueForms.length === 1;
  checked++;
  report(agree, e.id + ' equal on both sides', agree
    ? 'js=' + jv.join('/') + ' (' + jsHits.length + ' sites, first ' + jsHits[0].line + ') wgsl=' + wv.join('/') + ' (first ' + (wgslHits[0] ? wgslHits[0].line : 'n/a') + ') — ' + e.desc
    : 'constants=' + uniqueForms.join(' vs ') + ' | js=' + jv.join(' | ') + ' @' + jsHits.map((h) => h.line).join(',')
      + ' | wgsl=' + wv.join(' | ') + (wgslHits[0] ? ' @' + wgslHits.map((h) => h.line).join(',') : '') + ' — ' + e.desc);
}

console.log('');
console.log('--- known divergences (owner decision needed, never silently fixed) ---');
for (const d of DIVERGENT) {
  const jsHits = find(d.js.file, d.js.re);
  const wgslHits = find(d.wgsl.file, d.wgsl.re);
  const stillDivergent = jsHits.length > 0 && wgslHits.length > 0;
  const fixedNow = d.jsShouldMatch === false && d.anchor && find(d.js.file, d.anchor).length > 0;
  if (fixedNow) {
    failed++;
    console.log('FAIL ' + d.id + ' — host JS now appears to match the kernel; this entry is stale, move it into PARITY');
    continue;
  }
  if (!stillDivergent) {
    failed++;
    console.log('FAIL ' + d.id + ' — divergence anchors rotted (js=' + jsHits.length + ' wgsl=' + wgslHits.length + '); re-measure before editing this spec');
    continue;
  }
  warned++;
  console.log('DIVERGENT [' + d.severity + '] ' + d.id + ' — ' + d.desc);
  console.log('          js:   ' + jsHits[0].at + '  ' + jsHits[0].full.slice(0, 96));
  console.log('          wgsl: ' + wgslHits[0].at + '  ' + wgslHits[0].full.slice(0, 96));
  console.log('          effect: ' + d.consequence);
}

console.log('');
console.log(`parity: ${checked} shared quantities checked, ${failed} fail, ${warned} known divergence(s)${STRICT ? ' (strict: counted as failures)' : ''}`);
if (STRICT && warned) failed += warned;
process.exit(failed ? 1 : 0);
