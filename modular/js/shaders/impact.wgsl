// Voidfront impacts 1.0 - conservative ballistic candidate generation (VF-023 Step 5).
// One thread per projectile segment. Each thread tests its swept segment against
// every packed target with a pure segment-vs-bounding-circle test and appends one
// record per hit into its own fixed slice of the event buffer.
//
// RECORD LAYOUT (8 x u32, IMPACT_RECORD_STRIDE):
//   [0] processingOrdinal  [1] contactOrdinal  [2] targetSlot (packed index)
//   [3] contactTbits (f32 bitcast of the broadphase bound-test t; host recomputes
//       the exact contact t, this value is ordering context only)
//   [4] flags: bit0=rock bit1=ship bit2=debris bit3=shieldPossible
//   [5] targetId  [6] targetGeneration  [7] hullRevision (statics: 0xFFFFFFFF)
// Key schema (impactEventKey = worldEpoch:tick:processingOrdinal:contactOrdinal:
// phase:seq): worldEpoch/tick/phase are tick context and seq is stamped HOST-side
// in drain order. The GPU emits slices in (processingOrdinal, contactOrdinal)
// pack order, so host seq assignment in slice order reproduces the exact commit
// order. The host recordImpactCommit gate (impactApplied exactly-once map) stays
// the only commit path; GPU records are advisory candidates in Step 5.
//
// CONSERVATIVE (superset) ARGUMENT: the bound test uses bound0 + segR + MARGIN
// with bound0 = max(shieldEllipseMax, hullHalfDiag) for ships (hullHalfDiag covers
// every swept voxel), rock radius for statics, hullHalfDiag for debris, and
// MARGIN = 12.0 covering f32 rounding plus one tick of ship interpolation (the
// host rayShield/traceHullWide tests interpolate px->x). Any exact host contact
// (segCircle / rayShield ellipse / traceHullWide voxel) implies a bound-circle
// hit, hence a record. A missing record for a true contact is counted host-side
// as a parity mismatch and never touches gameplay.
// Skip rules mirror updateRounds exactly: station-site-source, source-self (ships
// skipped unless the round was fired by a wreck; debris skipped when fired by a
// wreck), dead / warping / in-transit ships, dead or fresh (age < 0.10) debris.
// Team / friendly-fire is NOT skipped here; the host handler resolves it, exactly
// like the reference scan.
//
// DETERMINISM: slices are fixed-size (no atomic append for records); the only
// atomics are the total/overflow counters, which are order-free sums. Identical
// inputs produce identical buffers. Overflow truncates a slice and bumps stat[1];
// the host counts it and keeps the exact host set as the commit source.
struct P {
  nSeg: u32,
  nTgt: u32,
  slice: u32,
  dt: f32,
  wW: f32,
  wH: f32,
  pad0: u32,
  pad1: u32,
};
struct SegF {
  a: vec4<f32>,
  b: vec4<f32>,
};
struct SegU {
  a: vec4<u32>,
  b: vec4<u32>,
};
struct TgtF {
  v: vec4<f32>,
};
struct TgtU {
  a: vec4<u32>,
  b: vec4<u32>,
};
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> segF: array<SegF>;
@group(0) @binding(2) var<storage, read> segU: array<SegU>;
@group(0) @binding(3) var<storage, read> tgtF: array<TgtF>;
@group(0) @binding(4) var<storage, read> tgtU: array<TgtU>;
@group(0) @binding(5) var<storage, read_write> events: array<u32>;
@group(0) @binding(6) var<storage, read_write> stat: array<atomic<u32>, 2>;
@group(0) @binding(7) var<storage, read_write> counts: array<u32>;
const MARGIN: f32 = 12.0;
const NO_REV: u32 = 4294967295u;
const T_MISS: f32 = 2.0;
fn seg_circle(ax: f32, ay: f32, bx: f32, by: f32, cx: f32, cy: f32, r: f32) -> f32 {
  let dx = bx - ax;
  let dy = by - ay;
  let ox = ax - cx;
  let oy = ay - cy;
  let a = dx * dx + dy * dy;
  let c = ox * ox + oy * oy - r * r;
  if (c < -0.001) {
    return 0.0;
  }
  if (a < 1e-14) {
    return T_MISS;
  }
  let b = ox * dx + oy * dy;
  if (b >= 0.0) {
    return T_MISS;
  }
  let det = b * b - a * c;
  if (det < 0.0) {
    return T_MISS;
  }
  let t = (-b - sqrt(det)) / a;
  if (t >= -1e-7 && t <= 1.0) {
    return max(0.0, t);
  }
  return T_MISS;
}
@compute @workgroup_size(64) fn emit_impacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  if (s >= p.nSeg) {
    return;
  }
  let fa = segF[s].a;
  let segR = segF[s].b.x;
  let ua = segU[s].a;
  let ub = segU[s].b;
  let srcId = ua.z;
  let srcWreck = (ua.w & 1u) != 0u;
  let siteSrc = ub.x;
  var n = 0u;
  var trunc = false;
  for (var t = 0u; t < p.nTgt; t++) {
    let ta = tgtU[t].a;
    let tb = tgtU[t].b;
    let kind = ta.w;
    if ((kind & 1u) == 0u) {
      continue;
    }
    let isRock = (kind & 2u) != 0u;
    let isShip = (kind & 4u) != 0u;
    let isDeb = (kind & 8u) != 0u;
    if (isRock) {
      if ((kind & 16u) != 0u && tb.x == siteSrc) {
        continue;
      }
    } else {
      if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {
        continue;
      }
      if (isShip) {
        if (!srcWreck && ta.x == srcId) {
          continue;
        }
      } else {
        if ((kind & 32u) == 0u) {
          continue;
        }
        if (srcWreck && ta.x == srcId) {
          continue;
        }
      }
    }
    let tf = tgtF[t].v;
    let tt = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.z + segR + MARGIN);
    if (tt > 1.0) {
      continue;
    }
    if (n >= p.slice) {
      trunc = true;
      continue;
    }
    var flags = select(select(2u, 4u, isShip), 1u, isRock);
    if (isShip && tf.w > 0.0) {
      let ts = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.w + segR + MARGIN);
      if (ts <= 1.0) {
        flags |= 8u;
      }
    }
    let o = (s * p.slice + n) * 8u;
    events[o] = ua.x;
    events[o + 1u] = ua.y;
    events[o + 2u] = t;
    events[o + 3u] = bitcast<u32>(tt);
    events[o + 4u] = flags;
    events[o + 5u] = ta.x;
    events[o + 6u] = ta.y;
    events[o + 7u] = ta.z;
    n++;
  }
  counts[s] = n;
  if (trunc) {
    atomicAdd(&stat[1], 1u);
  }
  atomicAdd(&stat[0], n);
}
// VF-024 Step 6 — full ballistic lifecycle (advance_rounds). Same conservative
// bound test as emit_impacts, but each thread ALSO integrates linear motion and
// lifetime for one plain round over the tick:
//
// LIFECYCLE PACK (differs from emit_impacts; same buffers, rewritten per dispatch):
//   segF[s].a = (x, y, vx, vy)      segF[s].b = (r, 0, 0, 0)
//   segU[s].a = (proc, 0, srcId, flags)   segU[s].b = (siteSrc, ageBits, fuseBits, maxAgeBits)
//   P = (nSeg, nTgt, slice, dt, W, H, 0, 0) — 32 bytes; emit_impacts reads only
//   the first three words and ignores the rest, so the shared uniform is safe.
// maxAge is resolved HOST-side (maxAge||25, the exact updateRounds default); the
// kernel only compares. age/fuse ride as f32 bits; the host re-verifies every
// lifetime decision in f64 and the host value always wins on disagreement.
//
// PER-THREAD WORK: nx = x+vx*dt, ny = y+vy*dt (linear; swept contact uses the
// same seg_circle math over (x,y)->(nx,ny)); age+=dt, fuse-=dt; alive =
// !(fuse<=0 || age>maxAge || out-of-bounds). Then the emit_impacts bound loop
// over the (x,y)->(nx,ny) segment, records into the same fixed slice layout.
//
// ALIVE/DEAD BITMASK (compact, high bit of counts): counts[s] =
// contactCount | (alive<<31). The host reads alive as bit 31 and the count
// as the low 31 bits. Host motion stays authoritative (f64); the kernel
// positions feed the segment test and the OOB check only.
@compute @workgroup_size(64) fn advance_rounds(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  if (s >= p.nSeg) {
    return;
  }
  let fa = segF[s].a;
  let segR = segF[s].b.x;
  let ua = segU[s].a;
  let ub = segU[s].b;
  let srcId = ua.z;
  let srcWreck = (ua.w & 1u) != 0u;
  let siteSrc = ub.x;
  let age = bitcast<f32>(ub.y) + p.dt;
  let fuse = bitcast<f32>(ub.z) - p.dt;
  let maxAge = bitcast<f32>(ub.w);
  let nx = fa.x + fa.z * p.dt;
  let ny = fa.y + fa.w * p.dt;
  var alive = 1u;
  if (fuse <= 0.0 || age > maxAge || nx < 0.0 || ny < 0.0 || nx > p.wW || ny > p.wH) {
    alive = 0u;
  }
  var n = 0u;
  var trunc = false;
  for (var t = 0u; t < p.nTgt; t++) {
    let ta = tgtU[t].a;
    let tb = tgtU[t].b;
    let kind = ta.w;
    if ((kind & 1u) == 0u) {
      continue;
    }
    let isRock = (kind & 2u) != 0u;
    let isShip = (kind & 4u) != 0u;
    let isDeb = (kind & 8u) != 0u;
    if (isRock) {
      if ((kind & 16u) != 0u && tb.x == siteSrc) {
        continue;
      }
    } else {
      if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {
        continue;
      }
      if (isShip) {
        if (!srcWreck && ta.x == srcId) {
          continue;
        }
      } else {
        if ((kind & 32u) == 0u) {
          continue;
        }
        if (srcWreck && ta.x == srcId) {
          continue;
        }
      }
    }
    let tf = tgtF[t].v;
    let tt = seg_circle(fa.x, fa.y, nx, ny, tf.x, tf.y, tf.z + segR + MARGIN);
    if (tt > 1.0) {
      continue;
    }
    if (n >= p.slice) {
      trunc = true;
      continue;
    }
    var flags = select(select(2u, 4u, isShip), 1u, isRock);
    if (isShip && tf.w > 0.0) {
      let ts = seg_circle(fa.x, fa.y, nx, ny, tf.x, tf.y, tf.w + segR + MARGIN);
      if (ts <= 1.0) {
        flags |= 8u;
      }
    }
    let o = (s * p.slice + n) * 8u;
    events[o] = ua.x;
    events[o + 1u] = ua.y;
    events[o + 2u] = t;
    events[o + 3u] = bitcast<u32>(tt);
    events[o + 4u] = flags;
    events[o + 5u] = ta.x;
    events[o + 6u] = ta.y;
    events[o + 7u] = ta.z;
    n++;
  }
  counts[s] = n | (alive << 31u);
  if (trunc) {
    atomicAdd(&stat[1], 1u);
  }
  atomicAdd(&stat[0], n);
}
// VF-025 Step 7a — point-defense interception candidates (emit_pd). One thread
// per PD round segment. Same moving-frame math as interceptCandidate in
// 03-main.js: the target snapshot (x0,y0) already includes elapsed
// (_pdX+_pdVx*elapsed), the kernel advances it by left (_pdVx*left) and tests
// the PD segment against the target segment in the target's relative frame:
//
//   seg_circle(px-x0, py-y0, ex-x1, ey-y1, 0, 0, rPd + rT + 1.5)
//
// with nearest-t wins (single record per segment, slice slot 0).
//
// PD PACK (own interpretation of the shared buffers; never mixed with
// emit_impacts packs in one dispatch):
//   segF[s].a = (px, py, ex, ey)      segF[s].b = (rPd, 0, 0, 0)
//   segU[s].a = (proc, contact, srcTeam, srcId)
//   segU[s].b = (tick, elapsedBits, leftBits, 0)
//   tgtF[t].v = (x0, y0, vx, vy)      (x0 = _pdX+_pdVx*elapsed at pack time)
//   tgtU[t].a = (id, gen, rBits, team)
//   tgtU[t].b = (goneFlag, pdTick, pdHPBits, 0)
// P uniform words 0..2 (nSeg, nTgt, slice) only; the rest are ignored.
// RECORD: same stride-8 layout; flags bit4 (16u) marks PD; [7] carries 0.
// Determinism: fixed slices, one record max per segment, no atomics except
// the order-free stat counters.
@compute @workgroup_size(64) fn emit_pd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  if (s >= p.nSeg) {
    return;
  }
  let fa = segF[s].a;
  let rPd = segF[s].b.x;
  let ua = segU[s].a;
  let ub = segU[s].b;
  let tickW = ub.x;
  let srcTeam = ua.z;
  var bestT = 2.0;
  var bestSlot = 0u;
  var bestId = 0u;
  var bestGen = 0u;
  var bestR = 0.0;
  var found = false;
  for (var t = 0u; t < p.nTgt; t++) {
    let ta = tgtU[t].a;
    let tb = tgtU[t].b;
    if (ta.w == srcTeam) {
      continue;
    }
    if ((tb.x & 3u) != 0u) {
      continue;
    }
    if (tb.y != tickW) {
      continue;
    }
    let tf = tgtF[t].v;
    let rT = bitcast<f32>(ta.z);
    let x1 = tf.x + tf.z * bitcast<f32>(ub.z);
    let y1 = tf.y + tf.w * bitcast<f32>(ub.z);
    let tt = seg_circle(fa.x - tf.x, fa.y - tf.y, fa.z - x1, fa.w - y1, 0.0, 0.0, rPd + rT + 1.5);
    if (tt > 1.0) {
      continue;
    }
    if (!found || tt < bestT) {
      bestT = tt;
      bestSlot = t;
      bestId = ta.x;
      bestGen = ta.y;
      bestR = rT;
      found = true;
    }
  }
  if (!found) {
    counts[s] = 0u;
    return;
  }
  let o = (s * p.slice) * 8u;
  events[o] = ua.x;
  events[o + 1u] = ua.y;
  events[o + 2u] = bestSlot;
  events[o + 3u] = bitcast<u32>(bestT);
  events[o + 4u] = 16u;
  events[o + 5u] = bestId;
  events[o + 6u] = bestGen;
  events[o + 7u] = 0u;
  counts[s] = 1u;
  atomicAdd(&stat[0], 1u);
}
// VF-025 Step 7b — blast/AoE candidate generation (emit_blast). One thread
// per detonation event. Same membership as detonate in 03-main.js: ships
// alive, !transit, warp<=0, team!=source team, id!=directHit. Coarse
// distance cull dd<=s.r+radius (host keeps the voxel-nearest-cell,
// blastLineClear, shield-absorb, damageHull+impulse handlers). Emits one
// ordered record per affected hull reusing the stride-8 layout; flags bit5
// (32u) marks blast; [3] carries the coarse distance bits (ordering context
// only); [7] carries the hull revision for host validation. Determinism:
// fixed slices, pack-order scan, no atomics except order-free stat counters.
@compute @workgroup_size(64) fn emit_blast(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  if (s >= p.nSeg) {
    return;
  }
  let fa = segF[s].a;
  let fb = segF[s].b;
  let ua = segU[s].a;
  let ub = segU[s].b;
  let bx = fa.x;
  let by = fa.y;
  let radius = fa.z;
  let srcTeam = ua.z;
  let directHit = ub.x;
  var n = 0u;
  var trunc = false;
  for (var t = 0u; t < p.nTgt; t++) {
    let ta = tgtU[t].a;
    let tb = tgtU[t].b;
    let kind = ta.w;
    if ((kind & 4u) == 0u) {
      continue;
    }
    if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {
      continue;
    }
    let tf = tgtF[t].v;
    if (tf.w == f32(srcTeam)) {
      continue;
    }
    if (ta.x == directHit) {
      continue;
    }
    let dx = tf.x - bx;
    let dy = tf.y - by;
    let bound = tf.z + radius;
    if (dx * dx + dy * dy > bound * bound) {
      continue;
    }
    if (n >= p.slice) {
      trunc = true;
      continue;
    }
    let o = (s * p.slice + n) * 8u;
    events[o] = ua.x;
    events[o + 1u] = ua.y;
    events[o + 2u] = t;
    events[o + 3u] = bitcast<u32>(sqrt(dx * dx + dy * dy));
    events[o + 4u] = 32u;
    events[o + 5u] = ta.x;
    events[o + 6u] = ta.y;
    events[o + 7u] = ta.z;
    n++;
  }
  counts[s] = n;
  if (trunc) {
    atomicAdd(&stat[1], 1u);
  }
  atomicAdd(&stat[0], n);
}
// VF-025 Step 7c — beam swept-segment candidates (emit_beam). One thread
// per beam shot (origin, end, radius). Same membership as the three host
// trace loops (traceTerranBeam / traceEscalationBeam / traceComponentBeam
// pass 1): rocks always live, ships alive/!transit/warp<=0/id!=self, debris
// alive/age>=0.1. Same-team ships are KEPT (they occlude the ray host-side);
// the host rayShield/traceHullWide exact probes stay authoritative and select
// nearest. Conservative bound test (bound0 + segR + MARGIN, MARGIN = 12.0
// shared with emit_impacts) with bound0 = rock r / max(shieldMax,
// hullHalfDiag) / debris hullHalfDiag. Emits one ordered record per bound hit
// reusing the stride-8 layout; flags bit6 (64u) marks beam, [3] carries the
// bound-test t bits (ordering context only), [7] the hull revision (statics:
// NO_REV). Determinism: fixed slices, pack-order scan, order-free stat
// atomics only. 3-pass penetration stays host; commit stays on the existing
// absorbBank/damageHull recordImpactCommit path (off-window damage shape).
@compute @workgroup_size(64) fn emit_beam(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  if (s >= p.nSeg) {
    return;
  }
  let fa = segF[s].a;
  let fb = segF[s].b;
  let ua = segU[s].a;
  let ub = segU[s].b;
  let segR = fb.x;
  let selfId = ub.x;
  var n = 0u;
  var trunc = false;
  for (var t = 0u; t < p.nTgt; t++) {
    let ta = tgtU[t].a;
    let tb = tgtU[t].b;
    let kind = ta.w;
    if ((kind & 1u) == 0u) {
      continue;
    }
    let isRock = (kind & 2u) != 0u;
    let isShip = (kind & 4u) != 0u;
    if (isShip) {
      if (ta.x == selfId) {
        continue;
      }
      if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {
        continue;
      }
    } else if (!isRock) {
      if ((kind & 8u) == 0u || (kind & 32u) == 0u) {
        continue;
      }
    }
    let tf = tgtF[t].v;
    let tt = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.z + segR + MARGIN);
    if (tt > 1.0) {
      continue;
    }
    if (n >= p.slice) {
      trunc = true;
      continue;
    }
    var flags = select(select(64u | 2u, 64u | 4u, isShip), 64u | 1u, isRock);
    if (isShip && tf.w > 0.0) {
      let ts = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.w + segR + MARGIN);
      if (ts <= 1.0) {
        flags |= 8u;
      }
    }
    let o = (s * p.slice + n) * 8u;
    events[o] = ua.x;
    events[o + 1u] = ua.y;
    events[o + 2u] = t;
    events[o + 3u] = bitcast<u32>(tt);
    events[o + 4u] = flags;
    events[o + 5u] = ta.x;
    events[o + 6u] = ta.y;
    events[o + 7u] = ta.z;
    n++;
  }
  counts[s] = n;
  if (trunc) {
    atomicAdd(&stat[1], 1u);
  }
  atomicAdd(&stat[0], n);
}
