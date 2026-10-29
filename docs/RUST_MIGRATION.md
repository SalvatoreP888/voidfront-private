# Rust migration (2026-10-29)

Plain words first: the arithmetic that runs most often in a battle — how a ship
steers around its neighbours, and how two hulls that have touched push apart and
slide along obstacles — used to be a small WebAssembly blob compiled from a
TypeScript file by the AssemblyScript compiler. It is now the same algorithms
written in Rust and compiled with `cargo`. Nothing else changed for a player:
same battles, same saves, same rules, same pixels. The 1/60-second fixed tick,
the order candidates are examined in, and the random-number consumption are all
preserved, so a saved battle continues identically.

This document is the port map, the exact gates that prove the port, the measured
throughput, how to rebuild it, and the honest list of what is still JavaScript.

## Scope: what "1:1" means here

* Every value the Rust kernel produces is compared with `Object.is`, the same
  test used by the repository's existing kernel oracle. There is no tolerance
  anywhere in these gates: a last-binary-digit difference is a failure.
* No JavaScript or Python is hidden behind a Rust wrapper. Each ported kernel
  is Rust source under `rust/`, and the shipped artifact is that Rust compiled
  to `wasm32-unknown-unknown`.
* The frozen AssemblyScript reference is kept, but only as a test oracle: it is
  built at test time and compared against. It no longer produces shipped bytes.
* A subsystem is only called ported once it compiles and passes its own gate.
  Nothing below is claimed on inspection alone.

## The shipped artifact

| | |
|---|---|
| bytes | 11,043 (the AssemblyScript blob it replaced was 4,925) |
| SHA-256 | `94bb28b4304788f030868e39c0e6461358a5f32b214be643cfbf6901a733a85e` |
| imports | `vf.exactHypot`, `env.abort` — nothing else |
| exports | `memory`, `neighbors` (1,735 B of code), `contacts` (3,279 B), `motion` (2,357 B), `vf_kernel_abi` (returns 1), `vf_reserved_below` (returns 16,384) |
| embed | between the `BEGIN/END GENERATED STEERING WASM` markers in `modular/js/09-performance-core.js`, with a provenance line naming the source SHA-256 and toolchain |
| provenance | the eight `.rs`/`.toml`/`build.rs` files under `rust/` that produce these bytes; `tools/build_rust_wasm.mjs --check` rebuilds and refuses a stale embed |

## Port map

| Reference (frozen `tools/fixtures/vf056-steering-kernel.ts`) | Rust | Export | Called by |
|---|---|---|---|
| `neighbors` — ordered separation, evasion, hostile-hull avoidance, cohesion | `rust/crates/vf-kernels/src/steering.rs` | `neighbors` | `SteeringKernel` in `modular/js/09-performance-core.js` |
| `contactMotion`, `contactPair`, `buildContactGrid` and the resumable three-pass solver | `rust/crates/vf-kernels/src/contacts.rs` | `contacts`, `motion` | `ContactKernel` in the same module |
| boundary: argument validation, arena contract, ABI generation, panic sink | `rust/crates/vf-wasm/src/lib.rs` | the exports above | the browser host bridge |
| JavaScript arithmetic rules (`Math.max`/`min`/`sqrt`/`floor`/`abs`, `hypot` injection) | `rust/crates/vf-kernels/src/js.rs` | — | both kernels |
| record/table addressing at absolute host addresses | `rust/crates/vf-kernels/src/mem.rs` | — | both kernels |

`vf-kernels` has no dependencies at all, so host tests compile the identical
algorithms natively. `vf-wasm` is the only crate that touches WebAssembly, and
the workspace's `default-members` keeps host `cargo build`/`cargo test` off the
`cdylib`. `rust/Cargo.lock` pins no third-party crate.

## Rules this port must never break

Each of these exists because breaking it changed or would change behaviour:

* **No floating-point reassociation, no fast math, no fused multiply-add.**
  `rust/Cargo.toml` keeps the release profile at `opt-level = 3`, `lto = "fat"`,
  `codegen-units = 1`, `panic = "abort"`, `overflow-checks = false` and sets no
  float-modifying flag. Every expression mirrors the reference operand for
  operand.
* **`Math.max`/`Math.min` are written out, not delegated.** Rust's own
  `f64::max`/`f64::min` *ignore* a NaN operand where JavaScript propagates it,
  and stable Rust cannot be asked for the bare wasm `f64.max`/`f64.min`
  instruction (`core::arch::wasm32::f64_max` does not exist and wasm inline
  assembly is unstable). `js.rs` spells the rules out;
  `rust/crates/vf-kernels/tests/js_semantics.rs` pins them and
  `tools/regress_rust_kernels.mjs` compares them against the reference module on
  NaN, signed-zero and infinite records.
* **`Math.hypot` stays an import.** It is not a wasm instruction and the browser's
  own implementation is what the game has always used. The import is named
  `exactHypot`, because LLVM expands a symbol literally named `hypot` into its
  own formula. The build gate asserts the import set *and* that the import was
  actually called during a smoke query.
* **`sqrt` and `floor` are declared as libm names on wasm** so the backend lowers
  them to the single `f64.sqrt`/`f64.floor` instructions. If a future toolchain
  emitted a call instead, the import-set assertion fails the build rather than
  shipping a kernel that routes every distance through JavaScript.
* **Absolute addressing uses integer→pointer casts** (`(base + at) as *const f64`).
  Building an address from a null pointer is LLVM poison; the first version did
  that and the optimiser replaced every exported kernel with an `abort` stub that
  still exported the right names. That failure mode is recorded in `mem.rs`, and
  the build gate now requires real code bodies per export plus a smoke call that
  pushes two ships apart.
* **Bounds validation is overflow-only**, matching the reference's `--noAssert`
  behaviour. `memory.size` is deliberately not consulted — LLVM folds it away in
  a module that never calls `memory.grow` — so wasm's own out-of-bounds trap
  remains the real bound, exactly as before.
* **The module's own stack is capped at 16 KiB** (`-z stack-size=16384`, set by
  `rust/crates/vf-wasm/build.rs`). wasm-ld's 1 MiB default put the module stack
  directly on top of the arenas the host addresses at fixed offsets, and the
  kernel read its own stack frames as actor records. `vf_reserved_below` reports
  the reservation and both the build gate and the parity gate require it to stay
  below the first arena at 65,536.
* **`no_std`, no allocator, no threads, no I/O.** A panic reaches `env.abort`,
  which the host bridge treats as "this kernel rejected its input" and replays
  the ordered JavaScript passes.

## Gates, with their recorded results

`node tools/run_tests.mjs core` now contains two Rust steps. Raw logs for a
completed 65-step run are under
`_scratch/vf059/test-runs/2026-10-29T10-11-49-569Z-74236/` (every step
`code=0`, profile `passed`; recorded against this change set with `HEAD` at
`8e98631` and a dirty worktree).

| Gate | What it proves | Recorded result |
|---|---|---|
| `cargo test` (run by the build script) | JavaScript arithmetic rules and the record layout, natively, with debug integer checks on | 4 passed |
| `rust-kernel-build` — `tools/build_rust_wasm.mjs --check` | The artifact rebuilds, its imports are exactly the two expected ones, each export carries a real code body (≥512 B), a smoke query separates two ships and really calls the hypot import, and the embedded bytes plus their source provenance are current | `bytes 11043`, `reservedBelow 16384`, `codeBytes {contacts 3279, motion 2357, neighbors 1735}`, `sources 8` |
| `rust-kernels` — `tools/regress_rust_kernels.mjs` | Steering output equals the ordered JavaScript oracle value for value; contacts and motion equal the frozen reference module word for word, step by step through the resumable stage, with and without statics; and 288 pathological steering comparisons (NaN radii and positions, signed zeros, zero and infinite goal distance, NaN life flags, coordinates at 2^52) match the reference module exactly | `steeringComparisons 25600`, `specialCases 20`, `contactComparisons 10160`, `motionComparisons 1224`, `pathologicalComparisons 288` |
| `pure-steering_kernel` | The host bridge's own 101,616 accumulated steering values against the oracle, with `jsCalls: 0` on the native path | passed |
| `pure-grid_parity` | Grid broadphase against a sort-based logic model, 2,076 checks over 6,049 actors | passed |
| `regress_neighbor_boundaries.mjs` | 41,472 ordered cases at separation/prediction/cohesion/avoidance/hypot/culling boundaries at ±1 Float64 ULP | passed |
| `contact_packets` | 30 frozen packets, 1,034 host resumptions, 22,905,792 exact actor/header/grid values, **candidate read out of the shipped embed** rather than a build directory | passed |
| `contact_kernel` (browser) | 118,400 values plus the fallback, forced-failure and reset paths in the real page | passed |
| `contact_motion` (browser) | 30,000 exact coordinates or atomic-fallback values; reset returns memory to its initial reservation | passed |
| `steering_bridge` (browser) | 1,000- and 2,000-actor host packets byte-identical to the ordered reference path, with full saved state preserved | passed |
| `steering_cache`, `physics_parity` | Cached broadphase lifecycle (4,817 comparisons); the 12 quantities that exist in both JS and WGSL | passed |

Continuous integration installs the wasm target
(`rustup target add wasm32-unknown-unknown`) and runs the same two Rust steps.
The parity step runs with `VF_REQUIRE_KERNEL_REFERENCE=1`, so a gate cannot turn
green while skipping the reference cross-check.

`tools/regress_contact_motion.mjs`'s reset check compared memory against zero
pages, which was true only because the previous module reserved nothing at
startup. It now compares against the reservation captured right after
construction, so it still tests the guarantee people care about — no peak
allocation is retained after reset — without depending on one module's page
count.

## Throughput

`node tools/perf_kernels.mjs --repeat 11 --runs 5` gives both modules the same
workload over the same memory image in the same process. Inside a run the fastest
of 11 attempts counts; across runs the median counts. Each workload also reports
its own call count and the two modules must agree on it, so the comparison can
never be two different amounts of work.

| Workload | Calls | AssemblyScript | Rust | Speedup (range) |
|---|---|---|---|---|
| Steering query, 1,600 owners × 200 candidates | 1,600 | 1,064 ns/call | 1,196 ns/call | **0.889×** (0.833–0.987) |
| Contact solve, 800 bodies + 48 statics, 200 rounds | 200 stages | 8,255 ns/stage | 7,380 ns/stage | **1.122×** (1.114–1.132) |
| Static sweep, 800 bodies × 25 passes | 20,000 | 618 ns/sweep | 553 ns/sweep | **1.122×** (1.038–1.145) |

Two honest notes about this table:

* **The steering query is ~12% slower, and the cause is known.** Both modules
  make the *same* 1,293 `Math.hypot` host calls for the same 320,000 candidates
  (measured, not assumed), so the boundary cost is identical and the difference
  is inside the loop: the reference gets one `f64.max` instruction out of
  `Math.max`, while stable Rust has to build the same semantics from compares and
  selects (`js.rs` explains why the shortcut is unavailable). A future
  optimisation is a specialised maximum for the cases where one operand is a
  known non-negative constant; it is deliberately not done here, because that
  helper would trade a provably exact rule for a conditional one to win back
  about a tenth of one kernel.
* **Sizes were measured, not guessed.** `opt-level = "s"` yields 9,749 bytes and
  `"z"` 9,326 bytes against the shipped 11,043. Both were rejected: the module is
  embedded in a single-file build that is over two million characters anyway, and
  the shipping profile is the faster one.

The whole-battle effect is measured separately below rather than inferred from
these per-call numbers.

## Whole battle: paired against the previous build

`node tools/regress_battle_perf.mjs` was run paired — the candidate (this working
tree, embedded kernel built by `cargo 1.99.1`) against a baseline built from
`git archive HEAD modular/` (the AssemblyScript 0.28.20 kernel this repository
shipped at `8e98631`). Both sides were served from disk in the same browser
session, alternating order, same fixture, seed `79321`, 300 simulation steps after
120 warm-up steps, 120 render frames, five samples per build, software rendering,
1280x800 at dpr 1, `Chrome/156.0.8078.48`. Raw evidence:
`_scratch/vf059/rust-kernels/rust-vs-assemblyscript-battle.json`
(20 checks, 0 fails, 0 skips, 0 console or page errors).

**Battle state is identical.** All ten samples — five per build — produced the same
complete saved-state fingerprint
`3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26`, captured
through `VFSaveCodec.capture` of the full physical state plus RNG and extras. That
is the end-to-end parity claim: not "the kernels agree with each other" but "the
battle a player would save is the same battle". Each side also reported live
ordnance and finite physics (457 ships, 7 wrecks, 423 rounds).

| Metric (median of 5) | AssemblyScript baseline | Rust candidate | Ratio |
|---|---|---|---|
| Simulation ms per tick | 4.121 (range 4.000–4.364) | 4.099 (4.066–4.241) | **0.995×** |
| Render ms per frame | 3.752 (3.109–4.327) | 4.233 (3.738–4.268) | 1.128× |
| HUD ms per call | 0.510 (0.495–0.570) | 0.535 (0.475–0.560) | 1.049× |

What that means, without spin:

* **Simulation: no measurable change.** 0.5% on a metric whose run-to-run spread on
  this machine is several percent, and the two ranges overlap. That is the expected
  result — the two kernels are a small fraction of a tick that also contains
  targeting, weapons, ordnance, components and the fixed 1/60 bookkeeping — and it
  is the honest headline: the Rust kernels were ported for correctness and to remove
  a compiler dependency, not for a battle-wide speed-up.
* **Render and HUD medians are adverse and are not attributed to this change.** The
  only runtime file that differs between the two sides is the performance module:
  `js/03-main.js` hashes identically (`0447aa3f11d2…`) on both, and the renderer and
  HUD paths never call the kernel. The ranges overlap in both metrics, so this reads
  as SwiftShader/scheduler noise on a busy host. It is recorded rather than dropped,
  and a paired repeat on a quiet machine is worth having before any performance
  document cites whole-battle numbers.

### Harness note found by this run

Running the suite repeatedly exposed a real defect in the test harness, not in the
game: it drove every sample through one page in one browser. Replaying a 450-ship
battle in a single page makes Chrome run out of renderer resources part-way through
a sweep — measured on Chrome 156, module requests began failing with
`net::ERR_INSUFFICIENT_RESOURCES` after about five samples, page node counts climbed
5,883 → 32,408 and the JavaScript heap 11 MB → 100 MB, and the next sample timed out
waiting for the app to boot. The failure moved with sample order and happened on the
AssemblyScript baseline as well, which is what ruled the Rust kernels out.
`tools/harness.mjs` now offers `openIsolatedSample` (a fresh browser context, and so
a fresh renderer, per sample, with page errors still accumulated by the caller) and
`regress_battle_perf.mjs` uses it; the same ten loads then ran green with the heap
flat at 22–46 MB. Other suites are unaffected — `openAppPage` keeps its previous
behaviour.

## Build and run

Prerequisites: Node.js 22+, Python 3 for the single-file builder, and Rust with
the WebAssembly target. On Windows `cargo` installs into
`%USERPROFILE%\.cargo\bin`, which a service shell may not carry on `PATH`.

```bash
rustup target add wasm32-unknown-unknown   # once
node tools/build_rust_wasm.mjs             # host tests, rebuild, verify, embed
node tools/build_rust_wasm.mjs --check     # CI gate: exit 1 if the embed is stale
node tools/regress_rust_kernels.mjs        # bit-exact parity gate (see above)
node tools/perf_kernels.mjs --runs 5       # matched-throughput comparison
python tools/build_monolith.py             # regenerate the single-file build
npm --prefix tools run test:core           # everything, including both Rust steps
```

`tools/build_rust_wasm.mjs` is the only supported way to change the embedded
bytes. Never hand-edit between the `BEGIN/END GENERATED STEERING WASM` markers:
the embed is a decimal byte list whose provenance line is what makes a stale
artifact detectable.

To build only the wasm module directly:

```bash
cargo build --manifest-path rust/Cargo.toml -p vf-wasm \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_wasm.wasm
cargo test  --manifest-path rust/Cargo.toml              # host tests only
```

## What is still not Rust

The migration is in progress. This is the actual state, not a plan dressed up as
one:

- [x] steering kernel (`neighbors`) — ported, shipped, gated
- [x] contact solver (`contacts`, `motion`, grid build, pair and time-of-impact
      maths) — ported, shipped, gated
- [x] the wasm boundary (`vf-wasm`): validation, ABI, arena contract, panic sink
- [ ] the host bridge in `modular/js/09-performance-core.js` (packing actors into
      records and reading the eight output slots). It stays JavaScript while the
      simulation core is JavaScript; it is the ABI, not the maths
- [ ] `modular/js/06-v2-core.js` pure kernels (target buckets, threat queries,
      team buckets)
- [ ] `modular/js/05-save-codec.js` (capture/apply codecs; the golden-save gates
      are the parity oracle here)
- [ ] `modular/js/10-component-core.js` (component, thruster and mount maths)
- [ ] doctrine modules `12-battle-pacing.js`, `13-combat-refinement.js`,
      `15-frontline.js`, `17-faction-tactics.js`, `39-capital-tactics.js`
- [ ] the tick core in `modular/js/03-main.js`: `Grid`, `moveShip`,
      `integrateThrusters`, `updateRounds`, `separateShips`
- [ ] renderer/presentation, UI, input, audio and the HTML/CSS shell stay
      JavaScript by design; the browser target is Rust → WebAssembly for the
      simulation, with the existing shell kept

Suggested next order, cheapest parity first: `06-v2-core.js` pure kernels (they
already have pure Node suites that can serve as oracles), then
`05-save-codec.js`, then `10-component-core.js`, then the doctrine modules, and
the `03-main.js` tick core last, because that is where the fixed tick order, RNG
consumption and the golden-round fingerprints have the most to say.

For each further kernel the recipe is the same one used here: copy the frozen
reference into the port notes, port it into `vf-kernels`, export it in `vf-wasm`
under the same calling convention, extend `regress_rust_kernels.mjs` with a
value-for-value comparison *before* claiming the port, rebuild the embed, then
run the affected browser suites.

## Historical documents

Some older documents still name `tools/build_steering_wasm.mjs` and
`tools/steering-kernel.ts` as the shipped build path — for example
[VF-046 large battles](VF046_LARGE_BATTLES.md), the VF-057 preservation record,
and the VF-068 qualification evidence under `docs/evidence/`. Those are dated
records of the implementation of their day and are intentionally left as they
were; `tools/steering-kernel.ts` is likewise kept byte-identical because those
records cite it as a preserved original. Where a live gate referenced the removed
build script, the manifest, CI and this document now point at
`tools/build_rust_wasm.mjs`.

## Not claimed

No GPU, hardware-throughput, or battery claim is made here. The per-call table is
a same-process kernel comparison; the paired battle run compares this build with
the previous one on one machine. Historical performance documents keep describing
their own pinned implementations. A full release qualification still means the
named profiles in the [README](../README.md#test), not this file.
