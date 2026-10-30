//! Frontline and fleet-teamwork kernels: the numeric decision maths of
//! `modular/js/15-frontline.js` and `modular/js/17-fleet-teamwork.js`.
//!
//! As with the doctrine module, these are the arithmetic parts only. The
//! data tables (`profiles`, `doctrine`, `profile`), the regex-and-set save
//! validators (`validOrders`, `validPlans`), the identity-preserving WeakMap
//! derivations (`derived`, `weights` caching) and the host-object predicates
//! (`available`, `damaged` on live ship objects) stay JavaScript in the
//! bridges; the kernel receives packed numeric facts and resolved bits —
//! `keep`/`available` flags, team equality as a bit, the `bomber` type test,
//! the `retreating` truthiness and strict-equality bits, the resolved
//! `mass`/`structure`/`weapons` fallbacks, the host `sensorRange(s)` value,
//! the doctrine `kind` as an enum and the profile numbers directly.
//!
//! Bit-exactness rules inherited from the other kernels:
//!
//! * `Math.max`/`Math.min` go through [`crate::js::fmax`]/[`crate::js::fmin`];
//!   `Math.floor` through [`crate::js::floor`]; `Math.hypot`/`Math.sin`/
//!   `Math.cos` through the [`Trig`] seam (the browser's own on wasm).
//! * `Math.imul(id, 2654435761) >>> 0` and every `^` fold reproduce the
//!   ECMAScript `ToInt32`/`ToUint32` conversions over `f64` inputs, so the
//!   module's `hash` behaves identically for any double, including NaN and
//!   values past 2^31.
//! * `Math.round` mirrors the ECMAScript spec (nearest, ties toward +∞) rather
//!   than Rust's away-from-zero rounding.
//! * Sorting mirrors the references' comparators. `15-frontline.js` sorts
//!   contacts by `score` then `id`, and `17-fleet-teamwork.js` sorts allies
//!   and enemies by `id`; a stable merge over `(key…, original position)`
//!   reproduces V8's stable sort exactly, including duplicate-id tie order.
//! * Every expression mirrors the reference operand for operand; nothing is
//!   reassociated, and the reference's quirks (`Math.hypot(dx,dy)||1`, the
//!   `(plan.pressure[i-1]||0)` neighbours, the `-Infinity` urgency sentinel)
//!   are mirrored, not fixed.

use crate::js::{floor, fmax, fmin, Hypot, Trig};
use crate::mem::Mem;

/// `SEARCH_RADIUS` in both modules; squared by both `select` and `plan`.
pub const SEARCH_RADIUS_SQ: f64 = 12000.0 * 12000.0;
/// `LANES` in `17-fleet-teamwork.js`.
pub const LANES: usize = 9;
/// `LANE_STEP`.
pub const LANE_STEP: f64 = 700.0;

/// `doctrine(key).kind`, resolved by the bridge from the frozen table.
pub const KIND_LINE: i32 = 0;
/// `pair`.
pub const KIND_PAIR: i32 = 1;
/// `flank`.
pub const KIND_FLANK: i32 = 2;
/// `focus`.
pub const KIND_FOCUS: i32 = 3;

/// Slots of one `Frontline.select` candidate, all Float64.
pub mod select_record {
    /// Byte stride.
    pub const STRIDE: usize = 40;
    /// `s.x`.
    pub const X: usize = 0;
    /// `s.y`.
    pub const Y: usize = 8;
    /// `s.r`.
    pub const R: usize = 16;
    /// `s.id`.
    pub const ID: usize = 24;
    /// `!( !s.alive || s.team===team || s.transit || s.warp>0 || s.systemId!==system )`.
    pub const KEEP: usize = 32;
}

/// Slots of one `Frontline.plan` contact candidate, all Float64.
pub mod plan_record {
    /// Byte stride.
    pub const STRIDE: usize = 32;
    /// `s.x`.
    pub const X: usize = 0;
    /// `s.y`.
    pub const Y: usize = 8;
    /// `s.r`.
    pub const R: usize = 16;
    /// `s.id`.
    pub const ID: usize = 24;
}

/// Slots of one `Teamwork.plan` candidate, all Float64. The bridge evaluates
/// the reference's own `available(s, system, anchor)` (including its
/// `Number.isFinite` and hypot-to-anchor tests) and passes the bits the
/// reference would read next; the kernel never re-tests ship objects.
pub mod team_record {
    /// Byte stride.
    pub const STRIDE: usize = 152;
    /// `s.id`.
    pub const ID: usize = 0;
    /// `s.x`.
    pub const X: usize = 8;
    /// `s.y`.
    pub const Y: usize = 16;
    /// `s.r`.
    pub const R: usize = 24;
    /// `s.d?.mass||72`.
    pub const MASS: usize = 32;
    /// `s.structure??1`.
    pub const STRUCTURE: usize = 40;
    /// `s.systems?.weapons??1`.
    pub const WEAPONS: usize = 48;
    /// `sensorRange(s)` from the host.
    pub const SENSOR: usize = 56;
    /// `s.target?.id` when a safe integer, else 0 (such ids never resolve in
    /// the reference's `byId` map, so skipping them is equivalent).
    pub const TARGET_ID: usize = 72;
    /// The target's own `x` (read only when `TARGET_AVAILABLE` is set).
    pub const TARGET_X: usize = 80;
    /// The target's own `y`.
    pub const TARGET_Y: usize = 88;
    /// `available(s, system, anchor)`.
    pub const AVAILABLE: usize = 96;
    /// `s.team===team`.
    pub const TEAM_OURS: usize = 104;
    /// `available(s.target, system, anchor)`.
    pub const TARGET_AVAILABLE: usize = 112;
    /// `s.target.team===team` (false when the target is missing).
    pub const TARGET_TEAM_OURS: usize = 120;
    /// `s.retreating` truthiness (`strength`, urgency).
    pub const RETREATING: usize = 128;
    /// `s.retreating===true` (the `damaged` test).
    pub const RETREATING_STRICT: usize = 136;
    /// `s.type==='bomber'`.
    pub const BOMBER: usize = 144;
}

/// `Teamwork.plan` output block: the kernel writes the same data the
/// reference object carries; the bridge assembles the object. `n` is the
/// input candidate count, which bounds both id lists.
pub mod team_out {
    /// Number of observed enemies, also the lane-id and contacts length.
    pub const ENEMY_COUNT: usize = 0;
    /// Nine lane pressure sums.
    pub const PRESSURE: usize = 8;
    /// Nine lane friendly-strength sums.
    pub const FRIENDLY: usize = 80;
    /// Nine lane id counts.
    pub const LANE_COUNTS: usize = 152;
    /// Nine `[allyId, enemyId]` pairs (0 0 = none).
    pub const SUPPORTS: usize = 224;
    /// Flat lane ids grouped per lane (lane 0 first), capacity `n`.
    pub const LANE_IDS: usize = 368;
    /// Relative to `LANE_IDS`: contacts (enemies in id order) start `8 * n`
    /// bytes later.
    pub const CONTACTS_OFFSET: usize = 8;
}

/// ECMAScript `ToInt32` for any double: NaN and infinities become 0, values
/// truncate toward zero and wrap modulo 2^32 into `[-2^31, 2^31)`. Every
/// step is exact arithmetic — `floor`, a power-of-two division, and a
/// subtraction of integers whose difference is below 2^32 — so no libm
/// `fmod` import is needed and the result matches the spec's mathematical
/// modulo for every double.
#[inline(always)]
pub fn to_int32(x: f64) -> i32 {
    if !x.is_finite() {
        return 0;
    }
    // `trunc` as a sign-scaled `floor` (the crate's `floor` is a wasm
    // instruction on both targets).
    let t = if x < 0.0 { -floor(-x) } else { floor(x) };
    // |t| mod 2^32: both terms are integers and the difference is below
    // 2^32 < 2^53, so the subtraction is exact.
    let a = if t < 0.0 { -t } else { t };
    let r = if a >= 4294967296.0 {
        a - floor(a / 4294967296.0) * 4294967296.0
    } else {
        a
    };
    // Re-apply the sign the IEEE remainder carries, then wrap to the signed
    // 32-bit domain. Both adjustments are exact (Sterbenz).
    let mut m = if t < 0.0 { -r } else { r };
    if m >= 2147483648.0 {
        m -= 4294967296.0;
    } else if m < -2147483648.0 {
        m += 4294967296.0;
    }
    m as i32
}

/// `x % 2.0` exactly as the ECMAScript remainder operator computes it (the
/// sign of `x`, `NaN` for `NaN`/infinities, ±0 for even integers), again
/// through a power-of-two division and an exact subtraction rather than an
/// `fmod` import. The two call sites only test truthiness, where ±0 agree.
#[inline(always)]
fn mod2(x: f64) -> f64 {
    let a = if x < 0.0 { -x } else { x };
    let m = a - floor(a / 2.0) * 2.0;
    if x < 0.0 {
        -m
    } else {
        m
    }
}

/// `(Math.imul(v, 2654435761) >>> 0) / 4294967296` from an `i32`.
#[inline(always)]
pub fn hash_from_i32(v: i32) -> f64 {
    (v.wrapping_mul(2654435761u32 as i32) as u32) as f64 / 4294967296.0
}

/// Both modules' `hash(id)`.
#[inline(always)]
pub fn hash(id: f64) -> f64 {
    hash_from_i32(to_int32(id))
}

/// ECMAScript numeric truthiness (`0`, `-0` and `NaN` are falsy).
#[inline(always)]
fn truthy(x: f64) -> bool {
    x != 0.0 && !x.is_nan()
}

/// ECMAScript `Math.round`: nearest integer, ties toward +∞. Rust's own
/// `round` breaks ties away from zero, so the spec is spelled out; the
/// subtraction against the floor is exact, unlike `floor(x + 0.5)`. The
/// zero-sign rule of the spec (`-0.5 ≤ x < 0` rounds to `-0`) is applied
/// after the arithmetic, which would otherwise yield `+0`.
#[inline(always)]
pub fn js_round(x: f64) -> f64 {
    if x.is_nan() || x == 0.0 || x.is_infinite() {
        return x;
    }
    let f = floor(x);
    let r = if x - f >= 0.5 { f + 1.0 } else { f };
    if r == 0.0 && x < 0.0 {
        -0.0
    } else {
        r
    }
}

/// `advance(s,target)` from `15-frontline.js`.
pub fn advance(t: &impl Hypot, s_id: f64, s_r: f64, s_x: f64, s_y: f64, target_x: f64, target_y: f64) -> (f64, f64) {
    let dx = target_x - s_x;
    let dy = target_y - s_y;
    let h = t.hypot(dx, dy);
    // `Math.hypot(dx,dy)||1` — a zero or NaN hypot becomes 1.
    let distance = if h == 0.0 || h.is_nan() { 1.0 } else { h };
    let small = s_r < 20.0;
    let lane = (hash(s_id) - 0.5) * 2.0 * if small { 420.0 } else { 260.0 } * fmin(1.0, distance / 2400.0);
    // `target.x-dy/distance*lane` and `target.y+dx/distance*lane`.
    (target_x - dy / distance * lane, target_y + dx / distance * lane)
}

/// `patrol(s,anchor,time)` from `15-frontline.js`.
pub fn patrol(t: &impl Trig, s_id: f64, anchor_x: f64, anchor_y: f64, anchor_r: f64, time: f64) -> (f64, f64) {
    let phase = hash(s_id) * core::f64::consts::PI * 2.0;
    // `s.id%2?1:-1` — a NaN remainder is falsy.
    let direction = if truthy(mod2(s_id)) { 1.0 } else { -1.0 };
    let radius = anchor_r + 180.0 + hash(s_id + 17.0) * 380.0;
    let angle = phase + time * 0.045 * direction;
    (anchor_x + t.cos(angle) * radius, anchor_y + t.sin(angle) * radius)
}

/// `capture(s,anchor)` from `15-frontline.js`.
pub fn capture(s_team: f64, s_id: f64, s_r: f64, anchor_x: f64, anchor_y: f64, anchor_r: f64) -> (f64, f64) {
    let sign = if truthy(s_team) { -1.0 } else { 1.0 };
    let lane = (hash(s_id) - 0.5) * 340.0;
    (anchor_x - sign * (anchor_r + s_r + 90.0), anchor_y + lane)
}

/// `wingLane(s,key)` from `15-frontline.js` with `wing(s)` and
/// `doctrine(key).kind` resolved by the bridge.
pub fn wing_lane(wing: f64, kind: i32) -> f64 {
    let side = if truthy(mod2(wing)) { 1.0 } else { -1.0 };
    match kind {
        // `side*(.65+.25*hash(Math.floor(w/2)+71))`
        KIND_PAIR => side * (0.65 + 0.25 * hash(floor(wing / 2.0) + 71.0)),
        KIND_FLANK => side * (0.35 + 0.65 * hash(wing + 71.0)),
        KIND_FOCUS => (floor(hash(wing + 71.0) * 6.0) / 5.0 - 0.5) * 2.0,
        _ => (hash(wing + 71.0) - 0.5) * 2.0,
    }
}

/// `approach(s,target,anchor,key)` from `15-frontline.js`. The bridge has
/// already resolved `wingLane(s,key)` (see [`wing_lane`]) and
/// `doctrine(key).width`; the reference body reads no other field of
/// `anchor`.
pub fn approach(t: &impl Hypot, s_x: f64, s_y: f64, target_x: f64, target_y: f64, wing_lane: f64, width: f64, s_id: f64) -> (f64, f64) {
    let dx = target_x - s_x;
    let dy = target_y - s_y;
    let distance = t.hypot(dx, dy);
    let fade = fmax(0.0, fmin(1.0, (distance - 600.0) / 3600.0));
    let lane = (wing_lane * width + (hash(s_id + 113.0) - 0.5) * 240.0) * fade;
    let inverse = if distance > 0.0 { 1.0 / distance } else { 0.0 };
    (target_x - dy * inverse * lane, target_y + dx * inverse * lane)
}

/// `combatPosition(s,target,range,key)` from `15-frontline.js`, reached only
/// when `doctrine(key).kind !== 'broadside'` (the bridge returns the
/// reference's `null` without calling when it is). The bridge has resolved
/// `wingLane(s,key)` and the profile `angle`.
pub fn combat_position(t: &impl Trig, s_team: f64, target_x: f64, target_y: f64, wing_lane: f64, angle: f64, range: f64) -> (f64, f64) {
    let bearing = (if truthy(s_team) { 0.0 } else { core::f64::consts::PI }) + wing_lane * angle;
    (target_x + t.cos(bearing) * range, target_y + t.sin(bearing) * range)
}

/// `contactWeight(context,target)` from `15-frontline.js` with the context's
/// `cell` and `focus` flag resolved by the bridge. The `^` fold runs through
/// `ToInt32` on both sides, exactly as `cell^Math.imul(target.id,2246822519)`
/// does.
pub fn contact_weight(cell: f64, target_id: f64, focus: bool) -> f64 {
    let h = hash_from_i32(to_int32(cell) ^ to_int32(target_id).wrapping_mul(2246822519u32 as i32));
    if focus {
        0.80 + h * 0.28
    } else {
        0.92 + h * 0.16
    }
}

/// The index picked by `assignment(s,ids,key)` — `Math.floor(hash(cell)*len)`.
/// The bridge keeps the reference's `if(!ids.length)return 0` guard, so
/// `ids_len > 0` here.
pub fn assignment_index(cell: f64, ids_len: f64) -> f64 {
    floor(hash(cell) * ids_len)
}

/// `select(candidates,team,system,anchor)` from `15-frontline.js`. Reads
/// [`select_record`] rows from `mem` and returns the winning row index, or -1
/// when the reference would return `null` (the bridge maps that back to the
/// candidate object).
///
/// NaN-safe by construction: a NaN `d2` fails neither the `>R²` skip nor any
/// value comparison, exactly as in the reference loop.
pub unsafe fn select(m: Mem, at: usize, n: usize, anchor_x: f64, anchor_y: f64) -> i32 {
    let mut best = -1i32;
    let mut score = f64::INFINITY;
    let mut best_id = f64::INFINITY;
    for i in 0..n {
        let r = at + i * select_record::STRIDE;
        if m.f64(r + select_record::KEEP) == 0.0 {
            continue;
        }
        let dx = m.f64(r + select_record::X) - anchor_x;
        let dy = m.f64(r + select_record::Y) - anchor_y;
        let d2 = dx * dx + dy * dy;
        if d2 > SEARCH_RADIUS_SQ {
            continue;
        }
        let id = m.f64(r + select_record::ID);
        let value = d2 * if m.f64(r + select_record::R) >= 20.0 { 0.55 } else { 1.0 };
        // `value<score||value===score&&s.id<(best?.id??Infinity)`
        if value < score || (value == score && id < best_id) {
            score = value;
            best_id = id;
            best = i as i32;
        }
    }
    best
}

// ---- stable sorting over (key0, key1, sequence) items ---------------------

/// One sortable item: 24 bytes, two Float64 keys and an Int32 sequence.
pub const ITEM_STRIDE: usize = 24;

#[inline(always)]
unsafe fn item_less(m: Mem, a: usize, b: usize) -> bool {
    let a0 = m.f64(a);
    let b0 = m.f64(b);
    let a1 = m.f64(a + 8);
    let b1 = m.f64(b + 8);
    a0 < b0 || (a0 == b0 && (a1 < b1 || (a1 == b1 && m.i32(a + 16) < m.i32(b + 16))))
}

#[inline(always)]
unsafe fn item_copy(m: Mem, to: usize, from: usize) {
    m.set_f64(to, m.f64(from));
    m.set_f64(to + 8, m.f64(from + 8));
    m.set_i32(to + 16, m.i32(from + 16));
}

/// Bottom-up stable merge sort of `n` items at `at`, using `scratch` (which
/// must hold `n` items). Ordering by `(key0, key1, sequence)` with a unique
/// sequence reproduces V8's stable `Array.prototype.sort` under the
/// references' numeric comparators exactly, including ties.
pub unsafe fn sort_items(m: Mem, at: usize, scratch: usize, n: usize) {
    if n < 2 {
        return;
    }
    let mut src = at;
    let mut dst = scratch;
    let mut width = 1usize;
    while width < n {
        let mut left = 0usize;
        while left < n {
            let mid = if left + width < n { left + width } else { n };
            let right = if left + 2 * width < n { left + 2 * width } else { n };
            let mut i = left;
            let mut j = mid;
            let mut k = dst + left * ITEM_STRIDE;
            while i < mid && j < right {
                // Take the left run unless the right item is strictly less:
                // the stability rule `!less(b, a) → a`.
                if item_less(m, src + j * ITEM_STRIDE, src + i * ITEM_STRIDE) {
                    item_copy(m, k, src + j * ITEM_STRIDE);
                    j += 1;
                } else {
                    item_copy(m, k, src + i * ITEM_STRIDE);
                    i += 1;
                }
                k += ITEM_STRIDE;
            }
            while i < mid {
                item_copy(m, k, src + i * ITEM_STRIDE);
                i += 1;
                k += ITEM_STRIDE;
            }
            while j < right {
                item_copy(m, k, src + j * ITEM_STRIDE);
                j += 1;
                k += ITEM_STRIDE;
            }
            left = right;
        }
        core::mem::swap(&mut src, &mut dst);
        width *= 2;
    }
    if src != at {
        for i in 0..n {
            item_copy(m, at + i * ITEM_STRIDE, scratch + i * ITEM_STRIDE);
        }
    }
}

/// Index of the last item whose key0 equals `id`, or -1. `at` holds `n`
/// items sorted by `(key0, key1, sequence)`; NaN never reaches it.
unsafe fn find_last(m: Mem, at: usize, n: usize, id: f64) -> i64 {
    let mut lo = 0usize;
    let mut hi = n;
    while lo < hi {
        let mid = lo + (hi - lo) / 2;
        if m.f64(at + mid * ITEM_STRIDE) <= id {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    if lo == 0 {
        return -1;
    }
    let idx = lo - 1;
    if m.f64(at + idx * ITEM_STRIDE) == id {
        idx as i64
    } else {
        -1
    }
}

/// `plan(candidates,team,system,anchor)` from `15-frontline.js`. Reads
/// [`plan_record`] rows, writes the sorted contact ids to `out_at` and
/// returns the count. `tmp` holds `2 * n` items ([`ITEM_STRIDE`] each).
///
/// The reference pushes only contacts with `d2<=R²`, so every score is
/// finite; the `a.score-b.score||a.id-b.id` comparator is a total order up to
/// duplicate ids, whose stable order the sequence key preserves.
pub unsafe fn plan(m: Mem, at: usize, n: usize, anchor_x: f64, anchor_y: f64, tmp: usize, out_at: usize) -> i32 {
    let mut m_count = 0usize;
    for i in 0..n {
        let r = at + i * plan_record::STRIDE;
        let dx = m.f64(r + plan_record::X) - anchor_x;
        let dy = m.f64(r + plan_record::Y) - anchor_y;
        let d2 = dx * dx + dy * dy;
        if d2 <= SEARCH_RADIUS_SQ {
            let item = tmp + m_count * ITEM_STRIDE;
            m.set_f64(item, d2 * if m.f64(r + plan_record::R) >= 20.0 { 0.55 } else { 1.0 });
            m.set_f64(item + 8, m.f64(r + plan_record::ID));
            m.set_i32(item + 16, i as i32);
            m_count += 1;
        }
    }
    sort_items(m, tmp, tmp + n * ITEM_STRIDE, m_count);
    for i in 0..m_count {
        m.set_f64(out_at + i * 8, m.f64(tmp + i * ITEM_STRIDE + 8));
    }
    m_count as i32
}

// ---- 17-fleet-teamwork.js -------------------------------------------------

/// `strength(s)` from `17-fleet-teamwork.js` over resolved record facts.
#[inline(always)]
unsafe fn strength(m: Mem, r: usize) -> f64 {
    // `s.r<20?(s.type==='bomber'?1.8:1):Math.min(20,Math.max(3,(s.d?.mass||72)/24))`
    let base = if m.f64(r + team_record::R) < 20.0 {
        if m.f64(r + team_record::BOMBER) != 0.0 {
            1.8
        } else {
            1.0
        }
    } else {
        fmin(20.0, fmax(3.0, m.f64(r + team_record::MASS) / 24.0))
    };
    base * (0.25 + 0.75 * m.f64(r + team_record::STRUCTURE)) * (0.45 + 0.55 * m.f64(r + team_record::WEAPONS))
}

/// `damaged(s)` from `17-fleet-teamwork.js` over resolved record facts.
#[inline(always)]
unsafe fn damaged(m: Mem, r: usize) -> bool {
    m.f64(r + team_record::R) >= 20.0
        && (m.f64(r + team_record::STRUCTURE) < 0.7 || m.f64(r + team_record::RETREATING_STRICT) != 0.0)
}

/// `lane(y,anchor)` from `17-fleet-teamwork.js`. Domain: `y` is finite (the
/// reference only lanes `available` ships, which are `Number.isFinite`-checked),
/// so the result indexes `0..LANES`.
fn lane(y: f64, anchor_y: f64) -> usize {
    fmax(0.0, fmin((LANES - 1) as f64, js_round((y - anchor_y) / LANE_STEP) + (LANES - 1) as f64 / 2.0)) as usize
}

/// `plan(candidates,team,system,anchor,sensorRange)` from
/// `17-fleet-teamwork.js`. Reads [`team_record`] rows from `mem` (the bridge
/// has evaluated `available`, the target's `available`, the team equalities,
/// the fallbacks and `sensorRange`), and writes the [`team_out`] block.
/// `tmp` must hold `80 * n + 216` bytes laid out internally:
///
/// ```text
/// bySorted items        [tmp,        tmp + 24n)
/// ally items            [tmp + 24n,  tmp + 48n)
/// observed marks        [tmp + 48n,  tmp + 56n)   one f64 flag per bySorted row
/// urgency / old pairs   [tmp + 56n,  tmp + 56n + 216)
/// merge work items      [tmp + 56n,  tmp + 80n)   the urgency block sits in
///                                                the work region's first
///                                                bytes, used after sorting
/// ```
///
/// Order parity: allies and enemies are sorted by id with the stable merge
/// (candidate position as the sequence key); the friendly accumulation,
/// per-lane pushes and the support scan run in exactly the reference's
/// iteration order. The `observed` Set's first-insertion dedup becomes a mark
/// on the last `byId`-equivalent row for that id — with unique ids the two
/// orderings coincide after the id sort, and an id whose target is not an
/// available candidate is dropped by the reference's `byId.get` anyway.
pub unsafe fn team_plan(m: Mem, at: usize, n: usize, anchor_y: f64, tmp: usize, out_at: usize, t: &impl Hypot) -> i32 {
    let by_sorted = tmp;
    let ally_items = tmp + n * ITEM_STRIDE;
    let marks = ally_items + n * ITEM_STRIDE;
    let work = marks + n * 8;
    let urgency = work;
    let old_ally = urgency + LANES * 8;
    let old_enemy = old_ally + LANES * 8;

    let mut ba = 0usize;
    for i in 0..n {
        let r = at + i * team_record::STRIDE;
        if m.f64(r + team_record::AVAILABLE) != 0.0 {
            let item = by_sorted + ba * ITEM_STRIDE;
            m.set_f64(item, m.f64(r + team_record::ID));
            m.set_f64(item + 8, 0.0);
            m.set_i32(item + 16, i as i32);
            ba += 1;
        }
    }
    sort_items(m, by_sorted, work, ba);
    // The observed marks address the arena, which holds stale bytes between
    // calls; clear them before the fleet-knowledge pass reads them.
    for k in 0..ba {
        m.set_f64(marks + k * 8, 0.0);
    }

    // Allies keep bySorted's (id, candidate position) order, which is the
    // stable-by-id order the reference's `allies.sort` produces.
    let mut aa = 0usize;
    for k in 0..ba {
        let item = by_sorted + k * ITEM_STRIDE;
        let r = at + (m.i32(item + 16) as usize) * team_record::STRIDE;
        if m.f64(r + team_record::TEAM_OURS) != 0.0 {
            let to = ally_items + aa * ITEM_STRIDE;
            m.set_f64(to, m.f64(item));
            m.set_i32(to + 16, m.i32(item + 16));
            aa += 1;
        }
    }

    // Fleet knowledge: an actual ally lock inside its actual current sensors.
    for p in 0..aa {
        let r = at + (m.i32(ally_items + p * ITEM_STRIDE + 16) as usize) * team_record::STRIDE;
        let tid = m.f64(r + team_record::TARGET_ID);
        if tid == 0.0 || m.f64(r + team_record::TARGET_TEAM_OURS) != 0.0 || m.f64(r + team_record::TARGET_AVAILABLE) == 0.0 {
            continue;
        }
        let dist = t.hypot(m.f64(r + team_record::TARGET_X) - m.f64(r + team_record::X), m.f64(r + team_record::TARGET_Y) - m.f64(r + team_record::Y));
        if dist <= m.f64(r + team_record::SENSOR) {
            let p = find_last(m, by_sorted, ba, tid);
            if p >= 0 && m.f64(marks + (p as usize) * 8) == 0.0 {
                m.set_f64(marks + (p as usize) * 8, 1.0);
            }
        }
    }

    for i in 0..LANES {
        m.set_f64(out_at + team_out::PRESSURE + i * 8, 0.0);
        m.set_f64(out_at + team_out::FRIENDLY + i * 8, 0.0);
        m.set_f64(out_at + team_out::LANE_COUNTS + i * 8, 0.0);
        m.set_f64(out_at + team_out::SUPPORTS + i * 16, 0.0);
        m.set_f64(out_at + team_out::SUPPORTS + i * 16 + 8, 0.0);
        m.set_f64(urgency + i * 8, f64::NEG_INFINITY);
        m.set_f64(old_ally + i * 8, 0.0);
        m.set_f64(old_enemy + i * 8, 0.0);
    }

    // `for(const s of allies)out.friendly[lane(s.y,anchor)]+=strength(s)*(s.retreating?.5:1)`
    for p in 0..aa {
        let r = at + (m.i32(ally_items + p * ITEM_STRIDE + 16) as usize) * team_record::STRIDE;
        let i = lane(m.f64(r + team_record::Y), anchor_y);
        let add = strength(m, r) * if m.f64(r + team_record::RETREATING) != 0.0 { 0.5 } else { 1.0 };
        let at_sum = out_at + team_out::FRIENDLY + i * 8;
        m.set_f64(at_sum, m.f64(at_sum) + add);
    }

    // Pass 1 over enemies (marked bySorted rows, ascending id): pressure,
    // lane counts, contacts in id order, and the support urgency scan.
    let lane_ids = out_at + team_out::LANE_IDS;
    let contacts_at = lane_ids + n * 8;
    let mut enemy_count = 0usize;
    for k in 0..ba {
        if m.f64(marks + k * 8) == 0.0 {
            continue;
        }
        let rec = at + (m.i32(by_sorted + k * ITEM_STRIDE + 16) as usize) * team_record::STRIDE;
        if m.f64(rec + team_record::TEAM_OURS) != 0.0 {
            continue; // `if(s&&s.team!==team)`
        }
        let id = m.f64(rec + team_record::ID);
        let i = lane(m.f64(rec + team_record::Y), anchor_y);
        let at_p = out_at + team_out::PRESSURE + i * 8;
        m.set_f64(at_p, m.f64(at_p) + strength(m, rec));
        let at_c = out_at + team_out::LANE_COUNTS + i * 8;
        m.set_f64(at_c, m.f64(at_c) + 1.0);
        m.set_f64(contacts_at + enemy_count * 8, id);
        enemy_count += 1;

        let aid = m.f64(rec + team_record::TARGET_ID);
        if aid == 0.0 {
            continue;
        }
        let p = find_last(m, by_sorted, ba, aid);
        if p < 0 {
            continue;
        }
        let ar = at + (m.i32(by_sorted + (p as usize) * ITEM_STRIDE + 16) as usize) * team_record::STRIDE;
        if m.f64(ar + team_record::TEAM_OURS) == 0.0 || !damaged(m, ar) {
            continue;
        }
        let j = lane(m.f64(ar + team_record::Y), anchor_y);
        let score = (1.0 - m.f64(ar + team_record::STRUCTURE)) * strength(m, rec)
            + if m.f64(ar + team_record::RETREATING) != 0.0 { 2.0 } else { 0.0 };
        let ally_id = m.f64(ar + team_record::ID);
        let old = m.f64(old_ally + j * 8);
        // `score>urgency[j]||score===urgency[j]&&(!old||ally.id<old[0]||ally.id===old[0]&&s.id<old[1])`
        if score > m.f64(urgency + j * 8)
            || (score == m.f64(urgency + j * 8)
                && (old == 0.0 || ally_id < old || (ally_id == old && id < m.f64(old_enemy + j * 8))))
        {
            m.set_f64(urgency + j * 8, score);
            m.set_f64(old_ally + j * 8, ally_id);
            m.set_f64(old_enemy + j * 8, id);
        }
    }
    for i in 0..LANES {
        let a = m.f64(old_ally + i * 8);
        if a != 0.0 {
            m.set_f64(out_at + team_out::SUPPORTS + i * 16, a);
            m.set_f64(out_at + team_out::SUPPORTS + i * 16 + 8, m.f64(old_enemy + i * 8));
        }
    }

    // Pass 2: `lanes[i].push(s.id)` per lane, enemies in id order, written
    // from final per-lane cursors (counts are final after pass 1).
    let mut offsets = [0usize; LANES];
    let mut base = 0usize;
    for i in 0..LANES {
        offsets[i] = base;
        base += m.f64(out_at + team_out::LANE_COUNTS + i * 8) as usize;
    }
    for k in 0..ba {
        if m.f64(marks + k * 8) == 0.0 {
            continue;
        }
        let rec = at + (m.i32(by_sorted + k * ITEM_STRIDE + 16) as usize) * team_record::STRIDE;
        if m.f64(rec + team_record::TEAM_OURS) != 0.0 {
            continue;
        }
        let i = lane(m.f64(rec + team_record::Y), anchor_y);
        m.set_f64(lane_ids + offsets[i] * 8, m.f64(rec + team_record::ID));
        offsets[i] += 1;
    }
    m.set_f64(out_at + team_out::ENEMY_COUNT, enemy_count as f64);
    enemy_count as i32
}

/// `laneWeight(plan,i,key,reserve)` × both modes over the nine lanes, with
/// `profile(key).gap` resolved by the bridge. `pressure`, `friendly` and
/// `counts` are nine Float64 values each at `p_at`, `f_at` and `c_at`;
/// writes `breach[9]`, `reserve[9]`, `breachTotal`, `reserveTotal` at `out`
/// (160 bytes), in the reference's `weights()` accumulation order.
pub unsafe fn team_weights(m: Mem, p_at: usize, f_at: usize, c_at: usize, gap: f64, out: usize) {
    // occupied(plan,i): `i>=0&&i<LANES&&plan.lanes[i].length>0`
    let occupied = |i: i64| -> bool { i >= 0 && (i as usize) < LANES && m.f64(c_at + i as usize * 8) > 0.0 };
    // `(plan.pressure[i-1]||0)` — undefined and NaN both fold to 0.
    let or0 = |v: Option<f64>| -> f64 {
        match v {
            Some(x) if x != 0.0 && !x.is_nan() => x,
            _ => 0.0,
        }
    };
    let mut breach_total = 0.0f64;
    let mut reserve_total = 0.0f64;
    for i in 0..LANES {
        let occupied_neighbourhood = occupied(i as i64) || occupied(i as i64 - 1) || occupied(i as i64 + 1);
        let pressure = m.f64(p_at + i * 8);
        let friendly = m.f64(f_at + i * 8);
        // The reference short-circuits to 0 before touching either branch.
        let b = if !occupied_neighbourhood {
            0.0
        } else {
            let left = if i > 0 { or0(Some(m.f64(p_at + (i - 1) * 8))) } else { 0.0 };
            let right = if i + 1 < LANES { or0(Some(m.f64(p_at + (i + 1) * 8))) } else { 0.0 };
            let p = pressure + 0.3 * (left + right);
            1.0 / (1.0 + p * gap)
        };
        let r = if !occupied_neighbourhood {
            0.0
        } else {
            (1.0 + pressure) / (1.0 + friendly)
        };
        m.set_f64(out + i * 8, b);
        m.set_f64(out + LANES * 8 + i * 8, r);
        breach_total += b;
        reserve_total += r;
    }
    m.set_f64(out + 2 * LANES * 8, breach_total);
    m.set_f64(out + 2 * LANES * 8 + 8, reserve_total);
}

/// The decision kinds returned by [`decision`].
pub const DECISION_NONE: i32 = 0;
/// A support decision (the pursuer of a damaged ally).
pub const DECISION_SUPPORT: i32 = 1;
/// A breach or reserve decision against a lane contact.
pub const DECISION_ATTACK: i32 = 2;

/// `decision(s,plan,key,anchor)` from `17-fleet-teamwork.js`. The bridge has
/// checked `plan.contacts.length`, resolved `cell(s,key)`,
/// `profile(key).support`, the small-craft bit, the reserve predicate
/// `(anchor.x-s.x)*(s.team?-1:1)>2500` and the active weight set/total (from
/// [`team_weights`] or the JavaScript cache), and packed
/// `derived(plan).requests` as `(lane, allyId, targetId)` triples.
///
/// Returns `(kind, [lane, sourceLane, allyId, targetId or lane-id slot])`;
/// kind `0` is the reference's `null`. `assert!` on an unreachable source
/// means the reference would have thrown `TypeError` on `plan.lanes[source]`:
/// the shipped build aborts (→ the bridge re-runs the reference, which throws
/// the same error) and host tests surface it directly.
pub fn decision(
    c: f64,
    support: f64,
    small: bool,
    site: f64,
    total: f64,
    weights: &[f64; LANES],
    requests: &[[f64; 3]],
    lane_counts: &[f64; LANES],
) -> (i32, [f64; 4]) {
    // `requests.length&&hash(c+1723)<p.support*(s.r<20?.45:1)`
    if !requests.is_empty() && hash(c + 1723.0) < support * if small { 0.45 } else { 1.0 } {
        let pick = requests[floor(hash(c + 2719.0) * requests.len() as f64) as usize];
        return (DECISION_SUPPORT, [pick[0], pick[0], pick[1], pick[2]]);
    }
    if !(total > 0.0) {
        return (DECISION_NONE, [0.0; 4]);
    }
    let occupied = |i: i64| -> bool { i >= 0 && (i as usize) < LANES && lane_counts[i as usize] > 0.0 };
    let mut pick = hash(c + site * 97.0 + 383.0) * total;
    let mut index = LANES - 1;
    for i in 0..LANES {
        pick -= weights[i];
        if pick < 0.0 {
            index = i;
            break;
        }
    }
    let mut source = index;
    if lane_counts[index] == 0.0 {
        let left = occupied(index as i64 - 1);
        let right = occupied(index as i64 + 1);
        source = if left && right {
            if hash(c + 4099.0) < 0.5 {
                index - 1
            } else {
                index + 1
            }
        } else if left {
            index - 1
        } else {
            index + 1
        };
    }
    assert!(source < LANES && lane_counts[source] > 0.0);
    let slot = floor(hash(c + 6113.0) * lane_counts[source]);
    (DECISION_ATTACK, [index as f64, source as f64, 0.0, slot])
}

/// `approach(s,target,base,decision)` from `17-fleet-teamwork.js`.
pub fn team_approach(t: &impl Hypot, s_x: f64, s_y: f64, target_x: f64, target_y: f64, base_x: f64, base_y: f64, lane: f64, source_lane: f64) -> (f64, f64) {
    let dx = target_x - s_x;
    let dy = target_y - s_y;
    let distance = t.hypot(dx, dy);
    let fade = fmax(0.0, fmin(1.0, (distance - 600.0) / 3600.0));
    let offset = (lane - source_lane) * LANE_STEP * fade;
    let inverse = if distance > 0.0 { 1.0 / distance } else { 0.0 };
    (base_x - dy * inverse * offset, base_y + dx * inverse * offset)
}
