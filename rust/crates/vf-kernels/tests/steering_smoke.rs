//! Host smoke test: drives the steering kernel through the same absolute
//! addressing the WebAssembly host uses, so a rejected input surfaces as a real
//! panic message here instead of an anonymous `env.abort` in the browser.

use vf_kernels::{steering, EuclideanHypot, Mem};

const OUTPUT: usize = 65_536;
const RECORD_BASE: usize = 65_600;
const CAPACITY: usize = 8;

/// Writes one 128-byte record in the layout `SteeringKernel.write` produces.
#[allow(clippy::too_many_arguments)]
fn write_record(mem: Mem, index: usize, x: f64, y: f64, vx: f64, vy: f64, r: f64, group: f64, system: f64, team: f64) {
    let at = RECORD_BASE + index * 128;
    unsafe {
        mem.set_f64(at, x);
        mem.set_f64(at + 8, y);
        mem.set_f64(at + 16, vx);
        mem.set_f64(at + 24, vy);
        mem.set_f64(at + 32, r);
        mem.set_f64(at + 40, x);
        mem.set_f64(at + 48, y);
        mem.set_f64(at + 56, vx);
        mem.set_f64(at + 64, vy);
        mem.set_f64(at + 72, group);
        mem.set_f64(at + 80, system);
        mem.set_f64(at + 88, team);
        mem.set_f64(at + 96, 1.0); // alive
        mem.set_f64(at + 104, 0.0); // not in transit
        mem.set_f64(at + 112, 0.0); // not warping
    }
}

#[test]
fn two_overlapping_ships_separate() {
    let mut block = vec![0u8; 200_000];
    let mem = unsafe { Mem::new(block.as_mut_ptr()) };
    // Owner at the origin, one hostile hull 40 units to the right, overlapping.
    write_record(mem, 0, 0.0, 0.0, 0.0, 0.0, 12.0, 0.0, 0.0, 0.0);
    write_record(mem, 1, 40.0, 0.0, 0.0, 0.0, 20.0, 0.0, 0.0, 1.0);
    let index_area = RECORD_BASE + CAPACITY * 128;
    unsafe {
        (block.as_mut_ptr().wrapping_add(index_area) as *mut i32).write(0);
        (block.as_mut_ptr().wrapping_add(index_area + 4) as *mut i32).write(1);
    }
    unsafe {
        steering::neighbors(
            mem,
            RECORD_BASE,
            index_area,
            2,
            0,
            70.0,
            true,
            true,
            true,
            true,
            false,
            1.0,
            0.0,
            1.0,
            OUTPUT,
            EuclideanHypot,
        );
    }
    let out: [f64; 8] = unsafe {
        let mut values = [0.0f64; 8];
        for (slot, value) in values.iter_mut().enumerate() {
            *value = ((block.as_ptr().wrapping_add(OUTPUT) as *const f64).add(slot)).read_unaligned();
        }
        values
    };
    println!("outputs: {out:?}");
    // The owner is pushed away from the other hull, i.e. separation along -x.
    assert!(out[0] < 0.0, "separation should push along -x, got {}", out[0]);
    assert!(out[1].abs() < 1e-12, "no y separation expected, got {}", out[1]);
    assert_eq!(out[6] as i32, 0, "no cohesion contributors expected");
    assert_eq!(out[7], 1.0, "close obstacle expected at this range");
}
