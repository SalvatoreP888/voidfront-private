# Voidfront — Changelog

## 2026-12-19 — MIT license

- Adopt the MIT License as the project license in root `LICENSE`
  (Copyright (c) 2026 Salvatore Pistorio), remove `LICENSE_DEFERRED.md`, and
  update README, third-party notices, security/release docs, status and
  `tools/package.json`.

## 2026-12-19 — living motion polish

- Add a Fleet Warfare motion layer over the cached sprite renderer: projectiles
  breathe and pulse with an additive nose glint, engine plumes flicker with a
  hot inner core, stars twinkle gently and occasional shooting stars cross the
  sky. All of it is draw-only, deterministic from the simulation clock, frozen
  when paused, disabled for reduced-motion, and can be switched off with
  `VFCinematicEngine.configure({motionFx:false})`.
- Add lighter UI motion: feed entries slide in, tips animate in, and buttons
  gain pressed/hover depth, all respecting reduced-motion.
- Extend `tools/regress_cinematic_engine.cjs` with deterministic motion-layer
  unit checks and explicitly disable the new layer in the archived-reference
  pixel parity tests so historical visual parity remains verifiable.

## 2026-12-19 — hardening, documentation truth and test unification

- Replace the hand-maintained CI step list with the shared test manifest
  runner (`tools/run_tests.mjs`), add single-step execution (`--step`), classify
  every regression suite (239 total: 225 wired, 14 explicit manual), and add a
  registry check so none can drift outside the manifest.
- Refresh README, VF status, alpha envelope, dependency/asset/evidence docs and
  repair dead documentation links; add `tools/check_docs.mjs` and documentation
  truth checks.
- Add build provenance checks: monolith CSP hashes cover every inlined module
  script, build coverage verifies every input is represented, and the engine
  toolchain asserts its exact version.
- Harden the browser and desktop surfaces: CSP meta policy on the modular page,
  reduced-motion styles, Electron permission handler, launcher input/output
  validation, and security-posture regression coverage.
- Fix engine, frame-packet, presentation, JavaScript and Grave Tide issues
  found in the audit. Frame packets reject unknown round fields while keeping
  the historical wire layout for known fields; additional legitimate round
  fields are preserved instead of being silently dropped.
- Pin the Rust toolchain (`rust-toolchain.toml`, locked cargo builds) and add
  contact-semantics tests for the physics kernels.
- Verified locally: core profile (90 steps) passes; targeted engine, frame,
  Rust, launcher, Electron, docs and build checks pass. Engine Canvas-handoff
  pixel checks fail identically on the unmodified baseline under Chrome 159
  software WebGPU, and an engine-oracle camera-zoom check is intermittently
  flaky; both are recorded as pre-existing environment/owner-triage items.

## VF-095 — Grand Armada performance

- Reuse numeric worker buffers for ship poses, shields, mounts and drive effects in large Fleet Warfare battles. Preserve both interpolation samples when delivering two ticks together.
- Resolve routed power once per ship status pass and reuse thruster limits within a maneuver. Empty terrain grids return immediately.
- Skip drawing the native Canvas sky behind the opaque cinema bars and the redundant full-screen fill beneath it. Ship and weapon effects retain their full drawing area.
- Add a repeatable 1,024-ship Observatory benchmark, pixel and save comparisons, and a reference-laptop qualification command. [Benchmark details](docs/PERFORMANCE_TARGETS.md#grand-armada)

## VF-094 — native headless host

- Run the actual game worker in native Node threads through the shipping RPC,
  decoder and transferable-buffer bridge. Add reproducible native battle tooling.
- Support workers without a document or OffscreenCanvas; preserve original
  browser branches and make the optional source provider startup-only.
- Verify paid 1,024-ship continuation in both transports, the full stock/player
  roster, ordered commands, inspection, rejected-load atomicity and disposal.
  Retain the independently reproduced inherited format-2 restore discrepancy.
- Test real browser workers without OffscreenCanvas in both distributions,
  including standalone offline. No CPU/FPS or reference-hardware gain is claimed.


## VF-093 — ordered spatial core extraction

- Move canonical Grid into a strict ES2022-only TypeScript module with two
  explicit live dependency objects; worker and hosted fallback share it.
- Prove complete class runtime AST identity and every other kernel byte unchanged.
  Preserve candidate order, ownership, cache invalidation, counters and all actors.
- Pass 9,232 ordered query comparisons and all 14 focused checks, including the
  full frozen roster and selected format-1/2 continuations. Keep local UI source,
  physics, gameplay rules and historical goldens unchanged.
- Isolate fixed-name evidence for every test profile. Retain the original report
  collision and regenerate variant reports with unchanged game inputs.
- Rebuild both distributions. This advances core extraction; no CPU/FPS gain or
  hardware qualification is claimed, and prior failed timing gates remain failed.


## VF-092 — optional prepared propulsion

- Add `?propulsion=prepared-v1`: share live per-jet limits within one synchronous
  maneuver's trial solves. Refresh before the next action; preserve all four
  solver passes, bisections, clamps, force application and resource accounting.
- Verify 1,800 exact isolated cases, all 26 factions / 226 stock designs plus
  players against the frozen engine, and nine worker/distribution checks.
- Reduce counted reactor-scale lookups 17,190→3,694 in the isolated fixture.
  Preserve both five-pair isolated comparisons and the initial CPU regression.
  The final isolated and paid 1,024-ship timing gates fail; keep the default
  unchanged and claim counted work reduction, with no qualified CPU/FPS gain.

## VF-091 — optional projectile presentation store

- Add `?transport=projectile-visual-v1`: ordered Float64 projectile, trajectory
  and specialist presentation data, with generation-safe reusable numeric arenas.
  Migrate rendering, interpolation, counts, drone focus and HUD off rich rounds.
- Preserve combat, saves and pinned physics; verify frozen stock/player futures,
  paid 1,024-ship continuation, pixels, worker/fallback and portable distributions.
  Retain initial failures and targeted fixes; historical goldens are unchanged.
- Reuse private Snapshot records: 2,880 identities become 27 in an isolated
  equal-packet fixture. Timing calibration still fails, so no CPU/FPS speedup
  or default promotion is claimed. Reference-hardware qualification remains open.
- Document source scopes, inherited Rust metadata failure and remaining engine
  gates in `docs/VF091_PROJECTILE_VISUALS.md`.

## VF-090 — private projectile-record experiments

- Preserve two unadopted prototypes, their exact codec/full-game/save/load/pool
  checks, profiles, five-pair comparisons and replay sources outside production.
- Record a pinned producer ownership contract and prespecified main/worker
  calibration protocol. Failed timing gates and all outliers remain visible.
- Keep all 125 production inputs/standalone unchanged. The next authorized slice
  migrates the projectile visual domain into ViewStore and removes its generic
  graph edges; no CPU/FPS gain or default promotion is claimed here.


## VF-089 — explicit 30/60 FPS reporting

- Report separate 30/60 Hz budgets for complete game callbacks and actual
  presented-frame feedback, with unchanged real-time simulation and native
  resolution requirements. Reject missing/invalid timing and truncated samples.
- Keep existing single-budget fields at 60 Hz; tighten `performancePass` to
  require game callback pacing as well as compositor feedback. Historical
  reports remain unchanged. No simulation, rendering or standalone byte changes.
- Pass three reporting checks and a native-canvas software integration run.
  Its slow simulation and frame pacing correctly fail both targets; no FPS
  qualification or speedup is claimed.


## VF-088 — optional separate asset channel

- Add `?transport=assets-v1`: an independent definition namespace and version-5
  presentation envelope. Unchanged definitions require no steady-frame traversal.
  Dynamic material, transforms, weapon state and committed events remain live.
- Preserve shared children across asset/hot graph boundaries, retire unused
  definitions after committed references end, and reset ownership on replacement.
- Keep the existing default, save rules, pinned physics and offline distribution.
  All 68 engine checks, selected/default frozen rosters and 20 lifecycle cycles
  per execution mode pass; zero MemLab retained clusters. Core retains only its
  inherited Rust metadata failure; all nine executable WASM sections stay exact.
- Record Astra's independent profile review and private unshipped prototypes.
  Failed timing calibration prevents a speedup/default-promotion claim. The next
  presented-frame goal is 30 FPS with 60 physical ticks/s at cinematic 30x.


## VF-087 — publication research

- Reject direct-link and immutable-reachability prototypes after exact codec
  checks and two five-pair combat comparisons. Preserve sources and raw evidence
  outside production; all runtime/standalone bytes remain verified VF-086.
- Audit actor reads across all 226 stock designs with identical instrumented
  pixels and unchanged authoritative saves. No field or actor coverage is cut.


## VF-086 — optional presentation programs

- Add bounded, generation-owned numeric writers and predeclared presentation
  objects behind `?transport=packed-v1&view=schema-v1`. CSP rejection retains
  the generic decoder; simulation, packet format and defaults remain unchanged.
- Compare complete decoded graphs, property order/descriptors, mixed numeric
  fields, material revisions, reset, cache growth, fallback and combat pixels.
- Record decoder identity/timing alongside real paid-combat paired comparisons.
- Pass 60 engine checks and frozen full-roster continuation on the optional path.
  Five paired 1,024-ship runs retain 1.665–1.955 MiB less main-thread heap; CPU
  calibration fails, so the experimental decoder remains disabled by default.

## VF-085 — rejected combat-packing experiment

- Retain a byte-exact Float64 indexing experiment outside the shipping graph.
  Both five-pair Chrome timing protocols fail calibration; no optimization is
  adopted and all production inputs/standalone bytes remain unchanged.

## VF-084 — inspection request ownership

- Bind cached inspector reports to their execution host, world and committed
  publication. Paused commands refresh details without advancing physical time.
- Give pending requests unique cleanup tokens so obsolete replies and errors
  cannot replace current details, block a reused ship ID or pause a new battle.
- Release cached reports and owner references on close, deactivation and world
  replacement. Add deferred-reply regressions and actual worker/fallback browser
  checks with a paused reactor SCRAM; combat and save rules remain unchanged.

## VF-083 — default publication ownership

- Reuse publication-owned containers and mount/sample pairs on the legacy worker
  path; duplicate mount owners keep distinct samples and world replacement
  releases the cache. `?publication=fresh` retains the preceding comparison path.
- Bound reusable legacy numeric buffers after a large registration or a smaller
  world, preserving active wire bytes and authoritative array ownership. Report
  container/buffer policies and record churn in benchmark metadata.
- Add full-graph, pixel and growth/shrink coverage. Reject a slower field-value
  cache after five browser pairs; it is absent from the shipping graph.

## VF-082 — JavaScript runtime provenance

- Record Chromium product/revision/V8/protocol separately from the Node controller
  V8 in paired, presented-frame and publication reports; validate metadata and
  dispose its CDP session before timing.
- Retain a rejected Node canonical-backend experiment. Exact frozen-state and
  sampled runtime-math comparisons expose one-ULP trig differences across V8
  versions. No arithmetic shim, solver/game change or tolerance relaxation.

## VF-081 — strict numeric subsystem boundaries

- Extracted the existing Rapier integration, layered damage, fleet planner and
  expansion tuning/refits into strict TypeScript modules with explicit data and
  host ports. Complete runtime-expression and dependency comparisons preserve
  arithmetic, solver calls, collider/contact order, RNG behavior and save rules.
- Built six compatibility entries through one pinned graph with aligned source
  maps and the existing offline worker/standalone path. Browser/CommonJS owners
  and the portable tuning factory remain verified; Rapier stays at 0.21.0.
- This is an architecture/parity milestone. It adds no mechanics, tuning change,
  measured speedup, new default transport or hardware qualification claim.

## VF-080 — snapshot scratch allocation

- Reused residual key layouts while the fixed projectile schema remains active;
  compacted freshly owned generic key lists in place. No transport version,
  packet contents, gameplay, source values or default backend is changed.
- Added a byte-exact 1,282-frame differential against VF-079, including schema
  changes, getter read order, cycles, material, buffer recycling and generation
  reset. The fixed synthetic window eliminates 56,560 filter calls.

## VF-079 — strict connected-room simulation module

- Moved power, ammunition, connectivity, service refits and drive allocation into
  a shared strict TypeScript module with explicit host/design/state ports and a
  separate ES2022-only typecheck. Runtime-expression comparison preserves the
  preceding implementation's arithmetic, getters, stores and iteration order.
- One pinned esbuild graph now emits both script entries. Browser/worker and
  CommonJS adapters preserve their existing API ownership and descriptors;
  source maps and type-only dependencies are included in build provenance.
- This is an architecture migration with no new gameplay or performance claim.

## VF-078 — packed projectile presentation channel

- Added an opt-in `packed-v1` channel that copies every committed projectile
  trajectory point into reusable Float64 arrays, avoiding per-point graph records.
  Physics, damage, ammunition, RNG, sample counts and interpolation arithmetic
  are unchanged. The default transport remains legacy.
- Presentation now owns its terminal interpolation cache and supports frozen
  published terminal rows without adding fields to them.
- Added trajectory, lifetime, channel equivalence and offline execution coverage.

## 2026-11-13 — Numeric publication lanes (VF-077)

- Add experimental protocol-4 Float64 record deltas selected by `lanes-v1`.
  Share numeric layouts across records and transfer only changed slots and
  explicit deletions, without retaining one decoder binding per numeric field.
- Preserve reference identity, optional fields, type transitions, sparse hull
  updates and generation replacement. Keep the fixed numerical kernel, save
  formats, solver, gameplay and default legacy transport unchanged.
- Verify the historical packet contracts and differential decoded views, plus
  live worker saves and complete rendered images before performance comparison.
- Remove unused collection allocations in the default legacy publisher. Keep
  its wire bytes identical to the preceding source across 1,000 churn snapshots
  and reset, with an eager-storage control selectable for paired measurements.
- Avoid empty layouts and redundant scalar caches in numeric lanes; share empty
  edge/binding storage until a record needs it. Record catch-up publication
  separately from steady publication in the new declared benchmark method.

## 2026-11-13 — Retained publication investigation (VF-076)

- Reproduce and fix inactive weapon slots disappearing from packet updates.
  Compile mount programs from every installed weapon slot, including empty
  slots; revoke programs when layout assumptions no longer hold.
- Add an opt-in `retained-v1` transport with ordered mutable-record scanning,
  cached references, fixed projectile fields and reusable publication containers.
  Retire detached immutable cycles as well as ordinary actor graphs.
- Keep full captures, selected inspection and committed command barriers on
  their existing authority interfaces. Preserve the numerical kernel byte for
  byte, Rapier 0.21.0 and all historical goldens.
- Add differential lifetime/generation tests, publication CPU profiling and
  explicit transport identity checks in frozen-oracle comparisons. Keep the
  legacy production default while correctness and performance gates are open.
- Remove retired optional world fields from published snapshots after load or
  deletion. Verify current-world ownership across legacy, packet and retained
  transports without changing authoritative state.
- Retain failed comparisons and CPU drift measurements. The initial five-pair
  experiment did not establish a speedup; no hardware qualification is claimed.

## 2026-11-12 — Engine transport continuation (VF-075)

- Replace the worker's JavaScript orchestration with strict TypeScript and an
  explicit authority adapter. Preserve the numerical kernel byte for byte.
  Keep worker and MessageChannel fallback on the same bundled dependency graph.
- Give cores exclusive host ownership and terminal disposal. Release exported
  world closures, snapshot storage and closed fallback handles on shutdown.
- Move request ownership into a strict TypeScript RPC client. Corrupt snapshot
  replies reject every pending request, including the request being decoded;
  close and send failures release their timers and listeners.
- Terminate the owned worker or fallback core after a fatal channel/decode
  failure, rather than leaving an unreachable simulation running behind a
  paused view. Verify failure shutdown and idempotent release for both hosts.
- Add explicit committed-tick queries and lightweight command barriers shared
  by worker and main-thread execution, without publishing a full world.
- Correct equipment-health and nested-failure revision publication. Bound
  refresh traversal and retain unchanged shared assets across fresh containers.
- Correct in-place damage and repair publication in the default legacy
  transport, including health arrays shared by an immutable owner.
- Add a separately selectable `projection-v1` presentation contract derived
  from renderer/UI readers. Keep full saves and detailed inspection authoritative.
  Preserve the legacy default pending complete correctness and performance gates.
- Add real MessageChannel failure checks, projection/revision coverage and
  balanced benchmark ordering. Research sources and measurements accompany the
  continuation; no hardware frame-rate qualification is claimed.
- Add an opt-in `numeric-v1` transport experiment with retained Float64 scalar
  caches. Keep its six paired comparisons and identical saved futures; median
  improvements do not establish an overall performance win. Remove the
  inconclusive retained-grid experiment from the shipping dependency graph.
- Separate published-frame stalls from acknowledged worker progress in live
  benchmarks. Retain both clocks and classify stalls without hiding them.
- Verify all 26 engine suites, frozen full-roster/custom-design continuations,
  archived formats, offline distributions and two 20-cycle lifecycle runs.
  Complete separate 922-second and 901-second 2,048-ship windows; retain their
  failed progress/frame budgets. Reject final timing comparisons whose CPU
  calibration and identical-build controls exceed tolerance. Publish the
  verification package and remaining limits without a speedup/60-FPS claim.
- Distinguish the 1080p window from its HUD-sized battle canvas. Add full
  1920×1080 canvas/bounds checks, a headed collection option, streamed traces
  and trace failure-cleanup tests. Preserve the failed headless fullscreen
  setup and complete separate native-canvas opening/damaged/trace diagnostics;
  their simulation and frame budgets still fail.

## 2026-11-12 — Engine headroom foundations (VF-074)

- Promote the authoritative kernel and shared worker/fallback runtime into
  maintained modules with strict TypeScript contracts, pinned esbuild builds,
  source maps, dependency catalogues and reproducible source manifests.
- Add reusable Float64 presentation packets, retained asset revisions,
  cold selected-ship inspection and explicit world/worker disposal. Keep this
  transport selectable with `?transport=packet-v3` while performance gates
  remain open; the established transport stays the default.
- Reuse routed-power network records, ordered store queries, physics integration
  scratch records and graphics state without changing combat arithmetic or the
  pinned Rapier solver. Construct fresh worker worlds without first duplicating
  their complete fleet on the renderer.
- Repair the inherited rejection of valid Fleet Warfare long-reload specialized
  weapon saves; preserve the actual cooldown and archived rule validation.
- Add independent frozen-oracle continuation, transport/storage regressions,
  lifecycle heap analysis, trace provenance, scaling/fixture benchmarks and a
  full-scene Pixi 8.23.0 experiment. Pixi is excluded from the shipping bundle.
- See [engineering and verification](docs/VF074_ENGINE_HEADROOM.md) for measured
  limits. This release makes no 1,024-ship/60-FPS hardware qualification claim.

## 2026-11-12 — Battle setup and live turrets

- Fix Custom battle rejecting Fleet Warfare settings when starting a battle
  or saving a reusable setup. Preserve the effects version for each rules
  format and identify the expansion correctly in the header.
- Remove fixed gun barrels from cached expansion exteriors. Live mounts now
  supply the visible barrels, aiming and recoil over stationary mounting wells.
  Preserve archived artwork and authoritative simulation behavior.
- Add actual desktop/mobile launch, preset, legacy-rule and worker turret
  regression coverage. See [verification](docs/VF073_BATTLE_FIXES.md).

## 2026-11-12 — Fleet Warfare expansion

- Rebased the expansion to naval mission time after the 30× playback request.
  One model second represents 30 mission seconds: 1× unfolds slowly and 30× is
  the normal cinematic pace. The mission clock, speed meter, interpolation,
  worker and fallback use the same conversion; fixed physics steps remain
  unchanged. Performance gates still require 60 physical ticks per wall second.

- Reworked ship weight after live preview feedback: bounded physical linear and
  angular acceleration, thrust allocation that yields translation while banking,
  stable committed firing stations, fast momentum-carrying fighter wings, and
  coordinated capital salvos with real reload pauses and concentrated, paid
  battery output. Point defense and special continuous weapons keep their own
  cycles. Defensive guns retain their caliber output instead of inheriting
  main-battery class damage. Shipyard shows the same salvo policy.
- Separated projectile caliber mass from damage, retaining momentum conservation
  and barrel recoil without exaggerated hull kickback. Power-isolated bridges
  cannot command a separately powered battery. First contact now includes two
  battleships and launches at cinematic 30×.

- Extracted the canonical simulation behind explicit headless host interfaces.
  Fresh battles run in a Blob worker with ordered commands, acknowledged save
  barriers, asynchronous test stepping and recycled transferable snapshots.
  The portable standalone embeds worker dependencies and WASM; a main-thread
  host supplies the same engine when workers are unavailable.
- Added ordered armor/material traversal, finite penetration, spall, blast and
  chemical budgets, obstructed internal failures and progressive equipment
  output. Removed material intercepts no further hits in the same tick.
- Commit connectivity once per damaged body per tick. Sections retain mass,
  center, inertia, motion, ammunition, battery energy and active hazards.
  Connected dead hulls remain connected physical wrecks.
- Added observed-contact fleet planning every 12 ticks, stable formation slots,
  escorts, artillery standoff, flanks, committed targets and damage-aware
  withdrawal. Team stances are optional; manual orders retain precedence.
- Centralized expansion tuning and refitted stock layouts with separated backup
  systems, retaining faction silhouettes and player construction. Shipyard
  ratings and combat use the same policy.
- Added restrained material contacts, failure cues, improved director holds,
  fleet decisions in Systems, and Auto presentation quality. Smooth projectiles,
  recoil, reduced effects and audio budgets remain supported.
- Rules format 3 uses `fleet-warfare-v1`; schema 3 retains the solver snapshot.
  Archived rules formats 1 and 2 keep their original behavior and goldens.
- Keep live equipment output consistent with finite battery stores and reactor
  intervention. Saved withdrawal, exotic contact events and staged hull failures
  continue exactly; paired control darts reject anchors whose material is gone.
- Complete 904 paid mirrored calibration trials and retain the pacing outliers.
  Preserve the original 213-step release report, exact predecessor failure
  comparisons, and explicit passing supplements for the versioned render
  fixture. No historical expectations are repinned.
- Complete two actual 15-minute 2,048-ship stability runs with finite sampled
  motion and no reported errors. Preserve their slow physical progress and
  frame stalls as failures of the performance goal, separately from stability.
- Reference-laptop 1,024-ship real-time 60 FPS qualification remains pending;
  completed cloud fresh and damaged-fleet measurements fail the required
  frame and simulation budgets. See [verification and limits](docs/FLEET_WARFARE_VERIFICATION.md).

## 2026-11-10 — Clean Combat: firing, impacts and progressive damage

- Added shared weapon profiles, paid rapid bursts, staggered native batteries,
  rail preparation, blended rapid recoil and aligned moving muzzles. Pending cycles preserve
  actual resource spending, cancellation and exact portable-save continuation.
- Unified presentation timing for projectile flight, swept contact/terminal
  traces, turret angles, recoil and beam fades. Refined projectile silhouettes,
  contact light, scorch, cooling breach edges and material debris slivers.
- Reuse damaged hull canvases and repaint changed regions. Existing visual and
  audio budgets remain independent of the full physical fleet.
- New warships receive 1.5× hull endurance and 720-round finite magazines;
  fighters/bombers and shield/energy capacities retain their previous values.
  Finishing calibration duels have a 1.484× median first-loss time. Existing
  cruiser stalemates are documented separately.
- Rules format 2 versions the new behavior without changing save schema 3.
  Rules format 1 archives retain their original simulation and presentation.
  See [implementation, measurements and verification](docs/CLEAN_COMBAT.md).

## 2026-11-09 — Living Fleets: physical ships, working interiors and systems

- New `rigid-v2` battles use vendored Rapier2D 0.21.0 at the existing fixed
  timestep: actual hull geometry, continuous contacts, mass/center/inertia,
  mounted powered thrust, assisted braking, localized hard-impact damage,
  launch-relative recoil and rotating wrecks.
- Added `routed-v1` power, finite local energy and magazine access through
  surviving floor routes. Cuts can isolate equipment; local batteries drain
  and repaired routes reconnect. All 226 stock designs receive actual service
  passages without adding occupied cells. User construction stays as built.
- Added original close-view rooms, doors, equipment, powered lights, sampled
  crew, rotating/recoiling/charging turrets and automatic interior/exterior
  LOD. The named Systems inspector issues real component/category aim orders.
  Shipyard previews rooms, routes and mass/thrust.
- Grand armada deploys 1,024 ships. Cached distant hulls, compiled service
  indices, fewer solver synchronizations and batched Canvas projectiles reduce
  measured hot-path cost without removing physical actors or ordnance.
- Forward-incompatible schema 3 saves the exact solver and per-part resources;
  malformed worlds/resources/orders reject atomically. Schema 1/2 archives
  stay on legacy physics. Historical golden expectations remain untouched.
- Core, modular/standalone journeys, exact full-state continuation, legacy and
  optimization comparisons, and actual firing 1,024/2,048-ship stress fixtures
  accompany the update. Software measurements do not qualify hardware frame
  rates; see [evidence and limits](docs/LIVING_FLEETS.md).

## 2026-11-09 — Cinematic Update: ships, weapons, animation and audio

- Rebuilt exterior presentation with continuous armor, faction-specific
  construction, weapon housings, nozzles and damage wear. Artwork is clipped
  to actual surviving physical cells; systems/cutaway remains available.
- Added cached kinetic, rail, rocket, plasma, lens-disc and crystal projectile
  artwork, plus staged ignition/shock/embers/smoke, local shield impacts, hull
  spall and mounted-thruster plumes. A bounded sprite cache and a direct
  GPUCanvas2D quad path replace repeated common-projectile trail construction.
  Canvas fallback uses the same artwork. Specialist weapons keep their paths.
- Added original layered combat sound, stereo positioning, compression and
  bounded audio resources. Explicit launch audio/cinema choices and a cinema
  sound control accompany a director that alternates engagement context and
  closer firing/damage shots. Cached deep-space scenery adds parallax.
- Actual encounter completion now offers outcome/survivor/loss information,
  the final battle image, aftermath inspection and same-seed replay.
- The cinematic gate covers physical masks, full-save/RNG preservation,
  paused-pixel stability, sprite reuse, real audio output and completion/replay.
  It joins the observatory journey in smoke and standalone compatibility.
  The paired 720-tick full-save comparison is identical. The existing projectile
  golden mismatch reproduces identically on the prior build; its expectation
  remains unchanged. See [verification and limits](docs/CINEMATIC_UPDATE.md).

## 2026-11-09 — The fleet observatory and authored encounters

- Modern UI uses a consistent charcoal, warm-white and amber instrument theme
  across the battle, archive, custom setup and engineering tools. The overview
  now leads with staging and viewing; detailed theater records are disclosed
  separately.
- Stage a battle opens the Encounter Archive, with actual component-ship
  previews and three repeatable open-space scenes: First contact (48 ships),
  Against the swarm (31), and Scrap & steel (39). Each uses the existing
  validated scene API, finite starting fleets, and an explicit replace-battle
  action. Browsing/cancelling preserves the current fight and its pause state.
- Encounters launch into the director with the side panel collapsed. Close-up
  and Fleet view choose the director's framing; ship inspection restores the
  original fleet panel. Warp cinematics and simulation rules retain their
  existing paths.
- The new observatory journey covers real scene deployment, seeds, modal
  input/pause behavior, camera framing, inspection and tool access, responsive
  layouts and disposal. It runs in smoke and standalone compatibility profiles.
  The monolith and build manifest are regenerated from the modular sources.

## 2026-10-31 — The hull-trace kernel's slow bridge was fixable, and it is fixed (0.648× → 0.897×)

- The tick port's one slow kernel with a real fixable cause was `traceHullWide`:
  the shipped bridge staged the hull's signed `Int8Array` grid into the wasm
  arena with an element-by-element JavaScript loop, and that loop — not the
  Rust kernel — was most of the original 0.648×. The loop is now a single
  typed-array `set` block copy of the same bytes (`g.set(top.subarray(0,cells),
  …)`), which cannot change what the kernel sees. Re-measured with the same
  methodology (same page, engine switch, fastest of 15 per run, median of 5
  runs): `traceHullWide` 520 ns JavaScript vs 580 ns Rust, **0.897×**; the
  other four families re-measured to the same conclusion — `thrustNumbers`
  **1.000×**, `inertialNumbers` **0.976×**, `rockBest` **0.425×**,
  `rayShield` **0.530×** (`tools/perf_evidence/port6-kernel-throughput.json`).
- A bigger idea was investigated and **rejected**: keeping a resident copy of
  each ship's grid in the arena and re-staging only after damage. The game's
  damage carve mutates `v.top` in place at write sites that set only `v.dirty`,
  while `v.version` is bumped on the rebuild path but not by every writer — and
  `v.version` is already consumed by the topo-cache, the contact proxy, the
  deck-exterior cache and the exotic-arcane path cache, so it cannot be
  overloaded for arena invalidation. A bit-exact port does not trade a real
  staleness risk for ~100 ns per call; the reasoning is recorded in the comment
  above `traceHullWide` in `modular/js/03-main.js`.
- Everything re-proved on the fixed bridge before it was kept: the parity gate
  is green (220 hull-trace comparisons, 1,548 kernel calls, 0 fallbacks, 0
  arena growth), the engaged golden-battle probe re-ran bit-identical (golden
  fingerprint `3f134c6b…5a4b26`, 574,413 kernel calls including 22,235 hull
  traces, 0 fallbacks, `tools/perf_evidence/port6-engaged-tick.json`), the
  monolith rebuilt to `--check` (`9c763999…`), and the full core suite passed
  (`core: passed`).
- `rockBest` and `rayShield` stay as they were, honestly: they are a handful of
  arithmetic operations per call and pay the pure JS↔wasm boundary tax that
  this migration's earlier sections already document. Batching their call
  structure would change the tick's execution shape, which a parity port does
  not do for tens of nanoseconds at battle call rates.

## 2026-10-30 — The tick core's numbers are Rust now too (rock scan, shield ellipse, hull trace, flight integration)

- A seventh Rust `cdylib` (`rust/crates/vf-wasm-tick` over a new `tick` module
  in `vf-kernels`) now answers the numeric kernels of the tick core itself,
  `modular/js/03-main.js`: the rock-family scan of the `updateRounds` sweep
  over packed candidate rows in the host's traversal order (`tk_rocks`), the
  elliptical shield test `rayShield` with its four-bank arc, ward and emitter
  gates (`tk_shield`), the wide voxel hull trace `traceHullWide` with its slab
  entry/exit, small-grid and row-walk passes and both facing-check variants
  (`tk_hulltrace`), the legacy-branch numerics of `integrateThrusters` split
  into a drive-input pre-pass and a force-integration post-pass around the
  untouched `Components.solvePropulsion` and `Pacing.angularControl`
  (`tk_thrust_pre`/`tk_thrust_post`), and the legacy inertial flight tail
  (`tk_inertial`). The 10,313-byte artifact is embedded between new
  `BEGIN/END GENERATED TICK WASM` markers and is the default engine there;
  this port adds `Math.exp` to the shared arithmetic-rules seam (`vf.exactExp`)
  because the engine spin damping reads it. What cannot execute bit-exactly
  inside WebAssembly stays JavaScript: `Grid` and the `rg`/`sg`/`tactical`
  spatial indices, `moveSafe`'s live-collision resolution, `separateShips`,
  the refined-flight torque controller (a presentation-module call), the AI
  and pilot layer, the round lifetime and impact state machine wrapped around
  the scans, and every field-write tail — the bridge hands the kernel only
  numbers, resolved bits and staged grids, and the hull's signed voxel grid
  copies per call because a damaged hull mutates it mid-battle.
  `vf().__test.tickKernels` reports engine, reason, per-entry counters and
  fallbacks, and `setEngine('js')` or `?tick-kernel=js` force the reference
  for diagnosis.
- Parity is bit-exact and gated by `node tools/regress_rust_tick_kernels.mjs`,
  wired into `test:core` and CI as `rust-tick-kernels`. Unlike the earlier
  kernel gates this one drives the shipped page (the tick core is a browser
  module): 260 rock scans over hand-built candidate lists and the live
  rocks/statics arrays (station-site guard, `1.000001` sentinel, first-wins
  ties), 264 shield sweeps including ancient ward ships and the NaN-bank
  corner where the reference itself throws (the abort path is pinned by host
  tests instead), 220 hull traces over synthetic signed grids and freshly
  spawned real hull grids with declined grids staying on the reference, 156
  thrust integrations on real fixture ships across both facing checks and the
  pacing-control branch, and 196 inertial tails — with `tickCalls > 1000`,
  `fallbacks === 0`, zero arena growth, per-entry counters summing exactly to
  the total with all six entries nonzero, and a second page booted with
  `?tick-kernel=js` answering identical values. `cargo test` is up to 49
  tests, including ten `tick_semantics` transcriptions of the JavaScript
  references statement for statement.
- Engaged proof: `tools/probe_rust_tick_battle.mjs` reads the counters around
  the golden swarm battle — **574,413 kernel calls in the measured window
  (275,896 thrust pre and 275,896 thrust post, 22,235 hull traces, 386 shield
  tests), zero fallbacks, zero arena growth** — and drives the two entry
  points the golden battlefield cannot reach through their own windows: 28
  fixed-position rocks injected across the firing corridor answer 1,362 rock
  scans, and a stock battle relaunched with `rules.thrusters = false` (the
  flight model old saves load under) has 323 ships answering 116,280 inertial
  calls with its own saved-state fingerprint identical on both sides
  (`tools/perf_evidence/port6-engaged-tick.json`).
- Measured per call (same page, engine switch, fastest of 15 per run, median
  of 5 runs, `tools/perf_evidence/port6-kernel-throughput.json`):
  `thrustNumbers` is at parity (**1.000×**) and `inertialNumbers` at
  **0.978×** — both include the identical drive solve, which cancels out —
  while the three scan-class kernels pay the scalar boundary and the per-call
  staging: `rockBest` **0.423×**, `rayShield` **0.528×**, `traceHullWide`
  **0.648×**, the same lesson the V2 `components`, frontline `select` and
  combat `evade` sections already record. The page's `performance.now()`
  ticks at ~100 µs, so the timing batches span several milliseconds
  (20,000–50,000 calls) instead of hundreds.
- The seventh paired whole-battle run (the same clean `19dbbb1` archive as the
  sixth pairing's baseline, verified for this run to carry neither the
  `COMBAT` nor the `TICK` embed; five samples per side, 20 checks, 0 fails):
  the golden saved-state fingerprint `3f134c6b…5a4b26` held in all ten samples
  for the seventh consecutive port, and simulation, render and HUD medians
  sit inside each other's ranges with no speed-up claimed
  (`tools/perf_evidence/port6-battle-paired.json`). Because that baseline
  predates the combat port and the sixth pairing pinned the combat build to
  the same fingerprint, the parity chain across all seven ports closes.
- Real catches during the port: `tools/regress_movement_perf.cjs` evals the
  actual `integrateThrusters` from source in a sandbox, and the new
  readiness-predicate call failed there — fixed by extracting the real
  `tickEngineReady` into the sandbox with the bridge's pre-load state stubbed
  exactly as the page has it before `instantiate()`; the golden battle turns
  out never to cross a rock (the fixture places rocks only 6,500–17,500 px
  around star systems) and every v3 fleet ship flies the thruster path, which
  is why the engaged probe carries its dedicated rock and legacy-flight
  windows rather than claiming reachability from the golden run alone; and a
  first throughput sweep timed four of five families at exactly zero until
  the batches were sized against the page timer's ~100 µs granularity.

## 2026-10-30 — Fighters dodge and capitals double-bridge on Rust now too (threat field, evasion, bridge redundancy)

- A sixth Rust `cdylib` (`rust/crates/vf-wasm-combat` over a new `combat`
  module in `vf-kernels`) now answers the numeric kernels of
  `13-combat-refinement.js`: the closest-approach threat forecast of a shot
  (`ct_time`), the threat field's best-threat evaluation over packed candidate
  rows in the host's traversal order (`ct_scan`), the evasion turn's
  perpendicular vector and committed/offset/drift/parity side rule
  (`ce_evade`), and the bridge-redundancy scanline search that relocates a
  second bridge through the cheapest four-structural-cell window (`cr_scan`).
  The 2,669-byte artifact — importing only the host's own `Math.hypot` and the
  trap — is embedded between new `BEGIN/END GENERATED COMBAT WASM` markers and
  is the default engine there. What cannot execute bit-exactly inside
  WebAssembly stays JavaScript: the identity-keyed definition WeakMap caches
  and `hullFactors` tables, the `ThreatField` Map-of-buckets with its serial
  dedup, per-rectangle query cache and counters, the guard skips (same team,
  own shot, `_gone`, `_intercepted` — resolved host-side, and skipped rounds
  are never packed into the scan), every pilot write `evade` performs, and
  `reinforceBlueprint`'s `C.analyze`/`C.size`/`C.normalize` callbacks.
  Reference quirks are mirrored, not "fixed": JavaScript's coercion chain for
  lifetimes, pads and damage/HP ratios, `Math.hypot(p.vx,p.vy)||1`, the exact
  `-Math.sign(offset)` → drift → `s.id%2` side cascade, and zero-bridge hulls
  where `Math.min(...[])` is Infinity so the separation test skips nothing.
  `VFCombatRefinement.kernels()` now also reports per-entry counters
  (`time`/`scan`/`evade`/`reinforce`) alongside the totals.
- Parity is bit-exact (`Object.is` triples, winning projectile by object
  identity, every field counter snapshotted after every query, the full pilot
  mutation trail, blueprint decline-by-identity vs normalized part list) and
  gated by `node tools/regress_rust_combat_kernels.mjs`, wired into
  `test:core` and CI as `rust-combat-kernels`: 2,414 threat-time, 1,431
  nearest-threat, 1,508 evade and 198 redundancy comparisons over 261 threat
  fields in both traversal representations (sparse and dense with cache hits,
  rectangle misses and rebuild invalidation) — with `calls > 2500`,
  `fallbacks === 0`, zero arena growth, and per-entry counters that must sum
  to the total with all four entry points nonzero. `cargo test` is up to 39
  tests, including six that transcribe the JavaScript references statement for
  statement.
- The gates caught three real defects during porting: a first scan bridge that
  packed guarded rounds the reference never evaluates (the two pure oracles
  caught the wrong best threat first — guard resolution now stays host-side),
  a fuzz that could hand the reference's swept-lane walk a non-finite endpoint
  and hang both engines identically (the generator now keeps field inputs in
  the finite live-game range), and a pairing-harness transport fast-fail on
  this host while diffing the multi-megabyte saved state as an object graph —
  the state now crosses the debug protocol as one key-normalized JSON string
  with the pinned fingerprint compared before any recursive diff.
- Measured per call (same process, engine switch, fastest of 15 per run,
  median of 5 runs, `tools/perf_evidence/port5-kernel-throughput.json`):
  `reinforceBlueprint` — the one path with enough arithmetic per call —
  is **1.212×** faster in Rust, `threatTime` sits at parity (**1.081×**),
  while `evade` (**0.708×**) and the cold-cache `ThreatField.nearest` batch
  (**0.565×**) pay the scalar boundary and the bridge's packing loop; across
  four independent processes `evade` was consistently slower (0.45–0.78×) and
  `reinforceBlueprint` consistently faster (1.12–2.96×). The field scan is
  measured in the battle rhythm (one rebuild plus sixty queries per batch).
- The sixth paired whole-battle run (clean `19dbbb1` baseline, five samples
  per side, 20 checks, 0 fails): the golden saved-state fingerprint
  `3f134c6b…5a4b26` held in all ten samples for the sixth consecutive port,
  simulation and render medians inside each other's ranges with no speed-up
  claimed (`tools/perf_evidence/port5-battle-paired.json`). Unlike the
  doctrine paths, these kernels engage in that battle by design — the threat
  field and evasion run for every agile fighter pilot regardless of orders —
  and `tools/probe_rust_combat_battle.mjs` makes the engagement explicit:
  **34,326 field-scan and 3,609 evasion calls answered from the Rust module
  over the 360-tick window plus 12 bridge-redundancy searches from shipyard
  staging, zero fallbacks, zero arena growth**, with the engaged battle's
  complete saved state fingerprinted identically on both sides
  (`tools/perf_evidence/port5-engaged-combat.json`).

## 2026-10-29 — Fleets navigate and fight on Rust now too (frontline navigation, fleet teamwork)

- A fifth Rust `cdylib` (`rust/crates/vf-wasm-frontline` over a new `frontline`
  module in `vf-kernels`) now answers the numeric kernels of
  `15-frontline.js` and `17-fleet-teamwork.js`: the frontline approach lanes,
  patrol orbits and capture slots, the four doctrine wing-lane shapes with
  the engagement-fade approach and broadside combat station, the contact
  weight and assignment pick, the bulk `select`/`plan` contact passes, and
  on the teamwork side the sensor-observed planning pass with its lane
  pressure, friendly sums, lane lists and three-part support tie rule, the
  breach/reserve lane weights, the support-or-attack decision and the
  lane-offset approach. The 16,841-byte artifact — importing only the host's
  own `hypot`/`sin`/`cos` and trap — is embedded twice, between new
  `BEGIN/END GENERATED FRONTLINE WASM` markers in the frontline module and
  `BEGIN/END GENERATED TEAMWORK WASM` markers in the teamwork module, each
  loading its own standalone instance; it is the default engine there too.
  What cannot execute bit-exactly inside WebAssembly stays JavaScript: the
  profile and doctrine data tables, the string/flag predicates (`doctrine`,
  `profile`, `cell`, `wing`, `available`), the validators, the identity-keyed
  `derived`/`weights` caches and the threat `targetWeight`; the bridges hand
  the kernel only numeric facts and resolved bits, and every contract breach
  replays the untouched reference without counting as a kernel fallback.
  Reference quirks are mirrored, not "fixed": `Math.hypot(dx,dy)||1`,
  the `(pressure[i±1]||0)` NaN-to-zero neighbour sums, JS truthiness on
  `id%2`/`s.team`/`focus`, `s.d?.mass||72` versus `structure??1`, and the
  exact `-0` rule of `Math.round`.
- Parity is bit-exact (`Object.is`, object identity, key-ordered
  NaN-and-negative-zero-tagged serialization for the plan/decision objects)
  and gated by `node tools/regress_rust_frontline_kernels.mjs`, wired into
  `test:core` and CI as `rust-frontline-kernels`: 3,415 advance, 3,412 patrol,
  3,404 capture, 3,400 approach, 3,400 combat-position, 6,800 contact-weight,
  3,400 assignment, 765 select and 765 plan, 564 teamwork plan and 9,381
  decision comparisons, 902 approach checks and 8 throwing cases — with
  `calls > 2000` and `fallbacks === 0` required per module, zero arena growth,
  and a check that the two embeds are byte-identical. `cargo test` is up to
  33 tests, including ten that transcribe the JavaScript references statement
  for statement.
- The gates caught five real defects during porting: a candidate record
  stride that made the bomber flag read the next ship's identity, stale
  observed-contact marks surviving a reused arena across plans, nullish
  candidates being swallowed as kernel declines instead of replaying the
  reference's own `TypeError`, a smoke harness that weighted every profile
  with one gap, and random draws inside the comparison body handing the two
  engines different inputs.
- Measured per call (same process, engine switch, medians of seven batches;
  742,000 frontline and 332,066 teamwork kernel calls, zero fallbacks):
  every path pays the scalar boundary or the bridge packing cost in
  isolation (`advance` **0.330×**, `tw_plan` over 150 ships **0.613×**, the
  200-candidate bulk paths **0.07–0.085×**), and the call frequencies are
  what keep it inside the noise: the bulk plans run once per `(team, site)`
  per 12-tick frame and the per-ship-per-tick paths cost ~0.2 µs of a
  ~4.5 ms tick.
- The fifth paired whole-battle run (clean `7868b98` baseline, five samples
  per side): the golden saved-state fingerprint
  `3f134c6b…5a4b26` held in all ten samples for the fifth consecutive port
  (`tools/perf_evidence/port4b-battle-paired.json`). Because the golden
  swarm pins every ship with an order — and the doctrine paths require none
  — engagement is proven separately by `tools/probe_rust_frontline_battle.mjs`:
  the same swarm stripped of orders answers 329,706 frontline and 63,234
  teamwork calls from the Rust module with zero fallbacks, and baseline and
  candidate save the identical autonomous battle
  `1b3d947b…c8c91c0`, reproduced on repeat
  (`tools/perf_evidence/port4b-autonomous-probe.json`).

## 2026-10-29 — Fleet doctrine now runs on Rust too (heavy-hull pacing steering, capital line tactics)

- A fourth Rust `cdylib` (`rust/crates/vf-wasm-doctrine` over a new `doctrine`
  module in `vf-kernels`) now answers the numeric kernels of
  `12-battle-pacing.js` and `39-capital-tactics.js`: the heavy-hull angular
  steering law (hold heading, chase speed, turn-limited heading rate), the
  capital line standoff range, the escort-aware station nudge, and the
  broadside bearing. The 3,274-byte artifact — importing only the host's own
  `hypot`/`atan2`/`sin`/`cos` and trap, because bit-exactness demands the
  browser's transcendentals — is embedded twice, between new `BEGIN/END
  GENERATED PACING WASM` markers in the pacing module and `BEGIN/END GENERATED
  CAPITAL WASM` markers in the capital module, so each still loads its own
  standalone instance; it is the default engine there too. String/flag
  predicates and data tables (`definition`, `shotFactor`, `shotSpeed`, `cycle`,
  `eligible`, `guardian`, `adjustable`, and `tighten`'s guard clauses) stay in
  the JavaScript bridge, which hands the kernel only numeric facts and
  resolved bits. Reference quirks are mirrored, not "fixed": the mirrored
  clamp argument order, the spacing min-then-max, the facing operand order,
  and the escort chain short-circuited behind the guardian flag.
- Parity is bit-exact (`Object.is`, no tolerance, object identity included)
  and gated by `node tools/regress_rust_doctrine_kernels.mjs`, wired into
  `test:core` and CI as `rust-doctrine-kernels`: 4,109 angular checks, 2,048
  spacing, 2,059 tighten plus 2,059 return-identity checks, 2,054 facing, 40
  sequence checks and a throwing case — with `fallbacks === 0` required, a
  check that the two embeds are byte-identical, and a refusal to pass if the
  kernels never actually answered. `cargo test` is up to 23 tests, including
  four that transcribe the four JavaScript references statement for statement.
- The gates caught three real defects: a bridge local that shadowed the
  escort argument, a missing per-module `cargo build` line that could have
  let `--check` compare stale bytes, and a pacing suite calling deleted
  `__test` hooks (restored). The frozen VF-051 record's byte-equality check
  was proven stale before this port — a three-way probe showed the current
  baseline and candidate agreeing bit-for-bit while both differ from the
  VF-051-era control — and now verifies what is true: legacy load, zero
  kernel calls on legacy battles, deterministic continuation.
- Measured per call (same process, engine switch, medians of 7×20,000):
  `tighten` **1.60× faster**; `spacing` **1.733× slower**, `facing` **2.011×
  slower**, `angularControl` **2.254× slower** — the scalar-call boundary cost
  the earlier ports documented, reported honestly.
- Whole battle paired against `bfc563a`: all ten samples the identical
  saved-state fingerprint (`3f134c6b…4b26`), 0 fails, 0 skips; a supplemental
  engaged ~1,100-ship doctrine battle (autoplay pinned off) answered 77,646
  capital line calls from the Rust module with zero fallbacks and bit-identical
  fingerprints on both sides, reproduced when each side ran twice.

## 2026-10-29 — Ship drives now run on Rust too (component health, doctrine, geometry, propulsion)

- A third Rust `cdylib` (`rust/crates/vf-wasm-drive` over a new `drive` module
  in `vf-kernels`) now answers the numeric kernels of `10-component-core.js`:
  the per-part health fold, the seventeen doctrine scalars, the mass/centre/
  polar sums, the actuator build with its ridge-regularised 3×3 least-squares
  inverse, and the bounded four-pass throttle allocation that runs once per
  ship per tick. The 8,211-byte artifact — whose only import is the host trap,
  because `sqrt` is a wasm instruction and nothing else transcendentals is
  used — is embedded between new `BEGIN/END GENERATED DRIVE WASM` markers with
  its source SHA-256 and toolchain, and it is the default engine; the
  untouched JavaScript bodies stay in the file as fallback and parity oracle.
  The component catalog deliberately stays JavaScript: the kernel receives
  only numeric facts the bridge packs from the catalog, blueprints and
  volumes, so expansion modules keep adding part specs with nothing to drift.
  Reference quirks are mirrored, not "fixed": axis objects carry their force
  components in `x`/`y`, and the solve divides `dy` by `forceScale`.
- Parity is bit-exact (`Object.is`, no tolerance) and gated by
  `node tools/regress_rust_drive_kernels.mjs`, wired into `test:core` and CI as
  `rust-drive-kernels`: 120 health models × 7 volume variants, 160 doctrine
  passes plus rotation/weapon/unknown-kind corners, 120 geometry models, 140
  drive samples under hostile rotations and options with seven solves each,
  all 36 faction/class preset hulls and a pinned-engine interleaving — 55,584
  axis values, 17,748 solves and 47,772 throttle values compared; the gate
  fails unless the kernel answered (`calls > 2000`) and nothing fell back
  (`fallbacks === 0`). `cargo test` is up to 19 tests, including five that
  transcribe the five JavaScript references statement for statement.
- Measured per call (same process, engine switch, warm medians): the batch
  health fold **1.43×**; the small kernels slower per call — solve **0.590×**
  (up from 0.229× once the bridge caches its arena views on the drive instead
  of re-deriving them per call), outputs **0.668×**, drive build **0.250×** —
  the JS↔wasm boundary costs more than a scalar loop, reported honestly.
- Whole battle paired against `4cfec01`: all ten samples — 457 ships with the
  component maths fully in WebAssembly — the identical saved-state fingerprint
  (`3f134c6b…4b26`), 0 fails, simulation inside each side's run-to-run range.

## 2026-10-29 — The V2 core kernels are now Rust too (voxel grouping, leading, fighter turns, codecs)

- A second Rust `cdylib` (`rust/crates/vf-wasm-v2` over new `topology`, `lead`
  and `codec` modules in `vf-kernels`) now answers the numeric kernels of
  `06-v2-core.js`: six-neighbour voxel hull grouping, target-leading intercept
  time, the fighter turn step, and the compact base64/little-endian byte paths
  behind `encodeTyped`/`decodeTyped`. The 6,760-byte artifact is embedded
  between new `BEGIN/END GENERATED V2 WASM` markers in `modular/js/06-v2-core.js`
  with its source SHA-256 and toolchain, and it is the default engine; the
  untouched JavaScript bodies stay in the file as fallback and parity oracle.
  Functions that pass host objects around (`gridNear`, `forkHull`/
  `writableMaterial`, `readBounded`/`compressionWorker`, `memoryOf`) cannot run
  inside WebAssembly and were not wrapped.
- Parity is bit-exact (`Object.is`, no tolerance) and gated by
  `node tools/regress_rust_v2_kernels.mjs`, wired into `test:core` and CI as
  `rust-v2-kernels`: 608 volumes / 76,895 cells of `components` order, 2,014
  intercept cases through NaN and infinities, 10,004 fighter-step sequence
  values with pilot mutation order, 365 encodes and 525 decodes over a corpus
  of hostile base64, 19 identical thrown messages, and a pinned-engine mixed
  codec sequence; the gate fails unless the kernel answered (`calls > 1000`)
  and nothing fell back (`fallbacks === 0`). `cargo test` is up to 14 tests,
  including the turn-clamp orientation the wasm smoke probe caught mirrored.
- The gates also caught a real host-bridge defect: the linear-memory view cache
  was keyed per region without the element type, so a byte gather could be
  served where a u16 gather was requested. Fixed with a constructor-qualified
  key, and the pinned-engine section of the gate was verified to catch a
  deliberately re-injected copy of the bug.
- Measured per call (same process, engine switch, warm medians): hull grouping
  **1.101×** (0.577× until the bridge's group materialisation — 0.30 ms of
  `slice.call` per call at 18k cells — became a preallocated loop), base64
  encode **1.588×** / decode **2.586×**, typed-array decode **4.067×**; the two
  scalar kernels are slower per call (**0.794×** and **0.216×**) because
  bit-exactness forces their maths through host imports and a few nanoseconds
  of arithmetic cannot pay for the boundary — reported honestly, with a
  whole-battle effect inside noise.
- Whole battle paired against `901444a`: all ten samples again the identical
  saved-state fingerprint (`3f134c6b…4b26`) with the Rust V2 kernels answering,
  0 fails both with default settings and with the v2 engine-experiment flags —
  which the A/B harness now applies to both variants, after candidate-only
  application made the saved flag field itself read as a battle divergence.
  The core profile is 66/66, and the browser V2 suite is green after a stale
  25-faction expectation (the game has had 26 factions since `e5415b0`) was
  corrected — verified stale at unmodified `HEAD` first.

## 2026-10-29 — The simulation kernels are now Rust (same battles, bit for bit)

- The steering/contact WebAssembly is compiled from a first-party Rust workspace
  instead of AssemblyScript: `rust/crates/vf-kernels` holds the ordered Float64
  algorithms and `rust/crates/vf-wasm` the exported boundary. The shipped artifact
  is 11,043 bytes of `cargo 1.99.1` output, embedded between the existing markers in
  `modular/js/09-performance-core.js` with its source SHA-256 and toolchain. Nothing
  player-visible changed: same 1/60 fixed tick, same candidate order, same RNG
  consumption, same saves, same pixels.
- Parity is bit-exact with no tolerance anywhere: steering compared value for value
  against the repository's ordered JavaScript oracle (25,600 comparisons), contacts
  and motion compared word for word against the frozen `vf056` reference module
  through its resumable stages, with and without statics (10,160 + 1,224), plus 288
  pathological steering cases (NaN radii, positions, relative velocities and life
  flags, signed zeros, negative radii, zero and infinite goal distance, infinite
  position, coordinates at 2^52).
- Two gates are wired into `test:core` and CI: `rust-kernel-build`
  (`node tools/build_rust_wasm.mjs --check`, which runs `cargo test` first and then
  refuses a module whose exports folded into abort stubs, whose imports drifted from
  `vf.exactHypot` + `env.abort`, or whose stack reservation overlaps the host
  arenas) and `rust-kernels` (`node tools/regress_rust_kernels.mjs`, gated with
  `VF_REQUIRE_KERNEL_REFERENCE=1` so a skipped cross-check cannot report green).
  `tools/build_steering_wasm.mjs` is removed and AssemblyScript now builds test
  oracles only; `tools/steering-kernel.ts` is kept byte-identical because dated
  records cite it.
- Measured kernel throughput (same process, same memory image, median of 5 runs,
  each the fastest of 11 repeats): contact solve **1.122×**, static sweep
  **1.122×**, steering query **0.889×**. The steering deficit is measured rather
  than assumed — both modules make the same 1,293 `Math.hypot` host calls for the
  same 320,000 candidates — and is caused by stable Rust being unable to emit the
  bare wasm `f64.max` instruction, so `js.rs` spells out JavaScript's
  `Math.max`/`Math.min` rules (NaN propagation and signed-zero resolution) and
  `tests/js_semantics.rs` pins them.
- Whole battle paired against `HEAD`: swarm fixture, seed 79321, 300 steps after 120
  warm-up, five samples per build, software rendering. **All ten samples produced
  the same complete saved-state fingerprint**
  (`3f134c6b…4b26`) and simulation time is unchanged within noise (4.099 vs 4.121 ms
  per tick, 0.995×). Render and HUD medians came out adverse and are reported as
  measured, not smoothed: the renderer path and `js/03-main.js` hash identically on
  both sides and the sample ranges overlap.
- A real harness defect surfaced while running that gate: it replayed every sample in
  one page, and Chrome 156 runs out of renderer resources part-way through a sweep
  (`net::ERR_INSUFFICIENT_RESOURCES`, page nodes climbing 5,883 → 32,408), which
  looks exactly like the app failing to boot. Each sample now gets its own browser
  context via `openIsolatedSample`; the failure followed the sample order and hit the
  AssemblyScript baseline too, which is what cleared the Rust build.
- Docs: new [Rust migration](docs/RUST_MIGRATION.md) — port map, the rules the port
  must never break, every gate with its recorded result, the measured throughput and
  an honest list of what is still JavaScript. `docs/ARCHITECTURE.md`,
  `docs/DEPENDENCY_AUDIT.md` and the README now describe the Rust kernel and its
  build commands; `regress_contact_motion.mjs`'s reset check compares against the
  module's own initial reservation instead of zero pages.
- Not claimed: no GPU, hardware-throughput or battery claim, and this is only the
  first Rust subsystem — the tick core, save codec, component and doctrine modules
  are still JavaScript, listed in the migration document.

## 2026-10-28 — The Grave Tide joins the war (playable necromancer faction)

- New playable faction `gravetide` (`41-grave-tide.js`): eight bone-white
  reliquary hulls (Grave Wisp through Requiem Throne) and four signature
  systems — Requiem Lash (a four-second powered channel that consumes an
  eligible wreck and raises a green-flamed puppet of its remembered class),
  Graveflare Mortar (detonates a wreck early in a bounded soul-burst; still
  fires like a shell at living targets), Censer Tether (drains a bound
  ship's live shields and reweaves them as real repair mass), and the
  passive Soulthief Bell (nearby deaths partially restore hull and shields
  while powered).
- Puppets are Grave Tide presets of the wreck's class riding the faction's
  live fleet hull (new host `presetHull` hook keeps deluxe redesigns
  aligned), inherit the wreck's drift, move at 0.85 drive, downgrade a class
  below 35 percent preset raw mass, and fade after fifteen seconds.
- Full simulation-host integration: finite soul ammunition and tithe energy,
  deterministic 1/60 state with saved rows (puppets, channels, tethers,
  flares, bells), legacy saves load unchanged, and the save codec validates
  every Grave Tide row.
- Presentation: soulfire color `#5fe6a6`, six new kind families, the rite
  channel renderer, tether/flare/puppet markers — all honoring reduced-flash
  and reduced-motion. The Fleet Studio gained the Graveyard Rite showcase
  (Grave Tide vs Assimilation Conclave).
- New relic geometry in `38-fleet-hulls.js`; the 26th faction across the
  catalog (226 unique stock silhouettes).
- The Grave Tide keeps its dead warm: while a live tide hull holds the
  battlefield, true wrecks persist at least nine seconds (lash flight plus
  the four-second rite) regardless of the debris slider; tideless battles
  keep their configured cleanup exactly. Chips and fragments never linger.
- Proof: `node tools/regress_grave_tide.mjs` (30 contracts),
  `regress_new_factions`, the monolith Grave Tide run, and
  `test:core` all green; `docs/GRAVE_TIDE.md` is the sidebar with a live
  puppet capture in `docs/images/grave_tide_puppet.png`.

## 2026-10-24 — militia squadron written record (sidebar + recipe checks)

- New `docs/MILITIA_SQUADRON.md`: faction sidebar (ragtag civilian navy,
  converted hulls, why they fly what they fly) plus a one-line roster for all
  14 civilian conversions in `22d-militia-fighters.js`.
- Squadron access is via the `__test.spawnSquadron(index, team, x, y)` hook
  through the existing custom-blueprint spawn path (book included in the build
  manifest + `modular/index.html`). [VERIFY — brief mentioned spawn rotation +
  shipyard, but no such wiring was found in this tree; confirm or cut.]
- `node tools/regress_asset_recipes.cjs` green 5/5 on this tree, including the
  14/14 valid, warning-free squadron book check and the guarded-hook check.
- [VERIFY — full gates (`test:core`, projectile goldens, render parity,
  archive suites, `--check` clean) were not re-run in this docs-only pass;
  carry over or re-verify before repeating release claims.]

## 2026-10-24 — militia fighter squadron flies (14 ships, in-game)

- `22d-militia-fighters.js` (14 validated civilian-conversion fighters with
  backstories) is now **in the game**: build manifest + index.html include it,
  and `root.__test.spawnSquadron(index, team, x, y)` spawns any of them through
  the existing custom-blueprint spawn path — no core logic touched, default
  sim untouched (hook is fail-closed and writes no state).
- Proven in battle: 3 squadron ships spawned live, flew and fought 120 ticks
  with zero page errors (see `_scratch/shots/squadron-proof.png`).
- New `tools/regress_asset_recipes.cjs` check pins the hook (present,
  guarded, fail-closed, sim-clean) alongside the 14/14 valid, warning-free
  book check.

## 2026-10-24 — everything together: recipes live in-game

- Recipes are wired into the game, all default-off: `24-recipe-loader.js`
  (runtime variants from live presets) is in the build; shipyard cards get
  shaded previews + a variant cycler (seed 0..16) when spectacle is on;
  in-battle `paintPart` gains deluxe detail (AO/rim/motif) gated by
  `deluxeHull`, which now follows the spectacle flag
  (`spectacle && !reducedMotion`).
- New playable Ember test fleet (`22c-ember-fleet.js`, 3 shape-grown hulls)
  as pure data through the existing custom-faction path — zero core edits.
- Deterministic variant generator + shape-hull prototype shipped as tools
  with passing suites.
- Fidelity: `test:core` green (incl. all new suites), `projectile` green
  with bit-identical goldens + broadphase order, `regress_render_parity`
  0 fail modular + standalone, all 5 archive suites unchanged vs frozen
  refs. Monolith rebuilt via builder only, `--check` clean. Software
  CPU/Canvas checks only; no hardware-GPU claim.

- New recipe layer, zero game-behavior change: `22-asset-recipes.js`
  (versioned piece catalog, pure `validateRecipe` + `assembleBlueprint`),
  `22a-starter-recipes.js` (2 hand-authored Aegis recipes), and
  `22b-faction-recipes.js` (full 218-ship roster generated from live
  `Components.preset()` output — regenerate, never hand-edit). None are
  wired into `index.html` or the build manifest, so the monolith is untouched.
- New `docs/ASSET_RECIPES.md` instruction pack: required reads, recipe
  formats, hard constraints, budgets, verification checklist, worked examples —
  everything a future agent needs to author ships/weapons/effects.
- New `tools/regress_asset_recipes.cjs` (3 contracts): all 218 roster recipes
  round-trip through `normalize` + `analyze` valid; both starter recipes
  validate with zero warnings; assembler accepts roster shapes and rejects
  broken ones. Registered in the `core` profile.
- Deterministic variant generator `tools/variant_recipes.cjs` (12 self-checks,
  in core): cosmetic reskins that preserve validity by construction.
- Shape-grown hull prototype `tools/shape_hull_prototype.cjs`: 3/3 fixed seeds
  yield valid warning-free hulls through the vendored shape engine.
- Vendored `stmn/pixelship` lab/ verbatim under
  `modular/js/vendor-pixelship/` with MIT license + `ATTRIBUTION.md`
  (engine stays MIT-licensed; generated sprites are CC0).
- New `tools/pixelship_bridge.cjs`: our blueprints enter their pipeline as
  hand-drawn masks — mount detection, 2.5D shading (distance transform,
  bevel/dome normals, lambert + rim + spec − AO, dithered ramps), faction
  hue-rotated palettes, RGBA render. `tools/regress_pixelship_bridge.cjs`
  (4 contracts, in core).
- Art pipeline (`23-art-pipeline.js`, default-off, game untouched): seeded
  variants, shape-derived AO/rim/outline shading, per-faction trim motifs,
  looping engine exhaust, mount readout with facing, eased timeline rings —
  10 contracts in `tools/regress_art_pipeline.cjs` (in core).
- In-battle deluxe hull detail wired into `paintPart`, strictly gated
  (`deluxeHull`, default off, budget-capped, <6px skip): default draw stream
  digest-identical, verified. Shaded shipyard previews likewise opt-in.
- Spectacle-only perf trim (no default-path change, frozen digest intact):
  detonation light-wash radius and beam sheath width tightened — same look,
  roughly half the additive fill on the two hottest passes.
- Fidelity: `test:core` green (incl. all new suites), `projectile` green
  with bit-identical goldens + broadphase order, `regress_render_parity`
  0 fail modular + standalone, all 5 archive suites unchanged vs frozen
  refs. Monolith rebuilt via builder only, `--check` clean. Software
  CPU/Canvas checks only; no hardware-GPU claim. Measured: spectacle
  +2.2ms median on a 1000-ship scene; hottest passes are detonation
  blooms and tracer streaks, both budget-capped.

## 2026-10-24 — cinematic effects turned up (presentation only)

- Spectacle mode now paints a hot additive layer on every combat effect, drawn only from stored event data plus the sim clock (no RNG, no state writes, no new rule or save marker). Tracers get a feathered glow capsule, white-hot leading core, magenta/cyan fringe, tinted bloom head and white pit. Muzzles get an ignition bloom, flash lance and six-spark cone on the barrel axis. Contact flares get a bloom pop plus shield/shock rings and white-tipped hull spokes. Beams run full length with a jittering core, muzzle bloom and an endpoint flare when they stop short of range. World particles become streaked sparks and tinted blast/flash blooms.
- New `blast-hot` detonation replaces the old second shock ring under spectacle: light burst, whiteout core, orange-to-ember fireball with irregular lobes, twin shockwaves plus a cold outer ring, anamorphic lens streak, 24-spark fan, embers and soot, with a shorter compact-fighter cut. Camera shake on blasts rises from 2.4 to 6 px under spectacle, and stays at the old value when reduced motion or reduced flash is on. Reduced flash drops the white flares and dims every added pass.
- Glow is baked radial sprites built through an injected surface factory (`Visual.useSurfaces(surface)`), because the WebGPU canvas has no radial gradients. The presentation module stays DOM-free and falls back to stacked discs without a factory. Per-frame budgets (520 blooms, 200 premium tracers, 520 sparks) reset in `draw()` and are consumed in call order, so dense battles stay bounded and output is deterministic.
- Spectacle off is byte-identical: the draw-command digest of the new module equals the flight-v2 module's (`f720fa8e…3303e9`), frozen in the new `tools/regress_spectacle_effects.cjs` (11 contracts: frozen default trace, determinism, RNG-free, lifecycle, bounds and budget reset, reduced flash, disabled, non-finite inputs, beam jitter, sprite cache). Spectacle-on output is intentionally different from the previous spectacle layer for every weapon kind.
- Fidelity: `test:core` passes (62 steps including the new suite), `projectile` passes with all three goldens bit-identical plus broadphase order, `regress_render_parity` 0 fail on modular and standalone, and all five archive suites (`frontline`, `fronts`, `teamwork`, `veyra`, `armament_scale`) pass unchanged against their frozen references. Monolith rebuilt via the builder only (`--check` clean, manifest regenerated). Software CPU/Canvas checks only; no hardware-GPU claim. The new layer was also eyeballed on the real WebGPU canvas path (no errors) plus A/B frame captures, but those are evidence only — the gates above are the claim.

## 2026-10-24 — flagship nuclear strikes disabled by default (versioned)

- New battles no longer order flagship nuclear strikes: with no `nukes` rule present the new `nukesEnabled` flag defaults off, and `updateFlagshipNukes` returns after silently defusing any in-flight inbound markers carried by older saves instead of detonating them — no launch, telegraph, detonation, notice, shake or blast ever runs, and defusal happens before any logging so it never touches saved battle state. The full launch/telegraph/blast path, `NUKE` tuning block, codec tolerance and a `setNukes` test hook stay in place, so the feature can return by flipping the default back.
- Versioned as `no-nukes-v1` (fresh battles) / `nukes-v1` (legacy): fresh battles record the marker in both `player.rules` and `extras.v2`; unmarked historical saves keep legacy nuclear behavior exactly (no forced migration), malformed markers reject atomically in host and worker, and only `no-nukes-v1` is ever written by new battles so re-saved legacy archives keep their marker-free shape. `FIDELITY.md` item 2 now notes the disabled-by-default rule with legacy preservation.
- Owner-approved golden re-baseline, captured with the mandated double-run agreement plus coverage floors: `rounds_cpu` `1f978df0…` → `f315a2f5…`, `rounds_seekers` `cabf9cb5…` → `e62f459f…`, `rounds_ricochet` `aac6676d…` → `97c986d5…`, broadphase order `37e2f9f1…` → `bdd3d45d…` (seekers variant `27af534a…` → `5d960453…`; dense leg unchanged). Disproving runs first showed all three fingerprints move without the rule, confirming nukes fire in the canonical scenarios and materially decide battles — that is why this ships versioned instead of silently; a pristine-vs-working-tree diff on the identical beam scene proved the only state change is the intended marker itself.
- Fidelity holds: `test:core` passes (61 steps), `projectile` profile passes with the re-baselined goldens (rounds/pool/impact/broadphase-order 0 fail / 0 skip), `regress_render_parity` 0 fail / 0 skip on both modular and standalone builds, and all five archive suites (`frontline`, `fronts`, `teamwork`, `veyra`, `armament_scale` with its narrowed custom-laser check) pass unchanged against their frozen references — legacy archives keep nukes. A 3600-tick flagship/proximity soak confirms zero inbound markers, zero nuclear chronicle entries and exact finite state. Monolith rebuilt (`210f4e80…` → `7e5e2602…`, 1,889,260 chars) with `--check` clean and the build manifest regenerated. Software CPU/Canvas checks only; no hardware-GPU claim.

## 2026-10-24 — cinematic battle effects by default, per-weapon projectile identity

- **Cinematic battle effects are now on by default** for fresh players (`PRESENTATION` section; persisted in `voidfront.prefs.v1`, stored choices still win, existing players keep their setting). Spectacle also gains per-weapon identity: sixteen projectile families (autocannon, canister, disruptor, bioplasma, crystal, rail, shell, rocket/torpedo, flak, corrosive, laser/beam, both Veyra emitters, fort) scale the existing bounded passes — muzzle halo/core, five-spark fan and tracer under-glow plus hot core — from the stored muzzle weapon kind. Unknown kinds keep the exact legacy spectacle numbers.
- Presentation-only and deterministic: the kind travels on the transient muzzle event, default-off branches never read the new table, and every extra pass still derives from stored kind/serial/age/size with no world-RNG calls or state mutation. Reduced-flash still skips white cores and dims layers. A pristine-HEAD vs working-tree deep diff on the identical beam scene shows exactly one differing field — the intended `options.spectacle` default. No sim, save-codec or weapon-stat change, so no save-rule version was needed.
- Archive gates repaired: `globals.options` carries the presentation-only spectacle key while frozen vf053–vf057 references predate it, so their state digests could never match (red since the Oct-24 spectacle commit, which never re-ran them). The five archive suites (`frontline`, `fronts`, `teamwork`, `veyra`, `armament_scale`) now pin `setSpectacle(false)` on both sides of each cross-build pixel comparison — guarded for old builds without the hook, mirroring the existing camera-shake pin — and their comparison norms exclude exactly that key. The custom-laser beam check additionally compares state + minimap instead of full battle pixels: beam-duel decoration intentionally changed after VF057 (muzzle signatures, beam cores, muzzle scaling) while behavior stays pinned by state, minimap and impact families. Pixels remain recorded for forensics.
- Fidelity holds: `test:core` passes (61 steps); `projectile` profile passes (`rounds`/`pool`/`impact`/`broadphase-order` 0 fail / 0 skip, all three goldens bit-identical); `regress_render_parity` 0 fail / 0 skip on both modular and standalone builds; all five repaired archive suites green; `regress_mount_target` keeps its 3,106 contracts green, plus `contact_effect_routing` 11/11, `compact_fighter_art` 9/9, `fleet_studio` 10/10, `movement_perf` and `wgsl` 72/0/2. A throwaway Node harness confirmed default-off draw commands are digest-identical old-vs-new, spectacle output is deterministic across runs, and unknown-kind spectacle matches legacy output. Monolith rebuilt (`d3cdffb4…` → `210f4e80…`, 1,888,610 chars) with `--check` clean and the build manifest regenerated. Software CPU/Canvas checks only; no hardware-GPU claim.

## 2026-10-24 — cinematic battle effects (opt-in spectacle mode)

- New **Cinematic battle effects** toggle (`PRESENTATION` section, persisted in `voidfront.prefs.v1`, default off): layered detonations (white-hot core, outer halo ring, extended spark fan with 1.7x death halo for fighter losses), beam bloom passes on both component beam draws, hotter projectile tracers (wide under-glow + white core), and deterministic golden-angle ember + wide-ring extras in `blast()`.
- Presentation-only and deterministic: every extra pass derives from stored event data (serial, age, size, color) and the sim clock — no world-RNG calls, no state mutation. Verified: default path pixel-deterministic, spectacle path pixel-deterministic, spectacle changes pixels with live ordnance, save stable across render, RNG state and live-round counts identical with the toggle on/off over 600 ticks.
- Reduced-flash respected: white cores are skipped and layer alphas dimmed when reduced-flash is active. Beam checks read `Visual.spectacle` (not host `options`) so the `regress_mount_target` VM extraction keeps its 3,106 contracts green.
- Fidelity holds: `test:core` passes (61 steps; one self-caught `options`-in-sandbox breakage in the beam draws fixed before finishing), `regress_render_parity` 0 fail / 0 skip on repeat runs (one transient single fail, green twice after), `regress_rounds` goldens untouched, monolith rebuilt (`355f6b61…` → `d3cdffb4…`) with `--check` clean. No behaviour change, so no save-rule version was needed.

## 2026-10-24 — repo structure cleanup

- Root tidy: `bugs.md` → `docs/BUGS.md`, `PERF.md` → `docs/PERF.md`, with all references updated.
- Historical evidence moved to Release v2026.10.24: the 558 `tools/perf_evidence` JSONs are now asset `perf-evidence-removed-2026-10-24.tar.gz` (per-file manifest `perf-evidence-removed-manifest.json`); the vf067/vf068 chunk bundles are now assets `vf067-evidence.tar.gz` (`cc673fb4…`) and `vf068-evidence.tar.gz` (`cbcf6507…`) plus 3 vf067 sidecars. `docs/evidence/vf067|vf068` keep `receipt.json` + `reconstruct.py` + `SHA256SUMS` so a downloaded asset can be re-verified.
- Stale branch archived as a tag.

## 2026-10-23 — the single-file build now ships the impacts kernel

- Playing the merged `Voidfront_Ancients_Ascendant.html` through the standalone armada gate found a real defect in the shipped artifact: since `648ad6e` (VF-069, 2026-10-20) the compute layer fetched `js/shaders/impact.wgsl` on first use, a path a single-file build cannot satisfy. The build never compiled the ballistic impacts pipeline, so the double-clicked game silently ran the CPU candidate path, and three console 404s were the only evidence. `tools/build_monolith.py` has never listed a `.wgsl` in `INPUTS`, and its own comment already said the monolith embeds the classic JS modules, so no shader is fetched at runtime - the claim had simply stopped being true.
- Fixed with the pattern the repository already uses for the other kernels rather than a new mechanism: `tools/embed_wgsl.mjs` now owns `IMPACT` beside `MOTION` and `TOPOLOGY`, `01-compute.js` compiles `this.shader(IMPACT, 'Ballistic impacts WGSL')`, and the runtime `fetch` is gone. `modular/js/shaders/impact.wgsl` stays the single canonical source, `--write` regenerates the literal from it, `--check` compares decoded text, and `--write` now replaces through a function so a `$` inside shader text cannot be read as a substitution pattern. The debug export carries source for all three (`shaders:{motion,topology,impact}`).
- Grew `tools/regress_wgsl.mjs` from two shaders to three wherever it matters - W1 file hygiene, W2 embedded-versus-canonical equality, bind-group layout equivalence for `this.impactsLayout` (8 bindings), all five kernel entry points on both sides, the 32-byte 8-field `P` uniform, `naga`/balance coverage and browser compilation - and added **W8**, which fails if any shader path is referenced as a quoted URL or if the built artifact stops containing the exact embedded kernel. 72 pass / 0 fail / 2 skip (`naga` not installed, browser compile opt-in).
- That suite had never been in `tools/test-manifest.mjs`, so nothing ran it automatically and W8 would have guarded nothing. It is now the `wgsl` core step, and therefore part of `core` (61 steps), `smoke` (89) and `release` (174). Because the runner sets `VF_REQUIRE_GPU` explicitly and gives only browser steps a `VF_BASE_URL`, the optional in-browser compile now separates infrastructure from capability: it attempts the compile when a page is available, and reports "no app page for this static step" as a skip rather than a GPU failure. Verified in all three modes: static 72/0/2, `VF_REQUIRE_GPU=1` with no server 72/0/2, and `VF_REQUIRE_GPU=1` with an app page 75/0/1 - the browser compiles `motion.wgsl`, `topology.wgsl` and `impact.wgsl` (software SwiftShader).
- Proof on the shipped artifact, software (SwiftShader) not hardware: loaded over `file://` with no server at all, WebGPU compute selected and candidates enabled, the golden battle drove `kernelCalls` 889 with `validated` 140, `parityChecks` 210,610 and `paritySkipped` 33,401,879 - sum 33,612,489, exactly the pre-change exhaustive total - with zero requests above 400 and zero console errors. `regress_gpu_impacts` on modular stays 0 fail / 4 pre-existing skips and produced 1,670 GPU candidates with the golden fingerprint unchanged, and the standalone armada gate that originally caught this now reports 0 fail / 1 skip serving the monolith from a repository root that cannot resolve `js/shaders/`.
- Running the full `core` profile for the first time since VF-070 exposed a gap that work left behind: `tools/regress_mount_target.cjs` extracts single functions from `03-main.js` into a VM with no module scope, and `f4ada2b` had replaced this suite's per-call array literal with the module-scope `escalationPdScratch`, so `chooseEscalationTarget` threw `ReferenceError` inside the sandbox and `core` has been red on `main` since. Shipped behaviour was never at risk - `03-main.js:420` declares the buffer and `near()` clears it on every call. The harness now declares exactly the scratch names its extracted source references, taken from the application's own empty-array declarations rather than a list kept in the test that can go stale, and passes its 3,106 mount/turret, launch, material, recoil and live-escalation contracts against the pinned pre-VF-070 oracle.
- Fidelity holds: `regress_rounds` 0 fail / 0 skip with all three goldens bit-identical (`1f978df0…6c0ce256`, `cabf9cb5…c3d352`, `aac6676d…370c68`), and the pure gates (`v2_save`, `grid_parity`, `empty_motion`, `v2_core`) stay green. No behaviour change, so no save-rule version was needed.
- Corrected the documentation that had drifted: `docs/ARCHITECTURE.md` (shader list and the no-runtime-fetch claim, now true for all four kernels), `docs/RELEASING.md` (also its stale 28-input count; the manifest carries 47 inputs and the WGSL travels inside `01-compute.js`), the standalone-serving note in `README.md`, and the staging rationale in `tools/regress_resident_recovery.mjs`. Monolith and `tools/build_manifest.json` regenerated through the builder only; `build_monolith.py --check` passes.

## 2026-10-23 — VF-070 physics throughput: bounded impact shadow, honest ordnance census, physics guards

- Audit an external "Physics & Performance Improvement Plan" against the actual repository: its readback framing targets roughly 4% of a measured tick whose cost is ~96% host JS, its WASM-ify-thrusters item is already recorded as a regression in `docs/PERF.md:44-48`, and its contact-iteration, swap-remove and cap suggestions are forbidden by `docs/FIDELITY.md`. Verdict table plus the executed corrected priority list are in `docs/VF070_PHYSICS_THROUGHPUT.md`.
- Profile the Large tier per stage (5,000 ships, software SwiftShader, 120 ticks): movement 39.65 ms/tick (57.9%), arsenals 12.58 (18.4%), shipContacts 10.32 (15.1%), `updateRounds` 0.48 (0.7%), `step` 68.52 total. Movement and AI are the bottleneck, not the GPU transport. `tools/profile_massive_battle.mjs` now prints `tickStages`.
- Bound the quadratic GPU-impact parity shadow: three per-family grids queried at a provably containing radius replace the per-shot walk of the whole slot list, with every bound and exact test unchanged. `tools/ab_shadow_sweep.mjs` proves it inside one build using a default-off switch (`__test.ballistic.setShadowExhaustive`): 33,612,489 exhaustive pair tests against 210,610 examined (159.6x fewer), `validated` 140 = 140, identical fingerprints, `parityChecks + paritySkipped` exactly equal to the old total, and 40.3%/55.3% cheaper in two interleaved same-process runs. The sweep only runs while GPU impact candidates are live, so the shipped default path is unaffected either way.
- Replace the unverified "25,000 live ordnance" Large-tier claim with measurement: `tools/resident_step10_battery.mjs` now censuses every committed large-battle evidence file (19 legs across 11 files), prints a `warn:` per leg and gates on `VF_REQUIRE_ORDNANCE` (default 0, which cannot flip a historical verdict). Highest live ordnance ever sampled is 957, 14 of 16 gate-matrix legs carried zero rounds, no leg reached 25,000. Corrected `docs/LARGE_BATTLE_GATES.md`, `docs/VF069_RESIDENT_VERIFICATION.md` and the stale digest in `docs/FIDELITY.md`.
- Cut host cost without touching outcomes: cached WASM memory views rebuilt only when `memory.buffer` identity, base or length changes (static, grid-table and `next` arrays), a redundant finiteness re-test removed from `prepareAll` validation, and four `terranIncoming.near` sites switched from fresh array literals to dedicated scratch arrays. `prepareAll` is 2.74-2.85% of instrumented step time on candidate against 2.95-3.19% on baseline, so this is stated as allocation removal, not a speed win.
- Record that no end-to-end ms/tick claim is possible on this box: repeated identical builds measured 46.97, 60.43 and 100.44 ms/tick against a 57.26-67.58 baseline, so every throughput claim here is a noise-free count or an interleaved arm. Defer the three resident-path upload/await items with written reasons - the hardware-only battery refuses SwiftShader, so changing them here would be unmeasurable.
- Add two physics guards. `tools/regress_physics_parity.mjs` binds 12 shared JS-to-WGSL quantities to their source text (exit 0; `--strict` fails the 4 recorded divergences). `tools/regress_physics_invariants.mjs` proves the contact solver conserves `mass*(0.25+0.75*structure)*v` exactly and removes normal closing velocity (restitution 0), reports the host-only zero-mass NaN as a KNOWN DEFECT, and shows the missing host mass floor is latent (lightest shipped definition 0.2178 against the kernel floor 0.001). Four JS/WGSL divergences and that defect are recorded for owner decision, not silently fixed.
- Fidelity holds: `regress_rounds` 0 fail/0 skip with all three goldens bit-identical, `regress_gpu_impacts` 0 fail/4 pre-existing skips, monolith regenerated from modular source. No behaviour change, so no save-rule version was needed. Software-only claims; see `docs/VF070_PHYSICS_THROUGHPUT.md`.

## 2026-10-13 — VF-068 opposite-edge armadas and warp reinforcements

- Start stock open-space battles with full legal armadas at opposite edges and a 6,400-unit clear approach corridor. Warp in both starting fleets; preserve tiny fighters and slow physical capital movement.
- Enable manual reinforcement placement in Command and Shipyard, using collision-safe local warp arrivals and saved stabilization clocks. Preserve exact authored Fleet Studio counts and separation.
- Keep powered carrier launches active, with real faction fighters, original launch periods, hangar queues and production governors. Automatic home waves, site production and inter-system travel stay off.
- Version the mode to preserve older arenas, validate arrival phases on host/worker, and retain physical aftermath and finite wreck cleanup before completion.
- Preserve the scheduled fighter production count in version-2 allocator checkpoints. Loading no longer changes a carrier launch at the production governor between count polls; older checkpoints retain their original loader behavior.
- Add both-build armada, carrier, malformed-save, physical engagement and archive continuation checks. Verify all 163 required gates through the full release and archive follow-up, including both real 900-second, 2,000-ship endurance/replay passes. Preserve original failed reports and the separate historical Linux audit; Windows CI is blocked by account billing. See `docs/VF068_VERIFICATION.md`; no hardware frame-rate claim.

## 2026-10-13 — VF-067 open-space battles and spent-hull cleanup

- Add a compact open-space elimination toggle to V3 Battle and Fleet Studio, with physical fleet clearance, arena framing, portable scenes and delayed final-ordnance resolution.
- Version new arenas to wait for physical wreck motion and finite tractor, salvage, infection and boarding aftermath before declaring an outcome. Preserve version-1 saved arenas and safe wreck fading when live-hull retirement is off.
- Bring capital firing stations forward while preserving faction phases, player orders, mounted weapon facing and slow physical propulsion. Historical saves retain their original tactics.
- Retire physically irrecoverable hull remnants after a 15-second grace period into intact salvageable wrecks. Preserve recoverable ships, real hazards, finite salvage claims and launched rounds; fade and remove settled wrecks from collision work.
- Fix charged, broken detached engines retaining wrecks indefinitely. Add an explicit archive opt-in under Debris Cleanup and version the lifecycle in saves.
- Filter escort classes already ignored by faction goals before expensive distance checks. Preserve ordered state, physical systems and simulation cadence; record matched CPU measurements and limitations in `docs/VF067_BATTLE_LIFECYCLE.md`.
- Fix Frontier roster eligibility and the Fleet Studio queued-close race; regenerate standalone from modular source. All 157 required release gates and both actual 900-second 2,000-ship soaks pass at `fa6f06e`; the historical Linux audit remains a separate negative. Final CPU matrix passes 368 checks, with repeatable Synod/Dominion tick gains and mixed/adverse other timings. Record full evidence, hardware limits and the next optimization plan in `docs/VF067_VERIFICATION.md`.

## 2026-10-12 — VF-066 Shipyard and physical fleet rebuild

- Expand construction grids to 128 × 128, start new drafts at 48 × 32, add Fit and 800% zoom, and fit grid labels to the available scale. Preserve resize undo, cropping rejection and front indicators.
- Rebuild all 25 faction architectures and 218 physical stock hulls while preserving fitted system counts, update order, compact blaster fighters and stock voxel allocations.
- Save the separate `fleet-hulls-v1` rule; keep historical hulls and their future production presets, reject incompatible host/worker imports, and preserve custom factions.
- Add pure and both-build hull/editor/save regression coverage and a complete rendered roster. See `docs/VF066_FLEET_REBUILD.md` for qualification and rollback.

## 2026-10-12 — Fighter blaster balance

- Give fresh V3 fighters one physical blaster based on the Coalition's Sting Dart: 4 damage every 0.60 seconds, 650 range and reduced armor penetration. Retain the orange bolt and original projectile speed/mass; nominal mount damage per second falls about 79%.
- Remove fighter beam/missile/exotic mounts and their implicit native arsenals. Refit stock, custom, produced and drone fighters consistently while keeping occupied hull silhouettes connected. Fit real ammunition supply into available armor when needed.
- Limit the fighter editor to one blaster and preserve actual repair-drone service. Version the rule in saves, keep historical unmarked weapons, and reject invalid markers in both import paths.
- Add physical firing, momentum, autonomous approach, carrier/import and save-continuation coverage for both builds. Generate standalone from modular source. See `docs/FIGHTER_BLASTER_BALANCE.md` for exact verification and scope.

## 2026-10-12 — VF-065: five-faction expansion release candidate

- Add Prismatic Synod, Obsidian Dominion, Free Worlds Coalition, Sporehost Communion and Assimilation Conclave: forty separately authored connected ships and twenty physically mounted signature systems. Retain the twenty previous factions and 178 exact physical designs; the complete source registry reaches 25 factions and 218 ships.
- Add shield-fed plasma/overcharge, charged naval rays, strike-pass rockets and real decoys, paid hull infection/corrosion/tendons, and bounded adaptive boarding/tractors/drones. Actual power, ammunition, surviving cells, line of sight and production governors remain authoritative.
- Give each fleet its own local military doctrine, carrier fighters, original procedural silhouette, timed effects and original oscillator cues for all 24 signatures. Expose every hull and part in V3 Battle, Shipyard and Fleet Studio, with live selected-ship resource, shield and counterplay readouts.
- Make Conclave repair drones physically approach surviving damage, recover nearby wreck material and spend owner/drone power on local repair. Preserve saved interceptor roles and existing pilot memory; show both role counts and finite material in the inspector. Keep launched infection/boarding payloads on their original allegiance after owner capture.
- Preserve original compiled hull identity and geometry when ownership changes; restore real inert decoy mass and motion exactly. Validate controller versions, source generations, finite payloads and auxiliary body provenance atomically in the host and import worker.
- Clear signature payload, infection/boarding provenance and powered guidance when a projectile is recycled. Cover all 392 signature/conventional reuse transitions and 56 marker-free host/worker save cases with the actual pool helpers.
- Keep Conclave frigate screening compatible with the engine's ordered local-escort iterator. Give decoy and drone launches real rotating-mount motion and an equal/opposite impulse using the finalized physical child mass.
- Prepare the same seeded starfield and load the same archived checkpoint on both sides of retained-fleet performance comparisons. Preserve complete saved state, minimap and uncropped battle-pixel assertions; report initial and final ship counts separately.
- Add both-build physical battle/editing/production/save coverage, actual shield/boarding/conversion/adaptation/repair counterplay, kernel execution readbacks and paired performance/balance tooling. Add a separate 900-second Conclave/Sporehost live soak alongside the historical mixed-fleet soak. Complete required software qualification: core 55, smoke 73, compatibility 37 and release 143 suites passed, with two real 900-second 2,000-ship soaks. Preserve the known historical Linux audit and unavailable GPU checks separately. Commit complete decodable evidence, measured timing/balance limitations and the next physical-preserving performance plan; hardware 60 FPS remains unqualified. See `docs/VF065_EXPANSION_VERIFICATION.md`.

## 2026-10-11 — VF-065 fighter ammunition containment hotfix

- Contain failing compact V3 fighter magazines, including detached stores, to their own surviving ammunition cells. Consume only the remaining inventory once; emit no cookoff gun salvos, collateral blast or cookoff recoil.
- Preserve healthy 480-unit magazines, normal weapon logistics, material fragments, bomber/capital failures and unmarked historical saves. Fresh battles explicitly save `fighter-safety-v1`; both host and worker imports reject conflicting or incompatible markers.
- Enable fresh safety after resetting genuine V1/V2 archives; preserve their old rules until reset. Register the pure and both-build browser gates with actual VF064/VF048 references in the manifest and Windows functional CI.
- Use a short hull-sized local ammunition cue. Generate the standalone from the unchanged twenty-faction modular registry, using builder `vf065-fighter-safety-1`.
- Add before/after browser reproduction and complete marked/unmarked checkpoint continuation contracts. Exact evidence and environment limits are recorded in `docs/VF065_FIGHTER_SAFETY_VERIFICATION.md`.


## 2026-10-11 — VF-064: Frontier Defense Command phase 1

- Reacquire refreshed trial-timeline controls during browser tests while preserving disclosure and scroll-position assertions.

- Use platform temporary directories for browser-test screenshots and default reports on Windows and Linux.
- Run Frontier's physical and save contracts in Windows CI for both builds; explicitly control the cinematic test's normal-motion media preference on hosts that request reduced motion.
- Add one original playable faction with eight individually authored physical ships, from tiny Kestrel fighters to the Resolute command ship. Preserve all 19 previous factions and 170 previous models.
- Add charged spinal mass drivers, finite breaching torpedoes, real flak interception and separately powered three-shot gauss bursts, using swept contacts, directional shields and actual muzzle recoil.
- Give Frontier local escort screens, forward capital firing lanes and bomber edge strikes, with player-command priority and unchanged carrier production governors.
- Expose its fleet and full-catalogue weapons in V3 Battle, Fleet Studio, Shipyard and repeatable trials. Show live arsenal readiness and physical charge cues.
- Version Frontier state independently, validate host/worker imports atomically, preserve published save continuation and generate the standalone from modular source. Add dedicated regression and qualification evidence.
- Deliver master-plan Phase 1; the five remaining factions remain future implementation phases.

## 2026-10-11 — VF-063: compact fighters and cinematic jumps

- Scale new V3 fighter hulls, cells, mounts, mass and inertia coherently to 55%
  of their former dimensions; preserve faction silhouettes, parts and weapons.
- Give agile fighters committed firing passes and moving breakaways, with saved
  maneuver state and existing manual/squadron priorities.
- Keep fighter reactor failures inside their own core cells. Use small death
  bursts, brief fragment cues and proportional wreck outlines; preserve capital
  and bomber reactor blasts. Prevent old debris floors from creating extra mass
  and momentum when compact fighters break apart.
- Add bounded close-view exhaust traces, scale fighter muzzle flashes and draw
  combat impacts once with directional shield feedback.
- Stage cinematic system departures and arrivals, frame transferring fleets,
  respect reduced effects and retain the player's chosen simulation speed.
- Preserve archived fighter rules and exact save continuation. Add crowded-wing,
  physical conservation and both-build browser gates against actual VF-061.

## 2026-10-11 — VF-061: dramatic destruction and exotic factions

- Add reactor warning windows, scram and safe blackouts, finite directional
  magazine cookoffs, physical safety parts and supplied refit recovery.
- Preserve stores, protection and fuses across fracture; give powered wrecks
  finite residual thrust and material-checked swept impacts with point impulses.
- Add Stormglass Assembly, Meridian Loom and Inertial Court, with 24 original
  ships and nine distinct lightning, tether/cutting and inertia weapons.
- Calibrate new native class batteries and their actual engagement ranges;
  preserve custom catalogue ratings and existing faction assemblies. Measure
  mirrored equal-tonnage engagements and varied counterplay.
- Add five seeded showcases, causal trial timelines, layout risk reports,
  selected-ship safety controls and bounded optional cinematic slowdown.
- Keep every part available to custom factions; improve the mobile FRONT cue
  and inspector dismissal. Preserve versioned legacy save behavior.
- Improve directional shield impacts and recovery feedback; conserve projectile
  momentum through penetration and shield interception, and inherit actual
  fragment spin and center-of-mass motion under expansion rules. Pair native,
  custom and exotic launch recoil with initialized round mass and live muzzle
  motion.
- Avoid redundant reactor refreshes, weapon-slot scans, target-bucket work,
  steering calculations and Canvas transforms. Bound disposable caches and
  release fleet references immediately on reset/load. Compare full saved state,
  RNG and uncropped rendered pixels against strict optimization reversals;
  measure 2,000-ship throughput and live frame times separately.
- Fix malformed blueprint and save identities, failed-load rollback, IndexedDB
  retries, steering packet growth, compute-grid reallocation, roster metadata,
  trial history/polling, desktop reopening, and stalled tooling requests.
- Preserve active-hazard damage attribution, signed fort/drone sources and
  retained ancestor failure histories across long-battle save/load.
- Document source-backed Steam comparisons and a prioritized gameplay roadmap.
- Validate new resources, anchors, links, controlled wrecks and cinematic state
  before replacing a battle. Rebuild standalone and extend required checks.
  See [the guide](docs/DRAMATIC_DESTRUCTION.md) and
  [verification](docs/VF061_VERIFICATION.md).

## 2026-10-10 — VF-060: Fleet Studio and combat presentation

- Create empty custom factions with the full component catalogue, original
  identities/colors, multiple designs per class, roster counts, production
  choices, assigned carrier fighters and portable faction packages.
- Keep deployed faction revisions separate from library edits. Preserve stable
  roster IDs and the last 20 previous design revisions with restore controls.
  Embed custom definitions in portable battle saves and validate before loading.
- Add two-sided battle composition, formations, scene packages, seeded rematches
  and repeatable ship trials with actual damage/system reports and a return
  checkpoint. Let the Director favor player creations and follow selected ships.
- Keep a persistent FRONT arrow in Shipyard on desktop and mobile.
- Add mounted exhaust and maneuver jets, muzzle signatures, trails, beam cores,
  directional impacts, shield ripples, explosion waves, cooling breach rims and
  capped layered sound. Keep decorative events outside gameplay state and RNG.
- Add optional versioned inertial maneuvering in scenes, trials and V3 setup.
  Preserve exact legacy movement arithmetic and rendering when loading archives.
- Rebuild the standalone HTML and add pure/browser Fleet Studio regression gates.
  See [the guide](docs/FLEET_STUDIO.md) and [qualification](docs/VF060_VERIFICATION.md).

## 2026-10-10 — VF-059: review fixes and regression tooling

- Isolate Help input, contain and restore keyboard focus, preserve background
  inert state, and clear held keys/pointers when opening it. Extract input
  routing and HUD measurement helpers without changing fixed-step combat.
- Recover malformed Shipyard storage without losing the original raw data.
  Keep stock and healthy saved designs available; require an explicit backed-up
  recovery before replacing a damaged storage key.
- Bound battle-file input, streamed expansion, decoded arrays and entity
  records. Parse and structurally validate in the worker, support cancellation,
  and preserve the active battle when import fails. Keep legacy migration and
  exact portable continuation. Make Start battle visible on narrow screens.
- Measure FPS from raw visible-frame time and retain real stall percentiles.
  Preserve the simulation delta clamp and 1/60-second tick.
- Include combat and arsenal variants in stock-model cache identity. Switching
  rules during reset now builds the requested weapons instead of reusing a
  model from the previous arsenal; ordinary same-rule resets retain caching.
- Keep the development server alive after malformed URLs and bind to loopback.
  Add portable core, smoke, compatibility and release commands with serial
  browser execution, source-bound evidence and an explicit GPU-required mode.
- Restrict Electron navigation and external links, preserve its sandbox,
  pin dependencies and add a frozen install and unsigned packaging workflow.
- Refresh current architecture, dependency and release documentation. Record
  qualification and host limits in [VF-059 verification](docs/VF059_VERIFICATION.md).

## 2026-10-08 — VF-058: faction arsenal refit

- Add twelve editable Shipyard weapons: twin bursts, flechettes, ion
  disruption, thermal plasma, crystal shards, cutting beams, heavy coil
  penetrators, breaching torpedoes, caustic pods and three phase emitters.
  Use actual physical impacts, power, ammo, surviving mounts and local damage.
- Refit all 146 stock component designs with faction-specific arsenals.
  Preserve hulls, paint, room connections, armor, mass, propulsion and existing
  specialist guns, missile systems, point defense, capacitors and production.
- Preserve human fighter beams and Kestrel seekers. Fund their additional
  physical primary from a finite share of the existing beam budget; divide
  scatter energy across pellets and retain individual attack/evasion passes.
  Native capital batteries use their actual surviving support components.
- Save `arsenal-v1` and exact interceptor reserves. Existing archives retain
  their original loadouts and reinforcement version; unknown versions and
  malformed mounts/reserves reject atomically. Reset sector starts the refit.
- Qualify 31 command gates, three repeated trials up to 5,000 ships, five
  sustained scenarios and a separate 180-second player-loop smoke. Keep
  historical golden data unchanged and hardware-GPU limits explicit. See
  [VF058 verification](docs/VF058_VERIFICATION.md).

## 2026-10-07 — VF-057: component damage, fleet teamwork and sustained-battle checks

- Show armor breaches, flickering damaged systems, actual emergency power and
  venting from surviving damaged thrusters. Revision caches and detail bounds
  keep the presentation separate from simulation; refits clear the cues.
- Coordinate nine approach lanes from allied sensor locks. Commit rear wings
  to pressured fronts and attack wounded allies’ pursuers while fighters retain
  their attack passes. Save shared decisions and isolate them during compute
  probes; older archives retain their recorded tactics and presentation.
- Fix reinforcement focus jumps and cancellation from form fields. Provide a
  visible cancel action and clear hidden placement when changing panels or
  opening another workspace. Preserve Shift repeats and Shipyard deployment.
- Profile movement and collision work before changing it; reject native
  bookkeeping and copied-packet experiments without reliable large-battle
  gains. Skip only discarded engaged-pilot navigation coordinates and redundant
  tiny-motion collision preparation. Preserve attack decisions, home assembly,
  formation cleanup, physical arithmetic and diagnostic increments; add
  independent navigation, movement and frozen-kernel contact oracles.
- Add an actual 15–30-minute unpaused battle soak with bounded metric windows,
  production, relief, finite-state checks, kernel recovery and portable
  continuation. Timing and gradual growth are reported separately from saved
  simulation fidelity. Local evidence can use `VF_EVIDENCE_DIR` outside the repo.
- Preserve the exact Biter and ram-drone registry order in portable saves,
  including removed projectile references and allocator/battery aliases. The
  long battle test exposed this existing load-order error; strict corruption
  checks and exact resumed combat now pass without changing weapon physics.
- Qualify both builds with 71 successful command gates and a real 900-second
  battle, including exact 120-tick portable continuation. Three unavailable
  hardware-WebGPU checks remain explicit skips. See
  [VF-057 verification](docs/VF057_VERIFICATION.md) for timings and limits,
  including the adverse 2,000-ship legacy comparison.

## 2026-10-07 — VF-056: wider faction fronts and ordered simulation optimizations

- New V3 battles distribute wings across local opposing contacts and wider
  approach lanes. Militia attacks from broad flanks, Veyra pairs converge,
  Machine cells share focus preferences, and human capitals establish firing
  lines. Fighters retain their physical attack and evasion passes.
- Cache ordered projectile broadphase membership while testing each threat
  against live motion. Reuse numeric query buffers, reject proven irrelevant
  steering neighbors, and skip static sweeps only inside certified empty
  regions. Reuse arsenal scan arrays and repeated eligibility results; avoid
  redundant tactical distance calculations and targeting setup. Ordered
  sensor bucket views avoid repeatedly copying the same contacts; sparse
  projectile fields retain the lightweight original traversal.
- New doctrine decisions and empty contact plans survive saves and compute
  probes. Older archives preserve their original AI; manual orders, sensors,
  physics, weapons, ship designs, debris, production and warp remain available.
- Release qualification is recorded in the [VF-056 verification report](docs/VF056_VERIFICATION.md).

## 2026-10-06 (ET) — VF-055: commit both fleets to the front

- New V3 battles send autonomous fighters toward enemy fleets instead of
  parking hundreds of them in stationary square formations behind warp gates.
  Each fighter approaches through an individual lane, acquires targets through
  its own sensors and makes its existing physical attack and evasion passes.
- Both sides' unengaged ships advance toward local opposition. Commanders
  reassign uncontested rear guards to the active front; fighters patrol a clear
  front while awaiting the next wave. Capital speed, durability and weapons
  retain their existing faction settings.
- Fighters with a firing target prioritize their own attack run, including
  Machine interceptors that previously parked beside their foundry. Bomber launch
  windows, carrier-loss regroup, manual commands, home staging, cross-system
  travel and damaged-capital repair withdrawals remain available.
- Strategic contacts share the existing spatial grid at five Hz by team and
  objective. Contact IDs and empty decisions survive mid-frame saves and are
  isolated from compute probes. Archived battles keep their recorded AI rules;
  starting a new battle uses frontline commitment.
- Verification: all 51 command gates pass, including standalone frontline
  controls, all sixteen factions, frozen complete-state/pixel continuation,
  five sustained scenarios and nine autonomous fleet comparisons through
  5,000 ships. See [VF-055 verification](docs/VF055_VERIFICATION.md) for exact
  source hashes, raw results and measurement limits.

## 2026-10-07 — VF-054: Veyra Visitors saucer fleet

- Add eight original silver, mint and violet V3 saucer designs, from Glimmer
  scouts to the First Contact mothership. Carrier apertures, scalloped heavy
  hulls, real maneuver jets, bridges, reactors and connected blocks give the
  Visitors their own construction style. Play them on either side or together.
- Fit three editable physical energy weapons: paired lens discs that fan out
  and converge, deliberate triple-disc convergence salvos, and rapid pulse
  projectors that prioritize strike craft. Charges, power, cooling, destroyed
  mounts, friendly obstruction, shields and point-defense remain physical.
- Add the First contact battle setup, all eight Shipyard presets, alien crew
  names, weapon readouts and portable charge/guidance state. Local cached
  targeting uses the existing tactical grid; disc objects are safely reused.
  Existing faction designs, paint, arsenal values and combat rules remain.
  Rebuild the standalone with nineteen inputs and builder `vf054-1`.
- All 48 final local runs pass (3,817 assertion lines,
  one expected unavailable-WebGPU-adapter skip), including five sustained
  battles and frozen VF-053 complete-state/pixel comparisons through 5,000
  ships. All 405 historical golden/evidence files remain unchanged.
  See [VF-054 verification](docs/VF054_VERIFICATION.md) for source-bound
  reports, compatibility, measurements and qualification limits.

## 2026-10-06 — VF-053: warship survival and physical fighter evasion

- Correct capital durability using fully armed duels: stronger rated hulls,
  construction-scale damage footprints, fractional beam wear, module casings
  and physically separate backup bridges inside the existing faction outlines.
  Reactors, control rooms, engines, guns and connections remain destructible;
  supplied repairs clear fractional wear. Weapon damage and shield rules remain.
- Fighters clear the capital avoidance boundary before turning for another
  attack pass, including explicit attack orders. Tactical agile pilots forecast
  incoming ballistic/guided lanes and commit to evasive thrust; every shot still
  uses real swept contacts. Hold orders remain literal and heavy hits lethal.
- A shared swept spatial field replaces per-fighter full-projectile scans.
  Fixed timesteps, steering cadence, actors, projectiles and debris lifetime
  remain. New combat rules, fractional wear and evasive turn memory are saved;
  VF-052 and older archives continue with their own rules.
- Add fully armed capital/faction duels, live cannon/point-defense evasion,
  exhaustive threat-field and all-138-design outline/placement checks to CI.
  Rebuild the standalone with `vf053-1`. All 45 final local runs pass (3,414
  assertion lines, one expected unavailable-WebGPU-adapter skip), including
  exact complete-state/pixel comparisons through 5,000 ships and four sustained
  battles with exact portable continuation. All historical evidence remains.
  See [VF-053 verification](docs/VF053_VERIFICATION.md) for actual duel results,
  source-bound reports, compatibility and qualification limits.

## 2026-10-06 — VF-052: heavy battle pacing and controlled warp anchors

- Capital ships cruise at 38–44% of their previous speed, with 20–26% of
  their previous acceleration and 25–32% of their previous turn rate.
  Lower-speed heading hold and damped real thruster torque prevent rocking
  around a firing station. Warp spooling respects the class turn limit.
  Smaller hulls slow down while fighters retain
  their maneuvering advantage and unchanged hull strength.
- Real capital hull strength doubles to 2.3× by class. Armor, reactors,
  engines, turrets and connected blocks remain damageable; overwhelming
  hits can still destroy a ship. Faction silhouettes, paint, relative stats,
  directional shields and distinct arsenals remain.
- Ballistic shots travel at 50–70% of their prior muzzle speed. Leading,
  guided engine thrust, fuses and flight lifetimes use the slower speed;
  useful weapon range remains. Capital main batteries recover more slowly.
  Beams and point-defense recovery retain their existing behavior.
- Sol Transit Gate, Centauri Concord, West/East Gates and Outer Nidus Gate
  are unarmed warp anchors with ring/pylon artwork. Either side can capture
  them and use supplied, uncontested anchors for friendly fleet arrivals.
  Ownership loss during a jump falls back to the ordinary safe arrival lane.
  Capture, supply, refitting and adjacent-system routing remain.
- New setups/reset use versioned pacing. Running archives keep their prior
  rules; malformed or inconsistent saved pacing is rejected before loading.
  Add physical stability/durability, ordnance, both-side gate arrival and
  complete archive/save continuation gates to modular and standalone CI.

- All 42 final local verification runs pass, with one expected unavailable-GPU
  adapter skip. Four sustained scenarios preserve exact portable continuation;
  every native/JavaScript complete-state and painted-pixel pair matches through
  5,000 ships. All historical goldens and evidence remain unchanged. See
  [VF-052 verification](docs/VF052_VERIFICATION.md) for source-bound results,
  compatibility, reproduction and qualification limits.

## 2026-10-06 — VF-051: exact batched contacts for large V3 battles

- Batch the existing three ordered collision passes and point-grid builds in
  Float64 native arithmetic. All hulls, contacts, class rules, impulses, rock
  sliding and world clamps remain; forces and damage rules are unchanged.
- Keep exact browser distance calculations, original circle tie order, complete
  JavaScript fallback and atomic stage replay after native failure. Native
  storage grows to include every actor and is released on reset/load.
- Preserve published spatial grids and diagnostic counts. Release old fighter
  references when replacing a battle. No ship, projectile or effect budgets,
  AI/weapon cadences, faction designs, reinforcement rules or debris lifetimes
  are reduced.
- Add independent coordinate, motion, ordered-grid and partial-failure gates
  for modular/standalone builds. Final source-bound measurements and regression
  coverage are documented in [VF-051 verification](docs/VF051_VERIFICATION.md).
- All 43 final verification runs pass, with one expected GPU-adapter
  skip. Five-pair 1,000/2,000/5,000-ship comparisons use 7.0%–12.0% less
  simulation time on this software runner. All complete states and pixel pairs
  match VF-050; four 3,600-tick battles and continuations also match it exactly.


## 2026-10-06 — VF-050: mounted thruster physics and sustained fleet performance

- New V3 battles apply real engine force at each component's mounted position.
  Main engines push in their rotated direction; opposed maneuver jet pairs
  brake, strafe and counter torque. Surviving block mass, center and inertia
  determine acceleration and rotation. Damaged drives can produce drift;
  repaired jets regain control. Turning pivots around the surviving mass center.
  Detached pieces inherit drive spin and velocity about that center.
- Shipyard shows an engine-balance readout and a mass-center marker in Systems
  view. Faction ships retain their connected designs, palettes and weapons.
- Saves preserve angular drive velocity and the movement rule. Older saved
  battles continue with their original movement; reset creates a new V3 battle.
  Malformed angular velocities are rejected before load commits.
- Native ordered steering supports births and spatial rebuilds within a tick,
  packs only actors used by dense queries, and reuses the query's candidate
  count. Sparse neighborhoods keep their complete ordered JavaScript path.
- Pristine component output/health and intact propulsion matrices are shared;
  damaged hulls retain revision-based independent state. Reuse owned damaged
  sprite canvases and notify the GPU atlas after repainting.
- Component forces integrate once on the host when compute is selected. Full
  and compact device recovery retain that result rather than advancing it twice.
  GPU shield/contact work and archived motion integration remain available.
- Added physical force/torque, control, save, archive, mobile editor and mocked
  device recovery gates. Historical goldens and prior release evidence remain.
- All 36 final local verification runs pass, with one expected unavailable-GPU
  adapter skip. Four sustained cases preserve exact save continuation; all
  1,000/2,000/5,000-ship state and pixel pairs match. The frozen VF-049 capital
  comparison reduces packed steering records by 98.7% while median tick time
  remains roughly level. See [verification and limits](docs/VF050_VERIFICATION.md).


## 2026-10-06 — VF-049: default V3 and distinct component faction fleets

- V3 begins immediately with grid ships. Old V1/V2 preferences and reusable
  setups migrate to V3; removed all old stock hull generators, hull/version
  selectors and the optional component-fleet checkbox. Waves, reinforcements
  and carrier-built craft use Shipyard assemblies by default.
- Rebuilt all 138 legal faction/class designs with distinct physical outlines.
  Added authored fighter grids and faction-specific component placement:
  naval keels, rail wedges, radiators, outriggers, cathedral prows, split wings,
  patched workboats, saucers/nacelles, carapaces, lattices, hooked blades,
  resonance collars, prisms, stolen broadside decks and monumental relic arches.
- Faction hulls, turrets, engines and trim retain the original color schemes.
  Painted exterior plates cover internal systems; Hull/Systems views expose
  the real component layout when editing. Setup previews show the actual ships.
- Added sufficient real reactor generation for every fitted stock design;
  heavy rail/energy ships use a second physical reactor.
- Protected strike-craft power cores within their assemblies so ordinary
  light/medium hits retain the accepted gradual damage behavior.
- Kept native faction arsenals, 1/60 simulation, AI, modern impacts, shields,
  production governors, orders, physics and ordered Float64 kernels. Archived
  saves retain their stored geometry and custom-stat basis; reset starts V3.
  Fixed faction switching to clear old fleets before constructing restricted
  rosters, preventing an unsupported Militia carrier rebuild.
- Fixed idle V3 strike wings overriding stable guard/escort formations and
  cross-system transfer goals, and retained fighter cover for withdrawing
  wing leaders; active combat coordination remains enabled.
- Canonicalized identical recreated hull metadata in compact damage pages.
  Production after loading a capital battle no longer duplicates blueprint,
  density or compartment data; genuine changes and exact typed bytes remain.
- Updated CI for mandatory V3, independent old-save continuation and full-state/
  pixel equivalence of native and JS steering. Prior goldens and evidence remain
  intact. See `docs/VF049_VERIFICATION.md` for release checks and limits.

## 2026-10-06 — VF-048: connected component fleets and custom shipyard

- Added an opt-in component fleet rule to the V2 setup and a Shipyard button
  in the navigation. All 138 legal designs across fifteen factions have new
  connected grid assemblies. Classic V1 and ordinary V2 retain their previous
  hulls; custom ships can join either side of an existing battle.
- Added 23 parts: structure/armor/corridors, power/storage/cooling, propulsion,
  five weapon families, command/shields/sensors/warp, hangar/crew/ammo/cargo/refit.
  The responsive editor supports paint/erase/inspect, rotation, mirroring,
  undo/redo, grid resize, zoom/pan, local blueprints, and JSON import/export.
  Validation rejects overlaps, disconnected hulls, unsupported classes and
  oversized physical designs before deployment or save restoration.
- Each occupied grid cell has real voxel layers. Damage disables supported
  systems and batteries; severed connections form physical wrecks. Component
  mass determines center of mass, inertia and inherited fragment weights.
  Stock fleets preserve faction weapon kits; custom turrets use ordered
  physical cannon/laser/rail/rocket/flak paths. A custom hangar launches its
  own faction's fighters, including on a side with a different starting fleet.
- Shared compiled templates, revision-based system updates and a dormant
  editor avoid rebuilding geometry each frame. The existing fixed simulation,
  Float64 kernel, targeting cadence, production governors and ordered impact
  paths remain in use. No actors or shots are removed to make battles cheaper.
- Reviewed Matter.js, Planck, Rapier and PixiJS on GitHub. Implemented an
  original small compiler/editor against the retained solver, with no new
  runtime dependencies or copied game assets. Crew logistics/pathfinding is
  outside this fleet-watching sandbox; cargo remains structural payload.
- Verification covers every preset, custom weapons and component destruction,
  portable continuation, both distributions, ordinary battle state/pixels,
  and large component fleets. The independent ordinary-V2 reference is VF-047;
  historical goldens and geometry oracles are preserved. Software timings do
  not qualify hardware FPS. [Guide and research](docs/COMPONENT-SHIPYARD.md)
  and [release evidence](docs/VF048_VERIFICATION.md) describe the exact checks,
  measurements, known limits and rollback.

## 2026-10-06 — VF-047: stop fighters collapsing at the damage threshold

- Smoothed the V2 fighter/bomber shock footprint between half and full rated
  hull strength. Previously, crossing exactly half strength changed a small
  chip into whole-hull destruction across all thirteen strike-craft factions.
  Ricochet chips and internal burns/corrosion now stay local on strike craft.
- Retained physical contact, shields, blast-distance falloff, component
  detachment, direct heavy-hit lethality and repeated light-fire destruction.
  Capital hulls, V1, weapon statistics and VF-046 performance kernels are
  unchanged. V2 damage outcomes deliberately change in the corrected band.
- Expanded physical impact gates to 679 checks per shipped build, covering
  light/medium hits, adjacent threshold energies, localized damage, actual
  fighter ricochets, blast distances, repeated fire and the existing heavy-hit
  contracts. Modular and standalone pass; the accepted V1 fingerprint matches.
  A paired 1,000-ship V1 battle retains complete state and painted pixels.
  Four 60-second V2 production battles restore and continue exactly from saves.

## 2026-10-06 — VF-046: faster massive battles with exact outcomes

- Added an embedded Float64 steering kernel for dense fleets, preserving
  ordered neighbors, native distance math, fixed integration and AI cadence.
  Small neighborhoods and unavailable WebAssembly use the existing full loop.
  Live movement/impulses refresh packed records; grid changes invalidate them.
  Numeric caches use weak keys and release peak storage on reset/load/dispose.
- Removed repeated neighbor copies with ordered bucket views, factored exact
  voxel ray scans by row, avoided redundant Canvas state work for tiny debris
  and minimap marks, and skipped distances for already ineligible weapon targets.
  GPU input packing and CPU timing/recovery use the same exact steering path.
  Ship/weapon stats, physical resolution, production, debris and rules retain
  the released values. Compiled contacts were tested and rejected as slower.
- Three alternating software CPU/Canvas comparisons measured 22–32% less
  simulation time at 1,000/2,000/5,000/10,000 ships. Autonomous 5,000-ship
  repeats measured 34% less. All complete states and paired painted battle/
  minimap pixels match VF-045. A sparse Militia slowdown in one sample did
  not repeat across three fresh pairs; all raw results remain preserved.
- Passed 21 compatibility suites, 54,000 exact physical traces, 12,000 exact
  native steering queries, byte-exact GPU host packets, four sustained V2
  production/save continuations, 314 heavy-hit checks per shipped build,
  all-faction weapons/controls and V1 compatibility. Rebuilt the standalone
  game and manifest; pinned/reproducible tools install and kernel compile pass.
  Hardware FPS and 10,000-ship production promotion remain unqualified.
  [Measurements, verification and rollback](docs/VF046_LARGE_BATTLES.md).

## 2026-10-05 — VF-045: heavy hits against small craft

- Fixed V2 swept hits applying damage outside the hull when a projectile's
  center had not entered it. Damage now couples to the actual contacted voxel,
  including ricochet chips and impact torque.
- Overmatching V2 impacts expand their physical footprint according to hull
  dimensions and post-shield energy. Direct outpost/fortress shells and heavy
  capital rounds can destroy small craft instead of clearing a tiny patch and
  discarding the remaining energy. Original ship/weapon stats are unchanged.
- Added all-faction, both-side physical combat gates, real site/main-battery
  launches, rotated/moving/offscreen targets, light-fire survival, bank overflow,
  ricochets, holes and friendly blocking to modular and standalone CI. V1 keeps
  its original path. V2 saves continue under the corrected damage rules.
- Fixed compact damage pages comparing metadata against a recreated hull
  instance instead of the actual saved base. This surfaced after destruction
  in sustained Militia combat. Compact saves omit drawing-cache warmth with
  the already omitted sprite; actual damage metadata remains exact across
  redraws and reconstruction. Existing compact and legacy saves still load.
- Passed 314 impact checks on each shipped build, all four 60-second sustained
  battle/portable-continuation cases, both player suites, and exact V1 classic
  plus 500/1,000/2,000-ship comparisons. Rebuilt the single-file game;
  [VF-045 verification](tools/perf_evidence/vf045-verification.json) retains
  the original failure and save-cache diagnosis alongside final results.

## 2026-10-05 — VF-044: enable V2 selection

- Hull geometry now offers V2 on first use and after preference reload. The
  previous option was missing in fresh sessions and disabled when added later.
  Selecting V2 opens New battle with V2 selected; the active fight remains
  intact until Start. Cancelling restores the current choice and focus.
- V2 Preview in the header selects V2 directly. Choosing older hulls from a
  V2 battle opens V1 setup and honors the selected style when started.
- Modular/standalone checks pass for real selectors, keyboard selection,
  cancellation, remembered preferences and both version transitions. Both
  player/save suites pass too. Rebuilt the single-file game for publication
  on `main`; [VF-044 verification](tools/perf_evidence/vf044-verification.json).

## 2026-10-05 (UTC) — VF-043: playable V2 preview

- Added a player workspace with an explicit V1/V2 battle choice, either-side
  faction previews, seeded named setups, per-side reinforcement controls,
  browser save slots, portable import/export and camera bookmarks.
- Rebuilt all 138 legal faction/class hulls with original connected material
  grammars, layered decks and faction silhouettes. Existing physical weapons,
  shields, specialist rosters and destruction use these volumes. Militia stays
  fighter–cruiser only; Machine retains foundries and its unique physical kit.
- V2 bomber groups retain independent strike plans. Fighters commit to local
  wings and Machine escorts coordinate with local foundries and targets within
  their own sensors. Manual orders and withdrawal take priority. Analytic lead
  and bounded steering requests reduce tiny course reversals for agile fighters.
- V2 hull textures consume 68–71% fewer RGBA bytes in five sampled Aegis classes,
  with full physical voxel resolution retained. Replaced the fleet registry's
  first-seventy limit with forty-row pagination and stable focused rows.
- Added lossless schema-2 typed-byte saves and damage pages, shared loaded
  templates and native worker gzip. Player saves preserve actual reinforcement
  counters, combat settings, fragment definitions, reference order and the
  projectile allocator. Retained dead targets, recycled rounds and retired
  hangar wings preserve object identity without becoming active again; brief
  target claims resume too. Integrity caches preserve hull aliases without
  copying rendered images; wreck fragments never replace a class's base hull.
  Compact JSON is 85.3% smaller in the real 120-actor damage fixture before
  worker gzip. Schema-1 and legacy migration remain readable.
- Extracted exact ordered topology/spatial kernels and lazy-material ownership
  experiments. Repeated full-state comparisons pass, but macro timings are
  mixed/slower; all new kernels remain disabled by default. There is no proven
  general simulation speedup, combat-worker migration or hardware FPS claim.
- Modular/standalone player controls, real file export/import, all-faction
  physical checks and V1 compatibility pass. Four 60-second V2 growth battles
  retain exact complete save continuation after switching to another V1 fight,
  with recorded peaks of 1,679 live ships and 2,246 projectiles. V1 scale checks
  also pass at 500/1,000/2,000 ships. The physical GPU adapter check is skipped.
- Preserved V1 at `65394667862d3e2902cd180d34242e3c6c3d2770`, retained the
  original historical golden, and rebuilt the single-file distribution from
  its source modules. Research decisions, evidence, verification and rollback:
  [V2 preview](docs/V2_PREVIEW.md).

## 2026-10-05 (UTC) — VF-041: fleet sandbox and Machine Intelligence

- All 15 factions can fight on either side, including mirror battles. Faction
  identity governs geometry, physical weapons, shields and specialist rosters;
  side identity governs allegiance and home bases. Militia stays a civilian
  fighter-to-cruiser swarm, with no major capital hulls.
- Command adds independent home/shipyard reinforcement switches and reports the
  existing master switch. Supplied, uncontested Concord opens forward warp
  arrivals for its owner on either route. Transfers already committed finish
  their journey when control changes; safe arrival reservations remain active.
- Optional agile fighters accelerate and turn faster without changing their
  top speed, collisions or physical aiming. Bomber wings share strike windows;
  fighters cover them and regroup after carrier loss. Manual orders and
  withdrawals retain priority. Classic keeps the original handling path.
- Rebuilt Machine Intelligence with connected graphite lattice hulls, Vector
  needles, Anchor foundries, Root intelligence and Axiom accelerators. Physical
  gauss slugs, Clockwork interceptors and Breach induction pods arm shieldless
  chassis. Siege hulls coordinate detected focus within their own sensors while
  individual interceptors protect foundries. Wreck reclaim/construction remain.
- Added optional selected-fleet paths, ranges and threat marks, faction engine
  and procedural sound signatures, and a saved battle chronicle with actual
  hull damage, losses, Concord captures and named contributors. Contributor
  selection uses a linear top-three pass; unchanged status text avoids DOM
  recreation. There is no new mission system or actor/projectile/effect cut.
- Repaired saved infinite fuses, later-ship/round weapon references, cadenced
  arsenal candidates and station collision references. Deep snapshots preserve
  chronicle totals. Restored specialist registries resume Ancient emitters and
  guided Biters/ram drones, retaining serials and network cadence.
- Tender placement/trials honor an eligible side and target opponents. Backend
  timing probes isolate squadron/circuit indexes and restore live strike
  reviews before awaiting the device, verified by an 800-ship mock host test.
- Focused buttons accept Space without triggering the global pause shortcut.
  Master-wave status updates while paused, trial restrictions refresh for either
  faction, and Militia escort labels work on both sides. Observer/help copy
  describes the sandbox and Concord's actual forward arrival rule.
- A movement optimization attempt had mixed timings and was discarded. Raw
  attempt data is retained. CPU/Canvas measurements do not establish hardware
  performance or promise real-time playback for every large battle.
- Four 120-second growth scenarios match 48 paired state checkpoints and all
  battlefield images, peaking at 1,670 ships / 2,329 rounds / 2,670 wreck fragments.
  A fixture count error is corrected and all four CI-sized reruns pass. CPU
  faction, battle, save, control and desktop/mobile gates pass; Classic matches
  the accepted reference. The original golden mismatch and GPU limitation remain.
- Plan, compatibility gates, validation and limits:
  [VF-041 sandbox plan](docs/VF041_SANDBOX_PLAN.md). Historical golden data and
  prior performance evidence remain unchanged. GitHub Actions API access and
  physical GPU availability are separate from a successful Git push.

## 2026-10-05 (ET) — VF-040: dense-fleet queries and faction tactics

- Profiled the current 2,000-ship CPU battle. Steering reuses exact ordered
  bucket queries until a grid build or insertion changes membership, while
  reading current ship positions/velocities. Cache eviction recomputes the
  entire query; reset, load and disposal release retained references. Hoisted
  invariant steering choices and deferred irrelevant relative-motion math.
  Existing timestep, contributing arithmetic, actors and visual work remain.
- Added a native-adapter benchmark for growing 1,000/2,000-ship multi-system
  combat. It records actual backends, adapter identity, frame distributions
  and workload counts, and reports unavailable/undisclosed hardware explicitly.
  This cloud workspace has no physical GPU; hardware timings remain unverified.
- Added distinct autonomous tactics for all 15 factions: siege ranges, committed
  flanks, escort interception, Concord shield lines, Militia civilian protection
  and Imperial/Pirate broadside alignment. Fore artillery retains its heading.
  Existing hull stats, weapons and production stay intact. Manual orders and
  withdrawal take priority; Systems exposes the tactics choice and current
  faction brief, and the inspector names each pilot's doctrine.
- Saves and local preferences retain the choice. Older saves retain original
  role tactics, and Classic bypasses faction tactics. New tactics intentionally
  change autonomous battles; compatibility and new gameplay are checked
  separately. Player battle presets are excluded from this release.
- Five alternating CPU/Canvas timing pairs measured 5.69% / 1.91% / 7.61%
  median simulation reductions at 500 / 1,000 / 2,000 ships with exact saved-state
  parity. A separate loaded battle with projectiles/wreckage measured 2.53%.
  Raw windows, intermediate attempts and slower samples are retained; these
  software results are not hardware FPS or a guarantee for every battle.
- All 15 factions, physical tactics, manual orders, saves, formations and
  rendered desktop/mobile builds pass local blocking gates. Three 120-second
  growth battles pass all 72 full-state checkpoints and battlefield pixels,
  peaking at 1,650 ships / 2,241 rounds / 2,771 wreck fragments. Classic matches
  the accepted runner reference; the historical golden remains unchanged.
- Corrected the historical audit CLI ignoring `--expect=path`; both forms now
  compare the original golden. The known mismatch stays advisory and the file
  is preserved. Remote Actions status remains inaccessible (API Forbidden).
- Plan, provenance and validation: [VF-040 performance/tactics plan](docs/VF040_PERFORMANCE_TACTICS_PLAN.md).

## 2026-10-04 (ET) — VF-039: faction consistency and stable fleet fan-out

- Audited all 15 factions and 150 standard faction/hull combinations, plus
  specialist deployment restrictions. Every faction also runs a live weapon
  engagement. Healthy hull statistics and existing faction identities remain.
- Fixed the shared human-stat cache taking precedence over the Gilded Covenant's
  existing capital definitions after faction switches. Six Imperial classes
  now receive their configured armor, speed, turn and damage values consistently.
- Unified physical spawn and deployment roster decisions. Concord fighter and
  bomber placement is blocked consistently; Militia remains fighter-to-cruiser
  only, Ancients capital only, and broodships Hive only. Unsupported ship types
  return without throwing; drones and Biters retain their ordnance entry paths.
- Restored configured Concord battery counts on actual voxel supports for its
  frigate, destroyer, cruiser, battleship and carrier. These and the Imperial
  cache correction are intentional gameplay fixes, not balance-neutral speedups.
- Tactical guards and escorts receive persistent, hull-aware formation slots
  rather than repeated id-modulo offsets. Slots follow carriers, respect local
  system/static limits, retain manual and retreat priority, survive saves and
  release reservations when an objective changes. Crowded allocation retains
  the ship's position with an explicit inspector reason; no actors are dropped.
  Reset and disposal release the derived formation cache and its prior fleet.
  GPU growth probes use temporary reservations and restore the live cache before
  awaiting the device; an 800-ship mock-engine host gate covers this isolation.
- Deployment menus use faction ship names and the same eligibility rules as
  spawn. All eight defender refit briefs describe their current kits; Concord
  fighter controls/trials and Militia navy refits are unavailable as appropriate.
- Final faction, formation, pilot, strict-save, steering, Classic-round and
  large-battle gates pass. Guards/escorts have 280/80 unique tested slots with
  no overlapping goals; all ten standard classes settle after manual movement.
  Three 120-second growth fixtures pass with peaks of 1,642 ships, 2,462 rounds
  and 2,763 wreck fragments. Modular/monolith rendered checks pass at five
  desktop/mobile widths in Classic/v2, with no app errors.
- New tactical formations intentionally change old battle states once ships
  return to guard; CI pins the validated new gameplay reference. The original
  historical golden stays unchanged. Raw timing windows are retained, including
  a slower 1,000-ship window and its smaller repeat difference; this pass makes
  no speedup or hardware FPS claim. Hardware WebGPU and remote Actions completion
  remain unverified; the mock probe gate validates host isolation only.
- Plan and validation details: [VF-039 faction/fleet plan](docs/VF039_FACTION_FLEET_PLAN.md).

## 2026-10-04 (ET) — VF-038: conservative steering optimization and sustained gates

- Profiled the 2,000-ship CPU movement path and added conservative axis bounds
  inside steering to reject impossible influences and close-obstacle checks.
  Ordered neighbors and all contributing arithmetic remain unchanged, including
  arriving ships, cohort limits and individual pilot memory. No new ship,
  projectile or event caps, cadence changes, balance edits or visual reductions.
- Five paired unprofiled samples per population reduced median simulation time
  by 6.2% at 500 ships, 10.0% at 1,000 and 9.2% at 2,000. All 30 complete saved
  states matched the accepted VF-037 reference. These are headless software
  measurements, not hardware GPU or guaranteed 60 FPS claims.
- Added 7,200 adversarial steering comparisons and 120-second sustained mixed,
  Militia and capital-opening battles across all three systems. Production,
  reinforcement waves, autonomous pilots, manual travel, camera movement and
  the existing 30-second debris option run normally. All 72 checkpoints matched
  state; final Canvas pixels, saves and load continuation matched/passed. The
  capital opening grew from 180 ships to a peak of 1,590; mixed wreckage peaked
  at 2,874 fragments. Existing default debris lifetime remains unchanged.
- Retained the mixed sustained run's 3.5% slower timing rather than hiding it.
  Five alternating pairs at a fixed busy checkpoint did not reproduce that
  slowdown: 28.210 baseline versus 25.802 candidate ms/tick, all ten full states
  identical. No sustained-phase-wide performance guarantee is made.
- Existing targeted CPU regression suites passed; Alpha retained one unavailable
  WebGPU skip. Modular and monolith rendered checks passed at five viewport
  widths, including Classic/v2, keyboard focus and cinema telemetry behavior.
- CI pins the accepted VF-037 baseline and adds exact steering and shorter
  sustained-growth gates while keeping existing fidelity checks and the
  unchanged historical-golden advisory audit. Raw profiles, timings, settings,
  coverage limits and rollback instructions are in docs/VF038_AI_MOVEMENT.md.


## 2026-10-05 — VF-037: optional performance panel and huge-battle gates

- Added an opt-in Perf button to Classic and UX v2. Independent bounded timing
  buffers show rolling FPS, uncapped frame p95/p99, simulation and scene costs,
  actual versus requested speed, live population/ordnance and actual backends.
  It highlights the largest measured simulation stage without changing combat.
  Mobile controls occupy their own row, keeping the title readable; close
  restores keyboard focus and cinema hides the panel.
- Added exact 500-, 1,000- and 2,000-ship real-combat fixtures and blocking CI
  gates for complete SaveCodec parity, finite physics, live ordnance, clean
  rosters and large save/load smoke checks. All 18 paired local software samples
  matched the existing baseline state; all three load checks passed. Added
  telemetry tests for on/off state and canvas parity, full combat continuation,
  genuine frame spikes, bounded buffers and independent harness recording.
- Profiled AI/movement as the largest cost in the 2,000-ship opening: about
  21.2 ms/tick versus 2.3 ms/scene during real playback. Achieved simulation
  speeds were roughly 0.98×, 0.66× and 0.40× on this headless software machine.
  These are diagnostic findings, not a new optimization or hardware FPS claim.
  Five paired 1,000-ship checks with telemetry off showed no observed normal-play
  slowdown (18.398 baseline versus 17.633 candidate ms/tick), with all ten states
  identical. Timing variability still does not justify a new speedup claim.
  Raw measurements, exact settings, limitations and rollback instructions are
  in docs/VF037_BATTLE_TELEMETRY.md.
- Modular and rebuilt monolith passed Perf, keyboard/focus, Classic/v2, cinema
  and desktop/mobile checks at 1440/1024/768/390/320 px with no app errors.
  Pilots, Militia, save (including strict continuation) and telemetry gates
  passed with zero failures/skips. Alpha passed with one unavailable-WebGPU
  skip. The reproducible build, source syntax and workflow YAML checks pass.
  Existing balance, timestep, production governors and historical golden
  evidence remain unchanged. Hardware WebGPU and sustained campaign growth
  remain unverified.

## 2026-10-05 — VF-036: large-battle performance, civilian Militia, and CI repair

- Profiled movement, steering and projectile broadphase work in a 460-ship
  close-combat fixture. Reused steering neighborhoods and aim solutions,
  cached exact full-engine damping, skipped interior-only boundary lengths,
  and conservatively filtered impossible hull/projectile candidates without
  changing their ordered contact path. Existing timestep, balance, population
  governors, visuals and off-screen simulation remain intact.
- Added The Militia as a playable defender: five physical civilian hull styles,
  fighter through cruiser only, patched cargo pods and salvage trusses, volunteer
  crews and civilian names. Opening wings, relief convoys and faster civilian
  shipyards favor swarms. No carriers, battleships, flagships, bastions, spears or
  Drone Tenders can enter through deployment or production. The camera follows
  a mining command cruiser; trials substitute legal civilian vessels.
- Added class-specific scrapshot, demolition charges, salvage coilguns, scatter
  batteries and freight mass drivers, plus physical bottle-rocket and quarry
  cutter specialist mounts. Militia fighters retain repeaters rather than navy
  beam/seeker refits. Faction UI describes the roster, weapons and restrictions;
  counters and crew tables show civilian escorts and volunteers accurately.
- Committed the npm lockfile and made the test server root portable. CI starts
  detached servers with explicit readiness checks, uses reproducible npm ci,
  and compares the candidate against archived accepted UX v2 commit 90ac3eb.
  Classic projectile parity, complete battle-state parity, pilots, core
  invariants and Militia tests block regressions. The unchanged historical
  golden discrepancy remains an explicitly advisory audit, with raw evidence
  uploaded; missing supplied references fail rather than silently skip.
- Added paired real-combat performance/fidelity and Militia regression suites.
  Five paired samples reduced median combat simulation time from 10.109 to
  8.155 ms/tick (19.3%) with identical complete saved state in all ten runs.
  Validation results and raw timing samples are in docs/VF036_PERFORMANCE.md.
  Modular and rebuilt monolith passed rendered identity/control flows, desktop
  and 390/320 px layouts with no page/console errors. A 460-ship combat Canvas
  image matched the accepted baseline pixel-for-pixel at the same tick.
- CPU checks: pilots, Militia, imperium, roster, save, spatial and Classic rounds
  against accepted baseline passed without skips. Alpha passed with one
  unavailable-WebGPU skip. Impact suite has the same four failures on baseline
  and candidate: two historical-golden mismatches and two empty-last-tick fault
  injection assumptions. Contact equivalence, ordering, topology, fracture
  bookkeeping and finite-state checks pass. No hardware WebGPU device is
  available; GPU and sustained multi-thousand-ship performance are unverified.

## 2026-10-04 — UX v2, Aurora Covenant, and individual ship pilots

- Added a persistent top-bar UX v2 switch. The alternate interface prioritizes
  live fleet counts, a mission briefing, frontline/fleet actions, and readable
  command panels. It preserves the current battle when switched, supports
  keyboard tab navigation, and fits 1440/390/320 px viewports.
- Added the playable Aurora Covenant defending faction: ivory/violet physical
  split-wing hulls, class-specific names, escort-heavy reinforcements, deeper
  shields, and Lumen ion ordnance trading hull damage for shield pressure.
- Individual pilots are now the default. Each ship has deterministic role,
  temperament, target commitment, and maneuver memory. Fighters finish escape
  passes; capitals hold firing lanes with a distance deadband; escorts retain
  formation slots. Arrival damping and filtered steering reduce indecision.
  Local combat delays autonomous jumps; manual orders and withdrawal win.
- Systems retains Classic steering as a separately selectable reference.
  The fixed 1/60 timestep, existing faction definitions, and simulation RNG
  consumption in Classic are unchanged. Tactical outcomes intentionally differ.
  Tactical steering is computed on the host for both backends; GPU motion,
  shields, and contacts stay available. Probe snapshots preserve pilot memory.
  SaveCodec carries pilot memory and restores the chosen intelligence mode.
- Added `regress_pilots.mjs`: UI state preservation, Aurora assets/armament,
  committed maneuvers, target release, manual arrival, GPU packing, two identical
  real tactical battle runs, and live save/load continuation. The historical
  golden helper selects Classic by default and pauses before reset to avoid a
  stray animation tick between reset and its manual-step fixture.
- Validation (software / SwiftShader flags): pilots, imperium, roster, and save
  passed without skips; alpha passed with one unavailable-WebGPU skip. Browser
  QA passed identity, nonblank content, console health, keyboard/control flows,
  responsive layout, persisted preferences, and modular/monolith interactions.
  Monolith and input manifest rebuilt through `build_monolith.py`; parity passes.
- Existing limitation: Classic repeatedly produces `bdf78c31…31a3be5`, identical
  to the onboarding baseline, rather than the checked-in `a80212f3…4ca4d0`.
  Golden/rounds and pool parity therefore remain failed; the golden is unchanged.
  GPU obstacle checks cannot pass without a working WebGPU device (3 failures,
  4 skips); recovery has 5 GPU-only skips. Probe isolation's live GPU suite is
  unrun. No hardware-GPU or performance claims are made.

## 2026-10-03 — Integration: VF-010→VF-034 serial merge + full battery
All 25 items merged serially to `main` (VF-030, VF-010, VF-012, VF-011,
VF-016/017/018, VF-019/020, VF-021/022, VF-023–026, VF-013, VF-027–029;
VF-031–034 docs/packaging inside VF-030 track). Fixed 1/60 timestep and all
fidelity rules untouched; golden fingerprint `a80212f3…4ca4d0` bit-identical.
Monolith rebuilt via `python tools/build_monolith.py` (`--check` exit 0).
Full battery foreground one-at-a-time on port 8742, SwiftShader software:
`regress_alpha/imperium/probe/rounds/roster/recovery/pool/obstacles` all exit
0 (0 fail/0 skip); `golden_rounds --expect` exit 0 (`ok:true`,
`a80212f3…4ca4d0`); new gates `context/atlas/spatial/save/bridge/impact/
worker` exit 0 (0 fail/0 skip), `wgsl` 43 pass/0 fail/2 skip (browser-GPU
compile, software env), `instancing` 0 fail/1 skip (WebGPU-only check,
software env). One transient golden mismatch mid-flight traced to a stale
foreign 8742 server (unknown tree state); 7+ consecutive clean-tree runs
identical, incl. `--repeat` back-to-back. `_scratch/` left uncommitted.

## 2026-10-03 — Perf: VF-027 engine worker fallback + VF-028 resident gate + VF-029 device-loss reconstruction

Branch `perf/vf027-vf029-worker`. Additive only (`modular/js/03-main.js` via
`_scratch/apply_vf027.py` H1–H3; no sim math, timestep, order, RNG, spawn,
shield, or balance change). Golden fingerprint `a80212f3…4ca4d0` verified
bit-identical post-change (golden --expect, --repeat, regress_rounds). All
evidence SwiftShader software unless labeled otherwise; hardware unverified.
- **VF-027 — engine worker / main-thread fallback**: `surface()` routes
  through `createSurfaceCanvas` (OffscreenCanvas opt-in, default
  document-backed — byte-identical); `__worker.support()` reports the
  runtime honestly and stays `main-thread` until VF-010 shared GPU context
  + VF-019 DOM-free core land; `__worker.boundary()` audits the five DOM
  touchpoints (sprite-baking behind provider, input/audio/prefs main-thread
  by design, core extraction blocked on VF-019).
- **VF-028 — resident graduation gate**: `__resident.status()` reports
  `graduated:false, experimental:true` with the four unmet slices
  (VF-021/VF-023/VF-024/VF-029); `request()` refuses loudly, moves no state.
- **VF-029 — committed-tick checkpoints + journal, no silent rollback**:
  `__recovery.checkpoint()` (committed tick only, epoch + roster-digest
  validation), `restore()` (exact-match validates; any divergence returns
  `{restored:false, reason}` with live state untouched — never rewinds),
  bounded journal (64) + checkpoint ring (8); compute device-loss path now
  journals a `device-loss` entry with a pre-fallback checkpoint and keeps
  the existing continue-from-live-state CPU fallback (no rewind).
- Gates: `tools/regress_worker.mjs` exit 0 (0 fail / 0 skip: probe honesty,
  boundary, provider default, cpu fallback with exact +30 tick / +30/60 sim
  advance, latency smoke 1.3 ms/tick software, resident refusal, checkpoint
  validate + diverged-refuse without rewind, journal consistency, injected
  device-loss fallback to cpu with journal + monotonic tick, zero errors).
  Adjacent suites green: alpha, rounds, recovery (all 0/0). Known limit: no
  cross-tick time travel pre-VF-020 SaveCodec integration — restore proves
  validation + refusal, continuity proves no rollback.

## 2026-10-03 — Perf: VF-013/014/015 instanced mass rendering + visibility lists

Branch `perf/vf013`. Flag-guarded (default OFF) render substitution; no sim
state touched. Golden fingerprint `a80212f3…4ca4d0` verified bit-identical
with the flag OFF, ON, and OFF-twice (self-consistency). All evidence
SwiftShader software unless labeled otherwise; hardware runs unverified.
- **VF-013 — instanced small-craft rendering** (`modular/js/03-main.js`):
  eligibility (r<20, no arsenals/ancients/broods/tenders/shields/warp),
  per-ship order-exact emission (plumes → hull → heat → selection), two-pass
  capital-first ordering, damage variants via the same `hullSprite(s)` call
  (no shared undamaged sprite). `02-renderer.js`: additive `blitSpriteDirect`
  / `rectDirect` / `drawInstancedSprites` / `drawInstancedRects` (existing
  texture/batch/vertex primitives only; world quads pass through the live
  canvas transform; null-safe; no batch refs held).
- **VF-014 — projectile/effect instances**: simple bodies in `rounds[]`
  order; crystal fallback, beams/specials/hitEffects keep reference draws.
  Canvas2D uses reference-verbatim fills (precomputed quads rasterize
  differently there at large world coordinates — proven by I4 probes);
  WebGPU batches bit-identical vertices (proven bitwise post-fp32).
- **VF-015 — conservative visibility lists**: `shipFullExtent` /
  `extentVisible`; bounded visuals take conservative margins (rim-only
  extras); unbounded visuals (seeker path trails, move-order lines) take
  reference-exact culling. No false negatives (108/108 ships + rounds).
- Gates: `tools/regress_instancing.mjs` — canvas pixel parity bit-exact
  0/0/0 at close/mid/far, damage-sprite identity, capital art retained,
  no render regression (instanced 0.40–0.50 vs 0.48–0.75 ms/frame),
  golden triple-match. WebGPU snapshot residual ~40px (frac ~3e-4)
  recorded as rasterizer noise (vertices proven identical, atlas clean,
  captures stable); hardware verification pending.

## 2026-10-03 — Perf: VF-023 ordered impact protocol + VF-024 ballistic slice + VF-025 plain family + VF-026 topology bake

Branch `perf/vf023-vf026-combat`. Additive observe-only combat journal over the
reference tick path; no RNG, order, damage, timestep, faction, shield, voxel,
or balance change. Golden fingerprint `a80212f3…4ca4d0` verified bit-identical
post-change (golden --expect, regress_rounds C3, in-suite I1+I3 including a
forced-overflow run). All evidence SwiftShader software unless labeled otherwise.
- **VF-023 — ordered impact protocol + overflow replay** (`modular/js/03-main.js`,
  appliers `_scratch/apply_vf023*.py`): compatibility ordering key
  (epoch, tick, processingOrdinal, contactOrdinal, phase, seq) with physical
  time-of-impact recorded separately; plan §10 F3 event schema (projectile /
  candidate IDs + generations, hull / shield revisions, segment, weaponKind /
  energy / flags); bounded buffer with chunked drain + replay from the immutable
  per-tick list (never drop; 208 overflows exercised, produced == committed);
  exactly-once commit set (fresh == 0 on replay; fault-injection replay
  re-commits exactly one remainder, journal-only). Two real bugs found by the
  suite and fixed pre-merge: a phase-major key flagged normal blast
  continuations (key is now wall-time-major), and endTick archived without
  clearing (double-archive). New gate `tools/regress_impact.mjs` (30 checks).
- **VF-024 — GPU ballistic candidate slice**: conservative rock / ship / debris
  candidate generation with the exact host rayShield / traceHullWide / segCircle
  semantics; the host retains final selection and every detailed handler.
  256 live-state parity checks, 0 mismatches, fully deterministic.
- **VF-025 — weapon families**: plain rounds first (`plain` candidate status,
  live commits in the golden battle); pd / seeker / biter / drone / special /
  hull stay on the reference path with per-family commit counters.
- **VF-026 — topology / damage-bake tracking**: revision-keyed host cache
  (occupancy + vox.version; 8/8 identical to the CPU reference) plus
  damage-bake pending / resolve tracking (0 live hulls pending at flush —
  never undamaged-while-pending); presentation unchanged.
- Verified: regress_impact 30/30 (0 fail / 0 skip), regress_rounds 0 fail /
  0 skip, regress_alpha 0 fail / 0 skip, golden --expect match a80212f3…4ca4d0;
  node --check clean on modular + suite.

## 2026-10-03 — Perf: VF-021 compact motion bridge + VF-022 resident render state

Branch `perf/vf021-bridge`. Motion keeps GPU buffers across ticks, uploads
dirty/sparse spans, and returns a compact 25-float view per actor covering
every host consumer; a persistent on-GPU view buffer plus one reusable
host render-view buffer (8 floats/ship) serve mass rendering with no per-pass
pose copy. No simulation, render, production, projectile, timestep, faction,
shield, voxel, or balance change. Golden fingerprint `a80212f3…4ca4d0`
verified bit-identical post-change (in-suite B5 + `regress_rounds` C3) and
`regress_alpha` / `regress_obstacles` / `regress_recovery` all exit 0.
All evidence SwiftShader software unless labeled otherwise.
- **VF-021 — compact motion bridge** (`modular/js/01-compute.js`, additive):
  `project_view` kernel (`modular/js/shaders/bridge.wgsl`, source-of-truth
  gated) compacts the final resident buffer to 25 floats/actor (pose,
  attitude, steering, full shield banks, ID); `motionCompact()` runs the
  identical passes then reads back only the view (26.0% of full readback).
  Sparse uploads go to a dedicated staging buffer (never a kernel target —
  the motion buffers ping-pong, so input-diffing them directly leaves stale
  output floats; found via self-test failure, fixed before GREEN) with a
  device-local copy into the sim buffer; per-tick upload/readback/saved
  bytes counted into engine metrics + `perfRecorder`. `motion()` default
  path keeps identical semantics (sparse image is byte-exact). Compute-tick
  fallback chain: compact → full → reference, every downgrade recorded.
  Telemetry ring (cap 16) + `bridgeStatus()` / `verifyCompact()` /
  `bridgeFixture()` test surface; explicit 9-entry CPU consumer coverage
  (`CONSUMERS`) pinned against the VIEW layout.
- **VF-022 — resident render state**: persistent on-GPU view buffer
  (re-projectable via `projectLastView()` without re-simulating) and one
  reusable host render-view buffer rebuilt once per committed tick on both
  GPU (`computeTick`) and CPU (`step`) paths; exactness verified per tick
  in `bridgeReport()`. Direct sim→render buffer binding stays pending a
  shared compute/render device (VF-010/VF-028) and is labeled as such.
- **Gate `tools/regress_bridge.mjs`** (exit 0, 0 fail / 0 skip): B0 engine
  attach, B1 counter hooks + 25-slot consumer coverage + 9-consumer audit,
  B2 bit-identical full-vs-compact parity (same resident buffers),
  B3 30 live GPU ticks (readback 26.0%, total transport 62.9% of full
  roundtrip, sparse upload bounded by the exact per-tick full image),
  B4 render-view exact (323/323 ships), B5 golden unchanged, B6 WGSL
  source-of-truth, B7 zero errors. Transport measured per-tick in-page
  (population churn accounted exactly).

## 2026-10-03 — Perf: VF-019 engine boundaries + VF-020 SaveCodec (new modules + gate, one additive hook)

Branch `perf/vf019`. Pure extraction + save format; no simulation, render,
production, projectile, timestep, or balance change. Golden fingerprint
`a80212f3…4ca4d0` verified bit-identical post-change (`golden_rounds --expect`
match) and `regress_alpha` 0 fail / 0 skip. All evidence SwiftShader software
unless labeled otherwise.
- **VF-019 — pure engine/state/command boundaries**: new `modular/js/04-engine-core.js`
  (+ `.d.ts` TS-first interface) with command constructors/validators
  (move/attack/spawn/deploy mirroring `orderAt`/`spawn`/`deployAt`), snapshot
  canonicalization, committed-tick descriptor, and ship/group/site entity-ref
  + resource-key conventions. DOM-free (gated). The `03-main.js` entrypoint
  stays the compatibility facade; all `__test` hooks keep working.
- **VF-020 — SaveCodec** (`modular/js/05-save-codec.js` + `.d.ts`): `VF-SAVE`
  schema 1 / game-versioned battle snapshots — seed/RNG, factions, campaign
  sites, timers, stable IDs + mount generations, ships, full shield banks,
  voxel instances + per-type template bases (guns/massProps/mounts intact),
  projectiles, wrecks (`vox === model` preserved), orders, pending actions,
  wing counters, closure extras (warp/nextWave/zone/serials/campaign/director).
  Capture at a committed tick (paused + CPU idle); derived indices (shipsById,
  roster, spatial grids, claims) reconstructed on load, never serialized.
  One additive `__test.__save` accessor hunk in `03-main.js` (scalar/mapping
  setters only; zero logic change); monolith rebuilt via `tools/build_monolith.py`.
- **Gate `tools/regress_save.mjs`** (exit 0, 0 fail / 0 skip): U1 boundary +
  DOM-free checks, U2 synthetic round-trip (byte-identical re-encode, refs,
  typed arrays, generations), U3 malformed inputs (coded `VF_SAVE_*` errors),
  U4 v0→v1 migration + future-schema rejection, L1 live committed-tick
  round-trip, L2 load smoke (finite + clean roster audit), L3 strict
  continuation (reset+apply+600 ticks fingerprint-identical across arms).

## 2026-10-03 — Perf: VF-016/017/018 (spatial: static revision + grid comparison + island repair)

Branch `perf/vf016-vf018-spatial`. Host-only, behavior-preserving
(`modular/js/03-main.js` + new gate suite; no GPU-path, render, production,
projectile, timestep, or balance change). Golden fingerprint
`a80212f3…4ca4d0` verified bit-identical pre/post (`golden_rounds --expect`).
All evidence SwiftShader software unless labeled otherwise.
- **VF-016 — static broadphase revision + swept candidates**: `StaticGrid`
  gains `revision`/`count` (bumped per `build()`; world geometry is still built
  once per revision in `triadMakeWorld`); new `staticSweptCandidates()`
  conservative swept-bounds query used by the unchanged `staticHit()` (same
  arithmetic, same order, same strict-`<` first-wins tie rule, now documented
  as deterministic); new test-only `bruteStaticHit()` exact reference.
- **VF-017 — dynamic grid comparison**: `Grid` gains `builds`/`maxOccupancy`/
  `totalCandidates`/`lastCandidates` instrumentation (no iteration change, no
  truncation — storage is never capped); new `CompactGrid` count/prefix-sum/
  scatter implementation with the same build/near contract and insertion-order
  preservation; new `benchmarkGridLayouts()` harness comparing candidate sets
  exactly at dense/sparse densities and 64/220/360 size-class cells.
- **VF-018 — contact-island safety repair**: `validateCommittedMotion()` keeps
  its existing scan policy and now routes repair through
  `repairContactIsland()` — full connected-component island under the solve
  predicate, scoped solve with char-identical pairwise math and ships order,
  snapshot + global-`separateShips()` fallback that is bit-identical to the
  pre-VF-018 repair (never worse than the baseline); new
  `safetyScans`/`safetyIslands`/`safetyIslandShips`/`safetyFallbacks` counters
  plus `spatialStats()` and `root.__spatial` hooks.
- New gate `tools/regress_spatial.mjs` (S0 hooks RED-first; S1 static coverage
  grazing/fast-sweep/giant/boundary/warp with no missed candidates vs the
  brute reference; S2 tie determinism; S3 dense/sparse grid parity; S4 live
  dense-pile/capital-fighter/zero-distance island repair with never-worse
  residuals, fallback/global equality, determinism, and bit-exact restore; S5
  instrumentation; S6 zero errors): exit 0, 0 fail / 0 skip.

 ## 2026-10-03 — Perf: VF-011 oversubscribed-atlas pinning (safe submit boundaries + fallback + versioning)
 Branch `perf/vf011`. Renderer-only (`modular/js/02-renderer.js` atlas paths:
 `texture()` / `newPage()` / `beginFrame()` / `endFrame()`): fixed 1/60
 timestep, faction / weapon / shield / voxel / wreck / production / refit /
 warp / manual / offscreen rules, ordered CPU iteration / RNG / spawn / shield
 order untouched; golden fingerprint `a80212f3…4ca4d0` bit-identical. All
 evidence SwiftShader software unless labeled otherwise.
 - **R3 fix — page pinning + safe submission boundaries**: pages referenced by
   the current unsubmitted frame are pinned (`pin()` on every `batch()` /
   `texture()` hit / upload); oversubscription submits the recorded batches
   first (`flush()` → `submitPass(false)`, MSAA first-pass resolve preserved,
   later passes render direct-to-target with load/store), then evicts only
   reclaimable (unpinned, LRU) pages (`reclaim()`). The LRU recycle that
   clobbered current-frame geometry is gone; `drawCalls` now counts flushed +
   final batches.
 - **Exhaustion fallback**: `texture()` returns `null` instead of throwing
   mid-frame when no page is reclaimable; `drawImage()` records an untextured
   solid quad (`fallbackQuad()`), `fillText()` / gradient `paint()` degrade
   silently with counters — ships never vanish and the frame never drops to
   Canvas 2D. New cumulative stats `atlasFlushes` / `atlasFallbacks` /
   `atlasEvictions` (surfaced via `__graphics.status()`), plus `atlasDebug()`.
 - **Mutable-image versioning**: entries store `image.__vfAtlasVersion`;
   `invalidate(image)` forces re-upload after an in-place canvas repaint.
 - **Gates**: `_scratch/repro_atlas_vf011.mjs` fails pre-fix (R3 + throw +
   stale-hit, exit 1) and passes post-fix (9/9, exit 0); new
   `tools/regress_atlas.mjs` exit 0 (over-capacity 960-sprite frame with
   flush + full vertex submission, blend-order preservation, fallback,
   versioning, close/mid/far camera sweep on WebGPU, golden `--expect` match,
   zero page errors; software).
 - No `GpuContext` signature changes (`create(ctx?)` / `dispose()` contract
   untouched); monolith rebuilt + `tools/build_manifest.json` regenerated.

## 2026-10-03 — Perf: VF-012 (WGSL extraction, byte-identical)
Branch `perf/vf012`. Extracted the `MOTION`/`TOPOLOGY` WGSL verbatim to
`modular/js/shaders/motion.wgsl` + `topology.wgsl` (UTF-8, LF, trailing
newline). Zero edits to `modular/js/01-compute.js`, `02-renderer.js`,
`03-main.js`, or `tools/build_monolith.py` — the embedded literals stay the
runtime source; the `.wgsl` files are the auditable mirror. New build step
`tools/embed_wgsl.mjs` (`--check` verifies decoded literals == files,
`--write` regenerates the two const lines only on drift; round-trip
`decode(encode(x))==x` verified for both shaders). New gate
`tools/regress_wgsl.mjs`: 43 pass / 0 fail (file hygiene, generated-code
equivalence, motion/topology bind-group layout equivalence binding-by-binding,
entry-point wiring, uniform sizes Params 64B / P 16B / Job 32B / STRIDE 96,
static balance checks; `naga` + browser GPU compile clearly SKIPPED —
real-GPU coverage stays with the browser suites). Identity proofs: `const
MOTION=`/`TOPOLOGY=` lines untouched in `01-compute.js` (0 diff lines);
WGSL decoded from HEAD monolith == rebuilt monolith == `.wgsl` files.
Golden `tools/golden/rounds_cpu.json` untouched.

## 2026-10-03 — Perf: VF-010 shared GPU context (GpuContext + ownership + loss guard)
Branch `perf/vf010`. No simulation change: fixed 1/60 timestep, faction /
weapon / shield / voxel / wreck / production / refit / warp / manual /
offscreen rules, ordered CPU iteration / RNG / spawn / shield order untouched;
golden fingerprint `a80212f3…4ca4d0` bit-identical. All evidence SwiftShader
software unless labeled otherwise.
- **GpuContext** (new class inside `modular/js/01-compute.js`, exported as
  `VoidfrontCompute.GpuContext` + `isGpuContext`): owns adapter / device /
  feature negotiation, the device-lost forwarding list, and lifecycle
  (`create` / `onLost` / `loseDevice` / `dispose`, unique `id` per context).
- **Compat factories**: `ComputeEngine.create(gpu)` keeps the legacy
  owned-device path; `create(ctx)` / `create(gpu, ctx)` borrows the injected
  context. Same for `GPUCanvas2D.create(canvas[, ctx])` (falls back to a fresh
  owned context, then to the legacy adapter path when `GpuContext` is absent).
  `dispose()` releases the engine's own resources and destroys the device
  only when the engine owns its context — borrowed devices survive, so
  switching one backend never kills the peer backend's device.
- **Loss injection + no-reset-loop guard** (`modular/js/03-main.js`):
  `__compute.loseDevice()` / `__graphics.loseDevice()` route via the new
  engine `loseDevice()` hooks; consecutive-loss counters per backend fall back
  once to CPU / Canvas without touching world state and pause re-selection
  after 3 losses inside 60 s (success resets the counter; `force` bypasses).
  Status hooks expose `device.contextId`, `contextId`, and `lossGuard`.
- **New gate** `tools/regress_context.mjs`: G1 contract shape; G2 all four
  backend combos; G3 peer-device preservation across switches; G4 injected
  loss recovers to fallback with no rewind and no loop; G5 borrowed dispose
  never destroys (spy 0) while owned dispose destroys once. Verified
  `context regress: 0 fail, 0 skip`, `golden_rounds --expect` match,
  `regress_alpha` + `regress_rounds` 0 fail / 0 skip (software).
## 2026-10-03 — Shipping track VF-030/031/032/033/034 (docs, reproducible build, packaging scaffold, qualification)
Branch `perf/vf030-vf034-shipping`. No game-code change: `modular/js/*`,
`modular/index.html`, and `Voidfront_Ancients_Ascendant.html` untouched;
golden fingerprint `a80212f3…4ca4d0` unaffected. All evidence SwiftShader
software unless labeled otherwise; no governor change (500/1,000 intact).
- **VF-030 — public-source readiness docs**: root `README.md`,
  `CONTRIBUTING.md`, `SECURITY.md`; `LICENSE_DEFERRED.md` placeholder that
  explicitly defers the MIT-vs-GPLv3 choice to the owner with a readiness
  checklist (no `LICENSE` added, no publication, no history rewrite);
  `docs/ARCHITECTURE.md`, `PERFORMANCE.md`, `FIDELITY.md`, `RELEASING.md`;
  `docs/DEPENDENCY_AUDIT.md` (zero runtime deps; `puppeteer-core` Apache-2.0
  tooling-only; `tools/package.json` ISC placeholder flagged) and
  `docs/SECRET_AUDIT.md` (no credentials/keys/PII; sole `token` hits are an
  in-memory probe-generation counter); `.github/` functional CI (software
  SwiftShader, labeled) + issue/PR templates.
- **VF-031 — reproducible build + parity**: `tools/build_monolith.py` gains
  `--check` (exit 1 on stale artifact), `--manifest`, `--output`, with
  LF-normalized I/O so Windows/Unix builds are byte-identical (the old
  default wrote CRLF on Windows) and a fixed INPUTS table later build steps
  (e.g. VF-012 WGSL) can extend. Committed `tools/build_manifest.json`
  SHA-256 parity record; `--check` exit 0 against the committed monolith.
  Both-entrypoints gate verified: `regress_alpha` 0 fail / 0 skip on
  `modular/` and on the monolith served as `index.html` (pristine-HEAD
  worktree, ports 8745/8746), plus `golden_rounds --expect` fingerprint match.
- **VF-032 — thin desktop scaffold**: `electron/` (`package.json`,
  `main.js`, `preload.js`, `README.md`) — packaging only, zero runtime
  dependencies, security-first defaults (context isolation, sandbox, no Node
  integration, restricted navigation, minimal preload bridge); no speed
  claim; save integration explicitly pending VF-020 `SaveCodec`.
- **VF-033/034 — qualification docs**: `docs/ALPHA_ENVELOPE.md` (measured
  SwiftShader state + hardware/save/package/soak/license blockers) and
  `docs/LARGE_BATTLE_GATES.md` (tier promotion gates; governors unchanged).

## 2026-10-03 — Remaining-work handoff (docs only)
- `docs/VOIDFRONT_REMAINING_WORK_HANDOFF.md` — full handoff for the 25 open
  master-plan items (VF-010 → VF-034): current verified state, tooling map, run
  rules (foreground suites, golden fingerprint, monolith rebuild), per-item next
  steps + gates, recommended sequencing (next assignment: VF-010 shared GPU
  context + VF-011 atlas pinning), owner decisions needed (license choice;
  hardware-GPU machines), standing fidelity constraints.
- Master plan + original agent handoff now in-repo: `docs/VOIDFRONT_MASTER_PLAN.md`,
  `docs/VOIDFRONT_AGENT_HANDOFF.md`.

## 2026-10-03 — Perf: VF-005–VF-009 (roster counters, reusable staging, projectile compaction + pool, revisioned obstacle uploads)
Second assignment from the master plan (branch `perf/vf005-vf009-lowrisk`, pre-change baseline `acd1cb8` / tag `pre-vf005`; merged to `main` fast-forward 2026-10-03). Behavior-preservation gate: `regress_rounds` golden fingerprint `a80212f3…` identical pre/post change (CPU, SwiftShader software env).
- **VF-005 — shared roster / production counters**: incrementally maintained
  `unitRoster` (alive fighter counts + alive bastion Sets per team); `countFighters()`
  O(1) copy from the roster (10-tick cadence and all readers untouched);
  `machineConstruction()` bastion cap + near-objective scan read the roster (same
  filters and short-circuits; same-tick visibility preserved by Set-insert at spawn);
  roster cleared at all **9** wholesale fleet-discard sites (reset/lab/trial loaders).
  Test-only `__test.rosterAudit()`; new gate `tools/regress_roster.mjs` (3300-tick
  opening parity, machine scenario parity incl. ≤3-bastion rule, finite invariants).
- **VF-006 — reusable compute staging + scratch buffers** (`modular/js/03-main.js`):
  per-tick compute job records recycle from `computeJobPool` behind the existing
  `inFlight` settle gates (guards cited: pump/step/reprobe); shield snapshots refresh
  in place via `refreshShieldSnapshot` (read-only consumers proof: pack / reference
  integrate / fallback all read, none write); goal objects write into a per-job
  `goalSlot`; finite-field validation list hoisted to `COMPUTE_FINITE_FIELDS` +
  `computeFieldsFinite` (no per-ship closure/array alloc); 11 fresh `[]` query-sink
  call sites replaced with 9 dedicated scratch buffers (`scanScratch`,
  `clearScratch`, `staticScratch`, `blastLineScratch`, `debrisTraceScratch`,
  `overlapScratch`, `interceptScratch`, `droneContactScratch`,
  `biterContactScratch`); full 62-site `.near(` audit — no real nested-reuse bug
  existed; the two structural near-misses got distinct buffers. Test-only
  `__test.forceComputeRecovery()` + throw point; `state()` now exports `tick`.
- **VF-007 — stable projectile compaction**: the three `rounds.splice(i,1)` sites in
  `updateRounds` replaced with `_gone` tombstones + one stable in-place compaction
  before `flushDamage()`; interception sweep still scans full length; `emitFragments`
  96-cap count ignores tombstoned/intercepted fragments. `rounds.splice` 3 → 0.
- **VF-008 — generation-safe projectile pool**: dead rounds quarantine for ~1 sim-second
  in `roundsRetired`, then recycle through `roundPool` (cap 4096) at the next
  `updateRounds` compaction; all **13** creation sites wrap in `pooledRound(...)`;
  reuse scrubs 74 lazily-written fields + `physical/mass/bounces` so `initRound`
  fully re-runs (fresh path byte-identical); the only three holders that can outlive
  a tick (terran/escalation/ancient mount targets) get generation captures + guards
  (`m.targetGen`). Test-only `__test.poolStats()`; new gate `tools/regress_pool.mjs`
  (heavy battle: 2,303 reuses; golden parity + warmed-pool self-consistency pass).
- **VF-009 — static-obstacle revisioned uploads** (`modular/js/01-compute.js` +
  `modular/js/03-main.js`): `ComputeEngine.motion()` skips the rockBuffer write when
  the caller's `rockRevision` and obstacle count both match the last upload. Safe
  because `obstaclePacked` is written only by the repack block and the revision
  strictly increases on every repack (identity alone is not trusted). New counters
  `metrics.rockUploads/rockUploadBytes`; host bumps `simulation.rockRev` in
  `computeObstacles()` and passes it at both motion call sites. Gate
  `tools/regress_obstacles.mjs`: 720 GPU ticks with only the 2 legitimate uploads
  (600 idle ticks frozen at baseline), reset re-upload 2→3 at identical obstacle
  count, invariants finite.
- New gates committed: `tools/regress_rounds.mjs` + `tools/golden_rounds.mjs` +
  `tools/golden/rounds_cpu.json` (captured pre-change), `tools/regress_recovery.mjs`,
  `tools/regress_roster.mjs`, `tools/regress_pool.mjs`, `tools/regress_obstacles.mjs`.
  All suites green, 0 fail / 0 skip: alpha, imperium, probe, rounds, recovery, roster, pool, obstacles.
  Evidence pair: pre-change `tools/perf_evidence/20261003-1249*-acd1cb8.json`,
  post-change `20261003-1331*-1be8a64.json`; comparison, environment and limitations
  in `docs/VF005_VF009_STATUS.md`.

## 2026-10-03 — Perf foundation: VF-001–VF-004 (inventory, portable harness, bounded recorder, probe isolation)
First assignment from the master plan / agent handoff (`65d0735` reviewed baseline → `9a48df5` HEAD + 9 commits). Branch: `perf/vf001-vf004-foundation`. No weapon/AI/timestep/ordering changes.
- **VF-001 — baseline & fidelity inventory** (`docs/BASELINE_INVENTORY.md`, docs only):
  pins baseline vs HEAD with all 9 commits, inventories factions / weapons (`WEAPONS`,
  `IMPERIUM_WEAPONS`, `ESC_GUNS`, PD/beam ammo) / 4-bank shields / voxel destruction /
  production governors (500/1000 fighter checks) / three-system travel / controls /
  prefs-only persistence (no campaign save — stated as a negative) with `file:line`
  citations, plus the 5-fixture manifest and a HEAD-deltas note. Citations re-verified
  against the current tree.
- **VF-002 — portable + honest regression runner** (`tools/harness.mjs` new;
  `tools/serve.mjs` gains `VF_PORT` + documents no-store): `CHROME_BIN` /
  `VF_BASE_URL` env with clear errors, readiness predicates instead of fixed sleeps,
  separate ACTUAL compute vs ACTUAL render backend reads, adapter probe
  (rdna-3 disclosed here), and software-vs-hardware labeling — SwiftShader runs are
  never passed off as hardware GPU. `regress_alpha.mjs` (25 checks) and
  `regress_imperium.mjs` (18 checks) ported to the harness with check-parity audited
  (no dropped or weakened checks).
- **VF-003 — bounded perf recorder + fixtures** (`perfRecorder` in `03-main.js`,
  `__test.perf(on)` hook, `tools/perf_fixtures.mjs` + `README_FIXTURES.md`):
  opt-in (off by default, zero-cost when disabled), fixed-capacity 512-sample rings,
  p50/p95/p99/max per stage over `step`, `frameSteps`, `computeTick`, `hostPrepare`,
  `pack`, `motionAwait`, `apply`, `validate`, `flushTopology`, `flushDamage`,
  `updateRounds`, `updateWrecks`, `renderScene`, `endFrame`, `updateHUD` +
  `safetyRepair` counter. Fixtures (opening / dense-fleet / projectile-heavy /
  machine-production / destruction) now arm the recorder per fixture and store the
  raw report in `evidence.stageStats` (harness never recomputes percentiles).
  `01-compute.js` gains honest split timing: `motionSubmitMs` / `motionWaitMs` /
  `topologySubmitMs` / `topologyWaitMs`; `dispatchMs`/`readbackMs` keep their exact
  previous values and are now commented as NOT pure GPU time.
- **VF-004 — isolated auto-probes** (`maybeReprobeGPU` + `__test` hooks,
  `tools/regress_probe.mjs`): probe runs under `probeIsolation` (no warp transfers,
  no hull-effect damage), with a pre-prepare snapshot of 24 per-ship fields
  (scan/target/aim/pass/warp/route/order/…) restored synchronously before the GPU
  await — real ticks interleaving during the await are never reverted; seed, claims
  and war counters restored; stale async results discarded by epoch guard;
  `reset()`/`selectSimulation()`/`disposeCompute()` invalidate trial state. Probe
  suite (8 checks): paused-world state invariance (ships+rng+counters identical over
  a 923-ship world), trial settle, full-path actor count, reset invalidation,
  reset-during-probe race.
- **Verified (this tree, headless Chrome 154 + SwiftShader — SOFTWARE):**
  `regress_probe.mjs` 8/8 PASS 0 skip (after fixing a suite pause-ordering bug and a
  game-side prepare-churn restore gap found by the first run — `_scratch/run_probe.md`);
  `regress_alpha.mjs` 25/25 PASS (CPU invariants + WebGPU 600 steps, both backends);
  `regress_imperium.mjs` 18/18 PASS; all 5 perf fixtures (`opening`, `dense-fleet`,
  `projectile-heavy`, `machine-production`, `destruction`) exit 0 with
  `stageStats.<fixture>.enabled: true` and populated stage rings
  (`tools/perf_evidence/`); monolith rebuilt via
  `tools/build_monolith.py`. Hardware-GPU performance remains UNVERIFIED; no
  performance-based default changes were made. Rollback: branch
  `perf/vf001-vf004-foundation` (VF-005+ deliberately not started — first-assignment
  scope).

## 2026-10-03 — Gilded Covenant: 40K Imperial Navy armament + gothic hulls
- Unique weapon per ship class via new `IMPERIUM_WEAPONS` table + faction-first
  `armamentFor()` (`03-main.js`): Fury Avenger bolt cannon, Pyre Hellstorm bombs,
  Psalm light macrocannons, Crusader macrocannons, Cathedral battle macrocannons,
  Basilica Nova cannon, Reliquary storm bolters, Throne nova cannon, Throne-bastion
  graviton bombards, Judgement cyclonic rail. All within ±15% of base balance.
- Unique turrets: `IMPERIUM_PD_AMMO` flak sponson bursts + `IMPERIUM_BEAM_AMMO`
  Adeptas lance (shield 1.30) wired through `fireTerranBattery`, `traceTerranBeam`
  and the `weaponInfo` HUD (flak sponsons / adeptas lance batteries, never
  Guardian CIWS / Solace for Imperium).
- Signature escalation batteries: Nova cannon, Melta torpedo tube, Adeptas lance
  (beam), Graviton pulsar, Hellstorm bomb rack (`ESC_AMMO`/`ESC_GUNS`), with
  multi-gun `escalationLayout` for Imperium (battleship 2×nova+lance, flagship
  3×nova+2×lance, bastion graviton+lance, destroyer melta+macro, …) and an
  `IMPERIUM OF MAN BARRAGE` profile blurb. Faction descriptor refreshed to match.
- Gothic cathedral hulls in `shapeCell` for every class: fighter tail-fin, bomber
  bomb-bay + pylons, escort buttress fins + needle/mast spires, battleship/
  flagship hammer prow + aft spires + throne ziggurat, carrier aft tower, bastion
  shrine blisters, spear barrel shroud. Carrier trench and ENGINE surfaces untouched.
- New `tools/regress_imperium.mjs` (15 checks) + `templateStats` probe on `__test`.
- Verified: new suite 15/15 green (was 8 FAIL red pre-fix), existing
  `tools/regress_alpha.mjs` 23/23 green, both backends clean, zero console errors.
  Monolith rebuilt via `tools/build_monolith.py`.

## 2026-10-03 — Covenant brawl doctrine + launcher no-cache
- Gilded Covenant capitals no longer park at standoff range: Imperium team-0 ships
  (now including carriers) with a live target drive to `t.r+320` with no stop
  (`BRAWL / …` aiMode) instead of halting at `.34×range`. Patched identically in
  both mirrored movement paths (`moveShip` CPU + `prepareComputeRecord` GPU-prep);
  all other factions byte-identical behavior.
- `modular/launcher.py` now sends `Cache-Control: no-store` so browsers never run
  a stale cached `03-main.js` after an update (stale JS looks exactly like
  "the new stuff isn't there").
- New suite check `imperium capitals brawl forward` (isolated duel probe).
- Verified: imperium suite 16/16 green, alpha suite 23/23 green (both backends),
  zero console errors. Monolith rebuilt.

## 2026-10-03 — Covenant hunt + flank (majors stop parking)
- Root cause of parked majors: without a target, carrier/flagship/bastion/spear
  never ran the SEEK hunter block (it was `LINE_SHIPS`-only) and sat at fixed
  site offsets with `stop:true` (carrier 2050, bastion 2480 out).
- Imperium heavies (flagship/bastion/carrier/spear, team 0, non-defend doctrine)
  now join the SEEK hunter block: they chase the nearest enemy capital within
  seek range instead of parking at the objective site. Other factions untouched.
- Brawl upgrade (both mirrored paths): charging Imperium ships run engines 25%
  hot (`cruise*=1.25`) and steer for a per-ship flanking lane (`(id%4-1.5)*220`
  perpendicular offset), so the line wraps around the target instead of stacking
  nose-to-tail behind it.
- Verified: imperium suite 16/16 green (incl. live BRAWL sample), alpha suite
  23/23 green (both backends), zero console errors. Monolith rebuilt.

## 2026-10-02 — Perf pass 1: broadphase hoists, allocation removal (no measurable win)
- `Grid.near` / `StaticGrid.near` (`03-main.js:194`, `:200`): hoisted the four cell bounds
  (previously re-evaluated in every loop *condition*) and, for `StaticGrid`, the four query
  edges that were recomputed once per *candidate* rather than once per query.
- Membership tests on array literals hoisted to module `Set`s — `CARRIER_CLASSES`,
  `LINE_SHIPS`, `MAJOR_HULLS`, `REPAIRABLE`, `HEAVY_KINDS`, `BIO_KINDS`. These literals sat
  inside per-ship/per-tick loops (`machineConstruction`, `scanTarget`, `ancientTarget`,
  `updateHumanArsenals`, `nearestRepair`, `drawEscalationRound`, `drawOrdnance`).
- `machineConstruction` ran `ships.filter(...).length` twice per ship per tick — O(N²)/tick
  with a throwaway array. Replaced with early-exit counting loops (same predicate, same bound).
- `updateLivingHUD` walked `ships` four times per frame and allocated three arrays, all read
  only for `.length` (plus one `reduce`). Now one accumulation pass.
- `drawStrategicUnits` evaluated the 3-division `visible()` cull before the cheap `r>5` test
  that rejects most capital ships anyway; guards reordered.
- **Measured result: no certifiable win.** Interleaved A/B (4 paired trials, `tools/ab_perf.mjs`)
  gives `simMsPerTick` +7.3%, `renderMsPerFrame` −13.5%, `hudMsPerCall` −26% — but within-trial
  spread was ±25% on every metric, and the host's load average was ~15 throughout, so none of
  these is distinguishable from noise. The changes are landed for the allocation reduction
  (which is a static fact) and for code clarity, NOT on a measured speedup.
- Correctness: ship count after 720 ticks is byte-identical between old and new (367 = 367)
  in the same paired run; regression 23/23, zero console errors, both backends.
- Measurement caveat recorded in `docs/PERF.md`: `tools/perf_bench.mjs`'s committed baseline is
  currently unusable — the same code measures 1.04 ms and 2.74 ms depending on host load.

## 2026-10-02 — Debris clears in 3 seconds
- Debris lifetime default lowered 20s → 3s, and the DEBRIS CLEANUP slider range
  extended from 15–30s down to 3–30s so 3s is reachable without removing the control
  (`03-main.js:227` default, `:251` slider clamp, `:265` markup, `:4623` persisted-prefs
  clamp — the last one would otherwise have silently pinned returning users to 15s).
- The tail fade now scales with the lifetime via `debrisFadeSeconds()`: `min(2, seconds*0.5)`,
  so a 3s lifetime fades over its final 1.5s instead of spending 2 of its 3 seconds
  semi-transparent. At 20s and above the fade is unchanged at 2s.
- Time still follows simulation speed and freezes on pause; re-fracturing a wreck still
  cannot renew its timer; ships and casualty totals are unaffected.
- Verified headless: 23/23 checks green (5 new debris assertions added to
  `tools/regress_alpha.mjs`, confirmed failing against the previous build first).

## 2026-10-02 — Alpha Centauri contested triad
- Alpha Centauri reduced from 8 neutral sites to 3: CENTAURI WEST GATE (Earth's
  warp entry from Sol), CENTAURI CONCORD (central command, system heart),
  CENTAURI EAST GATE (attacker tide's warp entry from Nidus). Removed: Rigil
  Forge, Proxima Watch, Toliman Anchorage, Pelagos Harbor, Meridian Relay,
  Terminus Redoubt.
- Site tables renumbered 27 → 21 sites; ids 0 (GAIA SHIELD), 6 (central
  command) and 16 (HIVE SPIRE) preserved for existing trials/diagnostics.
- New ALPHA_TRIAD set: both factions' fleet AI scores the three strongholds as
  objectives from the first tick — Earth fleets stage at the west gate,
  attacker fleets at the east gate, central command weighted highest so both
  converge on the Concord once their gates hold.
- Warp hops 0↔1 and 1↔2 now enter/exit through the gates (JUMP_ENTRIES remap);
  ancient opening fleet objective moved 10 → 8 (east gate).
- Verified headless (Chromium+WebGPU, `tools/regress_alpha.mjs`): 18/18 checks
  green — layout, chain, jump remap, CPU 1200 steps + WebGPU 600 steps clean,
  both teams contest the triad, humans lean west / attackers east, 0 console
  errors. Long-run: Earth takes the west gate, the tide takes the east gate,
  the Concord flips both ways through sim ~200.

## 2026-10-02 — Full bug-fix pass (27/27)
- All 27 defects from the six-round audit fixed and logged in `docs/BUGS.md`
  (fix table with per-item verification). Highlights: flagship nukes and the
  Starfleet shield surge now run on the WebGPU compute backend (#9/#10),
  drone-trial Ancients crash guarded (#6), generation-stamped GPU spatial grid
  (~16× fewer clear-stores, GPU path wins its speed trial) (#20), WGSL↔CPU
  parity for Imperium fighter separation and system-bounded cohesion (#17/#18),
  Spear added to escalation/crew tables (#11/#25), dead code removed (#14),
  monolith now generated by `tools/build_monolith.py` (#15).
- Verified: 14/14 regression checks, both backends, zero console errors.
