//! Host-side ports of the JavaScript references for the v2 kernels, used to
//! pin the Rust ports before a WebAssembly artifact is built from them.
//!
//! These tests transcribe the shipped JavaScript (the `gridComponents`
//! neighbour order, the `DataView` conversion rules, the strict base64 shape)
//! directly. The bit-exact gate against the *shipped* code lives in
//! `tools/regress_rust_v2_kernels.mjs`; this file exists so `cargo test` —
//! which runs before every artifact build — fails on an obvious drift without
//! needing Node, and so the rules are written down next to the code.

use vf_kernels::codec::{b64_decode, b64_encode, le, le_size, typed_le, DECODE_INVALID, DECODE_LENGTH, DECODE_OK};
use vf_kernels::js::HostJsMath;
use vf_kernels::lead::{fighter_slot, fighter_step, intercept_time};
use vf_kernels::topology::components;

/// `Object.is` over Float64 bit patterns.
fn same(a: f64, b: f64) -> bool {
    if a.is_nan() {
        b.is_nan()
    } else {
        a.to_bits() == b.to_bits()
    }
}

/// A direct transcription of `components` in `06-v2-core.js` returning owned
/// groups, written without borrowing tricks so the kernel can be diffed against
/// the reference the JavaScript itself describes.
fn reference_components(mat: &[u8], nx: i32, ny: i32, nz: i32) -> Vec<Vec<usize>> {
    let n = mat.len();
    let plane = (nx.wrapping_mul(ny)) as usize;
    let mut seen = vec![0u8; n];
    let mut queue = vec![0i32; n.max(1)];
    let mut groups: Vec<Vec<usize>> = Vec::new();
    for start in 0..n {
        if mat[start] == 0 || seen[start] != 0 {
            continue;
        }
        let mut head = 0usize;
        let mut tail = 1usize;
        queue[0] = start as i32;
        seen[start] = 1;
        let mut cells: Vec<usize> = Vec::new();
        while head < tail {
            let k = queue[head] as usize;
            head += 1;
            cells.push(k);
            let z = k / plane;
            let rem = k - z * plane;
            let y = rem / nx as usize;
            let x = rem - y * nx as usize;
            let mut try_push = |q: usize| {
                if mat[q] != 0 && seen[q] == 0 {
                    seen[q] = 1;
                    queue[tail] = q as i32;
                    tail += 1;
                }
            };
            if x != 0 {
                try_push(k - 1);
            }
            if x < nx as usize - 1 {
                try_push(k + 1);
            }
            if y != 0 {
                try_push(k - nx as usize);
            }
            if y < ny as usize - 1 {
                try_push(k + nx as usize);
            }
            if z != 0 {
                try_push(k - plane);
            }
            if z < nz as usize - 1 {
                try_push(k + plane);
            }
        }
        groups.push(cells);
    }
    groups
}

fn kernel_components(mat: &[u8], nx: i32, ny: i32, nz: i32) -> Vec<Vec<usize>> {
    let n = mat.len();
    let mut seen = vec![0u8; n];
    let mut queue = vec![0i32; n.max(1)];
    let mut counts = vec![0u32; n / 2 + 4];
    let mut cells = vec![0u32; n + 1];
    let groups = components(mat, nx, ny, nz, &mut seen, &mut queue, &mut counts, &mut cells);
    let mut at = 0usize;
    (0..groups)
        .map(|g| {
            let size = counts[g] as usize;
            let slice = cells[at..at + size].iter().map(|&c| c as usize).collect();
            at += size;
            slice
        })
        .collect()
}

#[test]
fn components_match_the_ordered_reference() {
    let mut seed = 49174u32;
    let mut random = || {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (seed >> 8) as f64 / 16777216.0
    };
    for _ in 0..400 {
        let nx = 1 + (random() * 15.0) as i32;
        let ny = 1 + (random() * 12.0) as i32;
        let nz = 1 + (random() * 8.0) as i32;
        let n = (nx * ny * nz) as usize;
        let mat: Vec<u8> = (0..n).map(|_| if random() < 0.55 { 1 } else { 0 }).collect();
        assert_eq!(kernel_components(&mat, nx, ny, nz), reference_components(&mat, nx, ny, nz));
    }
    // The shipped assertion case: two single-cell islands.
    let mat = vec![1u8, 0, 0, 1];
    assert_eq!(kernel_components(&mat, 2, 2, 1), vec![vec![0usize], vec![3usize]]);
}

#[test]
fn components_reject_nothing_the_reference_accepts_on_solid_and_empty_volumes() {
    // One fully solid volume is exactly one group; the cell order inside it is
    // the BFS visit order (0,1,4,12,… for a 4×3×2 box), which the reference
    // transcription pins. An empty volume is no groups at all.
    let solid = vec![7u8; 4 * 3 * 2];
    let groups = kernel_components(&solid, 4, 3, 2);
    assert_eq!(groups, reference_components(&solid, 4, 3, 2));
    assert_eq!(groups.len(), 1);
    assert_eq!(groups[0].len(), 24);
    assert_eq!(groups[0][..4], [0, 1, 4, 12]);
    let empty = vec![0u8; 4 * 3 * 2];
    assert_eq!(kernel_components(&empty, 4, 3, 2), Vec::<Vec<usize>>::new());
}

#[test]
fn intercept_time_matches_the_reference_values() {
    // From tools/regress_v2_core.cjs: closing at half the range, and the
    // quadratic solution for a crossing course.
    assert!(same(intercept_time(100.0, 0.0, 0.0, 0.0, 200.0), 0.5));
    assert!((intercept_time(100.0, 0.0, 50.0, 0.0, 200.0) - 2.0 / 3.0).abs() < 1e-12);
    // The clamps are the documented contract: always within [0.08, 2.2] once
    // the quadratic resolves, and always finite for finite input.
    for dx in [-2400.0, -7.5, 0.0, 7.5, 2400.0] {
        for dy in [-900.0, 0.0, 900.0] {
            for speed in [0.5, 1.0, 240.0, 4000.0] {
                let t = intercept_time(dx, dy, 33.0, -21.0, speed);
                assert!(t.is_finite(), "finite inputs produced {t}");
            }
        }
    }
    // NaN in, NaN out — except where the reference's own control flow routes
    // around it: a NaN velocity makes `a` and the discriminant NaN, so the
    // quadratic is skipped and the plain-range fallback (which reads only the
    // distance and the speed) still answers. Measured against the shipped code,
    // not assumed: `interceptTime(100,0,NaN,0,200) === 0.5`.
    assert!(intercept_time(f64::NAN, 0.0, 0.0, 0.0, 200.0).is_nan());
    assert!(same(intercept_time(100.0, 0.0, f64::NAN, 0.0, 200.0), 0.5));
    assert!(intercept_time(100.0, 0.0, 0.0, 0.0, f64::NAN).is_nan());
    // An infinite distance reaches the discriminant as +Inf, the roots as NaN,
    // and lands on the fallback clamped to 2.2 (`inf -> 2.2` in the shipped code).
    assert!(same(intercept_time(f64::INFINITY, 0.0, 0.0, 0.0, 200.0), 2.2));
}

fn pilot_slots(vx: f64, vy: f64, now: f64, interval: f64, turn: f64, emergency: bool, bearing: f64, turn_sign: f64, turn_until: f64) -> [f64; 14] {
    let mut p = [0.0f64; 14];
    p[fighter_slot::VX / 8] = vx;
    p[fighter_slot::VY / 8] = vy;
    p[fighter_slot::NOW / 8] = now;
    p[fighter_slot::INTERVAL / 8] = interval;
    p[fighter_slot::TURN / 8] = turn;
    p[fighter_slot::EMERGENCY / 8] = if emergency { 1.0 } else { 0.0 };
    p[fighter_slot::BEARING / 8] = bearing;
    p[fighter_slot::TURN_SIGN / 8] = turn_sign;
    p[fighter_slot::TURN_UNTIL / 8] = turn_until;
    p
}

#[test]
fn fighter_step_homes_the_bearing_on_emergency_and_slow_flight() {
    let m = HostJsMath;
    let mut p = pilot_slots(5.0, 7.0, 1.0, 0.05, 5.0, true, 0.0, 1.0, 2.0);
    fighter_step(&m, &mut p);
    assert!(same(p[fighter_slot::OUT_VX / 8], 5.0));
    assert!(same(p[fighter_slot::OUT_VY / 8], 7.0));
    assert!(same(p[fighter_slot::OUT_BEARING / 8], 7.0f64.atan2(5.0)));
    assert!(same(p[fighter_slot::OUT_TURN_SIGN / 8], 0.0));
    assert!(same(p[fighter_slot::OUT_TURN_UNTIL / 8], 1.0));
    // Slow flight takes the same branch (speed < 0.5).
    let mut slow = pilot_slots(0.1, 0.4, 3.0, 0.05, 5.0, false, 0.7, 0.0, 0.0);
    fighter_step(&m, &mut slow);
    assert!(same(slow[fighter_slot::OUT_VX / 8], 0.1));
    assert!(same(slow[fighter_slot::OUT_TURN_UNTIL / 8], 3.0));
}

#[test]
fn fighter_step_is_bounded_and_keeps_speed() {
    let m = HostJsMath;
    let mut bearing = 0.0f64;
    let mut turn_sign = 1.0f64;
    let mut turn_until = 2.0f64;
    let mut previous = 0.0f64;
    // The target course is atan2(100, -100) = 3π/4, reached counter-clockwise
    // from bearing 0; the reference clamps to ±(turn · interval) = ±0.25 and
    // always turns *toward* the course, so bearing must be non-decreasing.
    let desired: f64 = 100.0f64.atan2(-100.0);
    for i in 0..120 {
        let mut p = pilot_slots(-100.0, 100.0, i as f64 / 60.0, 0.05, 5.0, false, bearing, turn_sign, turn_until);
        fighter_step(&m, &mut p);
        bearing = p[fighter_slot::OUT_BEARING / 8];
        turn_sign = p[fighter_slot::OUT_TURN_SIGN / 8];
        turn_until = p[fighter_slot::OUT_TURN_UNTIL / 8];
        let speed_out = (p[fighter_slot::OUT_VX / 8] * p[fighter_slot::OUT_VX / 8] + p[fighter_slot::OUT_VY / 8] * p[fighter_slot::OUT_VY / 8]).sqrt();
        let speed_in = ((-100.0f64).powi(2) + 100.0f64.powi(2)).sqrt();
        assert!((speed_out - speed_in).abs() <= speed_in * 1e-12, "step {i} changed |v| by more than rounding");
        assert!((bearing - previous).abs() <= 0.2500000001, "step {i} turned {bearing} from {previous}");
        // Turning toward the course; the final approach may shave a rounding
        // unit off the bearing through the atan2 round-trip, hence the epsilon.
        assert!(bearing >= previous - 1e-9, "step {i} turned away from the course ({bearing} < {previous})");
        previous = bearing;
    }
    assert!((bearing - desired).abs() < 1e-12, "never arrived at the course: {bearing} vs {desired}");
}

#[test]
fn fighter_step_lands_exactly_on_the_course_when_unclamped() {
    // With turn · interval larger than the heading error the clamp is inactive
    // and one step must land exactly on the desired bearing — this pins the
    // clamp orientation (a mirrored min/max turns the wrong way instead).
    let m = HostJsMath;
    let course = 0.35f64;
    let mut p = pilot_slots(
        course.cos() * 100.0,
        course.sin() * 100.0,
        1.0,
        0.05,
        40.0,
        false,
        0.3, // bearing 0.3, error 0.05, clamp ±2.0
        0.0,
        0.0,
    );
    fighter_step(&m, &mut p);
    let bearing = p[fighter_slot::OUT_BEARING / 8];
    // The exact landing value is `0.3 + atan2(sin Δ, cos Δ)`; assert within a
    // rounding tolerance (the bit-exact contract is enforced by the Node parity
    // gate against the shipped JavaScript). A mirrored clamp would land the
    // bearing 2.0 rad the *other* way, far outside this tolerance.
    assert!((bearing - course).abs() < 1e-12, "landed at {bearing}, course is {course}");
    let speed = (course.cos() * 100.0).hypot(course.sin() * 100.0);
    assert!((p[fighter_slot::OUT_VX / 8] - course.cos() * speed).abs() < 1e-9);
    assert!((p[fighter_slot::OUT_VY / 8] - course.sin() * speed).abs() < 1e-9);
}

#[test]
fn base64_round_trips_every_length() {
    let mut seed = 24601u32;
    let mut random = || {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (seed >> 8) as u8
    };
    for len in 0..=260usize {
        let bytes: Vec<u8> = (0..len).map(|_| random()).collect();
        let mut text = vec![0u8; (len + 2) / 3 * 4];
        assert!(b64_encode(&bytes, &mut text), "encode needed more room at len {len}");
        let mut back = vec![0u8; len];
        assert_eq!(b64_decode(&text, &mut back), DECODE_OK, "decode failed at len {len}");
        assert_eq!(back, bytes, "round trip changed bytes at len {len}");
    }
}

#[test]
fn base64_matches_known_vectors() {
    let cases: [(&[u8], &str); 5] = [
        (b"", ""),
        (b"f", "Zg=="),
        (b"fo", "Zm8="),
        (b"foo", "Zm9v"),
        (b"foob", "Zm9vYg=="),
    ];
    for (bytes, expect) in cases {
        let mut text = vec![0u8; (bytes.len() + 2) / 3 * 4];
        assert!(b64_encode(bytes, &mut text));
        assert_eq!(std::str::from_utf8(&text).unwrap(), expect);
    }
}

#[test]
fn base64_rejects_exactly_what_the_reference_rejects() {
    // (text, expected status). Rules: length % 4, body alphabet, padding only
    // at the very end; then the declared byte count.
    let cases = [
        ("A", DECODE_INVALID), // length
        ("A/", DECODE_INVALID),
        ("Zg=A", DECODE_INVALID), // '=' not at the end of the whole text
        ("A=/A", DECODE_INVALID), // group-internal '=' (atob would tolerate it)
        ("====", DECODE_INVALID), // all-padding body
        ("Z?9v", DECODE_INVALID), // illegal alphabet byte
        ("Zm9v", DECODE_OK), // 3 bytes declared
    ];
    for (text, status) in cases {
        let declared = match status {
            DECODE_OK => 3,
            _ => 3, // any plausible declaration; the structural failure comes first
        };
        let mut out = vec![0u8; declared];
        assert_eq!(b64_decode(text.as_bytes(), &mut out), status, "status for {text:?}");
    }
    // Declared length that disagrees with the text.
    let mut out = vec![0u8; 5];
    assert_eq!(b64_decode(b"Zm9v", &mut out), DECODE_LENGTH);
}

fn encode_round_trip(code: i32, values: &[f64]) -> Vec<f64> {
    let size = le_size(code);
    let mut bytes = vec![0u8; values.len() * size];
    unsafe {
        typed_le(code, true, values.as_ptr() as *const u8, bytes.as_mut_ptr(), values.len());
        let mut back = vec![0f64; values.len()];
        typed_le(code, false, bytes.as_ptr(), back.as_mut_ptr() as *mut u8, values.len());
        back
    }
}

#[test]
fn typed_le_matches_the_dataview_rules() {
    // Widths: every encoding must reproduce the little-endian bytes a DataView
    // writes for the same element.
    let u16s = [0.0f64, 65535.0, 256.0, -1.0, -32769.0, f64::NAN, 1e30, f64::INFINITY, -0.0];
    let mut bytes = vec![0u8; u16s.len() * 2];
    unsafe { typed_le(le::U16, true, u16s.as_ptr() as *const u8, bytes.as_mut_ptr(), u16s.len()) };
    let expect: Vec<u16> = u16s
        .iter()
        .map(|&v| {
            // ECMAScript ToUint16, the DataView rule.
            if !v.is_finite() || v == 0.0 {
                0
            } else {
                let t = v.trunc();
                let m = ((t % 65536.0) + 65536.0) % 65536.0;
                m as u16
            }
        })
        .collect();
    for (i, &e) in expect.iter().enumerate() {
        assert_eq!([bytes[i * 2], bytes[i * 2 + 1]], [e as u8, (e >> 8) as u8], "u16 element {i} = {}", u16s[i]);
    }

    // f32 rounding is round-to-nearest-even with overflow to infinity, i.e.
    // exactly Math.fround (this is the value that exposes double rounding:
    // the halfway point between 1 and nextafter(f32,inf)).
    let f32_cases = [1.0f64, 1.0000000596046448, 1.0000000298023224, 3.4028235677973366e38, -0.0, std::f64::consts::PI];
    let round = encode_round_trip(le::F32, &f32_cases);
    for (i, &v) in f32_cases.iter().enumerate() {
        let as32 = v as f32;
        assert!(same(round[i], as32 as f64), "f32 element {i}: {} -> {}", v, round[i]);
        if v == -0.0 {
            assert!(round[i].is_sign_negative(), "-0 must stay -0");
        }
    }

    // u32 wraps modulo 2^32 (a saturating cast would pin 2^32 to u32::MAX).
    let u32s = [4294967296.0f64, 4294967297.0, -1.0, -4294967295.0];
    let round = encode_round_trip(le::U32, &u32s);
    assert!(same(round[0], 0.0));
    assert!(same(round[1], 1.0));
    assert!(same(round[2], 4294967295.0));
    assert!(same(round[3], 1.0));

    // f64 is bit-preserving, signed zero included.
    let f64s = [-0.0f64, std::f64::consts::PI, 1e-300, f64::MAX, f64::NAN];
    let round = encode_round_trip(le::F64, &f64s);
    for i in 0..f64s.len() {
        assert!(same(round[i], f64s[i]), "f64 element {i}");
    }

    // i8 keeps two's complement through the byte path.
    let i8s = [-128.0f64, 127.0, -1.0, 255.0];
    let round = encode_round_trip(le::I8, &i8s);
    assert!(same(round[0], -128.0) && same(round[1], 127.0) && same(round[2], -1.0) && same(round[3], -1.0));
}
