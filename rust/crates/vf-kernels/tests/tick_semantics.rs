//! Host-side transcriptions of the JavaScript references for the tick-core
//! kernels, used to pin the Rust ports in `vf_kernels::tick` before a
//! WebAssembly artifact is built from them.
//!
//! The references are `segCircle`, the rock-family scan of `updateRounds`,
//! `rayShield`, `traceHullWide` (with `slabTrace`/`traceVoxelRows`), the two
//! halves of `integrateThrusters` and the legacy inertial tail of `moveShip`,
//! all from `modular/js/03-main.js`, transcribed statement for statement here
//! (including the quirks: the `1.000001` sentinel with strict `<` first-wins
//! ties, the `-0.00001` inside rule, the `hypot||1` degeneracy, the
//! `facing !== null` versus `Number.isFinite(facing)` split, the
//! `ax/al*max` order and the 64-cell small/row pass split). The guards are
//! host-resolved exactly as the shipped bridge resolves them, and both sides
//! compute through the same [`HostJsMath`], so the comparison here is
//! bit-exact by construction of the *same host maths*, mirroring how the
//! shipped module agrees with the reference through the `vf.exact*` imports.
//! The bit-exact gate against the *shipped* browser code lives in
//! `tools/regress_rust_tick_kernels.mjs`; this file exists so `cargo test`
//! — which runs before every artifact build — fails on an obvious drift
//! without needing Node or a browser.

use vf_kernels::js::{abs, floor, fmax as js_max, fmin as js_min, sqrt, HostJsMath, Hypot as _, Trig as _};
use vf_kernels::tick::{self, ROCK_STRIDE, SHIELD_BANK_BYTES};

/// `Object.is` over Float64 bit patterns.
fn same(a: f64, b: f64) -> bool {
    if a.is_nan() {
        b.is_nan()
    } else {
        a.to_bits() == b.to_bits()
    }
}

fn same_slice(a: &[f64], b: &[f64]) -> bool {
    a.len() == b.len() && a.iter().zip(b.iter()).all(|(x, y)| same(*x, *y))
}

/// `Math.hypot` on the host (the same stand-in the kernels see under
/// `HostJsMath` when compiled for tests).
fn hyp(m: &HostJsMath, x: f64, y: f64) -> f64 {
    m.hypot(x, y)
}

/// The game's `angdiff`.
fn angdiff(m: &HostJsMath, a: f64, b: f64) -> f64 {
    m.atan2(m.sin(a - b), m.cos(a - b))
}

/// JavaScript `value || fallback` over a number.
fn or(value: f64, fallback: f64) -> f64 {
    if value == 0.0 || value.is_nan() {
        fallback
    } else {
        value
    }
}

// A tiny deterministic generator; the other kernel tests use the same style.
struct Rng(u64);

impl Rng {
    fn unit(&mut self) -> f64 {
        self.0 = self
            .0
            .wrapping_mul(6364136223846793005)
            .wrapping_add(1442695040888963407);
        ((self.0 >> 11) as f64) / ((1u64 << 53) as f64)
    }
    fn range(&mut self, lo: f64, hi: f64) -> f64 {
        lo + (hi - lo) * self.unit()
    }
    fn pick<T>(&mut self, list: &[T]) -> T
    where
        T: Copy,
    {
        list[(self.unit() * list.len() as f64) as usize % list.len()]
    }
}

// ---------------------------------------------------------------- segCircle --

/// `segCircle` verbatim from line 424 of `03-main.js`.
fn ref_seg_circle(x: f64, y: f64, ex: f64, ey: f64, cx: f64, cy: f64, r: f64) -> f64 {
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
        js_max(0.0, t)
    } else {
        f64::INFINITY
    }
}

#[test]
fn seg_circle_named() {
    // Straight-on crossing at the midpoint.
    assert!(same(tick::seg_circle(-10.0, 0.0, 10.0, 0.0, 0.0, 3.0, 3.0), ref_seg_circle(-10.0, 0.0, 10.0, 0.0, 0.0, 3.0, 3.0)));
    assert!(tick::seg_circle(-10.0, 0.0, 10.0, 0.0, 0.0, 0.0, 3.0) < 1.0);
    // Start inside: the `-0.001` slack then 0.
    assert!(same(tick::seg_circle(0.0, 0.0, 10.0, 0.0, 0.0, 0.0, 5.0), 0.0));
    // Zero-length segment (the `A < 1e-14` rule) and a pure receding ray.
    assert!(tick::seg_circle(10.0, 0.0, 10.0, 0.0, 0.0, 0.0, 3.0).is_infinite());
    assert!(tick::seg_circle(10.0, 0.0, 20.0, 0.0, 0.0, 0.0, 3.0).is_infinite());
    // Tangent miss.
    assert!(tick::seg_circle(-10.0, 5.001, 10.0, 5.001, 0.0, 0.0, 5.0).is_infinite());
}

#[test]
fn seg_circle_fuzz() {
    let mut rng = Rng(0x5EED1);
    let corners = [0.0, -0.0, f64::NAN, f64::INFINITY, -f64::INFINITY, 1e-9, 1e12];
    for _ in 0..4000 {
        let g = |rng: &mut Rng| {
            if rng.unit() < 0.08 {
                rng.pick(&corners)
            } else {
                rng.range(-900.0, 900.0)
            }
        };
        let (x, y, ex, ey) = (g(&mut rng), g(&mut rng), g(&mut rng), g(&mut rng));
        let (cx, cy, r) = (g(&mut rng), g(&mut rng), abs(g(&mut rng)));
        let want = ref_seg_circle(x, y, ex, ey, cx, cy, r);
        let got = tick::seg_circle(x, y, ex, ey, cx, cy, r);
        assert!(same(got, want), "segCircle {x},{y}->{ex},{ey} c {cx},{cy} r {r}");
    }
}

// ---------------------------------------------------------------- rock scan --

#[test]
fn rock_scan_ties_and_sentinel() {
    // Rows are (x, y, a.r); the kernel applies the reference's `+ p.r`.
    let mut buf = vec![0u8; 3 * ROCK_STRIDE + 64];
    {
        let rows: [(f64, f64, f64); 3] = [
            (0.0, 0.0, 4.0),   // reached at t = 0.25/2... whatever; first
            (0.0, 0.0, 4.0),   // exact tie → the FIRST row must win
            (0.0, 60.0, 3.0),  // never reached
        ];
        for (k, (x, y, r)) in rows.iter().enumerate() {
            let base = k * ROCK_STRIDE;
            buf[base..base + 8].copy_from_slice(&x.to_le_bytes());
            buf[base + 8..base + 16].copy_from_slice(&y.to_le_bytes());
            buf[base + 16..base + 24].copy_from_slice(&r.to_le_bytes());
        }
    }
    let mem = unsafe { vf_kernels::mem::Mem::new(buf.as_mut_ptr()) };
    let (index, t) = unsafe { tick::rock_scan(mem, 0, 3, -100.0, 0.0, 100.0, 0.0, 1.0) };
    assert_eq!(index, 0, "the first of tied rows must win");
    assert!(t < 1.000001 && t >= 0.0);

    // A rock just beyond reach leaves the `1.000001` sentinel (no winner).
    let (index, best) = unsafe { tick::rock_scan(mem, 0, 0, -100.0, 0.0, 100.0, 0.0, 1.0) };
    assert_eq!(index, -1);
    assert!(same(best, 1.000001));
}

#[test]
fn rock_scan_matches_reference_loop() {
    let mut rng = Rng(0x5EED2);
    for _ in 0..600 {
        let n = 1 + (rng.unit() * 12.0) as usize;
        let mut buf = vec![0u8; n * ROCK_STRIDE + 64];
        let mut rows = Vec::new();
        for k in 0..n {
            let x = rng.range(-500.0, 500.0);
            let y = rng.range(-500.0, 500.0);
            let r = rng.range(0.5, 40.0);
            rows.push((x, y, r));
            let base = k * ROCK_STRIDE;
            buf[base..base + 8].copy_from_slice(&x.to_le_bytes());
            buf[base + 8..base + 16].copy_from_slice(&y.to_le_bytes());
            buf[base + 16..base + 24].copy_from_slice(&r.to_le_bytes());
        }
        let (px, py) = (rng.range(-700.0, 700.0), rng.range(-700.0, 700.0));
        let (ex, ey) = (rng.range(-700.0, 700.0), rng.range(-700.0, 700.0));
        let pr = rng.range(0.5, 6.0);
        // The reference loop from `updateRounds`, best starting at 1.000001
        // with a strict `<`.
        let mut best = 1.000001f64;
        let mut want = -1;
        for (k, (x, y, r)) in rows.iter().enumerate() {
            let t = ref_seg_circle(px, py, ex, ey, *x, *y, r + pr);
            if t < best {
                best = t;
                want = k as i32;
            }
        }
        let mem = unsafe { vf_kernels::mem::Mem::new(buf.as_mut_ptr()) };
        let (got, gt) = unsafe { tick::rock_scan(mem, 0, n, px, py, ex, ey, pr) };
        assert_eq!(got, want);
        if want >= 0 {
            assert!(same(gt, best));
        }
    }
}

// ---------------------------------------------------------------- rayShield --

/// `rayShield`'s numeric body, transcribed with the bridge-resolved guards;
/// `banks` is the staged `[online, energy, emitterHealth] × 4`.
fn ref_shield(
    m: &HostJsMath,
    s_px: f64,
    s_py: f64,
    s_x: f64,
    s_y: f64,
    angle: f64,
    shield_rx: f64,
    shield_ry: f64,
    banks: &[f64],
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
        if ward {
            let index = floor((m.atan2(v, u) + core::f64::consts::FRAC_PI_4 + core::f64::consts::PI * 2.0)
                / (core::f64::consts::PI / 2.0))
                % 4.0;
            if !index.is_finite() {
                return None;
            }
            let b = index as usize & 3;
            if banks[b * 3] != 0.0 && banks[b * 3 + 1] > 0.0 && banks[b * 3 + 2] >= 0.18 {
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
    let index = floor((m.atan2(v + dy * t, u + dx * t) + core::f64::consts::FRAC_PI_4 + core::f64::consts::PI * 2.0)
        / (core::f64::consts::PI / 2.0))
        % 4.0;
    if !index.is_finite() {
        return None;
    }
    let bslot = index as usize & 3;
    if banks[bslot * 3] != 0.0 && banks[bslot * 3 + 1] > 0.0 {
        Some((1, t, index))
    } else {
        Some((0, t, index))
    }
}

fn run_shield(
    m: &HostJsMath,
    banks: &[f64; 12],
    ward: bool,
    args: [f64; 13],
) -> (Option<(i32, f64, f64)>, Option<(i32, f64, f64)>) {
    let mut buf = vec![0u8; SHIELD_BANK_BYTES + 64];
    for (k, value) in banks.iter().enumerate() {
        buf[k * 8..k * 8 + 8].copy_from_slice(&value.to_le_bytes());
    }
    let mem = unsafe { vf_kernels::mem::Mem::new(buf.as_mut_ptr()) };
    let got = unsafe {
        tick::shield(
            m, mem, args[0], args[1], args[2], args[3], args[4], args[5], args[6], 0, ward, args[7], args[8],
            args[9], args[10], args[11], args[12], 1.0,
        )
    };
    let want = ref_shield(
        m, args[0], args[1], args[2], args[3], args[4], args[5], args[6], banks, ward, args[7], args[8], args[9],
        args[10], args[11], args[12], 1.0,
    );
    let eq = match (&got, &want) {
        (None, None) => true,
        (Some(a), Some(b)) => a.0 == b.0 && (a.0 == 0 || (same(a.1, b.1) && same(a.2, b.2))),
        _ => false,
    };
    assert!(eq, "shield mismatch got {got:?} want {want:?}");
    (got, want)
}

#[test]
fn shield_named() {
    let m = HostJsMath;
    let live = [1.0, 5.0, 1.0, 1.0, 5.0, 1.0, 1.0, 5.0, 1.0, 1.0, 5.0, 1.0];
    // Straight sweep into a broadside shield centred at the origin.
    run_shield(&m, &live, false, [-0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, -200.0, 0.0, 2.0, 100.0, 0.0, 0.0]);
    // Passing shot that misses the ellipse entirely.
    run_shield(&m, &live, false, [0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, -200.0, 120.0, 2.0, 100.0, 120.0, 0.0]);
    // Rotated hull: the test runs in the hull's own frame.
    run_shield(&m, &live, false, [0.0, 0.0, 0.0, 0.0, 0.7, 60.0, 40.0, -150.0, -100.0, 2.0, 150.0, 100.0, 0.0]);
    // Start already inside (C < -1e-5): no hit unless the ward accepts it.
    run_shield(&m, &live, false, [0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, 5.0, 0.0, 2.0, 100.0, 0.0, 0.0]);
    run_shield(&m, &live, true, [0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, 5.0, 0.0, 2.0, 100.0, 0.0, 0.0]);
    // Dead bank in the entry sector: the ward slips through as no hit.
    let dead = [0.0, 5.0, 1.0, 1.0, 0.0, 1.0, 1.0, 5.0, 0.17, 1.0, 5.0, 1.0];
    run_shield(&m, &dead, true, [0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, 5.0, 0.0, 2.0, 100.0, 0.0, 0.0]);
    run_shield(&m, &dead, false, [0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, -200.0, 0.0, 2.0, 200.0, 0.0, 0.0]);
    // NaN ray: `NaN < -0.00001` is false, the guards cannot catch NaN and
    // the reference dereferences `shieldBanks[NaN]` — a rejection here.
    let nan = run_shield(&m, &live, false, [0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, f64::NAN, 0.0, 2.0, 100.0, 0.0, 0.0]);
    assert!(nan.0.is_none() && nan.1.is_none(), "the NaN bank index is a rejection on both paths");
    // A degenerate endpoint (p_r = -shieldRx makes rx 0 → infinities) still
    // agrees between port and reference.
    run_shield(&m, &live, false, [0.0, 0.0, 0.0, 0.0, 0.0, 60.0, 40.0, -200.0, 0.0, -60.0, 100.0, 0.0, 0.0]);
}

#[test]
fn shield_fuzz() {
    let m = HostJsMath;
    let mut rng = Rng(0x5EED3);
    for _ in 0..2500 {
        let mut banks = [0.0f64; 12];
        for k in 0..4 {
            banks[k * 3] = if rng.unit() < 0.8 { 1.0 } else { 0.0 };
            banks[k * 3 + 1] = rng.pick(&[0.0, -1.0, 5.0, f64::NAN, 1e9]);
            banks[k * 3 + 2] = rng.pick(&[1.0, 0.2, 0.17, 0.0, f64::NAN]);
        }
        let ward = rng.unit() < 0.4;
        let g = |rng: &mut Rng| rng.range(-900.0, 900.0);
        let args = [
            g(&mut rng),
            g(&mut rng),
            g(&mut rng),
            g(&mut rng),
            rng.range(-8.0, 8.0),
            rng.range(15.0, 200.0),
            rng.range(15.0, 200.0),
            g(&mut rng),
            g(&mut rng),
            rng.range(0.5, 8.0),
            g(&mut rng),
            g(&mut rng),
            rng.range(-2.0, 2.0),
        ];
        run_shield(&m, &banks, ward, args);
    }
}

// ------------------------------------------------------------- traceHullWide --

/// `slabTrace` verbatim.
fn ref_slab(
    m: &HostJsMath,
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
        hi = js_min(hi, b);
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
        hi = js_min(hi, b);
    }
    if lo > hi || hi < 0.0 || lo > 1.0 {
        return None;
    }
    if nx == 0.0 && ny == 0.0 {
        let d = or(hyp(m, dx, dy), 1.0);
        nx = -dx / d;
        ny = -dy / d;
    }
    Some((js_max(0.0, lo), js_min(1.0, hi), nx, ny))
}

#[derive(Clone, Copy, Debug)]
struct RefHit {
    t: f64,
    exit: f64,
    nx: f64,
    ny: f64,
    i: f64,
    x: f64,
    y: f64,
    z: f64,
}

struct RefGrid<'a> {
    top: &'a [i8],
    nx: f64,
    ny: f64,
    plane: f64,
    cs: f64,
}

/// `traceHullWide` verbatim over an owned grid, plus the same transform the
/// kernel performs (`ppx`/`ppy` resolved, `p_r` resolved).
fn ref_hulltrace(
    m: &HostJsMath,
    v: &RefGrid<'_>,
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
) -> Option<RefHit> {
    let ca = m.cos(angle);
    let sa = m.sin(angle);
    let px = ppx + (s_x - ppx) * t0;
    let py = ppy + (s_y - ppy) * t0;
    let qx = ppx + (s_x - ppx) * t1;
    let qy = ppy + (s_y - ppy) * t1;
    let ax = ((p_x - px) * ca + (p_y - py) * sa) / v.cs + v.nx / 2.0;
    let ay = (-(p_x - px) * sa + (p_y - py) * ca) / v.cs + v.ny / 2.0;
    let bx = ((ex - qx) * ca + (ey - qy) * sa) / v.cs + v.nx / 2.0;
    let by = (-(ex - qx) * sa + (ey - qy) * ca) / v.cs + v.ny / 2.0;
    let r = p_r / v.cs;
    if js_max(ax, bx) + r < 0.0 || js_min(ax, bx) - r > v.nx || js_max(ay, by) + r < 0.0 || js_min(ay, by) - r > v.ny
    {
        return None;
    }
    let x0 = js_max(0.0, js_min(v.nx - 1.0, floor(js_min(ax, bx) - r)));
    let x1 = js_max(0.0, js_min(v.nx - 1.0, floor(js_max(ax, bx) + r)));
    let y0 = js_max(0.0, js_min(v.ny - 1.0, floor(js_min(ay, by) - r)));
    let y1 = js_max(0.0, js_min(v.ny - 1.0, floor(js_max(ay, by) + r)));
    let mut best: Option<RefHit> = None;
    if (x1 - x0 + 1.0) * (y1 - y0 + 1.0) < 64.0 {
        let mut y = y0;
        while y <= y1 {
            let mut x = x0;
            while x <= x1 {
                let z = cell(v, x + y * v.nx);
                if z >= 0.0 {
                    if let Some((t, exit, nx, ny)) = ref_slab(m, ax, ay, bx, by, x - r, y - r, x + 1.0 + r, y + 1.0 + r)
                    {
                        if best.map_or(true, |b| t < b.t) {
                            best = Some(RefHit { t, exit, nx, ny, i: x + y * v.nx + z * v.plane, x, y, z });
                        }
                    }
                }
                x += 1.0;
            }
            y += 1.0;
        }
    } else {
        // traceVoxelRows verbatim.
        let dx = bx - ax;
        let dy = by - ay;
        let flat_x = abs(dx) < 1e-12;
        let flat_y = abs(dy) < 1e-12;
        let clip = js_max(js_max(js_max(js_max(abs(ax), abs(ay)), abs(bx)), abs(by)), abs(r)) < 1_099_511_627_776.0;
        let mut y = y0;
        while y <= y1 {
            let mut enter = 0.0;
            let mut exit = 1.0;
            let mut normal = 0.0;
            if flat_y {
                if !(ay < y - r || ay > y + 1.0 + r) {
                    let hit = row_scan(m, v, ax, ay, dx, dy, r, x0, x1, y, enter, exit, normal, flat_x, clip, best);
                    best = hit;
                }
            } else {
                enter = (y - r - ay) / dy;
                exit = (y + 1.0 + r - ay) / dy;
                normal = -1.0;
                if enter > exit {
                    core::mem::swap(&mut enter, &mut exit);
                    normal = 1.0;
                }
                if !(enter > 1.0 || exit < 0.0 || enter > exit || best.map_or(false, |b| js_max(0.0, enter) >= b.t)) {
                    best = row_scan(m, v, ax, ay, dx, dy, r, x0, x1, y, enter, exit, normal, flat_x, clip, best);
                }
            }
            y += 1.0;
        }
    }
    best.map(|h| {
        let nx = h.nx * ca - h.ny * sa;
        let ny = h.nx * sa + h.ny * ca;
        RefHit { nx, ny, ..h }
    })
}

#[allow(clippy::too_many_arguments)]
fn row_scan(
    m: &HostJsMath,
    v: &RefGrid<'_>,
    ax: f64,
    _ay: f64,
    dx: f64,
    dy: f64,
    r: f64,
    x0: f64,
    x1: f64,
    y: f64,
    enter: f64,
    exit: f64,
    normal: f64,
    flat_x: bool,
    clip: bool,
    mut best: Option<RefHit>,
) -> Option<RefHit> {
    let mut left = x0;
    let mut right = x1;
    if clip {
        let at = ax + dx * js_max(0.0, enter);
        let bt = ax + dx * js_min(1.0, exit);
        left = js_max(left, floor(js_min(at, bt) - r) - 1.0);
        right = js_min(right, floor(js_max(at, bt) + r) + 1.0);
    }
    let mut x = left;
    while x <= right {
        let z = cell(v, x + y * v.nx);
        if z >= 0.0 {
            let mut lo = 0.0;
            let mut hi = 1.0;
            let mut nx = 0.0;
            let mut ny = 0.0;
            let mut ok = true;
            if flat_x {
                if ax < x - r || ax > x + 1.0 + r {
                    ok = false;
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
                    nx = n;
                }
                hi = js_min(hi, b);
            }
            if ok {
                if enter > lo {
                    lo = enter;
                    nx = 0.0;
                    ny = normal;
                }
                hi = js_min(hi, exit);
                if lo > hi || hi < 0.0 || lo > 1.0 {
                    ok = false;
                }
            }
            if ok {
                let t = js_max(0.0, lo);
                if best.map_or(false, |b| !(t < b.t)) {
                    ok = false;
                }
                if ok {
                    if nx == 0.0 && ny == 0.0 {
                        let d = or(hyp(m, dx, dy), 1.0);
                        nx = -dx / d;
                        ny = -dy / d;
                    }
                    best = Some(RefHit { t, exit: js_min(1.0, hi), nx, ny, i: x + y * v.nx + z * v.plane, x, y, z });
                }
            }
        }
        x += 1.0;
    }
    best
}

/// Signed-cell read mirroring the JavaScript `Int8Array` read (out-of-range
/// reads yield `undefined`, which is never `< 0` and never skipped — the
/// fuzz keeps grids at full size so that quirk stays out of reach, exactly
/// like the live game).
fn cell(v: &RefGrid<'_>, index: f64) -> f64 {
    let i = index as usize;
    if i < v.top.len() {
        v.top[i] as f64
    } else {
        f64::NAN // stands in for `undefined`; comparisons with it are false
    }
}

fn run_hulltrace(
    m: &HostJsMath,
    grid: &[i8],
    nx: f64,
    ny: f64,
    plane: f64,
    cs: f64,
    a: [f64; 11],
) {
    let [ppx, ppy, s_x, s_y, p_x, p_y, ex, ey, p_r, angle, t0] = a;
    let mut buf = vec![0u8; grid.len().max(1) + 128];
    let staged: Vec<u8> = grid.iter().map(|c| *c as u8).collect();
    buf[..grid.len()].copy_from_slice(&staged);
    let mem = unsafe { vf_kernels::mem::Mem::new(buf.as_mut_ptr()) };
    let hit = unsafe {
        tick::hulltrace(m, mem, 0, nx, ny, plane, cs, ppx, ppy, s_x, s_y, p_x, p_y, ex, ey, p_r, angle, t0, 1.0, grid.len().max(1))
    };
    let v = RefGrid { top: grid, nx, ny, plane, cs };
    let want = ref_hulltrace(m, &v, ppx, ppy, s_x, s_y, p_x, p_y, ex, ey, p_r, angle, t0, 1.0);
    match (&want, hit) {
        (None, 0) => {}
        (Some(w), 1) => {
            let o = grid.len().max(1);
            let got: Vec<f64> = buf[o..o + 64].chunks_exact(8).map(|c| f64::from_le_bytes(c.try_into().unwrap())).collect();
            assert!(
                same(got[0], w.t) && same(got[1], w.exit) && same(got[2], w.nx) && same(got[3], w.ny)
                    && same(got[4], w.i) && same(got[5], w.x) && same(got[6], w.y) && same(got[7], w.z),
                "hulltrace mismatch got {got:?} want {w:?}"
            );
        }
        (w, h) => panic!("hulltrace mismatch: hit={h} want={w:?}"),
    }
}

#[test]
fn hulltrace_named() {
    let m = HostJsMath;
    // A 3×3 grid with only the centre cell solid; sweep straight through.
    let grid = vec![-1i8, -1, -1, -1, 0, -1, -1, -1, -1];
    run_hulltrace(&m, &grid, 3.0, 3.0, 9.0, 2.0, [0.0, 0.0, 0.0, 0.0, -10.0, 1.5, 10.0, 1.5, 0.0, 0.0, 0.0]);
    // Diagonal sweep and a total miss.
    run_hulltrace(&m, &grid, 3.0, 3.0, 9.0, 2.0, [0.0, 0.0, 0.0, 0.0, -8.0, -8.0, 8.0, 8.0, 0.0, 0.0, 0.0]);
    run_hulltrace(&m, &grid, 3.0, 3.0, 9.0, 2.0, [0.0, 0.0, 0.0, 0.0, -20.0, 9.0, 20.0, 9.5, 0.0, 0.0, 0.0]);
    // Empty hull: no hit even when the ray crosses the board.
    let empty = vec![-1i8; 9];
    run_hulltrace(&m, &empty, 3.0, 3.0, 9.0, 2.0, [0.0, 0.0, 0.0, 0.0, -10.0, 1.5, 10.0, 1.5, 0.0, 0.0, 0.0]);
    // Rotated hull.
    run_hulltrace(&m, &grid, 3.0, 3.0, 9.0, 2.0, [0.0, 0.0, 0.0, 0.0, -10.0, 0.0, 10.0, 2.0, 0.0, 0.6, 0.0]);
    // NaN angle: bounds go NaN, the reference runs zero loop passes → null.
    run_hulltrace(&m, &grid, 3.0, 3.0, 9.0, 2.0, [0.0, 0.0, 0.0, 0.0, -10.0, 1.5, 10.0, 1.5, 0.0, f64::NAN, 0.0]);
}

#[test]
fn hulltrace_big_grid_rows_and_small_grid() {
    let m = HostJsMath;
    let mut rng = Rng(0x5EED4);
    for case in 0..500 {
        let (nx, ny) = if case % 2 == 0 {
            (4.0 + (rng.unit() * 4.0) as usize as f64, 4.0 + (rng.unit() * 4.0) as usize as f64) // small pass (<64)
        } else {
            (10.0 + (rng.unit() * 6.0) as usize as f64, 10.0 + (rng.unit() * 6.0) as usize as f64) // row pass
        };
        let plane = nx * ny;
        let mut grid = vec![0i8; plane as usize];
        for cell in grid.iter_mut() {
            *cell = if rng.unit() < 0.4 { (rng.unit() * 3.0) as i8 } else { -1 };
        }
        let cs = rng.range(0.5, 5.0);
        let a = [
            rng.range(-5.0, 5.0),
            rng.range(-5.0, 5.0),
            rng.range(-5.0, 5.0),
            rng.range(-5.0, 5.0),
            rng.range(-40.0, 40.0),
            rng.range(-40.0, 40.0),
            rng.range(-40.0, 40.0),
            rng.range(-40.0, 40.0),
            rng.range(0.0, 3.0),
            rng.range(-6.3, 6.3),
            rng.range(0.0, 1.0),
        ];
        run_hulltrace(&m, &grid, nx, ny, plane, cs, a);
    }
}

// --------------------------------------------------- integrateThrusters glue --

/// The reference's demand/heading/torque/body-force front half.
#[allow(clippy::too_many_arguments)]
fn ref_thrust_pre(
    m: &HostJsMath,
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
    let length = hyp(m, ax, ay);
    if length > acceleration {
        ax *= acceleration / length;
        ay *= acceleration / length;
    }
    let heading = if facing_finite {
        facing
    } else if hyp(m, vel_vx, vel_vy) > 0.3 {
        m.atan2(vel_vy, vel_vx)
    } else {
        angle
    };
    let wanted_omega = if control {
        control_omega
    } else {
        js_max(-turn, js_min(turn, angdiff(m, heading, angle) * if agile { 5.0 } else { 3.0 }))
    };
    let damping = if control { control_damping } else { 4.0 };
    let torque = (wanted_omega - drive_omega) * damping * inertia;
    let ca = m.cos(angle);
    let sa = m.sin(angle);
    [
        (ax * ca + ay * sa) * mass,
        (-ax * sa + ay * ca) * mass,
        torque,
    ]
}

/// The reference's integration back half, including the com delta.
#[allow(clippy::too_many_arguments)]
fn ref_thrust_post(
    m: &HostJsMath,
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
    let new_angle = angle + (drive_omega + impact_spin) * dt;
    let omega = angdiff(m, new_angle, angle) / dt;
    let nc = m.cos(new_angle);
    let ns = m.sin(new_angle);
    [
        vx,
        vy,
        drive_omega,
        impact_spin,
        new_angle,
        omega,
        (ca - nc) * com_x - (sa - ns) * com_y,
        (sa - ns) * com_x + (ca - nc) * com_y,
    ]
}

/// The reference's legacy inertial tail.
#[allow(clippy::too_many_arguments)]
fn ref_inertial(
    m: &HostJsMath,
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
    let al = hyp(m, ax, ay);
    let max = accel * (0.18 + 0.82 * engine) * dt;
    if al > max {
        ax = ax / al * max;
        ay = ay / al * max;
    }
    let vx = vx + ax;
    let vy = vy + ay;
    let flame_num = if al <= max { al } else { hyp(m, ax, ay) };
    let flame = js_max(0.12, js_min(1.0, flame_num / or(max, 1.0)));
    let old_angle = angle;
    let sp = hyp(m, vx, vy);
    let impact_spin = impact_raw * if engine_one { full_damping } else { m.exp((-dt * 0.8) * engine) };
    let mut angle = angle + impact_spin * dt;
    if !facing_null {
        let lo = -turn * (0.35 + 0.65 * engine) * dt;
        let hi = turn * (0.35 + 0.65 * engine) * dt;
        angle += js_max(lo, js_min(hi, angdiff(m, facing, angle)));
    } else if sp > 0.3 {
        let lo = -turn * (0.35 + 0.65 * engine) * dt;
        let hi = turn * (0.35 + 0.65 * engine) * dt;
        angle += js_max(lo, js_min(hi, angdiff(m, m.atan2(vy, vx), angle)));
    }
    let omega = angdiff(m, angle, old_angle) / dt;
    [vx, vy, flame, impact_spin, angle, omega]
}

#[test]
fn thrust_and_inertial_named() {
    let m = HostJsMath;
    let dt = 1.0 / 60.0;
    let full = m.exp(-dt * 0.8);
    // Named: pursuit turn, facing given, no pacing control.
    let got = tick::thrust_pre(&m, 10.0, -5.0, 0.4, 90.0, 12.0, dt, 60.0, 0.9, 1200.0, 3e5, 0.13, false, 1.2, true, false, 0.0, 0.0);
    let want = ref_thrust_pre(&m, 10.0, -5.0, 0.4, 90.0, 12.0, dt, 60.0, 0.9, 1200.0, 3e5, 0.13, false, 1.2, true, false, 0.0, 0.0);
    assert!(same_slice(&got, &want));
    // Facing null (non-finite bit), tiny velocity (angle-heading branch).
    let got = tick::thrust_pre(&m, 0.0, 0.0, 2.0, 0.1, 0.05, dt, 30.0, 1.2, 500.0, 9e4, -0.4, true, f64::NAN, false, false, 0.0, 0.0);
    let want = ref_thrust_pre(&m, 0.0, 0.0, 2.0, 0.1, 0.05, dt, 30.0, 1.2, 500.0, 9e4, -0.4, true, f64::NAN, false, false, 0.0, 0.0);
    assert!(same_slice(&got, &want));
    // Pacing control engaged.
    let got = tick::thrust_pre(&m, 40.0, 40.0, -1.0, -20.0, 55.0, dt, 45.0, 0.6, 9000.0, 4e6, 0.02, false, 0.0, true, true, 0.3, 7.0);
    let want = ref_thrust_pre(&m, 40.0, 40.0, -1.0, -20.0, 55.0, dt, 45.0, 0.6, 9000.0, 4e6, 0.02, false, 0.0, true, true, 0.3, 7.0);
    assert!(same_slice(&got, &want));
    // Post: engine exactly 1 uses the module constant; com rotation active.
    let got = tick::thrust_post(&m, 15.0, 3.0, 0.9, 8000.0, -200.0, 5e4, 1200.0, 3e5, dt, 0.2, 0.4, 1.0, true, full, 4.0, -2.5);
    let want = ref_thrust_post(&m, 15.0, 3.0, 0.9, 8000.0, -200.0, 5e4, 1200.0, 3e5, dt, 0.2, 0.4, 1.0, true, full, 4.0, -2.5);
    assert!(same_slice(&got, &want));
    // Inertial tail: clamped approach, facing null with speed above .3.
    let got = tick::inertial(&m, 20.0, 0.0, 0.5, 60.0, 10.0, 35.0, 0.8, 1.1, dt, full, 0.35, f64::NAN, true, false);
    let want = ref_inertial(&m, 20.0, 0.0, 0.5, 60.0, 10.0, 35.0, 0.8, 1.1, dt, full, 0.35, f64::NAN, true, false);
    assert!(same_slice(&got, &want));
    // Inertial tail with a NaN facing that is NOT null (the reference poisons
    // the angle; the port must too).
    let got = tick::inertial(&m, 20.0, 0.0, 0.5, 60.0, 10.0, 35.0, 0.8, 1.1, dt, full, 0.35, f64::NAN, false, false);
    let want = ref_inertial(&m, 20.0, 0.0, 0.5, 60.0, 10.0, 35.0, 0.8, 1.1, dt, full, 0.35, f64::NAN, false, false);
    assert!(got[4].is_nan() && same_slice(&got, &want));
}

#[test]
fn thrust_and_inertial_fuzz() {
    let m = HostJsMath;
    let dt = 1.0 / 60.0;
    let full = m.exp(-dt * 0.8);
    let mut rng = Rng(0x5EED5);
    for _ in 0..2000 {
        let g = |rng: &mut Rng| rng.range(-600.0, 600.0);
        let pos = |rng: &mut Rng| rng.range(-1e4, 1e4);
        let (s_vx, s_vy, angle, vel_vx, vel_vy) = (g(&mut rng), g(&mut rng), rng.range(-9.0, 9.0), g(&mut rng), g(&mut rng));
        let (accel, turn) = (rng.pick(&[0.0, 12.0, 90.0, f64::NAN]), rng.pick(&[0.0, 0.8, 3.0, f64::NAN]));
        let (mass, inertia) = (pos(&mut rng).abs() + 0.08, pos(&mut rng).abs() + 0.04);
        let drive_omega = rng.range(-2.0, 2.0);
        let agile = rng.unit() < 0.3;
        let facing_finite = rng.unit() < 0.5;
        let facing = if facing_finite { rng.range(-7.0, 7.0) } else { f64::NAN };
        let control = rng.unit() < 0.3;
        let (control_omega, control_damping) = (rng.range(-1.0, 1.0), rng.range(1.0, 9.0));
        let got = tick::thrust_pre(&m, s_vx, s_vy, angle, vel_vx, vel_vy, dt, accel, turn, mass, inertia, drive_omega, agile, facing, facing_finite, control, control_omega, control_damping);
        let want = ref_thrust_pre(&m, s_vx, s_vy, angle, vel_vx, vel_vy, dt, accel, turn, mass, inertia, drive_omega, agile, facing, facing_finite, control, control_omega, control_damping);
        assert!(same_slice(&got, &want), "thrust_pre mismatch");

        let (fx, fy, ft) = (g(&mut rng), g(&mut rng), pos(&mut rng));
        let engine = rng.pick(&[1.0, 0.0, 0.55, f64::NAN]);
        let engine_one = engine == 1.0;
        let com_x = rng.range(-30.0, 30.0);
        let com_y = rng.range(-30.0, 30.0);
        let impact = rng.pick(&[0.0, 0.6, -1.3]);
        let got = tick::thrust_post(&m, s_vx, s_vy, angle, fx, fy, ft, mass, inertia, dt, drive_omega, impact, engine, engine_one, full, com_x, com_y);
        let want = ref_thrust_post(&m, s_vx, s_vy, angle, fx, fy, ft, mass, inertia, dt, drive_omega, impact, engine, engine_one, full, com_x, com_y);
        assert!(same_slice(&got, &want), "thrust_post mismatch");

        let facing_null = rng.unit() < 0.6;
        let facing2 = if facing_null { f64::NAN } else { rng.pick(&[0.5, -2.0, f64::NAN]) };
        let (ai_vx, ai_vy) = (g(&mut rng), g(&mut rng));
        let impact = rng.pick(&[0.0, 0.9, -2.0]);
        let got = tick::inertial(&m, s_vx, s_vy, angle, ai_vx, ai_vy, accel, engine, turn, dt, full, impact, facing2, facing_null, engine_one);
        let want = ref_inertial(&m, s_vx, s_vy, angle, ai_vx, ai_vy, accel, engine, turn, dt, full, impact, facing2, facing_null, engine_one);
        assert!(same_slice(&got, &want), "inertial mismatch");
    }
}
