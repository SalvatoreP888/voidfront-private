//! WebAssembly boundary for the fifth group of Rust kernels: the frontline
//! navigation maths of `modular/js/15-frontline.js` and the fleet planning,
//! lane weighting, decision and approach maths of
//! `modular/js/17-fleet-teamwork.js`.
//!
//! One artifact is embedded in both modules (`BEGIN/END GENERATED FRONTLINE
//! WASM` and `BEGIN/END GENERATED TEAMWORK WASM`); each module loads it
//! standalone, so a page that ships only one of the two still gets its
//! kernel. The host bridges keep the reference JavaScript as their fallback
//! path and call these exports when the module instantiates, so the shipped
//! behaviour is the Rust port and a device without WebAssembly (or input the
//! kernel refuses) still gets the original code.
//!
//! Scalar exports answer the per-ship helpers; the bulk exports answer the
//! per-node caches (`select`, both `plan`s), reading packed candidate records
//! from the host arena and writing flat result regions the bridge assembles
//! into the reference's objects. The host region starts above the module's
//! own reservation (asserted below `vf_reserved_below` by
//! `tools/build_rust_wasm.mjs`), which the bridge grows once at
//! instantiation and again only when a candidate list outgrows the arena,
//! always rebuilding its typed-array views afterwards.
//!
//! Imports are the browser's own `Math.hypot`, `Math.sin` and `Math.cos` —
//! `vf.exactHypot`, `vf.exactSin`, `vf.exactCos` — plus `env.abort`; nothing
//! uses `atan2` here, and the build gate asserts the exact import set.
//! Bit-exactness comes from the kernel and the JavaScript fallback calling
//! the *same* host functions, not from Rust approximating them.

#![no_std]
#![no_main]
#![forbid(unsafe_op_in_unsafe_fn)]
#![allow(unused_unsafe)]

use core::panic::PanicInfo;
use vf_kernels::{frontline, mem::Mem, HostJsMath};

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
/// host's arena; `tools/build_rust_wasm.mjs` asserts it.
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
pub extern "C" fn vf_frontline_abi() -> i32 {
    1
}

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    // A panic means input the port does not expect — including the decision
    // kernel's unreachable-source case, where the reference would throw a
    // TypeError. Hand it to the host rather than trapping inside the module,
    // so the bridge re-runs the reference JavaScript and the same error (or
    // fallback result) reaches the caller.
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

/// Writes a `(x, y)` pair into the host's fixed scratch slot.
///
/// # Safety
/// The caller has bounds-checked `out .. out + 16` and keeps the region
/// exclusive to this synchronous export.
#[inline(always)]
unsafe fn write_pair(out: i32, x: f64, y: f64) {
    // SAFETY: the span was bounds-checked by the caller.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 2);
        slot[0] = x;
        slot[1] = y;
    }
}

/// `Frontline.advance(s, target)`; writes `[x, y]` to `out`.
#[no_mangle]
pub extern "C" fn fl_advance(
    s_id: f64,
    s_r: f64,
    s_x: f64,
    s_y: f64,
    target_x: f64,
    target_y: f64,
    out: i32,
) {
    require(fits(out, 2, 8));
    let (x, y) = vf_kernels::frontline::advance(&HostJsMath, s_id, s_r, s_x, s_y, target_x, target_y);
    // SAFETY: the span was bounds-checked above; the host keeps the scratch
    // region exclusive to this synchronous export.
    unsafe { write_pair(out, x, y) };
}

/// `Frontline.patrol(s, anchor, time)`; writes `[x, y]` to `out`.
#[no_mangle]
pub extern "C" fn fl_patrol(
    s_id: f64,
    anchor_x: f64,
    anchor_y: f64,
    anchor_r: f64,
    time: f64,
    out: i32,
) {
    require(fits(out, 2, 8));
    let (x, y) = vf_kernels::frontline::patrol(&HostJsMath, s_id, anchor_x, anchor_y, anchor_r, time);
    // SAFETY: see `fl_advance`.
    unsafe { write_pair(out, x, y) };
}

/// `Frontline.capture(s, anchor)`; writes `[x, y]` to `out`.
#[no_mangle]
pub extern "C" fn fl_capture(
    s_team: f64,
    s_id: f64,
    s_r: f64,
    anchor_x: f64,
    anchor_y: f64,
    anchor_r: f64,
    out: i32,
) {
    require(fits(out, 2, 8));
    let (x, y) = vf_kernels::frontline::capture(s_team, s_id, s_r, anchor_x, anchor_y, anchor_r);
    // SAFETY: see `fl_advance`.
    unsafe { write_pair(out, x, y) };
}

/// `Frontline.wingLane(s, key)` with `wing(s)` passed directly and the
/// doctrine `kind` resolved to an enum by the bridge.
#[no_mangle]
pub extern "C" fn fl_wing_lane(wing: f64, kind: i32) -> f64 {
    frontline::wing_lane(wing, kind)
}

/// `Frontline.approach(s, target, anchor, key)` with `wingLane(s, key)` and
/// `doctrine(key).width` resolved by the bridge; writes `[x, y]` to `out`.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn fl_approach(
    s_x: f64,
    s_y: f64,
    target_x: f64,
    target_y: f64,
    wing_lane: f64,
    width: f64,
    s_id: f64,
    out: i32,
) {
    require(fits(out, 2, 8));
    let (x, y) = frontline::approach(&HostJsMath, s_x, s_y, target_x, target_y, wing_lane, width, s_id);
    // SAFETY: see `fl_advance`.
    unsafe { write_pair(out, x, y) };
}

/// `Frontline.combatPosition(s, target, range, key)` with `wingLane(s, key)`
/// and `doctrine(key).angle` resolved by the bridge; reached only when the
/// doctrine is not `broadside` (the bridge returns the reference's `null`
/// without calling). Writes `[x, y]` to `out`.
#[no_mangle]
pub extern "C" fn fl_combat_position(
    s_team: f64,
    target_x: f64,
    target_y: f64,
    wing_lane: f64,
    angle: f64,
    range: f64,
    out: i32,
) {
    require(fits(out, 2, 8));
    let (x, y) = frontline::combat_position(&HostJsMath, s_team, target_x, target_y, wing_lane, angle, range);
    // SAFETY: see `fl_advance`.
    unsafe { write_pair(out, x, y) };
}

/// `Frontline.contactWeight(context, target)` with the context's `cell` and
/// `focus` flag resolved by the bridge.
#[no_mangle]
pub extern "C" fn fl_contact_weight(cell: f64, target_id: f64, focus: i32) -> f64 {
    frontline::contact_weight(cell, target_id, focus != 0)
}

/// `Frontline.assignment(s, ids, key)`'s index — the bridge keeps the empty
/// guard and indexes the id list itself.
#[no_mangle]
pub extern "C" fn fl_assignment_index(cell: f64, ids_len: f64) -> f64 {
    frontline::assignment_index(cell, ids_len)
}

/// `Frontline.select(candidates, team, system, anchor)` over packed
/// [`frontline::select_record`] rows; returns the winning row index, or -1
/// for the reference's `null`.
#[no_mangle]
pub extern "C" fn fl_select(at: i32, n: i32, anchor_x: f64, anchor_y: f64) -> i32 {
    require(fits(at, i64::from(n), frontline::select_record::STRIDE as i32));
    // SAFETY: the span was bounds-checked above and the host keeps the arena
    // region exclusive to this synchronous export.
    unsafe { frontline::select(memory(), at as usize, n as usize, anchor_x, anchor_y) }
}

/// `Frontline.plan(candidates, team, system, anchor)` over packed
/// [`frontline::plan_record`] rows; writes the sorted contact ids to `out`
/// and returns the count. `tmp` must span `2 * n` [`frontline::ITEM_STRIDE`]
/// items.
#[no_mangle]
pub extern "C" fn fl_plan(at: i32, n: i32, anchor_x: f64, anchor_y: f64, tmp: i32, out: i32) -> i32 {
    let stride = frontline::ITEM_STRIDE as i32;
    require(
        fits(at, i64::from(n), frontline::plan_record::STRIDE as i32)
            && fits(tmp, i64::from(n) * 2, stride)
            && fits(out, i64::from(n), 8),
    );
    // SAFETY: all spans were bounds-checked above; see `fl_select`.
    unsafe { frontline::plan(memory(), at as usize, n as usize, anchor_x, anchor_y, tmp as usize, out as usize) }
}

/// `Teamwork.plan(candidates, team, system, anchor, sensorRange)` over packed
/// [`frontline::team_record`] rows; writes the [`frontline::team_out`] block
/// and returns the observed-enemy count. `tmp` must span
/// `80 * n + 216` bytes and the out block `368 + 16 * n` bytes (the
/// reference module's own candidate bound, `SEARCH_RADIUS`-limited by the
/// host query, keeps both well inside the host arena).
#[no_mangle]
pub extern "C" fn tw_plan(at: i32, n: i32, anchor_y: f64, tmp: i32, out: i32) -> i32 {
    require(
        fits(at, i64::from(n), frontline::team_record::STRIDE as i32)
            && fits(tmp, i64::from(n) * 80 + 216, 1)
            && fits(out, 368 + i64::from(n) * 16, 1),
    );
    // SAFETY: all spans were bounds-checked above; see `fl_select`.
    unsafe {
        frontline::team_plan(
            memory(),
            at as usize,
            n as usize,
            anchor_y,
            tmp as usize,
            out as usize,
            &HostJsMath,
        )
    }
}

/// `Teamwork.weights(plan, key)`'s nine-lane pass over both modes, with
/// `profile(key).gap` resolved by the bridge. Reads nine Float64 pressure,
/// friendly and lane-count values at `p_at`, `f_at`, `c_at`; writes
/// `breach[9]`, `reserve[9]`, `breachTotal`, `reserveTotal` (160 bytes).
#[no_mangle]
pub extern "C" fn tw_weights(p_at: i32, f_at: i32, c_at: i32, gap: f64, out: i32) {
    require(
        fits(p_at, 9, 8) && fits(f_at, 9, 8) && fits(c_at, 9, 8) && fits(out, 2 * 9 + 2, 8),
    );
    // SAFETY: all spans were bounds-checked above; see `fl_select`.
    unsafe { frontline::team_weights(memory(), p_at as usize, f_at as usize, c_at as usize, gap, out as usize) }
}

/// `Teamwork.decision(s, plan, key, anchor)`. The bridge has checked
/// `plan.contacts.length`, resolved the cell, the profile `support` and the
/// small-craft bit, chosen the active weight set and total (breach or
/// reserve, from its own cache or from `tw_weights`), and packed
/// `derived(plan).requests` as `(lane, allyId, targetId)` triples of
/// Float64. Returns the decision kind (`0` none, `1` support, `2` attack)
/// and writes `[lane, sourceLane, allyId, targetId-or-lane-slot]`.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn tw_decision(
    c: f64,
    support: f64,
    small: i32,
    site: f64,
    total: f64,
    w_at: i32,
    counts_at: i32,
    req_at: i32,
    req_n: i32,
    out: i32,
) -> i32 {
    require(
        fits(w_at, 9, 8)
            && fits(counts_at, 9, 8)
            && fits(req_at, i64::from(req_n), 24)
            && fits(out, 4, 8),
    );
    // SAFETY: all spans were bounds-checked above; the host keeps each region
    // exclusive to this synchronous export.
    let (kind, values) = unsafe {
        let weights = &*(w_at as usize as *const [f64; frontline::LANES]);
        let counts = &*(counts_at as usize as *const [f64; frontline::LANES]);
        let requests = core::slice::from_raw_parts(req_at as usize as *const [f64; 3], req_n as usize);
        frontline::decision(c, support, small != 0, site, total, weights, requests, counts)
    };
    // SAFETY: the out span was bounds-checked above.
    unsafe {
        let slot = core::slice::from_raw_parts_mut(out as usize as *mut f64, 4);
        slot.copy_from_slice(&values);
    }
    kind
}

/// `Teamwork.approach(s, target, base, decision)` with the decision's
/// `lane` and `sourceLane` passed directly; writes `[x, y]` to `out`.
#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "C" fn tw_approach(
    s_x: f64,
    s_y: f64,
    target_x: f64,
    target_y: f64,
    base_x: f64,
    base_y: f64,
    lane: f64,
    source_lane: f64,
    out: i32,
) {
    require(fits(out, 2, 8));
    let (x, y) = frontline::team_approach(
        &HostJsMath, s_x, s_y, target_x, target_y, base_x, base_y, lane, source_lane,
    );
    // SAFETY: see `fl_advance`.
    unsafe { write_pair(out, x, y) };
}
