//! Doctrine kernels: the pure decision maths of `modular/js/12-battle-pacing.js`
//! and `modular/js/39-capital-tactics.js`.
//!
//! These are the arithmetic parts only. The string-and-flag predicates that
//! read the pacing profile table, the phase name set and the ship type names
//! (`definition`, `shotFactor`, `shotSpeed`, `cycle`, `eligible`, `guardian`,
//! `adjustable`, and the guard clauses inside `tighten`) stay JavaScript in
//! the bridge and supply the kernel with already-resolved numbers — the same
//! contract the drive bridge uses for the catalog (see the Rules in
//! `docs/RUST_MIGRATION.md`): the kernel receives numeric facts, never names
//! or objects.
//!
//! Bit-exactness rules inherited from the other kernels:
//!
//! * `Math.max`/`Math.min` go through [`crate::js::fmax`]/[`crate::js::fmin`]
//!   so NaN propagates and signed zeros resolve exactly as in JavaScript.
//! * `Math.hypot`, `Math.atan2`, `Math.sin` and `Math.cos` are the host's
//!   own, reached through the [`Trig`] seam (browser imports on wasm).
//! * Every expression mirrors the reference operand for operand; nothing is
//!   reassociated, and the reference's quirks are mirrored, not fixed.

use crate::js::{fmax, fmin};
use crate::js::Trig;

/// The reference's `clamp(v,a,b)` from `39-capital-tactics.js`
/// (`Math.max(a,Math.min(b,v))` — note the literal argument order).
#[inline(always)]
fn clamp(v: f64, a: f64, b: f64) -> f64 {
    fmax(a, fmin(b, v))
}

/// `angularControl(angle, vx, vy, facing, maxSpeed, maxTurn, type, agile)`
/// from `12-battle-pacing.js`. The bridge resolves `heavy` exactly as the
/// reference does — `profiles[type]?.hull >= 1.8`, which is false when the
/// profile is missing — and `agile` as the reference's truthiness uses it.
///
/// Returns `(omega, damping)`; `damping` is `1.8` for heavy hulls, `4`
/// otherwise, and travels out alongside `omega` so the host builds the same
/// `{omega, damping}` object the reference returns.
///
/// The reference evaluates `Math.hypot(vx, vy)` twice (once for `hold`, once
/// for the heading fallback); both calls share the same operands, so one
/// call here is bit-identical.
pub fn angular_control(t: &impl Trig, angle: f64, vx: f64, vy: f64, facing: f64, max_speed: f64, max_turn: f64, heavy: bool, agile: bool) -> (f64, f64) {
    let speed = t.hypot(vx, vy);
    // `hold=heavy&&Math.hypot(vx,vy)<Math.max(.6,maxSpeed*.20)` — a NaN
    // comparison is false in both languages, so `<` mirrors directly.
    let hold = heavy && speed < fmax(0.6, max_speed * 0.20);
    // `Number.isFinite(facing)?facing:hold?angle:Math.hypot(vx,vy)>.3?
    //  Math.atan2(vy,vx):angle`
    let heading = if facing.is_finite() {
        facing
    } else if hold {
        angle
    } else if speed > 0.3 {
        t.atan2(vy, vx)
    } else {
        angle
    };
    let error = t.atan2(t.sin(heading - angle), t.cos(heading - angle));
    // `demand=heavy&&Math.abs(error)<.025?0:error*(heavy?.55:agile?5:3)`
    let demand = if heavy && error.abs() < 0.025 {
        0.0
    } else {
        error * if heavy { 0.55 } else if agile { 5.0 } else { 3.0 }
    };
    let omega = fmax(-max_turn, fmin(max_turn, demand));
    (omega, if heavy { 1.8 } else { 4.0 })
}

/// `spacing(s,t,d,doctrine)` from `39-capital-tactics.js`. The bridge has
/// already resolved `doctrine?.range??.58` (null coalescing: only undefined
/// and null fall back, a NaN range is honoured) and passes the plain numbers
/// the reference reads: `s.r`, `t.r`, `d.range`. `guardian` is the
/// reference's own `guardian(s)` predicate resolved by the bridge from the
/// ship's type name and flags.
pub fn spacing(s_r: f64, t_r: f64, ship_range: f64, doctrine_range: f64, guardian: bool) -> f64 {
    // `factor=.35+clamp((doctrine?.range??.58)-.58,-.25,.25)*.3`
    let factor = 0.35 + clamp(doctrine_range - 0.58, -0.25, 0.25) * 0.3;
    let clearance = s_r + t_r + 220.0;
    // `front=clamp(d.range*factor,900,1800)`
    let front = clamp(ship_range * factor, 900.0, 1800.0);
    let rear = if guardian { fmax(260.0, s_r * 2.0) } else { 0.0 };
    // `weaponReach=Math.max(0,d.range+t.r-1)`
    let weapon_reach = fmax(0.0, ship_range + t_r - 1.0);
    fmax(clearance, fmin(front + rear, weapon_reach))
}

/// The numeric body of `tighten(s,t,d,doctrine,phase,base,escort)` from
/// `39-capital-tactics.js`, after the reference's guard clauses have passed
/// (the bridge checks `eligible(s)`, `t?.alive`, `base`, and
/// `adjustable(phase)` and returns `base` untouched without reaching the
/// kernel when any of them fails).
///
/// `escort` carries the reference's truthiness chain resolved to one bit:
/// `escort.alive && escort!==s && escort.team===s.team && !escort.transit &&
/// escort.warp<=0 && escort.r>=20` (object identity and team equality are
/// host comparisons). When set, `escort_x/escort_y/escort_r` are the escort's
/// own numbers, which the reference reads next.
///
/// Returns `(changed, x, y)`; `changed` tells the bridge whether the
/// reference would have returned the `base` object itself (identity preserved)
/// or a `{...base, x, y}` copy.
pub fn tighten(t: &impl crate::js::Hypot, s_r: f64, t_r: f64, ship_range: f64, doctrine_range: f64, base_x: f64, base_y: f64, t_x: f64, t_y: f64, guardian: bool, escort: bool, escort_x: f64, escort_y: f64, escort_r: f64) -> (bool, f64, f64) {
    let dx = base_x - t_x;
    let dy = base_y - t_y;
    let extent = t.hypot(dx, dy);
    let reach = spacing(s_r, t_r, ship_range, doctrine_range, guardian);
    // `if(!(extent>reach))return base;` — false for a NaN extent or reach.
    if !(extent > reach) {
        return (false, base_x, base_y);
    }
    let factor = reach / extent;
    let mut x = t_x + dx * factor;
    let mut y = t_y + dy * factor;
    if guardian && escort {
        let ex = t_x - escort_x;
        let ey = t_y - escort_y;
        let ed = t.hypot(ex, ey);
        if ed > 0.0 && ed < reach * 1.6 {
            let back = s_r + escort_r + 260.0;
            x = escort_x - ex / ed * back;
            y = escort_y - ey / ed * back;
        }
    }
    (true, x, y)
}

/// `facing(s,t,range,rotation,broadside,side)` from `39-capital-tactics.js`.
/// `has_rotation` is `rotation !== null` — the reference's exact test, so a
/// bridge that passes `undefined` (which is not null) must hand `rotation =
/// 0` only after reproducing the reference's coercion; the bridge instead
/// declines non-numbers to the reference. `side` arrives as a number because
/// the reference multiplies with it (`angle + side * Math.PI / 2`).
///
/// Returns `(valid, angle)`; `valid == false` is the reference's `null`.
pub fn facing(t: &impl Trig, s_x: f64, s_y: f64, t_x: f64, t_y: f64, range: f64, rotation: f64, has_rotation: bool, broadside: bool, side: f64) -> (bool, f64) {
    // `Math.atan2(t.y-s.y, t.x-s.x)`
    let angle = t.atan2(t_y - s_y, t_x - s_x);
    if has_rotation {
        // `angle - rotation * Math.PI / 2` — operand order kept: multiply
        // first, then divide by 2, then subtract.
        return (true, angle - rotation * core::f64::consts::PI / 2.0);
    }
    // `broadside && Math.hypot(t.x-s.x,t.y-s.y) < range*1.8`
    if broadside && t.hypot(t_x - s_x, t_y - s_y) < range * 1.8 {
        return (true, angle + side * core::f64::consts::PI / 2.0);
    }
    (false, 0.0)
}
