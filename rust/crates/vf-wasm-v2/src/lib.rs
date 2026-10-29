//! WebAssembly boundary for the second group of Rust kernels: the deterministic
//! voxel topology BFS, target leading, the fighter turn-rate step, and the
//! compact byte/base64 codecs ported from `modular/js/06-v2-core.js`.
//!
//! The host bridge lives in the generated block of that same module. It keeps
//! the reference JavaScript as its fallback path and calls these exports when
//! the module instantiates, so the shipped behaviour is the Rust port and a
//! device without WebAssembly (or a rejected input) still gets the original
//! ordered code. Argument conventions match the existing steering module:
//! absolute addresses into linear memory for bulk data, plain f64/i32 for
//! scalars, booleans as i32, and `env.abort` for input the kernel refuses.
//!
//! Like the steering module this is `no_std` with no allocator and a deliberately
//! tiny stack: the host addresses its arenas at fixed offsets from address 0, so
//! anything the module reserved there would be read back as data (see
//! `vf_reserved_below`, asserted by `tools/build_rust_wasm.mjs`).
//!
//! Every bulk region arrives as an address the host promised, and `fits` rules
//! out a wrapped offset that would silently read a different location.
//! Out-of-linear-memory accesses trap as they always do in wasm, and the bridge
//! catches that and falls back.

#![no_std]
#![no_main]
#![forbid(unsafe_op_in_unsafe_fn)]
#![allow(unused_unsafe)]

use core::panic::PanicInfo;
use vf_kernels::{b64_decode, b64_encode};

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
pub extern "C" fn vf_v2_abi() -> i32 {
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
/// Deliberately *not* a check against `memory.size`: with no `memory.grow` in
/// this module the backend may fold `memory.size` to the initial page count, and
/// a bounds test built on it then folds to "always reject", turning an export
/// into an abort stub that still compiles and still exports the right names. The
/// real bound is WebAssembly's own trap, which the bridge catches and falls back
/// from; what the kernel must never do is compute a wrapped offset and read a
/// different location, and that is what `fits` rules out.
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

/// Six-neighbour voxel connected-components over material bytes in linear
/// memory, writing group sizes and concatenated cell lists the way the host
/// unpacks them. Returns the number of groups.
///
/// The wrapper has already reproduced the reference's own `n !== plane * nz`
/// dimension check (so a wrong volume still throws the exact reference error in
/// JavaScript) and rejected the zero-crossing sizes that would make the
/// reference divide by zero. `capacity` is `mat.length`.
#[no_mangle]
pub extern "C" fn components(
    mat: i32,
    nx: i32,
    ny: i32,
    nz: i32,
    seen: i32,
    queue: i32,
    counts: i32,
    cells: i32,
    capacity: i32,
) -> i32 {
    require(
        nx > 0
            && ny > 0
            && nz > 0
            && capacity > 0
            && fits(mat, capacity as i64, 1)
            && fits(seen, capacity as i64, 1)
            && fits(queue, capacity as i64, 4)
            && fits(counts, capacity as i64 / 2 + 4, 4)
            && fits(cells, capacity as i64 + 1, 4),
    );
    // SAFETY: every span was bounds-checked above, the host keeps them mutually
    // unaliased for the duration of this synchronous export, and `capacity`
    // matches the caller's declared volume (see the wrapper's dimension check).
    unsafe {
        vf_kernels::components(
            core::slice::from_raw_parts(mat as usize as *const u8, capacity as usize),
            nx,
            ny,
            nz,
            core::slice::from_raw_parts_mut(seen as usize as *mut u8, capacity as usize),
            core::slice::from_raw_parts_mut(queue as usize as *mut i32, capacity as usize),
            core::slice::from_raw_parts_mut(counts as usize as *mut u32, capacity as usize / 2 + 4),
            core::slice::from_raw_parts_mut(cells as usize as *mut u32, capacity as usize + 1),
        ) as i32
    }
}

/// Predicted intercept time; a pure f64 function, exactly `interceptTime`.
#[no_mangle]
pub extern "C" fn intercept_time(dx: f64, dy: f64, vx: f64, vy: f64, speed: f64) -> f64 {
    vf_kernels::intercept_time(dx, dy, vx, vy, speed)
}

/// One fighter turn-rate step over the packed slot block the host fills. The
/// transcendentals run through the `vf.exact*` imports, so the step agrees with
/// the JavaScript fallback by calling the same host functions.
#[no_mangle]
pub extern "C" fn fighter_step(packed: i32) {
    let slots = (vf_kernels::fighter_slot::OUT_TURN_UNTIL + 8) / 8;
    require(fits(packed, slots as i64, 8));
    // SAFETY: the span was bounds-checked above; the host writes the ten input
    // slots before calling and reads the four outputs afterwards.
    unsafe {
        vf_kernels::fighter_step(
            &vf_kernels::HostJsMath,
            core::slice::from_raw_parts_mut(packed as usize as *mut f64, slots as usize),
        );
    }
}

/// Encoded byte count for `length` input bytes.
const fn b64_len(length: i32) -> i64 {
    (length as i64 + 2) / 3 * 4
}

/// Compact base64 encode: `length` bytes at `input` to `output`, returning the
/// number of bytes written, or `-1` when the declared capacity is too small.
#[no_mangle]
pub extern "C" fn b64_encode_at(input: i32, length: i32, output: i32, output_capacity: i32) -> i32 {
    let need = b64_len(length);
    require(length >= 0 && fits(input, length as i64, 1) && fits(output, need, 1));
    // The output view is clamped to the exact encoded length: when the host's
    // declared capacity is smaller the codec sees a too-small buffer and
    // declines without writing, and no access can pass `output + need`.
    let written = if (output_capacity as i64) < need {
        false
    } else {
        // SAFETY: the two spans were bounds-checked above and the host places
        // the encode input and output in separate arena regions.
        unsafe {
            b64_encode(
                core::slice::from_raw_parts(input as usize as *const u8, length as usize),
                core::slice::from_raw_parts_mut(output as usize as *mut u8, need as usize),
            )
        }
    };
    if written {
        need as i32
    } else {
        -1
    }
}

/// Compact base64 decode: `length` text bytes at `input` into exactly
/// `output_length` bytes at `output`. Returns `0` on success, `-1` when the text
/// is not well-formed (`Invalid compact voxel bytes.`) and `-2` when it does not
/// produce the declared number of bytes (`Compact voxel byte count does not
/// match its length.`) — the two reference error messages, mapped by the host.
#[no_mangle]
pub extern "C" fn b64_decode_at(input: i32, length: i32, output: i32, output_length: i32) -> i32 {
    require(length >= 0 && output_length >= 0 && fits(input, length as i64, 1) && fits(output, output_length as i64, 1));
    // SAFETY: both spans were bounds-checked above and live in separate arena
    // regions, so they cannot alias.
    unsafe {
        b64_decode(
            core::slice::from_raw_parts(input as usize as *const u8, length as usize),
            core::slice::from_raw_parts_mut(output as usize as *mut u8, output_length as usize),
        )
    }
}

/// Converts saved typed-array elements (Float64 slots) to and from their exact
/// little-endian byte representation inside the arena.
///
/// * `encode = 1`: `count` elements at `elements` to `count * width` bytes at
///   `bytes`.
/// * `encode = 0`: the reverse.
#[no_mangle]
pub extern "C" fn typed_le_at(code: i32, encode: i32, elements: i32, bytes: i32, count: i32) {
    let size = vf_kernels::le_size(code) as i64;
    require(count >= 0 && fits(elements, count as i64, 8) && fits(bytes, count as i64 * size, 1));
    // SAFETY: the element and byte spans were bounds-checked above and are
    // separate arena regions.
    unsafe {
        vf_kernels::typed_le(
            code,
            encode != 0,
            elements as usize as *const u8,
            bytes as usize as *mut u8,
            count as usize,
        );
    }
}
