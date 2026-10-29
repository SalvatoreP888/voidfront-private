//! Six-neighbour voxel connected-components (BFS).
//!
//! Ported line-for-line from `components` in `modular/js/06-v2-core.js`, which
//! `gridComponents` in `03-main.js` uses when the CPU topology kernel is on, and
//! which the GPU pass in `01-compute.js`/`topology.wgsl` reproduces. Group order,
//! queue order and neighbour visit order are preserved exactly, so the produced
//! groups are identical to the reference for identical material.
//!
//! The function owns no memory: the host supplies the scratch and output regions,
//! which is what keeps the shipped WebAssembly allocator-free and stack-free.

/// Splits a `nx * ny * nz` voxel volume into connected components.
///
/// * `mat` — `n` material bytes; any non-zero byte is solid. The length must
///   equal `plane * nz` with `plane = nx * ny` computed with the reference's
///   wrapping i32 multiply; that is the reference's own precondition (its
///   `Invalid hull volume dimensions.` throw), enforced by the host wrapper
///   before this runs. Zero-crossing sizes are rejected by the wrapper too.
/// * `seen` / `queue` — scratch of length at least `n`; `seen` is cleared here,
///   exactly as the reference's `workspace.seen.fill(0, 0, n)`.
/// * `counts` — one `u32` per group, written from index 0.
/// * `cells` — the groups concatenated in order. Capacity must be at least
///   `groups + 1` `u32`s; the boundary gate enforces `n + 1`, which covers the
///   worst case (every solid cell its own group).
///
/// Returns the number of groups.
///
/// # Assumptions (established by the host wrapper / boundary gate)
///
/// * `n == (nx * ny) * nz` under the reference's wrapping i32 arithmetic, with
///   `nx`, `ny`, `nz` positive and the true product equal to `n` — this keeps
///   every neighbour index inside `mat`/`seen`.
/// * `seen.len() >= n`, `queue.len() >= n`, `counts.len() >= n / 2 + 2` and
///   `cells.len() >= n + 1`.
pub fn components(
    mat: &[u8],
    nx: i32,
    ny: i32,
    nz: i32,
    seen: &mut [u8],
    queue: &mut [i32],
    counts: &mut [u32],
    cells: &mut [u32],
) -> usize {
    let n = mat.len();
    // The shipped boundary rejects these (the reference would divide by zero);
    // returning "no groups" exists so a host misuse cannot index out of bounds.
    if nx <= 0 || ny <= 0 || nz <= 0 {
        return 0;
    }
    seen.iter_mut().take(n).for_each(|v| *v = 0);
    // The reference computes `plane = nx * ny` and `plane * nz` with i32
    // wrapping; the host wrapper reproduces the same wrapping test against
    // `mat.length`, so a volume that reaches here has a consistent product.
    let plane = (nx.wrapping_mul(ny)) as usize;
    let mut group = 0usize; // groups.length in the reference
    let mut at = 0usize; // cells.push position in the reference
    for start in 0..n {
        if mat[start] == 0 || seen[start] != 0 {
            continue;
        }
        let mut head = 0usize;
        let mut tail = 1usize;
        queue[0] = start as i32;
        seen[start] = 1;
        let group_begin = at;
        while head < tail {
            let k = queue[head] as usize;
            head += 1;
            cells[at] = k as u32;
            at += 1;
            // The reference splits `k` with `(k / plane) | 0` and `(rem / nx) | 0`;
            // truncating division is what Rust's `/` on integers already is.
            let z = k / plane;
            let rem = k - z * plane;
            let y = rem / nx as usize;
            let x = rem - y * nx as usize;
            if x != 0 {
                let q = k - 1;
                if mat[q] != 0 && seen[q] == 0 {
                    seen[q] = 1;
                    queue[tail] = q as i32;
                    tail += 1;
                }
            }
            if x < nx as usize - 1 {
                let q = k + 1;
                if mat[q] != 0 && seen[q] == 0 {
                    seen[q] = 1;
                    queue[tail] = q as i32;
                    tail += 1;
                }
            }
            if y != 0 {
                let q = k - nx as usize;
                if mat[q] != 0 && seen[q] == 0 {
                    seen[q] = 1;
                    queue[tail] = q as i32;
                    tail += 1;
                }
            }
            if y < ny as usize - 1 {
                let q = k + nx as usize;
                if mat[q] != 0 && seen[q] == 0 {
                    seen[q] = 1;
                    queue[tail] = q as i32;
                    tail += 1;
                }
            }
            if z != 0 {
                let q = k - plane;
                if mat[q] != 0 && seen[q] == 0 {
                    seen[q] = 1;
                    queue[tail] = q as i32;
                    tail += 1;
                }
            }
            if z < nz as usize - 1 {
                let q = k + plane;
                if mat[q] != 0 && seen[q] == 0 {
                    seen[q] = 1;
                    queue[tail] = q as i32;
                    tail += 1;
                }
            }
        }
        counts[group] = (at - group_begin) as u32;
        group += 1;
    }
    group
}
