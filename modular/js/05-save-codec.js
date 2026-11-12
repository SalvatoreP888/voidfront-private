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
 *   __test.refreshSpatialIndex), shipsById (rebuilt), damageBatch (empty at
 *   a committed tick), particles/events
 *   (visual/log), hitEffects/combatRange overlays, mount `nearby`/`livePD`
 *   scratch, site `_staticMark`, template cache identity.
 * Schema-2 player saves retain targeting claims and reachable removed
 * ships/groups/projectiles without restoring them into active actor arrays.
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
  var v2 = root && root.VF2Core;
  if (!v2 && typeof module !== 'undefined' && module.exports) v2 = require('./06-v2-core.js');
  var fleets = root && root.VFSciFiFleets;
  if (!fleets && typeof module !== 'undefined' && module.exports) fleets = require('./33-sci-fi-fleets.js');
  var nodeTuning=typeof module!=='undefined'&&module.exports?require('./57-fleet-balance.js'):null;
  var tuning=function(){return root && root.VFFleetBalance || nodeTuning;};
  var api = factory(root && root.VFEngineCore, v2, fleets, tuning);
  // Reuse this exact validator inside a Blob worker, including standalone HTML.
  api.workerSource = function () { var balance=tuning();return "(()=>{const balance="+(balance?balance.workerSource():'null')+";return (" + factory.toString() + ")(null,null," + (fleets ? fleets.workerSource() : 'null') + ",()=>balance);})()"; };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (typeof define === 'function' && define.amd) define([], function () { return api; });
  else root.VFSaveCodec = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function (core, v2, fleets, tuning) {
  'use strict';

  var MAGIC = 'VF-SAVE';
  var SCHEMA_VERSION = 1;
  var GAME_VERSION = 'Voidfront Terran Bulwark 1.0';
  var COMPACT_SCHEMA_VERSION = 2;
  var RIGID_SCHEMA_VERSION = 3;
  function isCompact(doc) { return doc.schema === COMPACT_SCHEMA_VERSION || doc.schema === RIGID_SCHEMA_VERSION; }
  var COMPACT_ENCODING = 'le-base64-chunks-1';
  // Largest recorded sustained save is 118,910,410 bytes (VF-041). Generous
  // explicit limits protect imports without reducing any simulation actor cap.
  var IMPORT_LIMITS = Object.freeze({ maxInputBytes:256*1048576, maxOutputBytes:512*1048576,
    maxDecodedBytes:512*1048576, maxNodes:64000000, maxEntities:1000000 });
  function importLimits(options) {
    var out = Object.assign({}, IMPORT_LIMITS, options || {});
    for (var key of Object.keys(IMPORT_LIMITS)) if (!Number.isSafeInteger(out[key]) || out[key] < 1) fail('VF_SAVE_LIMIT', 'invalid import limit ' + key);
    return out;
  }
  function budgetError(what, limit) {
    fail('VF_SAVE_LIMIT', what + ' exceeds the import limit (' + limit.toLocaleString() + '). Increase importLimits for a trusted larger battle.');
  }
  var compactCapture = false, compactContext = null;
  function noteRetainedShip(v) {
    if (compactContext && v && v.alive === false && !v.isWreck && v.model && v.d && Number.isSafeInteger(v.id) && !compactContext.active.has(v)) compactContext.ships.set(v.id, v);
  }
  function noteRetainedGroup(v) {
    if(compactContext&&v&&Number.isSafeInteger(v.id)&&Array.isArray(v.members)&&!compactContext.activeGroups.has(v))compactContext.groups.set(v.id,v);
  }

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
    if (typeof Int32Array !== 'undefined' && a instanceof Int32Array) return 'i32';
    if (typeof Float32Array !== 'undefined' && a instanceof Float32Array) return 'f32';
    if (typeof Float64Array !== 'undefined' && a instanceof Float64Array) return 'f64';
    return 'u8';
  }
  function freezePlain(v) {
    if (v === null || v === undefined) return null;
    var t = typeof v;
    if (t === 'number') { if (v === Infinity) return { __number: 'Infinity' }; if (v === -Infinity) return { __number: '-Infinity' }; if (compactCapture && Number.isNaN(v)) return { __number: 'NaN' }; return v; }
    if (t === 'string' || t === 'boolean') return v;
    if (t === 'function') return undefined;
    if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(v)) {
      if (compactCapture) return v2.encodeTyped(v, typedName(v));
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
      if (isEntityLike(v)) { noteRetainedShip(v);noteRetainedGroup(v); return makeRef(entityKindOf(v), v.id); }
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
    if (typeof m.base64 === 'string') {
      if (!v2) fail('VF_SAVE_ENCODING', 'compact codec unavailable');
      return v2.decodeTyped(m);
    }
    var d = m.data || [];
    switch (m.__typed) {
      case 'i8': return Int8Array.from(d);
      case 'u16': return Uint16Array.from(d);
      case 'i16': return Int16Array.from(d);
      case 'u32': return Uint32Array.from(d);
      case 'i32': return Int32Array.from(d);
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
      if (v.__number === 'NaN') return NaN;
      if (typeof v.__typed === 'string' && (Array.isArray(v.data) || typeof v.base64 === 'string')) return thawTyped(v);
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
    if (o.kind === 'attack' && typeof o.id === 'number') return { kind: 'attack', id: o.id, ...(o.partIndex!==undefined?{partIndex:o.partIndex}:{}), ...(o.systemPriority?{systemPriority:o.systemPriority}:{}) };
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
        else if (compactContext && m.target && typeof m.target.damage === 'number' && Number.isFinite(m.target.x)) {
          if (!compactContext.rounds.has(m.target)) compactContext.rounds.set(m.target, compactContext.rounds.size);
          o.targetRetainedRoundIndex = compactContext.rounds.get(m.target);
        }
        noteRetainedShip(m.target);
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
  function freezeArsenal(a, roundIndices, owner) {
    if (!a) return null;
    var o = { scan: a.scan, nearby: Array.isArray(a.nearby) ? a.nearby.map(function (s) { noteRetainedShip(s); return makeRef('ship', s.id); }) : [] };
    if (a.cfg !== undefined) o.cfg = freezePlain(a.cfg);
    if (Array.isArray(a.mounts)) o.mounts = a.mounts.map(function (m) { return freezeMount(m, roundIndices); });
    if (typeof a.integrityRef !== 'undefined') {
      // This is an identity cache, not another hull or a rendered image.
      // Retain the live alias; a stale pre-repair hull stays independently
      // frozen so it still invalidates the cache at the same time after load.
      if (!compactCapture) o.integrityRef = a.integrityRef;
      else if (a.integrityRef && a.integrityRef === owner.vox) o.integrityRef = { __hullRef: 'vox' };
      else if (a.integrityRef && a.integrityRef === owner.model) o.integrityRef = { __hullRef: 'model' };
      else o.integrityRef = freezeTemplate(a.integrityRef);
    }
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
      // A compact snapshot has no sprite, so cache warmth is meaningless.
      // Keeping dirty would make equivalent battles differ after a redraw.
      if (k === 'sprite' || compactCapture && k === 'dirty') continue;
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
  // Damage pages reference the single saved base hull. They preserve exact
  // bytes and live metadata while avoiding copies of compartments and mounts
  // for every damaged vessel. Wrecks retain their independent full volumes.
  function freezeDamage(v, base) {
    if (!v || !base || v.nx !== base.nx || v.ny !== base.ny || v.nz !== base.nz) return freezeTemplate(v);
    var fields = {}, chunks = {};
    for (var k of Object.keys(v)) {
      if (k === 'sprite' || k === 'dirty' || k === 'mat' || k === 'hp' || k === 'top' || k === 'role') continue;
      if (v[k] === base[k]) continue;
      var value = freezePlain(v[k]);
      // Recreated component models can own different copies of identical
      // metadata. Compare their complete saved values, retaining every real
      // change (including typed-array bytes); identity alone bloats the delta
      // and makes production after load encode a different committed state.
      if (v[k] && base[k] && typeof v[k] === 'object' && typeof base[k] === 'object' &&
          JSON.stringify(canonicalize(value)) === JSON.stringify(canonicalize(freezePlain(base[k])))) continue;
      fields[k] = value;
    }
    for (var name of ['mat', 'hp', 'top', 'role']) {
      var a = v[name], b = base[name];
      if (!a || !b || a.length !== b.length) return freezeTemplate(v);
      if (a === b) continue;
      var pages = [];
      for (var start = 0; start < a.length; start += 256) {
        var end = Math.min(a.length, start + 256), changed = false;
        for (var j = start; j < end; j++) if (a[j] !== b[j]) { changed = true; break; }
        if (changed) pages.push([start, v2.encodeTyped(a.subarray(start, end), typedName(a))]);
      }
      if (pages.length) chunks[name] = pages;
    }
    return { __hullDelta: 1, fields: fields, chunks: chunks };
  }
  function thawDamage(m, base, resolve) {
    if (!m || m.__hullDelta !== 1) return thawTemplate(m, resolve);
    if (!base) fail('VF_SAVE_TEMPLATE', 'damage pages have no base hull');
    var o = Object.assign({}, base, thawPlain(m.fields, resolve), { sprite: null });
    // HP/top are always writable. Material is shared until a removal occurs.
    o.hp = base.hp.slice(); o.top = base.top.slice(); o.mat = base.mat; o.role = base.role;
    for (var name of Object.keys(m.chunks)) {
      if (!['mat', 'hp', 'top', 'role'].includes(name)) fail('VF_SAVE_VOX', 'unknown damage page field');
      if (name === 'mat' || name === 'role') o[name] = base[name].slice();
      var last = 0;
      for (var page of m.chunks[name]) {
        var offset = page[0], values = thawTyped(page[1]);
        if (!Number.isSafeInteger(offset) || offset < last || offset + values.length > o[name].length) fail('VF_SAVE_VOX', 'damage page outside hull');
        o[name].set(values, offset); last = offset + values.length;
      }
    }
    Object.defineProperty(o, 'materialShared', { value: o.mat === base.mat, writable: true, configurable: true });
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
        noteRetainedShip(v);noteRetainedGroup(v);
        extraRefs.push({ key: k, kind: entityKindOf(v), id: v.id });
        continue;
      }
      var f = freezePlain(v);
      if (f !== undefined) o[k] = f;
    }
    noteRetainedShip(s.target);
    o.targetId = (s.target && typeof s.target === 'object') ? s.target.id : null;
    noteRetainedGroup(s.group);
    o.groupId = (s.group && typeof s.group === 'object') ? s.group.id : (typeof s.group === 'number' ? s.group : null);
    o.order = freezeOrder(s.order);
    o.aiVel = freezeAiVel(s.aiVel);
    o.homeStart = freezeHomeStart(s.homeStart);
    // A recreated template can be byte-identical but have different redraw
    // metadata. Delta fields must compare with the base actually saved for
    // this class, rather than a second live instance owned by the vessel.
    var damageBase = compactContext && compactContext.bases.get(s.modelKey || s.team + ':' + s.type);
    o.vox = compactCapture ? freezeDamage(s.vox, damageBase || s.model) : freezeTemplate(s.vox);
    o.shieldBanks = Array.isArray(s.shieldBanks) ? s.shieldBanks.map(function (b) {
      return { energy: b.energy, cap: b.cap, lastHit: b.lastHit, rebootUntil: b.rebootUntil, online: b.online, pulse: b.pulse };
    }) : null;
    o.systems = freezePlain(s.systems);
    o.arsenal = freezeArsenal(s.arsenal, roundIndices, s);
    o.extraArsenal = freezeArsenal(s.extraArsenal, roundIndices, s);
    o.hangar = Array.isArray(s.hangar) ? s.hangar.map(function (e) {
      noteRetainedShip(e); noteRetainedGroup(e);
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
    noteRetainedShip(st); noteRetainedShip(p.target);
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
    if (compactCapture && w.d) o.definition = freezePlain(w.d);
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
      noteRetainedShip(m);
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
    noteRetainedShip(n.target);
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
    noteRetainedGroup(gr);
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
    function noteTemplate(team, type, model, modelKey) {
      var key = modelKey || team + ':' + type;
      if (seen[key] || !model) return;
      seen[key] = 1;
      if (compactContext) compactContext.bases.set(key, model);
      templates[key] = freezeTemplate(model);
    }
    for (var i = 0; i < st.ships.length; i++) {
      var s = st.ships[i];
      if (s && s.model) noteTemplate(s.team, s.type, s.model, s.modelKey);
    }
    for (var w = 0; w < (st.wrecks || []).length; w++) {
      var wr = st.wrecks[w];
      // Compact wrecks already own their full volume. A smaller fragment
      // must never occupy the pristine base slot of a wiped-out ship class.
      if (!compactCapture && wr && wr.model) noteTemplate(wr.team, wr.type, wr.model);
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
    if (compactContext) {
      doc.retainedShips = []; doc.retainedRounds = [];doc.retainedGroups=[];
      // References can lead to further removed ships. Save the reachable graph,
      // but keep every removed object outside the active simulation arrays.
      while (doc.retainedShips.length < compactContext.ships.size || doc.retainedRounds.length < compactContext.rounds.size || doc.retainedGroups.length<compactContext.groups.size) {
        for (var retainedShip of Array.from(compactContext.ships.values()).slice(doc.retainedShips.length)) {
          noteTemplate(retainedShip.team, retainedShip.type, retainedShip.model, retainedShip.modelKey);
          doc.retainedShips.push(freezeShip(retainedShip, roundIndices));
        }
        for (var retainedRound of Array.from(compactContext.rounds.keys()).slice(doc.retainedRounds.length)) doc.retainedRounds.push(freezeRound(retainedRound));
        for(var retainedGroup of Array.from(compactContext.groups.values()).slice(doc.retainedGroups.length))doc.retainedGroups.push(freezeGroup(retainedGroup));
      }
    }
    return canonicalize(doc);
  }
  function captureCompact(st, aux) {
    if (!v2) fail('VF_SAVE_ENCODING', 'compact codec unavailable');
    var previous = compactCapture, previousContext = compactContext; compactCapture = true;
    compactContext = { active: new Set(st.ships), activeGroups:new Set(st.groups||[]), ships: new Map(), rounds: new Map(),groups:new Map(),bases:new Map() };
    try {
      var specialistRefs = null;
      if (aux && aux.runtime && aux.roundObjects &&
          (aux.roundObjects.biters !== undefined || aux.roundObjects.ramDrones !== undefined)) {
        var ordered = aux.roundObjects, names = ['biters','ramDrones'];
        if (!names.every(function(name){return Array.isArray(ordered[name]);})) fail('VF_SAVE_SECTION','missing specialist registry');
        var changed = names.some(function(name){
          var field = name === 'biters' ? 'biter' : 'ramDrone';
          var reconstructed = (st.rounds||[]).filter(function(p){return p[field]&&!p._gone&&!p._intercepted;});
          return ordered[name].length !== reconstructed.length || ordered[name].some(function(p,i){return p!==reconstructed[i];});
        });
        if (changed) {
          // Registry order drives sequential flock steering and cleanup. Keep
          // removed entries as the same retained objects used by the allocator
          // and battery targets, rather than copying or reviving projectiles.
          var activeRounds = new Map(); (st.rounds||[]).forEach(function(p,i){activeRounds.set(p,i);});
          specialistRefs = {version:1};
          for (var name of names) specialistRefs[name] = ordered[name].map(function(p){
            if (activeRounds.has(p)) return [0,activeRounds.get(p)];
            if (!compactContext.rounds.has(p)) compactContext.rounds.set(p,compactContext.rounds.size);
            return [1,compactContext.rounds.get(p)];
          });
        }
      }
      var doc = capture(st, aux);
      doc.schema = aux && aux.extras && aux.extras.player && aux.extras.player.rules && aux.extras.player.rules.physics ? RIGID_SCHEMA_VERSION : COMPACT_SCHEMA_VERSION; doc.encoding = COMPACT_ENCODING;
      if (aux && aux.runtime) doc.runtime = freezePlain(aux.runtime);
      if (specialistRefs) doc.runtime.specialists = specialistRefs;
      if (doc.runtime && aux.roundObjects) for (var name of ['pool','retired']) {
        doc.runtime[name+'References'] = [];
        (aux.roundObjects[name] || []).forEach(function(p,i){if(compactContext.rounds.has(p))doc.runtime[name+'References'].push([i,compactContext.rounds.get(p)]);});
      }
      return doc;
    } finally { compactCapture = previous; compactContext = previousContext; }
  }

  // ---- encode / decode / validate / migrate ---------------------------------------
  function encode(doc) {
    return JSON.stringify(canonicalize(doc));
  }
  // These authoritative states must be checked in both the main thread and
  // the import worker. Keep this contract inside the codec factory so importing
  // a malformed hazard or tether cannot partially replace a running world.
  function validateDramaticState(doc) {
    var extras = doc.globals.extras || {}, rules = extras.player && extras.player.rules || {};
    if(extras.arena!==undefined){
      var a=extras.arena,b=a&&a.bounds;
      function arenaError(message){fail('VF_SAVE_ARENA',message);}
      if(!a||![1,2,3].includes(a.version)||a.map!=='open-space'||Object.keys(a).some(k=>!['version','map','bounds','winner','completedAt'].includes(k)))arenaError('incompatible arena marker');
      if(!b||Object.keys(b).length!==4||!['x','y','w','h'].every(k=>Number.isFinite(b[k]))||b.w<=0||b.h<=0||b.x<0||b.y<0||b.x+b.w>144000||b.y+b.h>84000)arenaError('invalid arena bounds');
      if(![null,0,1,'draw'].includes(a.winner)||a.winner===null&&a.completedAt!==null||a.winner!==null&&(!Number.isFinite(a.completedAt)||a.completedAt<0||a.completedAt>doc.savedAt.sim))arenaError('invalid arena outcome');
      if(!extras.v2||extras.v2.edition!=='v3'||doc.globals.labMode||doc.sites.length||doc.bodies.length||doc.rocks.length||doc.pending.length)arenaError('arena contains campaign content');
      if(a.version<3&&doc.globals.options.production||doc.globals.options.reinforce||doc.globals.options.reinforceDefender||doc.globals.options.reinforceAttacker)arenaError('arena production is enabled');
      var alive=[0,0];for(var ship of doc.ships)if(ship.alive&&!ship.isWreck&&!ship.sciFiDecoy){if(ship.transit||ship.retreating||ship.warp>0&&(a.version<3||a.winner!==null))arenaError('arena ship is leaving combat');if(ship.warp>0){var arrival=ship.arrivalFx;if(!arrival||!['x','y','heading','at','duration'].every(k=>Number.isFinite(arrival[k]))||arrival.duration<=0||arrival.duration>5||arrival.at<0||arrival.at>doc.savedAt.sim||ship.warp>arrival.duration+1e-8||Math.abs(arrival.at+arrival.duration-doc.savedAt.sim-ship.warp)>1e-7)arenaError('invalid reinforcement warp arrival');}if(ship.team===0||ship.team===1)alive[ship.team]++;}
      if(a.winner!==null&&(a.winner==='draw'?alive[0]||alive[1]:alive[1-a.winner]||!alive[a.winner]))arenaError('arena outcome disagrees with surviving fleet');
      if(a.version>=2&&a.winner!==null){
        var exotic=extras.exoticState,sciFi=extras.sciFiState,spores=sciFi&&sciFi.sporehost,conclave=sciFi&&sciFi.conclave;
        var physicalRows=[exotic&&exotic.links,exotic&&exotic.claims,spores&&spores.tendons,spores&&spores.residues,spores&&spores.colonies,conclave&&conclave.links,conclave&&conclave.boarding];
        if(doc.wrecks.some(b=>b.alive)||physicalRows.some(rows=>rows&&rows.length))arenaError('arena outcome has unresolved physical aftermath');
      }
      if(a.winner!==null){var resolving=doc.rounds.some(p=>!p._gone&&!p._intercepted)||(extras.catastropheState&&extras.catastropheState.queue||[]).length>0;for(var body of doc.ships.concat(doc.wrecks)){var c=body.catastrophe;if(body.nukeInbound&&body.nukeInbound.t>0||body.alive&&!body.isWreck&&body.dotHits?.some(d=>d.left>0&&d.damage>0)||c&&(c.reactors.some(r=>r.status==='failing'&&r.charge>0)||c.magazines.some(r=>r.status==='failing'&&r.reserve>0)||body.isWreck&&c.engines.some(r=>r.status!=='spent'&&r.charge>0&&r.health>=.25)))resolving=true;}if(resolving)arenaError('arena outcome has unresolved physical ordnance');}
    }
    var spentHulks=extras.v2 && extras.v2.spentHulks;
    if(spentHulks!==rules.spentHulks || spentHulks!==undefined && spentHulks!=='spent-hulks-v1')fail('VF_SAVE_SPENT_HULKS','incompatible spent hull cleanup');
    if(spentHulks!==undefined && (extras.v2.edition!=='v3' || rules.components!==true))fail('VF_SAVE_SPENT_HULKS','spent hull cleanup requires V3 physical component ships');
    if(extras.arenaGods!==undefined){
      var g=extras.arenaGods,kits={lance:[1.2,3.2],gravity:[.8,8],emp:[.5,2.3],scythe:[.7,1.4]};
      function godError(message){fail('VF_SAVE_ARENA',message);}
      if(!extras.arena||!g||g.version!==1||Object.keys(g).some(k=>!['version','serial','stats','fields'].includes(k))||!Number.isSafeInteger(g.serial)||g.serial<0||!g.stats||Object.keys(g.stats).length!==3||!['strikes','affected','cuts'].every(k=>Number.isSafeInteger(g.stats[k])&&g.stats[k]>=0)||!Array.isArray(g.fields)||g.fields.length>16)godError('invalid arena god state');
      var ids=new Set();for(var e of g.fields){var kit=kits[e?.kind];if(!e||!kit||Object.keys(e).some(k=>!['id','kind','x','y','ex','ey','target','radius','age','acc','hits','started','charge','duration'].includes(k))||!Number.isSafeInteger(e.id)||e.id<1||e.id>g.serial||ids.has(e.id)||!['x','y','ex','ey','radius','age','acc','charge','duration'].every(k=>Number.isFinite(e[k]))||e.x<0||e.x>144000||e.ex<0||e.ex>144000||e.y<0||e.y>84000||e.ey<0||e.ey>84000||e.radius<150||e.radius>1800||e.age<0||e.age>=kit[0]+kit[1]||e.acc<0||e.acc>kit[0]+kit[1]||e.charge!==kit[0]||e.duration!==kit[1]||typeof e.started!=='boolean'||!['human','alien','all'].includes(e.target)||!Array.isArray(e.hits)||e.hits.length>100000||e.hits.some(id=>!Number.isSafeInteger(id)||id<1)||new Set(e.hits).size!==e.hits.length)godError('invalid arena god strike');ids.add(e.id);}
      if(extras.arena.winner!==null&&g.fields.length)godError('arena outcome has unresolved god strikes');
    }
    for(var body of doc.ships.concat(doc.wrecks,doc.retainedShips || [])){
      for(var key of ['spentHulkSince','spentHulkRetiredAt','debrisHoldUntil'])if(body[key]!==undefined){
        var max=doc.savedAt.sim+(key==='debrisHoldUntil'?2+1/60:0);
        if(!Number.isFinite(body[key])||body[key]<0||body[key]>max||key==='spentHulkSince'&&(body.isWreck||body.alive&&spentHulks===undefined)||key==='spentHulkRetiredAt'&&(body.alive||body.isWreck)||key==='debrisHoldUntil'&&(!body.isWreck||body.alive&&spentHulks===undefined&&!(extras.arena?.version>=2)))fail('VF_SAVE_SPENT_HULKS','invalid spent hull timer '+key);
      }
    }
    var capitalAdvance=extras.v2 && extras.v2.capitalAdvance;
    if(capitalAdvance!==rules.capitalAdvance || capitalAdvance!==undefined && capitalAdvance!=='capital-line-v1')fail('VF_SAVE_CAPITAL_ADVANCE','incompatible capital line tactics');
    if(capitalAdvance!==undefined && (extras.v2.edition!=='v3' || rules.components!==true))fail('VF_SAVE_CAPITAL_ADVANCE','capital line tactics require V3 physical component ships');
    var hullDesigns=extras.v2 && extras.v2.hullDesigns;
    if(hullDesigns!==rules.hullDesigns || hullDesigns!==undefined && hullDesigns!=='fleet-hulls-v1')fail('VF_SAVE_HULL_DESIGNS','incompatible fleet hull design rules');
    if(hullDesigns!==undefined && (extras.v2.edition!=='v3' || rules.components!==true))fail('VF_SAVE_HULL_DESIGNS','fleet hull designs require V3 physical component ships');
    var fighterBlasters=extras.v2 && extras.v2.fighterBlasters;
    if(fighterBlasters!==rules.fighterBlasters || fighterBlasters!==undefined && fighterBlasters!=='fighter-blasters-v1')fail('VF_SAVE_FIGHTER_BLASTERS','incompatible fighter blaster rules');
    if(fighterBlasters!==undefined && (extras.v2.edition!=='v3' || rules.components!==true))fail('VF_SAVE_FIGHTER_BLASTERS','fighter blasters require V3 physical component ships');
    var nukes=extras.v2 && extras.v2.nukes;
    if(nukes!==rules.nukes || nukes!==undefined && nukes!=='nukes-v1' && nukes!=='no-nukes-v1')fail('VF_SAVE_NUKES','incompatible nuclear strike rules');
    var fighterSafety=extras.v2 && extras.v2.fighterSafety;
    if(fighterSafety!==rules.fighterSafety || fighterSafety!==undefined && fighterSafety!=='fighter-safety-v1')fail('VF_SAVE_FIGHTER_SAFETY','incompatible compact fighter ammunition safety');
    if(fighterSafety!==undefined && (extras.v2.edition!=='v3' || extras.v2.compactFighters!=='compact-fighters-v1' || rules.compactFighters!=='compact-fighters-v1' || rules.components!==true || extras.catastrophe!=='catastrophe-v1' || rules.catastrophe!=='catastrophe-v1'))fail('VF_SAVE_FIGHTER_SAFETY','fighter ammunition safety requires V3 physical compact craft');
    function error(what) { fail('VF_SAVE_DRAMATIC', what); }
    function object(v, what, allowed, required) {
      if (!v || typeof v !== 'object' || Array.isArray(v)) error('invalid ' + what);
      if (Object.keys(v).some(function(k){return allowed.indexOf(k)<0;}) || (required || allowed).some(function(k){return !Object.hasOwn(v,k);})) error('invalid fields in ' + what);
    }
    function number(v, what, min, max, integral) {
      if (!Number.isFinite(v) || v < min || v > max || integral && !Number.isSafeInteger(v)) error('invalid ' + what);
    }
    function list(v, what, max) { if (!Array.isArray(v) || v.length > max) error('invalid ' + what); }
    function choice(v, values, what) { if (values.indexOf(v)<0) error('invalid ' + what); }
    function identity(v, what, zero) { number(v,what,zero ? 0 : 1,Number.MAX_SAFE_INTEGER,true); }
    // Station guns and manual drones use negative causal emitter IDs. Their
    // attribution is independent of the positive IDs in physical body refs.
    function sourceIdentity(v, what) { number(v,what,Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER,true); }
    function string(v,what,max,empty) { if(typeof v!=='string' || v.length>max || !empty && !v.length)error('invalid '+what); }
    function bodyRef(v,what) { string(v,what,64);if(!/^[sw]:[1-9][0-9]*$/.test(v) || !Number.isSafeInteger(Number(v.slice(2))))error('invalid '+what); }
    function marker(name, version, stateName) {
      var value=extras[name], rule=rules[name];
      if (value!==undefined && value!==version || rule!==undefined && rule!==version || value!==rule) error('incompatible ' + name + ' rules');
      if (extras[stateName]!==undefined && value!==version) error(stateName+' has no rule marker');
      if (value===version && extras[stateName]===undefined) error('missing '+stateName);
      return value===version;
    }
    var catastrophe=marker('catastrophe','catastrophe-v1','catastropheState');
    var exotics=marker('exotics','exotic-v1','exoticState');
    var frontier=extras.frontier;
    if(frontier!==rules.frontier || frontier!==undefined && frontier!=='frontier-v1')error('incompatible Frontier rules');
    if(frontier && (rules.components!==true || !catastrophe))error('Frontier requires physical component magazines');
    var frontierParts={spinalMassDriver:[1.6,0,0],siegeKineticTorpedo:[0,0,0],interceptorFlakRing:[0,0,0],burstGaussBattery:[0,2,.12]};
    for(var vessel of doc.ships.concat(doc.retainedShips || [])){
      var template=doc.templates[vessel.modelKey || vessel.team+':'+vessel.type], blueprint=template && template.blueprint;
      if(!blueprint)continue;
      if(blueprint.faction==='frontier' && !frontier)error('Frontier hull has no rule marker');
      for(var partIndex=0;partIndex<blueprint.parts.length;partIndex++){
        var partKind=blueprint.parts[partIndex].kind, limits=Object.hasOwn(frontierParts,partKind) && frontierParts[partKind];
        if(!limits)continue;if(!frontier)error('Frontier mount has no rule marker');
        var mounted=vessel.componentState && vessel.componentState.mounts && vessel.componentState.mounts[partIndex];
        if(!mounted || typeof mounted.charging!=='boolean')error('invalid Frontier mount');
        object(mounted,'Frontier mount',['angle','cooldown','heat','beam','charging','charge','burstLeft','burstTimer','targetId','scanTick'],['angle','cooldown','heat','charging','charge','burstLeft','burstTimer','targetId']);
        if(mounted.scanTick!==undefined)identity(mounted.scanTick,'Frontier scan tick',true);
        number(mounted.angle,'Frontier angle',-1e9,1e9);number(mounted.cooldown,'Frontier cooldown',0,1e9);number(mounted.heat,'Frontier heat',0,1e9);
        number(mounted.charge,'Frontier charge',0,limits[0]);number(mounted.burstLeft,'Frontier burst',0,limits[1],true);number(mounted.burstTimer,'Frontier burst timer',0,limits[2]);identity(mounted.targetId,'Frontier target',true);
        if(mounted.charging && (!limits[0] || mounted.charge<=0 || mounted.burstLeft || !mounted.targetId) || mounted.burstLeft && !mounted.targetId)error('invalid Frontier mount phase');
      }
    }
    if(extras.collateralCounts!==undefined){
      if(!catastrophe&&!exotics)error('collateral counts have no expansion marker');
      list(extras.collateralCounts,'collateral counts',2);if(extras.collateralCounts.length!==2)error('invalid collateral team counts');
      for(var count of extras.collateralCounts)identity(count,'collateral count',true);
    }
    if(extras.catastrophePreferences!==undefined){
      object(extras.catastrophePreferences,'catastrophe preferences',['enabled','reducedFlash','cinematicSlowdown']);
      for(var key of ['enabled','reducedFlash','cinematicSlowdown'])if(typeof extras.catastrophePreferences[key]!=='boolean')error('invalid catastrophe preference '+key);
    }
    if(extras.cinematicState!==undefined){
      if(!catastrophe)error('cinematic timing has no catastrophe marker');
      object(extras.cinematicState,'cinematic timing',['speed','due']);number(extras.cinematicState.speed,'cinematic return speed',Number.MIN_VALUE,1e9);number(extras.cinematicState.due,'cinematic expiry',doc.savedAt.sim,1e9);
    }
    var bodies=doc.ships.concat(doc.wrecks,doc.retainedShips || []);
    if(catastrophe || exotics){
      var wreckIds=new Set();for(var wreck of doc.wrecks){identity(wreck.id,'dramatic wreck id');if(wreckIds.has(wreck.id))error('duplicate dramatic wreck id');wreckIds.add(wreck.id);}
      for(var body of bodies)if(body._gen!==undefined)identity(body._gen,'body generation',true);
      for(var round of doc.rounds.concat(doc.retainedRounds || []))if(round._gen!==undefined)identity(round._gen,'projectile generation',true);
    }
    if (!catastrophe && bodies.some(function(body){return body.catastrophe!==undefined;})) error('component hazards have no rule marker');
    if (!exotics && doc.rounds.concat(doc.retainedRounds || []).some(function(round){return round.exotic!==undefined;})) error('exotic projectile has no rule marker');
    if(catastrophe) {
      var hazardBodies=new Map();for(var ship of doc.ships.concat(doc.retainedShips || []))hazardBodies.set('s:'+ship.id,ship);for(var wreck of doc.wrecks)hazardBodies.set('w:'+wreck.id,wreck);
      var hazardSerial=0;
      function noteHazardSerial(id){var match=/^catastrophe-v1:(?:hazard:)?([0-9]+)(?::|$)/.exec(id);if(match){var value=Number(match[1]);identity(value,'failure event serial',true);hazardSerial=Math.max(hazardSerial,value);}}
      for(var body of bodies)if(body.catastrophe!==undefined) {
        var hazard=body.catastrophe,model=body.vox&&body.vox.__hullDelta!==1?body.vox:doc.templates[body.modelKey || body.team+':'+body.type];
        var cellCount=model && model.nx*model.ny*model.nz;
        object(hazard,'component hazards',['version','origin','safety','deathCommitted','reactors','magazines','engines','supports','timeline']);
        choice(hazard.version,['catastrophe-v1'],'component hazard version');bodyRef(hazard.origin,'hazard origin');choice(hazard.safety,['auto','manual'],'reactor safety');
        if(typeof hazard.deathCommitted!=='boolean')error('invalid committed death');
        var componentIds=new Set(),occupied=new Set();
        for(var key of ['reactors','magazines','engines','supports']) {
          list(hazard[key],'hazard '+key,4096);
          for(var row of hazard[key]) {
            object(row,'component failure',['uid','part','kind','x','y','rotation','indices','initialCells','initialHP','capacity','reserve','charge','status','fuse','due','bursts','health','by','sourceId','cause']);
            string(row.uid,'component uid',2048);if(componentIds.has(row.uid))error('duplicate component uid');componentIds.add(row.uid);
            identity(row.part,'hazard part',true);choice(row.kind,key==='reactors'?['reactor']:key==='magazines'?['ammo']:key==='engines'?['thruster','maneuver']:['isolationBus','blastBulkhead','ventPanel'],'hazard kind');
            for(var axis of ['x','y'])number(row[axis],'component '+axis,-1e7,1e7);
            number(row.rotation,'component rotation',0,3,true);list(row.indices,'component cells',1048576);
            for(var index of row.indices){identity(index,'component cell',true);if(cellCount && index>=cellCount || occupied.has(index))error('invalid or overlapping component cells');occupied.add(index);}
            number(row.initialCells,'initial component cells',1,1048576);number(row.initialHP,'initial component hp',Number.MIN_VALUE,1e9);
            for(var field of ['capacity','reserve','charge','fuse','due'])number(row[field],'component '+field,0,1e9);
            if(key==='supports'&&(row.capacity!==0||row.reserve!==0||row.charge!==0))error('support component stores energy');
            if(row.reserve>row.capacity+1e-8)error('component reserve exceeds capacity');
            number(row.bursts,'magazine bursts',0,Number.MAX_SAFE_INTEGER,true);number(row.health,'component health',0,1);
            number(row.by,'component attacker',-1,Number.MAX_SAFE_INTEGER,true);sourceIdentity(row.sourceId,'component source');
            choice(row.status,['stable','compromised','failing','safe','spent'],'component failure state');string(row.cause,'component cause',512,true);
          }
        }
        list(hazard.timeline,'failure timeline',512);var timelineIds=new Set();
        for(var event of hazard.timeline){
          object(event,'failure event',['id','kind','at','component','by','cause','part','x','y']);string(event.id,'failure event id',2048);if(timelineIds.has(event.id))error('duplicate failure event');timelineIds.add(event.id);noteHazardSerial(event.id);
          string(event.kind,'failure event kind',128);number(event.at,'failure event time',0,doc.savedAt.sim);string(event.component,'failure event component',2048,true);string(event.cause,'failure event cause',512,true);
          number(event.by,'failure event attacker',-1,Number.MAX_SAFE_INTEGER,true);number(event.part,'failure event part',-1,Number.MAX_SAFE_INTEGER,true);
          for(var axis of ['x','y'])number(event[axis],'failure event '+axis,-1e7,1e7);
        }
      }
      if(extras.catastropheState!==undefined) {
        var state=extras.catastropheState;
        object(state,'catastrophe state',['version','serial','queue','contacts','completed']);choice(state.version,['catastrophe-v1'],'catastrophe state version');identity(state.serial,'catastrophe serial',true);
        for(var key of ['queue','contacts','completed'])list(state[key],'catastrophe '+key,1000000);
        var eventIds=new Set(),contactIds=new Set(),completedIds=new Set();
        for(var event of state.queue){
          object(event,'pending catastrophe',['id','body','component','kind','at','energy','radius','by','sourceId','cause']);
          string(event.id,'pending catastrophe id',2048);if(eventIds.has(event.id))error('duplicate pending catastrophe');eventIds.add(event.id);noteHazardSerial(event.id);
          bodyRef(event.body,'pending catastrophe body');string(event.component,'pending catastrophe component',2048);choice(event.kind,['reactor','magazine'],'pending catastrophe kind');
          number(event.at,'pending catastrophe time',0,doc.savedAt.sim);number(event.energy,'pending catastrophe energy',0,1e9);number(event.radius,'pending catastrophe radius',Number.MIN_VALUE,1e7);
          number(event.by,'pending catastrophe attacker',-1,Number.MAX_SAFE_INTEGER,true);sourceIdentity(event.sourceId,'pending catastrophe source');string(event.cause,'pending catastrophe cause',512,true);
          var owner=hazardBodies.get(event.body),row=owner && owner.catastrophe && owner.catastrophe.reactors.concat(owner.catastrophe.magazines).find(function(r){return r.uid===event.component;});
          if(!owner || !row || row.kind!==(event.kind==='reactor'?'reactor':'ammo') || event.kind==='reactor' && (row.status!=='spent' || row.charge!==0))error('pending catastrophe contradicts its component');
        }
        for(var contact of state.contacts){
          if(!Array.isArray(contact)||contact.length!==2)error('invalid debris contact');string(contact[0],'debris contact identity',140);
          var endpoints=contact[0].split('|');if(endpoints.length!==2 || endpoints[0]===endpoints[1])error('invalid debris contact identity');for(var endpoint of endpoints)bodyRef(endpoint,'debris contact endpoint');
          if(contactIds.has(contact[0]))error('duplicate debris contact');contactIds.add(contact[0]);number(contact[1],'debris contact time',0,doc.savedAt.sim);
        }
        for(var completed of state.completed){string(completed,'completed catastrophe id',2048);if(completedIds.has(completed) || eventIds.has(completed))error('duplicate or pending completed catastrophe');completedIds.add(completed);noteHazardSerial(completed);}
        if(state.serial<hazardSerial)error('catastrophe serial precedes assigned events');
      }
    }
    if (exotics && extras.exoticState!==undefined) {
      var state=extras.exoticState;
      object(state,'exotic state',['version','serial','anchors','links','claims','mounts']);
      choice(state.version,['exotic-v1'],'exotic state version'); identity(state.serial,'exotic serial',true);
      var anchorIds=new Set(), allIds=new Set(), mountIds=new Set(), claimed=new Set(), maxId=0;
      function recordId(v,what) { identity(v,what); if(allIds.has(v))error('duplicate exotic id');allIds.add(v);maxId=Math.max(maxId,v); }
      function owner(v) { identity(v.ownerId,'exotic owner');identity(v.ownerGen,'exotic owner generation',true);identity(v.mountPart,'exotic mount part',true); }
      for (var section of ['anchors','links','claims','mounts']) list(state[section],'exotic '+section,100000);
      for(var a of state.anchors) {
        object(a,'exotic anchor',['id','kind','ownerId','ownerGen','mountPart','bodyId','bodyGen','bodyKind','cell','partIndex','pair','expires','health']);
        recordId(a.id,'anchor id');anchorIds.add(a.id);owner(a);
        choice(a.kind,['seed','hook','stitch','tag'],'anchor kind');choice(a.bodyKind,['ship','wreck'],'anchor body kind');
        identity(a.bodyId,'anchor body');identity(a.bodyGen,'anchor generation',true);identity(a.cell,'anchor cell',true);identity(a.pair,'anchor pair',true);
        if(a.pair>state.serial)error('anchor pair exceeds exotic serial');
        number(a.partIndex,'anchor part',-1,Number.MAX_SAFE_INTEGER,true);number(a.expires,'anchor expiry',0,1e9);number(a.health,'anchor health',0,1);
      }
      for(var link of state.links) {
        object(link,'exotic link',['id','kind','ownerId','ownerGen','mountPart','a','b','expires','length','charge','energy','previous'],['id','kind','ownerId','ownerGen','mountPart','a','b','expires','length','charge','energy']);
        recordId(link.id,'link id');owner(link);choice(link.kind,['corona','tether','stitch','ripcord','tidal'],'link kind');
        identity(link.a,'link anchor');identity(link.b,'link other anchor',true);
        if(!anchorIds.has(link.a) || link.b===0 && !['tether','ripcord'].includes(link.kind) || link.b!==0 && (!anchorIds.has(link.b) || link.a===link.b)) error('invalid link endpoints');
        for(var field of ['expires','length','charge','energy'])number(link[field],'link '+field,0,1e9);
        if(link.previous!==undefined) { object(link.previous,'previous filament',['ax','ay','bx','by']);for(var axis of ['ax','ay','bx','by'])number(link.previous[axis],'previous '+axis,-1e7,1e7); }
      }
      for(var claim of state.claims) {
        object(claim,'wreck claim',['id','kind','ownerId','ownerGen','mountPart','bodyId','bodyGen','bodyKind','expires','charge','angle','aimAngle','phase','energy']);
        recordId(claim.id,'claim id');owner(claim);choice(claim.kind,['periapsis'],'claim kind');choice(claim.bodyKind,['wreck'],'claimed body kind');identity(claim.bodyId,'claimed wreck');identity(claim.bodyGen,'claimed wreck generation',true);
        var key=claim.bodyId+':'+claim.bodyGen;if(claimed.has(key))error('duplicate wreck claim');claimed.add(key);
        for(var field of ['expires','energy'])number(claim[field],'claim '+field,0,1e9);
        number(claim.charge,'claim charge',0,3);number(claim.angle,'claim angle',0,Math.PI*2);number(claim.aimAngle,'claim aim angle',0,Math.PI*2);choice(claim.phase,[0],'claim phase');
      }
      for(var mount of state.mounts) {
        object(mount,'exotic mount',['ownerId','ownerGen','mountPart','kind','cooldown','charge']);owner(mount);
        choice(mount.kind,['arcFork','stormseed','coronaCage','keelhook','crossStitch','ripcord','vectorBrake','tidalYoke','periapsis'],'exotic mount kind');
        var key=mount.ownerId+':'+mount.ownerGen+':'+mount.mountPart;if(mountIds.has(key))error('duplicate exotic mount');mountIds.add(key);
        number(mount.cooldown,'mount cooldown',0,1e9);number(mount.charge,'mount charge',0,1e9);
      }
      if(state.serial<maxId)error('exotic serial precedes assigned identities');
    }
    if(exotics)for(var round of doc.rounds.concat(doc.retainedRounds || []))if(round.exotic!==undefined) {
      var payload=round.exotic;
      object(payload,'exotic projectile',['kind','ownerId','ownerGen','mountPart','serial','pair'],['kind','ownerId','ownerGen','mountPart','serial']);
      choice(payload.kind,['seed','hook','stitch','tag'],'exotic projectile kind');
      identity(payload.ownerId,'projectile owner');identity(payload.ownerGen,'projectile owner generation',true);identity(payload.mountPart,'projectile mount',true);identity(payload.serial,'projectile serial');if(payload.pair!==undefined)identity(payload.pair,'projectile pair',true);
      if(payload.serial>extras.exoticState.serial || payload.pair!==undefined && payload.pair>extras.exoticState.serial)error('projectile identity exceeds exotic serial');
    }
  }
  // VF065 uses the same pure faction validators in the host and import worker.
  // Never infer new rules from the current registry when resuming an archive.
  function validateSciFiState(doc) {
    var extras=doc.globals.extras || {}, rules=extras.player && extras.player.rules || {};
    var marker=extras.sciFi, enabled=marker==='sci-fi-v1', state=extras.sciFiState;
    function error(what) { fail('VF_SAVE_SCI_FI',what); }
    if(marker!==rules.sciFi || marker!==undefined && marker!=='sci-fi-v1')error('incompatible science-fiction fleet rules');
    if(state!==undefined && !enabled || enabled && state===undefined)error('science-fiction state and marker disagree');
    if(enabled && (rules.components!==true || extras.catastrophe!=='catastrophe-v1'))error('science-fiction fleets require physical component stores');
    var factionKeys=['synod','dominion','freeworlds','sporehost','conclave','gravetide'];
    for(var template of Object.values(doc.templates).concat(doc.wrecks.map(function(w){return w.vox;}))) {
      var bp=template && template.blueprint;
      if(!bp)continue;
      if(factionKeys.includes(bp.faction) && !enabled)error('new faction hull has no saved rule marker');
      for(var part of bp.parts || [])if(fleets && Object.hasOwn(fleets.weapons,part.kind) && !enabled)error('new faction part has no saved rule marker');
    }
    if(!enabled) {
      if(doc.ships.concat(doc.retainedShips || []).some(function(v){return v.sporehost!==undefined || v.conclave!==undefined || v.gravetidePuppet!==undefined || v.sciFiDecoy!==undefined || v.sciFiDrone!==undefined || v.sciFiSourceId!==undefined || v.sciFiExpires!==undefined || v.sciFiHullTeam!==undefined;}) || doc.rounds.concat(doc.retainedRounds || []).some(function(v){return v.sciFi!==undefined || v.sciFiGuide!==undefined || v.sporehost!==undefined || v.conclave!==undefined || v.gravetide!==undefined;}))error('new arsenal metadata has no saved rule marker');
      return;
    }
    if(!fleets || fleets.VERSION!=='sci-fi-v1' || typeof fleets.validateSnapshot!=='function')error('science-fiction fleet validator unavailable');
    try { fleets.validateSnapshot(state); } catch(e) { error(e.message); }
    for(var vessel of doc.ships.concat(doc.retainedShips || [])) {
      var template=doc.templates[vessel.modelKey || vessel.team+':'+vessel.type], blueprint=template && template.blueprint;
      var hullTeam=vessel.sciFiHullTeam;
      if(hullTeam!==undefined && (!Number.isSafeInteger(hullTeam) || hullTeam<0 || hullTeam>1))error('invalid original physical hull team');
      if(!blueprint){if(hullTeam!==undefined)error('converted hull has no saved physical blueprint');continue;}
      var originalTeam=hullTeam===undefined?vessel.team:hullTeam,originalKey=originalTeam+':'+blueprint.id;
      if(vessel.modelKey!==originalKey || template.key!==originalKey || template.team!==originalTeam)error('saved physical model key disagrees with original hull team');
      for(var index=0;index<blueprint.parts.length;index++) {
        var kind=blueprint.parts[index].kind, kit=Object.hasOwn(fleets.weapons,kind) && fleets.weapons[kind];
        if(!kit)continue;
        var mount=vessel.componentState && vessel.componentState.mounts && vessel.componentState.mounts[index];
        var balance=typeof tuning==='function'?tuning():null,limit=rules.fleetWarfare==='fleet-warfare-v1'&&balance?balance.weapon(vessel.type,kit).batteryPeriod:undefined;
        try { fleets.validateMount(mount,kit,{maxCooldown:limit}); } catch(e) { error(kind+': '+e.message); }
        if(!mount || !['angle','cooldown','heat'].every(function(k){return Number.isFinite(mount[k]);}) || mount.cooldown<0 || mount.heat<0 || mount.scanTick!==undefined && (!Number.isSafeInteger(mount.scanTick) || mount.scanTick<0))error('invalid science-fiction mount timing');
        if(mount.beam) {
          for(var field of ['x0','y0','x1','y1','left'])if(!Number.isFinite(mount.beam[field]))error('invalid science-fiction beam '+field);
          if(mount.beam.left<0 || mount.beam.at!==undefined && (!Number.isFinite(mount.beam.at) || mount.beam.at<0 || mount.beam.at>doc.savedAt.sim))error('invalid science-fiction beam timing');
        }
      }
    }
    var ships=new Map(), bodies=new Map();
    for(var vessel of doc.ships.concat(doc.retainedShips || [])){var key=vessel.id+':'+(vessel._gen || 0);ships.set(key,vessel);bodies.set('ship:'+key,vessel);}
    for(var wreck of doc.wrecks)bodies.set('wreck:'+wreck.id+':'+(wreck._gen || 0),wreck);
    function savedBlueprint(body) { return doc.templates[body.modelKey || body.team+':'+body.type] && doc.templates[body.modelKey || body.team+':'+body.type].blueprint; }
    function owner(row, kinds, optional) {
      var source=ships.get(row.ownerId+':'+row.ownerGen);
      if(!source){if(optional)return null;error('science-fiction owner reference is missing');}
      var bp=savedBlueprint(source), part=bp && bp.parts[row.mountPart];
      if(!part || !kinds.includes(part.kind))error('science-fiction effect has no matching physical mount');
      return source;
    }
    function target(row,kind) {
      var body=bodies.get((kind || row.bodyKind || 'ship')+':'+row.bodyId+':'+row.bodyGen);
      if(!body)error('science-fiction body reference is missing');return body;
    }
    function geometry(body) {
      var base=doc.templates[body.modelKey || body.team+':'+body.type];
      if(body.vox && body.vox.__hullDelta!==1)return body.vox;
      return base;
    }
    function cell(body,index) {
      var model=geometry(body), total=model && model.nx*model.ny*model.nz;
      if(!Number.isSafeInteger(index) || index<0 || !Number.isSafeInteger(total) || index>=total)error('science-fiction anchor lies outside saved physical geometry');
    }
    var decoyRows=new Map(),droneRows=new Map(),puppetRows=new Map(),gravetide=state.gravetide||fleets.byKey.gravetide.empty();
    for(var row of state.freeworlds.decoys){owner(row,['decoyScatterEmitter']);var body=target(row,'ship');if(body.sciFiDecoy!==true || body.sciFiSourceId!==row.ownerId || body.sciFiExpires!==row.expires)error('physical decoy provenance disagrees with controller');decoyRows.set(row.bodyId+':'+row.bodyGen,row);}
    for(var row of state.conclave.drones){owner(row,['latticeDroneLauncher']);var body=target(row,'ship');if(body.sciFiDrone!==true || body.sciFiSourceId!==row.ownerId || body.sciFiExpires!==row.expires)error('physical drone provenance disagrees with controller');droneRows.set(row.bodyId+':'+row.bodyGen,row);}
    for(var row of gravetide.puppets){owner(row,['requiemLash']);var body=target(row,'ship');if(body.gravetidePuppet!==true || body.sciFiSourceId!==row.ownerId || body.sciFiExpires!==row.expires)error('physical puppet provenance disagrees with controller');puppetRows.set(row.bodyId+':'+row.bodyGen,row);}
    for(var row of gravetide.channels){owner(row,['requiemLash']);target(row,'wreck');}
    for(var row of gravetide.tethers){owner(row,['censerTether']);var tetherBody=target(row,'ship');if(row.cell>=0)cell(tetherBody,row.cell);}
    for(var row of gravetide.flares){owner(row,['graveflare']);target(row,'wreck');}
    for(var body of doc.ships.concat(doc.retainedShips || [])){
      var decoy=body.sciFiDecoy,drone=body.sciFiDrone,puppet=body.gravetidePuppet,tagged=decoy!==undefined || drone!==undefined || puppet!==undefined || body.sciFiSourceId!==undefined || body.sciFiExpires!==undefined;
      if(!tagged)continue;
      if(puppet===true){
        if(decoy!==undefined || drone!==undefined || !Number.isSafeInteger(body.sciFiSourceId) || body.sciFiSourceId<1 || !Number.isFinite(body.sciFiExpires) || body.sciFiExpires<0 || body.sciFiExpires>1e9 || body.componentCustom!==true || !fleets.classes.includes(body.type))error('invalid physical puppet ship metadata');
        var puppetBp=savedBlueprint(body),puppetKey=body.id+':'+(body._gen || 0);
        if(!puppetBp || puppetBp.faction!=='gravetide' || puppetBp.shipClass!==body.type)error('physical puppet ship has a fabricated hull');
        if(body.alive!==false && !puppetRows.has(puppetKey))error('live physical puppet ship has no conserved controller owner');
        continue;
      }
      if(decoy!==undefined && decoy!==true || drone!==undefined && drone!==true || decoy===true && drone===true || decoy!==true && drone!==true || !Number.isSafeInteger(body.sciFiSourceId) || body.sciFiSourceId<1 || !Number.isFinite(body.sciFiExpires) || body.sciFiExpires<0 || body.sciFiExpires>1e9 || body.type!=='fighter' || body.componentCustom!==true)error('invalid physical auxiliary ship metadata');
      var bp=savedBlueprint(body),key=body.id+':'+(body._gen || 0);
      if(!bp || decoy===true && (bp.id!=='blocks-78a79de0e53c08f8' || bp.faction!=='freeworlds' || body.r!==4) || drone===true && (bp.faction!=='conclave' || bp.shipClass!=='fighter'))error('physical auxiliary ship has a fabricated hull');
      if(body.alive!==false && !(decoy===true?decoyRows:droneRows).has(key))error('live physical auxiliary ship has no conserved controller owner');
    }
    for(var row of state.freeworlds.disruptions){owner(row,['ionBreachTorpedo'],true);var body=target(row,'ship'),bp=savedBlueprint(body);if(!bp || bp.parts[row.partIndex]?.kind!=='reactor')error('ion disruption has no physical reactor');}
    for(var row of state.sporehost.colonies){owner(row,['breachSporePod']);var body=target(row);for(var anchor of row.anchors){cell(body,anchor.cell);var bp=savedBlueprint(body);if(anchor.partIndex>=0 && (!bp || anchor.partIndex>=bp.parts.length))error('infection anchor has no saved component');}}
    for(var row of state.sporehost.residues){owner(row,['causticBloom']);cell(target(row),row.cell);}
    for(var row of state.sporehost.tendons){owner(row,['tendonHarpoon']);cell(target(row),row.cell);}
    for(var row of state.conclave.links){owner(row,['tractorConduit']);cell(target(row),row.cell);}
    for(var row of state.conclave.boarding){owner(row,['naniteBreachPod']);cell(target(row),row.cell);}
    for(var row of state.conclave.adaptations)owner(row,['frequencyShearBeam']);
    for(var row of state.conclave.launchers)owner(row,['latticeDroneLauncher']);
    // Conserved salvage and paid repair change owned density, never the shared
    // pristine model. Read little-endian records directly in the worker, which
    // intentionally has no V2 reconstruction engine or Node Buffer dependency.
    var densities=new WeakMap();
    function density(record,total) {
      if(!record || record.__typed!=='f64' || (record.length ?? record.data?.length)!==total)error('invalid saved physical density array');
      var cached=densities.get(record);if(cached)return cached;
      var values=new Float64Array(total);
      if(Array.isArray(record.data))values.set(record.data);
      else if(typeof record.base64==='string') {
        var alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',buffer=new ArrayBuffer(8),view=new DataView(buffer),text=record.base64;
        function byte(offset){var at=Math.floor(offset/3)*4,a=alphabet.indexOf(text[at]),b=alphabet.indexOf(text[at+1]),c=alphabet.indexOf(text[at+2]),d=alphabet.indexOf(text[at+3]);return offset%3===0?(a<<2)|(b>>4):offset%3===1?((b&15)<<4)|(c>>2):((c&3)<<6)|d;}
        for(var i=0;i<total;i++){for(var j=0;j<8;j++)view.setUint8(j,byte(i*8+j));values[i]=view.getFloat64(0,true);}
      } else error('missing saved physical density bytes');
      for(var value of values)if(!Number.isFinite(value) || value<0)error('invalid finite physical density');
      densities.set(record,values);return values;
    }
    for(var body of doc.ships.concat(doc.wrecks,doc.retainedShips || [])) {
      var base=doc.templates[body.modelKey || body.team+':'+body.type];
      if(!base?.componentDensity){if(body.vox?.componentDensity)density(body.vox.componentDensity,body.vox.nx*body.vox.ny*body.vox.nz);continue;}
      var volume=base.nx*base.ny*base.nz,original=density(base.componentDensity,volume),live=body.vox?.__hullDelta===1?body.vox.fields?.componentDensity || base.componentDensity:body.vox?.componentDensity || base.componentDensity,current=density(live,volume);
      for(var i=0;i<volume;i++)if(current[i]>original[i]+1e-12)error('saved owned material exceeds pristine component density');
    }
    for(var round of doc.rounds.concat(doc.retainedRounds || [])) {
      if(round.sciFi!==undefined) {
        var payload=round.sciFi, required=['version','fleet','kind','ownerId','ownerGen','mountPart','budget'],allowed=required.concat(['shieldBlocked']);
        if(!payload || typeof payload!=='object' || Array.isArray(payload) || Object.keys(payload).some(function(k){return !allowed.includes(k);}) || required.some(function(k){return !Object.hasOwn(payload,k);}) || payload.version!=='sci-fi-v1')error('invalid science-fiction projectile fields');
        var kit=Object.hasOwn(fleets.weapons,payload.kind) && fleets.weapons[payload.kind];
        if(!kit || kit.fleet!==payload.fleet || !['ownerId','ownerGen','mountPart'].every(function(k){return Number.isSafeInteger(payload[k]) && payload[k]>=(k==='ownerId'?1:0);}) || !Number.isFinite(payload.budget) || payload.budget<0 || payload.budget>(kit.ammoCost || 0) || payload.shieldBlocked!==undefined && typeof payload.shieldBlocked!=='boolean')error('invalid science-fiction projectile resources or identity');
        owner(payload,[payload.kind],true);
      }
      for(var family of ['sporehost','conclave','gravetide'])if(round[family]!==undefined) {
        var payload=round[family],allowed=['kind','ownerId','ownerGen','mountPart','budget'];
        if(!payload || typeof payload!=='object' || Object.keys(payload).some(function(k){return !allowed.includes(k);}) || allowed.some(function(k){return !Object.hasOwn(payload,k);}) || !['ownerId','ownerGen','mountPart'].every(function(k){return Number.isSafeInteger(payload[k]) && payload[k]>=(k==='ownerId'?1:0);}) || !Number.isFinite(payload.budget) || payload.budget<0)error('invalid '+family+' delivered payload');
        var generic=round.sciFi, kit=generic && Object.hasOwn(fleets.weapons,generic.kind) && fleets.weapons[generic.kind];
        if(!generic || generic.fleet!==family || !kit || payload.kind!==(kit.payload || kit.mechanic || generic.kind) || ['ownerId','ownerGen','mountPart'].some(function(k){return payload[k]!==generic[k];}) || payload.budget>generic.budget)error('delivered payload disagrees with physical projectile');
      }
      if(round.sciFiGuide!==undefined){var guide=round.sciFiGuide;if(!round.sciFi || !guide || typeof guide!=='object' || Object.keys(guide).some(function(k){return !['targetId','turn','speed','remainingRange'].includes(k);}) || !Number.isSafeInteger(guide.targetId) || guide.targetId<1 || !['turn','speed','remainingRange'].every(function(k){return Number.isFinite(guide[k]) && guide[k]>=0;}) || guide.turn>10 || guide.remainingRange>10000 || guide.speed<=0 || guide.speed>100000)error('invalid science-fiction projectile guidance');}
    }
  }
  function validate(doc, options) {
    var limits = importLimits(options), nodes = 0, decodedBytes = 0;
    function addDecoded(bytes) { decodedBytes += bytes; if (!Number.isSafeInteger(decodedBytes) || decodedBytes > limits.maxDecodedBytes) budgetError("Decoded hull arrays", limits.maxDecodedBytes); }
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) fail('VF_SAVE_SECTION', 'document is not an object');
    if (doc.magic !== MAGIC) fail('VF_SAVE_MAGIC', 'bad magic ' + JSON.stringify(doc.magic));
    if (doc.schema !== SCHEMA_VERSION && !isCompact(doc)) fail('VF_SAVE_SCHEMA', 'unsupported schema ' + JSON.stringify(doc.schema));
    if (doc.schema === RIGID_SCHEMA_VERSION && (doc.globals?.extras?.player?.rules?.physics !== 'rigid-v2' || doc.globals?.extras?.rigid?.version !== 'rigid-v2')) fail('VF_SAVE_SECTION', 'missing rigid physics state');
    if (doc.schema !== RIGID_SCHEMA_VERSION && (doc.globals?.extras?.rigid !== undefined || doc.globals?.extras?.player?.rules?.physics !== undefined || doc.globals?.extras?.player?.rules?.systems !== undefined)) fail('VF_SAVE_SCHEMA', 'rigid physics requires schema 3');
    if (isCompact(doc) && doc.encoding !== COMPACT_ENCODING) fail('VF_SAVE_ENCODING', 'unsupported compact encoding');
    if (typeof doc.game !== 'string') fail('VF_SAVE_SECTION', 'game version missing');
    if (!Number.isSafeInteger(doc.rng)) fail('VF_SAVE_SECTION', 'rng missing');
    if (!Number.isSafeInteger(doc.idNext) || doc.idNext < 1) fail('VF_SAVE_SECTION', 'idNext missing');
    if (!doc.savedAt || !Number.isSafeInteger(doc.savedAt.tick) || doc.savedAt.tick < 0 || !Number.isFinite(doc.savedAt.sim) || doc.savedAt.sim < 0) fail('VF_SAVE_SECTION', 'invalid committed tick');
    var sections = ['ships', 'rounds', 'wrecks', 'chips', 'groups', 'sites', 'bodies', 'rocks', 'statics', 'pending'];
    for (var i = 0; i < sections.length; i++) {
      if (!Array.isArray(doc[sections[i]])) fail('VF_SAVE_SECTION', sections[i] + ' is not an array');
    }
    if (!doc.globals || typeof doc.globals !== 'object') fail('VF_SAVE_SECTION', 'globals missing');
    if (!doc.templates || typeof doc.templates !== 'object') fail('VF_SAVE_SECTION', 'templates missing');
    for (var extraSection of ['retainedShips','retainedRounds','retainedGroups']) if (doc[extraSection] !== undefined && !Array.isArray(doc[extraSection])) fail('VF_SAVE_SECTION','invalid '+extraSection);
    var entities = sections.concat(['retainedShips','retainedRounds','retainedGroups']).reduce(function(total, key){ return total + (doc[key] || []).length; }, 0);
    if (entities > limits.maxEntities) budgetError('Saved entity records', limits.maxEntities);
    // Validate before rebuilding or touching live state. Binary records are
    // checked again when decoded; page ranges cannot change a base hull's shape.
    var sizes = {u8:1,i8:1,u16:2,i16:2,u32:4,i32:4,f32:4,f64:8};
    function walk(value, depth, path) {
      if (++nodes > limits.maxNodes) budgetError('Saved values', limits.maxNodes);
      if (depth > 128) fail('VF_SAVE_SECTION', 'nested data too deep');
      if (typeof value === 'number' && !Number.isFinite(value)) fail('VF_SAVE_FINITE', 'non-finite saved value at ' + path);
      if (!value || typeof value !== 'object') return;
      // Old wreck damage writes unused HP and cache versions as NaN. Keep
      // those exact metadata values; never permit a marker in live physics.
      if (value.__number === 'NaN' && !/^\$\.wrecks\.\d+\.(hp|proxyVersion|vox\.version)$/.test(path) && !/^\$\.templates\.[01]:[a-z]+\.version$/.test(path)) fail('VF_SAVE_FINITE', 'NaN marker outside legacy wreck metadata at ' + path);
      if (value.__typed) {
        if (!Object.hasOwn(sizes,value.__typed)) fail('VF_SAVE_VOX', 'unknown array type');
        for (var typedKey of Object.keys(value)) if (typedKey === '__proto__' || typedKey === 'constructor' || typedKey === 'prototype') fail('VF_SAVE_SECTION', 'invalid data key');
        if (typeof value.base64 === 'string') {
          var pad = value.base64.endsWith('==') ? 2 : value.base64.endsWith('=') ? 1 : 0;
          if (!Number.isSafeInteger(value.length) || value.length < 0 || value.base64.length % 4 || value.base64.length / 4 * 3 - pad !== value.length * sizes[value.__typed] || /[^A-Za-z0-9+/]/.test(value.base64.slice(0,value.base64.length-pad))) fail('VF_SAVE_VOX', 'invalid binary array');
        } else if (!Array.isArray(value.data) || value.data.some(function(n){return !Number.isFinite(n);})) fail('VF_SAVE_VOX', 'invalid numeric array');
        var count = typeof value.base64 === 'string' ? value.length : value.data.length;
        nodes += count; if (nodes > limits.maxNodes) budgetError('Saved values', limits.maxNodes);
        addDecoded(count * sizes[value.__typed]);
        return;
      }
      for (var key of Object.keys(value)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') fail('VF_SAVE_SECTION', 'invalid data key');
        walk(value[key], depth + 1, path + '.' + key);
      }
    }
    walk(doc, 0, '$');
    function lengthOf(a) { return a && (Array.isArray(a.data) ? a.data.length : a.length); }
    function volume(v) {
      if (!v || !v.mat) return; // Legacy unit fixtures may contain a model stub.
      var size = v.nx * v.ny * v.nz;
      if (![v.nx,v.ny,v.nz,size].every(function(n){return Number.isSafeInteger(n)&&n>0;}) || v.plane !== v.nx*v.ny || !(v.cs>0) || lengthOf(v.mat)!==size || lengthOf(v.hp)!==size || lengthOf(v.role)!==size || lengthOf(v.top)!==v.plane) fail('VF_SAVE_VOX', 'invalid hull volume');
      if(v.mat.__typed!=='u8'||v.role.__typed!=='u8'||v.top.__typed!=='i8'||!['u8','u16'].includes(v.hp.__typed)) fail('VF_SAVE_VOX','invalid physical array types');
    }
    for (var model of Object.values(doc.templates)) volume(model);
    var ids = new Set();
    var savedShips = doc.ships.concat(isCompact(doc) ? doc.retainedShips || [] : []);
    for (var s = 0; s < savedShips.length; s++) {
      var sh = savedShips[s];
      if (s>=doc.ships.length && sh.alive!==false) fail('VF_SAVE_ENTITY','retained ship is not destroyed');
      if (!Number.isSafeInteger(sh.id) || sh.id < 1 || ids.has(sh.id) || typeof sh.type !== 'string' || (sh.team !== 0 && sh.team !== 1)) {
        fail('VF_SAVE_ENTITY', 'ship[' + s + '] has bad id/team/type');
      }
      if(sh.id>=doc.idNext)fail('VF_SAVE_ENTITY','ship allocator precedes an assigned identity');
      ids.add(sh.id);
      for (var arsenal of [sh.arsenal,sh.extraArsenal]) if (arsenal && arsenal.integrityRef && arsenal.integrityRef.__hullRef !== undefined) {
        var hullRef=arsenal.integrityRef.__hullRef;
        if (!isCompact(doc) || !['vox','model'].includes(hullRef) || hullRef==='vox'&&!sh.vox) fail('VF_SAVE_VOX','invalid weapon integrity hull reference');
      }
      for (var axis of ['x','y','vx','vy']) assertFinite(sh[axis], 'ship.' + axis);
      if (sh.vox && sh.vox.__hullDelta === 1) {
        var base = doc.templates[sh.modelKey || sh.team+':'+sh.type], delta = sh.vox;
        if (!base || !base.mat || !delta.fields || !delta.chunks) fail('VF_SAVE_VOX', 'damage pages missing base');
        for (var shape of ['nx','ny','nz','cs','plane','assetId','assetRevision']) if (Object.hasOwn(delta.fields,shape) && delta.fields[shape] !== base[shape]) fail('VF_SAVE_VOX', 'damage pages changed base identity');
        // Reconstruction also copies inherited HP/top and each changed material
        // or role base; a tiny delta must not disguise a large allocation.
        for (var inherited of ['hp','top'].concat(Object.keys(delta.chunks).filter(function(k){return k==='mat'||k==='role';}))) {
          if (!base[inherited] || !Object.hasOwn(sizes,base[inherited].__typed)) fail('VF_SAVE_VOX','damage base missing array');
          addDecoded(lengthOf(base[inherited]) * sizes[base[inherited].__typed]);
        }
        for (var name of Object.keys(delta.chunks)) {
          if (!VOX_ARRAYS.includes(name) || !Array.isArray(delta.chunks[name])) fail('VF_SAVE_VOX','invalid damage field');
          var end = 0;
          for (var page of delta.chunks[name]) {
            if (!Array.isArray(page) || page.length!==2 || !Number.isSafeInteger(page[0]) || page[0]<end || !page[1] || page[1].__typed!==base[name].__typed || !(lengthOf(page[1])>0) || page[0]+lengthOf(page[1])>lengthOf(base[name])) fail('VF_SAVE_VOX','invalid damage range');
            end = page[0]+lengthOf(page[1]);
          }
        }
      } else volume(sh.vox);
    }
    for (var wreck of doc.wrecks) volume(wreck.vox);
    for (var round of (doc.rounds || []).concat(doc.retainedRounds || [])) for (var axis of ['x','y','vx','vy']) assertFinite(round[axis], 'round.'+axis);
    for (var section of ['groups','sites']) {
      var seenIds = new Set();
      for (var entity of doc[section].concat(section==='groups'&&isCompact(doc) ? doc.retainedGroups||[] : [])) {
        if (!Number.isSafeInteger(entity.id) || seenIds.has(entity.id)) fail('VF_SAVE_ENTITY','duplicate or invalid '+section+' id');
        seenIds.add(entity.id);
      }
    }
    if (doc.runtime) {
      var rt=doc.runtime;
      if(![1,2].includes(rt.version)||!Array.isArray(rt.pool)||!Array.isArray(rt.retired)||!Number.isSafeInteger(rt.nextImpactProjId)||rt.nextImpactProjId<1||!Number.isSafeInteger(rt.cap)||rt.cap<1||rt.pool.length>rt.cap) fail('VF_SAVE_SECTION','invalid projectile allocator');
      if(rt.version===2?(!Array.isArray(rt.fighterCount)||rt.fighterCount.length!==2||rt.fighterCount.some(function(n){return !Number.isSafeInteger(n)||n<0;})):rt.fighterCount!==undefined)fail('VF_SAVE_SECTION','invalid cached fighter production count');
      for(var list of [rt.pool,rt.retired]) for(var entry of list) {
        if(!Array.isArray(entry)||entry.length!==(list===rt.pool?2:3)||entry.slice(0,2).some(function(v){return v!==null&&(!Number.isSafeInteger(v)||v<0);})||list===rt.retired&&(!Number.isFinite(entry[2])||entry[2]<0||entry[2]>doc.savedAt.sim)) fail('VF_SAVE_SECTION','invalid projectile reuse identity');
      }
      if(!Number.isSafeInteger(rt.created)||rt.created<0||!Number.isSafeInteger(rt.reused)||rt.reused<0) fail('VF_SAVE_SECTION','invalid projectile counters');
      var referencedRounds=new Set();
      for(var name of ['pool','retired']){
        var refs=rt[name+'References'];if(refs===undefined)continue;
        if(!Array.isArray(refs))fail('VF_SAVE_SECTION','invalid projectile references');
        var locations=new Set();for(var ref of refs){
          if(!Array.isArray(ref)||ref.length!==2||!ref.every(Number.isSafeInteger)||ref[0]<0||ref[0]>=rt[name].length||ref[1]<0||ref[1]>=(doc.retainedRounds||[]).length||locations.has(ref[0])||referencedRounds.has(ref[1]))fail('VF_SAVE_SECTION','invalid projectile reference identity');
          locations.add(ref[0]);referencedRounds.add(ref[1]);
        }
      }
      if (rt.specialists !== undefined) {
        var registries=rt.specialists, specialistNames=['biters','ramDrones'];
        if(!isCompact(doc)||!registries||registries.version!==1||Object.keys(registries).some(function(k){return !['version','biters','ramDrones'].includes(k);})||!specialistNames.every(function(name){return Array.isArray(registries[name]);}))fail('VF_SAVE_SECTION','invalid specialist registries');
        var registryReferences=new Set();
        for(var name of specialistNames){
          var field=name==='biters'?'biter':'ramDrone', included=new Set();
          for(var ref of registries[name]){
            if(!Array.isArray(ref)||ref.length!==2||!ref.every(Number.isSafeInteger)||!([0,1].includes(ref[0]))||ref[1]<0)fail('VF_SAVE_SECTION','invalid specialist reference');
            var list=ref[0]===0?doc.rounds:doc.retainedRounds||[], key=ref[0]+':'+ref[1], round=list[ref[1]];
            if(ref[1]>=list.length||registryReferences.has(key)||!round||round.kind!==(name==='biters'?'biter':'ramdrone')||!round[field]||typeof round[field]!=='object'||Array.isArray(round[field])||!Number.isSafeInteger(round[field].id)||round[field].id<1)fail('VF_SAVE_SECTION','invalid specialist reference identity');
            registryReferences.add(key);if(ref[0]===0)included.add(ref[1]);
          }
          for(var i=0;i<doc.rounds.length;i++){var round=doc.rounds[i];if(round[field]&&!round._gone&&!round._intercepted&&!included.has(i))fail('VF_SAVE_SECTION','missing live specialist reference');}
        }
      }
    }
    validateDramaticState(doc);
    validateSciFiState(doc);
    return doc;
  }
  function decode(input, options) {
    var doc = input, limits = importLimits(options);
    if (typeof input === 'string') {
      // Count UTF-8 without allocating another full copy of a large save.
      var bytes = 0;
      for (var at=0; at<input.length; at++) {
        var cp=input.charCodeAt(at);
        bytes += cp<128 ? 1 : cp<2048 ? 2 : cp>=0xd800 && cp<=0xdbff && input.charCodeAt(at+1)>=0xdc00 && input.charCodeAt(at+1)<=0xdfff ? (at++,4) : 3;
        if (bytes > limits.maxOutputBytes) budgetError('Battle JSON bytes', limits.maxOutputBytes);
      }
    }
    if (typeof input === 'string') {
      try { doc = JSON.parse(input); }
      catch (e) { fail('VF_SAVE_JSON', 'unparseable JSON'); }
    }
    // Legacy migration canonicalizes recursively. Bound depth/structure before
    // entering it, using a schema view so validation remains a single source.
    if (doc && doc.schema === undefined && doc.version === 0) {
      var view = Object.assign({}, doc, {schema:SCHEMA_VERSION, game:typeof doc.game==='string'?doc.game:GAME_VERSION, rng:typeof doc.rng==='number'?doc.rng:doc.seed, globals:doc.globals||{}, pending:Array.isArray(doc.pending)?doc.pending:[], templates:doc.templates||{}});
      validate(view, limits);
    }
    var migrated = migrate(doc);
    return validate(migrated.doc, limits);
  }
  // Migrate legacy documents to the current schema. Returns
  // { doc, migrated, migrations[] }. Unknown future schemas are rejected.
  function migrate(doc) {
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) fail('VF_SAVE_SECTION', 'document is not an object');
    if (doc.magic !== MAGIC) fail('VF_SAVE_MAGIC', 'bad magic ' + JSON.stringify(doc.magic));
    if (doc.schema === SCHEMA_VERSION || isCompact(doc)) return { doc: doc, migrated: false, migrations: [] };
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
  //     access?: { setScalars, syncShips, linkOrigins, syncRoster, setSelected, clearClaims } }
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
    api = api || {};
    validate(doc, api.importLimits);
    var previousFactions=null, committed=false;
    try {
    // Hosts can resolve definitions from the saved faction without changing
    // the running battle before the new world has been rebuilt successfully.
    if (!api.savedFactionDefinitions && st.factionChoice && doc.globals.factionChoice) {
      previousFactions=Object.assign({},st.factionChoice);
      assignInto(st.factionChoice, doc.globals.factionChoice);
    }
    var report = { ships: 0, rounds: 0, wrecks: 0, resolved: 0, missing: 0, scalars: !!api.access };
    function resolve(kind, id) {
      var o = null;
      if (kind === 'ship') o = byShip.get(id) || null;
      else if (kind === 'group') o = byGroup.get(id) || null;
      else if (kind === 'site') o = bySite.get(id) || null;
      if (o) report.resolved++; else report.missing++;
      return o;
    }
    var shipRecords=doc.ships.concat(isCompact(doc) ? doc.retainedShips || [] : []),activeIds=new Set(doc.ships.map(function(m){return m.id;}));
    var groupRecords=doc.groups.concat(isCompact(doc) ? doc.retainedGroups||[] : []),activeGroupIds=new Set(doc.groups.map(function(g){return g.id;}));
    var byShip = new Map(), byGroup = new Map(), bySite = new Map(), sharedModels = new Map(), storedShips = new Map(shipRecords.map(function (m) { return [m.id, m]; }));
    function thawMount(m) {
      if (!m || typeof m !== 'object') return m;
      var o = {};
      for (var k of Object.keys(m)) {
        if (k === 'targetId' || k === 'targetRoundIndex' || k === 'targetRetainedRoundIndex') continue;
        o[k] = thawPlain(m[k], null);
      }
      o.target = null;
      o._saveTargetId = typeof m.targetId === 'number' ? m.targetId : null;
      o._saveTargetRoundIndex = Number.isInteger(m.targetRoundIndex) ? m.targetRoundIndex : null;
      o._saveTargetRetainedRoundIndex = Number.isInteger(m.targetRetainedRoundIndex) ? m.targetRetainedRoundIndex : null;
      if (typeof m.targetGen !== 'undefined') o.targetGen = m.targetGen;
      return o;
    }
    function thawArsenal(a, owner) {
      if (!a) return null;
      var o = { scan: a.scan, mounts: [], nearby: [], _saveNearby: a.nearby || [], livePD: [] };
      if (a.cfg !== undefined) o.cfg = thawPlain(a.cfg, null);
      if (Array.isArray(a.mounts)) o.mounts = a.mounts.map(thawMount);
      if (typeof a.integrityRef !== 'undefined') {
        if (!isCompact(doc)) o.integrityRef = a.integrityRef;
        else if (a.integrityRef && a.integrityRef.__hullRef) o.integrityRef = owner[a.integrityRef.__hullRef];
        else o.integrityRef = thawTemplate(a.integrityRef, null);
      }
      if (typeof a.integrityVersion !== 'undefined') o.integrityVersion = a.integrityVersion;
      return o;
    }
    // Pass 1: groups (empty members), sites keyed, ships keyed.
    var groups = groupRecords.map(function (g) {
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
    var ships = shipRecords.map(function (m) {
      var o = {};
      for (var k of Object.keys(m)) {
        if (k === 'targetId' || k === 'groupId' || k === 'order' || k === 'aiVel' ||
          k === 'homeStart' || k === 'vox' || k === 'shieldBanks' || k === 'systems' ||
          k === 'arsenal' || k === 'extraArsenal' || k === 'hangar' || k === '__refs') continue;
        o[k] = thawPlain(m[k], resolve);
      }
      o.d = api.def ? api.def(o.team, o.type, doc.globals.factionChoice && doc.globals.factionChoice[o.team]) : { team: o.team, type: o.type };
      var tkey = o.modelKey || o.team + ':' + o.type;
      var tm = doc.templates && doc.templates[tkey];
      // Undamaged models are immutable simulation assets. Preserve the same
      // team/type sharing as a freshly constructed fleet; damaged voxels below
      // remain independently owned by their vessel.
      if (tm && !sharedModels.has(tkey)) sharedModels.set(tkey, thawTemplate(tm, resolve));
      o.model = sharedModels.get(tkey) || null;
      if (api.defModel && o.model && o.model.componentVersion) o.d = api.defModel(o, o.model);
      o.order = m.order ? Object.assign({}, m.order) : null;
      o.aiVel = m.aiVel ? { vx: m.aiVel.vx, vy: m.aiVel.vy } : null;
      o.homeStart = m.homeStart ? Object.assign({}, m.homeStart) : null;
      o.shieldBanks = Array.isArray(m.shieldBanks) ? m.shieldBanks.map(function (b) {
        return { energy: b.energy, cap: b.cap, lastHit: b.lastHit, rebootUntil: b.rebootUntil, online: b.online, pulse: b.pulse };
      }) : null;
      o.systems = m.systems ? thawPlain(m.systems, null) : null;
      o.vox = m.vox ? thawDamage(m.vox, o.model, resolve) : null;
      o.arsenal = thawArsenal(m.arsenal, o);
      o.extraArsenal = thawArsenal(m.extraArsenal, o);
      o.hangar = Array.isArray(m.hangar) ? m.hangar.map(function (e) {
        if (e && typeof e === 'object' && (e.__ref === 'ship' || e.__ref === 'group')) return resolve(e.__ref, e.id);
        return thawPlain(e, resolve);
      }).filter(function (e) { return e !== null && e !== undefined; }) : [];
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
    for (var gi = 0; gi < groupRecords.length; gi++) {
      memberByGroup[groupRecords[gi].id] = groupRecords[gi].members || [];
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
    function thawRound(m) {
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
    }
    var rounds=doc.rounds.map(thawRound),retainedRounds=(doc.retainedRounds||[]).map(thawRound);
    // All hulls and ordered rounds now exist. Restore battery targets only here.
    for (var ship of ships) for (var arsenal of [ship.arsenal, ship.extraArsenal]) {
      if (!arsenal) continue;
      arsenal.nearby = arsenal._saveNearby.map(function (ref) { return resolve(ref.__ref, ref.id); }).filter(Boolean); delete arsenal._saveNearby;
      for (var mount of arsenal.mounts) {
        var savedIndex = mount._saveTargetRoundIndex;
        var retainedIndex=mount._saveTargetRetainedRoundIndex;
        var target = savedIndex !== null ? rounds[savedIndex] : retainedIndex!==null ? retainedRounds[retainedIndex] : byShip.get(mount._saveTargetId);
        if (!isCompact(doc) && savedIndex !== null && target && typeof mount.targetGen === 'number' && mount.targetGen !== (target._gen || 0)) target = null;
        mount.target = target || null;
        if (target) report.resolved++; else if (savedIndex !== null || mount._saveTargetId !== null) report.missing++;
        delete mount._saveTargetId; delete mount._saveTargetRoundIndex;delete mount._saveTargetRetainedRoundIndex;
      }
    }
    var wrecks = doc.wrecks.map(function (m) {
      var o = {};
      for (var k of Object.keys(m)) {
        if (k === 'vox' || k === 'modelKey' || k === 'definition') continue;
        o[k] = thawPlain(m[k], resolve);
      }
      o.d = m.definition ? thawPlain(m.definition, null) : api.def ? api.def(o.team, o.type, doc.globals.factionChoice && doc.globals.factionChoice[o.team]) : { team: o.team, type: o.type };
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
    committed=true;
    replaceArray(st.ships, ships.filter(function(s){return activeIds.has(s.id);}));
    replaceArray(st.rounds, rounds);
    replaceArray(st.wrecks, wrecks);
    replaceArray(st.chips, chips);
    replaceArray(st.groups, groups.filter(function(g){return activeGroupIds.has(g.id);}));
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
      api.access.setScalars(Object.assign({}, G, scalars, { labMode: !!G.labMode }));
      if (doc.runtime && api.access.setRuntime) api.access.setRuntime(thawPlain(doc.runtime, null), retainedRounds, rounds);
      api.access.setExtra(G.extras);
      api.access.syncShips(st.ships);
      // A removed ship can still own a surviving fragment's failure timeline.
      if (typeof api.access.linkOrigins === 'function') api.access.linkOrigins(ships);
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
    report.ships = st.ships.length; report.rounds = rounds.length; report.wrecks = wrecks.length;
    return report;
    } catch(error) {
      // Legacy definition callbacks inspect the saved faction through the live
      // binding. Restore that temporary binding if decoding/rebuilding fails.
      if(!committed && previousFactions){
        for(var key of Object.keys(st.factionChoice))delete st.factionChoice[key];
        assignInto(st.factionChoice,previousFactions);
      }
      throw error;
    }
  }

  return {
    MAGIC: MAGIC,
    SCHEMA_VERSION: SCHEMA_VERSION,
    COMPACT_SCHEMA_VERSION: COMPACT_SCHEMA_VERSION,
    RIGID_SCHEMA_VERSION: RIGID_SCHEMA_VERSION,
    GAME_VERSION: GAME_VERSION,
    IMPORT_LIMITS: IMPORT_LIMITS,
    importLimits: importLimits,
    capture: capture,
    captureCompact: captureCompact,
    encode: encode,
    decode: decode,
    validate: validate,
    migrate: migrate,
    apply: apply,
    _freeze: { ship: freezeShip, round: freezeRound, wreck: freezeWreck, group: freezeGroup, site: freezeSite, pending: freezePending, plain: freezePlain, vox: freezeVox, template: freezeTemplate, thawTemplate: thawTemplate },
  };
}));
