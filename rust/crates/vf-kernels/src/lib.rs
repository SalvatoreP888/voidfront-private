//! Voidfront simulation kernels in Rust.
//!
//! This crate is the native implementation of the ordered Float64 steering and
//! contact kernels that previously shipped as an AssemblyScript-compiled blob,
//! of the deterministic voxel/save kernels of `modular/js/06-v2-core.js`
//! ([`topology`], [`lead`], [`codec`]), of the component-drive kernels of
//! `modular/js/10-component-core.js` ([`drive`]), of the doctrine kernels
//! of `modular/js/12-battle-pacing.js` and `modular/js/39-capital-tactics.js`
//! ([`doctrine`]), of the frontline and fleet-teamwork kernels of
//! `modular/js/15-frontline.js` and `modular/js/17-fleet-teamwork.js`
//! ([`frontline`]), and of the warship-combat kernels of
//! `modular/js/13-combat-refinement.js` ([`combat`]).
//! Behaviour is a 1:1 port of the frozen references
//! (`tools/fixtures/vf056-steering-kernel.ts` and the
//! shipped JavaScript itself); the parity gate is the repository's own
//! bit-exact oracle (`Object.is` on every value), not a tolerance.
//!
//! Design constraints that the port must never violate:
//!
//! * `no_std`, no allocator, no panics on valid input: the shipped artifact is a
//!   `cdylib` whose only import is the browser's `Math.hypot`.
//! * No floating-point reassociation, no fused multiply-add contraction, no
//!   `recip` approximations: every expression mirrors the reference operand for
//!   operand so results are bit-identical.
//! * Deterministic iteration: candidate order comes from the host, and the
//!   kernels never reorder it.
//!
//! The kernels are generic over [`Hypot`] so the identical source compiles for a
//! host target (unit tests) and for `wasm32-unknown-unknown` (the shipped
//! build), where `vf-wasm` supplies the browser implementation.
//!
//! `no_std` for the shipped WebAssembly build: there is no allocator, no
//! threading and no I/O anywhere in the crate. `sqrt`, `floor` and `abs` come
//! from [`js`], where the wasm build names the libc symbols that the backend
//! lowers to the hardware `f64.sqrt`/`f64.floor` instructions and host test
//! builds use the standard-library methods.

#![cfg_attr(target_arch = "wasm32", no_std)]
#![warn(missing_docs)]
// The kernels operate on one host-owned memory block whose validity is
// established at the `vf-wasm` boundary, so every body inside an `unsafe fn`
// relies on the same documented preconditions rather than re-checking them
// statement by statement. The public boundary validates before calling.
#![allow(unsafe_op_in_unsafe_fn)]

pub mod codec;
pub mod combat;
pub mod contacts;
pub mod doctrine;
pub mod drive;
pub mod frontline;
pub mod js;
pub mod lead;
pub mod mem;
pub mod steering;
pub mod tick;
pub mod topology;

pub use codec::{b64_decode, b64_encode, le, le_size, typed_le, DECODE_INVALID, DECODE_LENGTH, DECODE_OK};
pub use contacts::{contacts, motion};
pub use drive::{
    drive_build, drive_solve, mass_geometry, part_health, part_outputs, output_slot,
    DRIVE_AXIS_STRIDE, DRIVE_BLOCK_HEADER, DRIVE_BLOCK_RESULT, DRIVE_MIRROR_STRIDE,
    DRIVE_PART_SLOTS, OUTPUT_COUNT, OUTPUT_PART_SLOTS,
};
pub use doctrine::{
    angular_control, facing as capital_facing, spacing as capital_spacing, tighten as capital_tighten,
};
pub use js::{EuclideanHypot, HostJsMath, Hypot, Trig};
pub use lead::{fighter_slot, fighter_step, intercept_time, FIGHTER_OUTPUT_SLOTS};
pub use mem::{record, Mem};
pub use steering::neighbors;
pub use topology::components;
