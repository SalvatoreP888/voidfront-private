//! Host-side transcriptions of the JavaScript references for the doctrine
//! kernels, used to pin the Rust ports in `vf_kernels::doctrine` before a
//! WebAssembly artifact is built from them.
//!
//! The references are `angularControl` in `modular/js/12-battle-pacing.js` and
//! `spacing`, `tighten`, `facing` in `modular/js/39-capital-tactics.js`,
//! transcribed statement for statement here (including the quirks: the
//! `clamp` argument order, the `rotation !== null` test, the multiply-then-
//! divide `Math.PI / 2` operand order). String/flag predicates (`eligible`,
//! `guardian`, `adjustable`, the pacing profile table) are host-resolved bits
//! exactly as the shipped bridge resolves them. The bit-exact gate against the
//! *shipped* code lives in `tools/regress_rust_doctrine_kernels.mjs`; this
//! file exists so `cargo test` — which runs before every artifact build —
//! fails on an obvious drift without needing Node.

use vf_kernels::doctrine::{angular_control, facing, spacing, tighten};
use vf_kernels::js::{HostJsMath, Hypot, Trig};

/// `Object.is` over Float64 bit patterns.
fn same(a: f64, b: f64) -> bool {
    if a.is_nan() {
        b.is_nan()
    } else {
        a.to_bits() == b.to_bits()
    }
}

/// JavaScript `Math.max` (NaN-propagating, `-0` loses to `+0`).
fn js_max(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a > b {
        a
    } else if a < b {
        b
    } else {
        a.max(b) // equal magnitudes: yields +0 for (0, -0), like Math.max
    }
}

/// JavaScript `Math.min`.
fn js_min(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a < b {
        a
    } else if a > b {
        b
    } else {
        a.min(b) // equal magnitudes: yields -0 for (0, -0), like Math.min
    }
}

/// `(v,a,b)=>Math.max(a,Math.min(b,v))` — the 39-capital-tactics `clamp`,
/// quirks included.
fn clamp(v: f64, a: f64, b: f64) -> f64 {
    js_max(a, js_min(b, v))
}

/// `angularControl(angle, vx, vy, facing, maxSpeed, maxTurn, type, agile)`
/// from `12-battle-pacing.js`. `heavy` is `profiles[type]?.hull >= 1.8`
/// resolved by the host; the double `Math.hypot(vx, vy)` call is kept literal.
fn reference_angular_control(
    angle: f64,
    vx: f64,
    vy: f64,
    facing: f64,
    max_speed: f64,
    max_turn: f64,
    heavy: bool,
    agile: bool,
) -> (f64, f64) {
    let hold = heavy && HostJsMath.hypot(vx, vy) < js_max(0.6, max_speed * 0.20);
    let heading = if facing.is_finite() {
        facing
    } else if hold {
        angle
    } else if HostJsMath.hypot(vx, vy) > 0.3 {
        HostJsMath.atan2(vy, vx)
    } else {
        angle
    };
    let error = HostJsMath.atan2(HostJsMath.sin(heading - angle), HostJsMath.cos(heading - angle));
    let demand = if heavy && error.abs() < 0.025 {
        0.0
    } else {
        error * if heavy { 0.55 } else if agile { 5.0 } else { 3.0 }
    };
    (js_max(-max_turn, js_min(max_turn, demand)), if heavy { 1.8 } else { 4.0 })
}

/// `spacing(s, t, d, doctrine)` from `39-capital-tactics.js`, with the host
/// having resolved `doctrine?.range ?? .58` and `guardian(s)`.
fn reference_spacing(
    s_r: f64,
    t_r: f64,
    ship_range: f64,
    doctrine_range: f64,
    guardian: bool,
) -> f64 {
    let factor = 0.35 + clamp(doctrine_range - 0.58, -0.25, 0.25) * 0.3;
    let clearance = s_r + t_r + 220.0;
    let front = clamp(ship_range * factor, 900.0, 1800.0);
    let rear = if guardian {
        js_max(260.0, s_r * 2.0)
    } else {
        0.0
    };
    let weapon_reach = js_max(0.0, ship_range + t_r - 1.0);
    js_max(clearance, js_min(front + rear, weapon_reach))
}

/// `tighten(s, t, d, doctrine, phase, base, escort)` from
/// `39-capital-tactics.js`, after the guard clauses have passed (mirrored in
/// the kernel: this transcription also starts at the `dx` line). Returns
/// `None` for "returns `base`" and `Some((x, y))` for `{...base, x, y}`.
fn reference_tighten(
    s_r: f64,
    t_r: f64,
    ship_range: f64,
    doctrine_range: f64,
    base_x: f64,
    base_y: f64,
    t_x: f64,
    t_y: f64,
    guardian: bool,
    escort_live: bool,
    escort_x: f64,
    escort_y: f64,
    escort_r: f64,
) -> Option<(f64, f64)> {
    let dx = base_x - t_x;
    let dy = base_y - t_y;
    let extent = HostJsMath.hypot(dx, dy);
    let reach = reference_spacing(s_r, t_r, ship_range, doctrine_range, guardian);
    if !(extent > reach) {
        return None;
    }
    let factor = reach / extent;
    let mut x = t_x + dx * factor;
    let mut y = t_y + dy * factor;
    if guardian && escort_live {
        let ex = t_x - escort_x;
        let ey = t_y - escort_y;
        let ed = HostJsMath.hypot(ex, ey);
        if ed > 0.0 && ed < reach * 1.6 {
            let back = s_r + escort_r + 260.0;
            x = escort_x - ex / ed * back;
            y = escort_y - ey / ed * back;
        }
    }
    Some((x, y))
}

/// `facing(s, t, range, rotation, broadside, side)` from
/// `39-capital-tactics.js`. `has_rotation` is `rotation !== null`.
fn reference_facing(
    s_x: f64,
    s_y: f64,
    t_x: f64,
    t_y: f64,
    range: f64,
    rotation: f64,
    has_rotation: bool,
    broadside: bool,
    side: f64,
) -> Option<f64> {
    let angle = HostJsMath.atan2(t_y - s_y, t_x - s_x);
    if has_rotation {
        return Some(angle - rotation * std::f64::consts::PI / 2.0);
    }
    if broadside && HostJsMath.hypot(t_x - s_x, t_y - s_y) < range * 1.8 {
        return Some(angle + side * std::f64::consts::PI / 2.0);
    }
    None
}

/// Deterministic pseudo-random stream so the fuzz matrix is reproducible.
struct Lcg(u32);
impl Lcg {
    fn next(&mut self) -> u32 {
        self.0 = self.0.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        self.0
    }
    fn unit(&mut self) -> f64 {
        self.next() as f64 / 4_294_967_296.0
    }
    fn signed(&mut self, scale: f64) -> f64 {
        (self.unit() - 0.5) * scale
    }
    /// Plain values and the hostile corners the browser actually delivers:
    /// NaN, both infinities, both zeros, denormals and huge magnitudes.
    fn corner(&mut self) -> f64 {
        const CORNERS: [f64; 9] = [
            f64::NAN,
            f64::INFINITY,
            f64::NEG_INFINITY,
            0.0,
            -0.0,
            5e-324,
            1.7976931348623157e308,
            -1.7976931348623157e308,
            1e-8,
        ];
        let n = self.next();
        if n % 3 == 0 {
            CORNERS[(n >> 8) as usize % CORNERS.len()]
        } else {
            self.signed(4_000.0)
        }
    }
}

#[test]
fn angular_control_matches_reference() {
    let math = HostJsMath;
    let mut rng = Lcg(0x5eed);
    for case in 0..4096 {
        let angle = rng.signed(20.0);
        let vx = rng.corner();
        let vy = rng.corner();
        // `facing` arrives finite, NaN or infinite in the game.
        let facing = match case % 4 {
            0 => rng.signed(7.0),
            1 => f64::NAN,
            2 => f64::INFINITY,
            _ => rng.signed(7.0),
        };
        let max_speed = if case % 16 == 0 { f64::NAN } else { rng.unit() };
        let max_turn = if case % 16 == 8 { f64::NAN } else { rng.unit() * 2.0 };
        let heavy = case % 2 == 0;
        let agile = case % 3 == 0;
        let got = angular_control(&math, angle, vx, vy, facing, max_speed, max_turn, heavy, agile);
        let want = reference_angular_control(angle, vx, vy, facing, max_speed, max_turn, heavy, agile);
        assert!(same(got.0, want.0), "omega case {case}: {:?} vs {:?}", got.0, want.0);
        assert!(same(got.1, want.1), "damping case {case}");
    }
    // The `hold` branch and the demand clamp on named values.
    let (omega, damping) = angular_control(&math, 1.0, 0.05, 0.05, f64::NAN, 0.5, 0.4, true, false);
    let (w_omega, w_damping) = reference_angular_control(1.0, 0.05, 0.05, f64::NAN, 0.5, 0.4, true, false);
    assert!(same(omega, w_omega) && same(damping, w_damping));
    assert!(same(damping, 1.8));
    // heavy with |error| < .025 pins omega to exactly +0 through the clamp.
    let (omega, _) = angular_control(&math, 2.0, 0.01, 0.0, f64::NAN, 0.9, 0.3, true, true);
    assert!(omega == 0.0 && !omega.is_sign_negative());
}

#[test]
fn spacing_matches_reference() {
    let mut rng = Lcg(0xc0ffee);
    for case in 0..4096 {
        let s_r = rng.corner().abs();
        let t_r = rng.corner().abs();
        let ship_range = rng.corner();
        let doctrine_range = if case % 5 == 0 { 0.58 } else { rng.corner() };
        let guardian = case % 2 == 0;
        let got = spacing(s_r, t_r, ship_range, doctrine_range, guardian);
        let want = reference_spacing(s_r, t_r, ship_range, doctrine_range, guardian);
        assert!(same(got, want), "spacing case {case}: {got} vs {want}");
    }
    // Named geometry: a destroyer line at doctrine default range.
    let s_r = 34.0;
    let t_r = 30.0;
    let got = spacing(s_r, t_r, 2400.0, 0.58, false);
    // factor .35, front clamp(840,900,1800)=900, reach 2400+29, clearance 284.
    assert!(same(got, 900.0));
    // Safety wins when the gun cannot span both hulls plus the gap.
    assert!(same(spacing(34.0, 30.0, 100.0, 0.58, false), 284.0));
}

#[test]
fn tighten_matches_reference() {
    let math = HostJsMath;
    let mut rng = Lcg(0xbeef01);
    for case in 0..4096 {
        let s_r = rng.corner().abs();
        let t_r = rng.corner().abs();
        let ship_range = rng.corner();
        let doctrine_range = rng.corner();
        let (base_x, base_y) = (rng.corner(), rng.corner());
        let (t_x, t_y) = (rng.signed(3_000.0), rng.signed(3_000.0));
        let guardian = case % 2 == 0;
        let escort_live = case % 3 == 0;
        let (escort_x, escort_y) = (rng.signed(3_000.0), rng.signed(3_000.0));
        let escort_r = rng.corner().abs();
        let got = tighten(
            &math, s_r, t_r, ship_range, doctrine_range, base_x, base_y, t_x, t_y, guardian,
            escort_live, escort_x, escort_y, escort_r,
        );
        let want = reference_tighten(
            s_r, t_r, ship_range, doctrine_range, base_x, base_y, t_x, t_y, guardian, escort_live,
            escort_x, escort_y, escort_r,
        );
        match (&want, got.0) {
            (None, false) => {
                // The reference hands back `base` untouched; the kernel must
                // echo the base coordinates unchanged.
                assert!(same(got.1, base_x) && same(got.2, base_y), "echo case {case}");
            }
            (Some((wx, wy)), true) => {
                assert!(same(got.1, *wx) && same(got.2, *wy), "tighten case {case}");
            }
            _ => panic!("changed-bit mismatch case {case}: {want:?} vs {got:?}"),
        }
    }
    // Named case: station pushed in to exactly `reach` along the bearing
    // (extent 1800 and reach 900 make the factor exactly 0.5, so the
    // assertion is bit-exact rather than approximate).
    let (changed, x, y) = tighten(&math, 34.0, 30.0, 2400.0, 0.58, 1800.0, 0.0, 0.0, 0.0, false, false, 0.0, 0.0, 0.0);
    assert!(changed);
    assert!(same(x, 900.0) && same(y, 0.0));
    // Inside `reach`: untouched, changed bit clear.
    let (changed, x, y) = tighten(&math, 34.0, 30.0, 2400.0, 0.58, 400.0, 0.0, 0.0, 0.0, false, false, 0.0, 0.0, 0.0);
    assert!(!changed && same(x, 400.0) && same(y, 0.0));
}

#[test]
fn facing_matches_reference() {
    let math = HostJsMath;
    let mut rng = Lcg(0xfac1);
    for case in 0..4096 {
        let (s_x, s_y) = (rng.corner(), rng.corner());
        let (t_x, t_y) = (rng.corner(), rng.corner());
        let range = rng.corner();
        let has_rotation = case % 2 == 0;
        let rotation = rng.corner();
        let broadside = case % 3 == 0;
        let side = if case % 4 == 0 { -1.0 } else { 1.0 };
        let got = facing(&math, s_x, s_y, t_x, t_y, range, rotation, has_rotation, broadside, side);
        let want = reference_facing(s_x, s_y, t_x, t_y, range, rotation, has_rotation, broadside, side);
        match (&want, got.0) {
            (None, false) => {}
            (Some(w), true) => assert!(same(got.1, *w), "facing case {case}: {} vs {w}", got.1),
            _ => panic!("valid-bit mismatch case {case}: {want:?} vs {got:?}"),
        }
    }
    // rotation !== null wins over broadside even when both would apply.
    let (valid, angle) = facing(&math, 0.0, 0.0, 100.0, 0.0, 1000.0, 1.0, true, true, 1.0);
    assert!(valid);
    assert!(same(angle, 0.0 - 1.0 * std::f64::consts::PI / 2.0));
    // Broadside at close range adds side * PI/2; far target returns null.
    let (valid, angle) = facing(&math, 0.0, 0.0, 100.0, 0.0, 1000.0, 0.0, false, true, -1.0);
    assert!(valid && same(angle, -std::f64::consts::PI / 2.0));
    let (valid, _) = facing(&math, 0.0, 0.0, 5000.0, 0.0, 1000.0, 0.0, false, true, 1.0);
    assert!(!valid);
}
