//! Ordered Float64 steering-neighbor accumulation.
//!
//! Ported line-for-line from the frozen reference
//! `tools/fixtures/vf056-steering-kernel.ts` (`neighbors`), which is itself the
//! Float64 transcription of VF-045's ordered steering loop. Candidate order,
//! contributor order, and every arithmetic operation are preserved, so the
//! eight output slots are bit-identical to the reference for identical records.

use crate::js::{fmax, fmin, sqrt, Hypot};
use crate::mem::{record::steering as f, record::STRIDE, Mem};

/// Accumulates separation, evasion, hostile-hull avoidance and cohesion for one
/// owner over an ordered candidate list.
///
/// Outputs eight Float64 slots at `output`:
/// `[sepX, sepY, cohX, cohY, avx, avy, n, closeObstacle]`.
///
/// # Safety
/// `mem` must address a block containing `count` Int32 ordinals at `indices`,
/// an owner and every referenced record at `base`, and eight writable Float64
/// slots at `output` — the same contract the WebAssembly host already satisfies.
pub unsafe fn neighbors<H: Hypot>(
    mem: Mem,
    base: usize,
    indices: usize,
    count: i32,
    owner: i32,
    pad: f64,
    small: bool,
    fighter: bool,
    battle: bool,
    tactical: bool,
    imperium: bool,
    goal_x: f64,
    goal_y: f64,
    goal_distance: f64,
    output: usize,
    hypot: H,
) {
    let s = base + owner as usize * STRIDE;
    let sx = mem.f64(s);
    let sy = mem.f64(s + f::Y);
    let svx = mem.f64(s + f::VX);
    let svy = mem.f64(s + f::VY);
    let sr = mem.f64(s + f::R);
    let group = mem.f64(s + f::GROUP);
    let system = mem.f64(s + f::SYSTEM);
    let team = mem.f64(s + f::TEAM);
    let mut sep_x = 0.0f64;
    let mut sep_y = 0.0f64;
    let mut coh_x = 0.0f64;
    let mut coh_y = 0.0f64;
    let mut avx = 0.0f64;
    let mut avy = 0.0f64;
    let mut n = 0i32;
    let mut close_obstacle = false;

    let mut i = 0i32;
    while i < count {
        let index = mem.i32(indices + i as usize * 4);
        let o = base + index as usize * STRIDE;
        // The owner itself, dead bodies and arriving (in-transit) bodies never
        // contribute, exactly as in the reference order.
        if index == owner || mem.f64(o + f::ALIVE) == 0.0 || mem.f64(o + f::TRANSIT) != 0.0 {
            i += 1;
            continue;
        }
        let ox = sx - mem.f64(o);
        let oy = sy - mem.f64(o + f::Y);
        let radius = mem.f64(o + f::R);
        let safe = sr + radius + pad;
        let reach = fmax(if small { 240.0 } else { 0.0 }, safe + 180.0) + 1.0;
        if ox.abs() > reach || oy.abs() > reach {
            i += 1;
            continue;
        }
        // The original axis guard retains the square's distant corners. All
        // contributors are inside safe+180 (or 240 for cohesion), including the
        // close-obstacle and hostile-hull tests, so this squared-distance
        // rejection drops only candidates that would change nothing.
        let d2 = ox * ox + oy * oy;
        if d2 > reach * reach {
            i += 1;
            continue;
        }
        let close_reach = sr + radius + 22.0;
        if tactical
            && !close_obstacle
            && ox.abs() <= close_reach + 1.0
            && oy.abs() <= close_reach + 1.0
            && hypot.hypot(ox, oy) < close_reach
        {
            close_obstacle = true;
        }
        if mem.f64(o + f::WARP) > 0.0 {
            i += 1;
            continue;
        }
        if d2 < safe * safe {
            let root = sqrt(d2);
            let od = if root == 0.0 { 0.1 } else { root };
            let factor = (safe - od) / safe;
            sep_x += ox / od * factor;
            sep_y += oy / od * factor;
        }
        if d2 < (safe + 180.0) * (safe + 180.0) {
            let rvx = svx - mem.f64(o + f::VX);
            let rvy = svy - mem.f64(o + f::VY);
            let rv2 = rvx * rvx + rvy * rvy;
            if rv2 > 1.0 {
                let tau = fmax(0.0, fmin(2.3, -(ox * rvx + oy * rvy) / rv2));
                let xx = ox + rvx * tau;
                let yy = oy + rvy * tau;
                let dd2 = xx * xx + yy * yy;
                if tau > 0.08 && dd2 < safe * safe {
                    let root = sqrt(dd2);
                    let close = if root == 0.0 { 1.0 } else { root };
                    let factor = (1.0 - fmin(1.0, close / safe)) * if fighter { 0.60 } else { 0.45 };
                    sep_x += (if close > 1.0 { xx / close } else { -goal_y / goal_distance }) * factor;
                    sep_y += (if close > 1.0 { yy / close } else { goal_x / goal_distance }) * factor;
                }
            }
        }
        if fighter
            && battle
            && mem.f64(o + f::TEAM) != team
            && radius >= 20.0
            && d2 < (radius + 170.0) * (radius + 170.0)
        {
            let root = sqrt(d2);
            let od = if root == 0.0 { 1.0 } else { root };
            let factor = (1.0 - fmin(1.0, (od - radius) / 170.0)) * 0.55 * if imperium { 0.35 } else { 1.0 };
            sep_x += ox / od * factor;
            sep_y += oy / od * factor;
        }
        if small
            && group != 0.0
            && mem.f64(o + f::GROUP) == group
            && mem.f64(o + f::SYSTEM) == system
            && d2 < 240.0 * 240.0
            && n < 20
        {
            coh_x += mem.f64(o + f::PREV_X);
            coh_y += mem.f64(o + f::PREV_Y);
            avx += mem.f64(o + f::PREV_VX);
            avy += mem.f64(o + f::PREV_VY);
            n += 1;
        }
        i += 1;
    }

    mem.set_f64(output, sep_x);
    mem.set_f64(output + 8, sep_y);
    mem.set_f64(output + 16, coh_x);
    mem.set_f64(output + 24, coh_y);
    mem.set_f64(output + 32, avx);
    mem.set_f64(output + 40, avy);
    mem.set_f64(output + 48, n as f64);
    mem.set_f64(output + 56, if close_obstacle { 1.0 } else { 0.0 });
}
