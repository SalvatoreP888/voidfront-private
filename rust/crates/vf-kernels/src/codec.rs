//! Exact little-endian byte and base64 codecs for portable voxel records.
//!
//! Ported operand for operand from `bytesToBase64`, `base64ToBytes` and the
//! per-element loops of `encodeTyped`/`decodeTyped` in
//! `modular/js/06-v2-core.js`, the compact representation `05-save-codec.js`
//! writes for every `mat`/`hp`/`top` typed array of a battle. The rules that
//! make this a port and not a reimplementation:
//!
//! * The alphabet is fixed (`A–Za–z0–9+/`); padding is *only* the trailing
//!   `=`/`==`, and the structural checks run in the reference's order: length
//!   multiple of four, then the body (everything before the padding) must be
//!   alphabet-only — which is exactly what rejecting `=` anywhere but the last
//!   two positions means. A group-internal `=` (the `A=/A` shape that `atob`
//!   would tolerate) fails here because the reference's body regex fails.
//! * Element conversion follows the ECMAScript `DataView` rules, not Rust's
//!   saturating casts: `ToUint32`/`toInt32` wrap modulo 2³² over the truncated
//!   value and `NaN`/infinities become `0`. Float32 elements round to
//!   nearest-even (`as f32` matches `Math.fround` on IEEE-754 targets; the host
//!   tests pin values that would expose double rounding).
//! * Decoding is strict: a single illegal byte fails the whole record before
//!   any element is handed to the caller, mirroring the reference's throw.

/// Status: success; the decoded bytes are written.
pub const DECODE_OK: i32 = 0;
/// Status: the text is not well-formed compact base64 (length, padding or
/// alphabet). The reference message is `Invalid compact voxel bytes.`
pub const DECODE_INVALID: i32 = -1;
/// Status: the text decodes to a different number of bytes than the caller's
/// declared length. The reference message is `Compact voxel byte count does not
/// match its length.`
pub const DECODE_LENGTH: i32 = -2;

/// Element format codes for [`typed_le`], matching the `__typed` names of the
/// saved records (`u8 i8 u16 i16 u32 i32 f32 f64`).
#[allow(missing_docs)]
pub mod le {
    pub const U8: i32 = 0;
    pub const I8: i32 = 1;
    pub const U16: i32 = 2;
    pub const I16: i32 = 3;
    pub const U32: i32 = 4;
    pub const I32: i32 = 5;
    pub const F32: i32 = 6;
    pub const F64: i32 = 7;
}

/// Bytes per element for a [`le`] code.
pub const fn le_size(code: i32) -> usize {
    match code {
        le::U8 | le::I8 => 1,
        le::U16 | le::I16 => 2,
        le::U32 | le::I32 | le::F32 => 4,
        _ => 8,
    }
}

const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/// Inverse alphabet: 255 marks every byte the encoder never produces.
const fn decode_table() -> [u8; 256] {
    let mut table = [255u8; 256];
    let mut i = 0usize;
    while i < 64 {
        table[ALPHABET[i] as usize] = i as u8;
        i += 1;
    }
    table
}

static DECODE: [u8; 256] = decode_table();

/// Encodes `bytes` to compact base64 with `=` padding, writing exactly
/// `(len + 2) / 3 * 4` bytes to `out`. The reference splits its result into
/// 16 KiB string chunks purely to bound one intermediate string; the produced
/// bytes are identical, so the kernel writes them in one pass.
///
/// Returns `false` when `out` is too small (nothing is written in that case).
pub fn b64_encode(bytes: &[u8], out: &mut [u8]) -> bool {
    let need = (bytes.len() + 2) / 3 * 4;
    if out.len() < need {
        return false;
    }
    let mut at = 0usize;
    let mut i = 0usize;
    while i < bytes.len() {
        let a = bytes[i];
        // The reference reads bytes i+1/i+2 past the end and coerces undefined
        // to 0 (`b || 0`, `c || 0`); missing operands are zero here.
        let b = *bytes.get(i + 1).unwrap_or(&0);
        let c = *bytes.get(i + 2).unwrap_or(&0);
        out[at] = ALPHABET[(a >> 2) as usize];
        out[at + 1] = ALPHABET[(((a & 3) << 4) | (b >> 4)) as usize];
        out[at + 2] = if i + 1 < bytes.len() {
            ALPHABET[(((b & 15) << 2) | (c >> 6)) as usize]
        } else {
            b'='
        };
        out[at + 3] = if i + 2 < bytes.len() {
            ALPHABET[(c & 63) as usize]
        } else {
            b'='
        };
        at += 4;
        i += 3;
    }
    true
}

/// Decodes compact base64 `text` into `out`, whose length is the byte count the
/// caller declared. The checks mirror `base64ToBytes` plus the byte-count check
/// `decodeTyped` performs before decoding. On a non-`DECODE_OK` status nothing
/// usable is produced: the kernel may have written scratch into `out`, and the
/// host wrapper only reads it after `DECODE_OK`.
pub fn b64_decode(text: &[u8], out: &mut [u8]) -> i32 {
    let n = text.len();
    if n % 4 != 0 {
        return DECODE_INVALID;
    }
    let padding = if n >= 2 && text[n - 1] == b'=' && text[n - 2] == b'=' {
        2
    } else if n >= 1 && text[n - 1] == b'=' {
        1
    } else {
        0
    };
    let body = n - padding;
    // An all-padding text (`====`) is invalid, and the body must be alphabet
    // only: the reference validates the complete body with
    // `/[^A-Za-z0-9+/]/.test(...)` before decoding a single group, and that
    // same test is what rejects '=' anywhere except the trailing run.
    // (The byte-count check that `decodeTyped` performs *before* this one is
    // done by the host wrapper, so the ordering here matches `base64ToBytes`
    // itself.)
    if n > 0 && body == 0 {
        return DECODE_INVALID;
    }
    for &ch in &text[..body] {
        if DECODE[ch as usize] == 255 {
            return DECODE_INVALID;
        }
    }
    // `base64ToBytes` allocates exactly `text.length / 4 * 3 - padding` bytes;
    // `out.len()` is the caller's declared byte count here, so a disagreement
    // is the same condition `decodeTyped` reports, and it also means the loop
    // below cannot be sized to the caller's buffer.
    let derived = n / 4 * 3 - padding;
    if derived != out.len() {
        return DECODE_LENGTH;
    }
    let mut at = 0usize;
    let mut i = 0usize;
    while i < n {
        // Padding slots are never read by the reference: with trailing-only
        // padding and an exactly-sized output, the last group writes only the
        // digits before its `=` run. `value` still maps them to a harmless
        // zero (`alphabet.indexOf` returns -1 there) so the arithmetic below
        // mirrors the reference expression operand for operand.
        let a = value(text[i]);
        let b = value(text[i + 1]);
        let c = value(text[i + 2]);
        let d = value(text[i + 3]);
        out[at] = ((a * 4 + (b >> 4)) & 0xff) as u8;
        at += 1;
        if at < out.len() {
            out[at] = (((b & 15) << 4) | (c >> 2)) as u8;
            at += 1;
        }
        if at < out.len() {
            out[at] = (((c & 3) << 6) | d) as u8;
            at += 1;
        }
        i += 4;
    }
    debug_assert_eq!(at, out.len());
    DECODE_OK
}

/// One base64 digit of an already-validated body; padding slots contribute the
/// zero the reference's `indexOf` produced.
#[inline(always)]
fn value(ch: u8) -> u32 {
    let v = DECODE[ch as usize];
    if v == 255 {
        0
    } else {
        v as u32
    }
}

/// Converts between saved typed-array elements (Float64 slots, the only type
/// that travels through WebAssembly arguments) and their exact little-endian
/// byte representation in the shared arena.
///
/// * `encode`: `count` elements at `src` (stride 8) to `count * size` bytes at
///   `out`.
/// * `decode`: `count * size` bytes at `src` to `count` elements at `out`.
///
/// Element conversion follows the DataView rules described in the module doc,
/// which is what the reference's `view[method](i * size, true)` /
/// `array[i] = view[getter](i * size, true)` loops perform.
///
/// # Safety
/// The caller guarantees the regions address a live block of linear memory with
/// `src` holding `count * (if encode { 8 } else { size })` bytes and `out`
/// holding the corresponding output span, unaliased for the duration.
pub unsafe fn typed_le(code: i32, encode: bool, src: *const u8, out: *mut u8, count: usize) {
    let size = le_size(code);
    if encode {
        for i in 0..count {
            let v = (src.add(i * 8) as *const f64).read_unaligned();
            let o = out.add(i * size);
            // Explicit little-endian bytes, matching DataView's `littleEndian`
            // writes on every host (and the wasm machine order).
            match code {
                le::U8 | le::I8 => o.write((int_to_u32(v) & 0xff) as u8),
                le::U16 | le::I16 => write_le(o, (int_to_u32(v) & 0xffff) as u16),
                le::U32 | le::I32 => write_le(o, int_to_u32(v)),
                le::F32 => write_le(o, (v as f32).to_bits()),
                _ => write_le(o, v.to_bits()),
            }
        }
    } else {
        for i in 0..count {
            let s = src.add(i * size);
            let v = match code {
                le::U8 => (*s) as f64,
                le::I8 => (*s) as i8 as f64,
                le::U16 => u16::from_le_bytes(read::<2>(s)) as f64,
                le::I16 => i16::from_le_bytes(read::<2>(s)) as f64,
                le::U32 => u32::from_le_bytes(read::<4>(s)) as f64,
                le::I32 => i32::from_le_bytes(read::<4>(s)) as f64,
                le::F32 => f32::from_bits(u32::from_le_bytes(read::<4>(s))) as f64,
                _ => f64::from_bits(u64::from_le_bytes(read::<8>(s))),
            };
            (out.add(i * 8) as *mut f64).write_unaligned(v);
        }
    }
}

/// Reads `N` bytes from a possibly unaligned pointer.
///
/// # Safety
/// The caller guarantees `p` addresses `N` live bytes.
#[inline(always)]
unsafe fn read<const N: usize>(p: *const u8) -> [u8; N] {
    let mut buf = [0u8; N];
    buf.copy_from_slice(core::slice::from_raw_parts(p, N));
    buf
}

/// Writes `T`'s little-endian bytes to a possibly unaligned pointer.
///
/// # Safety
/// The caller guarantees `p` addresses `size_of::<T>()` live bytes.
#[inline(always)]
unsafe fn write_le<T: LeBytes>(p: *mut u8, value: T) {
    let (bytes, len) = value.le();
    core::slice::from_raw_parts_mut(p, len).copy_from_slice(&bytes[..len]);
}

/// Little-endian byte views of the integer widths `typed_le` writes.
trait LeBytes {
    fn le(&self) -> ([u8; 8], usize);
}

macro_rules! impl_le {
    ($t:ty, $n:expr) => {
        impl LeBytes for $t {
            fn le(&self) -> ([u8; 8], usize) {
                let full = self.to_le_bytes();
                let mut out = [0u8; 8];
                let mut i = 0;
                while i < $n {
                    out[i] = full[i];
                    i += 1;
                }
                (out, $n)
            }
        }
    };
}

impl_le!(u16, 2);
impl_le!(u32, 4);
impl_le!(u64, 8);

/// ECMAScript `ToUint32` on a DataView integer path: truncate toward zero, wrap
/// modulo 2³². `NaN`, `±∞` and `±0` produce `0`. This is deliberately *not*
/// Rust's saturating `as u32`.
#[inline(always)]
fn int_to_u32(v: f64) -> u32 {
    if !v.is_finite() || v == 0.0 {
        return 0;
    }
    let t = trunc(v);
    let m = t % 4294967296.0;
    let m = if m < 0.0 { m + 4294967296.0 } else { m };
    // `m` is an integral f64 in [0, 2^32); the cast is exact.
    m as u32
}

/// `trunc(v)` for finite `|v|`: the integer part toward zero, as a Float64.
/// Host values from the reference loop are always integral, but the wrap rule
/// is ported in full so a hostile saved length cannot diverge from the JS path.
#[inline(always)]
fn trunc(v: f64) -> f64 {
    if v.abs() < 1.0 {
        return 0.0;
    }
    if v > 0.0 {
        crate::js::floor(v)
    } else {
        -crate::js::floor(-v)
    }
}
