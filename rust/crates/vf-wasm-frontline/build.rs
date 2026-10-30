//! Pins the shipped module's own memory reservation, exactly as the steering,
//! V2, drive and doctrine modules do: the host bridges in `15-frontline.js`
//! and `17-fleet-teamwork.js` address their result regions by offset from
//! address 0, and wasm-ld's 1 MiB default stack would land right on top of
//! them. `tools/build_rust_wasm.mjs` reads `vf_reserved_below()` back out of
//! the finished module and fails the build if the reservation reaches the
//! host region.

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if std::env::var("CARGO_CFG_TARGET_ARCH").as_deref() == Ok("wasm32") {
        // The kernels keep only fixed-size lane arrays live — no recursion,
        // no heap — so 16 KiB leaves orders of magnitude of headroom while
        // staying far below the host's arena.
        println!("cargo:rustc-link-arg=-z");
        println!("cargo:rustc-link-arg=stack-size=16384");
    }
}
