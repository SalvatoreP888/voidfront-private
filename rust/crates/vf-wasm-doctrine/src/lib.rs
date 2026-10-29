//! WebAssembly boundary for the fourth group of Rust kernels: the pacing
//! angular controller from `modular/js/12-battle-pacing.js` and the capital
//! line spacing, station tightening and broadside facing from
//! `modular/js/39-capital-tactics.js`.
//!
//! One artifact is embedded in both modules (`BEGIN/END GENERATED PACING WASM`
//! and `BEGIN/END GENERATED CAPITAL WASM`); each module loads it standalone,
//! so a page that ships only one of the two still gets its kernel. The host
//! bridges keep the reference JavaScript as their fallback path and call these
//! exports when the module instantiates, so the shipped behaviour is the Rust
//! port and a device without WebAssembly (or input the kernel refuses) still
//! gets the original code.
//!
//! These kernels are scalar in, scalar out — there are no bulk arrays. The two
//! exports that return a pair write their results to a fixed 32-byte scratch
//! region whose address the host passes in; the host keeps it on the page
//! above the module's own reservation (asserted below `vf_reserved_below` by
//! `tools/build_rust_wasm.mjs`) and grows memory for it exactly once at
//! instantiation, so no view the bridges hold can be detached mid-battle.
//!
//! Imports are the browser's own transcendentals — `vf.exactHypot`,
//! `vf.exactAtan2`, `vf.exactSin`, `vf.exactCos` — plus `env.abort`, exactly
//! like the V2 module: bit-exactness comes from the kernel and the JavaScript
//! fallback calling the *same* host functions, not from Rust approximating
//! them. The build gate asserts this exact import set.

#![no_std]
#![no_main]
#![forbid(unsafe_op_in_unsafe_fn)]
#![allow(unused_unsafe)]

use core::panic::PanicInfo;
use vf_kernels::HostJsMath;

// Host-provided trap; see the module doc.
#[link(wasm_import_module = "env")]
extern "C" {
    fn abort() -> !;
}

// Linker-provided end of the module's own reserved region (data, bss and stack).
extern "C" {
    static __heap_base: u8;
}

/// Bytes of linear memory the module itself reserves. Must stay below the
/// host's result scratch; `tools/build_rust_wasm.mjs` asserts it.
#[no_mangle]
pub extern "C" fn vf_reserved_below() -> i32 {
    // SAFETY: taking the address of the linker symbol, never reading the memory
    // it names.
    unsafe { core::ptr::addr_of!(__heap_base).addr() as i32 }
}

/// Identity of this module's kernel surface. Both bridges report it in
/// telemetry so a build can state which kernel actually ran, and a mismatch
/// means an embed and a bridge were built from different sources.
#[no_mangle]
pub extern "C" fn vf_doctrine_abi() -> i32 {
    1
}

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    // A panic means input the port does not expect. Hand it to the host rather
    // than trapping inside the module, so the bridge falls back to the
    // reference JavaScript instead of producing numbers nobody validated.
    // SAFETY: `abort` never returns; the host throws.
    unsafe { abort() }
}

/// Fails closed when a result region cannot be addressed at all. Deliberately
/// *not* a check against `memory.size`, for the reason documented in the V2
/// module: a folded bounds test turns an export into an abort stub that still
/// compiles. The real bound is WebAssembly's own trap, which the bridge
/// catches and falls back from; `fits` rules out the wrapped-offset writes.
#[inline(always)]
fn fits(start: i32, count: i64, stride: i32) -> bool {
    start >= 0 && count >= 0 && stride >= 0 && {
        let end = start as u64 + count as u64 * stride as u64;
        end <= u32::MAX as u64
    }
}

#[inline(always)]
fn require(ok: bool) {
    if !ok {
        // SAFETY: `abort` never returns; the host throws and falls back.
        unsafe { abort() }
    }
}

/// `Pacing.angularControl(angle, vx, vy, facing, maxSpeed, maxTurn, type, agile)`.
/// `heavy` is `profiles[type]?.hull >= 1.8` and `agile` is the caller's flag,
/// both resolved by the bridge; writes `[omega, damping]` to `out`.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn angular_control(
    angle: f64,
    vx: f64,
    vy: f64,
    facing: f64,
    max_speed: f64,
    max_turn: f64,
    heavy: i32,
    agile: i32,
    out: i32,
) {
    require(fits(out, 2, 8));
    let (omega, damping) = vf_kernels::doctrine::angular_control(
        &HostJsMath, angle, vx, vy, facing, max_speed, max_turn, heavy != 0, agile != 0,
    );
    // SAFETY: the span was bounds-checked above; the host keeps the scratch
    // region exclusive to this synchronous export.
    unsafe {
        core::slice::from_raw_parts_mut(out as usize as *mut f64, 2)[0] = omega;
        core::slice::from_raw_parts_mut(out as usize as *mut f64, 2)[1] = damping;
    }
}

/// `CapitalTactics.spacing(s, t, d, doctrine)` with the bridge having resolved
/// `doctrine?.range ?? .58` into a plain number and `guardian(s)` into a bit.
#[no_mangle]
pub extern "C" fn capital_spacing(
    s_r: f64,
    t_r: f64,
    ship_range: f64,
    doctrine_range: f64,
    guardian: i32,
) -> f64 {
    vf_kernels::doctrine::spacing(s_r, t_r, ship_range, doctrine_range, guardian != 0)
}

/// `CapitalTactics.tighten(s, t, d, doctrine, phase, base, escort)` after the
/// reference's guard clauses (`eligible(s)`, `t?.alive`, `base`,
/// `adjustable(phase)`) have passed — the bridge returns `base` untouched
/// without reaching this export when any of them fails. `escort` is the
/// reference's truthiness chain resolved to one bit; returns the changed bit
/// (1 = the reference would return a `{...base, x, y}` copy, 0 = `base`
/// itself) and writes the two coordinates to `out`.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn capital_tighten(
    s_r: f64,
    t_r: f64,
    ship_range: f64,
    doctrine_range: f64,
    base_x: f64,
    base_y: f64,
    t_x: f64,
    t_y: f64,
    guardian: i32,
    escort: i32,
    escort_x: f64,
    escort_y: f64,
    escort_r: f64,
    out: i32,
) -> i32 {
    require(fits(out, 2, 8));
    let (changed, x, y) = vf_kernels::doctrine::tighten(
        &HostJsMath, s_r, t_r, ship_range, doctrine_range, base_x, base_y, t_x, t_y,
        guardian != 0, escort != 0, escort_x, escort_y, escort_r,
    );
    // SAFETY: the span was bounds-checked above; see `angular_control`.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 2);
        slot[0] = x;
        slot[1] = y;
    }
    changed as i32
}

/// `CapitalTactics.facing(s, t, range, rotation, broadside, side)`. The bridge
/// hands `rotation` only when it is `null` (with `has_rotation` 0) or a number
/// (with `has_rotation` 1) and declines every other value to the reference, so
/// the reference's `rotation !== null` branch is reproduced exactly. Returns
/// the valid bit (0 = the reference's `null`) and writes the angle to `out`.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn capital_facing(
    s_x: f64,
    s_y: f64,
    t_x: f64,
    t_y: f64,
    range: f64,
    rotation: f64,
    has_rotation: i32,
    broadside: i32,
    side: f64,
    out: i32,
) -> i32 {
    require(fits(out, 2, 8));
    let (valid, angle) = vf_kernels::doctrine::facing(
        &HostJsMath, s_x, s_y, t_x, t_y, range, rotation, has_rotation != 0, broadside != 0, side,
    );
    // SAFETY: the span was bounds-checked above; see `angular_control`.
    unsafe {
        core::slice::from_raw_parts_mut(out as usize as *mut f64, 2)[0] = angle;
    }
    valid as i32
}
