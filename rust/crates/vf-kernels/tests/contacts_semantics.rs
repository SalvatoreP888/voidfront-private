//! Host-side tests for the contact/motion kernels, exercising the public API
//! through the same absolute byte addressing the WebAssembly bridge uses.
//!
//! Fixtures are packed from `vf_kernels::mem::record` offsets: 128-byte actor
//! records (`STRIDE`) carrying the contact slots, and 64-byte static-circle
//! records (`STATIC_STRIDE`) addressed by ordinal from an actor's local list.
//! These tests pin the documented motion and three-pass contact semantics
//! before any artifact is built from the kernel.

use vf_kernels::mem::{
    record::{contact as c, STATIC_CELL},
    Mem,
};
use vf_kernels::{contacts, motion, EuclideanHypot};

fn arena(bytes: usize) -> Vec<u8> {
    vec![0u8; bytes]
}

fn write_record(mem: Mem, at: usize, x: f64, y: f64, r: f64, id: f64, inv_mass: f64) {
    unsafe {
        mem.set_f64(at + c::X, x);
        mem.set_f64(at + c::Y, y);
        mem.set_f64(at + c::VX, 0.0);
        mem.set_f64(at + c::VY, 0.0);
        mem.set_f64(at + c::R, r);
        mem.set_f64(at + c::ID, id);
        mem.set_f64(at + c::INV_MASS, inv_mass);
        mem.set_f64(at + c::ALIVE, 1.0);
        mem.set_f64(at + c::TRANSIT, 0.0);
    }
}

fn write_certificate(mem: Mem, at: usize, x0: f64, x1: f64, y0: f64, y1: f64) {
    unsafe {
        mem.set_f64(at + c::CERT_X0, x0);
        mem.set_f64(at + c::CERT_X1, x1);
        mem.set_f64(at + c::CERT_Y0, y0);
        mem.set_f64(at + c::CERT_Y1, y1);
        mem.set_f64(at + c::CERT_EMPTY, 1.0);
    }
}

fn set_locals(mem: Mem, at: usize, list: usize, count: f64) {
    unsafe {
        mem.set_f64(at + c::LOCAL_LIST, list as f64);
        mem.set_f64(at + c::LOCAL_COUNT, count);
    }
}

fn write_static(mem: Mem, at: usize, x: f64, y: f64, r: f64, ordinal: f64) {
    unsafe {
        mem.set_f64(at, x);
        mem.set_f64(at + 8, y);
        mem.set_f64(at + 16, r);
        mem.set_f64(at + 24, ((x - r) / STATIC_CELL).floor());
        mem.set_f64(at + 32, ((x + r) / STATIC_CELL).floor());
        mem.set_f64(at + 40, ((y - r) / STATIC_CELL).floor());
        mem.set_f64(at + 48, ((y + r) / STATIC_CELL).floor());
        mem.set_f64(at + 56, ordinal);
    }
}

#[test]
fn motion_with_empty_packet_advances_inside_certified_rectangle() {
    let mut backing = arena(4096);
    let mem = unsafe { Mem::new(backing.as_mut_ptr()) };
    let actor = 1024usize;
    let statics = 2048usize;
    write_record(mem, actor, 100.0, 100.0, 10.0, 1.0, 1.0);
    write_certificate(mem, actor, 0.0, 200.0, 0.0, 200.0);
    set_locals(mem, actor, 0, 0.0);
    // The packet holds a circle that would intersect this segment, but an empty
    // local list certifies that no local static can touch the actor.
    write_static(mem, statics, 130.0, 100.0, 5.0, 0.0);

    let moved = unsafe { motion(mem, actor, 40.0, 0.0, 1000.0, 1000.0, statics, EuclideanHypot) };
    assert!(moved, "an empty certified packet must resolve natively");
    unsafe {
        assert_eq!(mem.f64(actor + c::X), 140.0);
        assert_eq!(mem.f64(actor + c::Y), 100.0);
    }
}

#[test]
fn motion_stops_at_a_listed_static_circle() {
    let mut backing = arena(4096);
    let mem = unsafe { Mem::new(backing.as_mut_ptr()) };
    let actor = 1024usize;
    let statics = 2048usize;
    let list = 2560usize;
    write_record(mem, actor, 100.0, 100.0, 10.0, 1.0, 1.0);
    write_certificate(mem, actor, 0.0, 300.0, 0.0, 300.0);
    set_locals(mem, actor, list, 1.0);
    // One 5-unit circle at (130,100), addressed by ordinal 0 from the local list.
    write_static(mem, statics, 130.0, 100.0, 5.0, 0.0);
    unsafe { mem.set_i32(list, 0) };

    let moved = unsafe { motion(mem, actor, 100.0, 0.0, 1000.0, 1000.0, statics, EuclideanHypot) };
    assert!(moved, "a certified hit inside the rectangle must resolve natively");
    unsafe {
        let x = mem.f64(actor + c::X);
        let y = mem.f64(actor + c::Y);
        assert!((x - 114.1).abs() < 1e-9, "actor should rest on the padded circle at x=114.1, got {x}");
        assert_eq!(y, 100.0, "a head-on hit must not deflect in y");
        assert_eq!(mem.f64(actor + c::VX), 0.0);
        assert_eq!(mem.f64(actor + c::VY), 0.0);
    }
}

#[test]
fn motion_leaving_certified_rectangle_falls_back_atomically() {
    let mut backing = arena(4096);
    let mem = unsafe { Mem::new(backing.as_mut_ptr()) };
    let actor = 1024usize;
    let statics = 2048usize;
    write_record(mem, actor, 100.0, 100.0, 10.0, 1.0, 1.0);
    write_certificate(mem, actor, 50.0, 150.0, 50.0, 150.0);
    set_locals(mem, actor, 0, 0.0);

    let moved = unsafe { motion(mem, actor, 100.0, 0.0, 1000.0, 1000.0, statics, EuclideanHypot) };
    assert!(!moved, "a segment leaving the certified rectangle must defer to the host");
    unsafe {
        assert_eq!(mem.f64(actor + c::X), 100.0, "fallback must leave the record untouched");
        assert_eq!(mem.f64(actor + c::Y), 100.0, "fallback must leave the record untouched");
    }
}

#[test]
fn contacts_empty_stage_finishes_and_resumes_without_work() {
    let mut backing = arena(16384);
    let mem = unsafe { Mem::new(backing.as_mut_ptr()) };
    let base = 1024usize;
    let list = 2048usize;
    let next_n = 2304usize;
    let next_s = 2560usize;
    let grid_n = 3072usize;
    let grid_s = 4096usize;
    let output = 6144usize;
    let statics = 8192usize;
    let capacity = 16i32;

    unsafe {
        contacts(
            mem, base, list, 0, next_n, next_s, grid_n, grid_s, capacity, 1000.0, 1000.0, 50.0,
            output, false, statics, EuclideanHypot,
        );
    }
    unsafe {
        assert_eq!(mem.f64(output + 88), 1.0, "an empty stage must report done");
        assert_eq!(mem.f64(output + 96), 1.0, "one grid build pair per stage start");
        assert_eq!(mem.f64(output + 0), 0.0, "no contacts on an empty stage");
        assert_eq!(mem.f64(output + 104), 0.0, "no native contacts on an empty stage");
        for slot in 0..capacity as usize {
            assert_eq!(mem.i32(grid_n + slot * 12), i32::MIN, "large grid table not cleared");
            assert_eq!(mem.i32(grid_s + slot * 12), i32::MIN, "small grid table not cleared");
        }
    }

    // Resuming a finished empty stage stays finished and does no extra work.
    unsafe {
        contacts(
            mem, base, list, 0, next_n, next_s, grid_n, grid_s, capacity, 1000.0, 1000.0, 50.0,
            output, true, statics, EuclideanHypot,
        );
        assert_eq!(mem.f64(output + 88), 1.0, "resumed empty stage must stay done");
        assert_eq!(mem.f64(output + 96), 1.0, "resumed empty stage must not rebuild grids");
    }
}

#[test]
fn contacts_resolves_overlapping_pair_over_three_passes() {
    let mut backing = arena(16384);
    let mem = unsafe { Mem::new(backing.as_mut_ptr()) };
    let base = 1024usize;
    let list = 2048usize;
    let next_n = 2304usize;
    let next_s = 2560usize;
    let grid_n = 3072usize;
    let grid_s = 4096usize;
    let output = 6144usize;
    let statics = 8192usize;
    let capacity = 16i32;

    // Two small (r < 20) hulls 15 units apart: inside the 21.2 separation band.
    write_record(mem, base, 100.0, 100.0, 10.0, 1.0, 1.0);
    write_record(mem, base + 128, 115.0, 100.0, 10.0, 2.0, 1.0);
    set_locals(mem, base, 0, 0.0);
    set_locals(mem, base + 128, 0, 0.0);
    write_certificate(mem, base, 0.0, 500.0, 0.0, 500.0);
    write_certificate(mem, base + 128, 0.0, 500.0, 0.0, 500.0);
    unsafe {
        mem.set_i32(list, 0);
        mem.set_i32(list + 4, 1);
    }

    unsafe {
        contacts(
            mem, base, list, 2, next_n, next_s, grid_n, grid_s, capacity, 1000.0, 1000.0, 50.0,
            output, false, statics, EuclideanHypot,
        );
    }
    unsafe {
        assert_eq!(mem.f64(output + 88), 1.0, "the pair stage must complete");
        assert_eq!(mem.f64(output + 96), 3.0, "three ordered passes rebuild grids each pass");
        assert_eq!(mem.f64(output + 0), 1.0, "final pass resolves one contact");
        assert_eq!(mem.f64(output + 104), 3.0, "one native contact per pass");
        let ax = mem.f64(base + c::X);
        let bx = mem.f64(base + 128 + c::X);
        assert!(ax < 100.0 && bx > 115.0, "overlapping hulls must separate: a={ax}, b={bx}");
        assert!((bx - ax - 21.2).abs() < 0.01, "separation should approach the padded band, got {}", bx - ax);
        assert_eq!(mem.f64(base + c::Y), 100.0);
        assert_eq!(mem.f64(base + 128 + c::Y), 100.0);
        assert_eq!(mem.f64(base + c::VX), 0.0, "zero relative velocity keeps velocities untouched");
        assert_eq!(mem.f64(base + 128 + c::VX), 0.0);
    }
}
