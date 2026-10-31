# Rust migration (2026-10-29)

Plain words first: the arithmetic that runs most often in a battle — how a ship
steers around its neighbours, and how two hulls that have touched push apart and
slide along obstacles — used to be a small WebAssembly blob compiled from a
TypeScript file by the AssemblyScript compiler. It is now the same algorithms
written in Rust and compiled with `cargo`. A second Rust module does the same
for the voxel-hull jobs: which solid cells of a hull touch each other, when a
shot at a fixed speed can reach a moving target, the fighter's turn step, and
the compact byte/base64 helpers the save codec leans on. Nothing else changed
for a player: same battles, same saves, same rules, same pixels. The
1/60-second fixed tick, the order candidates are examined in, and the
random-number consumption are all preserved, so a saved battle continues
identically.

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

## The shipped artifacts

Seven `cdylib` modules are built from one cargo workspace and embedded in the
shipped JavaScript between `BEGIN/END GENERATED … WASM` markers, each with a
provenance line naming the source SHA-256 and toolchain.

### `vf-wasm` — steering and contacts

| | |
|---|---|
| bytes | 11,053 (the AssemblyScript blob it replaced was 4,925) |
| SHA-256 | `577390e0aef9dfa623aedd991f54ccb94121604ec394160e683c299233666b1a` |
| imports | `vf.exactHypot`, `env.abort` — nothing else |
| exports | `memory`, `neighbors` (1,735 B of code), `contacts` (3,279 B), `motion` (2,357 B), `vf_kernel_abi` (returns 1), `vf_reserved_below` (returns 16,384) |
| embed | between the `BEGIN/END GENERATED STEERING WASM` markers in `modular/js/09-performance-core.js` |

### `vf-wasm-v2` — voxel topology, leading, fighter turn, codecs

| | |
|---|---|
| bytes | 6,760 |
| SHA-256 | `7f0c01f12427b88e4ea8da8c1a703945a8e3760162eb45e1ca37243e8050a427` |
| imports | `vf.exactHypot`, `vf.exactAtan2`, `vf.exactSin`, `vf.exactCos`, `env.abort` — nothing else |
| exports | `memory`, `components` (1,203 B of code), `intercept_time` (696 B), `fighter_step` (769 B), `b64_encode_at` (456 B), `b64_decode_at` (612 B), `typed_le_at` (1,331 B), `vf_v2_abi` (returns 1), `vf_reserved_below` (returns 16,736) |
| embed | between the `BEGIN/END GENERATED V2 WASM` markers in `modular/js/06-v2-core.js` |

### `vf-wasm-drive` — component health, doctrine outputs, mass geometry, drive build and solve

| | |
|---|---|
| bytes | 8,211 |
| SHA-256 | `1a4dd5f8d808c2919e611c7757aa23b703671bb07aa8f4e7b511defa2c8d1b8d` |
| imports | `env.abort` — nothing else. `propulsion` needs only `sqrt`, which is an exact wasm instruction, so this module imports no transcendentals at all |
| exports | `memory`, `part_health` (609 B of code), `part_outputs` (1,142 B), `drive_build` (3,514 B), `drive_solve` (1,643 B), `mass_geometry` (416 B), `vf_drive_abi` (returns 1), `vf_reserved_below` (returns 16,384) |
| embed | between the `BEGIN/END GENERATED DRIVE WASM` markers in `modular/js/10-component-core.js` |

### `vf-wasm-doctrine` — fleet pacing steering and capital line tactics

| | |
|---|---|
| bytes | 3,274 |
| SHA-256 | `5be6b45a5c176a64f1120b56387e719928fd80f96441633a1748fb96a65cd3f0` |
| imports | `vf.exactHypot`, `vf.exactAtan2`, `vf.exactSin`, `vf.exactCos`, `env.abort` — nothing else |
| exports | `memory`, `angular_control` (951 B of code), `capital_spacing` (499 B), `capital_tighten` (700 B), `capital_facing` (169 B), `vf_doctrine_abi` (returns 1), `vf_reserved_below` (returns 16,384) |
| embed | the same bytes twice: between the `BEGIN/END GENERATED PACING WASM` markers in `modular/js/12-battle-pacing.js` and the `BEGIN/END GENERATED CAPITAL WASM` markers in `modular/js/39-capital-tactics.js`, so each module loads its own standalone instance |

### `vf-wasm-frontline` — frontline navigation and fleet teamwork

| | |
|---|---|
| bytes | 16,841 |
| SHA-256 | `f850c462dbb12e5c74394b5f18d6cb5f893a6b9ee660eb0c5a95becadb032fcf` |
| imports | `vf.exactHypot`, `vf.exactSin`, `vf.exactCos`, `env.abort` — nothing else |
| exports | `memory`, `fl_advance` (418 B of code), `fl_patrol` (675 B), `fl_capture` (325 B), `fl_wing_lane` (1,188 B), `fl_approach` (494 B), `fl_combat_position` (115 B), `fl_contact_weight` (463 B), `fl_assignment_index` (230 B), `fl_select` (305 B), `fl_plan` (500 B), `tw_plan` (4,714 B), `tw_weights` (2,517 B), `tw_decision` (2,010 B), `tw_approach` (250 B), `vf_frontline_abi` (returns 1), `vf_reserved_below` (returns 16,384) |
| embed | the same bytes twice: between the `BEGIN/END GENERATED FRONTLINE WASM` markers in `modular/js/15-frontline.js` and the `BEGIN/END GENERATED TEAMWORK WASM` markers in `modular/js/17-fleet-teamwork.js`, so each module loads its own standalone instance |

### `vf-wasm-combat` — threat forecast, evasion turn, bridge redundancy

| | |
|---|---|
| bytes | 2,669 |
| SHA-256 | `d82163ccbae1c6c0e4d94e1fa58889c4386592afd4033537117ec2b0190c0978` |
| imports | `vf.exactHypot`, `env.abort` — nothing else. The forecast and the redundancy separation are the only transcendentals these kernels read |
| exports | `memory`, `ct_time` (247 B of code), `ct_scan` (529 B), `ce_evade` (304 B), `cr_scan` (904 B), `vf_combat_abi` (returns 1), `vf_reserved_below` (returns 16,384) |
| embed | between the `BEGIN/END GENERATED COMBAT WASM` markers in `modular/js/13-combat-refinement.js` |

### `vf-wasm-tick` — rock scan, shield ellipse, hull trace, flight integration

| | |
|---|---|
| bytes | 10,313 |
| SHA-256 | `6caba1f06833f57338e46286888a580a3e77be473915563ffab9b9226690de21` |
| imports | `vf.exactHypot`, `vf.exactAtan2`, `vf.exactSin`, `vf.exactCos`, `vf.exactExp`, `env.abort` — nothing else. `vf.exactExp` is new with this port: the engine spin damping reads `Math.exp`, which the arithmetic-rules seam did not carry until now |
| exports | `memory`, `tk_rocks` (594 B of code), `tk_shield` (704 B), `tk_hulltrace` (3,393 B), `tk_thrust_pre` (562 B), `tk_thrust_post` (271 B), `tk_inertial` (1,134 B), `vf_tick_abi` (returns 1), `vf_reserved_below` (returns 16,384) |
| embed | between the `BEGIN/END GENERATED TICK WASM` markers in `modular/js/03-main.js` |

`tools/build_rust_wasm.mjs --check` rebuilds all seven and refuses a stale embed
for any of them; the provenance hashes the thirty-six `.rs`/`.toml`/`build.rs`
files under `rust/` that produce these bytes.

## Port map

| Reference (frozen `tools/fixtures/vf056-steering-kernel.ts`) | Rust | Export | Called by |
|---|---|---|---|
| `neighbors` — ordered separation, evasion, hostile-hull avoidance, cohesion | `rust/crates/vf-kernels/src/steering.rs` | `neighbors` | `SteeringKernel` in `modular/js/09-performance-core.js` |
| `contactMotion`, `contactPair`, `buildContactGrid` and the resumable three-pass solver | `rust/crates/vf-kernels/src/contacts.rs` | `contacts`, `motion` | `ContactKernel` in the same module |
| boundary: argument validation, arena contract, ABI generation, panic sink | `rust/crates/vf-wasm/src/lib.rs` | the exports above | the browser host bridge |
| JavaScript arithmetic rules (`Math.max`/`min`/`sqrt`/`floor`/`abs`/`sign`, the `Trig` seam: host `hypot`/`atan2`/`sin`/`cos` on wasm, native on the host) | `rust/crates/vf-kernels/src/js.rs` | — | all kernels |
| record/table addressing at absolute host addresses | `rust/crates/vf-kernels/src/mem.rs` | — | all kernels |
| `components` — six-neighbour BFS grouping of solid voxel cells in visit order | `rust/crates/vf-kernels/src/topology.rs` | `components` | `VF2Core.components` in `modular/js/06-v2-core.js` |
| `interceptTime` (earliest lead time for a shot at fixed speed) and the fighter turn step (bearing clamp, homing, pilot state) | `rust/crates/vf-kernels/src/lead.rs` | `intercept_time`, `fighter_step` | `VF2Core.interceptTime`, `VF2Core.fighterVelocity` |
| base64 encode/decode and the little-endian byte paths behind `encodeTyped`/`decodeTyped` (DataView wrap and truncation rules included) | `rust/crates/vf-kernels/src/codec.rs` | `b64_encode_at`, `b64_decode_at`, `typed_le_at` | `modular/js/06-v2-core.js` |
| v2 boundary: arena contract, ABI generation, panic sink | `rust/crates/vf-wasm-v2/src/lib.rs` | the exports above | the v2 host bridge |
| `health` — per-part surviving HP fold over a model's cells and volume | `rust/crates/vf-kernels/src/drive.rs` (`part_health`) | `part_health` | `VFComponents.health` in `modular/js/10-component-core.js` |
| `outputs` — the seventeen doctrine scalars over a blueprint's parts | `rust/crates/vf-kernels/src/drive.rs` (`part_outputs`) | `part_outputs` | `VFComponents.outputs` |
| `massGeometry` — mass, centre and polar inertia sums over the built volume | `rust/crates/vf-kernels/src/drive.rs` (`mass_geometry`) | `mass_geometry` | `VFComponents.massGeometry` |
| `propulsion` — actuator axes and the ridge-regularised 3×3 least-squares inverse | `rust/crates/vf-kernels/src/drive.rs` (`drive_build`) | `drive_build` | `VFComponents.propulsion` |
| `solvePropulsion` — the bounded four-pass throttle allocation, run per ship per tick | `rust/crates/vf-kernels/src/drive.rs` (`drive_solve`) | `drive_solve` | `VFComponents.solvePropulsion` |
| drive boundary: argument validation, arena contract, ABI generation, panic sink | `rust/crates/vf-wasm-drive/src/lib.rs` | the exports above | the drive host bridge |
| `angularControl` — the heavy-hull pacing steering law (hold heading, chase speed, turn-limited heading rate) | `rust/crates/vf-kernels/src/doctrine.rs` (`angular_control`) | `angular_control` | `VFBattlePacing.angularControl` in `modular/js/12-battle-pacing.js` |
| `spacing`, `tighten` and `facing` — the capital line range, escort-aware station nudge and broadside bearing | `rust/crates/vf-kernels/src/doctrine.rs` (`capital_spacing`, `capital_tighten`, `capital_facing`) | the three exports | `VFCapitalTactics` in `modular/js/39-capital-tactics.js` |
| doctrine boundary: numeric-fact validation, scratch slot, ABI generation, panic sink | `rust/crates/vf-wasm-doctrine/src/lib.rs` | the exports above | the pacing and capital host bridges |
| `advance`, `patrol` and `capture` — approach lanes, orbit stations and the capture-zone slot | `rust/crates/vf-kernels/src/frontline.rs` (`fl_advance`, `fl_patrol`, `fl_capture`) | `fl_advance`, `fl_patrol`, `fl_capture` | `VFFrontline` in `modular/js/15-frontline.js` |
| `wingLane` in its four doctrine shapes, `approach` with the engagement fade, `combatPosition` with the team-side bearing, `contactWeight` and the deterministic `assignment` pick | `rust/crates/vf-kernels/src/frontline.rs` (`fl_wing_lane`, `fl_approach`, `fl_combat_position`, `fl_contact_weight`, `fl_assignment_index`) | the five exports | the same bridge, fed by the untouched `doctrine`/`wing`/`cell` helpers |
| `select` (nearest in-range enemy through the resolved skip predicate) and `plan` (the id-ordered contact list) | `rust/crates/vf-kernels/src/frontline.rs` (`fl_select`, `fl_plan`) | `fl_select`, `fl_plan` | the same bridge, over packed candidate arenas |
| teamwork `plan` — ally/enemy availability, sensor-observed contacts, lane pressure/friendly sums, the lane id lists and the three-part support tie rule | `rust/crates/vf-kernels/src/frontline.rs` (`tw_plan`) | `tw_plan` | `VFTeamwork.plan` in `modular/js/17-fleet-teamwork.js` |
| teamwork `weights` (nine breach and nine reserve lane weights with the reference's summation order), `decision` (support gate, weighted lane pick, occupied-neighbour source rule) and `approach` (the lane-offset fade) | `rust/crates/vf-kernels/src/frontline.rs` (`tw_weights`, `tw_decision`, `tw_approach`) | the three exports | the same bridge; the `derived`/`weights` WeakMap caches and the threat `targetWeight` stay JavaScript |
| frontline boundary: packed-record validation, scratch/decision slots, arena contract, ABI generation, panic sink | `rust/crates/vf-wasm-frontline/src/lib.rs` | the exports above | the frontline and teamwork host bridges |
| `threatTime` — the closest-approach forecast of one shot (hit window, lifetime, pad circle) | `rust/crates/vf-kernels/src/combat.rs` (`threat_core`) | `ct_time` | `VFCombatRefinement.threatTime` in `modular/js/13-combat-refinement.js` |
| the field scan — the best threat over packed candidate rows in the host's traversal order, ties to the first ordinal | `rust/crates/vf-kernels/src/combat.rs` (`threat_scan`) | `ct_scan` | `ThreatField.nearest` in both traversal representations; guard-skipped rounds never reach the kernel |
| `evade`'s turn — perpendicular unit of the shot's velocity (host `hypot`), the committed-window side rule and the `s.id % 2` parity fallback | `rust/crates/vf-kernels/src/combat.rs` (`evade_core`) | `ce_evade` | `VFCombatRefinement.evade`; every pilot write stays in the bridge |
| `reinforceBlueprint`'s scanline search — the cheapest four-structural-cell window for a second bridge, with the separation and neighbour-cost scoring | `rust/crates/vf-kernels/src/combat.rs` (`reinforce_scan`) | `cr_scan` | `VFCombatRefinement.reinforceBlueprint`, fed by the untouched `C.analyze`/`C.size`; the rebuild and `C.normalize` stay JavaScript |
| combat boundary: packed-row validation, scratch slot, arena contract, ABI generation, panic sink | `rust/crates/vf-wasm-combat/src/lib.rs` | the exports above | the combat host bridge |
| the rock-family scan of the `updateRounds` sweep — nearest swept-circle hit over packed candidate rows in the host's traversal order, the `1.000001` no-hit sentinel, strict first-wins ties and the station-site guard | `rust/crates/vf-kernels/src/tick.rs` (`seg_circle`, `rock_scan`) | `tk_rocks` | `rockBest` in `modular/js/03-main.js` (the original stays verbatim as `rockBestJS`); candidates are staged as packed `x, y, r` rows |
| the elliptical shield test — four-bank arc resolution, ward and emitter gates, the two-root sweep and the hit-time window | `rust/crates/vf-kernels/src/tick.rs` (`bank_index`, `shield`) | `tk_shield` | `rayShield` in `03-main.js` (original `rayShieldJS`); the banks are staged per call and the cheap guards (`!s.shieldBanks`, `s.shield <= 0`, team, friendly fire, `core < .09`) resolve in the bridge |
| the wide voxel hull trace — slab entry/exit, the small-grid pass and the row-walk pass, both facing-check variants | `rust/crates/vf-kernels/src/tick.rs` (`slab_trace`, `trace_voxel_rows`, `hulltrace`) | `tk_hulltrace` | `traceHullWide` in `03-main.js` (original `traceHullWideJS`); the hull's signed `Int8Array` grid is block-copied into the arena for every call with one typed-array `set` (an element-by-element staging loop was the original 0.648×, see the throughput section) and grids the kernel declines (plain-array tops, fractional extents) stay on the reference |
| `integrateThrusters`' legacy-branch numerics — pre: heading resolution, the pacing-vs-clamp torque demand and the body-frame drive inputs; post: the force integration, both spin laws and the centre-of-mass and flame numbers | `rust/crates/vf-kernels/src/tick.rs` (`thrust_pre`, `thrust_post`) | `tk_thrust_pre`, `tk_thrust_post` | `thrustNumbers` in `03-main.js` with `Components.solvePropulsion` (Rust since port #3) and `Pacing.angularControl` called unchanged in between; the original stays as `thrustNumbersJS`; the refined-flight torque controller lives in the presentation module and stays verbatim JavaScript |
| the legacy inertial tail — engine-scaled acceleration clamp, flame ratio, the impact-spin damping law and the facing turn | `rust/crates/vf-kernels/src/tick.rs` (`inertial`) | `tk_inertial` | `integrateInertial`→`inertialNumbers` in `03-main.js` (original `inertialTailJS`); `moveSafe` stays in the wrapper so the fallback cannot move a ship twice |
| tick boundary: candidate-row, bank and hull-grid staging contract, output slots, scratch slot, ABI generation, panic sink | `rust/crates/vf-wasm-tick/src/lib.rs` | the exports above | the tick host bridge |
| `Math.exp` added to the arithmetic-rules seam (the `Trig::exp` method, the `vf.exactExp` import and the native-side `exactExp`) | `rust/crates/vf-kernels/src/js.rs` | — | the tick kernels (engine spin damping); every earlier kernel's import set is unchanged |

`vf-kernels` has no dependencies at all, so host tests compile the identical
algorithms natively. `vf-wasm`, `vf-wasm-v2`, `vf-wasm-drive`,
`vf-wasm-doctrine`, `vf-wasm-frontline`, `vf-wasm-combat` and `vf-wasm-tick`
are the only crates that touch
WebAssembly — separate
`cdylib`s because the browser modules import different function sets (the
drive module imports no transcendentals at all, so its only import is the
host trap) and because each shipped JavaScript module loads its own standalone
instance — and the
workspace's `default-members` keeps host `cargo build`/`cargo test` off them.
`rust/Cargo.lock` pins no third-party crate.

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
* **The browser transcendentals stay imports.** `Math.hypot`, `Math.atan2`,
  `Math.sin` and `Math.cos` are not wasm instructions, and the browser's own
  implementations are what the game has always used. The imports are named
  `exactHypot`, `exactAtan2`, `exactSin` and `exactCos`, because LLVM expands a
  symbol literally named `hypot`/`atan2`/`sin`/`cos` into its own formula. They
  are explicitly attached to the `vf` import module — rustc links wasm with
  `--no-implicit-imports`, so a bare declaration fails the link instead of
  silently landing elsewhere. The build gate asserts each module's import set
  *and* that every import was actually called during the smoke calls.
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
* **The component catalog stays the single source of truth in JavaScript.**
  Expansion modules add part specs at load time, so a Rust copy of the catalog
  could drift from it. The drive kernel therefore receives only the numeric
  facts the bridge packs from it (per-part hp, generation, power, kind code,
  weapon flag, footprint and rotation), never the catalog itself; and the two
  reference quirks the port had to preserve are mirrored, not "fixed": the
  axis object's `x`/`y` fields carry the *force* components rather than the
  mounting position, and `solvePropulsion` divides `dy` by `forceScale`, not by
  `torqueScale`. A part kind the catalog has never seen is routed back to the
  untouched reference through a private sentinel, so its identical `TypeError`
  surfaces without masquerading as a kernel fallback.

## Gates, with their recorded results

`node tools/run_tests.mjs core` now contains eight Rust steps
(`rust-kernel-build`, `rust-kernels`, `rust-v2-kernels`, `rust-drive-kernels`,
`rust-doctrine-kernels`, `rust-frontline-kernels`, `rust-combat-kernels`,
`rust-tick-kernels`).
Raw logs for a completed run of the current tree (port #6, all steps
`code=0`, `core: passed`) are under
`_scratch/vf059/test-runs/2026-10-30T23-48-22-860Z-58852/`. The port #5 run is
under `_scratch/vf059/test-runs/2026-10-30T19-08-25-879Z-82476/`. The port #1 run of 65 steps is under
`_scratch/vf059/test-runs/2026-10-29T10-11-49-569Z-74236/` (recorded against
that change set with `HEAD` at `8e98631` and a dirty worktree).

| Gate | What it proves | Recorded result |
|---|---|---|
| `cargo test` (run by the build script) | JavaScript arithmetic rules, the record layouts and all seven kernel families, natively, with debug integer checks on | 49 passed (3 `js_semantics`, 1 `steering_smoke`, 10 `v2_semantics`, 5 `drive_semantics`, 4 `doctrine_semantics`, 10 `frontline_semantics`, 6 `combat_semantics`, 10 `tick_semantics`) |
| `rust-kernel-build` — `tools/build_rust_wasm.mjs --check` | All seven artifacts rebuild from cargo; each module's imports are exactly its declared set (the drive module's is `env.abort` alone, the doctrine module's is the four transcendentals plus `env.abort`, the frontline module's is `hypot`/`sin`/`cos` plus `env.abort`, the combat module's is `hypot` plus `env.abort`, the tick module's is the four transcendentals plus `exp` and `env.abort`); each export carries a real code body (steering ≥512 B, V2, drive and doctrine ≥128 B, frontline bulk ≥128 B and scalar ≥32 B, combat bulk ≥128 B and scalar ≥48 B, tick bulk ≥256 B with the thrust pair ≥128 B and the hull trace ≥2,048 B); smoke calls separate two ships through the hypot import, split a solid 4×3×2 voxel volume into its BFS groups in visit order, round-trip base64 and all eight typed widths against the shipped JavaScript, force a fighter step through every imported transcendental, pin the base64 rejection statuses, drive three hulls' health/outputs/geometry/build/solve bit-for-bit against the shipped component JavaScript with its own bridge disabled, drive the four doctrine kernels (hold heading, spacing, tighten, facing) bit-for-bit against the shipped pacing and capital JavaScript through all four trig imports, drive the fourteen frontline/teamwork kernels bit-for-bit against the shipped frontline and teamwork JavaScript (each with its own bridge disabled) across all doctrine kinds, a 240-ship select/plan field and a 150-ship teamwork plan/weights/decision matrix where every profile re-weights the lanes with its own gap, and drive the four combat kernels (threat forecast across guards and coercible fields, best-threat scan over packed rows, evasion turn across the commit/offset/drift/parity branches, bridge-redundancy search reproducing the reference's own second-bridge rebuild on a 30×22 cruiser and its no-slot answer on an empty hull) bit-for-bit against the shipped combat JavaScript with its own bridge disabled, and drive the six tick kernels (rock scan over packed rows across the station guard, the no-hit sentinel and first-wins ties; the four-bank shield ellipse across ward, emitter and offline-bank corners; the voxel hull trace on both grid passes with the signed grid re-staged per call; and the thrust pre/post pair plus the inertial tail across both facing checks, the pacing-control branch and both engine damping laws) bit-for-bit against inline reference transcriptions with every browser-math import exercised; the embedded bytes plus their source provenance are current | `vf-wasm {bytes 11053, reservedBelow 16384}`, `vf-wasm-v2 {bytes 6760, reservedBelow 16736}`, `vf-wasm-drive {bytes 8211, reservedBelow 16384}`, `vf-wasm-doctrine {bytes 3274, reservedBelow 16384}`, `vf-wasm-frontline {bytes 16841, reservedBelow 16384}`, `vf-wasm-combat {bytes 2669, reservedBelow 16384}`, `vf-wasm-tick {bytes 10313, reservedBelow 16384}`, `sources 36` |
| `rust-kernels` — `tools/regress_rust_kernels.mjs` | Steering output equals the ordered JavaScript oracle value for value; contacts and motion equal the frozen reference module word for word, step by step through the resumable stage, with and without statics; and 288 pathological steering comparisons (NaN radii and positions, signed zeros, zero and infinite goal distance, NaN life flags, coordinates at 2^52) match the reference module exactly | `steeringComparisons 25600`, `specialCases 20`, `contactComparisons 10160`, `motionComparisons 1224`, `pathologicalComparisons 288` |
| `rust-v2-kernels` — `tools/regress_rust_v2_kernels.mjs` | The whole exported V2 API is driven twice — once through the embedded Rust, once with `setEngine('js')` forcing the original JavaScript — and every value compared with `Object.is`: `components` over 608 random and deliberate volumes, 2,014 `interceptTime` cases through NaN, infinities and signed zeros, 10,004 fighter-step sequence values including pilot mutation order and hostile pilot states, 365 encodes and 525 decodes over a corpus of mutated hostile base64, 19 identical thrown messages, and a pinned-engine mixed-width codec sequence. The gate fails unless the kernel answered for real (`calls > 1000`) and nothing passed by quietly falling back (`fallbacks === 0`) | `groups 608`, `cells 76895`, `intercepts 2014`, `fighterSteps 10004`, `encodes 365`, `decodes 525`, `throws 19`, 0 fail |
| `rust-drive-kernels` — `tools/regress_rust_drive_kernels.mjs` | `health`, `outputs`, `massGeometry`, `propulsion` and `solvePropulsion` are each driven twice — once through the embedded Rust, once with `setEngine('js')` forcing the original JavaScript — with models rebuilt inside each engine's run so the geometry WeakMap cannot hand one engine's answer to the other, and every value compared with `Object.is`: 120 health models over seven volume variants (including truncated volumes whose out-of-range reads poison a sum with NaN identically in both engines), 160 doctrine passes plus rotation/weapon/unknown-kind/coercible-health corners, 120 geometry models, 140 drive samples under hostile rotations (`0.5`, `-1`, `4`, NaN, ±∞) and hostile options (NaN and `1e308` masses, NaN and `-0` centres) with seven solve demands each, all 36 faction/class preset hulls, and a pinned-engine interleaving over three arena sizes. The gate fails unless the kernel answered for real (`calls > 2000`) and nothing passed by quietly falling back (`fallbacks === 0`) | `healthChecks 14960`, `outputChecks 14246`, `geometryChecks 628`, `driveBuilds 2520`, `axisValues 55584`, `solves 17748`, `throttleValues 47772`, `throws 2`, 0 fail |
| `rust-doctrine-kernels` — `tools/regress_rust_doctrine_kernels.mjs` | `angularControl`, `spacing`, `tighten` and `facing` are each driven twice — once through the embedded Rust (each module instantiates its own copy of the shared artifact), once with `setEngine('js')` forcing the original JavaScript — and every value compared with `Object.is`, including the object identity `tighten` returns (copied station vs the caller's own base, chosen by the kernel's changed bit): hold-heading and chase cases at the 0.3 speed ratio, NaN and infinite records, the escort chain short-circuited behind the guardian flag, rotation sentinels for `facing`, and the reference's mirrored clamp argument order. The gate fails unless the kernels answered for real and nothing passed by quietly falling back (`fallbacks === 0`), and it refuses a build whose two embeds differ | `angularChecks 4109`, `spacingChecks 2048`, `tightenChecks 2059`, `identityChecks 2059`, `facingChecks 2054`, `sequenceChecks 40`, `throws 1`, `pacingCalls 4115`, `capitalCalls 5175`, 0 fail |
| `rust-frontline-kernels` — `tools/regress_rust_frontline_kernels.mjs` | The frontline and teamwork APIs are each driven twice — once through the embedded Rust (each module instantiates its own copy of the shared artifact), once with `setEngine('js')` forcing the original JavaScript — and every value compared: the navigation triples and the `combatPosition` null sentinel under `Object.is`, the `select` winner and `assignment` element by object identity, and the teamwork plan and decision objects by key-ordered, NaN-and-negative-zero-tagged serialization (which also locks the key order the saves serialize). Every teamwork plan object is built *inside* the run that consumes it, so the profile-weight WeakMap caches cannot hand one engine's answer to the other; fuzz covers every doctrine/faction key (including the unknown-key fallback), corner numbers (NaN, ±∞, ±0, denormals, ±12000 search-radius edges), duplicate ids through the tie-break, self-locks, off-list locks and sensor-range edges. Reference delegation (non-array candidates, nullish candidates where the reference loop itself throws, null anchors, a non-function `sensorRange`, a plan without contacts) must produce the identical result or thrown message at both engines without counting as a kernel fallback. The gate fails unless both kernels answered for real (`calls > 2000` each), nothing passed by quietly falling back (`fallbacks === 0`), the candidate arena never grew mid-gate, and it refuses a build whose two embeds differ | `advanceChecks 3415`, `patrolChecks 3412`, `captureChecks 3404`, `approachChecks 3400`, `combatChecks 3400`, `contactChecks 6800`, `assignmentChecks 3400`, `selectChecks 765`, `planChecks 765`, `twPlanChecks 564`, `decisionChecks 9381`, `twApproachChecks 902`, `throws 8`, `sequenceChecks 40`, `frontlineCalls 27857`, `teamworkCalls 10479`, 0 fail |
| `rust-combat-kernels` — `tools/regress_rust_combat_kernels.mjs` | `threatTime`, `ThreatField.nearest`, `evade` and `reinforceBlueprint` are each driven twice — once through the embedded Rust, once with `setEngine('js')` forcing the original JavaScript — and every value compared: the threat triples (or the null sentinel) under `Object.is`, the winning projectile by object identity, every `ThreatField` counter (`serial`, `candidates`, `queryHits`, `queryMisses`, `builds`) and the derived `radius` snapshotted after every query, `evade`'s `{vx,vy,active}` plus every pilot mutation (`evadeX`, `evadeY`, `evadeUntil`, `evasions`, `reason`), and `reinforceBlueprint`'s answer — the caller's own blueprint object when it declines, the normalized part list when it relocates. Both field representations run (sparse `<64` rounds and the dense per-rectangle cache), with cache hits, moved-rectangle misses and rebuild invalidation; fuzz rounds carry hostile `damage`/`hp` corners and `_gone`/`_intercepted` marks, while positions and velocities stay in the finite range the swept-lane walk can terminate on. Guard skips are host-resolved and must vanish from the packed rows without disturbing the counters or the survivors' order; empty fields, two-bridge blueprints and light hulls must take the reference path at both engines with identical results and no fallback credit. The gate fails unless the kernel answered for real (`calls > 2500`), nothing passed by quietly falling back (`fallbacks === 0`), the arena never grew, and the per-entry counters account for every call with all four entry points nonzero | `threatChecks 2414`, `fields 261`, `nearestChecks 1431`, `evadeChecks 1508`, `reinforceChecks 198`, `throws 0`, `engineChecks 1`, `combatCalls 3363`, `combatEntries {time 1104, scan 1060, evade 1182, reinforce 17}`, `wasmBytes 2669` |
| `rust-tick-kernels` — `tools/regress_rust_tick_kernels.mjs` | `rockBest`, `rayShield`, `traceHullWide`, `thrustNumbers` and `inertialNumbers` are each driven twice — once through the embedded Rust, once with `setEngine('js')` forcing the original JavaScript — and every value compared: scan winners by object identity against the live rocks/statics arrays plus the sweep's `t`, the shield kind/`t`/bank-index triple and the null sentinel (hit objects compared with NaN-and-negative-zero-significant serialization, the ward hit keeping its `innerWard` tag), the hull trace's hit flag and all eight hit fields over synthetic signed grids (small pass and row pass) and freshly spawned real hull grids, and the thrust/inertial number vectors on real fixture ships — where the drive-cache `WeakMap`, `Components.propulsion`/`solvePropulsion` and `Visual.rememberDrive` run on both paths — across both facing checks, the pacing-control branch and both engine damping laws. Unlike the earlier kernel gates this one drives the shipped page itself: `03-main.js` is a browser module, so the fixture is the game's own 126-ship seeded battle and the seam is `vf().__test.tickKernels`. Grids the kernel declines (plain-array tops, fractional extents) and the one input class where the reference itself throws (NaN bank geometry dereferencing `s.shieldBanks[NaN]`) must produce the identical result or thrown message at both engines without counting as a kernel fallback. The gate fails unless the kernel answered for real (`tickCalls > 1000`), nothing passed by quietly falling back (`fallbacks === 0`), the arena never grew, the per-entry counters account for every call with all six entries nonzero, and a second page loaded with `?tick-kernel=js` reports the reference engine and still answers identical values; the recorded result carries the embedded artifact's sha256 so the row can be tied to a build | `rocks 260`, `shield 264`, `hulltrace 220`, `thrust 156`, `inertial 196`, `declined 3`, `throws 0`, `tickCalls 1548`, `tickEntries {rocks 248, shield 260, hulltrace 220, thrustPre 312, thrustPost 312, inertial 196}`, `wasmBytes 10313` |
| `pure-steering_kernel` | The host bridge's own 101,616 accumulated steering values against the oracle, with `jsCalls: 0` on the native path | passed |
| `pure-grid_parity` | Grid broadphase against a sort-based logic model, 2,076 checks over 6,049 actors | passed |
| `regress_neighbor_boundaries.mjs` | 41,472 ordered cases at separation/prediction/cohesion/avoidance/hypot/culling boundaries at ±1 Float64 ULP | passed |
| `contact_packets` | 30 frozen packets, 1,034 host resumptions, 22,905,792 exact actor/header/grid values, **candidate read out of the shipped embed** rather than a build directory | passed |
| `contact_kernel` (browser) | 118,400 values plus the fallback, forced-failure and reset paths in the real page | passed |
| `contact_motion` (browser) | 30,000 exact coordinates or atomic-fallback values; reset returns memory to its initial reservation | passed |
| `steering_bridge` (browser) | 1,000- and 2,000-actor host packets byte-identical to the ordered reference path, with full saved state preserved | passed |
| `steering_cache`, `physics_parity` | Cached broadphase lifecycle (4,817 comparisons); the 12 quantities that exist in both JS and WGSL | passed |

Continuous integration installs the wasm target
(`rustup target add wasm32-unknown-unknown`) and runs the same eight Rust steps.
The parity step runs with `VF_REQUIRE_KERNEL_REFERENCE=1`, so a gate cannot turn
green while skipping the reference cross-check.

`tools/regress_contact_motion.mjs`'s reset check compared memory against zero
pages, which was true only because the previous module reserved nothing at
startup. It now compares against the reservation captured right after
construction, so it still tests the guarantee people care about — no peak
allocation is retained after reset — without depending on one module's page
count.

### Defects the V2 porting gates caught

* **A mirrored clamp.** The first Rust turn step read the reference's
  `Math.max(-t, Math.min(t, d))` with the two calls swapped — an error invisible
  on the ordinary numbers a hand check uses, and one that turns the fighter the
  wrong way. The wasm smoke probe compared one step against the shipped
  JavaScript, saw the sign of the turn flip, and
  `rust/crates/vf-kernels/tests/v2_semantics.rs` now pins both a bounded turn
  (never turning away from the desired course) and an unclamped one-step
  landing exactly on that course.
* **A stale view cache in the host bridge.** The bridge caches TypedArray views
  of linear memory per call region, keyed `base:length`. A `Uint8Array` gather
  of the decode arena (raw base64 text) was therefore handed to a later
  `Uint16Array` gather of the same span, and `decodeTyped` read bytes back
  where it should have read u16s. The switching parity gate did not see it —
  switching engines rebuilds the module and flushes the cache every time — but
  `regress_v2_core.cjs` did. The key now includes the constructor name, and the
  parity gate carries a pinned-engine mixed-width sequence over both codec APIs
  that was verified to catch a deliberately re-injected copy of the collision.

### Defects the drive porting gates caught

* **Axis fields that are not what their names say.** The reference's `add()`
  pushes `{part, x: fx, y: fy, …}` — the `x`/`y` fields carry the force
  components, and the mounting position is never stored; and `solvePropulsion`
  divides `dy` by `forceScale`, not `torqueScale`. A "tidy" port that stored
  positions or divided by the scale its name suggests produces drives whose
  throttles diverge within a few ticks. Both quirks are transcribed verbatim
  into `drive.rs` (and into the host-test transcriptions in
  `drive_semantics.rs`) with comments naming them.
* **A shared arena region handed two shapes at once.** The mass-geometry
  wrapper first packed the density array into the outputs pack region to save
  arena; a large hull then computed geometry from — and wrote NaN into — the
  same span a `part_outputs` call was reading, and the parity gate logged a
  fallback. Geometry got its own density region, and the drive gate's
  pinned-engine interleaving (health over byte spans, geometry over Float64
  density spans, outputs packs and solves, all on shared arenas at three
  sizes) is the regression cover.
* **A legitimate reference error counted as a kernel decline.** A blueprint
  part whose kind the catalog has never seen must throw the reference's own
  `TypeError`. The first bridge delegated by calling the reference from inside
  its `try`, so the reference's throw was caught as a kernel failure, disabled
  the kernel for the session and — in the gate — showed up as a fallback that
  must be zero. The packing loops now throw a private module-local sentinel
  past the `catch`, which recognises it and runs the reference without
  touching any counter; a real kernel failure still declines loudly.
* **`Int16Array` cells written through a byte view.** `partAt` is an
  `Int16Array`; staging it through a `Uint8Array` truncates every part index to
  one byte and silently corrupts health folds on hulls with more than 255
  parts. Staging now converts through an `Int32Array` view, and the gate's
  preset-hull matrix covers part counts past 255.

### Defects the doctrine porting gates caught

* **A parameter silently shadowed by the wrapper.** The first bridge for
  `tighten` reused the reference's own local name for the escort flag inside
  the kernel wrapper, so the caller's escort was replaced by a truthiness test
  of itself before the kernel ever saw it — invisible on escort-free cases.
  The local is now `escortBit` and the gate covers the guardian/escort chain,
  including the short-circuit the reference performs.
* **A module the build script forgot to rebuild.** Wiring the doctrine module
  into `tools/build_rust_wasm.mjs` exposed that the drive artifact had no
  `cargo build -p vf-wasm-drive` line of its own: it only rebuilt because the
  workspace build happened to cover it, and `--check` could have compared
  against a stale `target/` artifact. Each of the four modules now has an
  explicit build line, so the provenance check always compares fresh bytes.
* **A pacing suite running with its hooks dead.** `regress_battle_pacing.mjs`
  reached for `vf().__test.__origins`, a surface deleted in `648ad6e`, so two
  of its checks had been throwing before the doctrine bridge existed. The
  hooks (`launchSeeker`, `updateGuidedMissiles`) are restored on `__test`, the
  suite rewired, and the whole pacing suite now genuinely runs with the
  wrapped API active.
* **The frozen VF-051 record is a stale contract, and it was stale before
  this port.** Its "retains its original physics" check compares a VF-051-era
  save resumed on the current engine against the VF-051 build's own
  continuation. A three-way probe (VF-051 archive, this candidate, and a
  clean worktree of the pre-doctrine baseline `bfc563a`) showed the baseline
  and the candidate agreeing bit-for-bit (`fe30ba97…`) while both differ from
  the VF-051 control (`f6791b09…`): the physics contract drifted in the
  VF-069 era, not here. The check now verifies what is true and testable —
  the save loads on the legacy (non-paced) path, the doctrine kernels stay
  untouched on legacy battles (both counters read zero), and the continuation
  is deterministic across reloads — with the historical digest divergence
  recorded in the evidence and named here rather than silently dropped.
* **Two heavy-scenario tools drifted on this host, and the pairing moved to
  the one that is still sound.** `regress_busy_battle.mjs`'s live checkpoint
  is not reproducible as shipped (the app's autoplay loop advances the world
  while the snapshot is built: two identical baseline recipes produced
  different save bytes, tick-dependent ship counts, and one 24 MB snapshot
  that exceeded the debug protocol timeout). Its content assertion also
  failed identically on the untouched baseline. The paired battle evidence
  therefore comes from `regress_battle_perf.mjs`, which drives the fixed
  manual tick and has been the pairing gate since port #1; the scratch
  doctrine pairing (next section) additionally disables autoplay explicitly
  and proved side-to-side determinism by repeating each side.

### Defects the frontline and teamwork porting gates caught

* **A record stride one field too short.** The teamwork candidate record was
  first laid out with the bomber flag landing on the same byte offset the
  *next* record uses for its ship id: with any field beyond it, the kernel
  read the neighbour's identity through the flag, so a multi-ship plan could
  misclassify bombers. The stride is now the full 152 bytes (nineteen f64
  slots), and the build gate's 150-ship matrix — every record deliberately
  setting different fields — is what refused the first layout.
* **Stale marks in a reused arena.** `tw_plan` keeps its "observed by an
  ally lock" set as marks over the candidate arena, and arenas survive
  across calls. The first version only wrote marks in; a later, smaller plan
  on the same instance saw the previous battle's marks and reported contacts
  no ally was actually locking. The kernel now zeroes the mark span before
  use, and the gate exercises the reuse directly by running many differently
  sized plans through one instance.
* **A legitimate reference `TypeError` counted as a kernel decline again.**
  A candidate list containing a `null` entry must throw the reference's own
  message from both engines. The first `select`/`plan` wrappers dereferenced
  entries inside their `try`, so the null read produced a *different*
  message inside the bridge and the failure was swallowed as a kernel
  decline — the parity of the thrown messages held by accident while the
  fallback counter climbed. Both wrappers now scan for nullish entries
  *before* the `try` and hand the call to the reference untouched; the gate
  pins the identical thrown message and `fallbacks === 0` together.
* **A gate bug that weighted the lanes with the wrong profile.** The build
  smoke compared `tw_decision` against a JavaScript oracle that used one
  global lane gap for every faction instead of each profile's own `gap` —
  which failed exactly two of 110 comparisons (the profiles whose gap
  differed enough to move the weighted pick). Reproduced standalone against
  the shipped module first, then fixed in the smoke: a divergence must be
  proven to be the harness before the kernel is believed, and proven to be
  the kernel before the harness is.
* **State-mutating fuzz inside the comparison body.** The parity gate feeds
  each case to both engines through one closure; the first fuzz drew its
  patrol time and combat range *inside* that closure, so the JavaScript run
  saw different numbers than the wasm run and `patrol fuzz 0` "diverged".
  Every random draw is now hoisted into the case data before either engine
  runs — inputs are built once, then compared twice.

### Defects the combat porting gates caught

* **The scan packed rounds the reference never evaluates.** The first
  `ThreatField.nearest` bridge staged every round of the deduplicated field
  into the kernel arena and let the kernel choose, but the reference skips
  same-team, own-shot, `_gone` and `_intercepted` rounds *before* evaluating
  them — and the last two are live host-object flags a packed numeric row
  cannot carry. A field containing guarded rounds therefore offered the kernel
  candidates the reference would never score, and it picked the wrong best
  threat. The two pure oracles (`pure-threat_queries` and
  `pure-combat_refinement`) caught exactly this and failed first. Guard
  resolution stays host-side and only surviving rounds are packed, through a
  reusable filter buffer that keeps the survivors in the host's traversal
  order; the gate now marks friendly, own-shot, gone and intercepted slices
  into every fuzz field.
* **Non-finite field inputs hang the reference itself.** The field build walks
  each shot's swept lane cell by cell, and that walk has no termination guard
  against a NaN or astronomically large endpoint. The exported `threatTime`
  fuzz can hammer the NaN corners — it returns `null` on them — but the
  ThreatField fuzz must keep positions, velocities, radii and lifetimes in the
  finite range the live game produces, or the *reference* spins forever and no
  parity claim is even measurable. The generator pins that boundary, with the
  reason named in a comment.
* **A harness fast-fail wearing a divergence's clothes.** The pairing harness
  carried the battle's multi-megabyte saved state across the debug protocol as
  a deserialized object graph and recursively diffed it in Node; on this host
  that repeatedly fast-failed the driver process (`0xC0000409`) — before any
  comparison had run, in the transport, on both the baseline and the
  candidate. The harness now normalizes and serializes the state inside the
  page, hashes it as one string, and compares the pinned fingerprint *before*
  any recursive diff; every re-run completed cleanly, and a future occurrence
  will name itself as transport rather than masquerade as a battle divergence.

## Throughput

### Steering and contacts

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

### V2 kernels

This module ships a real switch, so the comparison needs no dedicated bench
script: `setEngine('wasm')` and `setEngine('js')` run the identical exported
function through the Rust kernel and through the original JavaScript in one
process. Below is the same input, each engine warmed then timed (Node 22, V8,
median of hundreds of calls).

| Workload (same input, both engines, one process) | Rust vs JavaScript |
|---|---|
| `components`, 48×24×16 volume, 18,432 cells (0.375 ms reference) | **1.101×** |
| `bytesToBase64`, 12 KiB | **1.588×** |
| `base64ToBytes`, 12 KiB text | **2.586×** |
| `encodeTyped` f32, 12 KiB payload | **1.144×** |
| `decodeTyped` f32, 12 KiB payload | **4.067×** |
| `interceptTime` | **0.794×** |
| `fighterVelocity` | **0.216×** |

Three honest notes:

* **The batch paths win; the scalar per-call paths lose, and the cause is
  known.** `interceptTime` and `fighterVelocity` are a handful of arithmetic
  operations per call, while the turn step reaches out to the imported host
  `Math.atan2`/`hypot`/`sin`/`cos` several times — by design, because
  bit-exactness demands the browser's own values (the Rules above). For a call
  this small, the JavaScript↔wasm boundary *is* the cost, so Rust cannot beat
  V8's inline JavaScript there. In battle these run a bounded number of times
  per fighter per tick; the paired whole-battle runs below show the net effect
  within noise.
* **`components` measured 0.577× before the bridge was fixed, and the fix is
  instructive.** Materialising the returned groups with
  `Array.prototype.slice.call` on the memory view cost 0.30 ms per call at
  18k cells, where a preallocated loop costs 0.01 ms. The kernel was never the
  bottleneck there; the JavaScript glue around it was.
* **None of this was a reason to switch anything off.** The Rust engine is the
  default for every wrapped function, so all existing suites exercise it
  automatically; the reference bodies stay in the file as fallback and parity
  oracle, and `?v2-kernel=js` or `VF_DISABLE_V2_KERNEL_WASM=1` forces the
  reference for diagnosis.

### Drive kernels

Like the V2 module, this one ships a real `setEngine` switch, so the comparison
runs both engines over the same `aegis` cruiser drive (6 axes, 178 parts, 1,764
cells) in one process — the same warm-then-time method as above. The solve
number is the one that matters in battle: `solvePropulsion` is called once per
ship per 1/60 tick.

| Workload (same input, both engines, one process) | Rust vs JavaScript |
|---|---|
| `health`, full model volume (0.017 ms reference) | **1.43×** |
| `solvePropulsion`, 6-axis cruiser drive | **0.590×** |
| `outputs`, 178-part blueprint | **0.668×** |
| `propulsion` build, 178-part blueprint | **0.250×** |

Three honest notes:

* **The one batch kernel wins; the three small ones lose, and the cause is the
  same boundary cost the V2 section describes.** `health` folds 1,764 cells
  times up to three layers, so the arena copy and single wasm call amortise;
  `solvePropulsion`, `outputs` and the `propulsion` build do a handful to a few
  hundred arithmetic operations per call, where the JS↔wasm boundary and the
  per-part packing loop dominate. V8's inline JavaScript is hard to beat for a
  scalar loop this small.
* **The solve number is the reason the block is staged once and cached.** The
  first bridge re-derived its memory views and re-copied the packed axes on
  every solve and measured **0.229×**; caching the block and throttle views on
  the drive (revalidated against `memory.grow` and layout changes) brought it
  to **0.590×**. It is still not a win in isolation, and the paired whole-battle
  runs below show the net effect inside noise.
* **No whole-battle speed-up is claimed.** These kernels are a fraction of a
  tick that also runs targeting, weapons, ordnance and the fixed bookkeeping;
  they were ported for correctness and to retire the last component maths from
  JavaScript, not for a headline ratio.

### Doctrine kernels

Same method as the V2 module — the same representative battle record driven
through `setEngine('wasm')` and `setEngine('js')` in one process (Node 22,
median of 7×20,000 calls; the kernel call counters confirm 140,400 real kernel
calls per workload and zero fallbacks).

| Workload (same input, both engines, one process) | Rust vs JavaScript |
|---|---|
| `angularControl`, heavy-hull steering law | **2.254× slower** |
| `spacing`, capital standoff range | **1.733× slower** |
| `tighten`, escort-aware station nudge | **1.60× faster** |
| `facing`, broadside bearing | **2.011× slower** |

The pattern is the one the V2 and drive sections describe, with an extra
twist: `angularControl` and `facing` reach out through the imported host
`atan2`/`hypot`/`sin`/`cos` several times per call — by design, because
bit-exactness demands the browser's own values — and a scalar call that small
pays the boundary several times over. `tighten` is the one workload with enough
pure arithmetic per call to win outright. In battle these run once per heavy
ship per tick at most (and the line controller only while capitals are
engaged); the paired whole-battle runs below show the net effect inside the
host's noise band. None of this was a reason to switch anything off: the Rust
engine is the default for all four, and `?pacing-kernel=js` /
`?capital-kernel=js` (or `VF_DISABLE_PACING_KERNEL_WASM=1` /
`VF_DISABLE_CAPITAL_KERNEL_WASM=1`) force the reference for diagnosis.

### Frontline and teamwork kernels

Same method again — the same inputs driven through `setEngine('wasm')` and
`setEngine('js')` in one process (Node 22, both engines warmed, then seven
timed batches per workload in alternating engines; the median batch counts,
and the kernel call counters are asserted to rise by the full call budget on
every wasm batch — 742,000 frontline and 332,066 teamwork kernel calls over
the bench, zero fallbacks and zero arena growth).

| Workload (same input, both engines, one process) | Rust vs JavaScript |
|---|---|
| `advance`, small scalar | **0.330×** |
| `patrol`, orbit through the `sin`/`cos` imports | **0.310×** |
| `approach`, wing lane plus engagement fade (two kernel calls per wrap) | **0.208×** |
| `combatPosition`, broadside-bearing station | **0.363×** |
| `targetWeight`/`contactWeight` | **0.323×** |
| `select`, 200 candidates | **0.070×** |
| `plan`, 200 candidates | **0.085×** |
| `tw_plan`, 150 ships with locks | **0.613×** |
| `tw_weights`, cold `(plan, profile)` (weights plus decision, two kernel calls) | **0.336×** |
| `tw_decision`, warm weights cache | **0.413×** |
| `tw_approach`, lane-offset fade | **0.163×** |

Three honest notes:

* **Every path is slower in isolation, and the causes are the two the earlier
  sections already identified.** The scalar wrappers (tens of nanoseconds of
  arithmetic in JavaScript) pay the JS↔wasm boundary several times over —
  `approach` even pays it twice, since the wing lane and the offset are two
  exports — and the small bulk paths are dominated by the bridge's own
  packing loop, not the kernel: `select` costs 4.1 µs over 200 candidates,
  of which the candidate walk in V8 is only 0.3 µs, so the arena stores
  around the kernel are the cost. The V2 section's `components` lesson says
  where the remaining overhead lives; it was not spent chasing a ratio here
  because of the next point.
* **The call frequencies are what make this acceptable.** `select` and
  `plan` run once per `(team, site)` per 12-tick frame (`doctrineCohort`'s
  cache), not per ship; `tw_plan` likewise; `tw_weights` runs once per
  `(plan, profile)` per frame; the per-ship-per-tick paths (`approach`,
  `decision`) cost 170–200 ns each where a whole battle tick is around
  4,500,000 ns. Across the whole-battle pairing below the net effect sits
  inside the host's several-percent spread.
* **The engagement evidence is separate and explicit.** The golden swarm
  fixture pins every ship with an order, and every frontline/teamwork call
  site requires `!s.order`, so the golden battle keeps these kernels idle by
  design; the dedicated autonomous probe (next-but-one section) is what
  proves they answer thousands of real battle calls with zero fallbacks and
  identical battle states.

### Combat kernels

Same method again — the same inputs driven through `setEngine('wasm')` and
`setEngine('js')` in one process (Node 22, both engines warmed, fifteen timed
attempts per run in alternating engines, fastest attempt per run, median of
five runs, `rust-wasm` and zero fallbacks on the closing counters;
`tools/perf_evidence/port5-kernel-throughput.json`). The `nearest` workload
follows the battle rhythm — one field `build()` followed by sixty queries per
batch — so the field's rectangle cache is cold exactly as it is on the first
queries of each real tick; measuring it without the rebuild measures a
cache-hit path the first query of a tick never takes.

| Workload (same input, both engines, one process) | JavaScript | Rust | Rust vs JavaScript |
|---|---|---|---|
| `threatTime`, one shot | 227 ns/call | 210 ns/call | **1.081×** |
| `ThreatField.nearest`, 256-round field, cold rectangle cache | 1,452 ns/query | 2,568 ns/query | **0.565×** |
| `evade`, one pilot | 230 ns/call | 325 ns/call | **0.708×** |
| `reinforceBlueprint`, 30×22 cruiser blueprint | 50.4 µs/blueprint | 41.6 µs/blueprint | **1.212×** |

Three honest notes:

* **These numbers wobble by tens of percent from process to process, and the
  doc quotes the direction that was stable across all of them.** V8 tiers the
  reference bodies up mid-sweep and the blueprint search is GC-sensitive;
  across four independent processes `threatTime` ranged 0.77–1.08× (parity
  within host noise), `evade` was consistently slower (0.45–0.78×), and
  `reinforceBlueprint` was consistently faster (1.12–2.96×). The claim made
  here is only the stable part: the smallest scalar wrapper loses, the biggest
  search wins, and the middle two sit at or below parity.
* **The causes are the ones the earlier sections already identified.**
  `evade` is a handful of arithmetic operations plus one hypot import per call
  — the JS↔wasm boundary *is* the cost at that size. `nearest` is dominated by
  the bridge's candidate-packing loop, the same lesson the V2 `components`
  and frontline `select` sections record: at a few hundred candidates the
  arena stores around the kernel cost more than the scan saves.
  `reinforceBlueprint` is the one path with enough arithmetic per call — a
  full scanline sweep with separation and neighbour scoring — to beat V8
  outright.
* **Call frequencies bound the battle impact.** `threatTime` as a standalone
  export is not even a battle path (the field scan evaluates inside the
  kernel); `nearest` and `evade` run per agile fighter per tick and `evade`'s
  ~100 ns of extra cost per call is a rounding error against a ~4.5 ms tick;
  `reinforceBlueprint` runs while the shipyards stage a capital blueprint, not
  per tick at all. The paired whole-battle run below shows the net effect
  inside the host's noise band.

### Tick kernels

Same convention — the same inputs driven through `setEngine('wasm')` and
`setEngine('js')` in one page (the shipped page itself, since `03-main.js`
only runs in a browser; Node 22 driving Chrome, both engines warmed,
fifteen timed attempts per run in alternating engines, fastest attempt per
run, median of five runs, `rust-wasm` and zero fallbacks on the closing
counters; `tools/perf_evidence/port6-kernel-throughput.json`). Inputs come
from a staged 126-ship fixture battle: real component ships, a real voxel
hull grid, and a twenty-four-rock candidate list built with the fixture's
own arithmetic. Batch sizes (20,000–50,000 calls) span several milliseconds
because the page's `performance.now()` ticks at roughly 100 µs without
cross-origin isolation; a batch of a few hundred calls would be all timer
granularity.

| Workload (same input, both engines, one page) | JavaScript | Rust | Rust vs JavaScript |
|---|---|---|---|
| `rockBest`, 24-candidate row scan | 62 ns/call | 146 ns/call | **0.425×** |
| `rayShield`, four-bank ellipse sweep through a hit | 88 ns/call | 166 ns/call | **0.530×** |
| `traceHullWide`, wide trace through a real voxel hull | 520 ns/call | 580 ns/call | **0.897×** |
| `thrustNumbers`, full legacy-branch integration on a real component ship | 490 ns/call | 490 ns/call | **1.000×** |
| `inertialNumbers`, legacy-tail integration | 605 ns/call | 620 ns/call | **0.976×** |

Three honest notes:

* **The two scan-class kernels lose, and the cause is the one the earlier
  sections already identified.** `rockBest` and `rayShield` are a handful of
  arithmetic operations per call — the JS↔wasm boundary and the per-call
  staging of candidates and banks *is* the cost at that size, exactly the
  lesson the V2 `components`, frontline `select` and combat `evade` sections
  record.
* **`traceHullWide` was slow for a bridge reason, and it was fixed after the
  port.** The first shipped bridge staged the signed hull grid with an
  element-by-element JavaScript loop, and that copy — not the kernel — was
  most of the original 0.648×. Replacing the loop with one typed-array `set`
  block copy took it to **0.897×** (the parity gate's 220 hull-trace
  comparisons, the golden-fingerprint battle probe with its 22,235 in-battle
  traces, and this table were all re-run on the fixed bridge). A resident
  per-ship grid was investigated and *rejected*: damage carves `top` in place
  at write sites that only set `v.dirty` — the game's own `v.version` stamp
  is bumped on the rebuild path but not by every carve — so a cached copy
  would go stale against at least one writer, and a parity port does not
  trade a real staleness risk for 100 ns.
* **`thrustNumbers` at parity and `inertialNumbers` at 0.976× bound the story
  from the other side.** Both call `Components.solvePropulsion` (the drive
  kernel, identical on both engines) so the solve cancels out; what remains
  is pre/post glue plus a dozen argument crossings, and it lands at parity —
  the biggest per-tick call sites neither win nor lose materially.
* **What these numbers do not claim.** They are not the battle's tick cost:
  the engaged golden battle answers 574,413 kernel calls in the measured
  window (below), and the paired whole-battle runs have shown every port,
  this one included, sit inside the host's noise band on wall-clock. The
  port's case is bit-exactness under one implementation of the arithmetic
  rules, engine reporting and forced-reference diagnosis — the throughput
  table documents what the boundary costs, in both directions.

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

### Second pairing: the V2 kernels against the steering-Rust build

The same paired harness ran again with the baseline served from a clean worktree
of `901444a` (the steering-Rust build, its V2 module in pure JavaScript)
against this tree (V2 kernels in Rust, default-on). Same fixture, seed, 1/60
tick, five samples per side, software rendering.

* **Default settings** (`_scratch/evidence/port2-battle-paired-symmetric.json`):
  0 fails; all ten samples — five per side — again produced the identical
  complete saved-state fingerprint
  `3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26` while the
  candidate answered voxel grouping, leading, fighter turns and codec bytes
  from the Rust module throughout.
* **Engine-experiment flags on** (`_scratch/evidence/port2-battle-kernel-on.json`):
  0 fails; simulation median 4.013 ms/tick baseline against 4.098 candidate
  (−2.1%), render and HUD inside each other's ranges. A −2.1% reading on a
  metric whose run-to-run spread on this host is several percent is recorded as
  noise, not measured penalty; the per-call table above is where any real
  scalar overhead shows up first.

Two test corrections came out of this pairing and are part of the change:

* `regress_battle_perf.mjs` applied `VF_V2_KERNELS` to the candidate only, so
  the saved-state comparison dutifully reported the saved engine-flag field
  itself (`…v2.engine.lazyMaterial false vs true`) as a battle divergence. The
  flags are comparison settings — each side runs its own implementation behind
  them — so both variants now receive them.
* `regress_v2.mjs` still expected 25 selectable factions; the game gained a
  26th (`gravetide`) in `e5415b0` and the suite was never updated. It fails
  identically at unmodified `HEAD` — verified against a clean probe worktree —
  so it was a stale test, not a port regression, and the expectation now
  includes `gravetide`.

### Third pairing: the drive kernels against the V2-kernels build

The same paired harness ran a third time, the baseline served from a clean
worktree of `4cfec01` (V2 kernels in Rust, the component module still pure
JavaScript) against this tree (drive kernels in Rust, default-on, with the
cached-block solve bridge). Same fixture, seed, 1/60 tick, five samples per
side, alternating order, software rendering
(`_scratch/evidence/port3-battle-paired.json`).

* **0 fails, 0 skips, no console or page errors; all ten samples again produced
  the identical complete saved-state fingerprint
  `3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26`** while the
  candidate answered part health, doctrine outputs, mass geometry, every drive
  build and every per-ship-per-tick throttle solve from the Rust module
  throughout. This is the strongest parity claim the migration has made:
  457 ships flying, firing and docking through the fixed tick with the
  component maths in WebAssembly, saving bit-identically.
* Simulation median 4.366 ms/tick baseline against 4.410 candidate (−1.0%),
  render and HUD inside each other's ranges. As with the second pairing, a
  ±1–3% reading on a metric whose run-to-run spread on this host is several
  percent is recorded as noise, not measured penalty — and the honest per-call
  table above is why no battle win was expected.

### Fourth pairing: the doctrine kernels against the drive-kernels build

The same paired harness ran a fourth time, the baseline served from a clean
worktree of `bfc563a` (drive kernels in Rust, the pacing and capital modules
still pure JavaScript) against this tree (doctrine kernels in Rust,
default-on). Same swarm fixture, seed `79321`, fixed 1/60 tick, five samples
per side, alternating order, software rendering
(`tools/perf_evidence/port4-battle-paired.json`).

* **0 fails, 0 skips, no console or page errors; all ten samples again
  produced the identical complete saved-state fingerprint
  `3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26`** — the
  golden battle held for the fourth consecutive port.
* Simulation median 7.927 ms/tick baseline against 8.409 candidate (−6.1%),
  with per-sample spreads (6.8–11.4 on both sides) far wider than the delta;
  recorded as noise on this host, not measured penalty. The doctrine per-call
  table above is where the boundary cost actually shows.

Because this battle (like the three before it) runs the CPU compute backend,
where the heavy-hull angular path is host-integrated only on the WebGPU tick
and the line controller runs while capital fleets are engaged under tactical
pilots, the pairing was supplemented with a dedicated doctrine battle probe
(`_scratch/port4_battle_pair.mjs`, evidence
`_scratch/evidence/port4-doctrine-paired.json`): an engaged ~1,100-ship mixed
battle restored from an identical snapshot on both sides and benched 240
manual ticks with autoplay explicitly off. Its results:

* the candidate answered 77,646 capital line calls (spacing, tighten, facing)
  from the Rust module with zero fallbacks, and
* baseline and candidate produced bit-identical complete saved-state
  fingerprints in both phases (engaged sustained battle `70ba14a3…`,
  default-rules battle `582ae17b…`), reproduced identically when each side
  was run twice — which also confirms these scenarios are deterministic once
  autoplay is pinned off;
* and the legacy-route probe showed a VF-051-era save resuming with both
  doctrine counters at zero on the candidate — the legacy path provably never
  touches the kernels.

### Fifth pairing: the frontline and teamwork kernels against the doctrine-kernels build

The same paired harness ran a fifth time, the baseline served from a clean
`git archive` of `7868b98` (doctrine kernels in Rust, the frontline and
teamwork modules still pure JavaScript) against this tree (frontline and
teamwork kernels in Rust, default-on). Same swarm fixture, seed `79321`,
fixed 1/60 tick, five samples per side, alternating order, software
rendering, `Chrome/156.0.8078.48`
(`tools/perf_evidence/port4b-battle-paired.json`).

* **20 checks, 0 fails, 0 skips, no console or page errors; all ten samples
  again produced the identical complete saved-state fingerprint
  `3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26`** — the
  golden battle held for the fifth consecutive port.
* Simulation median 4.532 ms/tick baseline against 4.678 candidate (−3.2%),
  with the ranges overlapping (the fastest candidate sample, 4.512, is the
  slowest baseline sample's equal); render medians 5.336 against 5.346 and
  HUD medians 0.710 against 0.775. Recorded as noise on this host, as with
  the previous pairings.

That pairing, though, says "no regression", not "the kernels answered": the
swarm fixture pins every ship with `s.order`, and every frontline/teamwork
call site requires `!s.order`, so the golden battle leaves these kernels
idle — verified, both counters read zero through it. The engagement and
parity claim for the paths the golden fixture never touches is
`tools/probe_rust_frontline_battle.mjs`: the same fixed-seed swarm with the
orders stripped, so 460 ships must choose targets, lanes and support calls
through `Frontline`/`Teamwork` themselves, benched with autoplay pinned off
on both sides (`tools/perf_evidence/port4b-autonomous-probe.json`).

* **The candidate answered the autonomous battle from the Rust module:
  329,706 frontline and 63,234 teamwork kernel calls, zero fallbacks, zero
  arena growth**, with both bridges reporting `rust-wasm` throughout.
* **Baseline and candidate produced the identical complete saved-state
  fingerprint `1b3d947b6e41e7ba5726b1760f6797cbcf4c1abef0dc24c94481b6e61c8c91c0`**
  (434 ships, 50 wrecks, 664 rounds, finite physics on both sides), and a
  repeat run reproduced the same fingerprint and the same call counts —
  determinism once more confirmed with autoplay off.

### Sixth pairing: the combat kernels against the frontline-kernels build

The same paired harness ran a sixth time, the baseline served from a clean
`git archive` of `19dbbb1` (frontline and teamwork kernels in Rust, the
combat module still pure JavaScript — the served file was verified to carry
no `COMBAT_WASM` embed) against this tree (combat kernels in Rust,
default-on). Same swarm fixture, seed `79321`, fixed 1/60 tick, five samples
per side, alternating order, software rendering, `Chrome/156.0.8078.48`
(`tools/perf_evidence/port5-battle-paired.json`).

* **20 checks, 0 fails, 0 skips, no console or page errors; all ten samples
  again produced the identical complete saved-state fingerprint
  `3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26`** — the
  golden battle held for the sixth consecutive port.
* Simulation median 6.844 ms/tick baseline against 5.305 candidate, render
  medians 8.465 against 9.132 and HUD medians 0.895 against 0.925, with the
  per-sample ranges wholly overlapping (4.719–8.183 against 4.173–9.058 on
  simulation) and one 109 ms render outlier sitting in the *baseline*
  samples. On a host whose run-to-run spread is several percent this reads as
  noise in both directions, and no speed-up is claimed from it.

Unlike the frontline pairing, this battle engages its kernels by design: the
threat field and evasion steering run for every agile fighter pilot
regardless of orders (the call site suppresses them only on a `hold` order,
which the golden swarm never issues), so the golden fingerprint itself is
part of the engagement proof. `tools/probe_rust_combat_battle.mjs` makes that
explicit — it reads the kernel counters around the same fixed-seed battle and
asserts per-entry deltas: **34,326 field-scan and 3,609 evasion calls
answered from the Rust module over the 360-tick measured window, plus 12
bridge-redundancy searches from the shipyard staging earlier in the same
page load, zero fallbacks, zero arena growth, engine `rust-wasm`** — and the
engaged battle's complete saved state fingerprinted identically on both sides
(`tools/perf_evidence/port5-engaged-combat.json`). The probe's per-entry
counters exist because the gate's totals alone cannot show *which* paths a
live world drove; the gate now asserts they sum exactly to the total.

### Seventh pairing: the tick kernels against the frontline-kernels build

The paired harness ran a seventh time, the candidate this tree (tick kernels
in Rust on top of the combat kernels, default-on) against the same served
archive the sixth pairing used as its baseline — steering, V2, drive,
doctrine and frontline embeds present, **no `COMBAT WASM` and no `TICK WASM`
embed in the served files (both re-verified for this run)**. Same swarm
fixture, seed `79321`, fixed 1/60 tick, five samples per side, alternating
order, software rendering, `Chrome/156.0.8078.74`
(`tools/perf_evidence/port6-battle-paired.json`).

* **20 checks, 0 fails, 0 skips, no console or page errors; all ten samples
  again produced the identical complete saved-state fingerprint
  `3f134c6b37a3b3ac3a04b5439b2fafe036017fcfb35e3ad85e68236abb5a4b26`** — the
  golden battle held for the seventh consecutive port.
* Simulation medians 8.065 ms/tick baseline against 6.970 candidate, render
  medians 7.209 against 4.805 and HUD medians 0.980 against 0.870 — with the
  per-sample ranges overlapping (5.940–9.232 against 6.367–10.320 on
  simulation, one 10.3 ms *candidate* outlier) and the same host that showed
  several percent of run-to-run spread in both directions in every earlier
  pairing. No speed-up is claimed from it.

Because the baseline predates the combat port too, the chain across all seven
ports closes through the golden fingerprint: the sixth pairing showed the
combat-kernels build (the immediate predecessor of this tree) producing the
identical fingerprint at both positions, and this run shows the same
fingerprint with the tick kernels Rust-on-combat-Rust against it
JavaScript-on-JavaScript. Removing or adding either bridge changes nothing
observable about the battle.

`tools/probe_rust_tick_battle.mjs` proves the tick kernels actually answered
inside that battle rather than merely riding it: the golden battlefield
reaches **574,413 kernel calls in the measured window — 275,896 `tk_thrust_pre`
and 275,896 `tk_thrust_post` (every component ship flies the thruster path),
22,235 `tk_hulltrace`, 386 `tk_shield` — engine `rust-wasm`, zero fallbacks,
zero arena growth** (`tools/perf_evidence/port6-engaged-tick.json`). Two
entry points need their own windows because the golden battle cannot reach
them: the fixture places rocks only 6,500–17,500 px around star systems, so
after the golden state is hashed the probe injects 28 game-shaped rocks at
fixed positions across the corridor the fleets shoot through (no RNG
consumed, so both variants inject an identical field) and the next bench
answers **1,362 `tk_rocks` calls**; and the inertial tail runs only for ships
without a component state — the flight model old saves load under — so the
probe relaunches a stock battle through `__v2.start` with
`rules.thrusters = false`, where **323 ships answer 116,280 `tk_inertial`
calls** and that window's complete saved-state fingerprint
(`2f8ef73a5855ac8c2eb55f956dfb5f4ad41e12d302f9ea0a1eea5b3f7a31ee05`) is
itself identical candidate against baseline.

## Build and run

Prerequisites: Node.js 22+, Python 3 for the single-file builder, and Rust with
the WebAssembly target. On Windows `cargo` installs into
`%USERPROFILE%\.cargo\bin`, which a service shell may not carry on `PATH`.

```bash
rustup target add wasm32-unknown-unknown   # once
node tools/build_rust_wasm.mjs             # host tests, rebuild, verify, embed all seven
node tools/build_rust_wasm.mjs --check     # CI gate: exit 1 if any embed is stale
node tools/regress_rust_kernels.mjs        # steering/contact bit-exact parity gate
node tools/regress_rust_v2_kernels.mjs     # V2 bit-exact parity gate
node tools/regress_rust_drive_kernels.mjs  # component/drive bit-exact parity gate
node tools/regress_rust_doctrine_kernels.mjs  # pacing/capital bit-exact parity gate
node tools/regress_rust_frontline_kernels.mjs  # frontline/teamwork bit-exact parity gate
node tools/regress_rust_combat_kernels.mjs  # threat/evasion/redundancy bit-exact parity gate
node tools/regress_rust_tick_kernels.mjs   # rock/shield/hull/flight bit-exact parity gate (drives the shipped page)
node tools/perf_kernels.mjs --runs 5       # matched-throughput comparison
python tools/build_monolith.py             # regenerate the single-file build
python tools/build_monolith.py --manifest tools/build_manifest.json
npm --prefix tools run test:core           # everything, including all eight Rust steps
```

`tools/build_rust_wasm.mjs` is the only supported way to change the embedded
bytes. Never hand-edit between any pair of generated markers (`STEERING
WASM`, `V2 WASM`, `DRIVE WASM`, `PACING WASM`, `CAPITAL WASM`, `FRONTLINE
WASM`, `TEAMWORK WASM`, `COMBAT WASM` and `TICK WASM`): each
embed is a decimal byte list whose provenance line is what makes a stale
artifact detectable.

To build only the wasm modules directly:

```bash
cargo build --manifest-path rust/Cargo.toml -p vf-wasm \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_wasm.wasm
cargo build --manifest-path rust/Cargo.toml -p vf-wasm-v2 \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_v2_wasm.wasm
cargo build --manifest-path rust/Cargo.toml -p vf-wasm-drive \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_drive_wasm.wasm
cargo build --manifest-path rust/Cargo.toml -p vf-wasm-doctrine \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_doctrine_wasm.wasm
cargo build --manifest-path rust/Cargo.toml -p vf-wasm-frontline \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_frontline_wasm.wasm
cargo build --manifest-path rust/Cargo.toml -p vf-wasm-combat \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_combat_wasm.wasm
cargo build --manifest-path rust/Cargo.toml -p vf-wasm-tick \
  --target wasm32-unknown-unknown --release
# rust/target/wasm32-unknown-unknown/release/vf_kernels_tick_wasm.wasm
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
- [x] `modular/js/06-v2-core.js` numeric kernels — ported, shipped, gated:
      six-neighbour hull grouping (`components`), target leading
      (`interceptTime`), the fighter turn step (`fighterVelocity`) and the byte
      paths behind `bytesToBase64`, `base64ToBytes`, `encodeTyped` and
      `decodeTyped`. What cannot execute inside WebAssembly was not wrapped:
      `gridNear` (caller object arrays), `forkHull`/`writableMaterial`
      (object-sharing semantics), `readBounded`/`compressionWorker` (streams
      and a Worker) and `memoryOf` remain verbatim original JavaScript. The
      bridge routes to the kernel where one exists and falls back to the
      untouched reference bodies otherwise, reports itself through
      `VF2Core.kernels()` (engine, reason, call and fallback counters), and
      `VF2Core.setEngine('js')`, `?v2-kernel=js` or
      `VF_DISABLE_V2_KERNEL_WASM=1` force the reference for diagnosis
- [ ] `modular/js/05-save-codec.js` — ABI-only by decision: its binary and
      numeric paths already execute inside `vf-wasm-v2` (`encodeTyped`,
      `decodeTyped`, base64), and the golden-save gates remain its parity
      oracle. Its object-graph walking, JSON plumbing and locale-message code
      cannot execute bit-exactly inside WebAssembly, so it is documented here
      rather than falsely checked off.
- [x] `modular/js/10-component-core.js` numeric kernels — ported, shipped,
      gated: the part-health fold (`health`), the seventeen doctrine scalars
      (`outputs`), the mass/centre/polar sums (`massGeometry`), the actuator
      build with its ridge-regularised least-squares inverse (`propulsion`) and
      the bounded per-tick throttle allocation (`solvePropulsion`). The catalog,
      blueprint grammar, `compile`/`analyze`/presets and all presentation code
      stay JavaScript — the kernel receives only numeric facts the bridge packs
      from them, so expansion modules keep adding specs with no kernel copy to
      drift. The bridge reports itself through `VFComponents.kernels()` and
      `VFComponents.setEngine('js')`, `?drive-kernel=js` or
      `VF_DISABLE_DRIVE_KERNEL_WASM=1` force the reference for diagnosis.
- [x] doctrine kernels `12-battle-pacing.js` + `39-capital-tactics.js` —
      ported, shipped, gated: the heavy-hull pacing steering law
      (`angularControl`), the capital line range (`spacing`), the escort-aware
      station nudge (`tighten`) and the broadside bearing (`facing`) run in
      Rust by default, one shared artifact embedded in both modules so each
      loads its own instance. What stayed JavaScript is what cannot execute
      bit-exactly inside WebAssembly: the string/flag predicates and data
      tables (`definition`, `shotFactor`, `shotSpeed`, `cycle`, `eligible`,
      `guardian`, `adjustable` and `tighten`'s guard clauses) remain in the
      bridge, which hands the kernel only numeric facts and resolved bits.
      The bridges report themselves through `VFBattlePacing.kernels()` /
      `VFCapitalTactics.kernels()` and `setEngine('js')`,
      `?pacing-kernel=js` / `?capital-kernel=js` or
      `VF_DISABLE_PACING_KERNEL_WASM=1` / `VF_DISABLE_CAPITAL_KERNEL_WASM=1`
      force the reference for diagnosis.
- [x] frontline and teamwork kernels `15-frontline.js` + `17-fleet-teamwork.js`
      — ported, shipped, gated: the frontline navigation maths (approach lanes,
      patrol orbits, capture slots, the four doctrine wing-lane shapes, the
      engagement-fade approach, the broadside combat station, the contact
      weight, the deterministic assignment pick, and the bulk `select`/`plan`)
      and the fleet teamwork maths (the sensor-observed planning pass with its
      lane pressure, friendly sums, lane lists and three-part support tie
      rule, the breach/reserve lane weights, the support-or-attack decision and
      the lane-offset approach) run in Rust by default, one shared artifact
      embedded in both modules so each loads its own instance. What stayed
      JavaScript is what cannot execute bit-exactly inside WebAssembly: the
      profile and doctrine data tables, the string/flag predicates
      (`doctrine`, `profile`, `cell`, `wing`, `available`), the host-object
      validators (`validOrders`, `validPlans`), the identity-keyed
      `derived`/`weights` caches and the threat `targetWeight` — the bridges
      hand the kernel only numeric facts and resolved bits. The bridges report
      themselves through `VFFrontline.kernels()` / `VFTeamwork.kernels()` and
      `setEngine('js')`, `?frontline-kernel=js` / `?teamwork-kernel=js` or
      `VF_DISABLE_FRONTLINE_KERNEL_WASM=1` /
      `VF_DISABLE_TEAMWORK_KERNEL_WASM=1` force the reference for diagnosis.
- [x] warship-combat kernels in `modular/js/13-combat-refinement.js` —
      ported, shipped, gated: the closest-approach threat forecast
      (`ct_time`), the threat field's best-threat evaluation over packed
      candidate rows (`ct_scan`), the evasion turn's perpendicular vector and
      side rule (`ce_evade`) and the bridge-redundancy scanline search
      (`cr_scan`) run in Rust by default. What stayed JavaScript is what
      cannot execute bit-exactly inside WebAssembly: the identity-keyed
      `compactDefinition`/`definition` WeakMap caches and the `hullFactors`
      tables, the `ThreatField` Map-of-buckets with its serial dedup,
      per-rectangle query cache and counters, the guard skips (same team, own
      shot, `_gone`, `_intercepted` — resolved host-side, and skipped rounds
      are never packed), every pilot write `evade` performs, and
      `reinforceBlueprint`'s `C.analyze`/`C.size`/`C.normalize` callbacks —
      the bridge hands the kernel only numeric facts and resolved bits. The
      bridge reports itself through `VFCombatRefinement.kernels()` (engine,
      reason, call and fallback counters, per-entry accounting) and
      `setEngine('js')`, `?combat-kernel=js` or
      `VF_DISABLE_COMBAT_KERNEL_WASM=1` force the reference for diagnosis.
- [x] the tick core's numeric kernels in `modular/js/03-main.js` — ported,
      shipped, gated: the swept rock scan of `updateRounds` (`tk_rocks`), the
      elliptical shield test (`rayShield` → `tk_shield`), the wide voxel hull
      trace (`traceHullWide` → `tk_hulltrace`), the legacy-branch numerics of
      `integrateThrusters` (`tk_thrust_pre`/`tk_thrust_post`, with
      `Components.solvePropulsion` and `Pacing.angularControl` called
      unchanged in between) and the legacy inertial flight tail
      (`integrateInertial` → `tk_inertial`). What stayed JavaScript is what
      cannot execute bit-exactly inside WebAssembly: `Grid` and the
      `rg`/`sg`/`tactical` spatial indices (object buckets with their own
      insertion order), `moveSafe`'s live-collision resolution,
      `separateShips` (reads and writes live ship objects pairwise), the
      refined-flight torque controller (a presentation-module call), the AI
      and pilot layer, the round lifetime and impact state machine wrapped
      around the scans, and every field-write tail — the bridge hands the
      kernel only numbers, resolved bits and staged grids (the hull's signed
      `Int8Array` grid copies per call because a damaged hull mutates it
      mid-battle). The bridge reports itself through
      `vf().__test.tickKernels` (engine, reason, call and fallback counters,
      per-entry accounting) and `setEngine('js')` or `?tick-kernel=js` force
      the reference for diagnosis.
- [ ] renderer/presentation, UI, input, audio and the HTML/CSS shell stay
      JavaScript by design; the browser target is Rust → WebAssembly for the
      simulation, with the existing shell kept

Steps one, two and three of that order — the
`06-v2-core.js` numeric kernels, the `10-component-core.js` drive kernels, and
the doctrine kernels of `12-battle-pacing.js`, `39-capital-tactics.js`,
`15-frontline.js`, `17-fleet-teamwork.js` and `13-combat-refinement.js` — are
done, and the `03-main.js` tick core followed them: its per-tick numeric
kernels are the checked item above. What remains of the tick core is the
bridge and shell work that cannot move — the spatial indices, the
collision-resolution callbacks and the field-write tails — the same ABI-only
category the steering bridge sits in.
`05-save-codec.js` stays deliberately open as ABI-only, per its checklist note.

For each further kernel the recipe is the same one used here: copy the frozen
reference into the port notes, port it into `vf-kernels`, export it under the
same calling convention, extend the module's parity gate
(`regress_rust_kernels.mjs` for steering and contacts,
`regress_rust_v2_kernels.mjs` for the V2 module) with a value-for-value
comparison *before* claiming the port, rebuild the embed, then run the affected
browser suites.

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
