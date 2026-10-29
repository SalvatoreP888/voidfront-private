//! Pins the shipped module's own memory reservation.
//!
//! The host bridge addresses its kernel arenas by fixed offset from address 0
//! (the steering output at 65536, actor records from 65600). WebAssembly-ld
//! reserves a 1 MiB stack by default, which would put the module's stack right
//! on top of those arenas: the kernel would read its own frames as actor
//! records and the results would be meaningless while still looking like
//! numbers. The stack is therefore capped here, and `tools/build_rust_wasm.mjs`
//! reads `vf_reserved_below()` back out of the finished module and fails the
//! build if the reservation ever reaches the first arena.

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if std::env::var("CARGO_CFG_TARGET_ARCH").as_deref() == Ok("wasm32") {
        // 16 KiB: the kernels keep only scalars live (no local arrays, no
        // recursion), so this leaves orders of magnitude of headroom while
        // keeping the whole reservation far below the host's arenas.
        println!("cargo:rustc-link-arg=-z");
        println!("cargo:rustc-link-arg=stack-size=16384");
    }
}
