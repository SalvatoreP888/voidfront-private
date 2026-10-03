// regress_roster.mjs — VF-005 shared roster / production-counter RED regression suite.
// App hooks live on the #vf element (root.__test etc.), not window.
//
// Run: node tools/regress_roster.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — see VF_PORT in tools/serve.mjs).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL (default http://127.0.0.1:<VF_PORT>/).
//
// RED FIRST: __test.rosterAudit() does not exist in modular/js/03-main.js yet, so
// C1 FAILs until the VF-005 hunks in _scratch/draft_vf005.md land. This suite only
// drives existing hooks/selects/buttons; it does not edit any game file.
//
// Checks:
//   C1  __test.rosterAudit() exists and returns {fighters, bastions, mismatches}.
//   C2  Opening fixture (default factions aegis vs xenohive): after #reset, step
//       3300 ticks in chunks of 300; after every chunk rosterAudit() reports zero
//       mismatches (fighters AND alive-bastion ids) against its live rescan.
//   C3  Machine scenario (enemy faction 'machine' through the real #enemyFaction
//       control): automatic capital reinforcements are switched off through the
//       real #reinforce control (campaignProduction() gates on options.reinforce)
//       so the check isolates construction decisions; a team-1 bastion and carrier
//       are spawned via __test.spawn; after every 300-tick chunk there are zero
//       roster mismatches for bastions, and the live team-1 bastion count never
//       exceeds 3 while those bastions are alive.
//   C4  Invariant safety: all ship positions finite after stepping.
//
// VF-002 conventions: portable harness, readiness predicates, and separate ACTUAL
// compute / ACTUAL render backend reporting. SwiftShader-flagged runs are labeled
// software, never hardware GPU.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  waitForComputeIdle, readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';

const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('roster regress (VF-005)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);

// Report the ACTUAL compute backend and ACTUAL render backend separately
// (informational; skips — never fails — when the app exposes no status).
const adapter0 = await probeAdapter(p);
const backend0 = await readBackendStatus(p);
logBackendStatus(backend0, adapter0, swiftShader);
if (backend0 && backend0.compute && backend0.compute.active)
  check('compute backend reported', true, 'actual=' + backend0.compute.active);
else skip('compute backend reported', 'no __compute status exposed');
if (backend0 && backend0.graphics && backend0.graphics.active)
  check('render backend reported separately', true, 'actual=' + backend0.graphics.active);
else skip('render backend reported separately', 'no __graphics status exposed');

// ---- C1: the roster audit hook must exist (red first) -----------------------
const hook = await p.evaluate(() => {
  const t = vf() && vf().__test;
  if (!t || typeof t.rosterAudit !== 'function') return { exists: false };
  try {
    const a = t.rosterAudit();
    return {
      exists: true,
      shape: !!(a && Array.isArray(a.fighters) && a.fighters.length === 2 &&
        Array.isArray(a.bastions) && a.bastions.length === 2 &&
        Array.isArray(a.mismatches) &&
        typeof a.fighters[0] === 'number' && typeof a.fighters[1] === 'number' &&
        typeof a.bastions[0] === 'number' && typeof a.bastions[1] === 'number'),
      mismatches: (a && Array.isArray(a.mismatches)) ? a.mismatches.slice(0, 2) : [],
    };
  } catch (e) { return { exists: true, shape: false, error: String(e).slice(0, 180) }; }
});
check('C1 __test.rosterAudit hook exists (expected FAIL before VF-005 hunks land)', hook.exists,
  hook.exists ? 'present' : 'missing — red first');
if (hook.exists) check('C1 rosterAudit returns {fighters,bastions,mismatches}', hook.shape === true,
  hook.error || ('probe mismatches=' + hook.mismatches.length));
else skip('C1 rosterAudit returns {fighters,bastions,mismatches}', 'blocked: hook missing');

let opening = null, openingError = '';
let machine = null, machineError = '';

if (hook.exists) {
  // Best-effort sync with the app's own compute-idle predicate so #reset and the
  // faction change are not queued behind an in-flight probe (deferGameAction).
  try { await waitForComputeIdle(p, { timeout: 30000 }); } catch { /* predicate slow: the select paths still run when idle */ }

  // ---- C2: opening fixture (default factions), 3300 ticks in 300-tick chunks -
  try {
    opening = await p.evaluate(() => {
      const T = vf().__test;
      T.pause(true);
      const setSel = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return id + ':missing';
        if (el.value !== val) { el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); return id + ':set'; }
        return id + ':kept';
      };
      const trace = [setSel('humanFaction', 'aegis'), setSel('enemyFaction', 'xenohive')];
      document.getElementById('reset').click(); // deterministic reseed (seed=79321) + clean world
      T.pause(true);
      const samples = [];
      const CHUNK = 300, TOTAL = 3300;
      for (let s = 0; s < TOTAL; s += CHUNK) {
        T.step(CHUNK);
        const a = T.rosterAudit();
        samples.push({ step: s + CHUNK, fighters: a.fighters, bastions: a.bastions, mismatches: a.mismatches });
      }
      const inv = T.invariants();
      const ships = T.state().ships;
      return {
        trace,
        factionChoice: { ...T.state().factionChoice },
        samples,
        finiteness: {
          allFinite: ships.every(x => Number.isFinite(x.x) && Number.isFinite(x.y)),
          invariantFinite: !!inv.finite,
        },
      };
    });
  } catch (e) { openingError = String(e).slice(0, 240); }

  if (!opening) {
    check('C2 opening fixture: zero roster mismatches after every 300-tick chunk', false, 'run failed: ' + openingError);
    check('C2 opening fixture uses the default factions', false, 'run failed');
  } else {
    const samples = opening.samples;
    const clean = samples.filter(x => x.mismatches.length === 0).length;
    const fighterBad = samples.reduce((n, x) => n + x.mismatches.filter(m => m.indexOf('fighters') === 0).length, 0);
    const bastionBad = samples.reduce((n, x) => n + x.mismatches.filter(m => m.indexOf('bastion') === 0).length, 0);
    const firstBad = samples.find(x => x.mismatches.length > 0);
    check('C2 opening fixture (aegis vs xenohive): zero roster mismatches after every 300-tick chunk (3300 ticks)',
      samples.length === 11 && clean === samples.length,
      'chunks=' + clean + '/' + samples.length + ' fighter-mismatches=' + fighterBad + ' bastion-mismatches=' + bastionBad +
      (firstBad ? ' firstBad@' + firstBad.step + '=' + JSON.stringify(firstBad.mismatches).slice(0, 140) : ''));
    check('C2 opening fixture uses the default factions',
      opening.factionChoice[0] === 'aegis' && opening.factionChoice[1] === 'xenohive',
      JSON.stringify(opening.factionChoice) + ' trace=' + opening.trace.join(','));
  }

  // ---- C3: machine scenario — bastions only from the fleet's own construction -
  try {
    machine = await p.evaluate(() => {
      const T = vf().__test;
      T.pause(true);
      const sel = document.getElementById('enemyFaction');
      const hasMachineOption = !!sel && [...sel.options].some(o => o.value === 'machine');
      if (!hasMachineOption) return { skipped: 'no machine option on #enemyFaction' };
      if (sel.value !== 'machine') { sel.value = 'machine'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      document.getElementById('reset').click(); // deterministic reseed on top of the machine hard-reset
      T.pause(true);
      // Isolate construction decisions: switch off wave/shipyard reinforcement through
      // the real #reinforce control, so any bastion beyond the reset fleet's own count
      // could only come from machineConstruction().
      const rb = document.getElementById('reinforce');
      if (rb) { rb.checked = false; rb.dispatchEvent(new Event('change', { bubbles: true })); }
      const opt = T.state().options;
      const c = T.state().camera;
      const bastion = T.spawn(1, 'bastion', c.x + 5200, c.y + 3000, false);
      const carrier = T.spawn(1, 'carrier', c.x + 6000, c.y + 2000, false);
      const samples = [];
      const a0 = T.rosterAudit();
      samples.push({ step: 0, fighters: a0.fighters, bastions: a0.bastions, mismatches: a0.mismatches });
      const CHUNK = 300, TOTAL = 3300;
      for (let s = 0; s < TOTAL; s += CHUNK) {
        T.step(CHUNK);
        const a = T.rosterAudit();
        samples.push({ step: s + CHUNK, fighters: a.fighters, bastions: a.bastions, mismatches: a.mismatches });
      }
      const inv = T.invariants();
      const ships = T.state().ships;
      return {
        skipped: null,
        applied: T.state().factionChoice[1] === 'machine',
        factionChoice: { ...T.state().factionChoice },
        reinforceOff: !!opt && opt.reinforce === false,
        productionOn: !!opt && opt.production === true,
        bastionSpawned: !!bastion,
        carrierSpawned: !!carrier,
        samples,
        finiteness: {
          allFinite: ships.every(x => Number.isFinite(x.x) && Number.isFinite(x.y)),
          invariantFinite: !!inv.finite,
        },
      };
    });
  } catch (e) { machineError = String(e).slice(0, 240); }

  if (!machine) {
    check('C3 machine scenario: zero roster mismatches after every 300-tick chunk', false, 'run failed: ' + machineError);
    check('C3 machine construction respects the at-most-3-bastions rule while alive', false, 'run failed: ' + machineError);
  } else if (machine.skipped) {
    skip('C3 machine scenario: zero roster mismatches after every 300-tick chunk', machine.skipped);
    skip('C3 machine construction respects the at-most-3-bastions rule while alive', machine.skipped);
  } else {
    check("C3 machine scenario applied enemy faction 'machine' via #enemyFaction", machine.applied === true,
      JSON.stringify(machine.factionChoice));
    if (!machine.applied) {
      skip('C3 machine scenario: zero roster mismatches after every 300-tick chunk', 'faction not applied');
      skip('C3 machine construction respects the at-most-3-bastions rule while alive', 'faction not applied');
    } else {
      const samples = machine.samples;
      const clean = samples.filter(x => x.mismatches.length === 0).length;
      const bastionBad = samples.reduce((n, x) => n + x.mismatches.filter(m => m.indexOf('bastion') === 0).length, 0);
      const firstBad = samples.find(x => x.mismatches.length > 0);
      check('C3 machine scenario: zero roster mismatches after every 300-tick chunk (bastions + fighters)',
        clean === samples.length,
        'chunks=' + clean + '/' + samples.length + ' bastion-mismatches=' + bastionBad +
        (firstBad ? ' firstBad@' + firstBad.step + '=' + JSON.stringify(firstBad.mismatches).slice(0, 140) : '') +
        ' bastionSpawned=' + machine.bastionSpawned + ' carrierSpawned=' + machine.carrierSpawned);
      if (!machine.reinforceOff || !machine.productionOn) {
        check('C3 machine scenario preconditions: reinforcement off + production on', false,
          'reinforceOff=' + machine.reinforceOff + ' productionOn=' + machine.productionOn);
        skip('C3 machine construction respects the at-most-3-bastions rule while alive', 'preconditions not met');
      } else {
        const counts = samples.map(x => x.bastions[1]);
        const maxB = Math.max(...counts), minB = Math.min(...counts);
        check('C3 machine construction respects the at-most-3-bastions rule while alive (live team-1 bastion count <= 3 every chunk)',
          maxB <= 3 && maxB >= 2,
          'start=' + counts[0] + ' max=' + maxB + ' min=' + minB + ' end=' + counts[counts.length - 1] +
          ' samples=' + samples.length + ' reinforceOff=' + machine.reinforceOff);
      }
    }
  }

  // ---- C4: invariant safety ---------------------------------------------------
  const fins = [];
  if (opening) fins.push({ name: 'opening', ...opening.finiteness });
  if (machine && !machine.skipped) fins.push({ name: 'machine', ...machine.finiteness });
  check('C4 invariant safety: all ship positions finite after stepping (opening + machine runs)',
    fins.length > 0 && fins.every(f => f.allFinite && f.invariantFinite),
    JSON.stringify(fins).slice(0, 220));
} else {
  skip('C2 opening fixture: zero roster mismatches after every 300-tick chunk', 'blocked: no __test.rosterAudit (red first)');
  skip('C2 opening fixture uses the default factions', 'blocked: no __test.rosterAudit (red first)');
  skip('C3 machine scenario: zero roster mismatches after every 300-tick chunk', 'blocked: no __test.rosterAudit (red first)');
  skip('C3 machine construction respects the at-most-3-bastions rule while alive', 'blocked: no __test.rosterAudit (red first)');
  skip('C4 invariant safety: all ship positions finite after stepping', 'blocked: no __test.rosterAudit (red first)');
}

check('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('roster regress (VF-005)');
await b.close(); applyExit();
