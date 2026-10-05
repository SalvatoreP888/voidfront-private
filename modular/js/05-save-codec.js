/* Voidfront save-codec.js — VF-020 SaveCodec.
 *
 * Pure, DOM-free battle save format. No document/window/canvas/navigator
 * access; loadable as a classic script (sets globalThis.VFSaveCodec), via
 * require() (module.exports), or in tests. Depends only on the
 * engine-core.js boundary (entity refs, canonicalization); falls back to
 * local implementations when VFEngineCore is absent so Node unit tests can
 * load this file alone.
 *
 * Format (JSON):
 *   { magic:'VF-SAVE', schema:1, game:'Voidfront Terran Bulwark 1.0',
 *     savedAt:{tick, sim}, rng, idNext,
 *     globals:{...}, templates:{...}, ships:[], rounds:[], wrecks:[],
 *     chips:[], groups:[], sites:[], bodies:[], rocks:[], statics:[],
 *     pending:[] }
 *
 * Coverage (master plan E3 / VF-020): schema+game versions, seed/RNG state,
 * factions, campaign sites, timers, stable IDs + generations, ships, shield
 * banks, voxel changes, projectiles, wreck state, orders, pending actions.
 *
 * Deliberately omitted (purely visual / per-tick transients, rebuilt):
 *   spatial grids (sg/tactical/rg/debrisGrid — rebuilt via
 *   __test.refreshSpatialIndex), shipsById (rebuilt), targeting claims
 *   (cleared), damageBatch (empty at a committed tick), particles/events
 *   (visual/log), hitEffects/combatRange overlays, mount `nearby`/`livePD`
 *   scratch, site `_staticMark`, template cache identity.
 * Static definitions (ship `d`, shared model templates) are re-resolved by
 * (team,type) key at load; per-battle template voxel bases ride in
 * `templates` so loads never depend on cache warmth.
 *
 * Capture at a committed tick: call capture() while paused with no compute
 * transaction in flight (the gate asserts CPU idle). Derived indices are
 * reconstructed by apply(), never serialized.
 */
(function (root, factory) {
  'use strict';
  var api = factory(root && root.VFEngineCore);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (typeof define === 'function' && define.amd) define([], function () { return api; });
  else root.VFSaveCodec = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function (core) {
  'use strict';

  var MAGIC = 'VF-SAVE';
  var SCHEMA_VERSION = 1;
  var GAME_VERSION = 'Voidfront Terran Bulwark 1.0';

  function canonicalize(v) {
    if (core && core.canonicalize) return core.canonicalize(v);
    if (Array.isArray(v)) return v.map(canonicalize);
    if (v && typeof v === 'object') {
      if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(v)) return v;
      var out = {}, ks = Object.keys(v).sort();
      for (var i = 0; i < ks.length; i++) out[ks[i]] = canonicalize(v[ks[i]]);
      return out;
    }
    return v;
  }
  function makeRef(kind, id) {
    if (core && core.entityRef) return core.entityRef(kind, id);
    return { __ref: kind, id: id };
  }

  function fail(code, what) {
    var e = new Error('VF-SAVE[' + code + ']: ' + what);
    e.code = code;
    throw e;
  }

  // ---- generic freeze -------------------------------------------------------
  // Plain-data deep copy. Entity-shaped values (numeric id + ship/group
  // traits) become {__ref,id}; TypedArrays become {__typed,data}; Sets become
  // {__set}; Maps/functions/undefined are dropped (never valid save data).
  function isEntityLike(v) {
    return !!(v && typeof v === 'object' && !Array.isArray(v) &&
      typeof v.id === 'number' &&
      (typeof v.alive === 'boolean' || Array.isArray(v.members) ||
        typeof v.commandSite !== 'undefined' || typeof v.type === 'string'));
  }
  function entityKindOf(v) {
    if (Array.isArray(v.members) || typeof v.commandSite !== 'undefined') return 'group';
    return 'ship';
  }
  function typedName(a) {
    if (typeof Uint8Array !== 'undefined' && a instanceof Uint8Array) return 'u8';
    if (typeof Int8Array !== 'undefined' && a instanceof Int8Array) return 'i8';
    if (typeof Uint16Array !== 'undefined' && a instanceof Uint16Array) return 'u16';
    if (typeof Int16Array !== 'undefined' && a instanceof Int16Array) return 'i16';
    if (typeof Uint32Array !== 'undefined' && a instanceof Uint32Array) return 'u32';
    if (typeof Float32Array !== 'undefined' && a instanceof Float32Array) return 'f32';
    if (typeof Float64Array !== 'undefined' && a instanceof Float64Array) return 'f64';
    return 'u8';
  }
  function freezePlain(v) {
    if (v === null || v === undefined) return null;
    var t = typeof v;
    if (t === 'number') { if (v === Infinity) return { __number: 'Infinity' }; if (v === -Infinity) return { __number: '-Infinity' }; return v; }
    if (t === 'string' || t === 'boolean') return v;
    if (t === 'function') return undefined;
    if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(v)) {
      return { __typed: typedName(v), data: Array.from(v) };
    }
    if (Array.isArray(v)) {
      var a = [];
      for (var i = 0; i < v.length; i++) {
        var f = freezePlain(v[i]);
        a.push(f === undefined ? null : f);
      }
      return a;
    }
    if (v instanceof Set) {
      var s = [];
      v.forEach(function (x) { s.push(freezePlain(x)); });
      return { __set: s };
    }
    if (v instanceof Map) return undefined; // transient index: rebuilt, never stored
    if (t === 'object') {
      if (isEntityLike(v)) return makeRef(entityKindOf(v), v.id);
      var o = {}, ks = Object.keys(v);
      for (var k = 0; k < ks.length; k++) {
        var fv = freezePlain(v[ks[k]]);
        if (fv !== undefined) o[ks[k]] = fv;
      }
      return o;
    }
    return undefined;
  }
  function thawTyped(m) {
    var d = m.data || [];
    switch (m.__typed) {
      case 'i8': return Int8Array.from(d);
      case 'u16': return Uint16Array.from(d);
      case 'i16': return Int16Array.from(d);
      case 'u32': return Uint32Array.from(d);
      case 'f32': return Float32Array.from(d);
      case 'f64': return Float64Array.from(d);
      default: return Uint8Array.from(d);
    }
  }
  // Thaw plain data. resolve(id) maps a ship/group id to the live object or
  // null; unresolvable refs become null (documented, never fabricated).
  function thawPlain(v, resolve) {
    if (v === null || v === undefined) return v;
    var t = typeof v;
    if (t === 'number' || t === 'string' || t === 'boolean') return v;
    if (Array.isArray(v)) return v.map(function (x) { return thawPlain(x, resolve); });
    if (t === 'object') {
      if (v.__number === 'Infinity') return Infinity;
      if (v.__number === '-Infinity') return -Infinity;
      if (typeof v.__typed === 'string' && Array.isArray(v.data)) return thawTyped(v);
      if (Array.isArray(v.__set)) return new Set(v.__set);
      if (v.__ref === 'ship' || v.__ref === 'group' || v.__ref === 'site') {
        return (resolve ? resolve(v.__ref, v.id) : null);
      }
      var o = {}, ks = Object.keys(v);
      for (var k = 0; k < ks.length; k++) o[ks[k]] = thawPlain(v[ks[k]], resolve);
      return o;
    }
    return null;
  }

  function assertFinite(n, what) {
    if (typeof n !== 'number' || !Number.isFinite(n)) fail('VF_SAVE_FINITE', what + ' is not finite');
  }

  // ---- voxel state ----------------------------------------------------------
  var VOX_ARRAYS = ['mat', 'hp', 'top', 'role'];
  function freezeVox(v) {
    if (!v) return null;
    var o = {
      nx: v.nx, ny: v.ny, nz: v.nz, cs: v.cs, plane: v.plane,
      count: v.count, dirty: !!v.dirty, version: v.version | 0,
      team: v.team, totalHP: v.totalHP,
      factionStyle: v.factionStyle, rendition: v.rendition,
    };
    for (var i = 0; i < VOX_ARRAYS.length; i++) {
      var a = v[VOX_ARRAYS[i]];
      o[VOX_ARRAYS[i]] = (a && typeof a.length === 'number') ? freezePlain(a) : null;
    }
    if (v.roles && typeof v.roles === 'object' && !Array.isArray(v.roles)) {
      var r = {};
      for (var k of Object.keys(v.roles)) r[k] = v.roles[k];
      o.roles = r;
    }
    return o;
  }
  function thawVox(m) {
    if (!m) return null;
    var o = {
      nx: m.nx, ny: m.ny, nz: m.nz, cs: m.cs, plane: m.plane,
      count: m.count, dirty: true, version: (m.version | 0) + 1,
      team: m.team, totalHP: m.totalHP,
      factionStyle: m.factionStyle, rendition: m.rendition,
      sprite: null, roles: m.roles ? Object.assign({}, m.roles) : undefined,
    };
    for (var i = 0; i < VOX_ARRAYS.length; i++) {
      o[VOX_ARRAYS[i]] = m[VOX_ARRAYS[i]] ? thawTyped(m[VOX_ARRAYS[i]]) : null;
    }
    return o;
  }

  // ---- ships ----------------------------------------------------------------
  // Static definition (`d`) and shared template (`model`) are re-resolved by
  // (team,type); everything else rides in the snapshot.
  var SHIP_SKIP = {
    d: 1, model: 1, group: 1, target: 1, order: 1, vox: 1,
    shieldBanks: 1, systems: 1, aiVel: 1, homeStart: 1,
    arsenal: 1, extraArsenal: 1, hangar: 1,
  };
  function freezeOrder(o) {
    if (!o) return null;
    if (o.kind === 'attack' && typeof o.id === 'number') return { kind: 'attack', id: o.id };
    if (o.kind === 'move' && typeof o.x === 'number' && typeof o.y === 'number') {
      return { kind: 'move', x: o.x, y: o.y };
    }
    var f = freezePlain(o);
    return (f && typeof f === 'object') ? f : null;
  }
  function freezeAiVel(v) {
    if (!v) return null;
    return { vx: v.vx, vy: v.vy };
  }
  function freezeHomeStart(h) {
    if (!h) return null;
    return {
      x: h.x, y: h.y,
      site: (h.site && typeof h.site === 'object') ? h.site.id : h.site,
    };
  }
  function freezeMount(m, roundIndices) {
    if (!m) return null;
    var o = {};
    for (var k of Object.keys(m)) {
      if (k === 'nearby' || k === 'livePD') continue; // per-tick scratch: rebuilt
      if (k === 'target') {
        if (roundIndices && roundIndices.has(m.target)) o.targetRoundIndex = roundIndices.get(m.target);
        o.targetId = (m.target && typeof m.target === 'object') ? (typeof m.target.id === 'number' ? m.target.id : null) : (m.target || null);
        continue;
      }
      var f = freezePlain(m[k]);
      if (f !== undefined) o[k] = f;
    }
    if (typeof m.targetGen !== 'undefined') o.targetGen = m.targetGen; // VF-008 generation guard
    if (typeof m.targetId === 'number' && typeof o.targetId === 'undefined') o.targetId = m.targetId;
    return o;
  }
  function freezeArsenal(a, roundIndices) {
    if (!a) return null;
    var o = { scan: a.scan, nearby: Array.isArray(a.nearby) ? a.nearby.map(function (s) { return makeRef('ship', s.id); }) : [] };
    if (a.cfg !== undefined) o.cfg = freezePlain(a.cfg);
    if (Array.isArray(a.mounts)) o.mounts = a.mounts.map(function (m) { return freezeMount(m, roundIndices); });
    if (typeof a.integrityRef !== 'undefined') o.integrityRef = a.integrityRef;
    if (typeof a.integrityVersion !== 'undefined') o.integrityVersion = a.integrityVersion;
    return o;
  }
  // Full template state (model shared across ships of a team/type): voxel
  // arrays plus static extras the sim reads live (guns, massProps,
  // terranMounts, key). Render caches (sprite) are dropped and rebuilt.
  function freezeTemplate(m) {
    if (!m) return null;
    var o = {};
    for (var k of Object.keys(m)) {
      if (k === 'sprite') continue;
      var f = freezePlain(m[k]);
      if (f !== undefined) o[k] = f;
    }
    return o;
  }
  function thawTemplate(m, resolve) {
    if (!m) return null;
    var o = {};
    for (var k of Object.keys(m)) o[k] = thawPlain(m[k], resolve);
    if (!o.sprite) o.sprite = null;
    if (Object.prototype.hasOwnProperty.call(m, 'dirty')) o.dirty = !!o.dirty;
    return o;
  }
  function freezeShip(s, roundIndices) {
    assertFinite(s.x, 'ship#' + s.id + '.x'); assertFinite(s.y, 'ship#' + s.id + '.y');
    assertFinite(s.vx, 'ship#' + s.id + '.vx'); assertFinite(s.vy, 'ship#' + s.id + '.vy');
    var o = {};
    var extraRefs = [];
    for (var k of Object.keys(s)) {
      if (SHIP_SKIP[k]) continue;
      var v = s[k];
      if (typeof v === 'function' || typeof v === 'undefined') continue;
      if (v && typeof v === 'object' && !Array.isArray(v) &&
        !(typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(v)) &&
        !(v instanceof Set) && isEntityLike(v)) {
        extraRefs.push({ key: k, kind: entityKindOf(v), id: v.id });
        continue;
      }
      var f = freezePlain(v);
      if (f !== undefined) o[k] = f;
    }
    o.targetId = (s.target && typeof s.target === 'object') ? s.target.id : null;
    o.groupId = (s.group && typeof s.group === 'object') ? s.group.id : (typeof s.group === 'number' ? s.group : null);
    o.order = freezeOrder(s.order);
    o.aiVel = freezeAiVel(s.aiVel);
    o.homeStart = freezeHomeStart(s.homeStart);
    o.vox = freezeTemplate(s.vox);
    o.shieldBanks = Array.isArray(s.shieldBanks) ? s.shieldBanks.map(function (b) {
      return { energy: b.energy, cap: b.cap, lastHit: b.lastHit, rebootUntil: b.rebootUntil, online: b.online, pulse: b.pulse };
    }) : null;
    o.systems = freezePlain(s.systems);
    o.arsenal = freezeArsenal(s.arsenal, roundIndices);
    o.extraArsenal = freezeArsenal(s.extraArsenal, roundIndices);
    o.hangar = Array.isArray(s.hangar) ? s.hangar.map(function (e) {
      if (e && typeof e === 'object' && typeof e.id === 'number') return makeRef(entityKindOf(e), e.id);
      return freezePlain(e);
    }) : [];
    if (extraRefs.length) o.__refs = extraRefs;
    return o;
  }

  // ---- other entities ---------------------------------------------------------
  function freezeRound(p) {
    assertFinite(p.x, 'round.x'); assertFinite(p.y, 'round.y');
    var o = {};
    for (var k of Object.keys(p)) {
      if (k === 'seekerTarget' || k === 'target') continue;
      var v = p[k];
      if (typeof v === 'function' || typeof v === 'undefined') continue;
      if (k === 'weapon') { o.weapon = freezePlain(v); continue; }
      var f = freezePlain(v);
      if (f !== undefined) o[k] = f;
    }
    o.targetId = typeof p.targetId === 'number' ? p.targetId : null;
    var st = p.seekerTarget;
    o.seekerTargetId = (st && typeof st === 'object') ? (typeof st.id === 'number' ? st.id : null) : (typeof st === 'number' ? st : null);
    if (p.target && typeof p.target === 'object' && typeof p.target.id === 'number' && o.targetId === null) {
      o.targetId = p.target.id;
    }
    return o;
  }
  function freezeWreck(w) {
    assertFinite(w.x, 'wreck#' + w.id + '.x'); assertFinite(w.y, 'wreck#' + w.id + '.y');
    var o = {};
    for (var k of Object.keys(w)) {
      if (k === 'vox' || k === 'model' || k === 'd') continue;
      var v = w[k];
      if (typeof v === 'function' || typeof v === 'undefined') continue;
      var f = freezePlain(v);
      if (f !== undefined) o[k] = f;
    }
    var vm = w.vox || w.model; // live invariant: wreck.vox === wreck.model
    o.vox = freezeTemplate(vm);
    o.modelKey = (w.model && w.model.team !== undefined) ? { type: w.type, team: w.team } : { type: w.type, team: w.team };
    return o;
  }
  function freezeGroup(g) {
    var o = {};
    for (var k of Object.keys(g)) {
      if (k === 'members') continue;
      var v = g[k];
      if (typeof v === 'function' || typeof v === 'undefined') continue;
      var f = freezePlain(v);
      if (f !== undefined) o[k] = f;
    }
    o.members = Array.isArray(g.members) ? g.members.map(function (m) {
      return (m && typeof m === 'object' && typeof m.id === 'number') ? m.id : m;
    }) : [];
    return o;
  }
  function freezeSite(n) {
    var o = {};
    for (var k of Object.keys(n)) {
      if (k === '_staticMark' || k === 'target') continue; // derived / ref
      var v = n[k];
      if (typeof v === 'function' || typeof v === 'undefined') continue;
      var f = freezePlain(v);
      if (f !== undefined) o[k] = f;
    }
    o.targetId = (n.target && typeof n.target === 'object' && typeof n.target.id === 'number') ? n.target.id : null;
    return o;
  }
  function freezePending(e) {
    if (!e || typeof e !== 'object') return freezePlain(e);
    var o = {};
    for (var k of Object.keys(e)) {
      if (k === 'gr') continue;
      var f = freezePlain(e[k]);
      if (f !== undefined) o[k] = f;
    }
    var gr = e.gr;
    o.groupId = (gr && typeof gr === 'object' && typeof gr.id === 'number') ? gr.id : (typeof gr === 'number' ? gr : null);
    return o;
  }

  // ---- capture ------------------------------------------------------------------
  // st: __test.state() (live refs OK — capture deep-freezes immediately).
  // aux: { rng, idNext } (rngState() + observed id high-water).
  function capture(st, aux) {
    aux = aux || {};
    if (!st || !Array.isArray(st.ships)) fail('VF_SAVE_SECTION', 'state.ships missing');
    var roundIndices = new Map(); (st.rounds || []).forEach(function (p, i) { roundIndices.set(p, i); });
    var templates = {};
    var seen = {};
    function noteTemplate(team, type, model) {
      var key = team + ':' + type;
      if (seen[key] || !model) return;
      seen[key] = 1;
      templates[key] = freezeTemplate(model);
    }
    for (var i = 0; i < st.ships.length; i++) {
      var s = st.ships[i];
      if (s && s.model) noteTemplate(s.team, s.type, s.model);
    }
    for (var w = 0; w < (st.wrecks || []).length; w++) {
      var wr = st.wrecks[w];
      if (wr && wr.model) noteTemplate(wr.team, wr.type, wr.model);
    }
    var maxId = 0;
    function track(id) { if (typeof id === 'number' && id > maxId) maxId = id; }
    st.ships.forEach(function (s) { track(s.id); });
    (st.groups || []).forEach(function (g) { track(g.id); });
    (st.wrecks || []).forEach(function (x) { track(x.id); });
    var doc = {
      magic: MAGIC, schema: SCHEMA_VERSION, game: GAME_VERSION,
      savedAt: { tick: st.tick, sim: st.sim },
      rng: typeof aux.rng === 'number' ? aux.rng : null,
      idNext: typeof aux.idNext === 'number' ? aux.idNext : maxId + 1,
      globals: {
        kills: (st.kills || []).slice(), launched: (st.launched || []).slice(),
        warpCount: (st.warpCount || null), nextWave: (st.nextWave || null),
        fortFired: st.fortFired, warWave: st.warWave,
        campaignClock: st.campaignClock, brainTimer: st.brainTimer,
        homeTimer: (st.homeTimer || []).slice(), siteCounts: (st.siteCounts || []).slice(),
        warCounters: Object.assign({}, st.warCounters),
        jumps: st.jumps, repairs: st.repairs, sectorCaptures: st.sectorCaptures,
        owner: st.owner, capture: st.capture, focusSite: st.focusSite,
        serialGroup: st.serialGroup, fractureSerial: st.fractureSerial,
        factionChoice: Object.assign({}, st.factionChoice),
        options: Object.assign({}, st.options),
        debris: Object.assign({}, st.debrisCleanup),
        destruction: Object.assign({}, st.destruction),
        combat: Object.assign({}, st.combatStats),
        escalation: freezePlain(st.escalationStats),
        terran: Object.assign({}, st.terranStats),
        humanTrial: st.humanTrial, arsenalTrial: st.arsenalTrial,
        mode: st.mode, labMode: !!st.labMode,
        selected: (st.selected || []).slice(),
        camera: st.camera ? { x: st.camera.x, y: st.camera.y, z: st.camera.z, tx: st.camera.tx, ty: st.camera.ty, tz: st.camera.tz } : null,
        interstellar: freezePlain(st.interstellar),
        extras: (aux.extras && typeof aux.extras === 'object') ? freezePlain(aux.extras) : null,
        wing: aux.wing ? freezePlain(aux.wing) : null,
      },
      templates: templates,
      ships: st.ships.map(function (s) { return freezeShip(s, roundIndices); }),
      rounds: (st.rounds || []).map(freezeRound),
      wrecks: (st.wrecks || []).map(freezeWreck),
      chips: (st.chips || []).map(function (c) { return freezePlain(c); }),
      groups: (st.groups || []).map(freezeGroup),
      sites: (st.sites || []).map(freezeSite),
      bodies: (st.bodies || []).map(function (b) { return freezePlain(b); }),
      rocks: (st.rocks || []).map(function (r) { return freezePlain(r); }),
      statics: (st.statics || []).map(function (r) { return r && r.station && typeof r.id === 'number' ? makeRef('site', r.id) : freezePlain(r); }),
      pending: (st.pending || []).map(freezePending),
    };
    return canonicalize(doc);
  }

  // ---- encode / decode / validate / migrate ---------------------------------------
  function encode(doc) {
    return JSON.stringify(canonicalize(doc));
  }
  function validate(doc) {
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) fail('VF_SAVE_SECTION', 'document is not an object');
    if (doc.magic !== MAGIC) fail('VF_SAVE_MAGIC', 'bad magic ' + JSON.stringify(doc.magic));
    if (doc.schema !== SCHEMA_VERSION) fail('VF_SAVE_SCHEMA', 'unsupported schema ' + JSON.stringify(doc.schema));
    if (typeof doc.game !== 'string') fail('VF_SAVE_SECTION', 'game version missing');
    if (typeof doc.rng !== 'number') fail('VF_SAVE_SECTION', 'rng missing');
    if (typeof doc.idNext !== 'number') fail('VF_SAVE_SECTION', 'idNext missing');
    var sections = ['ships', 'rounds', 'wrecks', 'chips', 'groups', 'sites', 'bodies', 'rocks', 'statics', 'pending'];
    for (var i = 0; i < sections.length; i++) {
      if (!Array.isArray(doc[sections[i]])) fail('VF_SAVE_SECTION', sections[i] + ' is not an array');
    }
    if (!doc.globals || typeof doc.globals !== 'object') fail('VF_SAVE_SECTION', 'globals missing');
    if (!doc.templates || typeof doc.templates !== 'object') fail('VF_SAVE_SECTION', 'templates missing');
    for (var s = 0; s < doc.ships.length; s++) {
      var sh = doc.ships[s];
      if (typeof sh.id !== 'number' || typeof sh.type !== 'string' || (sh.team !== 0 && sh.team !== 1)) {
        fail('VF_SAVE_ENTITY', 'ship[' + s + '] has bad id/team/type');
      }
    }
    return doc;
  }
  function decode(input) {
    var doc = input;
    if (typeof input === 'string') {
      try { doc = JSON.parse(input); }
      catch (e) { fail('VF_SAVE_JSON', 'unparseable JSON'); }
    }
    var migrated = migrate(doc);
    return validate(migrated.doc);
  }
  // Migrate legacy documents to the current schema. Returns
  // { doc, migrated, migrations[] }. Unknown future schemas are rejected.
  function migrate(doc) {
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) fail('VF_SAVE_SECTION', 'document is not an object');
    if (doc.magic !== MAGIC) fail('VF_SAVE_MAGIC', 'bad magic ' + JSON.stringify(doc.magic));
    if (doc.schema === SCHEMA_VERSION) return { doc: doc, migrated: false, migrations: [] };
    if (doc.schema === undefined && doc.version === 0) {
      var out = canonicalize(doc);
      out.magic = MAGIC;
      out.schema = SCHEMA_VERSION;
      out.game = typeof out.game === 'string' ? out.game : GAME_VERSION;
      if (typeof out.rng !== 'number' && typeof out.seed === 'number') out.rng = out.seed;
      delete out.seed;
      delete out.version;
      out.globals = out.globals || {};
      if (!out.globals.debris) out.globals.debris = { seconds: 3, fadeSeconds: 1 };
      if (!out.globals.factionChoice) out.globals.factionChoice = { 0: 'aegis', 1: 'xenohive' };
      if (!Array.isArray(out.pending)) out.pending = [];
      if (!out.templates) out.templates = {};
      return { doc: out, migrated: true, migrations: ['v0->v1'] };
    }
    fail('VF_SAVE_SCHEMA', 'unsupported schema ' + JSON.stringify(doc.schema));
  }

  // ---- apply ------------------------------------------------------------------------
  // Rebuild a live world from a decoded doc. api:
  //   { def(team,type), updateMass(ship), refreshSpatial(),
  //     access?: { setScalars, syncShips, syncRoster, setSelected, clearClaims } }
  // Array/object fields are replaced in place so existing live refs stay valid.
  // Returns { ships, rounds, wrecks, resolved, missing, scalars } for the gate.
  function replaceArray(dst, src) {
    dst.length = 0;
    for (var i = 0; i < src.length; i++) dst.push(src[i]);
    return dst;
  }
  function assignInto(dst, src) {
    if (!dst || !src) return dst;
    for (var k of Object.keys(src)) dst[k] = src[k];
    return dst;
  }
  function apply(doc, st, api) {
    validate(doc);
    api = api || {};
    // Definitions must see the saved faction before ship construction.
    if (st.factionChoice && doc.globals.factionChoice) assignInto(st.factionChoice, doc.globals.factionChoice);
    var report = { ships: 0, rounds: 0, wrecks: 0, resolved: 0, missing: 0, scalars: !!api.access };
    function resolve(kind, id) {
      var o = null;
      if (kind === 'ship') o = byShip.get(id) || null;
      else if (kind === 'group') o = byGroup.get(id) || null;
      else if (kind === 'site') o = bySite.get(id) || null;
      if (o) report.resolved++; else report.missing++;
      return o;
    }
    var byShip = new Map(), byGroup = new Map(), bySite = new Map(), storedShips = new Map(doc.ships.map(function (m) { return [m.id, m]; }));
    function thawMount(m) {
      if (!m || typeof m !== 'object') return m;
      var o = {};
      for (var k of Object.keys(m)) {
        if (k === 'targetId' || k === 'targetRoundIndex') continue;
        o[k] = thawPlain(m[k], null);
      }
      o.target = null;
      o._saveTargetId = typeof m.targetId === 'number' ? m.targetId : null;
      o._saveTargetRoundIndex = Number.isInteger(m.targetRoundIndex) ? m.targetRoundIndex : null;
      if (typeof m.targetGen !== 'undefined') o.targetGen = m.targetGen;
      return o;
    }
    function thawArsenal(a) {
      if (!a) return null;
      var o = { scan: a.scan, mounts: [], nearby: [], _saveNearby: a.nearby || [], livePD: [] };
      if (a.cfg !== undefined) o.cfg = thawPlain(a.cfg, null);
      if (Array.isArray(a.mounts)) o.mounts = a.mounts.map(thawMount);
      if (typeof a.integrityRef !== 'undefined') o.integrityRef = a.integrityRef;
      if (typeof a.integrityVersion !== 'undefined') o.integrityVersion = a.integrityVersion;
      return o;
    }
    // Pass 1: groups (empty members), sites keyed, ships keyed.
    var groups = doc.groups.map(function (g) {
      var o = thawPlain(g, null);
      o.members = [];
      byGroup.set(o.id, o);
      return o;
    });
    var sites = doc.sites.map(function (n) {
      var o = {};
      for (var k of Object.keys(n)) {
        if (k === 'targetId') continue;
        o[k] = thawPlain(n[k], null);
      }
      o.target = (typeof n.targetId === 'number') ? null : null; // linked in pass 3
      o._saveTargetId = (typeof n.targetId === 'number') ? n.targetId : null;
      bySite.set(o.id, o);
      return o;
    });
    var ships = doc.ships.map(function (m) {
      var o = {};
      for (var k of Object.keys(m)) {
        if (k === 'targetId' || k === 'groupId' || k === 'order' || k === 'aiVel' ||
          k === 'homeStart' || k === 'vox' || k === 'shieldBanks' || k === 'systems' ||
          k === 'arsenal' || k === 'extraArsenal' || k === 'hangar' || k === '__refs') continue;
        o[k] = thawPlain(m[k], resolve);
      }
      o.d = api.def ? api.def(o.team, o.type) : { team: o.team, type: o.type };
      var tkey = o.team + ':' + o.type;
      var tm = doc.templates && doc.templates[tkey];
      o.model = tm ? thawTemplate(tm, resolve) : null;
      o.order = m.order ? Object.assign({}, m.order) : null;
      o.aiVel = m.aiVel ? { vx: m.aiVel.vx, vy: m.aiVel.vy } : null;
      o.homeStart = m.homeStart ? Object.assign({}, m.homeStart) : null;
      o.shieldBanks = Array.isArray(m.shieldBanks) ? m.shieldBanks.map(function (b) {
        return { energy: b.energy, cap: b.cap, lastHit: b.lastHit, rebootUntil: b.rebootUntil, online: b.online, pulse: b.pulse };
      }) : null;
      o.systems = m.systems ? thawPlain(m.systems, null) : null;
      o.arsenal = thawArsenal(m.arsenal);
      o.extraArsenal = thawArsenal(m.extraArsenal);
      o.hangar = Array.isArray(m.hangar) ? m.hangar.map(function (e) {
        if (e && typeof e === 'object' && (e.__ref === 'ship' || e.__ref === 'group')) return resolve(e.__ref, e.id);
        return thawPlain(e, resolve);
      }).filter(function (e) { return e !== null && e !== undefined; }) : [];
      o.vox = m.vox ? thawTemplate(m.vox, resolve) : null;
      o._saveRefs = m.__refs || null;
      o._saveGroupId = (typeof m.groupId === 'number') ? m.groupId : null;
      o._saveTargetId = (typeof m.targetId === 'number') ? m.targetId : null;
      byShip.set(o.id, o);
      return o;
    });
    // Pass 2: link ships (id order — matches ordered CPU iteration).
    ships.sort(function (a, b) { return a.id - b.id; });
    for (var si = 0; si < ships.length; si++) {
      var s = ships[si];
      // Nested weapon references may point to later ships in iteration order.
      var stored = storedShips.get(s.id);
      for (var field of ['ancient', 'brood', 'interceptor']) if (stored && stored[field]) s[field] = thawPlain(stored[field], resolve);
      s.target = (typeof s._saveTargetId === 'number') ? (byShip.get(s._saveTargetId) || null) : null;
      if (typeof s._saveTargetId === 'number') { if (s.target) report.resolved++; else report.missing++; }
      s.group = (typeof s._saveGroupId === 'number') ? (byGroup.get(s._saveGroupId) || null) : null;
      if (s.group) {
        report.resolved++;
        if (s.group.members.indexOf(s) < 0) s.group.members.push(s);
      } else if (typeof s._saveGroupId === 'number') report.missing++;
      if (Array.isArray(s._saveRefs)) {
        for (var ri = 0; ri < s._saveRefs.length; ri++) {
          var r = s._saveRefs[ri];
          s[r.key] = resolve(r.kind, r.id);
        }
      }
      if (s.homeStart && typeof s.homeStart.site === 'number') {
        s.homeStart.site = bySite.get(s.homeStart.site) || s.homeStart.site;
      }
      delete s._saveRefs; delete s._saveGroupId; delete s._saveTargetId;
      if (api.updateMass) { try { api.updateMass(s); } catch (e) { /* keep stored mass props */ } }
    }
    // Pass 2b: group member lists authoritative from snapshot (id order).
    var memberByGroup = {};
    for (var gi = 0; gi < doc.groups.length; gi++) {
      memberByGroup[doc.groups[gi].id] = doc.groups[gi].members || [];
    }
    for (var gj = 0; gj < groups.length; gj++) {
      var g = groups[gj], want = memberByGroup[g.id] || [];
      g.members.length = 0;
      for (var mi = 0; mi < want.length; mi++) {
        var ms = byShip.get(want[mi]);
        if (ms) { g.members.push(ms); if (ms.group !== g) ms.group = g; }
        else report.missing++;
      }
    }
    // Pass 3: rounds / wrecks / chips / pending (all ids resolvable now).
    var rounds = doc.rounds.map(function (m) {
      var o = {};
      for (var k of Object.keys(m)) {
        if (k === 'targetId' || k === 'seekerTargetId') continue;
        o[k] = thawPlain(m[k], resolve);
      }
      // Legacy JSON saves converted an infinite fuse to null.
      if (m.fuse === null) o.fuse = Infinity;
      o.targetId = (typeof m.targetId === 'number') ? m.targetId : null;
      o.seekerTarget = (typeof m.seekerTargetId === 'number') ? (byShip.get(m.seekerTargetId) || null) : null;
      if (typeof m.seekerTargetId === 'number') { if (o.seekerTarget) report.resolved++; else report.missing++; }
      return o;
    });
    // All hulls and ordered rounds now exist. Restore battery targets only here.
    for (var ship of ships) for (var arsenal of [ship.arsenal, ship.extraArsenal]) {
      if (!arsenal) continue;
      arsenal.nearby = arsenal._saveNearby.map(function (ref) { return resolve(ref.__ref, ref.id); }).filter(Boolean); delete arsenal._saveNearby;
      for (var mount of arsenal.mounts) {
        var savedIndex = mount._saveTargetRoundIndex;
        var target = savedIndex !== null ? rounds[savedIndex] : byShip.get(mount._saveTargetId);
        if (savedIndex !== null && target && typeof mount.targetGen === 'number' && mount.targetGen !== (target._gen || 0)) target = null;
        mount.target = target || null;
        if (target) report.resolved++; else if (savedIndex !== null || mount._saveTargetId !== null) report.missing++;
        delete mount._saveTargetId; delete mount._saveTargetRoundIndex;
      }
    }
    var wrecks = doc.wrecks.map(function (m) {
      var o = {};
      for (var k of Object.keys(m)) {
        if (k === 'vox' || k === 'modelKey') continue;
        o[k] = thawPlain(m[k], resolve);
      }
      o.d = api.def ? api.def(o.team, o.type) : { team: o.team, type: o.type };
      var one = m.vox ? thawTemplate(m.vox, resolve) : null;
      o.vox = one; o.model = one; // live invariant: wreck.vox === wreck.model
      return o;
    });
    var chips = doc.chips.map(function (c) { return thawPlain(c, null); });
    var pending = doc.pending.map(function (e) {
      var o = {};
      for (var k of Object.keys(e)) {
        if (k === 'groupId') continue;
        o[k] = thawPlain(e[k], resolve);
      }
      o.gr = (typeof e.groupId === 'number') ? (byGroup.get(e.groupId) || null) : null;
      return o;
    });
    for (var ti = 0; ti < sites.length; ti++) {
      var n = sites[ti];
      n.target = (typeof n._saveTargetId === 'number') ? (byShip.get(n._saveTargetId) || null) : null;
      delete n._saveTargetId;
    }
    var bodies = (doc.bodies || []).map(function (b) { return thawPlain(b, null); });
    var rocks = (doc.rocks || []).map(function (r) { return thawPlain(r, null); });
    var statics = (doc.statics || []).map(function (r) {
      // Older saves mislabeled station references as ships. This field only
      // contains static bodies; resolve legacy station ids against the sites.
      if (r && r.__ref === 'ship' && bySite.has(r.id)) return bySite.get(r.id);
      return thawPlain(r, resolve);
    });

    // Commit into the live world in place (keeps existing refs valid).
    replaceArray(st.ships, ships);
    replaceArray(st.rounds, rounds);
    replaceArray(st.wrecks, wrecks);
    replaceArray(st.chips, chips);
    replaceArray(st.groups, groups);
    replaceArray(st.sites, sites);
    replaceArray(st.bodies, bodies);
    replaceArray(st.rocks, rocks);
    replaceArray(st.statics, statics);
    replaceArray(st.pending, pending);
    var G = doc.globals || {};
    if (Array.isArray(G.kills) && st.kills) replaceArray(st.kills, G.kills);
    if (Array.isArray(G.launched) && st.launched) replaceArray(st.launched, G.launched);
    if (Array.isArray(G.homeTimer) && st.homeTimer) replaceArray(st.homeTimer, G.homeTimer);
    if (Array.isArray(G.siteCounts) && st.siteCounts) replaceArray(st.siteCounts, G.siteCounts);
    if (Array.isArray(G.warpCount) && st.warpCount) replaceArray(st.warpCount, G.warpCount);
    if (Array.isArray(G.nextWave) && st.nextWave) replaceArray(st.nextWave, G.nextWave);
    if (st.warCounters && G.warCounters) assignInto(st.warCounters, G.warCounters);
    if (st.factionChoice && G.factionChoice) assignInto(st.factionChoice, G.factionChoice);
    if (st.options && G.options) assignInto(st.options, G.options);
    if (st.debrisCleanup && G.debris) assignInto(st.debrisCleanup, G.debris);
    if (st.destruction && G.destruction) assignInto(st.destruction, G.destruction);
    if (st.combatStats && G.combat) assignInto(st.combatStats, G.combat);
    if (st.escalationStats && G.escalation) assignInto(st.escalationStats, thawPlain(G.escalation, null));
    if (st.terranStats && G.terran) assignInto(st.terranStats, G.terran);
    if (st.interstellar && G.interstellar) assignInto(st.interstellar, thawPlain(G.interstellar, null));
    if (st.camera && G.camera) assignInto(st.camera, G.camera);
    var scalars = { sim: doc.savedAt.sim, tick: doc.savedAt.tick, seed: doc.rng, id: doc.idNext };
    if (typeof G.fortFired === 'number') st.fortFired = G.fortFired;
    if (typeof G.warWave === 'number') st.warWave = G.warWave;
    if (typeof G.campaignClock === 'number') st.campaignClock = G.campaignClock;
    if (typeof G.brainTimer === 'number') st.brainTimer = G.brainTimer;
    if (typeof G.jumps === 'number') st.jumps = G.jumps;
    if (typeof G.repairs === 'number') st.repairs = G.repairs;
    if (typeof G.sectorCaptures === 'number') st.sectorCaptures = G.sectorCaptures;
    if (typeof G.owner === 'number') st.owner = G.owner;
    if (typeof G.capture === 'number') st.capture = G.capture;
    if (typeof G.focusSite === 'number') st.focusSite = G.focusSite;
    if (typeof G.serialGroup === 'number') st.serialGroup = G.serialGroup;
    if (typeof G.fractureSerial === 'number') st.fractureSerial = G.fractureSerial;
    if (typeof G.humanTrial === 'boolean') st.humanTrial = G.humanTrial;
    if (api.stores && api.stores.wing && G.wing) assignInto(api.stores.wing, thawPlain(G.wing, null));
    if (typeof G.arsenalTrial === 'boolean') st.arsenalTrial = G.arsenalTrial;
    if (typeof G.labMode === 'boolean') st.labMode = G.labMode;
    if (typeof G.mode === 'string') st.mode = G.mode;
    if (api.access) {
      // Full scalar + index restore. Accessors run inside the 03-main.js
      // closure (see _scratch/apply_vf019.py hunk): sets the `let` bindings
      // (sim/tick/seed/id/mode/labMode) that live refs cannot reach, rebuilds
      api.access.setScalars({ sim: scalars.sim, tick: scalars.tick, seed: scalars.seed, id: scalars.id, mode: G.mode, labMode: !!G.labMode });
      api.access.setExtra(G.extras);
      api.access.syncShips(st.ships);
      api.access.syncRoster(st.ships);
      api.access.setSelected(Array.isArray(G.selected) ? G.selected : []);
      api.access.clearClaims();
    } else {
      // Best effort without the hook: st.* assignments below only affect the
      // state() copy for scalars captured by value. Documented limitation;
      // the gate skips strict continuation when access is absent.
      report.scalars = false;
    }
    if (api.refreshSpatial) { try { api.refreshSpatial(); } catch (e) { /* non-fatal */ } }
    report.ships = ships.length; report.rounds = rounds.length; report.wrecks = wrecks.length;
    return report;
  }

  return {
    MAGIC: MAGIC,
    SCHEMA_VERSION: SCHEMA_VERSION,
    GAME_VERSION: GAME_VERSION,
    capture: capture,
    encode: encode,
    decode: decode,
    validate: validate,
    migrate: migrate,
    apply: apply,
    _freeze: { ship: freezeShip, round: freezeRound, wreck: freezeWreck, group: freezeGroup, site: freezeSite, pending: freezePending, plain: freezePlain, vox: freezeVox, template: freezeTemplate, thawTemplate: thawTemplate },
  };
}));
