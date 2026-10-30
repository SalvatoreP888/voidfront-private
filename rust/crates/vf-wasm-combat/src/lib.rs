//! WebAssembly boundary for the sixth group of Rust kernels: the threat
//! forecast, evasion turn and bridge-redundancy search of
//! `modular/js/13-combat-refinement.js`.
//!
//! The artifact is embedded once, between the `BEGIN/END GENERATED COMBAT
//! WASM` markers of that module, which keeps the reference JavaScript as its
//! fallback path and calls these exports when the module instantiates, so
//! the shipped behaviour is the Rust port and a device without WebAssembly
//! (or input the kernel refuses) still gets the original code.
//!
//! `ct_time` answers the exported `threatTime`; `ct_scan` answers the
//! evaluation pass of `ThreatField.nearest` over the packed candidate rows
//! the host gathered in its own traversal order; `ce_evade` answers the
//! normal/turn core of `evade`; and `cr_scan` answers the scanline search of
//! `reinforceBlueprint`. The host bridges keep the spatial Map structure,
//! serial dedup, query cache, counters, pilot-object writes and blueprint
//! callbacks; they address their result regions by offset from address 0,
//! above the module's own reservation (asserted below the host scratch by
//! `tools/build_rust_wasm.mjs`), which the bridge grows only when a
//! candidate list or blueprint outgrows the arena, always rebuilding its
//! typed-array views afterwards.
//!
//! Imports are the browser's own `Math.hypot` — `vf.exactHypot` — plus
//! `env.abort`; nothing else, and the build gate asserts the exact set.
//! Bit-exactness comes from the kernel and the JavaScript fallback calling
//! the *same* host implementation, not from Rust approximating it.

#![no_std]
#![no_main]
#![forbid(unsafe_op_in_unsafe_fn)]
#![allow(unused_unsafe)]

use core::panic::PanicInfo;
use vf_kernels::{combat, mem::Mem, HostJsMath};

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
pub extern "C" fn vf_combat_abi() -> i32 {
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

/// `threatTime(s, p)`'s numeric body behind the bridge-evaluated guard;
/// writes `[time, x, y]` to `out` and returns 1 on a hit, 0 where the
/// reference returns `null` (the triple of a miss is unspecified).
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn ct_time(
    s_x: f64,
    s_y: f64,
    s_vx: f64,
    s_vy: f64,
    p_x: f64,
    p_y: f64,
    p_vx: f64,
    p_vy: f64,
    life: f64,
    pad: f64,
    out: i32,
) -> i32 {
    require(fits(out, 3, 8));
    let (hit, time, x, y) = combat::threat_core(s_x, s_y, s_vx, s_vy, p_x, p_y, p_vx, p_vy, life, pad);
    // SAFETY: the span was bounds-checked above; the host keeps the scratch
    // region exclusive to this synchronous export.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 3);
        slot[0] = time;
        slot[1] = x;
        slot[2] = y;
    }
    i32::from(hit)
}

/// `ThreatField.nearest`'s evaluation pass over packed
/// [`combat::scan_record`] rows in the host's traversal order; returns the
/// winning row index (the bridge maps it back through its kept list) or -1
/// for the reference's `null`, writing the winning `[time, x, y]` to `out`.
#[no_mangle]
pub extern "C" fn ct_scan(at: i32, n: i32, s_x: f64, s_y: f64, s_vx: f64, s_vy: f64, out: i32) -> i32 {
    require(fits(at, i64::from(n), combat::scan_record::STRIDE as i32) && fits(out, 3, 8));
    // SAFETY: both spans were bounds-checked above and the host keeps the
    // arena region exclusive to this synchronous export.
    unsafe { combat::threat_scan(memory(), at as usize, n as usize, s_x, s_y, s_vx, s_vy, out as usize) }
}

/// `evade`'s normal/turn core with the commit window and the `s.id % 2`
/// parity resolved to bits by the bridge; writes `[nx, ny]` to `out` and
/// returns `side`, which the bridge multiplies into the pilot's evade vector
/// exactly as the reference does.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn ce_evade(
    p_vx: f64,
    p_vy: f64,
    threat_x: f64,
    threat_y: f64,
    s_vx: f64,
    s_vy: f64,
    evade_x: f64,
    evade_y: f64,
    committed: i32,
    odd_id: i32,
    out: i32,
) -> f64 {
    require(fits(out, 2, 8));
    let (nx, ny, side) = combat::evade_core(
        &HostJsMath,
        p_vx,
        p_vy,
        threat_x,
        threat_y,
        s_vx,
        s_vy,
        evade_x,
        evade_y,
        committed != 0,
        odd_id != 0,
    );
    // SAFETY: the span was bounds-checked above; see `ct_time`.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 2);
        slot[0] = nx;
        slot[1] = ny;
    }
    side
}

/// `reinforceBlueprint`'s scanline search. `cells` holds `C.analyze(bp).cells`
/// re-staged as i32 (JavaScript's own values), `bits` the per-part
/// [`combat::part_bits`] flags, and the single existing bridge — if any — as
/// `has_bridge`/`bridge_x`/`bridge_y`. Returns 1 and writes
/// `[x, y, i0, i1, i2, i3]` to `out` when the reference finds a slot; the
/// bridge then rebuilds the part list and calls `C.normalize`.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn cr_scan(
    cells_at: i32,
    cells_n: i32,
    bits_at: i32,
    parts_n: i32,
    w: i32,
    h: i32,
    has_bridge: i32,
    bridge_x: f64,
    bridge_y: f64,
    out: i32,
) -> i32 {
    require(
        fits(cells_at, i64::from(cells_n), 4)
            && fits(bits_at, i64::from(parts_n), 4)
            && fits(out, 6, 4),
    );
    // SAFETY: all spans were bounds-checked above; see `ct_scan`.
    unsafe {
        combat::reinforce_scan(
            memory(),
            cells_at as usize,
            bits_at as usize,
            w,
            h,
            has_bridge != 0,
            bridge_x,
            bridge_y,
            &HostJsMath,
            out as usize,
        )
    }
}
