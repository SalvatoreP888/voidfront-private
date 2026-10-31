//! WebAssembly boundary for the seventh group of Rust kernels: the tick-core
//! numerics of `modular/js/03-main.js` — the swept rock scan of
//! `updateRounds`, the elliptical shield test `rayShield`, the voxel hull
//! trace `traceHullWide`, the scalar glue of `integrateThrusters` around the
//! drive solve, and the legacy inertial integration tail.
//!
//! The artifact is embedded once, between the `BEGIN/END GENERATED TICK WASM`
//! markers of that module, which keeps the reference JavaScript as its
//! fallback path and calls these exports when the module instantiates, so
//! the shipped behaviour is the Rust port and a device without WebAssembly
//! (or input the kernel refuses) still gets the original code.
//!
//! `tk_rocks` answers the rock-family `segCircle` scan over the packed rows
//! the host gathered in its own traversal order; `tk_shield` answers
//! `rayShield` with its bank and ward state staged by the bridge;
//! `tk_hulltrace` answers `traceHullWide` over the `Int8Array` top map the
//! bridge re-stages on every call (the map is mutated by damage with no
//! revision counter, so caching would go stale); `tk_thrust_pre` and
//! `tk_thrust_post` answer the two halves of `integrateThrusters` between
//! which the bridge runs the existing drive solve and presentation hooks;
//! and `tk_inertial` answers the legacy tail shared by `moveShip` and
//! `referenceIntegrate`. The host bridges keep the grids, the candidate
//! objects, the drive-cache `WeakMap`, `moveSafe`, every host side effect and
//! every `s` field write; they address their result regions by offset from
//! address 0, above the module's own reservation (asserted below the host
//! scratch by `tools/build_rust_wasm.mjs`), which the bridge grows only when
//! a candidate list or hull grid outgrows the arena, always rebuilding its
//! typed-array views afterwards.
//!
//! Imports are the browser's own `Math.hypot`, `Math.atan2`, `Math.sin`,
//! `Math.cos` and `Math.exp` — the `vf.exact*` set — plus `env.abort`;
//! nothing else, and the build gate asserts the exact set. Bit-exactness
//! comes from the kernel and the JavaScript fallback calling the *same* host
//! implementation, not from Rust approximating it.

#![no_std]
#![no_main]
#![forbid(unsafe_op_in_unsafe_fn)]
#![allow(unused_unsafe)]

use core::panic::PanicInfo;
use vf_kernels::{mem::Mem, tick, HostJsMath};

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
/// host's scratch and arena; `tools/build_rust_wasm.mjs` asserts it.
#[no_mangle]
pub extern "C" fn vf_reserved_below() -> i32 {
    // SAFETY: taking the address of the linker symbol, never reading the memory
    // it names.
    unsafe { core::ptr::addr_of!(__heap_base).addr() as i32 }
}

/// Identity of this module's kernel surface. The bridge reports it in
/// telemetry so a build can state which kernel ran, and a mismatch means an
/// embed and a bridge were built from different sources.
#[no_mangle]
pub extern "C" fn vf_tick_abi() -> i32 {
    1
}

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    // A panic means input the port does not expect. Hand it to the host
    // rather than trapping inside the module, so the bridge re-runs the
    // reference JavaScript and the same result (or fallback error) reaches
    // the caller.
    // SAFETY: `abort` never returns; the host throws.
    unsafe { abort() }
}

/// Fails closed when a region the host promised us cannot be addressed at
/// all. Deliberately *not* a check against `memory.size`, for the reason
/// documented in the V2 module: a folded bounds test turns an export into an
/// abort stub that still compiles. The real bound is WebAssembly's own trap,
/// which the bridge catches and falls back from; `fits` rules out the
/// wrapped-offset writes.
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

/// Whole-linear-memory view. In a `wasm32` module the host's memory spans the
/// absolute address range, which is the address space the host bridge already
/// shares.
#[inline(always)]
fn memory() -> Mem {
    // SAFETY: absolute linear-memory addressing. Every region an export
    // touches has its arithmetic validated by `fits` first, and WebAssembly
    // itself traps on any access outside linear memory.
    unsafe { Mem::new(core::ptr::null_mut::<u8>()) }
}

/// The rock-family scan of the `updateRounds` sweep over packed
/// [`tick::ROCK_STRIDE`] rows in the host's traversal order; returns the
/// winning row index (the bridge maps it back through its kept list) or -1
/// for "no rock reached", writing the winning `t` to `out`.
#[no_mangle]
pub extern "C" fn tk_rocks(at: i32, n: i32, px: f64, py: f64, ex: f64, ey: f64, pr: f64, out: i32) -> i32 {
    require(fits(at, i64::from(n), tick::ROCK_STRIDE as i32) && fits(out, 1, 8));
    // SAFETY: both spans were bounds-checked above and the host keeps the
    // arena region exclusive to this synchronous export.
    let (index, t) = unsafe { tick::rock_scan(memory(), at as usize, n as usize, px, py, ex, ey, pr) };
    // SAFETY: the span was bounds-checked above; the host keeps the scratch
    // region exclusive to this synchronous export.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 1);
        slot[0] = t;
    }
    index
}

/// `rayShield(s, p, ex, ey, t0, t1)` behind the bridge-evaluated guards,
/// with the four banks staged as [`tick::SHIELD_BANK_BYTES`] at `banks`.
/// Returns 0 for the reference's `null`, 1 for `{t, index}` and 2 for the
/// conformal ward slip `{t: 0, index, innerWard: true}`, writing `[t, index]`
/// to `out` on the hit kinds. Input on which the reference would dereference
/// `s.shieldBanks[NaN]` aborts, so the bridge replays the reference and its
/// identical `TypeError` reaches the caller.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn tk_shield(
    s_px: f64,
    s_py: f64,
    s_x: f64,
    s_y: f64,
    angle: f64,
    shield_rx: f64,
    shield_ry: f64,
    banks: i32,
    ward: i32,
    p_x: f64,
    p_y: f64,
    p_r: f64,
    ex: f64,
    ey: f64,
    t0: f64,
    t1: f64,
    out: i32,
) -> i32 {
    require(fits(banks, tick::SHIELD_BANK_BYTES as i64 / 8, 8) && fits(out, 2, 8));
    // SAFETY: both spans were bounds-checked above; see `tk_rocks`.
    let result = unsafe {
        tick::shield(
            &HostJsMath,
            memory(),
            s_px,
            s_py,
            s_x,
            s_y,
            angle,
            shield_rx,
            shield_ry,
            banks as usize,
            ward != 0,
            p_x,
            p_y,
            p_r,
            ex,
            ey,
            t0,
            t1,
        )
    };
    let (kind, t, index) = match result {
        Some(hit) => hit,
        // The reference would throw `TypeError` on `s.shieldBanks[NaN]`;
        // abort so the bridge replays it and the same error surfaces.
        None => {
            // SAFETY: `abort` never returns; the host throws, the bridge
            // declines and the reference raises the identical error.
            unsafe { abort() }
        }
    };
    if kind != 0 {
        // SAFETY: the span was bounds-checked above.
        unsafe {
            let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 2);
            slot[0] = t;
            slot[1] = index;
        }
    }
    kind
}

/// `traceHullWide(s, p, ex, ey, t0, t1)` over the `Int8Array` top map the
/// bridge staged at `top_at` (`nx * ny` signed bytes). Returns 1 with
/// `[t, exit, nx, ny, i, x, y, z]` (the normal already in world space) at
/// `out`, or 0 where the reference returns `null`. Grids that are not an
/// `Int8Array` of at least `nx * ny` never reach this export; the bridge
/// runs the JavaScript reference for them.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn tk_hulltrace(
    top_at: i32,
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
    out: i32,
) -> i32 {
    // The staged grid is read only at clamped in-grid offsets (`x + y*nx`
    // with `0 <= x < nx`, `0 <= y < ny`), so `nx * ny` staged bytes bound
    // every access the kernel can make.
    require(fits(top_at, (nx * ny) as i64, 1) && fits(out, 8, 8));
    // SAFETY: the spans were bounds-checked above; `fits` rejects a
    // non-positive or fractional grid extent by bounding on the truncated
    // product, and the kernel only ever indexes within it.
    unsafe {
        tick::hulltrace(
            &HostJsMath,
            memory(),
            top_at as usize,
            nx,
            ny,
            plane,
            cs,
            ppx,
            ppy,
            s_x,
            s_y,
            p_x,
            p_y,
            ex,
            ey,
            p_r,
            angle,
            t0,
            t1,
            out as usize,
        )
    }
}

/// `integrateThrusters`' front half; writes `[fx, fy, torque]` (the body-axis
/// drive inputs the bridge feeds to `Components.solvePropulsion`) to `out`.
/// The pacing-control branch passes its resolved `{omega, damping}`; the
/// refined-flight branch never reaches this export (the bridge keeps the
/// JavaScript reference for it).
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn tk_thrust_pre(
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
    agile: i32,
    facing: f64,
    facing_finite: i32,
    control: i32,
    control_omega: f64,
    control_damping: f64,
    out: i32,
) {
    require(fits(out, 3, 8));
    let [fx, fy, torque] = tick::thrust_pre(
        &HostJsMath,
        s_vx,
        s_vy,
        angle,
        vel_vx,
        vel_vy,
        dt,
        acceleration,
        turn,
        mass,
        inertia,
        drive_omega,
        agile != 0,
        facing,
        facing_finite != 0,
        control != 0,
        control_omega,
        control_damping,
    );
    // SAFETY: the span was bounds-checked above.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 3);
        slot[0] = fx;
        slot[1] = fy;
        slot[2] = torque;
    }
}

/// `integrateThrusters`' back half; writes
/// `[vx, vy, driveOmega, impactSpin, angle, omega, moveX, moveY]` to `out`.
/// The bridge performs the `s` field writes, the `flame` and conditional
/// `omegaImpactSpin` writes and the centre-of-mass `moveSafe` itself.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn tk_thrust_post(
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
    engine_one: i32,
    full_damping: f64,
    com_x: f64,
    com_y: f64,
    out: i32,
) {
    require(fits(out, 8, 8));
    let values = tick::thrust_post(
        &HostJsMath,
        vx,
        vy,
        angle,
        force_x,
        force_y,
        force_torque,
        mass,
        inertia,
        dt,
        drive_omega,
        impact_raw,
        engine,
        engine_one != 0,
        full_damping,
        com_x,
        com_y,
    );
    // SAFETY: the span was bounds-checked above.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 8);
        slot.copy_from_slice(&values);
    }
}

/// The legacy inertial tail; writes `[vx, vy, flame, impactSpin, angle,
/// omega]` to `out`. The bridge passes `facing` raw with the
/// `facing === null` bit (the reference's `facing !== null` test lets a NaN
/// facing poison the angle, and this kernel reproduces that), and performs
/// the `s` writes, the conditional `omegaImpactSpin` write and the
/// `moveSafe(s, vx*DT, vy*DT)` call.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn tk_inertial(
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
    facing_null: i32,
    engine_one: i32,
    out: i32,
) {
    require(fits(out, 6, 8));
    let values = tick::inertial(
        &HostJsMath,
        vx,
        vy,
        angle,
        ai_vx,
        ai_vy,
        accel,
        engine,
        turn,
        dt,
        full_damping,
        impact_raw,
        facing,
        facing_null != 0,
        engine_one != 0,
    );
    // SAFETY: the span was bounds-checked above.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 6);
        slot.copy_from_slice(&values);
    }
}
