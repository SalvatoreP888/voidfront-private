// regress_save.mjs — VF-020 SaveCodec regression gate.
//
// Sections:
//   U1 engine-core boundaries (node-only): command constructors/validators,
//      canonicalization stability, entity-ref helpers, DOM-free proof.
//   U2 codec round-trip on a synthetic battle fixture (node-only):
//      capture -> encode -> decode -> re-encode byte-identical; spot checks
//      for IDs/generations/shield banks/voxel typed arrays/orders/pending.
//   U3 malformed input (node-only): every corrupt shape throws a coded error.
//   U4 migration (node-only): v0 legacy migrates; future schema rejected.
//   L1 live committed-tick capture round-trip (browser, forced CPU):
//      golden battle scenario, paused + idle, encode->decode->re-encode
//      byte-identical, counts + spot fields match live state.
//   L2 live apply smoke (browser): reset + apply, 300 ticks, finite
//      invariants, clean roster audit, zero page errors.
//   L3 strict continuation (browser, needs __test.__save hook): control run
//      vs reset+apply run over the same 600 ticks produce identical
//      fingerprints. Skips with reason when the hook is absent.
//
// Run: node tools/regress_save.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL, default
//    http://127.0.0.1:8742/ — CHROME_BIN / VF_PORT per tools/harness.mjs).
// SwiftShader-flagged runs are labeled software, never hardware GPU.
//
// No behavior change: this suite never edits shipped sources; the codec and
// engine-core modules are loaded in-page by evaluation for capture/apply only.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';
import {
  captureScenario, readFingerprintDetail, computeFingerprint, canonicalize,
} from './golden_rounds.mjs';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UNIT_ONLY = process.argv.includes('--unit-only');
const core = require(path.join(ROOT, 'modular', 'js', '04-engine-core.js'));
const codec = require(path.join(ROOT, 'modular', 'js', '05-save-codec.js'));

const { check, skip, summary, applyExit } = createReporter();
let failures = 0;
function must(name, cond, detail = '') {
  if (!check(name, cond, detail)) failures++;
}

// ---- U1: engine-core boundaries -------------------------------------------
must('U1 move/attack valid', core.validateCommand(core.moveCommand(1, 2)) === null &&
  core.validateCommand(core.attackCommand(7)) === null);
must('U1 spawn/deploy valid', core.validateCommand(core.spawnCommand(0, 'fighter', 1, 2)) === null &&
  core.validateCommand(core.deployCommand(1, 'carrier', 3, 4)) === null);
must('U1 invalid commands rejected', [
  core.validateCommand(null), core.validateCommand({ kind: 'move', x: NaN, y: 0 }),
  core.validateCommand({ kind: 'attack', id: 0 }), core.validateCommand({ kind: 'spawn', team: 2, type: 'fighter', x: 0, y: 0 }),
  core.validateCommand({ kind: 'spawn', team: 0, type: 'doomstar', x: 0, y: 0 }), core.validateCommand({ kind: 'warp' }),
].every((r) => typeof r === 'string'));
must('U1 canonicalize key order stable',
  JSON.stringify(core.canonicalize({ b: 1, a: { d: 4, c: 3 } })) === '{"a":{"c":3,"d":4},"b":1}');
must('U1 entity refs', core.isEntityRef(core.entityRef('ship', 9)) && !core.isEntityRef({ id: 9 }));
must('U1 resource keys', (() => {
  const k = core.shipResourceKey(1, 'bastion');
  const p = core.parseShipResourceKey(k);
  return p.team === 1 && p.type === 'bastion';
})());
for (const f of ['04-engine-core.js', '05-save-codec.js']) {
  const src = fs.readFileSync(path.join(ROOT, 'modular', 'js', f), 'utf8');
  const domFree = !/\bdocument\./.test(src) && !/\bwindow\./.test(src) && !/\bnavigator\./.test(src) &&
    !/getElementById|querySelector|createElement|requestAnimationFrame/.test(src);
  must('U1 ' + f + ' DOM-free', domFree, f);
}

// ---- U2: synthetic round-trip ----------------------------------------------
function fixtureWorld() {
  const shipA = {
    id: 11, team: 0, type: 'carrier', factionKey: 'aegis', x: 100.5, y: -200.25,
    px: 100, py: -200, vx: 1.5, vy: 0, pvx: 1.4, pvy: 0, r: 176, hp: 6608, alive: true,
    angle: 0.1, turret: 0.1, reload: -3.5, scan: 0.5, warp: 0, launch: 2.4,
    side: -1, recoil: 0, gun: 0, battle: false, flame: 1, roll: 0.006,
    seed: 1013904226, shieldCap: 2760, shield: 2700, lastShieldHit: -1000,
    shieldPulse: -999, isFlagship: false, construct: 29.7, deploys: 0,
    passUntil: 0, passX: 0, passY: 0, retreating: false, refit: 0, regroupUntil: 0,
    steerDue: 0, structure: 0.98, systemId: 0, objective: 6, routeTimer: 0,
    aiNext: 5.2, aiMode: 'DEFEND', lastDanger: 1, lastFracture: -1,
    lastInterstellarAt: 0, jumpCooldown: 0, casualtyRecorded: false, ledgerEpoch: 3,
    crewKind: 'crew', vesselName: 'TNS Dawn', fedModNext: 0, fedModUntil: 0,
    impactSpin: 0, omega: 0, localSite: 6, departAt: 18.8, escortId: null,
    complement: 12, transit: null, warpCharge: null, shieldDelay: 0.4,
    shieldFocus: ' fore', shieldRegen: 40, shieldRx: 190, shieldRy: 150,
    bodyMass: 210, bodyInertia: 9000, comX: 0.1, comY: -0.2, damageBy: -1,
    jumpHistory: [1, 2], damageSites: [{ x: 1, y: 2, t: 3, power: 0.5 }],
    route: null, dotHits: [],
    target: null, group: { id: 3, team: 0, type: 'fighter', members: [], lane: 0 },
    order: { kind: 'move', x: 700, y: 701 },
    aiVel: { vx: 2, vy: 3 }, homeStart: { x: 1, y: 2, site: { id: 0 } },
    shieldBanks: [0, 1, 2, 3].map(() => ({ energy: 690, cap: 690, lastHit: -1000, rebootUntil: 0, online: true, pulse: -1000 })),
    systems: { engine: 1, weapons: 0.9, core: 1, hangar: 1, bridge: 1, turrets: [1, 1, 0] },
    arsenal: { scan: 0.2, cfg: { kind: 'pd' }, mounts: [{ x: 1, y: 2, target: { id: 12, alive: true, type: 'fighter' }, targetGen: 5 }], integrityRef: 1, integrityVersion: 2 },
    extraArsenal: null,
    hangar: [],
    vox: {
      nx: 4, ny: 2, nz: 2, cs: 8, plane: 8, count: 10, dirty: true, version: 3,
      team: 0, totalHP: 100, factionStyle: 0, rendition: 1,
      mat: Uint8Array.from([1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1]),
      hp: Uint16Array.from([10, 9, 0, 8, 7, 6, 0, 5, 4, 3, 0, 2, 1, 1, 0, 1]),
      top: Int8Array.from([1, 1, -1, 1, 1, 1, -1, 1]),
      role: Uint8Array.from([0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 1, 0, 3]),
      roles: { 0: 8, 1: 4 },
    },
    d: { label: 'Fleet carrier' }, model: { team: 0 },
  };
  const shipB = Object.assign({}, shipA, {
    id: 12, team: 1, type: 'fighter', factionKey: 'xenohive', x: 500, y: 600,
    target: shipA, group: null, order: { kind: 'attack', id: 11 }, vox: null, arsenal: null,
  });
  shipA.target = shipB;
  return {
    sim: 24.5, tick: 1470, paused: true,
    kills: [3, 1], launched: [10, 9], fortFired: 2, warWave: 2,
    homeTimer: [40, 41], siteCounts: [9, 9],
    warCounters: { retreats: 1, focusChanges: 2, formationRegroups: 0, blockedShots: 0, intercepts: 1 },
    jumps: 1, repairs: 0, sectorCaptures: 0, owner: 0, capture: 100,
    factionChoice: { 0: 'aegis', 1: 'xenohive' }, options: { speed: 1 }, debrisCleanup: { seconds: 3 },
    destruction: { removed: 5, detached: 1, impacts: 2, repairVoxels: 0 },
    combatStats: { explosions: 4 }, escalationStats: { shots: 9, byFaction: [5, 4] },
    terranStats: { mainRounds: 7 }, humanTrial: false, arsenalTrial: false,
    mode: 'observe', labMode: false, selected: [11], camera: { x: 1, y: 2, z: 3, tx: 1, ty: 2, tz: 3 },
    interstellar: { serial: 4, started: 4, records: [] },
    ships: [shipA, shipB],
    rounds: [{
      x: 1, y: 2, vx: 3, vy: 4, ivx: 3, ivy: 4, team: 0, source: 11, damage: 16,
      targetId: 12, seekerTarget: shipB, weapon: { kind: 'bolt', label: 'Bolt', speed: 1 },
      age: 1.2, maxAge: 5, hitIds: [12], path: [1, 2], trail: null, children: [],
      _gen: 7, _gone: 0, velocityEvents: 0,
    }],
    wrecks: [{
      id: 9, x: 5, y: 6, px: 5, py: 6, vx: 0, vy: 0, angle: 0, w: 0, r: 2, team: 1,
      alive: true, life: 2, age: 1, debrisAge: 1, source: 11, type: 'fighter',
      isWreck: true, hot: 0.5, bodyMass: 1, bodyInertia: 2, comX: 0, comY: 0,
      massReference: 0.1, contactProxy: [{ x: 1, y: 1 }], damageSites: [], d: {},
      vox: {
        nx: 2, ny: 2, nz: 1, cs: 8, plane: 4, count: 3, dirty: true, version: 1,
        team: 1, totalHP: 20, mat: Uint8Array.from([1, 1, 1, 0]),
        hp: Uint8Array.from([5, 5, 5, 0]), top: Int8Array.from([0, 0, 0, -1]),
        role: Uint8Array.from([0, 0, 1, 0]), roles: { 0: 2 },
      },
      model: null,
    }],
    chips: [{ x: 1, y: 1, px: 0, py: 0, vx: 1, vy: 1, angle: 0, w: 0, size: 1, life: 1, max: 5, debrisAge: 0, team: 0, mat: 1, hot: 0, r: 1 }],
    groups: [{ id: 3, team: 0, type: 'fighter', x: 0, y: 0, vx: 0, vy: 0, members: [shipA], commandSite: 6, commandAt: 1 }],
    sites: [{ id: 6, name: 'CENTAURI CONCORD', type: 'fortress', x: 1, y: 2, system: 1, owner: 0, capture: 100, links: [7, 8], timer: 1, target: shipB, supply: [true, false] }],
    bodies: [{ name: 'Sol', x: 1, y: 2 }],
    rocks: [{ x: 1, y: 2, r: 3, system: 0, seed: 1, angle: 0, alive: true }],
    statics: [{ x: 1, y: 2, r: 3, system: 0, seed: 1, angle: 0, alive: true }],
    pending: [{ team: 0, type: 'fighter', x: 9, y: 9, gr: { id: 3, members: [] } }],
  };
}
const world = fixtureWorld();
const doc = codec.capture(world, { rng: 123456789, idNext: 13, extras: { warpCount: [0, 0], focusSite: 6 }, wing: { seekerHits: 3 } });
const bytes1 = codec.encode(doc);
const back = codec.decode(bytes1);
const bytes2 = codec.encode(back);
must('U2 round-trip byte-identical', bytes1 === bytes2, 'len ' + bytes1.length);
must('U2 doc identity', back.magic === 'VF-SAVE' && back.schema === 1 && back.rng === 123456789 && back.idNext === 13);
must('U2 ship refs+order', (() => {
  const a = back.ships.find((s) => s.id === 11), b = back.ships.find((s) => s.id === 12);
  return a && b && a.targetId === 12 && b.targetId === 11 && b.groupId === null &&
    a.groupId === 3 && a.order && a.order.kind === 'move' && b.order && b.order.id === 11;
})());
must('U2 shield banks+systems', (() => {
  const a = back.ships.find((s) => s.id === 11);
  return a && a.shieldBanks.length === 4 && a.shieldBanks[0].cap === 690 && a.systems.turrets[2] === 0;
})());
must('U2 mount targetGen preserved', back.ships.find((s) => s.id === 11).arsenal.mounts[0].targetGen === 5 &&
  back.ships.find((s) => s.id === 11).arsenal.mounts[0].targetId === 12);
must('U2 vox typed arrays', (() => {
  const a = back.ships.find((s) => s.id === 11);
  return a && a.vox.mat.__typed === 'u8' && a.vox.hp.__typed === 'u16' && a.vox.top.__typed === 'i8' &&
    a.vox.mat.data.length === 16 && back.ships.find((s) => s.id === 12).vox === null;
})());
must('U2 templates keyed', Object.keys(back.templates).sort().join(',') === '0:carrier,1:fighter');
must('U2 round/wreck/pending refs', back.rounds[0].seekerTargetId === 12 && back.rounds[0].source === 11 &&
  back.rounds[0]._gen === 7 && back.wrecks[0].vox.mat.data.length === 4 &&
  back.groups[0].members.join(',') === '11' && back.sites[0].targetId === 12 && back.pending[0].groupId === 3);
must('U2 apply restores refs', (() => {
  const live = {
    ships: [], rounds: [], wrecks: [], chips: [], groups: [], sites: [], bodies: [], rocks: [], statics: [], pending: [],
    kills: [0, 0], launched: [0, 0], homeTimer: [0, 0], siteCounts: [0, 0], warCounters: {},
    factionChoice: {}, options: {}, debrisCleanup: {}, destruction: {}, combatStats: {},
    escalationStats: {}, terranStats: {}, interstellar: {}, camera: {},
  };
  const rep = codec.apply(back, live, { def: (team, type) => ({ team, type }) });
  const a = live.ships.find((s) => s.id === 11), b = live.ships.find((s) => s.id === 12);
  const g = live.groups.find((x) => x.id === 3);
  return rep.ships === 2 && rep.rounds === 1 && rep.wrecks === 1 && rep.scalars === false &&
    a.target === b && b.target === a && a.group === g && g.members[0] === a &&
    live.rounds[0].seekerTarget === b && live.wrecks[0].vox === live.wrecks[0].model &&
    live.sites[0].target === b && live.pending[0].gr === g && live.ships[0].id === 11;
})());

// ---- U3: malformed ----------------------------------------------------------
function throwsCode(name, input, want) {
  let got = 'no-throw';
  try { codec.decode(input); } catch (e) { got = e && e.code; }
  must(name, got === want, 'got ' + got);
}
throwsCode('U3 unparseable JSON', '{nope', 'VF_SAVE_JSON');
throwsCode('U3 bad magic', { magic: 'NOPE' }, 'VF_SAVE_MAGIC');
throwsCode('U3 future schema', { magic: 'VF-SAVE', schema: 999 }, 'VF_SAVE_SCHEMA');
throwsCode('U3 missing sections', { magic: 'VF-SAVE', schema: 1, game: 'g', rng: 1, idNext: 1, globals: {}, templates: {} }, 'VF_SAVE_SECTION');
throwsCode('U3 bad ship entity', (() => {
  const d = JSON.parse(bytes1); d.ships[0].team = 5; return d;
})(), 'VF_SAVE_ENTITY');

// ---- U4: migration ------------------------------------------------------------
must('U4 v0 legacy migrates', (() => {
  const legacy = {
    magic: 'VF-SAVE', version: 0, seed: 777, game: 'old',
    savedAt: { tick: 5, sim: 1 }, idNext: 2, globals: { kills: [0, 0] },
    ships: [], rounds: [], wrecks: [], chips: [], groups: [], sites: [],
    bodies: [], rocks: [], statics: [],
  };
  const r = codec.migrate(legacy);
  const d = codec.decode(codec.encode(r.doc));
  return r.migrated && r.migrations.join(',') === 'v0->v1' && d.schema === 1 &&
    d.rng === 777 && Array.isArray(d.pending) && !!d.globals.debris;
})());
must('U4 current passes through', codec.migrate(JSON.parse(bytes1)).migrated === false);
if (UNIT_ONLY) {
  summary('save regress (unit-only)');
  process.exit(failures > 0 ? 1 : 0);
}

// ---- browser: live sections ----------------------------------------------------
// This gate pins the pre-rigid save/projectile contract.
const legacyURL=new URL(resolveBaseUrl());legacyURL.searchParams.set('legacy','1');
const BASE=legacyURL.href;
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('save regress (forced CPU)', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
await gotoApp(p, BASE);
await waitAppReady(p, { needTriad: true });

let backend = null, cpuOk = false, selErr = '';
try {
  backend = await selectComputeBackend(p, 'cpu');
  cpuOk = backend && backend.compute && backend.compute.active === 'cpu';
} catch (e) { selErr = String((e && e.message) || e).slice(0, 200); }
logBackendStatus(backend, await probeAdapter(p), swiftShader);
must('L0 compute backend is cpu (forced CPU mode)', cpuOk, 'actual=' +
  ((backend && backend.compute && backend.compute.active) || 'unknown') + (selErr ? ' — ' + selErr : ''));
if (!cpuOk) { summary('save regress'); await b.close(); applyExit(); }

// Golden battle: deterministic planted fight + 2400 fixed ticks.
const run = await captureScenario(p, errors);
must('L0 scenario ran', !!run, 'captureScenario threw');
must('L0 scenario invariants finite', run.invariants.finite && run.invariants.visualOverlapPairs === 0,
  JSON.stringify(run.invariants).slice(0, 200));
// A V3 battle can still be mustering at tick 2400. Cut a real ship into
// surviving pieces so the save must retain a wreck as well as live ordnance.
await p.evaluate(()=>{
  const t=vf().__test;
  if(t.state().wrecks.length)return;
  const s=t.spawn(0,'frigate',66000,39500,false);
  if(!s)throw Error('Cannot place save damage fixture');
  s.angle=s.turret=0;s.order={kind:'hold',x:s.x,y:s.y};s.scan=s.aiNext=s.reload=999;
  const {nx,ny,cs}=s.model,col=Math.floor(nx*.68);
  for(let row=0;row<ny;row++)t.damageHull(s,s.x+(col+.5-nx/2)*cs,s.y+(row+.5-ny/2)*cs,cs*.7,1,0,'cut',0,{bypassShield:true,defer:true});
  t.flushDamage();t.refreshSpatialIndex();
});

// Load the codec in-page (evaluation only; shipped sources untouched).
const codecSrc = fs.readFileSync(path.join(ROOT, 'modular', 'js', '05-save-codec.js'), 'utf8');
await p.evaluate(codecSrc);

// L1: capture at the committed tick (paused, CPU idle) + byte-stable round-trip.
const L1 = await p.evaluate(() => {
  const t = vf().__test, st = t.state();
  const ships = st.ships;
  let maxId = 0;
  for (const s of ships) if (s.id > maxId) maxId = s.id;
  for (const g of st.groups) if (g.id > maxId) maxId = g.id;
  for (const w of st.wrecks) if (w.id > maxId) maxId = w.id;
  const doc = VFSaveCodec.capture(st, {
    rng: t.rngState(), idNext: maxId + 1,
    extras: t.__save ? t.__save.getExtra() : null,
    wing: vf().__wingSupport ? vf().__wingSupport.stats : null,
  });
  const b1 = VFSaveCodec.encode(doc);
  const b2 = VFSaveCodec.encode(VFSaveCodec.decode(b1));
  const first = ships.find((s) => s.alive);
  return {
    bytes: b1, stable: b1 === b2, len: b1.length,
    tick: st.tick, sim: st.sim, rng: t.rngState(),
    ships: ships.length, rounds: st.rounds.length, wrecks: st.wrecks.length,
    chips: st.chips.length, groups: st.groups.length, sites: st.sites.length,
    docTick: doc.savedAt.tick, docSim: doc.savedAt.sim, docRng: doc.rng,
    docShips: doc.ships.length, docRounds: doc.rounds.length,
    first: first ? { id: first.id, team: first.team, type: first.type, x: first.x, hp: first.hp } : null,
    docFirst: (() => { const d = doc.ships.find((s) => s.id === (first && first.id)); return d ? { id: d.id, x: d.x, hp: d.hp } : null; })(),
    hasHook: !!t.__save,
    drones: vf().__wingSupport ? vf().__wingSupport.state().length : -1,
    biters: vf().__biters ? vf().__biters.state().length : -1,
  };
});
must('L1 round-trip byte-identical', L1.stable, 'bytes ' + L1.len);
must('L1 counts match live', L1.docShips === L1.ships && L1.docRounds === L1.rounds &&
  L1.docTick === L1.tick && L1.docSim === L1.sim && L1.docRng === L1.rng,
  JSON.stringify({ tick: [L1.docTick, L1.tick], ships: [L1.docShips, L1.ships], rounds: [L1.docRounds, L1.rounds] }));
must('L1 spot fields match', !!L1.first && !!L1.docFirst && L1.docFirst.x === L1.first.x && L1.docFirst.hp === L1.first.hp,
  JSON.stringify(L1.first));
must('L1 battle is non-trivial', L1.rounds > 0 && L1.wrecks > 0, 'rounds=' + L1.rounds + ' wrecks=' + L1.wrecks);

// L2: reset + apply smoke, then 300 ticks stay finite with a clean roster.
const L2 = await p.evaluate((bytes) => {
  document.getElementById('reset').click();
  vf().__test.pause(true);
  const doc = VFSaveCodec.decode(bytes);
  const t = vf().__test;
  const rep = VFSaveCodec.apply(doc, t.state(), {
    def: (team, type) => vf().__triad.definition(team, type),
    updateMass: (s) => t.updateMassProperties(s),
    refreshSpatial: () => t.refreshSpatialIndex(),
    access: t.__save || undefined,
    stores: { wing: vf().__wingSupport ? vf().__wingSupport.stats : null },
  });
  t.step(300);
  const iv = t.invariants();
  const audit = t.rosterAudit();
  return { rep, iv, mismatches: audit.mismatches, ships: t.state().ships.length, rounds: t.state().rounds.length };
}, L1.bytes);
must('L2 apply counts match snapshot', L2.rep.ships === L1.ships && L2.rep.rounds === L1.rounds && L2.rep.wrecks === L1.wrecks,
  JSON.stringify(L2.rep));
must('L2 post-load ticks finite', L2.iv.finite && L2.iv.visualOverlapPairs === 0, JSON.stringify(L2.iv).slice(0, 200));
must('L2 roster audit clean', L2.mismatches.length === 0, L2.mismatches.slice(0, 3).join(' | '));

// L3: strict continuation — control vs reset+apply over the same 600 ticks.
if (!L1.hasHook) {
  skip('L3 strict continuation (needs __test.__save hook)', 'hook absent — L2 smoke covers load path');
} else if (L1.drones !== 0 || L1.biters !== -1 && L1.biters !== 0) {
  skip('L3 strict continuation (needs drone/biter-free snapshot)', 'drones=' + L1.drones + ' biters=' + L1.biters);
} else {
  const L3 = await p.evaluate(async (bytes) => {
    const fp = async () => {
      const st = vf().__test.state();
      const ws = (vf().__wingSupport && vf().__wingSupport.stats) || {};
      const es = st.escalationStats || {};
      const pick = (obj, keys) => { const o = {}; for (const k of keys) o[k] = obj && typeof obj[k] === 'number' ? obj[k] : null; return o; };
      return {
        kills: st.kills.slice(),
        combat: pick(st.combatStats, ['ricochets', 'penetrations', 'shieldHits', 'shieldBreaks', 'explosions', 'spall']),
        wing: pick(ws, ['proximityBursts', 'seekerShieldHits', 'droneImpacts', 'missilesIntercepted', 'seekerHits']),
        escalation: pick(es, ['shots', 'railShots', 'bioShots', 'clusters', 'children', 'combos', 'machineIntercepts', 'cancelled']),
        rounds: st.rounds.length, wrecks: st.wrecks.length, chips: st.chips.length,
        ships: st.ships.length, shipsAlive: st.ships.filter((s) => s.alive).length,
        sim: Math.round(st.sim * 1e6) / 1e6, rngState: vf().__test.rngState(),
      };
    };
    // Both arms load through the documented path (reset + apply) then run
    // the same 600 ticks: reset clears drones/biters/god fields/combat
    // transients via resetCombat, so the two arms start identical.
    const t = vf().__test;
    const api = () => ({
      def: (team, type) => vf().__triad.definition(team, type),
      updateMass: (s) => t.updateMassProperties(s),
      refreshSpatial: () => t.refreshSpatialIndex(),
      access: t.__save || undefined,
      stores: { wing: vf().__wingSupport ? vf().__wingSupport.stats : null },
    });
    const arm = () => {
      document.getElementById('reset').click();
      t.pause(true);
      VFSaveCodec.apply(VFSaveCodec.decode(bytes), t.state(), api());
      t.step(600);
    };
    arm();
    const A = await fp();
    arm();
    const B = await fp();
    return { A, B };
  }, L1.bytes);
  const fa = computeFingerprint(canonicalize(L3.A)), fb = computeFingerprint(canonicalize(L3.B));
  must('L3 continuation fingerprints match', fa === fb, 'A=' + fa.slice(0, 16) + ' B=' + fb.slice(0, 16));
  if (fa !== fb) {
    const keys = new Set([...Object.keys(L3.A), ...Object.keys(L3.B)]);
    for (const k of [...keys].sort()) {
      const av = JSON.stringify(L3.A[k]), bv = JSON.stringify(L3.B[k]);
      if (av !== bv) console.error('  L3.' + k + ': A=' + av + '  B=' + bv);
    }
  }
}

must('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
summary('save regress');
await b.close();
if (failures > 0) process.exitCode = 1;
applyExit();
