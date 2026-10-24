// embed_wgsl.mjs — VF-012 WGSL source-of-truth build step.
//
// Canonical sources: modular/js/shaders/motion.wgsl + topology.wgsl +
// impact.wgsl (verbatim WGSL, UTF-8, LF, trailing newline). Runtime source: the
// MOTION / TOPOLOGY / IMPACT double-quoted literals in
// modular/js/01-compute.js (which only ever use the escapes \\n, \\uXXXX, plus
// \\" / \\\\ when needed).
//
//   node tools/embed_wgsl.mjs --check   # verify decoded literals == .wgsl files (exit 0/1)
//   node tools/embed_wgsl.mjs --write   # regenerate the const lines from .wgsl
//                                      # (rewrites ONLY on decoded-content drift)
//
// --write re-escapes canonically (\\n, \\", \\\\, \\uXXXX for non-ASCII /
// control chars) and replaces exactly the `const NAME="...";` lines, so a
// no-drift tree is left byte-identical. tools/regress_wgsl.mjs calls --check
// logic via import; the .wgsl sources reach the single-file build through
// 01-compute.js, whose hash the build manifest already records.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPUTE = path.join(ROOT, 'modular', 'js', '01-compute.js');
const SHADERS = {
  MOTION: path.join(ROOT, 'modular', 'js', 'shaders', 'motion.wgsl'),
  TOPOLOGY: path.join(ROOT, 'modular', 'js', 'shaders', 'topology.wgsl'),
  // VF-023 Step 5 impacts kernel. Embedded like the two above so the
  // single-file build is self-contained; drift is gated by regress_wgsl W2.
  IMPACT: path.join(ROOT, 'modular', 'js', 'shaders', 'impact.wgsl'),
};

const LITERAL_RE = name => new RegExp(`const ${name}="((?:[^"\\\\]|\\\\.)*)";`);
export function decodeJsLiteral(body) {
  return body.replace(/\\(u[0-9a-fA-F]{4}|u\{[0-9a-fA-F]+\}|x[0-9a-fA-F]{2}|.)/gs, (m, c) => {
    if (c === undefined) throw new Error('unsupported JS escape: ' + JSON.stringify(m));
    if (c === 'n') return '\n';
    if (c === 'r') return '\r';
    if (c === 't') return '\t';
    if (c === 'b') return '\b';
    if (c === 'f') return '\f';
    if (c === 'v') return '\v';
    if (c === '0') return '\0';
    if (c === '"') return '"';
    if (c === "'") return "'";
    if (c === '\\') return '\\';
    if (c === '\n') return ''; // line continuation (not emitted here; accept)
    if (c.startsWith('u{')) return String.fromCodePoint(parseInt(c.slice(2, -1), 16));
    if (c.startsWith('u')) return String.fromCharCode(parseInt(c.slice(1), 16));
    if (c.startsWith('x')) return String.fromCharCode(parseInt(c.slice(1), 16));
    throw new Error('unsupported JS escape: ' + JSON.stringify(m));
  });
}

// Canonical re-escape: printable ASCII stays raw; " and \ are escaped;
// LF -> \n; other control chars -> \r \t \uXXXX; non-ASCII -> \uXXXX
// (with surrogate pairs for astral planes). Decoding the result reproduces
// the input exactly.
export function encodeJsLiteral(src) {
  let out = '';
  for (const ch of src) {
    const cp = ch.codePointAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (cp < 0x20 || cp === 0x7f) out += '\\u' + cp.toString(16).padStart(4, '0');
    else if (cp < 0x80) out += ch;
    else if (cp > 0xffff) {
      const v = cp - 0x10000;
      out += '\\u' + (0xd800 + (v >> 10)).toString(16).padStart(4, '0');
      out += '\\u' + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, '0');
    } else out += '\\u' + cp.toString(16).padStart(4, '0');
  }
  return out;
}

export function readEmbedded() {
  const src = fs.readFileSync(COMPUTE, 'utf8');
  const found = {};
  for (const name of Object.keys(SHADERS)) {
    const m = src.match(LITERAL_RE(name));
    if (!m) throw new Error(`const ${name}="..."; not found in modular/js/01-compute.js`);
    found[name] = decodeJsLiteral(m[1]);
  }
  return found;
}

export function readFiles() {
  const found = {};
  for (const [name, file] of Object.entries(SHADERS)) {
    if (!fs.existsSync(file)) throw new Error('missing shader source: ' + path.relative(ROOT, file));
    found[name] = fs.readFileSync(file, 'utf8');
  }
  return found;
}

// Returns [{name, ok, embeddedLen, fileLen, detail}].
export function check() {
  const embedded = readEmbedded();
  const files = readFiles();
  return Object.keys(SHADERS).map(name => {
    const a = embedded[name], b = files[name];
    const ok = a === b;
    return {
      name, ok, embeddedLen: a.length, fileLen: b.length,
      detail: ok ? `${a.length} chars identical`
        : `MISMATCH embedded=${a.length} file=${b.length} — run: node tools/embed_wgsl.mjs --write`,
    };
  });
}

function write() {
  const results = check();
  if (results.every(r => r.ok)) {
    console.log('embed_wgsl: embedded literals already match shaders/*.wgsl (no change)');
    return true;
  }
  let src = fs.readFileSync(COMPUTE, 'utf8');
  const files = readFiles();
  for (const { name, ok } of results) {
    if (ok) continue;
    const re = LITERAL_RE(name);
    if (!re.test(src)) throw new Error(`const ${name} line vanished during rewrite`);
    // Function replacement: the encoded WGSL may contain '$' sequences, which
    // String.replace would otherwise interpret as substitution patterns.
    src = src.replace(re, () => `const ${name}="${encodeJsLiteral(files[name])}";`);
    console.log(`embed_wgsl: regenerated const ${name} from shaders/${path.basename(SHADERS[name])}`);
  }
  fs.writeFileSync(COMPUTE, src);
  const again = check();
  if (!again.every(r => r.ok)) throw new Error('rewrite did not converge; inspect the embedded const shader lines');
  console.log('embed_wgsl: rewrite converged; decoded strings now match');
  return true;
}

const cli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (cli) {
  const mode = process.argv[2] || '--check';
  try {
    if (mode === '--check') {
      let ok = true;
      for (const r of check()) {
        console.log(`${r.ok ? 'PASS' : 'FAIL'} embedded ${r.name} — ${r.detail}`);
        ok &&= r.ok;
      }
      process.exit(ok ? 0 : 1);
    } else if (mode === '--write') {
      write();
    } else {
      console.error('usage: node tools/embed_wgsl.mjs [--check|--write]');
      process.exit(2);
    }
  } catch (e) {
    console.error('embed_wgsl: ' + (e && e.message || e));
    process.exit(1);
  }
}
