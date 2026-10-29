//! Target leading and fighter turn-rate steering.
//!
//! Ported line-for-line from `interceptTime` and `fighterVelocity` in
//! `modular/js/06-v2-core.js`. Every expression mirrors the reference operand
//! for operand; the transcendentals (`Math.hypot`, `Math.atan2`, `Math.sin`,
//! `Math.cos`) are supplied by [`crate::Trig`], which the shipped WebAssembly
//! implements with the browser's own functions through imports, so both paths
//! compute identical values by construction.

use crate::js::{fmax, fmin, sign, sqrt, Trig};

/// The ten packed inputs followed by the four packed outputs of
/// [`fighter_step`], as Float64 slot offsets — not byte offsets. The host
/// wrapper writes the first six and reads the last four.
#[allow(missing_docs)]
pub mod fighter_slot {
    pub const VX: usize = 0;
    pub const VY: usize = 8;
    pub const NOW: usize = 16;
    pub const INTERVAL: usize = 24;
    pub const TURN: usize = 32;
    pub const EMERGENCY: usize = 40;
    pub const BEARING: usize = 48;
    pub const TURN_SIGN: usize = 56;
    pub const TURN_UNTIL: usize = 64;
    pub const OUT_VX: usize = 72;
    pub const OUT_VY: usize = 80;
    pub const OUT_BEARING: usize = 88;
    pub const OUT_TURN_SIGN: usize = 96;
    pub const OUT_TURN_UNTIL: usize = 104;
}

/// Slots written per [`fighter_step`] call.
pub const FIGHTER_OUTPUT_SLOTS: usize = 4;

/// Predicted intercept time in seconds for a shot of `speed` travelling from a
/// shooter at the origin toward a target at `(dx, dy)` moving at `(vx, vy)`.
///
/// Reference: `interceptTime`. The small-`a` branch, the discriminant, the
/// clamps and the fallback are evaluated in the original order; `Math.max` and
/// `Math.min` use [`fmax`]/[`fmin`] so NaN propagation and signed-zero
/// resolution follow ECMAScript rather than LLVM's `maxnum`/`minnum`.
pub fn intercept_time(dx: f64, dy: f64, vx: f64, vy: f64, speed: f64) -> f64 {
    let a = vx * vx + vy * vy - speed * speed;
    let b = 2.0 * (dx * vx + dy * vy);
    let c = dx * dx + dy * dy;
    if abs_lt_1e_9(a) {
        return if b < -1e-9 {
            fmin(2.2, -c / b)
        } else {
            fmin(2.2, sqrt(c) / fmax(1.0, speed))
        };
    }
    let d = b * b - 4.0 * a * c;
    if d >= 0.0 {
        let r = sqrt(d);
        let t1 = (-b - r) / (2.0 * a);
        let t2 = (-b + r) / (2.0 * a);
        let t = fmin(if t1 > 0.0 { t1 } else { f64::INFINITY }, if t2 > 0.0 { t2 } else { f64::INFINITY });
        if t.is_finite() {
            return fmin(2.2, fmax(0.08, t));
        }
    }
    fmin(2.2, sqrt(c) / fmax(1.0, speed))
}

/// `Math.abs(a) < 1e-9` (a plain comparison once the absolute value is taken,
/// NaN included).
#[inline(always)]
fn abs_lt_1e_9(a: f64) -> bool {
    crate::js::abs(a) < 1e-9
}

/// One fighter turn-rate step. Mirrors `fighterVelocity` exactly.
///
/// The pilot's flight bearing, turn sign and turn deadline travel in and out of
/// the packed slots because the pilot record itself is a host object; the host
/// wrapper writes slots [`fighter_slot::BEARING`], [`fighter_slot::TURN_SIGN`]
/// and [`fighter_slot::TURN_UNTIL`] and stores the four written outputs back
/// onto the pilot and the returned velocity. As in the reference, this controls
/// the requested velocity and never teleports the ship.
///
/// `m` provides the four host transcendentals so the shipped module and the
/// JavaScript fallback path evaluate identical expressions.
pub fn fighter_step(m: &impl Trig, p: &mut [f64]) {
    let vx = p[fighter_slot::VX / 8];
    let vy = p[fighter_slot::VY / 8];
    let now = p[fighter_slot::NOW / 8];
    let interval = p[fighter_slot::INTERVAL / 8];
    let turn = p[fighter_slot::TURN / 8];
    let emergency = p[fighter_slot::EMERGENCY / 8] != 0.0;
    let speed = m.hypot(vx, vy);
    let mut bearing = p[fighter_slot::BEARING / 8];
    let mut turn_sign = p[fighter_slot::TURN_SIGN / 8];
    let mut turn_until = p[fighter_slot::TURN_UNTIL / 8];
    if emergency || speed < 0.5 || !bearing.is_finite() {
        // The reference returns the requested velocity untouched and re-homes
        // the bearing with the host's own `atan2`.
        p[fighter_slot::OUT_VX / 8] = vx;
        p[fighter_slot::OUT_VY / 8] = vy;
        p[fighter_slot::OUT_BEARING / 8] = m.atan2(vy, vx);
        p[fighter_slot::OUT_TURN_SIGN / 8] = 0.0;
        p[fighter_slot::OUT_TURN_UNTIL / 8] = now;
        return;
    }
    let desired = m.atan2(vy, vx);
    let delta0 = m.atan2(m.sin(desired - bearing), m.cos(desired - bearing));
    let sense = sign(delta0);
    // Hold a tiny reversed correction briefly; significant threats can always
    // reverse the turn. This controls the requested velocity, never teleports.
    let delta = if turn_sign != 0.0 && sense != turn_sign && crate::js::abs(delta0) < 0.09 && now < turn_until {
        0.0
    } else {
        if crate::js::abs(delta0) > 0.025 && sense != turn_sign {
            turn_sign = sense;
            turn_until = now + 0.22;
        }
        delta0
    };
    // Reference: `Math.max(-turn * interval, Math.min(turn * interval, delta))`
    // — a symmetric clamp of `delta` to ±(turn · interval).
    bearing += fmax(-turn * interval, fmin(turn * interval, delta));
    p[fighter_slot::OUT_VX / 8] = m.cos(bearing) * speed;
    p[fighter_slot::OUT_VY / 8] = m.sin(bearing) * speed;
    p[fighter_slot::OUT_BEARING / 8] = bearing;
    p[fighter_slot::OUT_TURN_SIGN / 8] = turn_sign;
    p[fighter_slot::OUT_TURN_UNTIL / 8] = turn_until;
}
