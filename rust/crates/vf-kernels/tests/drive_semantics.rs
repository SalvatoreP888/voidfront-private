//! Host-side transcriptions of the JavaScript references for the component
//! drive kernels, used to pin the Rust ports in `vf_kernels::drive` before a
//! WebAssembly artifact is built from them.
//!
//! The references are `health`, `outputs`, `propulsion`, `solvePropulsion` and
//! `massGeometry` in `modular/js/10-component-core.js`, transcribed statement
//! for statement here (including the quirks: axis objects carrying `x:fx,
//! y:fy`, `dy` divided by `forceScale`, `!h` skipping only 0/-0/NaN). The
//! bit-exact gate against the *shipped* code lives in
//! `tools/regress_rust_drive_kernels.mjs`; this file exists so `cargo test` —
//! which runs before every artifact build — fails on an obvious drift without
//! needing Node.

use vf_kernels::drive::{
    drive_build, drive_solve, mass_geometry, part_health, part_outputs, output_slot,
    DRIVE_AXIS_STRIDE, DRIVE_BLOCK_HEADER, DRIVE_MIRROR_STRIDE, DRIVE_PART_SLOTS, OUTPUT_COUNT,
    OUTPUT_PART_SLOTS,
};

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

/// `(v,a,b)=>Math.max(a,Math.min(b,v))`.
fn clamp(v: f64, a: f64, b: f64) -> f64 {
    js_max(a, js_min(b, v))
}

/// `health(model, volume)` from `10-component-core.js`.
fn reference_health(
    cells: &[i32],
    nz: usize,
    plane: usize,
    hp_of_part: &[f64],
    mat: &[u8],
    hp: &[u8],
) -> Vec<f64> {
    let mut sums = vec![0.0f64; hp_of_part.len()];
    let mut capacity = vec![0.0f64; hp_of_part.len()];
    for p in 0..cells.len() {
        let k = cells[p];
        if k < 0 {
            continue;
        }
        let k = k as usize;
        for z in 0..nz {
            let i = p + z * plane;
            capacity[k] += hp_of_part[k];
            // `if (volume.mat[i]) sums[k] += volume.hp[i];` — an out-of-range
            // mat read is undefined (falsy), an out-of-range hp read poisons
            // the sum with NaN.
            let truthy = i < mat.len() && mat[i] != 0;
            if truthy {
                sums[k] += if i < hp.len() { hp[i] as f64 } else { f64::NAN };
            }
        }
    }
    (0..sums.len())
        .map(|i| {
            if capacity[i] == 0.0 || capacity[i].is_nan() {
                0.0
            } else {
                clamp(sums[i] / capacity[i], 0.0, 1.0)
            }
        })
        .collect()
}

/// One part as the outputs reference reads it: catalog generation/power,
/// health gate, the exclusive kind the sums key on, and the weapon flag.
#[derive(Clone, Copy)]
struct OutPart {
    generation: f64,
    power: f64,
    kind: i32, // matches drive::OUTPUT_PART_SLOTS kind codes
    weapon: bool,
}

/// `outputs(bp, healths)` from `10-component-core.js`.
fn reference_outputs(parts: &[OutPart], healths: &[f64]) -> [f64; OUTPUT_COUNT] {
    let (mut generation, mut demand) = (0.0f64, 0.0f64);
    let (mut thrust, mut turn) = (0.0f64, 0.0f64);
    let (mut shield, mut bridge, mut core) = (0.0f64, 0.0f64, 0.0f64);
    let (mut hangar, mut ammo, mut warp, mut sensor) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    let (mut crew, mut battery, mut cooling, mut repair) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    let mut weapons_alive = 0.0f64;
    for (i, c) in parts.iter().enumerate() {
        let raw = healths[i];
        let h = if raw >= 0.25 { raw } else { 0.0 };
        generation += c.generation * h;
        demand += c.power * h;
        match c.kind {
            1 => thrust += h, // thruster && rotation === 0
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
        if c.weapon {
            weapons_alive += h;
        }
    }
    let mut out = [0.0f64; OUTPUT_COUNT];
    out[output_slot::GENERATION] = generation;
    out[output_slot::DEMAND] = demand;
    out[output_slot::POWER] = clamp(generation / js_max(1.0, demand), 0.0, 1.0);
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
    out
}

/// One blueprint part as the propulsion reference reads it.
#[derive(Clone, Copy)]
struct DrivePart {
    x: f64,
    y: f64,
    w: f64, // size(part).w (rotation swap applied)
    h: f64,
    rotation: f64,
    kind: &'static str,
}

/// Reference axis object: `{part, x:fx, y:fy, torque, a, b, c, positive}`.
#[derive(Clone, Copy)]
struct RefAxis {
    part: usize,
    x: f64, // = fx, per the reference's add()
    y: f64, // = fy
    torque: f64,
    a: f64,
    b: f64,
    c: f64,
    positive: bool,
}

/// Reference propulsion result (the fields the kernel and bridge share).
struct RefDrive {
    axes: Vec<RefAxis>,
    force_scale: f64,
    torque_scale: f64,
    inverse: [f64; 6],
    u: Vec<f64>,
}

/// `propulsion(model, healths, options)` — the numeric body only; `size()`
/// swaps and the catalog lookup are resolved by the caller, exactly as the
/// bridge resolves them.
fn reference_propulsion(
    parts: &[DrivePart],
    healths: &[f64],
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
) -> RefDrive {
    let force_scale = js_max(0.001, mass * acceleration);
    let inertia = geom_polar * mass / geom_mass;
    let torque_scale = js_max(0.001, inertia * turn * 4.0);
    let main_force = force_scale / js_max(1.0, normal_thrust);
    let jet_force = js_max(
        force_scale * 0.8,
        torque_scale / js_max(cs, (geom_polar / geom_mass).sqrt()),
    ) / js_max(1.0, normal_turn);
    let mut axes: Vec<RefAxis> = Vec::new();
    let add = |axes: &mut Vec<RefAxis>, i: usize, x: f64, y: f64, fx: f64, fy: f64, positive: bool| {
        let torque = (x - cx) * fy - (y - cy) * fx;
        axes.push(RefAxis {
            part: i,
            x: fx,
            y: fy,
            torque,
            a: fx / force_scale,
            b: fy / force_scale,
            c: torque / torque_scale,
            positive,
        });
    };
    for i in 0..parts.len() {
        let p = &parts[i];
        let raw = healths[i];
        let h = if raw >= 0.25 { raw } else { 0.0 };
        // `if (!h || !['thruster','maneuver'].includes(p.kind)) continue;`
        if h == 0.0 || h.is_nan() {
            continue;
        }
        if p.kind != "thruster" && p.kind != "maneuver" {
            continue;
        }
        let x = (p.x + p.w / 2.0 - nx / 2.0) * cs;
        let y = (p.y + p.h / 2.0 - ny / 2.0) * cs;
        if p.kind == "thruster" {
            let fx = axis_table(p.rotation, 0) * main_force * h;
            let fy = axis_table(p.rotation, 1) * main_force * h;
            add(&mut axes, i, x, y, fx, fy, true);
        } else {
            add(&mut axes, i, x, y, jet_force * h, 0.0, false);
            add(&mut axes, i, x, y, 0.0, jet_force * h, false);
        }
    }
    let (mut aa, mut ab, mut ac) = (0.0f64, 0.0f64, 0.0f64);
    let (mut bb, mut bc, mut cc) = (0.0f64, 0.0f64, 0.0f64);
    for q in &axes {
        aa += q.a * q.a;
        ab += q.a * q.b;
        ac += q.a * q.c;
        bb += q.b * q.b;
        bc += q.b * q.c;
        cc += q.c * q.c;
    }
    let ridge = js_max(js_max(1.0, aa), js_max(bb, cc)) * 1e-9;
    let aa = aa + ridge;
    let bb = bb + ridge;
    let cc = cc + ridge;
    let a = bb * cc - bc * bc;
    let b = ac * bc - ab * cc;
    let c = ab * bc - ac * bb;
    let d = aa * cc - ac * ac;
    let e = ab * ac - aa * bc;
    let f = aa * bb - ab * ab;
    let det = aa * a + ab * b + ac * c;
    RefDrive {
        axes,
        force_scale,
        torque_scale,
        inverse: [a / det, b / det, c / det, d / det, e / det, f / det],
        u: Vec::new(),
    }
}

/// `[1,0,-1,0][rotation]` / `[0,1,0,-1][rotation]` with JavaScript key rules.
fn axis_table(rotation: f64, which: usize) -> f64 {
    let table: [f64; 4] = if which == 0 { [1.0, 0.0, -1.0, 0.0] } else { [0.0, 1.0, 0.0, -1.0] };
    if rotation == 0.0 {
        table[0]
    } else if rotation == 1.0 {
        table[1]
    } else if rotation == 2.0 {
        table[2]
    } else if rotation == 3.0 {
        table[3]
    } else {
        f64::NAN // undefined key, times a number, is NaN
    }
}

/// `solvePropulsion(drive, x, y, torque, power)`; returns
/// `[x, y, torque, effort]` and leaves the throttles in `drive.u`.
fn reference_solve(drive: &mut RefDrive, x: f64, y: f64, torque: f64, power: f64) -> [f64; 4] {
    let g = drive.inverse;
    let mut u = vec![0.0f64; drive.axes.len()];
    let (mut fx, mut fy, mut ft) = (0.0f64, 0.0f64, 0.0f64);
    let dx = x / drive.force_scale;
    let dy = y / drive.force_scale; // as written in the reference
    let dt = torque / drive.torque_scale;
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
        for i in 0..drive.axes.len() {
            let q = &drive.axes[i];
            u[i] = clamp(
                u[i] + q.a * vx + q.b * vy + q.c * vt,
                if q.positive { 0.0 } else { -power },
                power,
            );
            fx += q.a * u[i];
            fy += q.b * u[i];
            ft += q.c * u[i];
        }
    }
    let mut effort = 0.0f64;
    for v in &u {
        effort = js_max(effort, v.abs());
    }
    drive.u = u;
    [
        fx * drive.force_scale,
        fy * drive.force_scale,
        ft * drive.torque_scale,
        effort,
    ]
}

/// Tiny deterministic xorshift so the fuzz corpus is reproducible.
struct Rng(u64);
impl Rng {
    fn next_u64(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        x
    }
    fn f64_in(&mut self, lo: f64, hi: f64) -> f64 {
        lo + (hi - lo) * ((self.next_u64() >> 11) as f64 / (1u64 << 53) as f64)
    }
    fn pick<'a, T>(&mut self, items: &'a [T]) -> &'a T {
        &items[(self.next_u64() % items.len() as u64) as usize]
    }
}

#[test]
fn health_matches_transcribed_reference() {
    let mut rng = Rng(0x9e37_79b9_7f4a_7c15);
    for case in 0..220 {
        let nx = 1 + (rng.next_u64() % 7) as usize;
        let ny = 1 + (rng.next_u64() % 7) as usize;
        let nz = 1 + (rng.next_u64() % 3) as usize;
        let plane = nx * ny;
        let parts = 1 + (rng.next_u64() % 6) as usize;
        let cells: Vec<i32> = (0..plane)
            .map(|_| {
                if case % 7 == 3 && rng.next_u64() % 4 == 0 {
                    -1
                } else {
                    (rng.next_u64() % parts as u64) as i32
                }
            })
            .collect();
        let hp_of_part: Vec<f64> = (0..parts)
            .map(|k| if case % 11 == 5 && k == 0 { 0.0 } else { 1.0 + (rng.next_u64() % 40) as f64 })
            .collect();
        // Sometimes truncate mat/hp to exercise the out-of-range rules.
        let full = plane * nz;
        let mat_len = if case % 5 == 2 { rng.next_u64() as usize % full } else { full };
        let hp_len = if case % 6 == 4 { rng.next_u64() as usize % (full + 1) } else { full };
        let mat: Vec<u8> = (0..mat_len)
            .map(|_| if rng.next_u64() % 3 == 0 { 0 } else { 1 + (rng.next_u64() % 8) as u8 })
            .collect();
        let hp: Vec<u8> = (0..hp_len).map(|_| (rng.next_u64() % 9) as u8).collect();

        let mut kernel = vec![0.0f64; parts];
        let mut capacity = vec![0.0f64; parts];
        part_health(&cells, nz, plane, &hp_of_part, &mat, &hp, &mut kernel, &mut capacity);
        let want = reference_health(&cells, nz, plane, &hp_of_part, &mat, &hp);
        for i in 0..parts {
            assert!(same(kernel[i], want[i]), "case {case} part {i}: {:?} vs {:?}", kernel[i], want[i]);
        }
    }
}

#[test]
fn outputs_match_transcribed_reference() {
    let kinds = [1i32, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 0];
    let hostile_healths = [f64::NAN, -0.0, -1.0, 0.249_999_999_999_999_97, 0.25, f64::INFINITY];
    let mut rng = Rng(0xdead_beef_c0de_1234);
    for case in 0..160 {
        let n = 1 + (rng.next_u64() % 12) as usize;
        let parts: Vec<OutPart> = (0..n)
            .map(|_| OutPart {
                generation: *rng.pick(&[0.0, 1.0, 2.5, 6.0]),
                power: *rng.pick(&[0.0, 0.5, 3.0, 12.0]),
                kind: *rng.pick(&kinds),
                weapon: rng.next_u64() % 3 == 0,
            })
            .collect();
        let healths: Vec<f64> = (0..n)
            .map(|_| {
                if case % 3 == 1 {
                    *rng.pick(&hostile_healths)
                } else {
                    rng.f64_in(0.0, 1.0)
                }
            })
            .collect();

        let mut packed = vec![0.0f64; n * OUTPUT_PART_SLOTS];
        for (i, p) in parts.iter().enumerate() {
            let b = i * OUTPUT_PART_SLOTS;
            packed[b] = p.generation;
            packed[b + 1] = p.power;
            packed[b + 2] = healths[i];
            packed[b + 3] = p.kind as f64;
            packed[b + 4] = if p.weapon { 1.0 } else { 0.0 };
        }
        let mut kernel = [0.0f64; OUTPUT_COUNT];
        part_outputs(&packed, n, &mut kernel);
        let want = reference_outputs(&parts, &healths);
        for i in 0..OUTPUT_COUNT {
            assert!(same(kernel[i], want[i]), "case {case} slot {i}: {:?} vs {:?}", kernel[i], want[i]);
        }
    }
}

/// Shared driver: builds the same hull both ways and compares the mirror, the
/// scales, the inverse and four solves' throttles and results, bit for bit.
fn check_build_and_solve(
    case: usize,
    parts: &[DrivePart],
    healths: &[f64],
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
    requests: &[(f64, f64, f64, f64)],
) {
    let count = parts.len();
    let mut packed = vec![0.0f64; count * DRIVE_PART_SLOTS];
    for (i, p) in parts.iter().enumerate() {
        let b = i * DRIVE_PART_SLOTS;
        packed[b] = p.x;
        packed[b + 1] = p.y;
        packed[b + 2] = p.w;
        packed[b + 3] = p.h;
        packed[b + 4] = p.rotation;
        packed[b + 5] = match p.kind {
            "thruster" => 1.0,
            "maneuver" => 2.0,
            _ => 0.0,
        };
        packed[b + 6] = healths[i];
    }
    let mut mirror = vec![f64::NAN; 2 * count * DRIVE_MIRROR_STRIDE];
    let mut axis_packed = vec![f64::NAN; 2 * count * DRIVE_AXIS_STRIDE];
    let mut tail = [f64::NAN; 9];
    let axes = drive_build(
        &packed, count, nx, ny, cs, mass, acceleration, turn, geom_mass, geom_polar, cx, cy,
        normal_thrust, normal_turn, &mut mirror, &mut axis_packed, &mut tail,
    );
    let mut want = reference_propulsion(
        parts, healths, nx, ny, cs, mass, acceleration, turn, geom_mass, geom_polar, cx, cy,
        normal_thrust, normal_turn,
    );
    assert_eq!(axes, want.axes.len(), "case {case} axis count");
    for (q, w) in want.axes.iter().enumerate() {
        let m = q * DRIVE_MIRROR_STRIDE;
        assert!(same(mirror[m], w.part as f64), "case {case} axis {q} part");
        assert!(same(mirror[m + 1], w.x), "case {case} axis {q} .x");
        assert!(same(mirror[m + 2], w.y), "case {case} axis {q} .y");
        assert!(same(mirror[m + 3], w.torque), "case {case} axis {q} torque");
        assert!(same(mirror[m + 4], w.a), "case {case} axis {q} a");
        assert!(same(mirror[m + 5], w.b), "case {case} axis {q} b");
        assert!(same(mirror[m + 6], w.c), "case {case} axis {q} c");
        assert_eq!(mirror[m + 7] != 0.0, w.positive, "case {case} axis {q} positive");
        let p = q * DRIVE_AXIS_STRIDE;
        assert!(same(axis_packed[p], w.a) && same(axis_packed[p + 1], w.b) && same(axis_packed[p + 2], w.c),
            "case {case} axis {q} packed a/b/c");
    }
    assert!(same(tail[1], want.force_scale), "case {case} forceScale");
    assert!(same(tail[2], want.torque_scale), "case {case} torqueScale");
    for j in 0..6 {
        assert!(same(tail[3 + j], want.inverse[j]), "case {case} inverse[{j}]: {:?} vs {:?}", tail[3 + j], want.inverse[j]);
    }

    // Solve through the packed block the bridge would build.
    let n = axes;
    let mut block = vec![0.0f64; DRIVE_BLOCK_HEADER + n * DRIVE_AXIS_STRIDE + n + 4];
    block[0] = tail[1];
    block[1] = tail[2];
    block[2..8].copy_from_slice(&tail[3..9]);
    block[DRIVE_BLOCK_HEADER..DRIVE_BLOCK_HEADER + n * DRIVE_AXIS_STRIDE]
        .copy_from_slice(&axis_packed[..n * DRIVE_AXIS_STRIDE]);
    for &(x, y, torque, power) in requests {
        drive_solve(&mut block, n, x, y, torque, power);
        let u_at = DRIVE_BLOCK_HEADER + n * DRIVE_AXIS_STRIDE;
        let got = [block[u_at + n], block[u_at + n + 1], block[u_at + n + 2], block[u_at + n + 3]];
        let want_out = reference_solve(&mut want, x, y, torque, power);
        for j in 0..4 {
            assert!(same(got[j], want_out[j]), "case {case} solve result {j}: {:?} vs {:?}", got[j], want_out[j]);
        }
        for i in 0..n {
            assert!(same(block[u_at + i], want.u[i]), "case {case} solve throttle {i}: {:?} vs {:?}", block[u_at + i], want.u[i]);
        }
    }
}

#[test]
fn drive_build_and_solve_match_the_thruster_fixtures() {
    // The regress_thrusters.cjs fixture hull: reactor + bridge + one engine +
    // two jets on a 12x12 grid (frame fillers are irrelevant to the kernel,
    // which only sees the drive parts through the bridge's packing).
    let core = [
        DrivePart { x: 5.0, y: 4.0, w: 1.0, h: 1.0, rotation: 0.0, kind: "reactor" },
        DrivePart { x: 8.0, y: 4.0, w: 1.0, h: 1.0, rotation: 0.0, kind: "bridge" },
    ];
    let engine = DrivePart { x: 1.0, y: 2.0, w: 3.0, h: 2.0, rotation: 0.0, kind: "thruster" };
    let jets = [
        DrivePart { x: 2.0, y: 1.0, w: 1.0, h: 1.0, rotation: 0.0, kind: "maneuver" },
        DrivePart { x: 2.0, y: 10.0, w: 1.0, h: 1.0, rotation: 2.0, kind: "maneuver" },
    ];
    let parts: Vec<DrivePart> = core.iter().chain([engine].iter()).chain(jets.iter()).copied().collect();
    let healthy: Vec<f64> = vec![1.0; parts.len()];
    let requests = [
        (1000.0, 0.0, 0.0, 1.0),
        (0.0, 500.0, 120.0, 1.0),
        (-300.0, -300.0, -90.0, 0.5),
        (1e9, -1e9, 1e7, 1.0),
        (0.0, 0.0, 0.0, 0.0),
    ];
    for rotation in 0..4 {
        let mut rot = parts.clone();
        rot[2].rotation = rotation as f64;
        check_build_and_solve(
            1000 + rotation, &rot, &healthy, 12.0, 12.0, 2.5,
            100.0, 10.0, 1.0, 240.0, 5000.0, 0.0, 0.0, 1.0, 2.0, &requests,
        );
    }
    // Destroyed engine cannot contribute (fixture: health index 2 = 0.1).
    let mut hurt = healthy.clone();
    hurt[2] = 0.1;
    check_build_and_solve(1100, &parts, &hurt, 12.0, 12.0, 2.5, 100.0, 10.0, 1.0, 240.0, 5000.0, 0.0, 0.0, 1.0, 2.0, &requests);
    // Damaged jets reduce achievable torque.
    let mut hurt_jets = healthy.clone();
    hurt_jets[3] = 0.3;
    hurt_jets[4] = 0.5;
    check_build_and_solve(1101, &parts, &hurt_jets, 12.0, 12.0, 2.5, 100.0, 10.0, 1.0, 240.0, 5000.0, 1.5, -0.5, 1.0, 2.0, &requests);
}

#[test]
fn drive_build_and_solve_match_under_fuzz() {
    let kinds = ["thruster", "maneuver", "reactor", "frame", "gun"];
    let hostile = [f64::NAN, -0.0, -1.0, 0.0, 0.25, 1.0, f64::INFINITY];
    let mut rng = Rng(0x0123_4567_89ab_cdef);
    for case in 0..240 {
        let n = 1 + (rng.next_u64() % 8) as usize;
        let parts: Vec<DrivePart> = (0..n)
            .map(|_| DrivePart {
                x: (rng.next_u64() % 14) as f64,
                y: (rng.next_u64() % 14) as f64,
                w: 1.0 + (rng.next_u64() % 3) as f64,
                h: 1.0 + (rng.next_u64() % 3) as f64,
                rotation: if case % 9 == 4 {
                    *rng.pick(&[0.0, 1.0, 2.0, 3.0, -0.0, 0.5, -1.0, f64::NAN, 4.0])
                } else {
                    (rng.next_u64() % 4) as f64
                },
                kind: *rng.pick(&kinds),
            })
            .collect();
        let healths: Vec<f64> = (0..n)
            .map(|_| {
                if case % 4 == 1 {
                    *rng.pick(&hostile)
                } else {
                    rng.f64_in(0.0, 1.0)
                }
            })
            .collect();
        let scale_ok = |v: f64| v; // intentionally allow hostile scales below
        let mass = if case % 13 == 7 { *rng.pick(&[0.0, -5.0, f64::NAN]) } else { rng.f64_in(1.0, 9000.0) };
        let acceleration = scale_ok(if case % 17 == 11 { 0.0 } else { rng.f64_in(0.1, 40.0) });
        let turn = scale_ok(if case % 19 == 5 { 0.0 } else { rng.f64_in(0.05, 8.0) });
        let geom_mass = if case % 23 == 9 { 0.0 } else { rng.f64_in(10.0, 4000.0) };
        let geom_polar = if case % 29 == 13 { 0.0 } else { rng.f64_in(100.0, 900_000.0) };
        let cx = if case % 31 == 3 { f64::NAN } else { rng.f64_in(-20.0, 20.0) };
        let cy = rng.f64_in(-20.0, 20.0);
        let normal_thrust = if case % 37 == 6 { 0.0 } else { rng.f64_in(0.0, 6.0) };
        let normal_turn = if case % 41 == 8 { 0.0 } else { rng.f64_in(0.0, 4.0) };
        let cs = rng.f64_in(0.2, 6.0);
        let requests = [
            (rng.f64_in(-1e4, 1e4), rng.f64_in(-1e4, 1e4), rng.f64_in(-1e4, 1e4), rng.f64_in(0.0, 1.0)),
            (0.0, 0.0, 0.0, 1.0),
            (f64::NAN, 1.0, 1.0, 1.0),
            (1.0, f64::INFINITY, -1.0, 0.0),
        ];
        check_build_and_solve(
            case, &parts, &healths, 14.0, 14.0, cs, mass, acceleration, turn, geom_mass,
            geom_polar, cx, cy, normal_thrust, normal_turn, &requests,
        );
    }
}

#[test]
fn mass_geometry_match_transcribed_reference() {
    let mut rng = Rng(0xfeed_face_cafe_babe);
    for case in 0..140 {
        let nx = 1 + (rng.next_u64() % 9) as usize;
        let ny = 1 + (rng.next_u64() % 9) as usize;
        let nz = 1 + (rng.next_u64() % 3) as usize;
        let plane = nx * ny;
        let mat: Vec<u8> = (0..plane * nz)
            .map(|_| if case % 8 == 2 && rng.next_u64() % 5 == 0 { 0 } else if rng.next_u64() % 3 == 0 { 0 } else { 1 + (rng.next_u64() % 7) as u8 })
            .collect();
        let density: Vec<f64> = (0..mat.len())
            .map(|_| {
                if case % 12 == 5 {
                    *rng.pick(&[0.0, 0.25, 1.0, 2.5])
                } else {
                    rng.f64_in(0.1, 3.0)
                }
            })
            .collect();
        let cs = rng.f64_in(0.2, 6.0);

        let mut got = [0.0f64; 4];
        mass_geometry(&mat, &density, nx, ny, plane, cs, &mut got);

        let (mut mass, mut sx, mut sy, mut polar) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
        for i in 0..mat.len() {
            if mat[i] == 0 {
                continue;
            }
            let p = i % plane;
            let x = ((p % nx) as f64 + 0.5 - nx as f64 / 2.0) * cs;
            let y = ((p / nx) as f64 + 0.5 - ny as f64 / 2.0) * cs;
            let m = density[i];
            mass += m;
            sx += x * m;
            sy += y * m;
            polar += (x * x + y * y + cs * cs / 6.0) * m;
        }
        let cx = sx / mass;
        let cy = sy / mass;
        let want = [mass, cx, cy, polar - mass * (cx * cx + cy * cy)];
        for j in 0..4 {
            assert!(same(got[j], want[j]), "case {case} field {j}: {:?} vs {:?}", got[j], want[j]);
        }
    }
}
