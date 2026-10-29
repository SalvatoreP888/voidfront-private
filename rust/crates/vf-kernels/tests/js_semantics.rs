//! The JavaScript arithmetic rules the kernels depend on.
//!
//! The shipped WebAssembly is held to bit-exact parity by
//! `tools/regress_rust_kernels.mjs`, including NaN, signed-zero and infinite
//! records. That gate compares against the reference module, so it catches a
//! drift in these helpers only after a full toolchain build. These host tests
//! pin the same rules directly, and they exist because stable Rust cannot be
//! asked for the bare wasm `f64.max`/`f64.min` instructions: neither
//! `core::arch::wasm32::f64_max` nor wasm inline assembly is stable, so the
//! semantics are written out here and must keep matching the ECMAScript
//! `Number::max`/`Number::min` results by inspection as well as by test.

use vf_kernels::js::{abs, fmax, fmin, floor, sqrt};

/// Asserts equality where `+0` and `-0` are different values, the way
/// `Object.is` and the parity gate treat them.
fn same(actual: f64, expected: f64) -> bool {
    !actual.is_nan() && !expected.is_nan() && actual.to_bits() == expected.to_bits()
        || actual.is_nan() && expected.is_nan()
}

#[track_caller]
fn check(name: &str, actual: f64, expected: f64) {
    assert!(same(actual, expected), "{name}: got {actual} ({0:#x}), expected {expected} ({1:#x})",
        actual.to_bits(), expected.to_bits());
}

/// ECMAScript `Number::max`: NaN propagates from either operand, mixed signed
/// zero resolves to `+0`, two `-0` stay `-0`, otherwise the greater value. This
/// is also exactly what the wasm `f64.max` reduction the reference module emits
/// returns, which is why the port has to reproduce it rather than use
/// `f64::max` (whose NaN rule is the opposite).
#[test]
fn max_matches_javascript() {
    let nan = f64::NAN;
    let cases: [(f64, f64, f64); 16] = [
        (1.0, 2.0, 2.0),
        (2.0, 1.0, 2.0),
        (-1.0, -2.0, -1.0),
        (5.5, 5.5, 5.5),
        (0.0, -0.0, 0.0),
        (-0.0, 0.0, 0.0),
        (-0.0, -0.0, -0.0),
        (0.0, 0.0, 0.0),
        (0.0, -1.0, 0.0),
        (-0.0, 1.0, 1.0),
        (f64::INFINITY, 1.7976931348623157e308, f64::INFINITY),
        (f64::NEG_INFINITY, -1.7976931348623157e308, -1.7976931348623157e308),
        (f64::INFINITY, f64::NEG_INFINITY, f64::INFINITY),
        (nan, 1.0, nan),
        (1.0, nan, nan),
        (nan, nan, nan),
    ];
    for (index, (a, b, expected)) in cases.into_iter().enumerate() {
        if expected.is_nan() {
            assert!(fmax(a, b).is_nan(), "max case {index}: {a} vs {b} should be NaN");
        } else {
            check(&format!("max case {index}"), fmax(a, b), expected);
        }
    }
}

/// ECMAScript `Number::min`: the mirror image, with `-0` winning over `+0`.
#[test]
fn min_matches_javascript() {
    let nan = f64::NAN;
    let cases: [(f64, f64, f64); 14] = [
        (1.0, 2.0, 1.0),
        (2.0, 1.0, 1.0),
        (-1.0, -2.0, -2.0),
        (5.5, 5.5, 5.5),
        (0.0, -0.0, -0.0),
        (-0.0, 0.0, -0.0),
        (0.0, 0.0, 0.0),
        (-0.0, -0.0, -0.0),
        (0.0, 1.0, 0.0),
        (-0.0, -1.0, -1.0),
        (f64::NEG_INFINITY, -1.7976931348623157e308, f64::NEG_INFINITY),
        (f64::INFINITY, 1.7976931348623157e308, 1.7976931348623157e308),
        (nan, -1.0, nan),
        (-1.0, nan, nan),
    ];
    for (index, (a, b, expected)) in cases.into_iter().enumerate() {
        if expected.is_nan() {
            assert!(fmin(a, b).is_nan(), "min case {index}: {a} vs {b} should be NaN");
        } else {
            check(&format!("min case {index}"), fmin(a, b), expected);
        }
    }
}

/// The correctly-rounded operations, which lower to the single wasm
/// `f64.sqrt`/`f64.floor`/`f64.abs` instructions the reference uses.
#[test]
fn rounding_helpers_match_their_instructions() {
    check("sqrt(2)", sqrt(2.0), 1.4142135623730951);
    check("sqrt(0)", sqrt(0.0), 0.0);
    check("sqrt(-0)", sqrt(-0.0), -0.0);
    check("floor(-0.5)", floor(-0.5), -1.0);
    check("floor(0.999)", floor(0.999), 0.0);
    check("abs(-NaN)", abs(f64::NAN), f64::NAN);
    assert!(same(abs(-0.0), 0.0), "abs removes the sign");
    // Perfect squares are exact, so the kernel's `root == 0.0` guard is the only
    // way a distance can reach its zero-distance fallback.
    check("sqrt(2^52)", sqrt(4503599627370496.0), 67108864.0);
}
