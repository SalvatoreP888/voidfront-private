//! Voidfront simulation kernels in Rust.
//!
//! This crate is the native implementation of the ordered Float64 steering and
//! contact kernels that previously shipped as an AssemblyScript-compiled blob.
//! Behaviour is a 1:1 port of the frozen reference
//! `tools/fixtures/vf056-steering-kernel.ts`; the parity gate is the repository's
//! own bit-exact oracle (`Object.is` on every accumulated value), not a tolerance.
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

pub mod contacts;
pub mod js;
pub mod mem;
pub mod steering;

pub use contacts::{contacts, motion};
pub use js::{EuclideanHypot, Hypot};
pub use mem::{record, Mem};
pub use steering::neighbors;
