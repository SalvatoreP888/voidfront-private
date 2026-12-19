import fs from 'node:fs';
import assert from 'node:assert/strict';
import {profiles, profileSteps, manualSuites} from './test-manifest.mjs';

const files = fs.readdirSync('tools')
  .filter(name => /^regress_.*\.(mjs|cjs)$/.test(name))
  .map(name => `tools/${name}`);
const wired = new Set();
for (const profile of Object.keys(profiles)) {
  for (const step of profileSteps(profile)) {
    for (const arg of step.args || []) {
      if (typeof arg === 'string' && /(?:^|\/)tools\/regress_.*\.(mjs|cjs)$/.test(arg)) wired.add(arg);
    }
  }
}
const manual = Object.keys(manualSuites);
for (const [file, reason] of Object.entries(manualSuites)) {
  assert.ok(typeof reason === 'string' && reason.trim().length > 8, `manualSuites needs a reason: ${file}`);
  assert.ok(!wired.has(file), `suite is both wired and manual: ${file}`);
}
const missing = files.filter(file => !wired.has(file) && !manual.includes(file));
assert.deepEqual(missing, [], `unclassified regress suites: ${missing.join(', ')}`);
const stale = [...wired, ...manual].filter(file => !files.includes(file) && file.startsWith('tools/regress_'));
assert.deepEqual(stale.filter(file => manual.includes(file)), [], 'manualSuites lists a missing file');
console.log(`PASS regress registry: ${files.length} suites (${files.length - manual.length} wired, ${manual.length} manual)`);
