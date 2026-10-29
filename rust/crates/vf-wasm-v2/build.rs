//! Pins the shipped module's own memory reservation, exactly as the steering
//! module does: the host bridge in `06-v2-core.js` addresses its arenas by fixed
//! offset from address 0, and wasm-ld's 1 MiB default stack would land right on
//! top of them. `tools/build_rust_wasm.mjs` reads `vf_reserved_below()` back out
//! of the finished module and fails the build if the reservation reaches the
//! first arena.

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if std::env::var("CARGO_CFG_TARGET_ARCH").as_deref() == Ok("wasm32") {
        // The kernels keep only scalars live (the BFS walks host-owned scratch,
        // there are no local arrays and no recursion), so 16 KiB leaves orders of
        // magnitude of headroom while staying far below the host's arenas.
        println!("cargo:rustc-link-arg=-z");
        println!("cargo:rustc-link-arg=stack-size=16384");
    }
}
