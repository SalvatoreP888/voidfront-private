//! Warship-combat kernels: the numeric cores of `modular/js/13-combat-refinement.js`.
//!
//! The JavaScript bridges keep what cannot execute bit-exactly (or cheaply)
//! inside WebAssembly: the `compactDefinition`/`definition` WeakMap caches,
//! the frozen `hullFactors`/profiles data, the `ThreatField`'s Map-of-buckets
//! spatial structure with its serial/dedup bookkeeping and query cache
//! (traversal order and every counter stay host-side), `evade`'s pilot-object
//! writes, and `reinforceBlueprint`'s `C.analyze`/`C.size`/`C.normalize`
//! callbacks. The kernel receives packed numeric facts and resolved bits:
//! the friendly/source/gone/intercepted skip is evaluated by the bridge (a
//! skipped round can never win, so it is simply not packed), `maxAge ??
//! Infinity` minus `age || 0` is computed by JavaScript's own rules, the
//! radius pad is computed by the reference's own `+` chain — so even the
//! hostile concat case reaches the kernel with the exact value the
//! reference's `r*r` coerces to — the damage scale is `(p.damage||0) /
//! Math.max(1, s.d.hp)` evaluated in JavaScript, and the per-part structural
//! and single-cell bits are resolved through `C.size` exactly where the
//! reference's short-circuit would have read them.
//!
//! Bit-exactness rules inherited from the other kernels:
//!
//! * `Math.min` goes through [`crate::js::fmin`], `Math.abs` through
//!   [`crate::js::abs`], `Math.sign` through [`crate::js::sign`], and
//!   `Math.hypot` through [`Hypot`] (the browser's own on wasm) — including
//!   the `Math.hypot(p.vx,p.vy)||1` quirk, where NaN counts like 0.
//! * `HORIZON`, `.03`, `5`, `.34`, `.5`, `16`, `3`, `.15` are the literal
//!   doubles the reference uses, and every expression mirrors the reference
//!   operand for operand — no reassociation, no contraction.
//! * Candidate order comes from the host's traversal and is preserved: the
//!   strict `<` keeps first-encounter winners on ties, and the blueprint
//!   scanline keeps top-left-first winners.

use crate::js::{abs, fmin, sign, Hypot};
use crate::mem::Mem;

/// `HORIZON` in `13-combat-refinement.js`.
pub const HORIZON: f64 = 1.4;

/// Slots of one evaluated threat candidate, all Float64. Candidates failing
/// the reference's `p.team===s.team || p.source===s.id || p._gone ||
/// p._intercepted` guard are never packed: the reference answers `null` for
/// them, so they cannot change any result.
pub mod scan_record {
    /// Byte stride.
    pub const STRIDE: usize = 56;
    /// `p.x`.
    pub const X: usize = 0;
    /// `p.y`.
    pub const Y: usize = 8;
    /// `p.vx`.
    pub const VX: usize = 16;
    /// `p.vy`.
    pub const VY: usize = 24;
    /// `(p.maxAge ?? Infinity) - (p.age || 0)` evaluated by JavaScript.
    pub const LIFE: usize = 32;
    /// `s.r + (p.r || 0) + 6 + (p.blastRadius || 0) * .25` evaluated by the
    /// reference's own `+` chain, so a string `p.r` arrives as the value the
    /// reference's `r*r` coerces that concatenation to.
    pub const PAD: usize = 40;
    /// `(p.damage || 0) / Math.max(1, s.d.hp)` evaluated by JavaScript.
    pub const SCALE: usize = 48;
}

/// One `reinforceBlueprint` part's resolved bits, stored as an i32 lane.
pub mod part_bits {
    /// `structure.has(part.kind)` for the frozen
    /// `{frame, armor, heavyArmor, corridor}` structure set.
    pub const STRUCTURAL: i32 = 1;
    /// `C.size(part).w === 1 && C.size(part).h === 1`, read only for a
    /// structural part — mirroring the reference's short-circuit.
    pub const SINGLE_CELL: i32 = 2;
    /// Both bits the scan requires.
    pub const BOTH: i32 = STRUCTURAL | SINGLE_CELL;
}

/// The numeric body of `threatTime(s, p)` behind the guard clause. The
/// bridge evaluates `p.team===s.team || p.source===s.id || p._gone ||
/// p._intercepted` before reaching here. Returns `(hit, time, x, y)`; the
/// triple of a miss is unspecified.
#[inline(always)]
pub fn threat_core(
    s_x: f64,
    s_y: f64,
    s_vx: f64,
    s_vy: f64,
    p_x: f64,
    p_y: f64,
    p_vx: f64,
    p_vy: f64,
    life: f64,
    pad: f64,
) -> (bool, f64, f64, f64) {
    let rx = p_x - s_x;
    let ry = p_y - s_y;
    let vx = p_vx - s_vx;
    let vy = p_vy - s_vy;
    let v2 = vx * vx + vy * vy;
    if v2 < 1.0 {
        return (false, 0.0, 0.0, 0.0);
    }
    let time = -(rx * vx + ry * vy) / v2;
    if time < 0.03 || time > HORIZON || time > life {
        return (false, 0.0, 0.0, 0.0);
    }
    let x = rx + vx * time;
    let y = ry + vy * time;
    (x * x + y * y <= pad * pad, time, x, y)
}

/// The evaluation pass of `ThreatField.nearest(s, cruise)` over packed
/// [`scan_record`] rows in the host's traversal order: the least
/// `time / (1 + Math.min(3, scale) * .15)` wins, ties to the earliest row,
/// exactly like the reference's strict `<` against its running score. Writes
/// the winning `[time, x, y]` to `out` and returns the winning row index, or
/// -1 where the reference returns `null`.
pub unsafe fn threat_scan(
    m: Mem,
    at: usize,
    n: usize,
    s_x: f64,
    s_y: f64,
    s_vx: f64,
    s_vy: f64,
    out: usize,
) -> i32 {
    let mut best = -1i32;
    let mut score = f64::INFINITY;
    let mut hit_time = 0.0;
    let mut hit_x = 0.0;
    let mut hit_y = 0.0;
    for i in 0..n {
        let row = at + i * scan_record::STRIDE;
        let (hit, time, x, y) = threat_core(
            s_x,
            s_y,
            s_vx,
            s_vy,
            m.f64(row + scan_record::X),
            m.f64(row + scan_record::Y),
            m.f64(row + scan_record::VX),
            m.f64(row + scan_record::VY),
            m.f64(row + scan_record::LIFE),
            m.f64(row + scan_record::PAD),
        );
        if !hit {
            continue;
        }
        let value = time / (1.0 + fmin(3.0, m.f64(row + scan_record::SCALE)) * 0.15);
        if value < score {
            score = value;
            best = i as i32;
            hit_time = time;
            hit_x = x;
            hit_y = y;
        }
    }
    m.set_f64(out, hit_time);
    m.set_f64(out + 8, hit_x);
    m.set_f64(out + 16, hit_y);
    best
}

/// The numeric core of `evade`'s threat branch. The bridge evaluates the
/// commit window `now < (pilot.evadeUntil || 0)` as `committed`, feeds the
/// truthiness of `s.id % 2` as `odd_id`, and performs every pilot-object
/// write. Returns `(nx, ny, side)`; the bridge scales and stores them exactly
/// as the reference does (`pilot.evadeX = nx * side` etc).
pub fn evade_core(
    t: &impl Hypot,
    p_vx: f64,
    p_vy: f64,
    threat_x: f64,
    threat_y: f64,
    s_vx: f64,
    s_vy: f64,
    evade_x: f64,
    evade_y: f64,
    committed: bool,
    odd_id: bool,
) -> (f64, f64, f64) {
    let mut speed = t.hypot(p_vx, p_vy);
    if speed == 0.0 || speed.is_nan() {
        // `Math.hypot(p.vx, p.vy) || 1`: a zero or NaN speed falls back to 1.
        speed = 1.0;
    }
    let nx = -p_vy / speed;
    let ny = p_vx / speed;
    let side = if committed {
        if nx * evade_x + ny * evade_y >= 0.0 {
            1.0
        } else {
            -1.0
        }
    } else {
        let offset = threat_x * nx + threat_y * ny;
        let drift = s_vx * nx + s_vy * ny;
        if abs(offset) > 1.0 {
            -sign(offset)
        } else if abs(drift) > 2.0 {
            sign(drift)
        } else if odd_id {
            1.0
        } else {
            -1.0
        }
    };
    (nx, ny, side)
}

/// The scanline search of `reinforceBlueprint` for a second command bridge.
/// `cells` holds the part index (or -1) per grid cell as JavaScript read it
/// from `C.analyze(bp).cells`, and `bits` holds the per-part
/// [`part_bits`] values. The single bridge position is passed when the
/// blueprint already has exactly one (`bridges.length > 1` returns the
/// blueprint before the kernel is reached, and with zero bridges
/// `Math.min(...[])` is `Infinity`, which never skips). Returns 1 and writes
/// `[x, y, i0, i1, i2, i3]` to `out` when the reference finds a slot; the
/// strict `cost < score` inside the row-major scan keeps its first-wins ties.
pub unsafe fn reinforce_scan(
    m: Mem,
    cells_at: usize,
    bits_at: usize,
    w: i32,
    h: i32,
    has_bridge: bool,
    bridge_x: f64,
    bridge_y: f64,
    t: &impl Hypot,
    out: usize,
) -> i32 {
    let mut found = 0i32;
    let mut score = f64::INFINITY;
    let w64 = i64::from(w);
    for y in 1..h - 2 {
        for x in 1..w - 2 {
            let i0 = m.i32(cells_at + (i64::from(x) + i64::from(y) * w64) as usize * 4);
            let i1 = m.i32(cells_at + (i64::from(x) + 1 + i64::from(y) * w64) as usize * 4);
            let i2 = m.i32(cells_at + (i64::from(x) + (i64::from(y) + 1) * w64) as usize * 4);
            let i3 = m.i32(cells_at + (i64::from(x) + 1 + (i64::from(y) + 1) * w64) as usize * 4);
            if i0 < 0 || i1 < 0 || i2 < 0 || i3 < 0 {
                continue;
            }
            if m.i32(bits_at + i0 as usize * 4) & part_bits::BOTH != part_bits::BOTH
                || m.i32(bits_at + i1 as usize * 4) & part_bits::BOTH != part_bits::BOTH
                || m.i32(bits_at + i2 as usize * 4) & part_bits::BOTH != part_bits::BOTH
                || m.i32(bits_at + i3 as usize * 4) & part_bits::BOTH != part_bits::BOTH
            {
                continue;
            }
            // `new Set(indices).size !== 4`
            if i0 == i1 || i0 == i2 || i0 == i3 || i1 == i2 || i1 == i3 || i2 == i3 {
                continue;
            }
            // `Math.min(...bridges.map(p => Math.hypot(x - p.x, y - p.y))) < 5`
            if has_bridge && t.hypot(f64::from(x) - bridge_x, f64::from(y) - bridge_y) < 5.0 {
                continue;
            }
            let mut neighbours = 0i64;
            for yy in y - 1..=y + 2 {
                for xx in x - 1..=x + 2 {
                    if m.i32(cells_at + (i64::from(xx) + i64::from(yy) * w64) as usize * 4) >= 0 {
                        neighbours += 1;
                    }
                }
            }
            let cost = abs(f64::from(x) + 1.0 - f64::from(w) * 0.34)
                + abs(f64::from(y) + 1.0 - f64::from(h) * 0.5) * 2.0
                + (16.0 - neighbours as f64) * 3.0;
            if cost < score {
                score = cost;
                found = 1;
                m.set_i32(out, x);
                m.set_i32(out + 4, y);
                m.set_i32(out + 8, i0);
                m.set_i32(out + 12, i1);
                m.set_i32(out + 16, i2);
                m.set_i32(out + 20, i3);
            }
        }
    }
    found
}
