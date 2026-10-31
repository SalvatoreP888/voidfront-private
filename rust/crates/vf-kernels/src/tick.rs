//! Tick-core numerics of `modular/js/03-main.js`: the swept-circle scan of
//! `updateRounds`, the elliptical shield test `rayShield`, the voxel hull
//! trace `traceHullWide` (with its `slabTrace`/`traceVoxelRows` passes), the
//! scalar glue of `integrateThrusters` around the drive solve, and the legacy
//! inertial integration tail shared by `moveShip` and `referenceIntegrate`.
//!
//! Every body mirrors the shipped JavaScript operand for operand — including
//! the quirks the game depends on: the `1.000001` sweep sentinel with strict
//! `<` first-wins ties, the `-0.00001` inside-screen rule and its NaN rule
//! (`NaN < -0.00001` is false, so a NaN ray keeps walking into the quadratic),
//! `hypot(dx,dy)||1` treating NaN like zero, the two different facing checks
//! (`Number.isFinite(facing)` in the thruster path versus `facing !== null`
//! in the legacy tail), the `(-DT*.8)*engine` multiplication order, the
//! `ax/al*max` divide-then-multiply order, the clamped-fraction clamps (which
//! are JavaScript `Math.max(a, Math.min(b, v))` with its NaN propagation and
//! signed-zero preference), and the small-pass/row-pass split at 64 cells
//! with the unchanged y-then-x order and strict earliest-hit rule. The
//! guards (`!s.shieldBanks`, `s.shield <= 0`, team/friendly-fire,
//! `systems.core < .09`, alive/warp/transit, `s.px ?? s.x`, `p.r || 0`, the
//! pacing-control lookup, the `engine === 1` comparison, the ancient-ward
//! `emitterHealth?.[j] ?? 1` coercions and the `catastropheEnabled ||
//! exoticsEnabled` side write) are host-resolved exactly as the shipped
//! bridge resolves them, so what remains here is pure arithmetic.
//!
//! A `None` result from [`shield`] marks input on which JavaScript would
//! *throw* (it dereferences `s.shieldBanks[NaN]`); the wasm export aborts and
//! the bridge replays the reference, which raises the identical error.
//! Ordinary misses are `Some((0, ..))`.

use crate::js::{abs, floor, fmax, fmin, sqrt, Hypot, Trig};
use crate::mem::Mem;

/// `Math.atan2(Math.sin(a - b), Math.cos(a - b))` — the game's `angdiff`.
#[inline(always)]
fn angdiff(m: &impl Trig, a: f64, b: f64) -> f64 {
    m.atan2(m.sin(a - b), m.cos(a - b))
}

/// JavaScript `value || fallback` over a number: `0`, `-0` and `NaN` take the
/// fallback; every other value passes through.
#[inline(always)]
fn or(value: f64, fallback: f64) -> f64 {
    if value == 0.0 || value.is_nan() {
        fallback
    } else {
        value
    }
}

/// `segCircle(x, y, ex, ey, cx, cy, r)` verbatim: `0` when the start is
/// already inside (beyond the `-0.001` slack), `Infinity` for no forward
/// crossing, otherwise the `[-1e-7, 1]` parametric hit clamped up to `+0`.
#[must_use]
pub fn seg_circle(x: f64, y: f64, ex: f64, ey: f64, cx: f64, cy: f64, r: f64) -> f64 {
    let dx = ex - x;
    let dy = ey - y;
    let ox = x - cx;
    let oy = y - cy;
    let a = dx * dx + dy * dy;
    let c = ox * ox + oy * oy - r * r;
    if c < -0.001 {
        return 0.0;
    }
    if a < 1e-14 {
        return f64::INFINITY;
    }
    let b = ox * dx + oy * dy;
    if b >= 0.0 {
        return f64::INFINITY;
    }
    let det = b * b - a * c;
    if det < 0.0 {
        return f64::INFINITY;
    }
    let t = (-b - sqrt(det)) / a;
    if t >= -1e-7 && t <= 1.0 {
        fmax(0.0, t)
    } else {
        f64::INFINITY
    }
}

/// Bytes per packed static-rock candidate row (`x, y, r`), where `r` is the
/// raw `a.r` and the kernel applies the reference's `+ p.r` per candidate.
pub const ROCK_STRIDE: usize = 24;

/// Bytes per shield-bank staging region: four banks of
/// `online (truthiness resolved to 1/0), energy (raw), emitterHealth
/// (the `?.[j] ?? 1` value)` — 12 Float64 slots.
pub const SHIELD_BANK_BYTES: usize = 12 * 8;

/// The rock-family scan of the `updateRounds` sweep over packed
/// [`ROCK_STRIDE`] rows in the host's traversal order (`a.station &&
/// a.id === p.siteSource` candidates already removed by the bridge). The
/// reference starts `best` at `1.000001` and keeps the first strictly smaller
/// `segCircle`, so the scan returns `(index, t)` of that winner, or
/// `(-1, 1.000001)` when no candidate reaches.
///
/// # Safety
/// `at` addresses `n` packed rows inside the whole live memory `mem`,
/// exactly as [`Mem`] documents.
#[must_use]
pub unsafe fn rock_scan(mem: Mem, at: usize, n: usize, px: f64, py: f64, ex: f64, ey: f64, pr: f64) -> (i32, f64) {
    let mut best = 1.000_001_f64;
    let mut index = -1;
    for k in 0..n {
        let row = at + k * ROCK_STRIDE;
        let t = seg_circle(px, py, ex, ey, mem.f64(row), mem.f64(row + 8), mem.f64(row + 16) + pr);
        if t < best {
            best = t;
            index = k as i32;
        }
    }
    (index, best)
}

/// `rayShield(s, p, ex, ey, t0, t1)`'s numeric body. `banks` addresses
/// [`SHIELD_BANK_BYTES`] of staged per-bank data, and `ward` is the host's
/// resolved `isAncient(s) && s.ancient`. The caller's guards (`!s.shieldBanks`,
/// `s.shield <= 0`, the team/friendly-fire test and `s.systems.core < .09`)
/// are evaluated by the bridge before this runs, in the reference's own order.
///
/// Returns `(kind, t, index)`: kind `1` is the swept `{t, index}` hit, kind
/// `2` the conformal ward slip (`{t: 0, index, innerWard: true}`), kind `0`
/// the reference's `null`. `None` marks input where the reference would
/// dereference `s.shieldBanks[NaN]` and throw.
///
/// # Safety
/// `banks` addresses [`SHIELD_BANK_BYTES`] inside the whole live memory `mem`.
#[allow(clippy::too_many_arguments)]
#[must_use]
pub unsafe fn shield(
    m: &impl Trig,
    mem: Mem,
    s_px: f64,
    s_py: f64,
    s_x: f64,
    s_y: f64,
    angle: f64,
    shield_rx: f64,
    shield_ry: f64,
    banks: usize,
    ward: bool,
    p_x: f64,
    p_y: f64,
    p_r: f64,
    ex: f64,
    ey: f64,
    t0: f64,
    t1: f64,
) -> Option<(i32, f64, f64)> {
    let ca = m.cos(angle);
    let sa = m.sin(angle);
    let x0 = s_px + (s_x - s_px) * t0;
    let y0 = s_py + (s_y - s_py) * t0;
    let x1 = s_px + (s_x - s_px) * t1;
    let y1 = s_py + (s_y - s_py) * t1;
    let rx = shield_rx + p_r;
    let ry = shield_ry + p_r;
    let u = ((p_x - x0) * ca + (p_y - y0) * sa) / rx;
    let v = (-(p_x - x0) * sa + (p_y - y0) * ca) / ry;
    let ue = ((ex - x1) * ca + (ey - y1) * sa) / rx;
    let ve = (-(ex - x1) * sa + (ey - y1) * ca) / ry;
    let dx = ue - u;
    let dy = ve - v;
    let c = u * u + v * v - 1.0;
    if c < -0.00001 {
        // Ancient conformal ward: slipping beneath the outer screen no longer
        // permits free hull damage. An offline bank or destroyed emitter is
        // a gap.
        if ward {
            let index = bank_index(m, v, u);
            if !index.is_finite() {
                return None;
            }
            let slot = index as usize & 3;
            let online = mem.f64(banks + slot * 24);
            let energy = mem.f64(banks + slot * 24 + 8);
            let emitter = mem.f64(banks + slot * 24 + 16);
            if online != 0.0 && energy > 0.0 && emitter >= 0.18 {
                return Some((2, 0.0, index));
            }
        }
        return Some((0, 0.0, -1.0));
    }
    let a = dx * dx + dy * dy;
    let b = u * dx + v * dy;
    let d = b * b - a * c;
    if a < 1e-16 || b >= 0.0 || d < 0.0 {
        return Some((0, 0.0, -1.0));
    }
    let t = (-b - sqrt(d)) / a;
    if t < 0.0 || t > 1.0 {
        return Some((0, 0.0, -1.0));
    }
    let index = bank_index(m, v + dy * t, u + dx * t);
    if !index.is_finite() {
        return None;
    }
    let slot = index as usize & 3;
    let online = mem.f64(banks + slot * 24);
    let energy = mem.f64(banks + slot * 24 + 8);
    if online != 0.0 && energy > 0.0 {
        Some((1, t, index))
    } else {
        Some((0, t, index))
    }
}

/// `(Math.floor((Math.atan2(atan_y, atan_x) + π/4 + 2π) / (π/2)) % 4)` —
/// the reference's shield-sector index, kept as a Float64 so a NaN survives
/// to the caller exactly as the reference's `NaN` bank index would.
#[inline(always)]
fn bank_index(m: &impl Trig, atan_y: f64, atan_x: f64) -> f64 {
    floor((m.atan2(atan_y, atan_x) + core::f64::consts::FRAC_PI_4 + core::f64::consts::PI * 2.0)
        / (core::f64::consts::PI / 2.0))
        % 4.0
}

/// One voxel-cell hit, mirroring the reference `best` object fields
/// (`t`, `exit`, the *local* `nx, ny`, `i`, `x`, `y`, `z`).
#[derive(Clone, Copy)]
struct Hit {
    t: f64,
    exit: f64,
    nx: f64,
    ny: f64,
    i: f64,
    x: f64,
    y: f64,
    z: f64,
}

/// `slabTrace(ax, ay, bx, by, left, top, right, bottom)` verbatim, including
/// the `-1`-then-`1` normal sign quirk on swapped axes and the
/// `hypot(dx,dy)||1` fallback that turns a zero (or NaN) length into `1`.
#[allow(clippy::too_many_arguments)]
fn slab_trace(
    m: &impl Hypot,
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    left: f64,
    top: f64,
    right: f64,
    bottom: f64,
) -> Option<(f64, f64, f64, f64)> {
    let dx = bx - ax;
    let dy = by - ay;
    let mut lo = 0.0;
    let mut hi = 1.0;
    let mut nx = 0.0;
    let mut ny = 0.0;
    if abs(dx) < 1e-12 {
        if ax < left || ax > right {
            return None;
        }
    } else {
        let mut a = (left - ax) / dx;
        let mut b = (right - ax) / dx;
        let mut n = -1.0;
        if a > b {
            core::mem::swap(&mut a, &mut b);
            n = 1.0;
        }
        if a > lo {
            lo = a;
            nx = n;
            ny = 0.0;
        }
        hi = fmin(hi, b);
    }
    if abs(dy) < 1e-12 {
        if ay < top || ay > bottom {
            return None;
        }
    } else {
        let mut a = (top - ay) / dy;
        let mut b = (bottom - ay) / dy;
        let mut n = -1.0;
        if a > b {
            core::mem::swap(&mut a, &mut b);
            n = 1.0;
        }
        if a > lo {
            lo = a;
            nx = 0.0;
            ny = n;
        }
        hi = fmin(hi, b);
    }
    if lo > hi || hi < 0.0 || lo > 1.0 {
        return None;
    }
    let (nx, ny) = if nx == 0.0 && ny == 0.0 {
        let d = or(m.hypot(dx, dy), 1.0);
        (-dx / d, -dy / d)
    } else {
        (nx, ny)
    };
    Some((fmax(0.0, lo), fmin(1.0, hi), nx, ny))
}

/// `traceVoxelRows` verbatim over the staged `Int8Array` top map: the
/// conservative row bounds, the clipped column window, the original
/// y-then-x order and the strict earliest-hit tie rule. The caller proved
/// `x0..=x1, y0..=y1` finite (a NaN bound iterates zero times in JavaScript,
/// and clamped bounds never leave the grid), so every loop here walks
/// integer-valued bounds exactly like the reference's `for` loops.
///
/// # Safety
/// `top_at` addresses at least `nx * ny` staged signed bytes inside `mem`.
#[allow(clippy::too_many_arguments)]
unsafe fn trace_voxel_rows(
    m: &impl Hypot,
    mem: Mem,
    top_at: usize,
    nx: f64,
    plane: f64,
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    r: f64,
    x0: i64,
    x1: i64,
    y0: i64,
    y1: i64,
) -> Option<Hit> {
    let dx = bx - ax;
    let dy = by - ay;
    let flat_x = abs(dx) < 1e-12;
    let flat_y = abs(dy) < 1e-12;
    let clip = fmax(fmax(fmax(fmax(abs(ax), abs(ay)), abs(bx)), abs(by)), abs(r)) < 1_099_511_627_776.0;
    let mut best: Option<Hit> = None;
    for yi in y0..=y1 {
        let y = yi as f64;
        let mut enter = 0.0;
        let mut exit = 1.0;
        let mut normal = 0.0;
        if flat_y {
            if ay < y - r || ay > y + 1.0 + r {
                continue;
            }
        } else {
            enter = (y - r - ay) / dy;
            exit = (y + 1.0 + r - ay) / dy;
            normal = -1.0;
            if enter > exit {
                core::mem::swap(&mut enter, &mut exit);
                normal = 1.0;
            }
        }
        if enter > 1.0 || exit < 0.0 || enter > exit || best.map_or(false, |b| fmax(0.0, enter) >= b.t) {
            continue;
        }
        let mut left = x0 as f64;
        let mut right = x1 as f64;
        if clip {
            let at = ax + dx * fmax(0.0, enter);
            let bt = ax + dx * fmin(1.0, exit);
            left = fmax(left, floor(fmin(at, bt) - r) - 1.0);
            right = fmin(right, floor(fmax(at, bt) + r) + 1.0);
        }
        // `left` and `right` stay integer-valued: they start at the clamped
        // floor bounds and only move by `floor(…) ± 1`.
        for xi in left as i64..=right as i64 {
            let x = xi as f64;
            let z = mem.i8(top_at + (x + y * nx) as usize) as f64;
            if z < 0.0 {
                continue;
            }
            let mut lo = 0.0;
            let mut hi = 1.0;
            let mut nxn = 0.0;
            let mut nyn = 0.0;
            if flat_x {
                if ax < x - r || ax > x + 1.0 + r {
                    continue;
                }
            } else {
                let mut a = (x - r - ax) / dx;
                let mut b = (x + 1.0 + r - ax) / dx;
                let mut n = -1.0;
                if a > b {
                    core::mem::swap(&mut a, &mut b);
                    n = 1.0;
                }
                if a > lo {
                    lo = a;
                    nxn = n;
                }
                hi = fmin(hi, b);
            }
            if enter > lo {
                lo = enter;
                nxn = 0.0;
                nyn = normal;
            }
            hi = fmin(hi, exit);
            if lo > hi || hi < 0.0 || lo > 1.0 {
                continue;
            }
            let t = fmax(0.0, lo);
            if best.map_or(false, |b| !(t < b.t)) {
                continue;
            }
            let (nxn, nyn) = if nxn == 0.0 && nyn == 0.0 {
                let d = or(m.hypot(dx, dy), 1.0);
                (-dx / d, -dy / d)
            } else {
                (nxn, nyn)
            };
            best = Some(Hit { t, exit: fmin(1.0, hi), nx: nxn, ny: nyn, i: x + y * nx + z * plane, x, y, z });
        }
    }
    best
}

/// `traceHullWide(s, p, ex, ey, t0, t1)`'s full body over the hull grid the
/// bridge staged at `top_at` (the `Int8Array` `v.top`; grids that are not
/// `Int8Array` of at least `nx * ny` never reach this export — the bridge
/// runs the JavaScript reference for them, error included). `ppx`/`ppy` are
/// the resolved `s.px ?? s.x` / `s.py ?? s.y` and `p_r` the resolved
/// `p.r || 0`. Writes `[t, exit, nx, ny, i, x, y, z]` with the face normal
/// already rotated into world space and returns `1` on a hit, `0` where the
/// reference returns `null`.
///
/// # Safety
/// `top_at` addresses at least `nx * ny` staged signed bytes and `out` eight
/// Float64 slots, all inside the whole live memory `mem`.
#[allow(clippy::too_many_arguments)]
pub unsafe fn hulltrace(
    m: &impl Trig,
    mem: Mem,
    top_at: usize,
    nx: f64,
    ny: f64,
    plane: f64,
    cs: f64,
    ppx: f64,
    ppy: f64,
    s_x: f64,
    s_y: f64,
    p_x: f64,
    p_y: f64,
    ex: f64,
    ey: f64,
    p_r: f64,
    angle: f64,
    t0: f64,
    t1: f64,
    out: usize,
) -> i32 {
    let ca = m.cos(angle);
    let sa = m.sin(angle);
    let px = ppx + (s_x - ppx) * t0;
    let py = ppy + (s_y - ppy) * t0;
    let qx = ppx + (s_x - ppx) * t1;
    let qy = ppy + (s_y - ppy) * t1;
    let ax = ((p_x - px) * ca + (p_y - py) * sa) / cs + nx / 2.0;
    let ay = (-(p_x - px) * sa + (p_y - py) * ca) / cs + ny / 2.0;
    let bx = ((ex - qx) * ca + (ey - qy) * sa) / cs + nx / 2.0;
    let by = (-(ex - qx) * sa + (ey - qy) * ca) / cs + ny / 2.0;
    let r = p_r / cs;
    if fmax(ax, bx) + r < 0.0 || fmin(ax, bx) - r > nx || fmax(ay, by) + r < 0.0 || fmin(ay, by) - r > ny {
        return 0;
    }
    let x0 = fmax(0.0, fmin(nx - 1.0, floor(fmin(ax, bx) - r)));
    let x1 = fmax(0.0, fmin(nx - 1.0, floor(fmax(ax, bx) + r)));
    let y0 = fmax(0.0, fmin(ny - 1.0, floor(fmin(ay, by) - r)));
    let y1 = fmax(0.0, fmin(ny - 1.0, floor(fmax(ay, by) + r)));
    if !(x0.is_finite() && x1.is_finite() && y0.is_finite() && y1.is_finite()) {
        // JavaScript's `for (let y = NaN; y <= NaN; …)` runs zero times and
        // `(NaN + 1) * (NaN + 1) < 64` is false, so a NaN bound answers
        // `null` on either pass.
        return 0;
    }
    let (x0i, x1i, y0i, y1i) = (x0 as i64, x1 as i64, y0 as i64, y1 as i64);
    let mut best: Option<Hit> = None;
    if (x1 - x0 + 1.0) * (y1 - y0 + 1.0) < 64.0 {
        for yi in y0i..=y1i {
            let y = yi as f64;
            for xi in x0i..=x1i {
                let x = xi as f64;
                let z = mem.i8(top_at + (x + y * nx) as usize) as f64;
                if z < 0.0 {
                    continue;
                }
                if let Some((t, exit, nxn, nyn)) = slab_trace(m, ax, ay, bx, by, x - r, y - r, x + 1.0 + r, y + 1.0 + r)
                {
                    if best.map_or(true, |b| t < b.t) {
                        best = Some(Hit { t, exit, nx: nxn, ny: nyn, i: x + y * nx + z * plane, x, y, z });
                    }
                }
            }
        }
    } else {
        best = trace_voxel_rows(m, mem, top_at, nx, plane, ax, ay, bx, by, r, x0i, x1i, y0i, y1i);
    }
    let hit = match best {
        Some(h) => h,
        None => return 0,
    };
    // `best.nx = nx*ca - ny*sa; best.ny = nx*sa + ny*ca;` — both from the
    // original local normal, exactly as the reference reads them.
    let nx_world = hit.nx * ca - hit.ny * sa;
    let ny_world = hit.nx * sa + hit.ny * ca;
    mem.set_f64(out, hit.t);
    mem.set_f64(out + 8, hit.exit);
    mem.set_f64(out + 16, nx_world);
    mem.set_f64(out + 24, ny_world);
    mem.set_f64(out + 32, hit.i);
    mem.set_f64(out + 40, hit.x);
    mem.set_f64(out + 48, hit.y);
    mem.set_f64(out + 56, hit.z);
    1
}

/// The front half of `integrateThrusters` — the velocity demand and its
/// acceleration clamp, the heading rule (`Number.isFinite(facing)` first),
/// the pacing-or-proportional turn law and the world→body force projection —
/// returning `[fx, fy, torque]` for the drive solve the bridge performs next.
///
/// `control` is the host's resolved `battlePacing && profiles[type].hull >=
/// 1.8 && Pacing.angularControl(...)` outcome, with its `omega`/`damping`.
/// The refined-flight branch is *not* ported: the bridge runs the JavaScript
/// reference whenever `refinedFlight` is on (its torque controller lives in
/// the presentation module and default battles never enable it).
#[allow(clippy::too_many_arguments)]
#[must_use]
pub fn thrust_pre(
    m: &impl Trig,
    s_vx: f64,
    s_vy: f64,
    angle: f64,
    vel_vx: f64,
    vel_vy: f64,
    dt: f64,
    acceleration: f64,
    turn: f64,
    mass: f64,
    inertia: f64,
    drive_omega: f64,
    agile: bool,
    facing: f64,
    facing_finite: bool,
    control: bool,
    control_omega: f64,
    control_damping: f64,
) -> [f64; 3] {
    let mut ax = (vel_vx - s_vx) / dt;
    let mut ay = (vel_vy - s_vy) / dt;
    let length = m.hypot(ax, ay);
    if length > acceleration {
        ax *= acceleration / length;
        ay *= acceleration / length;
    }
    let heading = if facing_finite {
        facing
    } else if m.hypot(vel_vx, vel_vy) > 0.3 {
        m.atan2(vel_vy, vel_vx)
    } else {
        angle
    };
    let wanted_omega = if control {
        control_omega
    } else {
        fmax(-turn, fmin(turn, angdiff(m, heading, angle) * if agile { 5.0 } else { 3.0 }))
    };
    let damping = if control { control_damping } else { 4.0 };
    let torque = (wanted_omega - drive_omega) * damping * inertia;
    let ca = m.cos(angle);
    let sa = m.sin(angle);
    [(ax * ca + ay * sa) * mass, (-ax * sa + ay * ca) * mass, torque]
}

/// The back half of `integrateThrusters`: world force integration, drive
/// spin, engine spin damping, heading-followless angle advance, the `omega`
/// book-keeping and the centre-of-mass origin-correction delta the bridge
/// feeds to `moveSafe`. Returns
/// `[vx, vy, driveOmega, impactSpin, angle, omega, moveX, moveY]`; the
/// `flame` write and the `catastropheEnabled || exoticsEnabled`
/// `omegaImpactSpin` write (`impactSpin || 0`) stay on the bridge, exactly
/// like the reference statements they mirror.
#[allow(clippy::too_many_arguments)]
#[must_use]
pub fn thrust_post(
    m: &impl Trig,
    vx: f64,
    vy: f64,
    angle: f64,
    force_x: f64,
    force_y: f64,
    force_torque: f64,
    mass: f64,
    inertia: f64,
    dt: f64,
    drive_omega: f64,
    impact_raw: f64,
    engine: f64,
    engine_one: bool,
    full_damping: f64,
    com_x: f64,
    com_y: f64,
) -> [f64; 8] {
    let ca = m.cos(angle);
    let sa = m.sin(angle);
    let vx = vx + (force_x * ca - force_y * sa) / mass * dt;
    let vy = vy + (force_x * sa + force_y * ca) / mass * dt;
    let drive_omega = drive_omega + force_torque / inertia * dt;
    let impact_spin = impact_raw * if engine_one { full_damping } else { m.exp((-dt * 0.8) * engine) };
    let angle_new = angle + (drive_omega + impact_spin) * dt;
    let omega = angdiff(m, angle_new, angle) / dt;
    let nc = m.cos(angle_new);
    let ns = m.sin(angle_new);
    let move_x = (ca - nc) * com_x - (sa - ns) * com_y;
    let move_y = (sa - ns) * com_x + (ca - nc) * com_y;
    [vx, vy, drive_omega, impact_spin, angle_new, omega, move_x, move_y]
}

/// The legacy inertial integration tail shared verbatim by `moveShip` and
/// `referenceIntegrate`: steering-velocity approach with the
/// `accel*(.18+.82*engine)*DT` clamp in `ax/al*max` order, the flame rule
/// (including the re-`hypot` of the *clamped* acceleration and the
/// `(max||1)` denominator), spin damping, and the broadside/velocity facing
/// turn — which, unlike the thruster path, tests `facing !== null` so a NaN
/// facing poisons the angle exactly as in the reference. Returns
/// `[vx, vy, flame, impactSpin, angle, omega]`; the caller performs the
/// `moveSafe(s, vx*DT, vy*DT)` and the `omegaImpactSpin` side write.
#[allow(clippy::too_many_arguments)]
#[must_use]
pub fn inertial(
    m: &impl Trig,
    vx: f64,
    vy: f64,
    angle: f64,
    ai_vx: f64,
    ai_vy: f64,
    accel: f64,
    engine: f64,
    turn: f64,
    dt: f64,
    full_damping: f64,
    impact_raw: f64,
    facing: f64,
    facing_null: bool,
    engine_one: bool,
) -> [f64; 6] {
    let mut ax = ai_vx - vx;
    let mut ay = ai_vy - vy;
    let al = m.hypot(ax, ay);
    let max = accel * (0.18 + 0.82 * engine) * dt;
    if al > max {
        ax = ax / al * max;
        ay = ay / al * max;
    }
    let vx = vx + ax;
    let vy = vy + ay;
    let numerator = if al <= max { al } else { m.hypot(ax, ay) };
    let flame = fmax(0.12, fmin(1.0, numerator / or(max, 1.0)));
    let old_angle = angle;
    let sp = m.hypot(vx, vy);
    let impact_spin = impact_raw * if engine_one { full_damping } else { m.exp((-dt * 0.8) * engine) };
    let mut angle = angle + impact_spin * dt;
    // `-flightTurn(s)*(.35+.65*engine)*DT` and its positive twin are exact
    // sign mirrors in IEEE, so one magnitude serves both clamp bounds.
    let limit = turn * (0.35 + 0.65 * engine) * dt;
    if !facing_null {
        angle += fmax(-limit, fmin(limit, angdiff(m, facing, angle)));
    } else if sp > 0.3 {
        angle += fmax(-limit, fmin(limit, angdiff(m, m.atan2(vy, vx), angle)));
    }
    let omega = angdiff(m, angle, old_angle) / dt;
    [vx, vy, flame, impact_spin, angle, omega]
}
