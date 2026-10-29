//! Pins the shipped module's own memory reservation, exactly as the steering,
//! V2 and drive modules do: the host bridges in `12-battle-pacing.js` and
//! `39-capital-tactics.js` address their fixed result scratch by offset from
//! address 0, and wasm-ld's 1 MiB default stack would land right on top of it.
//! `tools/build_rust_wasm.mjs` reads `vf_reserved_below()` back out of the
//! finished module and fails the build if the reservation reaches the scratch.

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if std::env::var("CARGO_CFG_TARGET_ARCH").as_deref() == Ok("wasm32") {
        // The doctrine kernels keep only scalars live — no local arrays, no
        // recursion — so 16 KiB leaves orders of magnitude of headroom while
        // staying far below the host's scratch page.
        println!("cargo:rustc-link-arg=-z");
        println!("cargo:rustc-link-arg=stack-size=16384");
    }
}
