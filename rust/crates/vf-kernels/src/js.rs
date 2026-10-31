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

// The transcendental operations `Math.atan2`, `Math.sin`, `Math.cos` and
// `Math.exp` are not wasm instructions, and no Rust implementation is
// guaranteed to return the value this browser returns. Like `Math.hypot`, they
// are therefore imported under deliberate names: LLVM recognises a declaration
// called `atan2`, `sin`, `cos` or `exp` as the corresponding libc libcall and
// expands it into its own formula, which is not the value the browser
// computes. The `exact*` names keep them opaque imports, and
// `tools/build_rust_wasm.mjs` asserts the import set, so the shipped kernel
// and the JavaScript fallback agree by computing through the identical host
// function rather than by approximating it. The import module is explicit
// because rustc links wasm with `--no-implicit-imports`: a bare declaration
// would fail the link instead of silently landing in `env`.
#[cfg(target_arch = "wasm32")]
#[link(wasm_import_module = "vf")]
extern "C" {
    #[link_name = "exactHypot"]
    fn imported_hypot(x: f64, y: f64) -> f64;
    #[link_name = "exactAtan2"]
    fn imported_atan2(y: f64, x: f64) -> f64;
    #[link_name = "exactSin"]
    fn imported_sin(x: f64) -> f64;
    #[link_name = "exactCos"]
    fn imported_cos(x: f64) -> f64;
    #[link_name = "exactExp"]
    fn imported_exp(x: f64) -> f64;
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

/// The transcendental host maths the fighter-turn kernel needs. Identical in
/// rule to [`Hypot`]: the shipped WebAssembly supplies the browser's own
/// `Math.atan2`/`Math.sin`/`Math.cos`/`Math.exp` through the `vf.exact*`
/// imports, so the kernel and the JavaScript fallback path call the same host
/// implementation.
pub trait Trig: Hypot {
    /// `Math.atan2(y, x)` as the host computes it.
    fn atan2(&self, y: f64, x: f64) -> f64;
    /// `Math.sin(x)` as the host computes it.
    fn sin(&self, x: f64) -> f64;
    /// `Math.cos(x)` as the host computes it.
    fn cos(&self, x: f64) -> f64;
    /// `Math.exp(x)` as the host computes it (the thruster spin damping).
    fn exp(&self, x: f64) -> f64;
}

/// Borrowed and mutable borrows of a `Trig` are themselves `Trig`, mirroring the
/// `Hypot` impls.
impl<T: Trig + ?Sized> Trig for &T {
    #[inline(always)]
    fn atan2(&self, y: f64, x: f64) -> f64 {
        (*self).atan2(y, x)
    }
    #[inline(always)]
    fn sin(&self, x: f64) -> f64 {
        (*self).sin(x)
    }
    #[inline(always)]
    fn cos(&self, x: f64) -> f64 {
        (*self).cos(x)
    }
    #[inline(always)]
    fn exp(&self, x: f64) -> f64 {
        (*self).exp(x)
    }
}

/// The shipped boundary: every transcendental is the host's own function.
#[cfg(target_arch = "wasm32")]
pub struct HostJsMath;

#[cfg(target_arch = "wasm32")]
impl Hypot for HostJsMath {
    #[inline(always)]
    fn hypot(&self, x: f64, y: f64) -> f64 {
        // SAFETY: `exactHypot` is the imported `Math.hypot`, callable from any
        // state with two plain doubles and no memory access of its own.
        unsafe { imported_hypot(x, y) }
    }
}

#[cfg(target_arch = "wasm32")]
impl Trig for HostJsMath {
    #[inline(always)]
    fn atan2(&self, y: f64, x: f64) -> f64 {
        // SAFETY: imported `Math.atan2`; see `HostJsMath::hypot`.
        unsafe { imported_atan2(y, x) }
    }
    #[inline(always)]
    fn sin(&self, x: f64) -> f64 {
        // SAFETY: imported `Math.sin`; see `HostJsMath::hypot`.
        unsafe { imported_sin(x) }
    }
    #[inline(always)]
    fn cos(&self, x: f64) -> f64 {
        // SAFETY: imported `Math.cos`; see `HostJsMath::hypot`.
        unsafe { imported_cos(x) }
    }
    #[inline(always)]
    fn exp(&self, x: f64) -> f64 {
        // SAFETY: imported `Math.exp`; see `HostJsMath::hypot`.
        unsafe { imported_exp(x) }
    }
}

/// Host-test stand-in for the whole transcendental set. Standard-library
/// `atan2`/`sin`/`cos`/`exp` round differently from V8's fdlibm port in rare
/// cases, so host tests exercise control flow and invariants with these; the
/// shipped wasm build imports the browser functions and is held to bit-exact
/// parity by `tools/regress_rust_v2_kernels.mjs`.
#[cfg(not(target_arch = "wasm32"))]
pub struct HostJsMath;

#[cfg(not(target_arch = "wasm32"))]
impl Hypot for HostJsMath {
    #[inline(always)]
    fn hypot(&self, x: f64, y: f64) -> f64 {
        x.hypot(y)
    }
}

#[cfg(not(target_arch = "wasm32"))]
impl Trig for HostJsMath {
    #[inline(always)]
    fn atan2(&self, y: f64, x: f64) -> f64 {
        y.atan2(x)
    }
    #[inline(always)]
    fn sin(&self, x: f64) -> f64 {
        x.sin()
    }
    #[inline(always)]
    fn cos(&self, x: f64) -> f64 {
        x.cos()
    }
    #[inline(always)]
    fn exp(&self, x: f64) -> f64 {
        x.exp()
    }
}

/// `Math.sign`: `NaN` for NaN, `+0`/`-0` preserved with their sign, `1`/`-1`
/// otherwise. The `+0` and `-0` cases are why this is spelled out: the spec
/// returns the *argument* for signed zero, so `Math.sign(-0)` is `-0`, and the
/// fighter-turn kernel compares that value against a stored turn sign.
#[inline(always)]
pub fn sign(x: f64) -> f64 {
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
