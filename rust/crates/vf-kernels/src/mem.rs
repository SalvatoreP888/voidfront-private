//! Byte-addressed view of one linear memory block.
//!
//! The reference kernels take raw `usize` addresses into WebAssembly linear
//! memory (`base`, `indices`, `output`, `statics`) and read 128-byte actor
//! records out of them. This port keeps that exact addressing model so the
//! ported code stays line-for-line comparable with the reference, while still
//! compiling for a host target where the same offsets are applied to an
//! ordinary buffer.

/// A base address plus the record addressing helpers shared by every kernel.
///
/// The address is held as an integer, and every access converts it back with an
/// `int-to-ptr` cast. That is deliberate. In a WebAssembly module the host's
/// arena is addressed by absolute byte offset from the start of linear memory, so
/// the natural base is zero — but a *pointer* built as `null.add(offset)` is
/// poison in LLVM's model (pointer arithmetic on the null pointer is undefined),
/// and the optimizer is entitled to act on that: with `std` it read the module's
/// own stack, and in the shipped build every export collapsed into an abort stub
/// while still compiling and exporting the right names. Casting the integer
/// address to a pointer instead describes what wasm actually does: the address
/// space is linear memory.
#[derive(Clone, Copy)]
pub struct Mem {
    base: usize,
}

impl Mem {
    /// Wraps the start of a memory block.
    ///
    /// # Safety
    /// The caller guarantees the block stays valid and unaliased for the lifetime
    /// of the kernel call that uses it, exactly as the WebAssembly host
    /// guarantees for its linear memory during a synchronous export.
    #[inline(always)]
    pub unsafe fn new(base: *mut u8) -> Self {
        Self { base: base.addr() }
    }

    /// Reads a Float64 at a byte offset.
    #[inline(always)]
    pub unsafe fn f64(self, at: usize) -> f64 {
        ((self.base + at) as *const f64).read_unaligned()
    }

    /// Writes a Float64 at a byte offset.
    #[inline(always)]
    pub unsafe fn set_f64(self, at: usize, value: f64) {
        ((self.base + at) as *mut f64).write_unaligned(value);
    }

    /// Reads an Int32 at a byte offset.
    #[inline(always)]
    pub unsafe fn i32(self, at: usize) -> i32 {
        ((self.base + at) as *const i32).read_unaligned()
    }

    /// Writes an Int32 at a byte offset.
    #[inline(always)]
    pub unsafe fn set_i32(self, at: usize, value: i32) {
        ((self.base + at) as *mut i32).write_unaligned(value);
    }

    /// Reads a signed byte at a byte offset (a staged `Int8Array` cell).
    #[inline(always)]
    pub unsafe fn i8(self, at: usize) -> i8 {
        ((self.base + at) as *const i8).read_unaligned()
    }
}

/// One packed actor record. The host writes these fields; the kernels only
/// read (and, for contacts, update position and velocity).
///
/// Slot constants are byte offsets named after the host field they address, so
/// the individual items are intentionally undocumented.
#[allow(missing_docs)]
pub mod record {
    /// Bytes per actor record (16 Float64 slots).
    pub const STRIDE: usize = 128;

    /// Steering record slots, as written by `SteeringKernel.write`.
    pub mod steering {
        pub const X: usize = 0;
        pub const Y: usize = 8;
        pub const VX: usize = 16;
        pub const VY: usize = 24;
        pub const R: usize = 32;
        pub const PREV_X: usize = 40;
        pub const PREV_Y: usize = 48;
        pub const PREV_VX: usize = 56;
        pub const PREV_VY: usize = 64;
        pub const GROUP: usize = 72;
        pub const SYSTEM: usize = 80;
        pub const TEAM: usize = 88;
        pub const ALIVE: usize = 96;
        pub const TRANSIT: usize = 104;
        pub const WARP: usize = 112;
    }

    /// Contact record slots, as written by `ContactKernel.write` and
    /// `ContactKernel.prepareAll`.
    pub mod contact {
        pub const X: usize = 0;
        pub const Y: usize = 8;
        pub const VX: usize = 16;
        pub const VY: usize = 24;
        pub const R: usize = 32;
        pub const ID: usize = 40;
        /// `1 / (mass * (0.25 + 0.75 * structure))`.
        pub const INV_MASS: usize = 48;
        pub const ALIVE: usize = 56;
        pub const TRANSIT: usize = 64;
        pub const CERT_X0: usize = 72;
        pub const CERT_X1: usize = 80;
        pub const CERT_Y0: usize = 88;
        pub const CERT_Y1: usize = 96;
        pub const CERT_EMPTY: usize = 104;
        /// Byte address of this actor's local static-circle ordinal list.
        pub const LOCAL_LIST: usize = 112;
        /// Number of entries in that list.
        pub const LOCAL_COUNT: usize = 120;
    }

    /// One packed static obstacle circle: `x, y, r, ix0, ix1, iy0, iy1, ordinal`.
    pub const STATIC_STRIDE: usize = 64;
    /// Cell size of the host's `StaticGrid`.
    pub const STATIC_CELL: f64 = 360.0;
}
