import fs from 'node:fs';
import assert from 'node:assert/strict';
const html = fs.readFileSync('modular/index.html', 'utf8');
const match = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html);
assert.ok(match, 'index.html ships a CSP meta tag');
const policy = match[1];
for (const directive of [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
]) assert.ok(policy.includes(directive), 'missing CSP directive: ' + directive);
assert.ok(!/script-src[^;]*unsafe-inline/.test(policy), 'script-src must not allow inline scripts');
// 'unsafe-eval' is deliberately kept ONLY so the opt-in, field-name-validated
// schema view-program compiler (?view=schema-v1) keeps working in browsers.
const metaAt = html.indexOf(match[0]);
assert.ok(metaAt < html.indexOf('<link rel="stylesheet"'), 'CSP meta precedes stylesheets');
assert.ok(metaAt < html.indexOf('<script src='), 'CSP meta precedes scripts');
assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?\S[\s\S]*?<\/script>/i.test(html), 'no inline script bodies');
assert.ok(!/\son[a-z]+\s*=\s*["']/i.test(html), 'no inline event handler attributes');
const baseCss = fs.readFileSync('modular/css/01-voidfront.css', 'utf8');
assert.ok(/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(baseCss), 'global reduced-motion rule present');
console.log('PASS security posture: CSP meta, no inline scripts/handlers, global reduced motion');
