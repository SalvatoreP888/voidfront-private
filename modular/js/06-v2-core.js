/* Voidfront V2: DOM-free, deterministic engine kernels. Original code.
 * Reference iteration, six-neighbour order and Float64 arithmetic are retained.
 * Caches are disposable: exhaustion evicts cache entries, never actors or hits.
 *
 * The pure kernels below (voxel components, intercept leading, the fighter turn
 * step and the compact byte/base64 codecs) also run as Rust WebAssembly, built
 * from `rust/crates/vf-kernels` + `vf-wasm-v2` and embedded between the
 * generated markers below. The JavaScript bodies stay exactly as they are: they
 * are the reference the port is held to, the path a device without WebAssembly
 * takes, and what any rejected input falls back to. `VF2Core.kernels()` reports
 * which engine answered; `?v2-kernel=js` (or the `VF_DISABLE_V2_KERNEL_WASM=1`
 * environment variable in Node) forces the reference for a paired comparison.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VF2Core = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = 1;
  const metrics = { queryHits: 0, queryMisses: 0, topologyJobs: 0, materialCopiesAvoided: 0, materialCopies: 0,
    kernelCalls: 0, kernelFallbacks: 0 };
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

  function gridNear(grid, x, y, radius, out) {
    out.length = 0;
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
    let count = 0;
    for (let i = 0; i < entry.buckets.length; i++) {
      const bucket = entry.buckets[i];
      for (let j = 0; j < bucket.length; j++) out[count++] = bucket[j];
    }
    grid.lastCandidates = count; grid.totalCandidates += count;
    return out;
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

  // BEGIN GENERATED V2 WASM
 // Source SHA-256: a4b4e9951c30ff0b92c38dd756605b09da3e9d8adf5921b1aed64ecfbc50dc69; cargo 1.99.1 (5f94df478 2026-08-27); wasm32-unknown-unknown release (opt-level 3, fat LTO, panic=abort); no fast-math.
 const V2_WASM=new Uint8Array([0,97,115,109,1,0,0,0,1,66,10,96,0,0,96,2,124,124,1,124,96,1,124,1,124,96,4,127,127,127,127,1,127,96,2,127,127,0,96,9,127,127,127,127,127,127,127,127,127,1,127,96,1,127,0,96,5,124,124,124,124,124,1,124,96,5,127,127,127,127,127,0,96,0,1,127,2,73,5,3,101,110,118,5,97,98,111,114,116,0,0,2,118,102,10,101,120,97,99,116,72,121,112,111,116,0,1,2,118,102,10,101,120,97,99,116,65,116,97,110,50,0,1,2,118,102,8,101,120,97,99,116,83,105,110,0,2,2,118,102,8,101,120,97,99,116,67,111,115,0,2,3,15,14,0,3,4,4,3,5,0,6,7,8,9,9,0,2,5,3,1,0,1,7,133,1,9,6,109,101,109,111,114,121,2,0,13,98,54,52,95,100,101,99,111,100,101,95,97,116,0,6,13,98,54,52,95,101,110,99,111,100,101,95,97,116,0,9,10,99,111,109,112,111,110,101,110,116,115,0,10,12,102,105,103,104,116,101,114,95,115,116,101,112,0,12,14,105,110,116,101,114,99,101,112,116,95,116,105,109,101,0,13,11,116,121,112,101,100,95,108,101,95,97,116,0,14,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,0,15,9,118,102,95,118,50,95,97,98,105,0,16,10,158,40,14,9,0,16,128,128,128,128,0,0,11,228,4,1,6,127,65,127,33,4,2,64,32,1,32,0,114,32,2,114,32,3,114,65,127,76,13,0,2,64,2,64,32,1,65,3,113,13,0,2,64,2,64,2,64,2,64,32,1,65,1,75,13,0,2,64,32,1,13,0,65,0,33,5,65,0,33,6,12,4,11,32,0,45,0,0,65,61,70,33,6,12,1,11,2,64,32,0,32,1,106,34,7,65,127,106,45,0,0,65,61,70,13,0,65,0,33,5,32,1,33,6,12,3,11,65,1,33,5,65,2,33,6,32,7,65,126,106,45,0,0,65,61,71,13,1,11,32,6,33,5,32,1,32,6,70,13,2,11,32,1,32,5,107,33,6,32,1,32,5,73,13,2,11,32,0,33,7,2,64,3,64,32,6,69,13,1,65,127,33,4,32,6,65,127,106,33,6,32,7,45,0,0,33,8,32,7,65,1,106,33,7,32,8,45,0,128,128,129,128,0,65,255,1,71,13,0,12,2,11,11,2,64,32,1,65,2,118,65,3,108,32,5,107,32,3,70,13,0,65,126,15,11,2,64,32,1,69,13,0,65,0,33,7,65,0,33,6,3,64,2,64,2,64,2,64,2,64,2,64,2,64,32,6,65,1,106,34,8,32,1,79,13,0,32,6,65,2,106,34,8,32,1,79,13,1,32,6,65,3,106,34,8,32,1,79,13,2,32,7,32,3,79,13,3,65,0,32,0,32,6,106,34,8,65,2,106,45,0,0,45,0,128,128,129,128,0,34,4,32,4,65,255,1,70,27,33,4,32,8,65,3,106,45,0,0,45,0,128,128,129,128,0,33,5,32,2,32,7,106,65,0,32,8,65,1,106,45,0,0,45,0,128,128,129,128,0,34,9,32,9,65,255,1,70,27,34,9,65,4,118,65,0,32,8,45,0,0,45,0,128,128,129,128,0,34,8,65,2,116,32,8,65,255,1,70,27,106,58,0,0,32,7,65,1,106,34,8,32,3,73,13,4,12,5,11,32,8,32,1,16,135,128,128,128,0,0,11,32,8,32,1,16,135,128,128,128,0,0,11,32,8,32,1,16,135,128,128,128,0,0,11,32,7,32,3,16,135,128,128,128,0,0,11,32,2,32,8,106,32,4,65,2,118,32,9,65,4,116,114,58,0,0,32,7,65,2,106,33,8,11,2,64,2,64,32,8,32,3,73,13,0,32,8,33,7,12,1,11,32,2,32,8,106,65,0,32,5,32,5,65,255,1,70,27,32,4,65,6,116,114,58,0,0,32,8,65,1,106,33,7,11,32,6,65,4,106,34,6,32,1,73,13,0,11,11,65,0,33,4,11,32,4,15,11,32,6,32,1,16,136,128,128,128,0,0,11,16,128,128,128,128,0,0,11,9,0,16,145,128,128,128,0,0,11,9,0,16,145,128,128,128,0,0,11,200,3,2,1,126,10,127,32,1,172,66,2,124,66,3,127,33,4,2,64,32,1,32,0,114,32,2,114,65,0,72,13,0,32,4,66,2,134,34,4,32,2,173,124,66,128,128,128,128,16,90,13,0,65,127,33,5,2,64,2,64,32,4,32,3,172,85,13,0,2,64,32,1,65,2,106,65,3,110,65,2,116,34,6,32,4,167,34,7,75,13,0,32,1,69,13,0,65,0,33,5,65,0,33,3,3,64,2,64,2,64,2,64,2,64,32,5,32,7,79,13,0,32,0,32,3,106,34,8,65,2,106,65,128,130,129,128,0,32,3,65,2,106,32,1,73,34,9,27,45,0,0,33,10,32,8,65,1,106,65,128,130,129,128,0,32,3,65,1,106,32,1,73,34,11,27,45,0,0,33,12,32,2,32,5,106,34,13,32,8,45,0,0,34,8,65,2,118,45,0,129,130,129,128,0,58,0,0,32,5,65,1,106,34,14,32,7,79,13,1,32,13,65,1,106,32,8,65,4,116,65,48,113,32,12,65,240,1,113,65,4,118,114,45,0,129,130,129,128,0,58,0,0,65,61,33,8,32,11,13,2,12,3,11,32,5,32,7,16,135,128,128,128,0,0,11,32,14,32,7,16,135,128,128,128,0,0,11,32,12,65,2,116,65,60,113,32,10,65,6,118,114,45,0,129,130,129,128,0,33,8,11,2,64,2,64,2,64,32,5,65,2,106,34,12,32,7,79,13,0,32,13,65,2,106,32,8,58,0,0,65,61,33,8,32,9,13,1,12,2,11,32,12,32,7,16,135,128,128,128,0,0,11,32,10,65,63,113,45,0,129,130,129,128,0,33,8,11,32,5,65,3,106,34,12,32,7,79,13,3,32,13,65,3,106,32,8,58,0,0,32,5,65,4,106,33,5,32,3,65,3,106,34,3,32,1,73,13,0,11,11,32,7,65,127,32,6,32,7,77,27,33,5,11,32,5,15,11,32,12,32,7,16,135,128,128,128,0,0,11,16,128,128,128,128,0,0,11,179,9,2,2,126,19,127,2,64,2,64,32,1,65,1,72,13,0,32,2,65,1,72,13,0,32,3,65,1,72,13,0,32,8,65,1,72,13,0,32,4,32,0,114,32,5,114,65,0,72,13,0,32,6,65,0,72,13,0,32,8,173,34,9,66,2,134,34,10,32,5,173,124,66,255,255,255,255,15,86,13,0,32,7,65,0,72,13,0,32,9,66,1,134,66,252,255,255,255,15,131,32,6,65,16,106,173,124,66,255,255,255,255,15,86,13,0,32,10,32,7,65,4,106,173,124,66,128,128,128,128,16,90,13,0,2,64,32,8,69,13,0,32,4,65,0,32,8,252,11,0,11,32,2,32,1,108,34,11,69,13,1,32,3,65,127,106,33,12,32,2,65,127,106,33,13,32,1,65,127,106,33,14,32,8,65,1,106,33,15,32,8,65,1,118,65,4,106,33,16,65,0,33,17,65,0,33,18,65,0,33,2,2,64,3,64,32,2,65,1,106,33,3,2,64,32,0,32,2,106,45,0,0,69,13,0,2,64,32,2,32,8,79,13,0,32,4,32,2,106,34,19,45,0,0,13,1,65,1,33,20,32,19,65,1,58,0,0,32,5,32,2,54,2,0,65,0,33,19,65,0,32,15,32,18,107,34,2,32,2,32,15,75,27,33,21,32,7,32,18,65,2,116,106,33,22,32,5,33,23,3,64,2,64,32,8,32,19,71,13,0,32,8,32,8,16,135,128,128,128,0,0,11,2,64,2,64,2,64,2,64,32,21,32,19,70,13,0,32,22,32,23,40,2,0,34,2,54,2,0,32,2,32,2,32,11,110,34,24,32,11,108,107,34,25,32,25,32,1,110,34,26,32,1,108,34,27,70,13,1,2,64,32,2,65,127,106,34,28,32,8,79,13,0,32,0,32,28,106,45,0,0,69,13,2,32,4,32,28,106,34,29,45,0,0,13,2,32,29,65,1,58,0,0,32,20,32,8,79,13,3,32,5,32,20,65,2,116,106,32,28,54,2,0,32,20,65,1,106,33,20,12,2,11,32,28,32,8,16,135,128,128,128,0,0,11,32,18,32,19,106,32,15,16,135,128,128,128,0,0,11,2,64,32,25,32,27,107,32,14,79,13,0,2,64,2,64,32,2,65,1,106,34,27,32,8,79,13,0,32,0,32,27,106,45,0,0,69,13,2,32,4,32,27,106,34,28,45,0,0,69,13,1,12,2,11,32,27,32,8,16,135,128,128,128,0,0,11,32,28,65,1,58,0,0,32,20,32,8,79,13,1,32,5,32,20,65,2,116,106,32,27,54,2,0,32,20,65,1,106,33,20,11,2,64,32,1,32,25,75,13,0,2,64,32,2,32,1,107,34,25,32,8,79,13,0,32,0,32,25,106,45,0,0,69,13,1,32,4,32,25,106,34,27,45,0,0,13,1,32,27,65,1,58,0,0,32,20,32,8,79,13,2,32,5,32,20,65,2,116,106,32,25,54,2,0,32,20,65,1,106,33,20,12,1,11,32,25,32,8,16,135,128,128,128,0,0,11,2,64,32,26,32,13,79,13,0,2,64,2,64,32,2,32,1,106,34,25,32,8,79,13,0,32,0,32,25,106,45,0,0,69,13,2,32,4,32,25,106,34,27,45,0,0,69,13,1,12,2,11,32,25,32,8,16,135,128,128,128,0,0,11,32,27,65,1,58,0,0,32,20,32,8,79,13,1,32,5,32,20,65,2,116,106,32,25,54,2,0,32,20,65,1,106,33,20,11,2,64,32,2,32,11,73,13,0,2,64,32,2,32,11,107,34,25,32,8,79,13,0,32,0,32,25,106,45,0,0,69,13,1,32,4,32,25,106,34,27,45,0,0,13,1,32,27,65,1,58,0,0,32,20,32,8,79,13,2,32,5,32,20,65,2,116,106,32,25,54,2,0,32,20,65,1,106,33,20,12,1,11,32,25,32,8,16,135,128,128,128,0,0,11,32,24,32,12,79,13,1,2,64,2,64,32,2,32,11,106,34,2,32,8,79,13,0,32,0,32,2,106,45,0,0,69,13,3,32,4,32,2,106,34,25,45,0,0,69,13,1,12,3,11,32,2,32,8,16,135,128,128,128,0,0,11,32,25,65,1,58,0,0,32,20,32,8,79,13,0,32,5,32,20,65,2,116,106,32,2,54,2,0,32,20,65,1,106,33,20,12,1,11,32,20,32,8,16,135,128,128,128,0,0,11,32,23,65,4,106,33,23,32,22,65,4,106,33,22,32,19,65,1,106,34,19,32,20,73,13,0,11,2,64,32,17,32,16,70,13,0,32,6,32,17,65,2,116,106,32,18,32,19,106,34,2,32,18,107,54,2,0,32,17,65,1,106,33,17,32,2,33,18,32,3,33,2,32,3,32,8,73,13,3,12,4,11,32,16,32,16,16,135,128,128,128,0,0,11,32,2,32,8,16,135,128,128,128,0,0,11,32,3,33,2,32,3,32,8,73,13,0,11,11,32,17,15,11,16,128,128,128,128,0,0,11,65,0,33,2,2,64,3,64,2,64,32,0,32,2,106,45,0,0,69,13,0,32,4,32,2,106,34,3,45,0,0,69,13,2,11,32,8,32,2,65,1,106,34,2,71,13,0,11,65,0,15,11,32,3,65,1,58,0,0,32,5,32,2,54,2,0,32,7,32,2,54,2,0,16,139,128,128,128,0,0,11,9,0,16,145,128,128,128,0,0,11,129,6,3,10,124,1,127,1,126,2,64,2,64,2,64,2,64,32,0,65,127,76,13,0,32,0,43,3,32,33,1,32,0,43,3,24,33,2,32,0,43,3,16,33,3,32,0,43,3,40,33,4,32,0,43,3,0,34,5,32,0,43,3,8,34,6,16,129,128,128,128,0,33,7,68,0,0,0,0,0,0,0,0,33,8,2,64,32,4,68,0,0,0,0,0,0,0,0,98,13,0,32,7,68,0,0,0,0,0,0,224,63,99,13,0,32,0,43,3,48,34,9,189,66,1,134,66,255,255,255,255,255,255,255,111,86,13,0,32,0,43,3,64,33,4,32,0,43,3,56,33,8,2,64,2,64,32,6,32,5,16,130,128,128,128,0,32,9,161,34,5,16,131,128,128,128,0,32,5,16,132,128,128,128,0,16,130,128,128,128,0,34,5,32,5,97,13,0,68,0,0,0,0,0,0,248,127,33,6,12,1,11,32,5,33,6,32,5,68,0,0,0,0,0,0,0,0,97,13,0,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,5,68,0,0,0,0,0,0,0,0,100,27,33,6,11,32,5,153,33,10,32,8,68,0,0,0,0,0,0,0,0,97,13,2,32,6,32,8,97,13,2,32,3,32,4,99,69,13,2,32,10,68,10,215,163,112,61,10,183,63,99,69,13,2,68,0,0,0,0,0,0,0,0,33,5,32,4,33,3,12,3,11,32,0,32,6,57,3,80,32,0,32,5,57,3,72,32,6,32,5,16,130,128,128,128,0,33,5,12,3,11,16,128,128,128,128,0,0,11,32,6,32,8,32,10,68,154,153,153,153,153,153,153,63,100,32,6,32,8,98,113,34,11,27,33,8,32,3,68,41,92,143,194,245,40,204,63,160,32,4,32,11,27,33,3,11,68,0,0,0,0,0,0,248,127,33,10,2,64,32,2,32,1,162,34,6,32,6,98,32,5,32,5,98,114,13,0,32,2,32,1,154,162,33,4,2,64,32,6,32,5,99,13,0,2,64,32,5,32,6,99,69,13,0,32,5,33,6,12,1,11,2,64,32,6,68,0,0,0,0,0,0,0,0,97,13,0,32,5,33,6,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,5,33,6,12,1,11,32,6,189,33,12,68,0,0,0,0,0,0,0,128,33,6,32,12,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,5,189,80,27,33,6,11,32,4,32,4,98,32,6,32,6,98,114,13,0,2,64,32,4,32,6,100,69,13,0,32,4,33,10,12,1,11,2,64,32,6,32,4,100,69,13,0,32,6,33,10,12,1,11,2,64,32,4,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,10,12,1,11,2,64,32,6,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,10,12,1,11,68,0,0,0,0,0,0,0,0,33,10,32,4,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,10,11,32,0,32,7,32,9,32,10,160,34,5,16,132,128,128,128,0,162,57,3,72,32,0,32,7,32,5,16,131,128,128,128,0,162,57,3,80,11,32,0,32,3,57,3,104,32,0,32,8,57,3,96,32,0,32,5,57,3,88,11,184,5,1,1,124,32,0,32,2,162,32,1,32,3,162,160,34,5,32,5,160,33,5,32,0,32,0,162,32,1,32,1,162,160,33,1,2,64,2,64,2,64,32,2,32,2,162,32,3,32,3,162,160,32,4,32,4,162,161,34,3,153,68,149,214,38,232,11,46,17,62,99,13,0,32,5,32,5,162,32,1,32,3,68,0,0,0,0,0,0,16,192,162,162,160,34,2,68,0,0,0,0,0,0,0,0,102,69,13,1,2,64,32,2,159,34,0,32,0,97,13,0,32,2,16,146,128,128,128,0,33,0,11,32,5,154,32,0,161,32,3,32,3,160,34,3,163,34,2,68,0,0,0,0,0,0,240,127,32,2,68,0,0,0,0,0,0,0,0,100,27,34,2,32,2,98,32,0,32,5,161,32,3,163,34,3,68,0,0,0,0,0,0,240,127,32,3,68,0,0,0,0,0,0,0,0,100,27,34,3,32,3,98,114,13,1,2,64,32,2,32,3,99,13,0,2,64,32,3,32,2,99,69,13,0,32,3,33,2,12,1,11,2,64,32,2,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,2,12,1,11,2,64,32,3,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,2,12,1,11,2,64,32,2,189,66,0,81,13,0,68,123,20,174,71,225,122,180,63,15,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,3,189,80,27,33,2,11,32,2,189,66,1,134,66,255,255,255,255,255,255,255,111,86,13,1,68,123,20,174,71,225,122,180,63,33,3,32,2,68,123,20,174,71,225,122,180,63,99,13,2,68,154,153,153,153,153,153,1,64,33,3,32,2,68,154,153,153,153,153,153,1,64,100,13,2,32,2,15,11,2,64,32,5,68,149,214,38,232,11,46,17,190,99,13,0,32,1,159,33,2,68,0,0,0,0,0,0,248,127,33,3,68,0,0,0,0,0,0,248,127,33,1,2,64,32,4,32,4,98,13,0,68,0,0,0,0,0,0,240,63,33,1,32,4,68,0,0,0,0,0,0,240,63,99,13,0,32,4,33,1,11,32,2,32,1,163,34,4,32,4,98,13,2,68,154,153,153,153,153,153,1,64,33,3,32,4,68,154,153,153,153,153,153,1,64,100,13,2,32,4,15,11,2,64,32,1,154,32,5,163,34,4,32,4,97,13,0,68,0,0,0,0,0,0,248,127,15,11,68,154,153,153,153,153,153,1,64,33,3,32,4,68,154,153,153,153,153,153,1,64,100,13,1,32,4,33,3,12,1,11,32,1,159,33,2,68,0,0,0,0,0,0,248,127,33,3,68,0,0,0,0,0,0,248,127,33,1,2,64,32,4,32,4,98,13,0,68,0,0,0,0,0,0,240,63,33,1,32,4,68,0,0,0,0,0,0,240,63,99,13,0,32,4,33,1,11,32,2,32,1,163,34,4,32,4,98,13,0,68,154,153,153,153,153,153,1,64,33,3,32,4,68,154,153,153,153,153,153,1,64,100,13,0,32,4,15,11,32,3,11,179,10,5,2,126,1,127,1,124,5,127,1,124,66,8,33,5,2,64,32,0,65,6,75,13,0,32,0,49,0,200,130,129,128,0,33,5,11,2,64,2,64,2,64,32,4,65,0,72,13,0,32,2,65,0,72,13,0,32,3,65,0,72,13,0,32,4,173,34,6,66,3,134,32,2,173,124,66,255,255,255,255,15,86,13,0,32,5,32,6,126,32,3,173,124,66,128,128,128,128,16,90,13,0,65,8,33,7,2,64,32,0,65,6,75,13,0,32,0,45,0,208,130,129,128,0,33,7,11,32,1,13,1,32,4,69,13,2,3,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,32,0,14,7,1,2,3,4,5,6,7,0,11,32,2,43,0,0,33,8,12,7,11,32,2,45,0,0,184,33,8,12,6,11,32,2,44,0,0,183,33,8,12,5,11,32,2,47,0,0,184,33,8,12,4,11,32,2,46,0,0,183,33,8,12,3,11,32,2,40,0,0,184,33,8,12,2,11,32,2,40,0,0,183,33,8,12,1,11,32,2,42,0,0,187,33,8,11,32,3,32,8,57,0,0,32,2,32,7,106,33,2,32,3,65,8,106,33,3,32,4,65,127,106,34,4,13,0,12,3,11,11,16,128,128,128,128,0,0,11,32,4,69,13,0,2,64,2,64,2,64,2,64,2,64,32,0,14,7,2,2,3,3,4,4,0,1,11,65,0,33,1,2,64,32,4,65,1,70,13,0,32,4,65,1,113,33,9,32,7,65,1,116,33,10,32,4,65,254,255,255,255,7,113,33,11,65,0,33,1,32,3,33,4,32,2,33,0,3,64,32,4,32,0,43,0,0,182,56,0,0,32,4,32,7,106,32,0,65,8,106,43,0,0,182,56,0,0,32,4,32,10,106,33,4,32,0,65,16,106,33,0,32,11,32,1,65,2,106,34,1,71,13,0,11,32,9,69,13,5,11,32,3,32,1,32,7,108,106,32,2,32,1,65,3,116,106,43,0,0,182,56,0,0,15,11,32,4,65,3,113,33,1,65,0,33,10,2,64,32,4,65,4,73,13,0,32,7,65,1,116,33,11,32,7,65,2,116,33,9,32,7,65,3,108,33,12,32,4,65,252,255,255,255,7,113,33,13,65,0,33,10,32,3,33,4,32,2,33,0,3,64,32,4,32,0,41,0,0,55,0,0,32,4,32,7,106,32,0,65,8,106,41,0,0,55,0,0,32,4,32,11,106,32,0,65,16,106,41,0,0,55,0,0,32,4,32,12,106,32,0,65,24,106,41,0,0,55,0,0,32,4,32,9,106,33,4,32,0,65,32,106,33,0,32,13,32,10,65,4,106,34,10,71,13,0,11,32,1,69,13,4,11,32,2,32,10,65,3,116,106,33,2,32,3,32,10,32,7,108,106,33,3,3,64,32,3,32,2,41,0,0,55,0,0,32,2,65,8,106,33,2,32,3,32,7,106,33,3,32,1,65,127,106,34,1,13,0,12,4,11,11,3,64,65,0,33,0,2,64,32,2,43,0,0,34,14,189,66,255,255,255,255,255,255,255,255,255,0,131,34,5,80,32,5,66,128,128,128,128,128,128,128,248,255,0,81,114,32,5,66,128,128,128,128,128,128,128,248,255,0,85,114,13,0,68,0,0,0,0,0,0,0,0,33,8,2,64,32,14,153,68,0,0,0,0,0,0,240,63,99,13,0,2,64,32,14,68,0,0,0,0,0,0,0,0,100,13,0,32,14,154,156,154,33,8,12,1,11,32,14,156,33,8,11,32,8,32,8,68,0,0,0,0,0,0,240,61,162,157,68,0,0,0,0,0,0,240,65,162,161,32,8,166,34,8,68,0,0,0,0,0,0,240,65,160,32,8,32,8,68,0,0,0,0,0,0,0,0,99,27,252,3,33,0,11,32,3,32,0,58,0,0,32,2,65,8,106,33,2,32,3,32,7,106,33,3,32,4,65,127,106,34,4,13,0,12,3,11,11,3,64,65,0,33,0,2,64,32,2,43,0,0,34,14,189,66,255,255,255,255,255,255,255,255,255,0,131,34,5,80,32,5,66,128,128,128,128,128,128,128,248,255,0,81,114,32,5,66,128,128,128,128,128,128,128,248,255,0,85,114,13,0,68,0,0,0,0,0,0,0,0,33,8,2,64,32,14,153,68,0,0,0,0,0,0,240,63,99,13,0,2,64,32,14,68,0,0,0,0,0,0,0,0,100,13,0,32,14,154,156,154,33,8,12,1,11,32,14,156,33,8,11,32,8,32,8,68,0,0,0,0,0,0,240,61,162,157,68,0,0,0,0,0,0,240,65,162,161,32,8,166,34,8,68,0,0,0,0,0,0,240,65,160,32,8,32,8,68,0,0,0,0,0,0,0,0,99,27,252,3,33,0,11,32,3,32,0,59,0,0,32,2,65,8,106,33,2,32,3,32,7,106,33,3,32,4,65,127,106,34,4,13,0,12,2,11,11,3,64,65,0,33,0,2,64,32,2,43,0,0,34,14,189,66,255,255,255,255,255,255,255,255,255,0,131,34,5,80,32,5,66,128,128,128,128,128,128,128,248,255,0,81,114,32,5,66,128,128,128,128,128,128,128,248,255,0,85,114,13,0,68,0,0,0,0,0,0,0,0,33,8,2,64,32,14,153,68,0,0,0,0,0,0,240,63,99,13,0,2,64,32,14,68,0,0,0,0,0,0,0,0,100,13,0,32,14,154,156,154,33,8,12,1,11,32,14,156,33,8,11,32,8,32,8,68,0,0,0,0,0,0,240,61,162,157,68,0,0,0,0,0,0,240,65,162,161,32,8,166,34,8,68,0,0,0,0,0,0,240,65,160,32,8,32,8,68,0,0,0,0,0,0,0,0,99,27,252,3,33,0,11,32,3,32,0,54,0,0,32,2,65,8,106,33,2,32,3,32,7,106,33,3,32,4,65,127,106,34,4,13,0,11,11,11,8,0,65,224,130,129,128,0,11,4,0,65,1,11,9,0,16,133,128,128,128,0,0,11,5,0,32,0,159,11,11,224,2,1,0,65,128,128,1,11,215,2,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,62,255,255,255,63,52,53,54,55,56,57,58,59,60,61,255,255,255,255,255,255,255,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,255,255,255,255,255,255,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,0,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,48,49,50,51,52,53,54,55,56,57,43,47,0,0,0,0,0,0,0,1,1,2,2,4,4,4,0,1,1,2,2,4,4,4,0,198,5,4,110,97,109,101,0,24,23,118,102,95,107,101,114,110,101,108,115,95,118,50,95,119,97,115,109,46,119,97,115,109,1,152,5,19,0,44,95,82,78,118,67,115,107,102,106,57,73,73,107,74,75,112,53,95,49,56,118,102,95,107,101,114,110,101,108,115,95,118,50,95,119,97,115,109,53,97,98,111,114,116,1,51,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,52,105,109,112,111,114,116,101,100,95,104,121,112,111,116,2,51,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,52,105,109,112,111,114,116,101,100,95,97,116,97,110,50,3,49,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,50,105,109,112,111,114,116,101,100,95,115,105,110,4,49,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,50,105,109,112,111,114,116,101,100,95,99,111,115,5,46,95,82,78,118,67,115,53,102,71,72,106,122,87,88,82,97,118,95,55,95,95,95,114,117,115,116,99,49,55,114,117,115,116,95,98,101,103,105,110,95,117,110,119,105,110,100,6,13,98,54,52,95,100,101,99,111,100,101,95,97,116,7,55,95,82,78,118,78,116,67,115,52,78,73,101,120,119,86,49,70,71,88,95,52,99,111,114,101,57,112,97,110,105,99,107,105,110,103,49,56,112,97,110,105,99,95,98,111,117,110,100,115,95,99,104,101,99,107,8,57,95,82,78,118,78,116,78,116,67,115,52,78,73,101,120,119,86,49,70,71,88,95,52,99,111,114,101,53,115,108,105,99,101,53,105,110,100,101,120,49,54,115,108,105,99,101,95,105,110,100,101,120,95,102,97,105,108,9,13,98,54,52,95,101,110,99,111,100,101,95,97,116,10,10,99,111,109,112,111,110,101,110,116,115,11,75,95,82,78,118,78,116,78,116,67,115,52,78,73,101,120,119,86,49,70,71,88,95,52,99,111,114,101,57,112,97,110,105,99,107,105,110,103,49,49,112,97,110,105,99,95,99,111,110,115,116,50,51,112,97,110,105,99,95,99,111,110,115,116,95,100,105,118,95,98,121,95,122,101,114,111,12,12,102,105,103,104,116,101,114,95,115,116,101,112,13,14,105,110,116,101,114,99,101,112,116,95,116,105,109,101,14,11,116,121,112,101,100,95,108,101,95,97,116,15,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,16,9,118,102,95,118,50,95,97,98,105,17,45,95,82,78,118,78,116,67,115,52,78,73,101,120,119,86,49,70,71,88,95,52,99,111,114,101,57,112,97,110,105,99,107,105,110,103,57,112,97,110,105,99,95,102,109,116,18,4,115,113,114,116,9,10,1,0,7,46,114,111,100,97,116,97,0,77,9,112,114,111,100,117,99,101,114,115,2,8,108,97,110,103,117,97,103,101,1,4,82,117,115,116,0,12,112,114,111,99,101,115,115,101,100,45,98,121,1,5,114,117,115,116,99,29,49,46,57,57,46,49,32,40,53,56,99,102,56,102,57,99,51,32,50,48,50,54,45,49,48,45,49,51,41,0,148,1,15,116,97,114,103,101,116,95,102,101,97,116,117,114,101,115,8,43,11,98,117,108,107,45,109,101,109,111,114,121,43,15,98,117,108,107,45,109,101,109,111,114,121,45,111,112,116,43,22,99,97,108,108,45,105,110,100,105,114,101,99,116,45,111,118,101,114,108,111,110,103,43,10,109,117,108,116,105,118,97,108,117,101,43,15,109,117,116,97,98,108,101,45,103,108,111,98,97,108,115,43,19,110,111,110,116,114,97,112,112,105,110,103,45,102,112,116,111,105,110,116,43,15,114,101,102,101,114,101,110,99,101,45,116,121,112,101,115,43,8,115,105,103,110,45,101,120,116]);
 // END GENERATED V2 WASM

  // ----------------------------------------------------------- Rust kernels ---
  // The bodies above stay untouched and are the reference. Everything below runs
  // them as WebAssembly when the device provides it, and hands any input the
  // kernel will not take straight back to them. The wrappers reproduce the
  // reference's own preconditions in the reference's order, so an invalid record
  // throws the same message either way, and `metrics.kernelCalls` records what
  // actually answered — a silent fall back to JavaScript is therefore visible in
  // `VF2Core.kernels()` and in the test evidence rather than claimed away.
  const KERNEL_ABI = 1;
  // First host arena address. The module's own data and stack stay below this
  // (built with a 16 KiB stack cap, asserted at build time), so no region the
  // module reserves can be read back as kernel input.
  const KERNEL_BASE = 65536;
  // Element kinds of the compact save records, in the order `vf-kernels` numbers
  // them (u8 i8 u16 i16 u32 i32 f32 f64).
  const KERNEL_TYPES = {
    u8: [Uint8Array, 0, 1], i8: [Int8Array, 1, 1],
    u16: [Uint16Array, 2, 2], i16: [Int16Array, 3, 2],
    u32: [Uint32Array, 4, 4], i32: [Int32Array, 5, 4],
    f32: [Float32Array, 6, 4], f64: [Float64Array, 7, 8]
  };
  // Packed slot addresses of `fighter_step`, as Float64 indices.
  const STEP = { vx: 0, vy: 1, now: 2, interval: 3, turn: 4, emergency: 5, bearing: 6, turnSign: 7, turnUntil: 8,
    outVx: 9, outVy: 10, outBearing: 11, outTurnSign: 12, outTurnUntil: 13 };

  function kernelLayout(capacity) {
    let at = KERNEL_BASE;
    const region = (bytes, align) => { at = (at + align - 1) & -align; const start = at; at += bytes; return start; };
    const layout = {
      capacity,
      mat: region(capacity, 8),
      seen: region(capacity, 8),
      queue: region(capacity * 4, 4),
      counts: region(((capacity >> 1) + 8) * 4, 4),
      cells: region((capacity + 1) * 4, 4),
      decode: region(capacity, 8),
      text: region(capacity * 2 + 16, 8),
      encIn: region(capacity, 8),
      b64: region((Math.ceil(capacity / 3) * 4 + 8), 8),
      f64: region(capacity * 8 + 128, 8)
    };
    layout.bytes = at;
    return layout;
  }

  const kernel = { engine: 'js-reference', reason: '', instance: null, exports: null, memory: null,
    layout: null, views: new Map(), compiled: null, wanted: true };

  // Off-switches, for a paired reference run: a URL flag in the browser and an
  // environment variable in Node (where the pure test suites load this module).
  if (typeof location === 'object' && location && typeof location.search === 'string'
      && /(?:^|[?&])v2-kernel=js(?:&|$)/.test(location.search)) {
    kernel.wanted = false; kernel.reason = 'disabled by ?v2-kernel=js';
  }
  if (typeof process !== 'undefined' && process && process.env && process.env.VF_DISABLE_V2_KERNEL_WASM === '1') {
    kernel.wanted = false; kernel.reason = 'disabled by VF_DISABLE_V2_KERNEL_WASM';
  }

  function instantiate() {
    if (kernel.exports) return true;
    if (!kernel.wanted) return false;
    try {
      if (typeof WebAssembly === 'undefined') throw Error('WebAssembly unavailable');
      if (!V2_WASM.length) throw Error('The V2 kernel is not embedded in this build');
      if (!kernel.compiled) kernel.compiled = new WebAssembly.Module(V2_WASM);
      // The import names are deliberate: LLVM recognises a declaration called
      // `hypot`, `atan2`, `sin` or `cos` as the libc call and expands it into its
      // own formula, which is not the value this browser computes. Importing the
      // host functions makes the kernel and the JavaScript fallback agree because
      // they call the identical implementation, not because they approximate it.
      const instance = new WebAssembly.Instance(kernel.compiled, {
        vf: { exactHypot: Math.hypot, exactAtan2: Math.atan2, exactSin: Math.sin, exactCos: Math.cos },
        env: { abort() { throw Error('V2 kernel rejected its input'); } }
      });
      if (typeof instance.exports.vf_v2_abi !== 'function' || instance.exports.vf_v2_abi() !== KERNEL_ABI)
        throw Error('V2 kernel ABI mismatch');
      if (typeof instance.exports.vf_reserved_below === 'function' && instance.exports.vf_reserved_below() > KERNEL_BASE)
        throw Error('V2 kernel reserves memory the host arenas use');
      kernel.instance = instance; kernel.exports = instance.exports; kernel.memory = instance.exports.memory;
      kernel.layout = kernelLayout(1024);
      kernel.engine = 'rust-wasm';
      return true;
    } catch (error) {
      kernel.wanted = false; kernel.exports = null; kernel.engine = 'js-reference';
      kernel.reason = String(error && error.message || error);
      return false;
    }
  }

  // Ensures linear memory covers the arena block of a layout. `memory.grow`
  // detaches the old ArrayBuffer, so the cached views go with it.
  function ensureMemory(layout) {
    const pages = Math.ceil(layout.bytes / 65536), current = kernel.memory.buffer.byteLength / 65536;
    if (pages > current) { kernel.memory.grow(pages - current); kernel.views.clear(); }
  }

  function regionCapacity(needed) {
    if (kernel.exports && (!kernel.layout || needed > kernel.layout.capacity)) {
      let capacity = kernel.layout ? kernel.layout.capacity : 1024;
      while (capacity < needed) capacity *= 2;
      kernel.layout = kernelLayout(capacity);
    }
    if (kernel.layout) ensureMemory(kernel.layout);
    return kernel.layout;
  }

  // Cached views of linear memory. A view is rebuilt whenever the backing buffer
  // identity changes, the requested base or length differs, or a different
  // element type asks for the same region — the key must include the type, or a
  // `Uint8Array` gather of the decode region would be handed to a `Uint16Array`
  // gather of the same span. What the kernel reads/writes is exactly what a
  // fresh view would produce; only the per-call TypedArray allocation is removed.
  function view(Ctor, base, length) {
    const buffer = kernel.memory.buffer, key = Ctor.name + ':' + base + ':' + length;
    let entry = kernel.views.get(key);
    if (!entry || entry.buffer !== buffer) { entry = { buffer, value: new Ctor(buffer, base, length) }; kernel.views.set(key, entry); }
    return entry.value;
  }

  // Records an unexpected kernel failure and stops using the kernel for the rest
  // of the session, so the answer comes from the reference instead. Validation
  // results the reference also reports (a malformed record) are thrown as-is and
  // do not disable anything.
  function decline(error, fallback) {
    kernel.exports = null; kernel.engine = 'js-reference'; kernel.reason = String(error && error.message || error);
    metrics.kernelFallbacks++;
    return fallback();
  }

  function kernelComponents(mat, nx, ny, nz, workspace) {
    if (!kernel.exports || workspace !== undefined) return components(mat, nx, ny, nz, workspace);
    const n = mat.length, plane = nx * ny;
    if (n !== plane * nz) throw new Error('Invalid hull volume dimensions.');
    if (!n) { metrics.topologyJobs++; return []; }
    // The kernel addresses cells with i32 arithmetic; fractional or wrapping
    // sizes (where the reference's Float64 divisions would disagree) and views
    // that are not raw byte buffers stay on the reference.
    if (!Number.isInteger(nx) || !Number.isInteger(ny) || !Number.isInteger(nz)
        || !(nx > 0 && ny > 0 && nz > 0) || plane > 2147483647
        || !ArrayBuffer.isView(mat) || mat.BYTES_PER_ELEMENT !== 1) return components(mat, nx, ny, nz);
    try {
      const layout = regionCapacity(n);
      view(Uint8Array, layout.mat, n).set(mat);
      const groups = kernel.exports.components(layout.mat, nx, ny, nz, layout.seen, layout.queue, layout.counts, layout.cells, n);
      const counts = view(Uint32Array, layout.counts, groups), cells = view(Uint32Array, layout.cells, n);
      const out = new Array(groups);
      let at = 0;
      for (let g = 0; g < groups; g++) {
        const size = counts[g], group = new Array(size);
        // A preallocated loop, not Array.prototype.slice.call on the view:
        // measured at 18k cells in one group, slice.call costs 0.30 ms of
        // megamorphic copies where this costs 0.01 ms, and the reference's
        // own `cells.push` shape is what the returned groups must look like.
        for (let i = 0; i < size; i++) group[i] = cells[at + i];
        out[g] = group;
        at += size;
      }
      metrics.topologyJobs++; metrics.kernelCalls++;
      return out;
    } catch (error) { return decline(error, () => components(mat, nx, ny, nz, workspace)); }
  }

  function kernelInterceptTime(dx, dy, vx, vy, speed) {
    if (!kernel.exports || typeof dx !== 'number' || typeof dy !== 'number' || typeof vx !== 'number'
        || typeof vy !== 'number' || typeof speed !== 'number') return interceptTime(dx, dy, vx, vy, speed);
    try {
      const t = kernel.exports.intercept_time(dx, dy, vx, vy, speed);
      metrics.kernelCalls++;
      return t;
    } catch (error) { return decline(error, () => interceptTime(dx, dy, vx, vy, speed)); }
  }

  function kernelFighterVelocity(ship, pilot, vx, vy, now, interval, turn, emergency) {
    const numeric = typeof vx === 'number' && typeof vy === 'number' && typeof now === 'number'
      && typeof interval === 'number' && typeof turn === 'number';
    if (!kernel.exports || !numeric || typeof pilot.flightBearing !== 'number'
        || typeof pilot.turnSign !== 'number' || typeof pilot.turnUntil !== 'number') {
      return fighterVelocity(ship, pilot, vx, vy, now, interval, turn, emergency);
    }
    try {
      const layout = regionCapacity(16);
      const slots = view(Float64Array, layout.f64, 14);
      slots[STEP.vx] = vx; slots[STEP.vy] = vy; slots[STEP.now] = now; slots[STEP.interval] = interval;
      slots[STEP.turn] = turn; slots[STEP.emergency] = emergency ? 1 : 0;
      slots[STEP.bearing] = pilot.flightBearing; slots[STEP.turnSign] = pilot.turnSign; slots[STEP.turnUntil] = pilot.turnUntil;
      kernel.exports.fighter_step(layout.f64);
      // The reference mutates the pilot and returns a fresh velocity object; so
      // does this, in the same order, with the host's own transcendentals.
      pilot.flightBearing = slots[STEP.outBearing];
      pilot.turnSign = slots[STEP.outTurnSign];
      pilot.turnUntil = slots[STEP.outTurnUntil];
      const out = { vx: slots[STEP.outVx], vy: slots[STEP.outVy] };
      metrics.kernelCalls++;
      return out;
    } catch (error) { return decline(error, () => fighterVelocity(ship, pilot, vx, vy, now, interval, turn, emergency)); }
  }

  function ascii(bytes) {
    // Chunked to keep the argument list bounded, exactly as the reference bounds
    // its intermediate string; the joined result is identical.
    if (bytes.length <= 8192) return String.fromCharCode.apply(null, bytes);
    let out = '';
    for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + 8192, bytes.length)));
    return out;
  }

  function kernelBytesToBase64(bytes) {
    if (!kernel.exports || !ArrayBuffer.isView(bytes) || bytes.BYTES_PER_ELEMENT !== 1) return bytesToBase64(bytes);
    try {
      const length = bytes.length;
      if (!length) return '';
      const encoded = (Math.ceil(length / 3) * 4);
      const layout = regionCapacity(Math.max(length, encoded));
      view(Uint8Array, layout.encIn, length).set(bytes);
      const written = kernel.exports.b64_encode_at(layout.encIn, length, layout.b64, encoded);
      if (written !== encoded) throw Error('V2 kernel base64 output did not fit');
      metrics.kernelCalls++;
      return ascii(view(Uint8Array, layout.b64, encoded));
    } catch (error) { return decline(error, () => bytesToBase64(bytes)); }
  }

  function kernelBase64ToBytes(text) {
    if (!kernel.exports || typeof text !== 'string' || text.length % 4) {
      if (typeof text !== 'string' || text.length % 4) throw new Error('Invalid compact voxel bytes.');
      return base64ToBytes(text);
    }
    try {
      const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
      const length = text.length / 4 * 3 - padding;
      if (!Number.isSafeInteger(length) || length < 0) return base64ToBytes(text); // reference reports it
      const layout = regionCapacity(Math.max(text.length, length));
      // The reference validates the whole body before decoding; the kernel does
      // the same scan, so only the shape checks are duplicated here. Characters
      // outside Latin-1 have no byte in this alphabet and map to an invalid one.
      const target = view(Uint8Array, layout.text, text.length);
      for (let i = 0; i < text.length; i++) { const code = text.charCodeAt(i); target[i] = code < 256 ? code : 255; }
      const status = kernel.exports.b64_decode_at(layout.text, text.length, layout.decode, length);
      if (status === -2) throw new Error('Compact voxel byte count does not match its length.');
      if (status !== 0) throw new Error('Invalid compact voxel bytes.');
      metrics.kernelCalls++;
      return new Uint8Array(view(Uint8Array, layout.decode, length));
    } catch (error) {
      if (error instanceof Error && /^(Invalid compact voxel bytes\.|Compact voxel byte count does not match its length\.)$/.test(error.message)) throw error;
      return decline(error, () => base64ToBytes(text));
    }
  }

  function kernelEncodeTyped(array, name) {
    if (!kernel.exports) return encodeTyped(array, name);
    const spec = Object.hasOwn(KERNEL_TYPES, name) ? KERNEL_TYPES[name] : null;
    if (!spec || !(array instanceof spec[0])) return encodeTyped(array, name);
    try {
      const length = array.length, size = spec[2];
      if (!Number.isSafeInteger(length) || length < 0) return encodeTyped(array, name);
      const bytes = length * size, encoded = (Math.ceil(bytes / 3) * 4);
      const layout = regionCapacity(Math.max(length, bytes, encoded));
      // Elements travel as Float64 slots: every supported element type, signed
      // zero included, is exactly representable in a Float64.
      view(Float64Array, layout.f64, length).set(array);
      kernel.exports.typed_le_at(spec[1], 1, layout.f64, layout.encIn, length);
      const written = kernel.exports.b64_encode_at(layout.encIn, bytes, layout.b64, encoded);
      if (written !== encoded) throw Error('V2 kernel base64 output did not fit');
      metrics.kernelCalls++;
      return { __typed: name, base64: ascii(view(Uint8Array, layout.b64, encoded)), length };
    } catch (error) { return decline(error, () => encodeTyped(array, name)); }
  }

  function kernelDecodeTyped(record) {
    if (!kernel.exports || !record || typeof record !== 'object') return decodeTyped(record);
    const name = record.__typed;
    if (!Object.hasOwn(KERNEL_TYPES, name)) return decodeTyped(record); // reference throws 'Invalid typed array length.'
    const spec = KERNEL_TYPES[name], Ctor = spec[0], size = spec[2];
    if (!Number.isSafeInteger(record.length) || record.length < 0) return decodeTyped(record);
    const text = record.base64;
    const padding = typeof text === 'string' && text.endsWith('==') ? 2 : typeof text === 'string' && text.endsWith('=') ? 1 : 0;
    if (typeof text !== 'string' || text.length % 4 || text.length / 4 * 3 - padding !== record.length * size) return decodeTyped(record);
    try {
      const bytes = record.length * size;
      const layout = regionCapacity(Math.max(record.length, bytes, text.length));
      const target = view(Uint8Array, layout.text, text.length);
      for (let i = 0; i < text.length; i++) { const code = text.charCodeAt(i); target[i] = code < 256 ? code : 255; }
      const status = kernel.exports.b64_decode_at(layout.text, text.length, layout.decode, bytes);
      if (status === -2) throw new Error('Compact voxel byte count does not match its length.');
      if (status !== 0) throw new Error('Invalid compact voxel bytes.');
      const out = new Ctor(record.length);
      // The decode region is eight-byte aligned, so a same-typed view of it is
      // exactly the little-endian gather the reference performs element by
      // element, bit for bit (signed zero and NaN payloads included).
      out.set(view(size === 1 ? Uint8Array : Ctor, layout.decode, size === 1 ? bytes : record.length));
      metrics.kernelCalls++;
      return out;
    } catch (error) {
      if (error instanceof Error && /^(Invalid compact voxel bytes\.|Compact voxel byte count does not match its length\.)$/.test(error.message)) throw error;
      return decline(error, () => decodeTyped(record));
    }
  }

  instantiate();

  function kernels() {
    return { engine: kernel.engine, wanted: kernel.wanted, abi: KERNEL_ABI, reason: kernel.reason,
      calls: metrics.kernelCalls, fallbacks: metrics.kernelFallbacks,
      arenaBytes: kernel.layout ? kernel.layout.bytes - KERNEL_BASE : 0 };
  }

  // Selects the engine. 'js' forces the reference (used for the paired
  // reference-vs-kernel comparison), 'wasm' attempts to bring the kernel back.
  function setEngine(mode) {
    if (mode === 'js') { kernel.wanted = false; kernel.exports = null; kernel.engine = 'js-reference'; kernel.reason = 'selected by setEngine'; }
    else if (mode === 'wasm') { kernel.wanted = true; kernel.reason = ''; instantiate(); }
    else throw new Error("V2 kernel engine must be 'js' or 'wasm'.");
    return kernels();
  }

  return { VERSION, metrics,
    components: kernelComponents, gridNear, forkHull, writableMaterial,
    interceptTime: kernelInterceptTime, fighterVelocity: kernelFighterVelocity,
    encodeTyped: kernelEncodeTyped, decodeTyped: kernelDecodeTyped,
    bytesToBase64: kernelBytesToBase64, base64ToBytes: kernelBase64ToBytes,
    readBounded, compressionWorker, memoryOf, kernels, setEngine };
});
