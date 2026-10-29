//! WebAssembly boundary for the third group of Rust kernels: the component
//! health fold, the doctrine outputs, the drive build (actuator axes and the
//! ridge-regularised 3×3 least-squares inverse) and its per-tick bounded
//! allocation solve, plus the mass/polar geometry sums — ported from
//! `modular/js/10-component-core.js`.
//!
//! The host bridge lives in the generated block of that same module. It keeps
//! the reference JavaScript as its fallback path and calls these exports when
//! the module instantiates, so the shipped behaviour is the Rust port and a
//! device without WebAssembly (or input the kernel refuses) still gets the
//! original ordered code. Argument conventions match the steering and V2
//! modules: absolute addresses into linear memory for bulk data, plain f64/i32
//! for scalars, and `env.abort` for input the kernel refuses. Unlike the V2
//! module this one needs no transcendentals — `propulsion` uses only `sqrt`,
//! which is an exact hardware instruction — so the import set is `env.abort`
//! alone, asserted by `tools/build_rust_wasm.mjs`.
//!
//! Like the other modules this is `no_std` with no allocator and a deliberately
//! tiny stack: the host addresses its arenas at fixed offsets from address 0,
//! so anything the module reserved there would be read back as data (see
//! `vf_reserved_below`, asserted by the build gate).
//!
//! Every bulk region arrives as an address the host promised, and `fits` rules
//! out a wrapped offset that would silently read a different location. The
//! part indices inside `cells` are host-supplied by construction (`partAt`,
//! produced by `compile`), and a slice index beyond a promised region panics
//! into `abort`, which the bridge catches and falls back from.

#![no_std]
#![no_main]
#![forbid(unsafe_op_in_unsafe_fn)]
#![allow(unused_unsafe)]

use core::panic::PanicInfo;
use vf_kernels::drive::{
    DRIVE_AXIS_STRIDE, DRIVE_BLOCK_HEADER, DRIVE_BLOCK_RESULT, DRIVE_MIRROR_STRIDE,
    DRIVE_PART_SLOTS, OUTPUT_COUNT, OUTPUT_PART_SLOTS,
};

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
/// host's first arena; `tools/build_rust_wasm.mjs` asserts it.
#[no_mangle]
pub extern "C" fn vf_reserved_below() -> i32 {
    // SAFETY: taking the address of the linker symbol, never reading the memory
    // it names.
    unsafe { core::ptr::addr_of!(__heap_base).addr() as i32 }
}

/// Identity of this module's kernel surface. The host reports it in telemetry
/// so a build can state which kernel actually ran, and a mismatch means the
/// embed and the bridge were built from different sources.
#[no_mangle]
pub extern "C" fn vf_drive_abi() -> i32 {
    1
}

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    // A panic means input the port does not expect. Hand it to the host rather
    // than trapping inside the module, so the bridge falls back to the ordered
    // JavaScript path instead of producing numbers nobody validated.
    // SAFETY: `abort` never returns; the host throws.
    unsafe { abort() }
}

/// Fails closed when a region the host promised us cannot be addressed at all.
///
/// Deliberately *not* a check against `memory.size`, for the reason documented
/// in the V2 module: a folded bounds test turns an export into an abort stub
/// that still compiles. The real bound is WebAssembly's own trap, which the
/// bridge catches and falls back from; `fits` rules out the wrapped-offset
/// reads the kernel must never perform.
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

/// `health(model, volume)`: per-part surviving fraction.
///
/// `parts` is the blueprint part count (and the length of `sums`, `capacity`
/// and `hp_of_part`); `ncells` is `model.partAt.length`, `plane` is
/// `model.plane`. `mat_len`/`hp_len` are the *volume's* array lengths so the
/// kernel can reproduce the reference's out-of-range reads (falsy mat, NaN hp)
/// instead of assuming they cannot happen.
#[no_mangle]
pub extern "C" fn part_health(
    cells: i32,
    ncells: i32,
    nz: i32,
    plane: i32,
    hp_of_part: i32,
    parts: i32,
    mat: i32,
    mat_len: i32,
    hp: i32,
    hp_len: i32,
    sums: i32,
    capacity: i32,
) {
    require(
        ncells >= 0
            && parts >= 0
            && nz >= 0
            && plane >= 0
            && mat_len >= 0
            && hp_len >= 0
            && fits(cells, ncells as i64, 4)
            && fits(hp_of_part, parts as i64, 8)
            && fits(mat, mat_len as i64, 1)
            && fits(hp, hp_len as i64, 1)
            && fits(sums, parts as i64, 8)
            && fits(capacity, parts as i64, 8),
    );
    // SAFETY: every span was bounds-checked above and the host keeps them
    // mutually unaliased for the duration of this synchronous export. Part
    // indices come from the host's own partAt array; an index beyond `parts`
    // is a host bug and panics into the fallback path.
    unsafe {
        vf_kernels::part_health(
            core::slice::from_raw_parts(cells as usize as *const i32, ncells as usize),
            nz as usize,
            plane as usize,
            core::slice::from_raw_parts(hp_of_part as usize as *const f64, parts as usize),
            core::slice::from_raw_parts(mat as usize as *const u8, mat_len as usize),
            core::slice::from_raw_parts(hp as usize as *const u8, hp_len as usize),
            core::slice::from_raw_parts_mut(sums as usize as *mut f64, parts as usize),
            core::slice::from_raw_parts_mut(capacity as usize as *mut f64, parts as usize),
        );
    }
}

/// `outputs(bp, healths)` over the packed per-part block (generation, power,
/// health, kind, weapon). Writes the [`OUTPUT_COUNT`] doctrine scalars.
#[no_mangle]
pub extern "C" fn part_outputs(parts: i32, count: i32, out: i32) {
    require(
        count >= 0
            && fits(parts, count as i64 * OUTPUT_PART_SLOTS as i64, 8)
            && fits(out, OUTPUT_COUNT as i64, 8),
    );
    // SAFETY: both spans were bounds-checked above and live in separate arena
    // regions the host controls.
    unsafe {
        vf_kernels::part_outputs(
            core::slice::from_raw_parts(parts as usize as *const f64, count as usize * OUTPUT_PART_SLOTS),
            count as usize,
            core::slice::from_raw_parts_mut(out as usize as *mut f64, OUTPUT_COUNT),
        );
    }
}

/// `propulsion(model, healths, options)` over the packed part block
/// (x, y, w, h, rotation, kind, health). Writes the axis mirror, the packed
/// solve axes and the `[axes, forceScale, torqueScale, inverse0..=5]` tail;
/// returns the axis count.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn drive_build(
    parts: i32,
    count: i32,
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
    mirror: i32,
    packed: i32,
    tail: i32,
) -> i32 {
    require(
        count >= 0
            && fits(parts, count as i64 * DRIVE_PART_SLOTS as i64, 8)
            && fits(mirror, 2 * count as i64 * DRIVE_MIRROR_STRIDE as i64, 8)
            && fits(packed, 2 * count as i64 * DRIVE_AXIS_STRIDE as i64, 8)
            && fits(tail, 9, 8),
    );
    // SAFETY: every span was bounds-checked above; each part contributes at
    // most two axes (one thruster, or the two components of a maneuver jet),
    // so the 2 * count capacity of mirror/packed holds, and the regions are
    // host-separated.
    unsafe {
        vf_kernels::drive_build(
            core::slice::from_raw_parts(parts as usize as *const f64, count as usize * DRIVE_PART_SLOTS),
            count as usize,
            nx,
            ny,
            cs,
            mass,
            acceleration,
            turn,
            geom_mass,
            geom_polar,
            cx,
            cy,
            normal_thrust,
            normal_turn,
            core::slice::from_raw_parts_mut(mirror as usize as *mut f64, 2 * count as usize * DRIVE_MIRROR_STRIDE),
            core::slice::from_raw_parts_mut(packed as usize as *mut f64, 2 * count as usize * DRIVE_AXIS_STRIDE),
            core::slice::from_raw_parts_mut(tail as usize as *mut f64, 9),
        ) as i32
    }
}

/// `solvePropulsion(drive, x, y, torque, power)` over the drive block the
/// bridge assembled: `[forceScale, torqueScale, inverse0..=5]`, then the
/// packed axes, then the throttle region and the four result slots.
#[no_mangle]
pub extern "C" fn drive_solve(block: i32, n: i32, x: f64, y: f64, torque: f64, power: f64) {
    require(n >= 0 && fits(block, DRIVE_BLOCK_HEADER as i64 + 5 * n as i64 + DRIVE_BLOCK_RESULT as i64, 8));
    // SAFETY: the span was bounds-checked above and is a single contiguous
    // host-owned block; the kernel reads the header and axes it finds there
    // and writes only the throttle and result regions it was sized for.
    unsafe {
        vf_kernels::drive_solve(
            core::slice::from_raw_parts_mut(
                block as usize as *mut f64,
                DRIVE_BLOCK_HEADER + 5 * n as usize + DRIVE_BLOCK_RESULT,
            ),
            n as usize,
            x,
            y,
            torque,
            power,
        );
    }
}

/// `massGeometry(model)` inner sums; writes `[mass, cx, cy, polar]`.
#[no_mangle]
pub extern "C" fn mass_geometry(
    mat: i32,
    mat_len: i32,
    density: i32,
    nx: i32,
    ny: i32,
    plane: i32,
    cs: f64,
    out: i32,
) {
    require(
        mat_len >= 0
            && nx > 0
            && ny >= 0
            && plane > 0
            && fits(mat, mat_len as i64, 1)
            && fits(density, mat_len as i64, 8)
            && fits(out, 4, 8),
    );
    // SAFETY: the spans were bounds-checked above; `density` is the model's own
    // componentDensity with the same length as `mat`, and the two slices
    // cannot alias because the host places them in separate arena regions.
    unsafe {
        vf_kernels::mass_geometry(
            core::slice::from_raw_parts(mat as usize as *const u8, mat_len as usize),
            core::slice::from_raw_parts(density as usize as *const f64, mat_len as usize),
            nx as usize,
            ny as usize,
            plane as usize,
            cs,
            core::slice::from_raw_parts_mut(out as usize as *mut f64, 4),
        );
    }
}
