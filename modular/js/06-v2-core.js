/* Voidfront V2: DOM-free, deterministic engine kernels. Original code.
 * Reference iteration, six-neighbour order and Float64 arithmetic are retained.
 * Caches are disposable: exhaustion evicts cache entries, never actors or hits.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VF2Core = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = 1;
  const metrics = { queryHits: 0, queryMisses: 0, topologyJobs: 0, materialCopiesAvoided: 0, materialCopies: 0 };
  const work = { seen: new Uint8Array(0), queue: new Int32Array(0) };

  function components(mat, nx, ny, nz, workspace = work) {
    const n = mat.length, plane = nx * ny;
    if (n !== plane * nz) throw new Error('Invalid hull volume dimensions.');
    if (workspace.seen.length < n) {
      workspace.seen = new Uint8Array(n);
      workspace.queue = new Int32Array(n);
    } else workspace.seen.fill(0, 0, n);
    const seen = workspace.seen, queue = workspace.queue, groups = [];
    for (let start = 0; start < n; start++) {
      if (!mat[start] || seen[start]) continue;
      let head = 0, tail = 1;
      queue[0] = start; seen[start] = 1;
      const cells = [];
      while (head < tail) {
        const k = queue[head++]; cells.push(k);
        const z = (k / plane) | 0, rem = k - z * plane, y = (rem / nx) | 0, x = rem - y * nx;
        let q;
        if (x && mat[q = k - 1] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
        if (x < nx - 1 && mat[q = k + 1] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
        if (y && mat[q = k - nx] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
        if (y < ny - 1 && mat[q = k + nx] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
        if (z && mat[q = k - plane] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
        if (z < nz - 1 && mat[q = k + plane] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
      }
      groups.push(cells);
    }
    metrics.topologyJobs++;
    return groups;
  }

  function gridQuery(grid, x, y, radius) {
    const c = grid.cell, x0 = Math.floor((x - radius) / c), x1 = Math.floor((x + radius) / c),
      y0 = Math.floor((y - radius) / c), y1 = Math.floor((y + radius) / c);
    const hash = (Math.imul(x0, 73856093) ^ Math.imul(x1, 19349663) ^ Math.imul(y0, 83492791) ^ Math.imul(y1, 15485863)) >>> 0;
    let cache = grid.v2Cache;
    if (!cache || cache.cells !== grid.cells) cache = grid.v2Cache = { cells: grid.cells, records: new Map() };
    let entry = cache.records.get(hash);
    if (!entry || entry.x0 !== x0 || entry.x1 !== x1 || entry.y0 !== y0 || entry.y1 !== y1 ||
        entry.build !== grid.builds || entry.insert !== grid.inserts) {
      metrics.queryMisses++;
      // Bound derived cache memory. A miss always visits the complete rectangle.
      if (cache.records.size >= 4096) cache.records.clear();
      entry = { x0, x1, y0, y1, build: grid.builds, insert: grid.inserts, buckets: [] };
      for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) {
        const bucket = grid.cells.get(iy * 16384 + ix);
        if (bucket && bucket.length) entry.buckets.push(bucket);
      }
      cache.records.set(hash, entry);
    } else metrics.queryHits++;
    return entry.buckets;
  }

  function gridNear(grid, x, y, radius, out) {
    out.length = 0;
    const buckets = gridQuery(grid, x, y, radius);
    let count = 0;
    for (let i = 0; i < buckets.length; i++) {
      const bucket = buckets[i];
      for (let j = 0; j < bucket.length; j++) out[count++] = bucket[j];
    }
    grid.lastCandidates = count; grid.totalCandidates += count;
    return out;
  }

  // Same rectangle, cache accounting and row/cell/insertion order as gridNear.
  // The private caller owns only the outer array; bucket contents stay live.
  function gridNearBuckets(grid, x, y, radius, out) {
    out.length = 0;
    const buckets = gridQuery(grid, x, y, radius);
    let count = 0;
    for (const bucket of buckets) { out.push(bucket); count += bucket.length; }
    grid.lastCandidates = count; grid.totalCandidates += count;
    return out;
  }

  // Borrowed, read-only outer view for synchronous engine consumers. Unlike
  // gridNearBuckets it has a stable identity within the rectangle-cache entry.
  function gridBucketView(grid, x, y, radius) {
    const buckets = gridQuery(grid, x, y, radius);
    let count = 0; for (const bucket of buckets) count += bucket.length;
    grid.lastCandidates = count; grid.totalCandidates += count;
    return buckets;
  }

  const classViews = new WeakMap(), classValue = Symbol('ordered actor class');
  let classRevision = 0;
  function getClass() { return this[classValue]; }
  function setClass(value) { if (this[classValue] !== value) { this[classValue] = value; classRevision++; } }
  const classProperty = { enumerable: true, configurable: true, get: getClass, set: setClass };
  function observeClass(actor) {
    const descriptor = Object.getOwnPropertyDescriptor(actor, 'type');
    if (descriptor?.get === getClass) return true;
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) return false;
    if (!descriptor.writable) return !descriptor.configurable;
    if (!descriptor.configurable || !Object.isExtensible(actor)) return false;
    Object.defineProperty(actor, classValue, { value: descriptor.value, writable: true });
    Object.defineProperty(actor, 'type', classProperty);
    return true;
  }
  function classViewRevision() { return classRevision; }
  function clearClassViews(grid) { classViews.delete(grid); }
  function classCache(grid) {
    let cache = classViews.get(grid);
    if (!cache || cache.build !== grid.builds || cache.insert !== grid.inserts || cache.cells !== grid.cells || cache.cell !== grid.cell) {
      cache = { build: grid.builds, insert: grid.inserts, cells: grid.cells, cell: grid.cell, buckets: new WeakMap(), queries: new WeakMap() };
      classViews.set(grid, cache);
    }
    return cache;
  }
  function orderedClassMembers(grid, bucket, allowedTypes) {
    if (!Object.isFrozen(allowedTypes)) return bucket;
    const cache = classCache(grid);
    let views = cache.buckets.get(bucket);
    if (!views) { views = new Map(); cache.buckets.set(bucket, views); }
    let entry = views.get(allowedTypes);
    if (!entry || entry.revision !== classRevision) {
      // Plain class assignments invalidate every view. Exotic descriptors use
      // the original live traversal. Observation adds no enumerable save field.
      const observed = bucket.every(observeClass);
      entry = { revision: classRevision, members: observed ? bucket.filter(actor => allowedTypes.includes(actor.type)) : bucket };
      views.set(allowedTypes, entry);
    }
    return entry.members;
  }
  function orderedClassBuckets(grid, buckets, allowedTypes) {
    if (!Object.isFrozen(allowedTypes)) return {rows: buckets, revision: classRevision};
    const queries = classCache(grid).queries;
    let views = queries.get(buckets);
    if (!views) { views = new Map(); queries.set(buckets, views); }
    let entry = views.get(allowedTypes);
    if (!entry || entry.revision !== classRevision) {
      entry = {rows: buckets.map(bucket => orderedClassMembers(grid, bucket, allowedTypes)), revision: classRevision};
      views.set(allowedTypes, entry);
    }
    return entry;
  }

  // Projectile damage and impulses leave hull origins/radii fixed until the
  // next movement phase. Explicit origin movement invalidates this batch; grid
  // insert/build changes also invalidate each row. Bounds retain source order.
  const hullQueries = new WeakMap();
  function beginHullQueries(grid) {
    let cache = hullQueries.get(grid);
    if (!cache || cache.cells !== grid.cells) { cache = { epoch: 0, rows: new WeakMap(), cells: grid.cells }; hullQueries.set(grid, cache); }
    cache.epoch++; grid.hullQueriesOpen = true;
  }
  function invalidateHullQueries(grid) { const cache = hullQueries.get(grid); if (cache) cache.epoch++; }
  function endHullQueries(grid) { grid.hullQueriesOpen = false; }
  function hullBucketMayReach(grid, bucket, x, y, reach) {
    if (!Number.isFinite(x + y + reach) || reach < 0 || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) return true;
    const cache = hullQueries.get(grid);
    if (!cache || !grid.hullQueriesOpen) return true;
    // A pruned Map can reuse live bucket arrays. Reset ALL rows on replacement;
    // a per-row Map reference would keep abandoned maps/buckets reachable.
    if (cache.cells !== grid.cells) { cache.rows = new WeakMap(); cache.cells = grid.cells; cache.epoch++; }
    let row = cache.rows.get(bucket);
    if (!row) { row = {}; cache.rows.set(bucket, row); }
    if (row.epoch !== cache.epoch || row.build !== grid.builds || row.insert !== grid.inserts || row.length !== bucket.length) {
      row.x0 = row.y0 = Infinity; row.x1 = row.y1 = -Infinity;
      for (const actor of bucket) {
        const radius = actor.r * 1.25;
        if (!Number.isFinite(actor.x + actor.y + radius) || radius < 0 || radius > 10000 || Math.abs(actor.x) > 1e6 || Math.abs(actor.y) > 1e6) {
          row.x0 = row.y0 = -Infinity; row.x1 = row.y1 = Infinity; break;
        }
        row.x0 = Math.min(row.x0, actor.x - radius - 1); row.x1 = Math.max(row.x1, actor.x + radius + 1);
        row.y0 = Math.min(row.y0, actor.y - radius - 1); row.y1 = Math.max(row.y1, actor.y + radius + 1);
      }
      row.epoch = cache.epoch; row.build = grid.builds; row.insert = grid.inserts; row.length = bucket.length;
    }
    // A full unit of conservative slack covers boundary arithmetic. Every
    // retained bucket still runs the original live per-hull predicate.
    return !(x + reach < row.x0 || x - reach > row.x1 || y + reach < row.y0 || y - reach > row.y1);
  }

  function forkHull(template) {
    const v = { ...template, mat: template.mat, hp: template.hp.slice(), top: template.top.slice(), sprite: null, dirty: true, version: 0 };
    Object.defineProperty(v, 'materialShared', { value: true, writable: true, configurable: true });
    metrics.materialCopiesAvoided++;
    return v;
  }
  function writableMaterial(v) {
    if (v.materialShared) {
      v.mat = v.mat.slice(); v.materialShared = false; metrics.materialCopies++;
    }
    return v.mat;
  }

  function interceptTime(dx, dy, vx, vy, speed) {
    const a = vx * vx + vy * vy - speed * speed, b = 2 * (dx * vx + dy * vy), c = dx * dx + dy * dy;
    if (Math.abs(a) < 1e-9) return b < -1e-9 ? Math.min(2.2, -c / b) : Math.min(2.2, Math.sqrt(c) / Math.max(1, speed));
    const d = b * b - 4 * a * c;
    if (d >= 0) {
      const r = Math.sqrt(d), t1 = (-b - r) / (2 * a), t2 = (-b + r) / (2 * a);
      const t = Math.min(t1 > 0 ? t1 : Infinity, t2 > 0 ? t2 : Infinity);
      if (Number.isFinite(t)) return Math.min(2.2, Math.max(.08, t));
    }
    return Math.min(2.2, Math.sqrt(c) / Math.max(1, speed));
  }

  function fighterVelocity(ship, pilot, vx, vy, now, interval, turn, emergency) {
    const speed = Math.hypot(vx, vy);
    if (emergency || speed < .5 || !Number.isFinite(pilot.flightBearing)) {
      pilot.flightBearing = Math.atan2(vy, vx); pilot.turnSign = 0; pilot.turnUntil = now;
      return { vx, vy };
    }
    const desired = Math.atan2(vy, vx);
    let delta = Math.atan2(Math.sin(desired - pilot.flightBearing), Math.cos(desired - pilot.flightBearing));
    const sense = Math.sign(delta);
    // Hold a tiny reversed correction briefly; significant threats can always
    // reverse the turn. This controls the requested velocity, never teleports.
    if (pilot.turnSign && sense !== pilot.turnSign && Math.abs(delta) < .09 && now < pilot.turnUntil) delta = 0;
    else if (Math.abs(delta) > .025 && sense !== pilot.turnSign) { pilot.turnSign = sense; pilot.turnUntil = now + .22; }
    pilot.flightBearing += Math.max(-turn * interval, Math.min(turn * interval, delta));
    return { vx: Math.cos(pilot.flightBearing) * speed, vy: Math.sin(pilot.flightBearing) * speed };
  }

  // Compact snapshots use exact little-endian bytes, including Float64 data.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function bytesToBase64(bytes) {
    const chunks = []; let chunk = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
      chunk += alphabet[a >>> 2] + alphabet[((a & 3) << 4) | ((b || 0) >>> 4)] +
        (i + 1 < bytes.length ? alphabet[((b & 15) << 2) | ((c || 0) >>> 6)] : '=') +
        (i + 2 < bytes.length ? alphabet[c & 63] : '=');
      if (chunk.length >= 16384) { chunks.push(chunk); chunk = ''; }
    }
    chunks.push(chunk); return chunks.join('');
  }
  function base64ToBytes(text) {
    if (typeof text !== 'string' || text.length % 4) throw new Error('Invalid compact voxel bytes.');
    const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
    if (/[^A-Za-z0-9+/]/.test(text.slice(0, text.length - padding))) throw new Error('Invalid compact voxel bytes.');
    const out = new Uint8Array(text.length / 4 * 3 - padding);
    let at = 0;
    for (let i = 0; i < text.length; i += 4) {
      const a = alphabet.indexOf(text[i]), b = alphabet.indexOf(text[i + 1]), c = alphabet.indexOf(text[i + 2]), d = alphabet.indexOf(text[i + 3]);
      out[at++] = a * 4 + (b >>> 4);
      if (at < out.length) out[at++] = (b & 15) * 16 + (c >>> 2);
      if (at < out.length) out[at++] = (c & 3) * 64 + d;
    }
    return out;
  }
  function encodeTyped(array, name) {
    const bytes = new Uint8Array(array.byteLength), view = new DataView(bytes.buffer), size = array.BYTES_PER_ELEMENT;
    const setters = { u8: 'setUint8', i8: 'setInt8', u16: 'setUint16', i16: 'setInt16', u32: 'setUint32', i32: 'setInt32', f32: 'setFloat32', f64: 'setFloat64' };
    const method = setters[name];
    if (!method) throw new Error('Unknown typed array format.');
    if (size === 1) bytes.set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
    else for (let i = 0; i < array.length; i++) view[method](i * size, array[i], true);
    return { __typed: name, base64: bytesToBase64(bytes), length: array.length };
  }
  function decodeTyped(record) {
    const types = { u8: [Uint8Array, 'getUint8'], i8: [Int8Array, 'getInt8'], u16: [Uint16Array, 'getUint16'], i16: [Int16Array, 'getInt16'], u32: [Uint32Array, 'getUint32'], i32: [Int32Array, 'getInt32'], f32: [Float32Array, 'getFloat32'], f64: [Float64Array, 'getFloat64'] };
    const spec = types[record.__typed];
    if (!Object.hasOwn(types,record.__typed) || !spec || !Number.isSafeInteger(record.length) || record.length < 0) throw new Error('Invalid typed array length.');
    const size = spec[0].BYTES_PER_ELEMENT, text = record.base64, padding = typeof text === 'string' && text.endsWith('==') ? 2 : typeof text === 'string' && text.endsWith('=') ? 1 : 0;
    if (typeof text !== 'string' || text.length / 4 * 3 - padding !== record.length * size) throw new Error('Compact voxel byte count does not match its length.');
    const bytes = base64ToBytes(text);
    if (bytes.length !== record.length * size) throw new Error('Compact voxel byte count does not match its length.');
    const array = new spec[0](record.length), view = new DataView(bytes.buffer);
    if (size === 1) new Uint8Array(array.buffer).set(bytes);
    else for (let i = 0; i < array.length; i++) array[i] = view[spec[1]](i * size, true);
    return array;
  }

  // Accumulate only bounded stream chunks; reject/cancel before concatenation.
  // This exact function is supplied to both the worker and UI fallback.
  async function readBounded(stream, maxBytes, signal) {
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new Error('Invalid battle byte limit.');
    const reader = stream.getReader(), chunks = []; let size = 0;
    const abort = () => reader.cancel(signal.reason).catch(() => {});
    if (signal) signal.addEventListener('abort', abort, {once:true});
    try {
      while (true) {
        if (signal) signal.throwIfAborted();
        const {done,value} = await reader.read();
        if (signal) signal.throwIfAborted();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          const error = new Error('Battle data exceeds the import byte limit (' + (maxBytes/1048576).toFixed(2) + ' MiB). Increase importLimits for a trusted larger battle.');
          error.code = 'VF_SAVE_LIMIT'; throw error;
        }
        chunks.push(value);
      }
      const out = new Uint8Array(size); let at = 0;
      for (const chunk of chunks) { out.set(chunk,at); at += chunk.byteLength; }
      return out;
    } catch (error) { await reader.cancel(error).catch(() => {}); throw error; }
    finally { if (signal) signal.removeEventListener('abort',abort); reader.releaseLock(); }
  }

  // The same worker source works in modular and standalone builds. Import
  // parsing and structural validation reuse the exact SaveCodec factory.
  function compressionWorker(readBounded, codec) {
    globalThis.onmessage = async function (event) {
      const {id,kind,bytes,limits} = event.data;
      try {
        const input = new Uint8Array(bytes);
        if (kind === 'import') {
          if (input.byteLength > limits.maxInputBytes) throw new Error('Battle file exceeds the import input byte limit.');
          let stream = new Blob([input]).stream();
          if (input[0] === 31 && input[1] === 139) {
            if (typeof globalThis.DecompressionStream !== 'function') throw new Error('This browser cannot open gzip saves. Use an uncompressed JSON save.');
            stream = stream.pipeThrough(new DecompressionStream('gzip'));
          }
          const content = await readBounded(stream,limits.maxOutputBytes);
          const doc = codec.decode(new TextDecoder('utf-8',{fatal:true}).decode(content),limits);
          globalThis.postMessage({id,doc});
        } else {
          const Transform = kind === 'compress' ? globalThis.CompressionStream : globalThis.DecompressionStream;
          if (typeof Transform !== 'function') throw new Error('Gzip streams unavailable.');
          const stream = new Blob([input]).stream().pipeThrough(new Transform('gzip'));
          const output = kind === 'decompress' ? (await readBounded(stream,limits.maxOutputBytes)).buffer : await new Response(stream).arrayBuffer();
          globalThis.postMessage({id,bytes:output},[output]);
        }
      } catch (error) { globalThis.postMessage({id,error:error.message || String(error),code:error.code}); }
    };
    globalThis.postMessage({ready:true});
  }

  function memoryOf(ships, wrecks = []) {
    const buffers = new Set(), models = new Set(); let bytes = 0, damaged = 0, spriteBytes = 0;
    for (const ship of ships.concat(wrecks)) {
      if (ship.model) models.add(ship.model);
      if (ship.vox) damaged++;
      for (const hull of [ship.model, ship.vox]) {
        if (!hull) continue;
        for (const key of ['mat', 'hp', 'top', 'role', 'roles']) {
          const array = hull[key];
          if (array && array.buffer && !buffers.has(array.buffer)) { buffers.add(array.buffer); bytes += array.buffer.byteLength; }
        }
      }
    }
    const surfaces = new Set();
    for (const ship of ships.concat(wrecks)) {
      const pic = (ship.vox || ship.model)?.sprite?.canvas;
      if (pic && !surfaces.has(pic)) { surfaces.add(pic); spriteBytes += pic.width * pic.height * 4; }
    }
    return { voxelBytes: bytes, estimatedSpriteBytes: spriteBytes, models: models.size, damaged, buffers: buffers.size };
  }

  return { VERSION, metrics, components, gridNear, gridNearBuckets, gridBucketView, orderedClassMembers, orderedClassBuckets, classViewRevision, clearClassViews,
    beginHullQueries, invalidateHullQueries, endHullQueries, hullBucketMayReach, forkHull, writableMaterial, interceptTime, fighterVelocity,
    encodeTyped, decodeTyped, bytesToBase64, base64ToBytes, readBounded, compressionWorker, memoryOf };
});
