//! Host-side transcriptions of the JavaScript references for the
//! warship-combat kernels, used to pin the Rust ports in `vf_kernels::combat`
//! before a WebAssembly artifact is built from them.
//!
//! The references are `threatTime`, the evaluation pass of
//! `ThreatField.nearest`, the threat branch of `evade` and the scanline
//! search of `reinforceBlueprint` from `modular/js/13-combat-refinement.js`,
//! transcribed statement for statement here (including the quirks:
//! `Math.hypot(p.vx,p.vy)||1` treating NaN like zero, the `>= 0` commit-test
//! that fails closed for NaN, the `s.id % 2` parity fallback, the strict
//! `cost < score` first-wins ties and the neighbour ring that reaches one
//! cell past the 2×2 block). The data-table lookups, the `+`/`||`/`??`
//! coercions, the spatial traversal and the pilot-object writes are
//! host-resolved exactly as the shipped bridge resolves them. The bit-exact
//! gate against the *shipped* code lives in
//! `tools/regress_rust_combat_kernels.mjs`; this file exists so `cargo test`
//! — which runs before every artifact build — fails on an obvious drift
//! without needing Node.

use vf_kernels::combat::{self, part_bits, scan_record, HORIZON};
use vf_kernels::js::{EuclideanHypot, Hypot};
use vf_kernels::mem::Mem;

/// `Object.is` over Float64 bit patterns.
fn same(a: f64, b: f64) -> bool {
    if a.is_nan() {
        b.is_nan()
    } else {
        a.to_bits() == b.to_bits()
    }
}

/// JavaScript `Math.min` (NaN-propagating, `-0` beats `+0`).
fn js_min(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a < b {
        a
    } else if a > b {
        b
    } else if a == 0.0 && b == 0.0 {
        if a.is_sign_negative() || b.is_sign_negative() {
            -0.0
        } else {
            0.0
        }
    } else {
        a
    }
}

/// JavaScript `Math.sign`.
fn js_sign(x: f64) -> f64 {
    if x.is_nan() {
        f64::NAN
    } else if x == 0.0 {
        x
    } else if x > 0.0 {
        1.0
    } else {
        -1.0
    }
}

/// One packed candidate, mirroring the bridge's record.
#[derive(Clone, Copy)]
struct Cand {
    x: f64,
    y: f64,
    vx: f64,
    vy: f64,
    life: f64,
    pad: f64,
    scale: f64,
}

/// `threatTime`'s body after the guard, transcribed from the reference.
fn ref_threat(s: (f64, f64, f64, f64), c: &Cand) -> Option<(f64, f64, f64)> {
    let rx = c.x - s.0;
    let ry = c.y - s.1;
    let vx = c.vx - s.2;
    let vy = c.vy - s.3;
    let v2 = vx * vx + vy * vy;
    if v2 < 1.0 {
        return None;
    }
    let time = -(rx * vx + ry * vy) / v2;
    if time < 0.03 || time > HORIZON || time > c.life {
        return None;
    }
    let x = rx + vx * time;
    let y = ry + vy * time;
    if x * x + y * y <= c.pad * c.pad {
        Some((time, x, y))
    } else {
        None
    }
}

/// The evaluation loop of `ThreatField.nearest`, transcribed.
fn ref_scan(s: (f64, f64, f64, f64), cands: &[Cand]) -> (i32, f64, f64, f64) {
    let mut best: i32 = -1;
    let mut score = f64::INFINITY;
    let mut out = (0.0, 0.0, 0.0);
    for (i, c) in cands.iter().enumerate() {
        let Some((time, x, y)) = ref_threat(s, c) else { continue };
        let value = time / (1.0 + js_min(3.0, c.scale) * 0.15);
        if value < score {
            score = value;
            best = i as i32;
            out = (time, x, y);
        }
    }
    (best, out.0, out.1, out.2)
}

/// The threat branch of `evade`, transcribed.
fn ref_evade(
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
    odd_id: f64,
) -> (f64, f64, f64) {
    let mut speed = t.hypot(p_vx, p_vy);
    if !(speed != 0.0 && !speed.is_nan()) {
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
        if offset.abs() > 1.0 {
            -js_sign(offset)
        } else if drift.abs() > 2.0 {
            js_sign(drift)
        } else if (odd_id % 2.0).is_nan() || odd_id % 2.0 == 0.0 {
            -1.0
        } else {
            1.0
        }
    };
    (nx, ny, side)
}

/// `reinforceBlueprint`'s scan, transcribed over the same packed inputs.
fn ref_reinforce(
    t: &impl Hypot,
    cells: &[i32],
    bits: &[i32],
    w: i32,
    h: i32,
    has_bridge: bool,
    bx: f64,
    by: f64,
) -> Option<(i32, i32, [i32; 4])> {
    let mut best: Option<(i32, i32, [i32; 4])> = None;
    let mut score = f64::INFINITY;
    for y in 1..h - 2 {
        for x in 1..w - 2 {
            let indices = [
                cells[(x + y * w) as usize],
                cells[(x + 1 + y * w) as usize],
                cells[(x + (y + 1) * w) as usize],
                cells[(x + 1 + (y + 1) * w) as usize],
            ];
            if indices.iter().any(|i| *i < 0) {
                continue;
            }
            if indices.iter().any(|i| bits[*i as usize] & part_bits::BOTH != part_bits::BOTH) {
                continue;
            }
            let distinct = indices[0] != indices[1]
                && indices[0] != indices[2]
                && indices[0] != indices[3]
                && indices[1] != indices[2]
                && indices[1] != indices[3]
                && indices[2] != indices[3];
            if !distinct {
                continue;
            }
            if has_bridge && t.hypot(x as f64 - bx, y as f64 - by) < 5.0 {
                continue;
            }
            let mut neighbours = 0i32;
            for yy in y - 1..=y + 2 {
                for xx in x - 1..=x + 2 {
                    if cells[(xx + yy * w) as usize] >= 0 {
                        neighbours += 1;
                    }
                }
            }
            let cost = ((x as f64 + 1.0) - (w as f64 * 0.34)).abs()
                + ((y as f64 + 1.0) - (h as f64 * 0.5)).abs() * 2.0
                + (16.0 - neighbours as f64) * 3.0;
            if cost < score {
                score = cost;
                best = Some((x, y, indices));
            }
        }
    }
    best
}

/// Drive `threat_scan` over an arena built from `cands`, mirroring the pack
/// the shipped bridge performs.
fn kernel_scan(
    backing: &mut Vec<u8>,
    cands: &[Cand],
    s: (f64, f64, f64, f64),
) -> (i32, f64, f64, f64) {
    let arena = 1024usize;
    let need = arena + cands.len() * scan_record::STRIDE + 64;
    backing.clear();
    backing.resize(need.max(4096), 0);
    let m = unsafe { Mem::new(backing.as_mut_ptr()) };
    for (i, c) in cands.iter().enumerate() {
        let row = arena + i * scan_record::STRIDE;
        unsafe {
            m.set_f64(row + scan_record::X, c.x);
            m.set_f64(row + scan_record::Y, c.y);
            m.set_f64(row + scan_record::VX, c.vx);
            m.set_f64(row + scan_record::VY, c.vy);
            m.set_f64(row + scan_record::LIFE, c.life);
            m.set_f64(row + scan_record::PAD, c.pad);
            m.set_f64(row + scan_record::SCALE, c.scale);
        }
    }
    let out = backing.len() - 32;
    let best = unsafe { combat::threat_scan(m, arena, cands.len(), s.0, s.1, s.2, s.3, out) };
    let triple = unsafe { (m.f64(out), m.f64(out + 8), m.f64(out + 16)) };
    (best, triple.0, triple.1, triple.2)
}

/// Drive `reinforce_scan` over an arena built from `cells`/`bits`.
fn kernel_reinforce(
    backing: &mut Vec<u8>,
    cells: &[i32],
    bits: &[i32],
    w: i32,
    h: i32,
    has_bridge: bool,
    bx: f64,
    by: f64,
) -> Option<(i32, i32, [i32; 4])> {
    let arena = 1024usize;
    let need = arena + cells.len() * 4 + bits.len() * 4 + 64;
    backing.clear();
    backing.resize(need.max(4096), 0);
    let m = unsafe { Mem::new(backing.as_mut_ptr()) };
    let bits_at = arena + cells.len() * 4;
    for (k, v) in cells.iter().enumerate() {
        unsafe { m.set_i32(arena + k * 4, *v) };
    }
    for (k, v) in bits.iter().enumerate() {
        unsafe { m.set_i32(bits_at + k * 4, *v) };
    }
    let out = backing.len() - 32;
    let found = unsafe {
        combat::reinforce_scan(
            m,
            arena,
            bits_at,
            w,
            h,
            has_bridge,
            bx,
            by,
            &EuclideanHypot,
            out,
        )
    };
    if found == 0 {
        return None;
    }
    let read = |k: usize| unsafe { m.i32(out + k * 4) };
    Some((read(0), read(1), [read(2), read(3), read(4), read(5)]))
}

fn cand(x: f64, y: f64, vx: f64, vy: f64) -> Cand {
    Cand { x, y, vx, vy, life: f64::INFINITY, pad: 12.0, scale: 1.0 }
}

#[test]
fn threat_core_matches_the_reference_shape() {
    let s = (0.0, 0.0, 0.0, 0.0);
    // Every combination of the guard outcomes, compared to the transcription.
    let cases: Vec<Cand> = vec![
        cand(100.0, 0.0, -400.0, 0.0),                // head-on hit
        cand(100.0, 0.0, 400.0, 0.0),                 // receding
        cand(100.0, 0.0, 0.3, 0.4),                   // v2 = 0.25 < 1
        cand(100.0, 0.0, 0.5, 0.0),                   // v2 exactly 0.25
        cand(3.0, 0.0, -1000.0, 0.0),                 // time under .03
        cand(-2000.0, 0.0, -500.0, 0.0),              // time past HORIZON
        Cand { life: 0.5, ..cand(100.0, 0.0, -400.0, 0.0) }, // life too short
        Cand { life: f64::NAN, ..cand(100.0, 0.0, -400.0, 0.0) }, // NaN life passes
        Cand { pad: 0.0, ..cand(100.0, 4.0, -400.0, 0.0) }, // graze: miss
        Cand { pad: -0.0, ..cand(100.0, 0.0, -400.0, 0.0) }, // centre, ±0 pad
        Cand { pad: f64::NAN, ..cand(100.0, 0.0, -400.0, 0.0) }, // NaN pad
        cand(f64::NAN, 0.0, -400.0, 0.0),             // NaN position
        cand(100.0, 0.0, f64::INFINITY, 0.0),         // infinite velocity
        cand(100.0, 0.0, -1e-320, -1e-320),           // subnormal relative speed
        Cand { x: 1.0, y: 1.0, vx: -1.0, vy: 0.0, life: 0.011, pad: 1.5e-8, scale: 1.0 },
    ];
    let mut backing = Vec::new();
    for (i, c) in cases.iter().enumerate() {
        let reference = ref_threat(s, c);
        let (best, bt, bx, by) = kernel_scan(&mut backing, std::slice::from_ref(c), s);
        match reference {
            None => assert_eq!(best, -1, "case {i} must miss"),
            Some((time, x, y)) => {
                assert_eq!(best, 0, "case {i} must hit");
                assert!(same(bt, time) && same(bx, x) && same(by, y), "case {i} triple");
            }
        }
    }
}

#[test]
fn threat_scan_best_value_ties_and_nan_scales() {
    let s = (50.0, -30.0, 10.0, -5.0);
    let mut cands = vec![
        cand(400.0, -30.0, -600.0, 0.0),  // hit, scale 1
        cand(60.0, -29.0, -500.0, 0.0),   // hit sooner with equal scale
        Cand { scale: f64::NAN, ..cand(320.0, -30.0, -600.0, 0.0) }, // NaN never wins
        Cand { scale: -2.0, ..cand(321.0, -30.0, -600.0, 0.0) },     // negative scale
        cand(-900.0, 500.0, 12.0, 9.0),   // receding
        Cand { scale: 3.5, ..cand(150.0, -30.0, -450.0, 0.0) },      // high damage
        Cand { scale: 3.5, ..cand(150.0, -30.0, -450.0, 0.0) },      // exact duplicate (tie)
    ];
    let mut backing = Vec::new();
    let (kb, kt, kx, ky) = kernel_scan(&mut backing, &cands, s);
    let (rb, rt, rx, ry) = ref_scan(s, &cands);
    assert_eq!(kb, rb);
    assert!(same(kt, rt) && same(kx, rx) && same(ky, ry));
    // An exact duplicate must tie to the *first* row when it is the winner.
    let winner = rb;
    if winner >= 0 {
        cands.truncate((winner + 1) as usize);
        cands.push(cands[winner as usize]);
        let (kb2, ..) = kernel_scan(&mut backing, &cands, s);
        assert_eq!(kb2, winner, "ties go to the earliest traversal row");
    }
    // All-miss and empty inputs answer the reference's null.
    let misses = vec![cand(1000.0, 0.0, 300.0, 0.0), cand(0.0, 0.0, 0.4, 0.0)];
    assert_eq!(kernel_scan(&mut backing, &misses, s).0, ref_scan(s, &misses).0);
    assert_eq!(kernel_scan(&mut backing, &[], s).0, -1);
}

#[test]
fn threat_scan_matches_a_seeded_sweep() {
    let mut seed = 0x2545_F491u64;
    let mut rnd = move || {
        seed ^= seed << 13;
        seed ^= seed >> 7;
        seed ^= seed << 17;
        (seed as f64) / (u64::MAX as f64)
    };
    let mut backing = Vec::new();
    for _ in 0..4000 {
        let s = ((rnd() - 0.5) * 9000.0, (rnd() - 0.5) * 9000.0, (rnd() - 0.5) * 400.0, (rnd() - 0.5) * 400.0);
        let n = 1 + (rnd() * 8.0) as usize;
        let cands: Vec<Cand> = (0..n)
            .map(|_| Cand {
                x: (rnd() - 0.5) * 10000.0,
                y: (rnd() - 0.5) * 10000.0,
                vx: (rnd() - 0.5) * 4000.0,
                vy: (rnd() - 0.5) * 4000.0,
                life: if rnd() < 0.1 { f64::NAN } else { rnd() * 3.0 },
                pad: if rnd() < 0.05 { -0.0 } else { rnd() * 30.0 },
                scale: if rnd() < 0.1 { f64::NAN } else if rnd() < 0.1 { 4.0 } else { rnd() * 8.0 },
            })
            .collect();
        let (kb, kt, kx, ky) = kernel_scan(&mut backing, &cands, s);
        let (rb, rt, rx, ry) = ref_scan(s, &cands);
        assert_eq!(kb, rb);
        assert!(same(kt, rt) && same(kx, rx) && same(ky, ry));
    }
}

#[test]
fn evade_core_matches_every_branch() {
    let t = EuclideanHypot;
    let cases: Vec<(f64, f64, f64, f64, f64, f64, f64, f64, bool, f64)> = vec![
        // p_vx p_vy threat_x threat_y s_vx s_vy evade_x evade_y committed odd_id
        (300.0, 400.0, 60.0, 80.0, 0.0, 0.0, 0.0, 0.0, false, 0.0), // offset branch
        (-300.0, 400.0, 60.0, 80.0, 0.0, 0.0, 0.0, 0.0, false, 1.0),
        (0.0, 0.0, 60.0, 80.0, 30.0, 40.0, 0.0, 0.0, false, 1.0),   // hypot 0 → 1, drift branch
        (f64::NAN, f64::NAN, 60.0, 80.0, 30.0, 40.0, 0.0, 0.0, false, 1.0), // NaN hypot → 1, parity
        (100.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, true, 0.0),      // committed dot 0 → +1
        (100.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, -1.0, true, 0.0),     // committed dot -1 → -1
        (100.0, 0.0, 0.0, 0.0, 0.0, 0.0, f64::NAN, f64::NAN, true, 0.0), // NaN dot → -1
        (0.0, -200.0, 5.0, -60.0, 0.0, 0.0, 0.0, 0.0, false, 2.0),  // offset |x|<=1 → parity even
        (200.0, 5.0, -40.0, 0.4, 0.0, 0.0, 0.0, 0.0, false, 3.0),   // drift branch
    ];
    for (i, c) in cases.iter().enumerate() {
        let (rn, rx, rs) = ref_evade(&t, c.0, c.1, c.2, c.3, c.4, c.5, c.6, c.7, c.8, c.9);
        let parity = c.9 % 2.0;
        let (kn, ky, ks) = combat::evade_core(
            &t,
            c.0,
            c.1,
            c.2,
            c.3,
            c.4,
            c.5,
            c.6,
            c.7,
            c.8,
            parity != 0.0 && !parity.is_nan(),
        );
        assert!(same(rn, kn) && same(rx, ky) && same(rs, ks), "evade case {i}");
    }
}

#[test]
fn reinforce_scan_matches_the_transcription() {
    // A 24×18 hull: part 0 is a 1×1 frame island cluster, part 1 armor,
    // part 2 a 2×1 heavy piece (so its cells fail the single-cell bit), the
    // rest of the grid empty (-1). One bridge far from the dense centre.
    let w = 24i32;
    let h = 18i32;
    let mut cells = vec![-1i32; (w * h) as usize];
    let mut set = |x: i32, y: i32, v: i32| cells[(x + y * w) as usize] = v;
    for y in 4..14 {
        for x in 6..18 {
            set(x, y, 0);
        }
    }
    set(18, 6, 1);
    set(18, 7, 1);
    set(19, 8, 2);
    set(20, 8, 2);
    set(3, 3, 1); // an isolated structural block pair corner
    let bits = vec![
        part_bits::STRUCTURAL | part_bits::SINGLE_CELL, // 0: frame 1×1
        part_bits::STRUCTURAL | part_bits::SINGLE_CELL, // 1: armor 1×1
        part_bits::STRUCTURAL,                          // 2: heavy, 2×1 → no single bit
    ];
    let mut backing = Vec::new();
    for (has_bridge, bx, by) in [(false, 0.0, 0.0), (true, 11.0, 9.0), (true, 12.5, 10.5), (true, 2.0, 2.0)] {
        let kernel = kernel_reinforce(&mut backing, &cells, &bits, w, h, has_bridge, bx, by);
        let reference = ref_reinforce(&EuclideanHypot, &cells, &bits, w, h, has_bridge, bx, by);
        assert_eq!(kernel, reference, "bridge ({has_bridge}, {bx}, {by})");
    }
    // With no structural bits there is no slot at all.
    let zeros = vec![0i32; bits.len()];
    assert_eq!(kernel_reinforce(&mut backing, &cells, &zeros, w, h, false, 0.0, 0.0), None);
    // Degenerate dimensions scan nothing, exactly like the reference loops.
    let tiny_cells = vec![-1i32; 4];
    assert_eq!(kernel_reinforce(&mut backing, &tiny_cells, &bits, 2, 2, false, 0.0, 0.0), None);
    assert_eq!(kernel_reinforce(&mut backing, &tiny_cells, &bits, 0, 0, true, 0.0, 0.0), None);
}

#[test]
fn reinforce_scan_ties_keep_the_first_scan_position() {
    // A 50×5 hull whose filled 1..49 × 1..3 block gives every legal window
    // the same neighbour count, so cost depends only on |x+1-0.34·w| and
    // |y+1-0.5·h|. With 0.34·50 = 17 the windows at x = 15 and x = 17 tie,
    // as do rows y = 1 and y = 2; the window at x = 16 — the unique strict
    // minimum — is made illegal by duplicating one corner's part index, so
    // the row-major scan must award the win to the very first tied
    // position, (15, 1). Each cell is its own 1×1 structural part.
    let w = 50i32;
    let h = 5i32;
    let id = |x: i32, y: i32| (y - 1) * 49 + (x - 1);
    let mut cells = vec![-1i32; (w * h) as usize];
    for y in 1..4 {
        for x in 1..50 {
            cells[(x + y * w) as usize] = id(x, y);
        }
    }
    // Duplicate the (16, y) corner into (17, y) on both rows: the windows at
    // x = 16 fail the four-distinct-indices rule; the cells stay filled for
    // neighbour counts.
    cells[(17 + 1 * w) as usize] = id(16, 1);
    cells[(17 + 2 * w) as usize] = id(16, 2);
    let bits = vec![part_bits::STRUCTURAL | part_bits::SINGLE_CELL; 147];
    let mut backing = Vec::new();
    let kernel = kernel_reinforce(&mut backing, &cells, &bits, w, h, false, 0.0, 0.0);
    let reference = ref_reinforce(&EuclideanHypot, &cells, &bits, w, h, false, 0.0, 0.0);
    assert_eq!(kernel, reference);
    assert_eq!(kernel, Some((15, 1, [id(15, 1), id(16, 1), id(15, 2), id(16, 2)])));
}
