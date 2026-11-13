import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {profiles, profileSteps, requiredReferences, references} from './test-manifest.mjs';
import {childSettings, stepEvidenceDirectory, checkPrerequisites, PrerequisiteError, resolveChrome, runChild} from './run_tests.mjs';

for (const profile of Object.keys(profiles)) {
  const selected = profileSteps(profile);
  assert.ok(selected.length > 0); assert.equal(new Set(selected.map(step => step.id)).size, selected.length);
  for (const reference of requiredReferences(selected)) assert.match(references[reference], /^[a-f0-9]{40}$/);
}
assert.throws(() => profileSteps('invalid'), /Unknown profile/);
assert.throws(() => profileSteps('core', {requireGpu:true}), /needs a browser profile/);
assert.equal(profileSteps('smoke', {requireGpu:true})[0].id, 'gpu-capability');
assert.throws(() => resolveChrome({CHROME_BIN:'/missing/chrome'}), PrerequisiteError);
assert.throws(() => checkPrerequisites([{args:['missing-regression.cjs'], env:{}}]), /Required suite is missing/);
const settings = childSettings({id:'fixture', browser:true, app:'standalone', env:{VF_BASELINE_URL:'$vf048?test=1'}, reports:['VF_SHIPYARD_REPORT']},
  {urls:{standalone:'http://127.0.0.1:1234/', vf048:'http://127.0.0.1:1235/'}, directory:'/tmp/evidence', chrome:'/chrome',
    env:{VF_DOCTRINE_OFF:'1', VF_REQUIRE_GPU:'1', PATH:'/test-path'}});
assert.equal(settings.env.VF_DOCTRINE_OFF, undefined);
assert.equal(settings.env.PATH, '/test-path'); assert.equal(settings.env.VF_REQUIRE_GPU, '1');
assert.equal(settings.env.CHROME_BIN, '/chrome'); assert.equal(settings.env.VF_BASE_URL, 'http://127.0.0.1:1234/');
assert.equal(settings.env.VF_BASELINE_URL, 'http://127.0.0.1:1235/?test=1');
assert.equal(settings.env.VF_SHIPYARD_REPORT, path.join('/tmp/evidence','fixture-vf_shipyard_report.json'));
assert.equal(settings.env.VF_EVIDENCE_NAME, 'fixture.json');
const runner = fileURLToPath(new URL('./run_tests.mjs', import.meta.url));
const invalid = spawnSync(process.execPath, [runner, 'invalid'], {encoding:'utf8'});
assert.equal(invalid.status, 2); assert.match(invalid.stderr, /configuration error/);
const missingChrome = spawnSync(process.execPath, [runner, 'smoke'], {encoding:'utf8', env:{...process.env, CHROME_BIN:'/missing/chrome'}});
assert.equal(missingChrome.status, 2); assert.match(missingChrome.stderr, /prerequisite error.*CHROME_BIN/);
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-runner-'));
try {
  // Two actual children use the same fixed report basename. Both variant
  // reports must survive, even outside the engine profile.
  for (const id of ['variant-a','variant-b']) {
    const step={id,browser:false,env:{VF_VARIANT:id},reports:[]},output=stepEvidenceDirectory(directory,step);
    fs.mkdirSync(output,{recursive:true});
    const child=childSettings(step,{urls:{},directory:output,env:process.env});
    const outcome=await runChild(process.execPath,['-e',"require('node:fs').writeFileSync(require('node:path').join(process.env.VF_EVIDENCE_DIR,'result.json'),JSON.stringify({id:process.env.VF_VARIANT}))"],child.env,path.join(directory,id+'.log'));
    assert.equal(outcome.code,0);
  }
  for(const id of ['variant-a','variant-b'])assert.equal(JSON.parse(fs.readFileSync(path.join(directory,id,'result.json'),'utf8')).id,id);
  const good = await runChild(process.execPath, ['-e', 'process.exit(0)'], process.env, path.join(directory,'good.log'));
  assert.equal(good.code, 0); assert.equal(good.spawnError, null);
  const bad = await runChild(process.execPath, ['-e', 'process.exit(7)'], process.env, path.join(directory,'bad.log'));
  assert.equal(bad.code, 7); assert.equal(bad.spawnError, null);
  assert.ok(fs.existsSync(path.join(directory,'good.log')) && fs.existsSync(path.join(directory,'bad.log')));
  fs.writeFileSync(path.join(directory,'prior.log'), 'prior evidence\n');
  let launched = false;
  const existing = await runChild(process.execPath, ['-e', 'process.exit(0)'], process.env,
    path.join(directory,'prior.log'), () => {launched = true;});
  assert.equal(launched, false);
  assert.equal(existing.code, null); assert.match(existing.logError, /EEXIST/);
  assert.equal(fs.readFileSync(path.join(directory,'prior.log'), 'utf8'), 'prior evidence\n');
  const absent = await runChild(process.execPath, ['-e', 'process.exit(0)'], process.env,
    path.join(directory,'missing','suite.log'), () => {launched = true;});
  assert.equal(launched, false);
  assert.equal(absent.code, null); assert.match(absent.logError, /ENOENT/);
  const missingExecutable = await runChild(path.join(directory,'missing-executable'), [], process.env,
    path.join(directory,'spawn-error.log'));
  assert.notEqual(missingExecutable.code, 0); assert.match(missingExecutable.spawnError, /ENOENT/);
} finally {fs.rmSync(directory, {recursive:true, force:true});}
console.log('PASS profile inventory, pinned refs, strict GPU scope, prerequisites, child exits, log failures and isolated settings');
