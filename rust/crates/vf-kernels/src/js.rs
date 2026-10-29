//! Floating-point primitives with JavaScript/WebAssembly semantics.
//!
//! The kernels must reproduce the reference bit-for-bit, so plain Rust helpers
//! are not enough on their own:
//!
//! * Rust's `f64::max`/`f64::min` compile to LLVM `maxnum`/`minnum`, which
//!   *ignore* a NaN operand. JavaScript's `Math.max`/`Math.min` and the wasm
//!   `f64.max`/`f64.min` instructions propagate NaN, and they resolve mixed
//!   signed zero in favour of the greater (`+0`) or lesser (`-0`) value. Both
//!   helpers below reproduce the reference rules on every target; the wasm
//!   backend cannot be asked for the bare instruction on stable Rust (neither
//!   `core::arch::wasm32::f64_max` nor wasm inline assembly is stable), so the
//!   semantics are spelled out rather than delegated.
//! * `f64::sqrt` and `f64::floor` lower to LLVM `sqrt.f64`/`floor.f64`, which
//!   the wasm backend emits as the `f64.sqrt`/`f64.floor` instructions — the
//!   same operations `Math.sqrt` and `Math.floor` perform, correctly rounded.
//! * `Math.hypot` is not a wasm instruction. The reference keeps the browser's
//!   own implementation behind an import, and so does this port (see
//!   [`Hypot`]); a native stand-in exists only so host tests can run.

/// `Math.max`: NaN propagates, `max(-0, +0)` is `+0`, otherwise the greater
/// value. Mirrors the wasm `f64.max` reduction the reference relies on.
#[inline(always)]
pub fn fmax(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        return f64::NAN;
    }
    if a > b {
        return a;
    }
    if b > a {
        return b;
    }
    // Equal magnitudes, including signed zero: the reference keeps the +0 when
    // the two are mixed, and falls through to its second operand otherwise.
    if a == 0.0 && b == 0.0 {
        return if a.is_sign_negative() && b.is_sign_negative() {
            -0.0
        } else {
            0.0
        };
    }
    b
}

/// `Math.min`: NaN propagates, `min(-0, +0)` is `-0`, otherwise the lesser
/// value. Mirrors the wasm `f64.min` reduction the reference relies on.
#[inline(always)]
pub fn fmin(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        return f64::NAN;
    }
    if a < b {
        return a;
    }
    if b < a {
        return b;
    }
    if a == 0.0 && b == 0.0 {
        return if a.is_sign_negative() || b.is_sign_negative() {
            -0.0
        } else {
            0.0
        };
    }
    b
}

// The two correctly-rounded operations the kernels need. WebAssembly has both as
// single instructions (`f64.sqrt`, `f64.floor`) and no standard library, so the
// wasm build names the libm symbols and leaves the backend to lower them: the
// import set is asserted by `tools/build_rust_wasm.mjs`, so a toolchain that
// emitted a call instead of the instruction would fail the build instead of
// quietly shipping a kernel that round-trips every distance through JavaScript.
#[cfg(target_arch = "wasm32")]
extern "C" {
    #[link_name = "sqrt"]
    fn libm_sqrt(x: f64) -> f64;
    #[link_name = "floor"]
    fn libm_floor(x: f64) -> f64;
}

/// `Math.sqrt`, one-for-one with the wasm `f64.sqrt` instruction.
#[cfg(target_arch = "wasm32")]
#[inline(always)]
pub fn sqrt(a: f64) -> f64 {
    // SAFETY: correctly-rounded arithmetic over one value, no memory access.
    unsafe { libm_sqrt(a) }
}

/// `Math.floor`, one-for-one with the wasm `f64.floor` instruction.
#[cfg(target_arch = "wasm32")]
#[inline(always)]
pub fn floor(a: f64) -> f64 {
    // SAFETY: arithmetic over one value, no memory access.
    unsafe { libm_floor(a) }
}

/// `Math.sqrt`. Host test builds use the standard-library method, which is the
/// correctly-rounded hardware square root on every supported host.
#[cfg(not(target_arch = "wasm32"))]
#[inline(always)]
pub fn sqrt(a: f64) -> f64 {
    a.sqrt()
}

/// `Math.floor`, host test builds.
#[cfg(not(target_arch = "wasm32"))]
#[inline(always)]
pub fn floor(a: f64) -> f64 {
    a.floor()
}

/// `Math.abs`, one-for-one with the wasm `f64.abs` instruction (`NaN` keeps
/// propagating, only the sign bit changes).
#[inline(always)]
pub fn abs(a: f64) -> f64 {
    a.abs()
}

/// The kernel's hypot dependency. WebAssembly supplies the browser's own
/// `Math.hypot` through the `vf.hypot` import exactly as the reference does, so
/// the shipped build and the JS fallback agree by construction rather than by
/// approximation.
pub trait Hypot {
    /// `Math.hypot(x, y)` as the host computes it.
    fn hypot(&self, x: f64, y: f64) -> f64;
}

/// Borrowed and mutable borrows of a `Hypot` are themselves `Hypot`, so helpers
/// can share one hypot implementation without copying or re-monomorphizing.
impl<T: Hypot + ?Sized> Hypot for &T {
    #[inline(always)]
    fn hypot(&self, x: f64, y: f64) -> f64 {
        (*self).hypot(x, y)
    }
}

/// Host-test stand-in. Never used by the shipped WebAssembly build, which
/// imports the browser implementation instead.
pub struct EuclideanHypot;

impl Hypot for EuclideanHypot {
    #[inline(always)]
    fn hypot(&self, x: f64, y: f64) -> f64 {
        // A plain scaled hypot; good enough for invariants in host tests.
        let (ax, ay) = (abs(x), abs(y));
        let m = fmax(ax, ay);
        if m == 0.0 {
            0.0
        } else {
            let (sx, sy) = (ax / m, ay / m);
            m * sqrt(sx * sx + sy * sy)
        }
    }
}
