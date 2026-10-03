/* Voidfront engine-core.js — VF-019 pure engine/state/command boundaries.
 *
 * Pure, DOM-free core: command constructors + validators, snapshot helpers,
 * and resource-key conventions. No document/window/canvas/navigator access;
 * safe to load as a classic script (sets globalThis.VFEngineCore), via
 * require() (module.exports), or via dynamic import in tests.
 *
 * The live entrypoint (modular/js/03-main.js) stays the compatibility facade:
 * it already exposes the command surface used here (__test.spawn,
 * __test.deployAt, __test.orderAt, __test.moveSafe, __test.clearAt) and the
 * snapshot surface (__test.state, __test.rngState, __test.refreshSpatialIndex).
 * This module defines the boundary those hooks satisfy; it never forks game
 * logic and performs no simulation itself.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (typeof define === 'function' && define.amd) define([], function () { return api; });
  else root.VFEngineCore = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ---- Command kinds (match 03-main.js orderAt/spawn/deployAt semantics) ----
  var COMMAND_KINDS = ['move', 'attack', 'spawn', 'deploy'];
  var SHIP_TYPES = ['fighter', 'bomber', 'frigate', 'destroyer', 'cruiser',
    'battleship', 'carrier', 'flagship', 'bastion', 'spear'];

  function isFiniteNumber(v) { return typeof v === 'number' && Number.isFinite(v); }

  // Canonical command constructors. A Command is plain JSON-safe data:
  //   { kind:'move', x, y } | { kind:'attack', id } |
  //   { kind:'spawn', team, type, x, y } | { kind:'deploy', team, type, x, y }
  // Field meanings mirror orderAt(x,y,target)/spawn(team,type,x,y)/deployAt().
  function moveCommand(x, y) { return { kind: 'move', x: x, y: y }; }
  function attackCommand(id) { return { kind: 'attack', id: id }; }
  function spawnCommand(team, type, x, y) { return { kind: 'spawn', team: team, type: type, x: x, y: y }; }
  function deployCommand(team, type, x, y) { return { kind: 'deploy', team: team, type: type, x: x, y: y }; }

  // Validate a command without touching world state. Returns null when valid,
  // otherwise a short machine-readable reason string.
  function validateCommand(cmd) {
    if (!cmd || typeof cmd !== 'object' || Array.isArray(cmd)) return 'not-object';
    if (COMMAND_KINDS.indexOf(cmd.kind) < 0) return 'bad-kind';
    if (cmd.kind === 'move') {
      if (!isFiniteNumber(cmd.x) || !isFiniteNumber(cmd.y)) return 'bad-coords';
      return null;
    }
    if (cmd.kind === 'attack') {
      if (!isFiniteNumber(cmd.id) || cmd.id < 1 || Math.floor(cmd.id) !== cmd.id) return 'bad-target-id';
      return null;
    }
    if (cmd.kind === 'spawn' || cmd.kind === 'deploy') {
      if (cmd.team !== 0 && cmd.team !== 1) return 'bad-team';
      if (SHIP_TYPES.indexOf(cmd.type) < 0) return 'bad-ship-type';
      if (!isFiniteNumber(cmd.x) || !isFiniteNumber(cmd.y)) return 'bad-coords';
      return null;
    }
    return 'bad-kind';
  }

  // ---- Snapshot helpers ----------------------------------------------------
  // Recursively key-sort plain data so fingerprints are stable regardless of
  // insertion order. Typed arrays and binary blobs are handled by callers
  // (see save-codec.js); this helper passes them through untouched.
  function canonicalize(value) {
    if (Array.isArray(value)) return value.map(canonicalize);
    if (value && typeof value === 'object') {
      if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(value)) return value;
      var out = {}, keys = Object.keys(value).sort();
      for (var i = 0; i < keys.length; i++) out[keys[i]] = canonicalize(value[keys[i]]);
      return out;
    }
    return value;
  }

  // Committed-tick guard descriptor. A snapshot is only valid when captured
  // between fixed 1/60 ticks with no compute transaction in flight; the gate
  // (tools/regress_save.mjs) enforces paused + CPU-idle before capture.
  function committedTickInfo(stateLike) {
    return {
      sim: stateLike.sim, tick: stateLike.tick,
      paused: !!stateLike.paused,
    };
  }

  // ---- Resource keys -------------------------------------------------------
  // Stable keys for static definition data (never serialized by value):
  // ship hull/weapon definitions resolve from (team, type) at load time.
  function shipResourceKey(team, type) { return team + ':' + type; }
  function parseShipResourceKey(key) {
    var parts = String(key).split(':');
    return { team: Number(parts[0]), type: parts.slice(1).join(':') };
  }

  // IDs are stable across save/load; object identity is not. Any live
  // reference (ship.target, ship.group, round.seekerTarget, site.target,
  // group.members, hangar entries, mount targets) crosses the boundary as a
  // { __ref, id } pair and is re-linked by id on load, else nulled.
  function entityRef(kind, id) { return { __ref: kind, id: id }; }
  function isEntityRef(v) {
    return !!(v && typeof v === 'object' && !Array.isArray(v) &&
      (v.__ref === 'ship' || v.__ref === 'group' || v.__ref === 'site') &&
      typeof v.id === 'number');
  }

  return {
    COMMAND_KINDS: COMMAND_KINDS,
    SHIP_TYPES: SHIP_TYPES,
    moveCommand: moveCommand,
    attackCommand: attackCommand,
    spawnCommand: spawnCommand,
    deployCommand: deployCommand,
    validateCommand: validateCommand,
    canonicalize: canonicalize,
    committedTickInfo: committedTickInfo,
    shipResourceKey: shipResourceKey,
    parseShipResourceKey: parseShipResourceKey,
    entityRef: entityRef,
    isEntityRef: isEntityRef,
  };
}));
