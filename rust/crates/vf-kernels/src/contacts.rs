//! Ordered Float64 contact resolution with certified static-obstacle motion.
//!
//! Ported line-for-line from the frozen reference
//! `tools/fixtures/vf056-steering-kernel.ts` (`circleTime`, `contactMotion`,
//! `contactPair`, `buildContactGrid`, `contactCell`, `contactPeak`, `contacts`).
//!
//! Record fields (byte offsets, see [`crate::mem::record::contact`]):
//! `x, y, vx, vy, r, id, inverse structural mass, alive, transit`, then the
//! certified rectangle `x0, x1, y0, y1`, its empty certificate flag, and the
//! local static-circle list address and count.
//!
//! Pairs outside prepared rectangles, and singular vectors, return to the
//! unchanged host sweep/trig math; unsuccessful stages replay all JS passes.

use crate::js::{fmax, fmin, floor, sqrt, Hypot};
use crate::mem::{
    record::contact as f, record::STATIC_CELL, record::STATIC_STRIDE, record::STRIDE, Mem,
};

/// Cell size of the kernel's own sparse point grids.
const GRID_CELL_LARGE: f64 = 220.0;
/// Cell size of the kernel's fighter-sized point grids.
const GRID_CELL_SMALL: f64 = 64.0;
/// Key packing stride shared with `StaticGrid.near`/`Grid.key`.
const KEY_SCALE: i32 = 16384;
/// Multiplier of the reference's two-round open-addressing hash.
const HASH_MULTIPLIER: i32 = 0x45d9f3b;

/// The reference's `key ^ key>>>16` double-multiply hash, including the final
/// mixing shift used to pick a slot. `>>>` is a logical shift on the 32-bit
/// pattern, so the round trip through `u32` reproduces it exactly.
#[inline(always)]
fn hash_slot(key: i32) -> i32 {
    let mut hash = (key ^ ((key as u32 >> 16) as i32)).wrapping_mul(HASH_MULTIPLIER);
    hash = (hash ^ ((hash as u32 >> 16) as i32)).wrapping_mul(HASH_MULTIPLIER);
    hash ^ ((hash as u32 >> 16) as i32)
}

/// First contact time along the segment `(x,y) -> (ex,ey)` against a circle,
/// or `0` when already overlapping and infinity when there is no hit.
#[inline]
unsafe fn circle_time(x: f64, y: f64, ex: f64, ey: f64, cx: f64, cy: f64, r: f64) -> f64 {
    let dx = ex - x;
    let dy = ey - y;
    let ox = x - cx;
    let oy = y - cy;
    let a = dx * dx + dy * dy;
    let c = ox * ox + oy * oy - r * r;
    if c < -0.001 {
        return 0.0;
    }
    if a < 1e-14 {
        return f64::INFINITY;
    }
    let b = ox * dx + oy * dy;
    if b >= 0.0 {
        return f64::INFINITY;
    }
    let det = b * b - a * c;
    if det < 0.0 {
        return f64::INFINITY;
    }
    let t = (-b - sqrt(det)) / a;
    if t >= -1e-7 && t <= 1.0 {
        fmax(0.0, t)
    } else {
        f64::INFINITY
    }
}

/// Exact host `moveSafe(false)` inside a certified rectangle. Local circles
/// cover every possible hit; cell/ordinal rank reproduces `StaticGrid.near`'s
/// tie order. A center fallback or a segment leaving that rectangle returns to
/// the host (`false`).
///
/// # Safety
/// `mem` must cover the actor record at `q` and the static packet at `statics`,
/// with the record's local list addressing ordinals inside that packet.
unsafe fn contact_motion<H: Hypot>(
    mem: Mem,
    q: usize,
    mut dx: f64,
    mut dy: f64,
    w: f64,
    h: f64,
    statics: usize,
    hypot: H,
) -> bool {
    let mut x = mem.f64(q);
    let mut y = mem.f64(q + f::Y);
    let r = mem.f64(q + f::R);
    let x0 = mem.f64(q + f::CERT_X0);
    let x1 = mem.f64(q + f::CERT_X1);
    let y0 = mem.f64(q + f::CERT_Y0);
    let y1 = mem.f64(q + f::CERT_Y1);
    let list = mem.f64(q + f::LOCAL_LIST) as usize;
    let count = mem.f64(q + f::LOCAL_COUNT) as i32;

    let mut k = 0i32;
    while k < 4 && dx.abs() + dy.abs() > 0.00001 {
        let ex = x + dx;
        let ey = y + dy;
        if !(x >= x0 && x <= x1 && y >= y0 && y <= y1 && ex >= x0 && ex <= x1 && ey >= y0 && ey <= y1)
        {
            return false;
        }
        let mut hit = 0usize;
        let mut time = f64::INFINITY;
        let mut rank = f64::INFINITY;
        let mut ordinal = f64::INFINITY;
        if count != 0 {
            let mx = (x + ex) / 2.0;
            let my = (y + ey) / 2.0;
            let range = hypot.hypot(ex - x, ey - y) / 2.0 + r + 2.0;
            let lx = mx - range;
            let hx = mx + range;
            let ly = my - range;
            let hy = my + range;
            let ix0 = floor(lx / STATIC_CELL);
            let ix1 = floor(hx / STATIC_CELL);
            let iy0 = floor(ly / STATIC_CELL);
            let iy1 = floor(hy / STATIC_CELL);
            let mut j = 0i32;
            while j < count {
                let c = statics + mem.i32(list + j as usize * 4) as u32 as usize * STATIC_STRIDE;
                let cx = mem.f64(c);
                let cy = mem.f64(c + 8);
                let cr = mem.f64(c + 16);
                if !(cx + cr >= lx
                    && cx - cr <= hx
                    && cy + cr >= ly
                    && cy - cr <= hy
                    && mem.f64(c + 24) <= ix1
                    && mem.f64(c + 32) >= ix0
                    && mem.f64(c + 40) <= iy1
                    && mem.f64(c + 48) >= iy0)
                {
                    j += 1;
                    continue;
                }
                let t = circle_time(x, y, ex, ey, cx, cy, cr + r + 0.6);
                let key = fmax(iy0, mem.f64(c + 40)) * 16384.0 + fmax(ix0, mem.f64(c + 24));
                let id = mem.f64(c + 56);
                if t < time
                    || (t == time && t < f64::INFINITY && (key < rank || (key == rank && id < ordinal)))
                {
                    time = t;
                    rank = key;
                    ordinal = id;
                    hit = c;
                }
                j += 1;
            }
        }
        if hit == 0 {
            x += dx;
            y += dy;
            break;
        }
        let t = fmax(0.0, time - 0.00005);
        x += dx * t;
        y += dy * t;
        let mut nx = x - mem.f64(hit);
        let mut ny = y - mem.f64(hit + 8);
        let len = hypot.hypot(nx, ny);
        if len < 1e-7 {
            return false;
        }
        nx /= len;
        ny /= len;
        let min = mem.f64(hit + 16) + r + 0.9;
        if len < min {
            x = mem.f64(hit) + nx * min;
            y = mem.f64(hit + 8) + ny * min;
        }
        dx *= 1.0 - t;
        dy *= 1.0 - t;
        let dot = dx * nx + dy * ny;
        if dot < 0.0 {
            dx -= dot * nx;
            dy -= dot * ny;
        }
        k += 1;
    }
    mem.set_f64(q, fmax(r + 1.0, fmin(w - r - 1.0, x)));
    mem.set_f64(q + f::Y, fmax(r + 1.0, fmin(h - r - 1.0, y)));
    true
}

/// Resolves one ordered pair. `1` means resolved, `2` means the pair must be
/// handled by the unchanged host sweep, `0` means no work.
///
/// # Safety
/// See [`contact_motion`].
unsafe fn contact_pair<H: Hypot>(
    mem: Mem,
    base: usize,
    owner: i32,
    index: i32,
    w: f64,
    h: f64,
    statics: usize,
    hypot: &H,
) -> i32 {
    let a = base + owner as usize * STRIDE;
    let b = base + index as usize * STRIDE;
    if index == owner || mem.f64(b + f::ALIVE) == 0.0 || mem.f64(b + f::TRANSIT) != 0.0 {
        return 0;
    }
    let ar = mem.f64(a + f::R);
    let br = mem.f64(b + f::R);
    let aid = mem.f64(a + f::ID);
    let bid = mem.f64(b + f::ID);
    if if ar < 20.0 {
        br >= 20.0 || bid <= aid
    } else {
        br >= 20.0 && bid <= aid
    } {
        return 0;
    }
    let ax = mem.f64(a);
    let ay = mem.f64(a + f::Y);
    let bx = mem.f64(b);
    let by = mem.f64(b + f::Y);
    let dx = bx - ax;
    let dy = by - ay;
    let min = ar + br + 1.2;
    let len2 = dx * dx + dy * dy;
    if len2 >= min * min {
        return 0;
    }
    let len = sqrt(len2);
    if !(len >= 1e-7) {
        return 2;
    }
    let nx = dx / len;
    let ny = dy / len;
    let wa = mem.f64(a + f::INV_MASS);
    let wb = mem.f64(b + f::INV_MASS);
    let sum = wa + wb;
    let push = (min - len) * 0.985;
    if !(wa > 0.0 && wb > 0.0) {
        return 2;
    }
    let adx = -nx * push * wa / sum;
    let ady = -ny * push * wa / sum;
    let bdx = nx * push * wb / sum;
    let bdy = ny * push * wb / sum;
    if !contact_motion(mem, a, adx, ady, w, h, statics, hypot) {
        return 2;
    }
    if !contact_motion(mem, b, bdx, bdy, w, h, statics, hypot) {
        mem.set_f64(a, ax);
        mem.set_f64(a + f::Y, ay);
        return 2;
    }
    let mut avx = mem.f64(a + f::VX);
    let mut avy = mem.f64(a + f::VY);
    let mut bvx = mem.f64(b + f::VX);
    let mut bvy = mem.f64(b + f::VY);
    let vel = (bvx - avx) * nx + (bvy - avy) * ny;
    if vel < 0.0 {
        let j = -vel / sum;
        avx -= j * wa * nx;
        avy -= j * wa * ny;
        bvx += j * wb * nx;
        bvy += j * wb * ny;
    }
    mem.set_f64(a + f::VX, avx);
    mem.set_f64(a + f::VY, avy);
    mem.set_f64(b + f::VX, bvx);
    mem.set_f64(b + f::VY, bvy);
    1
}

/// Builds one sparse point grid, preserving each cell's original list/insertion
/// order. Keys are exact within the host-validated world domain; probing order
/// is never the candidate order. Every entry has storage, including duplicate
/// actor aliases.
///
/// # Safety
/// `mem` must cover the record block at `base`, the ordinal `list`, the `next`
/// chain array and an open-addressed `table` of `capacity` 12-byte entries.
unsafe fn build_contact_grid(
    mem: Mem,
    base: usize,
    list: usize,
    count: i32,
    next: usize,
    table: usize,
    capacity: i32,
    cell: f64,
    small: bool,
) {
    let mut slot = 0i32;
    while slot < capacity {
        mem.set_i32(table + slot as usize * 12, i32::MIN);
        mem.set_i32(table + slot as usize * 12 + 4, -1);
        mem.set_i32(table + slot as usize * 12 + 8, -1);
        slot += 1;
    }
    let mut i = 0i32;
    while i < count {
        let q = base + mem.i32(list + i as usize * 4) as u32 as usize * STRIDE;
        if mem.f64(q + f::ALIVE) == 0.0
            || mem.f64(q + f::TRANSIT) != 0.0
            || (small && !(mem.f64(q + f::R) < 20.0))
        {
            i += 1;
            continue;
        }
        // `y` selects the major part of the key, exactly as `Grid.key` does.
        let key = (floor(mem.f64(q + f::Y) / cell) as i32)
            .wrapping_mul(KEY_SCALE)
            .wrapping_add(floor(mem.f64(q) / cell) as i32);
        let mut slot = (hash_slot(key) & (capacity - 1)) as i32;
        while mem.i32(table + slot as usize * 12) != i32::MIN && mem.i32(table + slot as usize * 12) != key
        {
            slot = (slot + 1) & (capacity - 1);
        }
        let at = table + slot as usize * 12;
        let tail = mem.i32(at + 8);
        mem.set_i32(next + i as usize * 4, -1);
        if tail < 0 {
            mem.set_i32(at, key);
            mem.set_i32(at + 4, i);
        } else {
            mem.set_i32(next + tail as usize * 4, i);
        }
        mem.set_i32(at + 8, i);
        i += 1;
    }
}

/// Head entry of the cell bucket for `key`, or `-1` when the cell is empty.
///
/// # Safety
/// See [`build_contact_grid`].
unsafe fn contact_cell(mem: Mem, table: usize, capacity: i32, key: i32) -> i32 {
    let mut slot = (hash_slot(key) & (capacity - 1)) as i32;
    loop {
        let found = mem.i32(table + slot as usize * 12);
        if found == key {
            return mem.i32(table + slot as usize * 12 + 4);
        }
        if found == i32::MIN {
            return -1;
        }
        slot = (slot + 1) & (capacity - 1);
    }
}

/// Longest bucket chain, reported as grid occupancy.
///
/// # Safety
/// See [`build_contact_grid`].
unsafe fn contact_peak(mem: Mem, next: usize, table: usize, capacity: i32) -> i32 {
    let mut peak = 0i32;
    let mut slot = 0i32;
    while slot < capacity {
        let mut entry = mem.i32(table + slot as usize * 12 + 4);
        let mut n = 0i32;
        while entry >= 0 {
            n += 1;
            entry = mem.i32(next + entry as usize * 4);
        }
        if n > peak {
            peak = n;
        }
        slot += 1;
    }
    peak
}

/// The resumable ordered contact stage.
///
/// Header slots: pass contacts, pass, actor entry, cell x/y, next entry,
/// query x0/x1/y1, blocked owner/other, done, grid builds, native contacts,
/// candidates, new actor. Remaining slots retain occupancy and ordered
/// query-count diagnostics.
///
/// # Safety
/// `mem` must cover every region the host prepared: the record block, ordinal
/// list, chain arrays, both hash tables, the static packet and 24 Float64
/// output slots — the contract `ContactKernel.reserve` establishes.
#[allow(clippy::too_many_arguments)]
pub unsafe fn contacts<H: Hypot>(
    mem: Mem,
    base: usize,
    list: usize,
    count: i32,
    next_n: usize,
    next_s: usize,
    grid_n: usize,
    grid_s: usize,
    capacity: i32,
    w: f64,
    h: f64,
    max_r: f64,
    output: usize,
    resume: bool,
    statics: usize,
    hypot: H,
) {
    if !resume {
        for k in 0..24 {
            mem.set_f64(output + k * 8, 0.0);
        }
        mem.set_f64(output + 168, -1.0);
        mem.set_f64(output + 176, -1.0);
        mem.set_f64(output + 120, 1.0);
        build_contact_grid(mem, base, list, count, next_n, grid_n, capacity, GRID_CELL_LARGE, false);
        build_contact_grid(mem, base, list, count, next_s, grid_s, capacity, GRID_CELL_SMALL, true);
        let peak_n = contact_peak(mem, next_n, grid_n, capacity) as f64;
        mem.set_f64(output + 128, fmax(mem.f64(output + 128), peak_n));
        let peak_s = contact_peak(mem, next_s, grid_s, capacity) as f64;
        mem.set_f64(output + 136, fmax(mem.f64(output + 136), peak_s));
        mem.set_f64(output + 96, 1.0);
    }
    loop {
        let actor = mem.f64(output + 16) as i32;
        if actor >= count {
            let pass = mem.f64(output + 8) as i32 + 1;
            if mem.f64(output) == 0.0 || pass == 3 {
                mem.set_f64(output + 88, 1.0);
                return;
            }
            mem.set_f64(output, 0.0);
            mem.set_f64(output + 8, pass as f64);
            mem.set_f64(output + 16, 0.0);
            mem.set_f64(output + 120, 1.0);
            build_contact_grid(mem, base, list, count, next_n, grid_n, capacity, GRID_CELL_LARGE, false);
            build_contact_grid(mem, base, list, count, next_s, grid_s, capacity, GRID_CELL_SMALL, true);
            let peak_n = contact_peak(mem, next_n, grid_n, capacity) as f64;
            mem.set_f64(output + 128, fmax(mem.f64(output + 128), peak_n));
            let peak_s = contact_peak(mem, next_s, grid_s, capacity) as f64;
            mem.set_f64(output + 136, fmax(mem.f64(output + 136), peak_s));
            mem.set_f64(output + 96, mem.f64(output + 96) + 1.0);
            continue;
        }
        let owner = mem.i32(list + actor as usize * 4);
        let a = base + owner as usize * STRIDE;
        if mem.f64(a + f::ALIVE) == 0.0 || mem.f64(a + f::TRANSIT) != 0.0 {
            mem.set_f64(output + 16, (actor + 1) as f64);
            mem.set_f64(output + 120, 1.0);
            continue;
        }
        let small = mem.f64(a + f::R) < 20.0;
        let cell = if small { GRID_CELL_SMALL } else { GRID_CELL_LARGE };
        let grid = if small { grid_s } else { grid_n };
        let next = if small { next_s } else { next_n };
        if mem.f64(output + 120) != 0.0 {
            let r = mem.f64(a + f::R) + if small { 20.0 } else { max_r } + 4.0;
            let x = mem.f64(a);
            let y = mem.f64(a + f::Y);
            let x0 = floor((x - r) / cell);
            let x1 = floor((x + r) / cell);
            let y0 = floor((y - r) / cell);
            let y1 = floor((y + r) / cell);
            mem.set_f64(output + 24, x0);
            mem.set_f64(output + 32, y0);
            mem.set_f64(output + 40, -2.0);
            mem.set_f64(output + 48, x0);
            mem.set_f64(output + 56, x1);
            mem.set_f64(output + 64, y1);
            mem.set_f64(output + 120, 0.0);
            mem.set_f64(output + 160, 0.0);
        }
        let mut ix = mem.f64(output + 24) as i32;
        let mut iy = mem.f64(output + 32) as i32;
        let mut entry = mem.f64(output + 40) as i32;
        if iy > mem.f64(output + 64) as i32 {
            mem.set_f64(output + if small { 176 } else { 168 }, mem.f64(output + 160));
            mem.set_f64(output + 16, (actor + 1) as f64);
            mem.set_f64(output + 120, 1.0);
            continue;
        }
        if entry == -2 {
            entry = contact_cell(mem, grid, capacity, iy.wrapping_mul(KEY_SCALE).wrapping_add(ix));
        }
        while entry >= 0 {
            let other = mem.i32(list + entry as usize * 4);
            entry = mem.i32(next + entry as usize * 4);
            mem.set_f64(output + 40, entry as f64);
            mem.set_f64(output + 112, mem.f64(output + 112) + 1.0);
            let counted = if small { 152 } else { 144 };
            mem.set_f64(counted + output, mem.f64(counted + output) + 1.0);
            mem.set_f64(output + 160, mem.f64(output + 160) + 1.0);
            let result = contact_pair(mem, base, owner, other, w, h, statics, &hypot);
            if result == 2 {
                mem.set_f64(output + 72, owner as f64);
                mem.set_f64(output + 80, other as f64);
                return;
            }
            if result == 1 {
                mem.set_f64(output, mem.f64(output) + 1.0);
                mem.set_f64(output + 104, mem.f64(output + 104) + 1.0);
            }
        }
        ix += 1;
        if ix > mem.f64(output + 56) as i32 {
            ix = mem.f64(output + 48) as i32;
            iy += 1;
        }
        mem.set_f64(output + 24, ix as f64);
        mem.set_f64(output + 32, iy as f64);
        mem.set_f64(output + 40, -2.0);
    }
}

/// Testable atomic motion primitive; production contacts call the same helper.
///
/// # Safety
/// See [`contact_motion`].
pub unsafe fn motion<H: Hypot>(
    mem: Mem,
    q: usize,
    dx: f64,
    dy: f64,
    w: f64,
    h: f64,
    statics: usize,
    hypot: H,
) -> bool {
    contact_motion(mem, q, dx, dy, w, h, statics, hypot)
}
