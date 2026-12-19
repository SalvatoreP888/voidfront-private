// Portable sequential entrypoint. No shell interpolation and no GPU claim from
// software flags. Reference archives and evidence stay under ignored _scratch/.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn, spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import crypto from 'node:crypto';
import {createStaticServer} from './serve.mjs';
import {profiles, defaults, references, evidenceRoot, profileSteps, requiredReferences} from './test-manifest.mjs';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
export class PrerequisiteError extends Error {}
export function resolveChrome(env = process.env) {
  if (env.CHROME_BIN) {
    if (!fs.existsSync(env.CHROME_BIN)) throw new PrerequisiteError(`CHROME_BIN executable not found: ${env.CHROME_BIN}`);
    return env.CHROME_BIN;
  }
  const candidates = ['/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome',
    'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'];
  const found = candidates.find(candidate => fs.existsSync(candidate));
  if (!found) throw new PrerequisiteError('Chrome/Chromium is required; set CHROME_BIN to its executable.');
  return found;
}
function checked(executable, args, cwd = ROOT) {
  const result = spawnSync(executable, args, {cwd, encoding:'utf8', windowsHide:true});
  if (result.error || result.status !== 0) throw new PrerequisiteError(`${executable} ${args.join(' ')}: ${result.error?.message || result.stderr?.trim() || `exit ${result.status}`}`);
  return result.stdout.trim();
}
// cargo installs into ~/.cargo/bin (or $CARGO_HOME/bin), which a service shell
// does not always carry on PATH. Probing candidates is cheaper than shipping a
// half-run workflow.
function resolveCargo(env, root) {
  const exe = process.platform === 'win32' ? 'cargo.exe' : 'cargo';
  const candidates = [env.CARGO, env.CARGO_HOME && path.join(env.CARGO_HOME, 'bin', exe),
    path.join(os.homedir(), '.cargo', 'bin', exe), 'cargo'].filter(Boolean);
  for (const candidate of candidates) {
    try { return {cargo: candidate, version: checked(candidate, ['--version'], root)}; } catch {}
  }
  throw new PrerequisiteError('cargo is required to build the Rust kernels; install Rust before the rust-kernel-build step.');
}
export function checkPrerequisites(selected, {env = process.env, root = ROOT} = {}) {
  const python = env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3');
  for (const step of selected) {
    if (!fs.existsSync(path.join(root, step.args[0]))) throw new PrerequisiteError(`Required suite is missing: ${step.args[0]}`);
  }
  if (selected.some(step => step.executable === 'python')) checked(python, ['--version'], root);
  const usedReferences = requiredReferences(selected);
  if (usedReferences.length) {
    checked('git', ['--version'], root); checked('tar', ['--version'], root);
    for (const name of usedReferences) {
      try {checked('git', ['cat-file','-e',`${references[name]}:modular/index.html`], root);}
      catch {throw new PrerequisiteError(`Frozen ${name} commit ${references[name]} is missing. Fetch repository history before the compatibility/release workflow.`);}
    }
  }
  let chrome = null;
  if (selected.some(step => step.browser || step.id === 'harness')) {
    try {require.resolve('puppeteer-core');} catch {throw new PrerequisiteError('Browser harness is missing; run npm ci --prefix tools from the repository root.');}
  }
  if (selected.some(step => step.browser)) chrome = resolveChrome(env);
  if (selected.some(step => step.id === 'rust-kernel-build')) {
    resolveCargo(env, root);
    // A cargo-only install has no rustup to ask; then the build itself is the
    // place where a missing wasm32 target is reported.
    let installed = '';
    try { installed = checked('rustup', ['target','list','--installed'], root); } catch {}
    if (installed && !installed.split(/\r?\n/).map(line => line.trim()).includes('wasm32-unknown-unknown'))
      throw new PrerequisiteError('The wasm32-unknown-unknown target is missing; run rustup target add wasm32-unknown-unknown.');
  }
  if (selected.some(step => step.id === 'rust-kernels' || step.id === 'contact_packets')) {
    try {require.resolve('assemblyscript/bin/asc.js');} catch {throw new PrerequisiteError('Pinned AssemblyScript compiler is missing; run npm ci --prefix tools.');}
  }
  return {python, chrome, usedReferences};
}

/** Fixed-name reports/images belong to one test variant in every profile. */
export function stepEvidenceDirectory(directory, step) { return path.join(directory, step.id); }

export function childSettings(step, {urls, directory, chrome, env = process.env}) {
  const inherited = {...env};
  // Suites get the declared settings, rather than accidental flags inherited
  // from a previous comparison. Credentials and platform environment survive.
  for (const name of Object.keys(inherited)) if (name.startsWith('VF_')) delete inherited[name];
  const settings = {...defaults, ...step.env, VF_REQUIRE_GPU:env.VF_REQUIRE_GPU === '1' ? '1' : '0',
    VF_EVIDENCE_DIR:directory, VF_EVIDENCE_NAME:`${step.id}.json`};
  for (const [name, value] of Object.entries(settings)) {
    if (typeof value === 'string' && value.startsWith('$')) {
      const match = /^\$([\w]+)(.*)$/.exec(value);
      if (!urls[match?.[1]]) throw new PrerequisiteError(`No declared server for ${step.id}: ${value}`);
      settings[name] = urls[match[1]] + match[2];
    }
  }
  if (step.browser) settings.VF_BASE_URL = urls[step.app || 'candidate'];
  for (const report of step.reports) settings[report] = path.join(directory, `${step.id}-${report.toLowerCase()}.json`);
  return {env:{...inherited, ...settings, ...(chrome ? {CHROME_BIN:chrome} : {})}, settings};
}

async function serve(root, servers) {
  const server = createStaticServer({root});
  await new Promise((resolve, reject) => {server.once('error', reject); server.listen(0, '127.0.0.1', resolve);});
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}/`;
}
export function runChild(executable, args, env, logFile, onChild = () => {}) {
  return new Promise(resolve => {
    const log = fs.createWriteStream(logFile, {flags:'wx'});
    let child = null, spawnError = null, logError = null, settled = false;
    const finish = (code, signal) => {
      if (settled) return;
      settled = true;
      const complete = () => resolve({code:logError && code === 0 ? null : code, signal, spawnError, logError});
      if (log.closed) complete();
      else {log.once('close', complete); if (!log.destroyed) log.end();}
    };
    log.on('error', error => {
      logError = error.message;
      if (child) child.kill('SIGTERM');
      else finish(null, null);
    });
    // Preserve an existing log and avoid starting a suite whose evidence
    // cannot be written. Stream open failures are asynchronous.
    log.once('open', () => {
      try {
        child = spawn(executable, args, {cwd:ROOT, env, stdio:['ignore','pipe','pipe'], windowsHide:true});
        onChild(child);
        child.stdout.on('data', data => {process.stdout.write(data); if (!log.destroyed) log.write(data);});
        child.stderr.on('data', data => {process.stderr.write(data); if (!log.destroyed) log.write(data);});
        child.on('error', error => {spawnError = error.message;});
        child.on('close', finish);
      } catch (error) {
        spawnError = error.message;
        child?.kill('SIGTERM');
        finish(null, null);
      }
    });
  });
}
export async function runProfile(profile, {env = process.env, stepId = null} = {}) {
  const allSelected = profileSteps(profile, {requireGpu:env.VF_REQUIRE_GPU === '1'});
  const selected = stepId ? allSelected.filter(step => step.id === stepId) : allSelected;
  if (!selected.length) throw new PrerequisiteError(`Unknown step "${stepId}" for profile "${profile}".`);
  const prerequisites = checkPrerequisites(selected, {env});
  const id = new Date().toISOString().replace(/[:.]/g, '-') + '-' + process.pid;
  const directory = path.join(ROOT, evidenceRoot, id);
  fs.mkdirSync(directory, {recursive:true});
  const record = {profile: stepId ? `${profile}:${stepId}` : profile, startedAt:new Date().toISOString(), directory, software:true,
    gpuRequired:env.VF_REQUIRE_GPU === '1', references:{}, steps:[], result:'running'};
  const servers = [], urls = {};
  let currentChild = null, interrupted = false;
  const interrupt = () => {interrupted = true; currentChild?.kill('SIGTERM');};
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  let resultCode = 0;
  try {
    try {
      record.commit = checked('git', ['rev-parse','HEAD']);
      record.dirtyWorktree = !!checked('git', ['status','--porcelain']);
    } catch {record.commit = 'unknown';}
    const buildManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/build_manifest.json'), 'utf8'));
    const sourceFiles = [...new Set([...Object.keys(buildManifest.inputs), buildManifest.output.path,
      'tools/golden/rounds_cpu.json','tools/package-lock.json','tools/test-manifest.mjs',
      'tools/run_tests.mjs','tools/harness.mjs','tools/evidence.mjs','tools/legacy_presentation_fixture.cjs',...selected.map(step=>step.args[0])])];
    record.sourceHashes = Object.fromEntries(sourceFiles.map(file => [file,
      crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, file))).digest('hex')]));
    if (selected.some(step => step.browser)) {
      urls.candidate = await serve(path.join(ROOT, 'modular'), servers);
      if (selected.some(step => step.app === 'standalone')) urls.standalone = await serve(ROOT, servers);
      for (const name of prerequisites.usedReferences) {
        const referenceRoot = path.join(directory, 'references', name);
        fs.mkdirSync(referenceRoot, {recursive:true});
        const archive = path.join(directory, 'references', `${name}.tar`);
        checked('git', ['archive','--format=tar',`--output=${archive}`,references[name],'modular']);
        checked('tar', ['-xf',archive,'-C',referenceRoot]);
        urls[name] = await serve(path.join(referenceRoot, 'modular'), servers);
        record.references[name] = {commit:references[name], root:referenceRoot, url:urls[name]};
      }
    }
    record.urls = urls;
    for (const step of selected) {
      if (interrupted) {resultCode = 130; break;}
      // Every profile can contain variants with identical report/image names.
      const stepDirectory = stepEvidenceDirectory(directory, step);
      fs.mkdirSync(stepDirectory, {recursive:true});
      const {env:childEnv, settings} = childSettings(step, {urls, directory:stepDirectory, chrome:prerequisites.chrome, env});
      const executable = step.executable === 'python' ? prerequisites.python : process.execPath;
      const logFile = path.join(directory, `${step.id}.log`);
      const startedAt = new Date().toISOString();
      console.log(`\nRUN ${step.id}: ${executable} ${step.args.join(' ')}`);
      const outcome = await runChild(executable, step.args, childEnv, logFile, child => {currentChild = child;});
      currentChild = null;
      const strictHistorical = env.VF_STRICT_HISTORICAL === '1';
      const historical = step.historicalAudit && outcome.code !== 0 && !strictHistorical;
      record.steps.push({id:step.id, executable, args:step.args, cwd:ROOT, settings, logFile, startedAt,
        endedAt:new Date().toISOString(), ...outcome, result:outcome.code === 0 ? 'passed' : historical ? 'historical-audit-failed' : 'failed'});
      fs.writeFileSync(path.join(directory, 'run.json'), JSON.stringify(record, null, 2) + '\n');
      if (historical) console.log(`HISTORICAL AUDIT FAILED ${step.id}; retained separately as in existing functional CI, not a passing assertion.`);
      else if (outcome.code !== 0) {
        resultCode ||= outcome.spawnError ? 2 : outcome.code ?? 1;
        // GPU capability is a prerequisite; running CPU fallbacks cannot fill it.
        if (step.id === 'gpu-capability') break;
      }
    }
    if (interrupted) resultCode = 130;
    record.result = resultCode ? 'failed' : record.steps.some(step => step.result === 'historical-audit-failed') ? 'required-gates-passed-with-historical-audit-failure' : 'passed';
  } catch (error) {
    record.error = error.message; record.result = 'failed';
    resultCode = error instanceof PrerequisiteError ? 2 : 1;
    console.error(error.message);
  } finally {
    for (const server of servers) await new Promise(resolve => server.close(resolve));
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    record.endedAt = new Date().toISOString(); record.exitCode = resultCode;
    fs.writeFileSync(path.join(directory, 'run.json'), JSON.stringify(record, null, 2) + '\n');
  }
  console.log(`\n${profile}: ${record.result}; evidence ${directory}`);
  return resultCode;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const stepIndex = args.indexOf('--step');
  const stepId = stepIndex >= 0 ? args[stepIndex + 1] : null;
  const valueArgs = args.filter((arg, index) => arg !== '--list' && arg !== '--step' && (stepIndex < 0 || index !== stepIndex + 1));
  try {
    if (valueArgs.length > 1) throw new Error('Usage: run_tests.mjs [profile] [--list] [--step <id>]');
    if (stepIndex >= 0 && !stepId) throw new Error('--step needs a step id.');
    const profile = valueArgs[0] || 'core';
    if (args.includes('--list')) {
      const steps = profileSteps(profile, {requireGpu:process.env.VF_REQUIRE_GPU === '1'});
      const listed = stepId ? steps.filter(step => step.id === stepId) : steps;
      if (!listed.length) throw new PrerequisiteError(`Unknown step "${stepId}" for profile "${profile}".`);
      console.log(JSON.stringify({profile, evidenceRoot, references, defaults, steps:listed}, null, 2));
    } else process.exitCode = await runProfile(profile, {stepId});
  } catch (error) {
    console.error(`Test workflow ${error instanceof PrerequisiteError ? 'prerequisite' : 'configuration'} error: ${error.message}`);
    process.exitCode = 2;
  }
}
