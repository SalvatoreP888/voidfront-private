//! WebAssembly boundary for the Rust kernels.
//!
//! The surface is the one the host bridge in `modular/js/09-performance-core.js`
//! instantiates: exported `memory` plus `neighbors`, `contacts` and `motion`,
//! with the browser's `Math.hypot` and `env.abort` imported. Record layouts,
//! argument order and output slots match the previous kernel exactly, so the
//! host keeps its addressing, ordering and fallback logic; the only host edit
//! is the name the hypot import is provided under (see `exact_hypot` below).
//!
//! The module is `no_std`: no allocator, no I/O and no start function, so the
//! only linear memory it reserves is its own data plus a deliberately small
//! stack (see `rust/.cargo/config.toml`). That matters because the host places
//! its kernel arenas at fixed offsets from address 0: anything the module put
//! there would be silently clobbered, and the kernel would read its own stack as
//! actor records. `vf_reserved_below` reports the reservation and the build gate
//! asserts it stays below the first arena.
//!
//! A rejected input reaches `env.abort`, so it surfaces to the host as the same
//! catchable error the previous kernel produced, letting the bridge fall back to
//! its ordered JS path.

#![no_std]
#![no_main]
#![forbid(unsafe_op_in_unsafe_fn)]
// `memory_size` is unsafe on some toolchains and safe on others; the block is
// kept either way so this crate builds across toolchain versions.
#![allow(unused_unsafe)]

use core::panic::PanicInfo;
use vf_kernels::{contacts as kernel_contacts, steering, Mem};

// The browser's `Math.hypot`, imported so distances agree with the JS fallback
// bit-for-bit. The import is deliberately *not* called `hypot`: LLVM recognises
// a declaration named `hypot` as the `llvm.hypot` libcall and expands it into
// its own scaled expression, which is not the value the browser computes. The
// build asserts the import survives compilation, so this cannot regress
// silently. See `tools/build_rust_wasm.mjs`.
#[link(wasm_import_module = "vf")]
extern "C" {
    #[link_name = "exactHypot"]
    fn exact_hypot(x: f64, y: f64) -> f64;
}

// Host-provided trap. Reaching it means the kernel was handed input it will not
// process; the bridge catches the throw and disables acceleration.
#[link(wasm_import_module = "env")]
extern "C" {
    fn abort() -> !;
}

struct HostHypot;

impl vf_kernels::Hypot for HostHypot {
    #[inline(always)]
    fn hypot(&self, x: f64, y: f64) -> f64 {
        // SAFETY: `exactHypot` is the imported `Math.hypot`, callable from any
        // state with two plain doubles and no memory access of its own.
        unsafe { exact_hypot(x, y) }
    }
}

// Linker-provided end of the module's own reserved region (data, bss and
// stack). The host starts its kernel arenas above 65536, so the build checks
// that this value never grows into them.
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

/// Identity of the kernel implementation and its ABI generation. The host
/// reports this in telemetry so a build can state which kernel actually ran.
#[no_mangle]
pub extern "C" fn vf_kernel_abi() -> i32 {
    1
}

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    // A panic means input the port does not expect. Hand it to the host rather
    // than trapping inside the module, so the bridge falls back to its ordered
    // JS path instead of producing numbers nobody validated.
    // SAFETY: `abort` never returns; the host throws.
    unsafe { abort() }
}

/// Whole-linear-memory view. In a `wasm32` module the host's memory spans the
/// absolute address range, which is the address space the reference kernels and
/// the host bridge already share.
#[inline(always)]
fn memory() -> Mem {
    // SAFETY: absolute linear-memory addressing. Every region an export touches
    // has its arithmetic validated by `fits` first, and WebAssembly itself traps
    // on any access outside linear memory.
    unsafe { Mem::new(core::ptr::null_mut::<u8>()) }
}

/// Fails closed when a region the host promised us cannot be addressed at all.
#[inline(always)]
fn require(fits: bool) {
    if !fits {
        // SAFETY: `abort` never returns; the host throws and falls back.
        unsafe { abort() }
    }
}

/// True when the bytes `start .. start + count * stride` stay inside the 32-bit
/// address space. The sum is computed in 64 bits so it cannot wrap.
///
/// This is deliberately *not* a check against the module's memory size. With no
/// `memory.grow` anywhere in this module, the wasm backend is free to fold
/// `memory.size` to the memory's initial page count, and a bounds test built on
/// it then folds to "always reject" — which silently turns an export into an
/// abort stub while still compiling and still exporting the right names. The
/// actual bound is WebAssembly's own: an access outside linear memory traps, the
/// bridge catches the throw and falls back to its ordered JavaScript path, which
/// is exactly how the previous kernel behaved (it was built `--noAssert`). What
/// the kernel must never do is compute a *wrapped* offset, because that reads a
/// different location and returns numbers that look valid; that is what `fits`
/// rules out. `tools/build_rust_wasm.mjs` additionally asserts that every export
/// still carries a real code body, so a fold like this cannot return unnoticed.
#[inline(always)]
fn fits(start: i32, count: i64, stride: i32) -> bool {
    start >= 0 && count >= 0 && stride >= 0 && {
        let end = start as u64 + count as u64 * stride as u64;
        end <= u32::MAX as u64
    }
}

/// Bytes per actor record and per resumable output slot, as the host lays them out.
const RECORD: i32 = vf_kernels::mem::record::STRIDE as i32;
const SLOT: i32 = 8;

/// Ordered steering-neighbor accumulation over packed 128-byte records.
///
/// Signature and record layout match the reference export one-for-one; booleans
/// travel as i32 because that is how WebAssembly passes them.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn neighbors(
    base: i32,
    indices: i32,
    count: i32,
    owner: i32,
    pad: f64,
    small: i32,
    fighter: i32,
    battle: i32,
    tactical: i32,
    imperium: i32,
    goal_x: f64,
    goal_y: f64,
    goal_distance: f64,
    output: i32,
) {
    require(
        count >= 0
            && owner >= 0
            && fits(base, owner as i64 + 1, RECORD)
            && fits(indices, count as i64, 4)
            && fits(output, 8, SLOT),
    );
    let (base, indices, output) = (base as usize, indices as usize, output as usize);
    // SAFETY: the regions were bounds-checked above and the host keeps them
    // unaliased for the duration of this synchronous export.
    unsafe {
        steering::neighbors(
            memory(),
            base,
            indices,
            count,
            owner,
            pad,
            small != 0,
            fighter != 0,
            battle != 0,
            tactical != 0,
            imperium != 0,
            goal_x,
            goal_y,
            goal_distance,
            output,
            HostHypot,
        )
    }
}

/// Resumable ordered contact stage.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn contacts(
    base: i32,
    list: i32,
    count: i32,
    next_n: i32,
    next_s: i32,
    grid_n: i32,
    grid_s: i32,
    capacity: i32,
    w: f64,
    h: f64,
    max_r: f64,
    output: i32,
    resume: i32,
    statics: i32,
) {
    require(
        count >= 0
            && capacity > 0
            && fits(base, 1, RECORD)
            && fits(output, 24, SLOT)
            && fits(list, count as i64, 4)
            && fits(next_n, count as i64, 4)
            && fits(next_s, count as i64, 4)
            && fits(grid_n, capacity as i64, 12)
            && fits(grid_s, capacity as i64, 12)
            && statics >= 0,
    );
    let (base, list, output, statics) = (base as usize, list as usize, output as usize, statics as usize);
    let (next_n, next_s, grid_n, grid_s) = (next_n as usize, next_s as usize, grid_n as usize, grid_s as usize);
    // SAFETY: the regions were bounds-checked above and match the layout
    // `ContactKernel.reserve` prepares.
    unsafe {
        kernel_contacts::contacts(
            memory(),
            base,
            list,
            count,
            next_n,
            next_s,
            grid_n,
            grid_s,
            capacity,
            w,
            h,
            max_r,
            output,
            resume != 0,
            statics,
            HostHypot,
        )
    }
}

/// Testable atomic motion primitive, sharing `contact_motion` with production.
#[no_mangle]
pub extern "C" fn motion(q: i32, dx: f64, dy: f64, w: f64, h: f64, statics: i32) -> i32 {
    require(fits(q, 1, RECORD) && statics >= 0);
    // SAFETY: the record and static packet bounds were checked above.
    i32::from(unsafe {
        kernel_contacts::motion(memory(), q as usize, dx, dy, w, h, statics as usize, HostHypot)
    })
}
