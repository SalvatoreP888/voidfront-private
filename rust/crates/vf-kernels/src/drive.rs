//! Component-drive kernels ported from `modular/js/10-component-core.js`.
//!
//! Four deterministic routines move here:
//!
//! * [`part_health`]  — `health(model, volume)`: per-part surviving hit points.
//! * [`part_outputs`] — `outputs(bp, healths)`: the fifteen doctrine scalars.
//! * [`drive_build`]  — `propulsion(model, healths, options)`: actuator axes,
//!   the force scales and the ridge-regularised 3×3 least-squares inverse.
//! * [`drive_solve`]  — `solvePropulsion(drive, x, y, torque, power)`: the
//!   bounded allocation run once per component ship per fixed 1/60 tick.
//!
//! Every expression mirrors the shipped JavaScript operand for operand, in the
//! same accumulation order, with the same JavaScript `Math.max`/`Math.min`
//! rules (`Math.max(a, Math.min(b, v))` — NaN propagates, so a NaN throttle
//! request produces the same NaN residual in both engines). `crate::js`
//! provides those rules; nothing here reassociates or contracts arithmetic.
//!
//! Packed input layouts are documented at each function; the host bridge owns
//! them, and the boundary crate bounds-checks every region. Blueprints, the
//! part catalog and `size()` stay in JavaScript because they are strings,
//! objects and lookups — the kernel receives the numeric facts the reference
//! reads out of them, so there is no catalog copy that could drift.

use crate::js::{fmax, fmin, sqrt};

/// One packed drive part: `x, y, width, height, rotation, kind, health`.
/// `width`/`height` are the reference's `size(part)` result (rotation swap
/// already applied by the bridge, which calls the very same function).
/// `kind`: 1 = thruster, 2 = maneuver jet, anything else is skipped exactly
/// where the reference's `['thruster','maneuver'].includes(p.kind)` is false.
/// `health` is the raw `healths[i]` value (or NaN when the reference reads
/// `undefined`), so the `>= .25` rule runs identically inside the kernel.
pub const DRIVE_PART_SLOTS: usize = 7;

/// One packed drive axis for the solve loop: `a, b, c, positive`.
pub const DRIVE_AXIS_STRIDE: usize = 4;

/// One mirror axis in the order the reference's axis object carries them:
/// `part, x, y, torque, a, b, c, positive`. The reference's `add()` pushes
/// `{part:i, x:fx, y:fy, ...}` — the `x`/`y` fields hold the *force*
/// components, not the mounting position — so the mirror stores `fx`/`fy`
/// here and the bridge reproduces the same quirk, field for field.
pub const DRIVE_MIRROR_STRIDE: usize = 8;

/// Drive-solve block header, then `n * DRIVE_AXIS_STRIDE` axis slots, then
/// `n` throttle slots, then the four result slots. The bridge fills the header
/// and axes, the kernel owns the throttle and result regions.
pub const DRIVE_BLOCK_HEADER: usize = 8; // forceScale, torqueScale, inverse[6]
/// Result slots at the end of the drive-solve block: `x, y, torque, effort`.
pub const DRIVE_BLOCK_RESULT: usize = 4; // x, y, torque, effort

/// Per-part inputs: `generation, power, health, kind, weapon`.
/// `kind` folds the reference's exclusive name tests:
/// 1 = thruster *with* `rotation === 0`, 2 = maneuver, 3 = shield, 4 = bridge,
/// 5 = reactor, 6 = hangar, 7 = ammo, 8 = warp, 9 = sensor, 10 = crew,
/// 11 = battery, 12 = cooler, 13 = repair. `weapon` is 1 when
/// `weapons[p.kind]` exists. Values are exclusive because a part has one kind.
pub const OUTPUT_PART_SLOTS: usize = 5;

/// Output slots of [`part_outputs`], in this fixed order (the JavaScript
/// object's field order is irrelevant; the bridge maps by name).
pub const OUTPUT_COUNT: usize = 17;
#[allow(missing_docs)]
pub mod output_slot {
    pub const GENERATION: usize = 0;
    pub const DEMAND: usize = 1;
    pub const POWER: usize = 2;
    pub const THRUST: usize = 3;
    pub const TURN: usize = 4;
    pub const SHIELD: usize = 5;
    pub const BRIDGE: usize = 6;
    pub const CORE: usize = 7;
    pub const HANGAR: usize = 8;
    pub const AMMO: usize = 9;
    pub const WARP: usize = 10;
    pub const SENSOR: usize = 11;
    pub const CREW: usize = 12;
    pub const BATTERY: usize = 13;
    pub const COOLING: usize = 14;
    pub const WEAPONS_ALIVE: usize = 15;
    pub const REPAIR: usize = 16;
}

/// `health(model, volume)`: per-part surviving fraction, in part order.
///
/// Mirrors the reference loop exactly: for every column `p`, for every layer
/// `z`, add the part's catalog hit points to its capacity (inside the layer
/// loop, as written), and add the volume cell's hp when `mat[i]` is truthy.
/// Reads beyond the end of `mat` are falsy there; reads beyond the end of `hp`
/// are `undefined`, which turns the sum into NaN, so the out-of-range cases
/// are reproduced rather than assumed impossible.
pub fn part_health(
    cells: &[i32],
    nz: usize,
    plane: usize,
    hp_of_part: &[f64],
    mat: &[u8],
    hp: &[u8],
    sums: &mut [f64],
    capacity: &mut [f64],
) {
    let parts = sums.len();
    debug_assert_eq!(parts, capacity.len());
    for value in sums.iter_mut() {
        *value = 0.0;
    }
    for value in capacity.iter_mut() {
        *value = 0.0;
    }
    for p in 0..cells.len() {
        let k = cells[p];
        if k < 0 {
            continue;
        }
        let k = k as usize;
        for z in 0..nz {
            let i = p + z * plane;
            capacity[k] += hp_of_part[k];
            if i < mat.len() && mat[i] != 0 {
                // `undefined` hp (out of range) poisons the sum with NaN, as
                // `sums[k] += undefined` does in JavaScript.
                sums[k] += if i < hp.len() { hp[i] as f64 } else { f64::NAN };
            }
        }
    }
    for k in 0..parts {
        let c = capacity[k];
        // `capacity[i] ? clamp(value / capacity[i], 0, 1) : 0` — in JavaScript
        // both `0` and NaN are falsy, so a NaN capacity yields exactly 0.
        sums[k] = if c == 0.0 || c.is_nan() {
            0.0
        } else {
            fmax(0.0, fmin(1.0, sums[k] / c))
        };
    }
}

/// `outputs(bp, healths)`: doctrine scalars for a blueprint at the given
/// healths (already the raw values; the `.25` gate runs here).
pub fn part_outputs(parts: &[f64], count: usize, out: &mut [f64]) {
    let (mut generation, mut demand) = (0.0f64, 0.0f64);
    let (mut thrust, mut turn) = (0.0f64, 0.0f64);
    let (mut shield, mut bridge, mut core) = (0.0f64, 0.0f64, 0.0f64);
    let (mut hangar, mut ammo, mut warp, mut sensor) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    let (mut crew, mut battery, mut cooling, mut repair) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    let mut weapons_alive = 0.0f64;
    for i in 0..count {
        let base = i * OUTPUT_PART_SLOTS;
        let raw = parts[base + 2];
        // `healths[i] >= .25 ? healths[i] : 0` — a NaN or negative health is 0.
        let h = if raw >= 0.25 { raw } else { 0.0 };
        generation += parts[base] * h;
        demand += parts[base + 1] * h;
        match parts[base + 3] as i32 {
            1 => thrust += h,
            2 => turn += h,
            3 => shield += h,
            4 => bridge += h,
            5 => core += h,
            6 => hangar += h,
            7 => ammo += h,
            8 => warp += h,
            9 => sensor += h,
            10 => crew += h * 12.0,
            11 => battery += h * 120.0,
            12 => cooling += h,
            13 => repair += h,
            _ => {}
        }
        if parts[base + 4] != 0.0 {
            weapons_alive += h;
        }
    }
    out[output_slot::GENERATION] = generation;
    out[output_slot::DEMAND] = demand;
    out[output_slot::POWER] = fmax(0.0, fmin(1.0, generation / fmax(1.0, demand)));
    out[output_slot::THRUST] = thrust;
    out[output_slot::TURN] = turn;
    out[output_slot::SHIELD] = shield;
    out[output_slot::BRIDGE] = bridge;
    out[output_slot::CORE] = core;
    out[output_slot::HANGAR] = hangar;
    out[output_slot::AMMO] = ammo;
    out[output_slot::WARP] = warp;
    out[output_slot::SENSOR] = sensor;
    out[output_slot::CREW] = crew;
    out[output_slot::BATTERY] = battery;
    out[output_slot::COOLING] = cooling;
    out[output_slot::WEAPONS_ALIVE] = weapons_alive;
    out[output_slot::REPAIR] = repair;
}

/// `[1,0,-1,0][rotation]` with JavaScript array-index semantics: only the
/// exact integer keys 0..3 (and `-0`, which stringifies to `"0"`) carry a
/// value; every other number — fractional, negative, infinite, NaN — reads
/// `undefined`, and `undefined * x` is NaN, which then rides through the same
/// arithmetic the JavaScript path performs.
fn axis_x(rotation: f64) -> f64 {
    if rotation == 0.0 {
        1.0
    } else if rotation == 1.0 {
        0.0
    } else if rotation == 2.0 {
        -1.0
    } else if rotation == 3.0 {
        0.0
    } else {
        f64::NAN
    }
}

/// `[0,1,0,-1][rotation]`; see [`axis_x`].
fn axis_y(rotation: f64) -> f64 {
    if rotation == 0.0 {
        0.0
    } else if rotation == 1.0 {
        1.0
    } else if rotation == 2.0 {
        0.0
    } else if rotation == 3.0 {
        -1.0
    } else {
        f64::NAN
    }
}

/// `propulsion(model, healths, options)`.
///
/// The bridge resolves the reference's `options.cx ?? geometry.cx` (passing
/// the final value) and supplies the pristine blueprint's `normal.thrust` and
/// `normal.turn` (from [`part_outputs`] with all-one healths, which the host
/// caches exactly where the reference caches `outputs(bp)`). `mirror` must
/// hold `2 * count * DRIVE_MIRROR_STRIDE` slots (each maneuver jet contributes
/// two axes) and `packed` `2 * count * DRIVE_AXIS_STRIDE`; `tail` receives
/// `[axisCount, forceScale, torqueScale, inverse0..=5]`. Returns the axis
/// count.
#[allow(clippy::too_many_arguments)]
pub fn drive_build(
    parts: &[f64],
    count: usize,
    nx: f64,
    ny: f64,
    cs: f64,
    mass: f64,
    acceleration: f64,
    turn: f64,
    geom_mass: f64,
    geom_polar: f64,
    cx: f64,
    cy: f64,
    normal_thrust: f64,
    normal_turn: f64,
    mirror: &mut [f64],
    packed: &mut [f64],
    tail: &mut [f64],
) -> usize {
    // forceScale = Math.max(.001, mass * acceleration)
    let force_scale = fmax(0.001, mass * acceleration);
    // inertia = geometry.polar * mass / geometry.mass
    let inertia = geom_polar * mass / geom_mass;
    let torque_scale = fmax(0.001, inertia * turn * 4.0);
    let main_force = force_scale / fmax(1.0, normal_thrust);
    let jet_force = fmax(
        force_scale * 0.8,
        torque_scale / fmax(cs, sqrt(geom_polar / geom_mass)),
    ) / fmax(1.0, normal_turn);

    let mut axes = 0usize;
    for i in 0..count {
        let base = i * DRIVE_PART_SLOTS;
        let raw = parts[base + 6];
        let h = if raw >= 0.25 { raw } else { 0.0 };
        // `if (!h || !['thruster','maneuver'].includes(p.kind)) continue` —
        // JavaScript `!h` rejects 0, -0 and NaN but keeps negative healths.
        if h == 0.0 || h.is_nan() {
            continue;
        }
        let kind = parts[base + 5] as i32;
        let x = (parts[base] + parts[base + 2] / 2.0 - nx / 2.0) * cs;
        let y = (parts[base + 1] + parts[base + 3] / 2.0 - ny / 2.0) * cs;
        if kind == 1 {
            let rotation = parts[base + 4];
            let fx = axis_x(rotation) * main_force * h;
            let fy = axis_y(rotation) * main_force * h;
            let torque = (x - cx) * fy - (y - cy) * fx;
            write_axis(
                mirror, packed, axes, i as f64, fx, fy, torque, force_scale,
                torque_scale, 1.0,
            );
            axes += 1;
        } else if kind == 2 {
            for component in 0..2 {
                let fx = if component == 0 { jet_force * h } else { 0.0 };
                let fy = if component == 0 { 0.0 } else { jet_force * h };
                let torque = (x - cx) * fy - (y - cy) * fx;
                write_axis(
                    mirror, packed, axes, i as f64, fx, fy, torque, force_scale,
                    torque_scale, 0.0,
                );
                axes += 1;
            }
        }
    }

    let (mut aa, mut ab, mut ac) = (0.0f64, 0.0f64, 0.0f64);
    let (mut bb, mut bc, mut cc) = (0.0f64, 0.0f64, 0.0f64);
    for q in 0..axes {
        let a = packed[q * DRIVE_AXIS_STRIDE];
        let b = packed[q * DRIVE_AXIS_STRIDE + 1];
        let c = packed[q * DRIVE_AXIS_STRIDE + 2];
        aa += a * a;
        ab += a * b;
        ac += a * c;
        bb += b * b;
        bc += b * c;
        cc += c * c;
    }
    let ridge = fmax(fmax(1.0, aa), fmax(bb, cc)) * 1e-9;
    aa += ridge;
    bb += ridge;
    cc += ridge;
    let a11 = bb * cc - bc * bc;
    let a12 = ac * bc - ab * cc;
    let a13 = ab * bc - ac * bb;
    let a22 = aa * cc - ac * ac;
    let a23 = ab * ac - aa * bc;
    let a33 = aa * bb - ab * ab;
    let det = aa * a11 + ab * a12 + ac * a13;
    tail[0] = axes as f64;
    tail[1] = force_scale;
    tail[2] = torque_scale;
    tail[3] = a11 / det;
    tail[4] = a12 / det;
    tail[5] = a13 / det;
    tail[6] = a22 / det;
    tail[7] = a23 / det;
    tail[8] = a33 / det;
    axes
}

#[allow(clippy::too_many_arguments)]
#[inline(always)]
fn write_axis(
    mirror: &mut [f64],
    packed: &mut [f64],
    axes: usize,
    part: f64,
    fx: f64,
    fy: f64,
    torque: f64,
    force_scale: f64,
    torque_scale: f64,
    positive: f64,
) {
    let (a, b, c) = (fx / force_scale, fy / force_scale, torque / torque_scale);
    let m = axes * DRIVE_MIRROR_STRIDE;
    mirror[m] = part;
    // The reference's object is `{part:i, x:fx, y:fy, torque, ...}` — its x/y
    // fields carry the force components, so the mirror stores them as-is.
    mirror[m + 1] = fx;
    mirror[m + 2] = fy;
    mirror[m + 3] = torque;
    mirror[m + 4] = a;
    mirror[m + 5] = b;
    mirror[m + 6] = c;
    mirror[m + 7] = positive;
    let p = axes * DRIVE_AXIS_STRIDE;
    packed[p] = a;
    packed[p + 1] = b;
    packed[p + 2] = c;
    packed[p + 3] = positive;
}

/// `solvePropulsion`: four relaxation passes of the bounded least-squares
/// allocation, run over the drive block the bridge prepared
/// (`[forceScale, torqueScale, inverse0..=5]`, then the packed axes, then the
/// throttle region and the four result slots the kernel writes). Mirrors the
/// reference statement for statement, including the `Math.max`/`Math.min`
/// clamp rules and the effort fold.
pub fn drive_solve(block: &mut [f64], n: usize, x: f64, y: f64, torque: f64, power: f64) {
    let force_scale = block[0];
    let torque_scale = block[1];
    let g = [
        block[2], block[3], block[4], block[5], block[6], block[7],
    ];
    let axes_at = DRIVE_BLOCK_HEADER;
    let u_at = axes_at + n * DRIVE_AXIS_STRIDE;
    let out_at = u_at + n;
    for i in 0..n {
        block[u_at + i] = 0.0; // `u.fill(0)`
    }
    // The reference divides both force components by `forceScale` (`dy=y/drive.forceScale`)
    // and only the torque by `torqueScale` — mirrored exactly, not "fixed".
    let dx = x / force_scale;
    let dy = y / force_scale;
    let dt = torque / torque_scale;
    let (mut fx, mut fy, mut ft) = (0.0f64, 0.0f64, 0.0f64);
    for _pass in 0..4 {
        let rx = dx - fx;
        let ry = dy - fy;
        let rt = dt - ft;
        let vx = g[0] * rx + g[1] * ry + g[2] * rt;
        let vy = g[1] * rx + g[3] * ry + g[4] * rt;
        let vt = g[2] * rx + g[4] * ry + g[5] * rt;
        fx = 0.0;
        fy = 0.0;
        ft = 0.0;
        for i in 0..n {
            let at = axes_at + i * DRIVE_AXIS_STRIDE;
            let (a, b, c) = (block[at], block[at + 1], block[at + 2]);
            let positive = block[at + 3] != 0.0;
            // `u[i] = clamp(u[i] + q.a*vx + q.b*vy + q.c*vt, q.positive ? 0 : -power, power)`
            let v = block[u_at + i] + a * vx + b * vy + c * vt;
            let clamped = fmax(if positive { 0.0 } else { -power }, fmin(power, v));
            block[u_at + i] = clamped;
            fx += a * clamped;
            fy += b * clamped;
            ft += c * clamped;
        }
    }
    block[out_at] = fx * force_scale;
    block[out_at + 1] = fy * force_scale;
    block[out_at + 2] = ft * torque_scale;
    let mut effort = 0.0f64;
    for i in 0..n {
        effort = fmax(effort, block[u_at + i].abs());
    }
    block[out_at + 3] = effort;
}

/// `massGeometry(model)` inner sums over the built volume. `out` receives
/// `[mass, cx, cy, polar]` with the centre-of-mass correction applied exactly
/// as the reference computes it (`polar - mass * (cx*cx + cy*cy)`).
pub fn mass_geometry(mat: &[u8], density: &[f64], nx: usize, ny: usize, plane: usize, cs: f64, out: &mut [f64]) {
    let (mut mass, mut sx, mut sy, mut polar) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    let cs2 = cs * cs / 6.0;
    for i in 0..mat.len() {
        if mat[i] == 0 {
            continue;
        }
        let p = i % plane;
        let x = ((p % nx) as f64 + 0.5 - (nx as f64) / 2.0) * cs;
        let y = ((p / nx) as f64 + 0.5 - (ny as f64) / 2.0) * cs;
        let m = density[i];
        mass += m;
        sx += x * m;
        sy += y * m;
        polar += (x * x + y * y + cs2) * m;
    }
    let cx = sx / mass;
    let cy = sy / mass;
    out[0] = mass;
    out[1] = cx;
    out[2] = cy;
    out[3] = polar - mass * (cx * cx + cy * cy);
}
