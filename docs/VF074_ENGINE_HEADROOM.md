# VF-074 engine headroom: implementation and qualification record

Correctness oracle: `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
All new measurements identify the actual checkout, dirty state, served source
hashes, complete build manifest, browser, backend, fixture and hardware. The
frozen archive is verified against all 74 original manifest inputs. Historical
goldens and earlier evidence are unchanged.

## Release status

This pass implements the maintained simulation/host boundary, safe cache and
allocation improvements, reproducible evidence tooling and experimental reusable
transport and WebGL2 rendering paths. **The full performance contract is not
met.** The new packet transport remains opt-in (`?transport=packet-v3`) and Pixi
is excluded from the production bundle. The existing transport, Canvas fallback,
naval timescale and combat rules remain available.

The code is not a complete conversion of the game to TypeScript or an ECS.
Strict TypeScript covers the new contracts, host facade, view store, diagnostics,
ordered-handle utility and transport. The authoritative kernel is maintained
DOM-free JavaScript behind a typed boundary. It preserves the original phase
order, arithmetic and RNG calls. Canonical actor arrays and historical browser
implementations remain. The packet still contains compatibility records for
existing consumers, so the final minimal presentation-only migration is open.

Qualification on Core i5-1135G7 / Iris Xe / 16 GB dual-channel / current Chrome /
native 1080p remains **unqualified**. The available machine is a cloud Xeon with a
four-core cgroup quota and software graphics. It cannot clear that hardware gate.
No responsive-renderer or accelerated-stepping result is labeled a 60 FPS pass.

## Implemented behavior and boundaries

- The authoritative kernel and shared worker/fallback runtime are maintained
  sources with explicit host dependencies. Normal builds no longer slice an AST
  out of `03-main.js`. Worker dependencies come from a checked catalogue, without
  importing the browser renderer, input or inspector modules.
- New host contracts preserve asynchronous start/load/capture/inspection,
  acknowledged commands, committed save barriers and deterministic test stepping.
  Fresh worker worlds no longer require a duplicate fleet and solver on the UI.
  Failed replacements preserve the previous host; closed hosts release ports,
  handlers, timers, simulation memory and packet references.
- Packet v3 uses recycled Float64 transport columns, prebound decode targets,
  stable asset registration, hull revisions, explicit generations and reliable
  acknowledged failure events. Authoritative arrays are never detached. Detailed
  selected-ship systems use a cold RPC instead of reports for every ship.
- Routed systems reuse network records and canonical storage lists. Shot-by-shot
  stores, energy accounting and invalidation still use live values. Physics
  integration reuses vectors, contact records and live sets without changing
  collider order, solver settings, handles or warm-start state. Rapier stays at
  0.21.0. Graphics state/quad pooling preserves emitted Float32 vertices.
- The central rule factory supplies fresh format-3 settings. Saves keep format 3
  and `fleet-warfare-v1`; older rule formats retain their original behavior.
  The specialized salvo validator now accepts the existing expansion reload
  period while preserving every cooldown and the legacy validation policy.
- Pinned esbuild/TypeScript, lockfiles, source maps, normalized newlines and hashed
  build graphs produce both distributions. The standalone embeds the worker and
  WASM without online assets or special headers. Save compression continues in
  its existing utility worker after authoritative capture.

## Measurements and decisions

The initial protocol-2 experiment used five alternating, unprofiled paired
comparisons of the same paid 1,024-ship
checkpoint. Every final full save, RNG and solver state matched. These include
RPC/transfer/decode costs and are throughput diagnostics, not display FPS.

| Pooled diagnostic | Frozen baseline | Protocol-2 candidate |
| --- | ---: | ---: |
| Step RPC median | 135.7 ms | 121.2 ms |
| Snapshot RPC median | 227.3 ms | 197.4 ms |
| Combined median | 341.9 ms | 332.0 ms |
| Combined p95 | 1,058.6 ms | 1,066.3 ms |

Large pair-to-pair variation and the slightly worse pooled tail prevent a
reliable overall improvement claim. Snapshot scans/allocations have decreased,
but publication remains far above 1 ms. **That is why packet v3 is not the
production default.** Raw per-pair arrays remain in the evidence package.

A separate 60-tick instrumented diagnostic retained all 1,024 firing ships and
2,627 paid projectiles at peak. Its worker median was 100.7 ms/tick, p95 429.2 ms.
The isolated pinned solver measured median 7.75 ms and p95 approximately 15.5 ms;
JS body publication median was 0.7 ms. Main and worker full saved futures matched
exactly. These numbers diagnose the cloud workload; they do not establish a
reference-laptop limit or a speedup against unprofiled measurements.

The full-scene Pixi 8.23.0/WebGL2 probe shares the complete existing geometry
emitter, uses retained meshes/buffers and revisioned textures, and verifies that
rendering does not change full saves. At native resolution, p95 CPU submission
was 115.3→75.5 ms in the opening and 199.3→116.6 ms in the damaged fixture. However,
the damaged candidate also stalled for 7.63 seconds and had worse total sampled
submission time. GPU timer queries were unavailable on the software backend.
Screenshots were inspected for placement, orientation, hulls and moving combat
information. This does **not** satisfy the GPU adoption gate. No production
WebGPU-to-WebGL replacement is enabled.
A separate shared-atlas trial reduced opening/damaged draw calls from 260/960 to
101/485 in one 16 MiB atlas, but lost the paused text overlay and retained a
4.72-second tail stall. Its source, screenshots and raw measurements are retained
as a rejected experiment; it is not the maintained renderer probe or shipping
backend. The established renderer's existing shared atlas remains in use.


The 15-minute damaged-fleet run exposed excessive retained material bindings in
the first compact protocol. Protocol 3 now sends sparse cell-change blocks in
the same recycled frame buffer, without a decoder binding or an index column
for each damaged voxel. Immutable geometry also publishes without live scalar bindings.
Scalar decode targets use parallel storage, and a
removed/readded scalar reuses its existing binding. The old `packet-v2` selector
remains an alias; full saves and combat rules do not change.

Five paired explicit-GC storage trials changed 131,072 material cells. Median
retained JS heap fell from about 15.97 MB to 0.094 MB, while retained array-buffer
storage fell from 6.32 MB to 3.18 MB. Every resulting material byte matched.
This synthetic result isolates the storage fix; it is not an end-to-end game
speedup or a hardware qualification. A separate sustained protocol-3 run follows
the original legacy/protocol-2 runs; their raw failures remain retained.

## Correctness, memory and compatibility

The independent frozen-oracle harness covers all 26 factions and 226 stock
designs at initialization and matched ticks, including complete saves, RNG,
Rapier state, publication and resumed futures. Two custom designs, acknowledged
manual movement and controlled structural cuts extend the first format-3 case. Existing targeted worker, living
physics, turret/workspace, portable and renderer comparisons accompany it.
Final suite results and additional long-run measurements are recorded in
`docs/evidence/VF074_ENGINE_RESULTS.json` after completion.

The frozen baseline rejects its own Free Worlds long-salvo save:
`VF_SAVE_SCI_FI ... stingDartCannon ... Free Worlds mount is invalid`.
The candidate accepts that valid save and continues identically to the frozen
uninterrupted simulation. This repaired inherited failure is recorded explicitly;
it does not repin a historical result. The new timing regression checks 480
class/weapon combinations, invalid numeric values and worker validator assembly.

The expanded rules-1/rules-2 matrix also reproduces an inherited
history-dependent Frontier/Dominion fresh-versus-restored worker divergence.
Candidate main and candidate worker each match their independently executed
frozen counterparts, including all saved fields, RNG and solver state. This is
recorded separately from format-3 main/worker parity; it is not relabeled as a
legacy fresh/restore parity pass. The historical archive continuation/pixel
checks remain unchanged.

Twenty main-fallback lifecycle cycles exercised real starts, loads, deployments,
trial/retry/return and host replacement. Retained main heap stayed near 30 MB
following warmup; MemLab 2.0.6 reported zero retained leak clusters. Worker-mode
cycles analyze the persistent UI heap separately from replacement worker heaps;
heap IDs from different VMs are never compared as one heap.

Earlier release failures remain documented in
[Fleet Warfare verification](FLEET_WARFARE_VERIFICATION.md). They are not converted
to passes by this work. Direct `file://` navigation is blocked by managed Chrome;
the portable suite loads the same standalone over loopback, goes offline and
checks both Blob worker and unavailable-worker fallback.

## Reproduce and qualify

```sh
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm run test:engine --prefix tools
node tools/serve.mjs 8742
```

Run browser commands one at a time, with `CHROME_BIN` pointing to Chrome:

```sh
VF_FLEET_TRANSPORT=packet-v3 node tools/regress_simulation_worker.mjs
VF_FLEET_TRANSPORT=packet-v3 node tools/regress_engine_oracle.mjs
node tools/benchmark_engine_pairs.mjs
VF_FLEET_TRANSPORT=packet-v3 node tools/regress_engine_lifecycle.mjs
VF_LIFECYCLE_EXECUTION=main node tools/regress_engine_lifecycle.mjs
node tools/build_pixi_probe.mjs
node tools/benchmark_render_backends.mjs
VF_FLEET_SHIPS=1024 VF_FLEET_SECONDS=300 VF_FLEET_RUNS=3 node tools/benchmark_fleet_warfare.mjs
VF_FLEET_SHIPS=1024 VF_FLEET_FIXTURE=capital VF_FLEET_SECONDS=300 VF_FLEET_RUNS=3 node tools/benchmark_fleet_warfare.mjs
VF_FLEET_SHIPS=1024 VF_FLEET_FIXTURE=ordnance VF_FLEET_SECONDS=300 VF_FLEET_RUNS=3 node tools/benchmark_fleet_warfare.mjs
VF_FLEET_SHIPS=1024 VF_FLEET_FIXTURE=terrain VF_FLEET_SECONDS=300 VF_FLEET_RUNS=3 node tools/benchmark_fleet_warfare.mjs
VF_FLEET_SHIPS=1024 VF_FLEET_WARMUP_TICKS=600 VF_FLEET_SECONDS=300 VF_FLEET_RUNS=3 node tools/benchmark_fleet_warfare.mjs
VF_FLEET_SHIPS=2048 VF_FLEET_SECONDS=900 VF_FLEET_RUNS=2 node tools/benchmark_fleet_warfare.mjs
```

Use distinct `VF_EVIDENCE_DIR` directories. Test both transports explicitly;
`VF_FLEET_TRANSPORT=packet-v3` selects the candidate in the benchmark. Set
`VF_FLEET_TRACE=1` for a separate diagnostic trace, or `VF_FLEET_PROFILE=1` for a
CPU profile. Keep these separate from unprofiled paired runs. Missing actual
presentation feedback or GPU duration is reported as unavailable and cannot
pass the respective qualification budget. The workload includes mount,
collider, projectile and damaged-hull counts; elapsed wall time and simulation
debt remain in the result, including blocked callbacks.

The reference-device release gate additionally requires the plan's CPU/GPU,
retained-memory, native-resolution and 1% real-time-progress budgets. Cloud
stability or a good callback interval alone never qualifies them. Further work
must complete the consumer projection migration, reprofile the authoritative
movement/weapon/projectile work, and demonstrate an end-to-end gain larger than
noise before enabling experimental paths. A new Rust/WASM kernel or unordered
ECS conversion has not been adopted without those parity and performance gates.

## Engineering references

The research package includes retrieved source URLs, content hashes and raw
copies. [bitECS](https://github.com/NateTheGreatt/bitECS) and
[Flecs queries](https://github.com/SanderMertens/flecs/blob/master/docs/Queries.md)
informed stable storage and caching boundaries, while their default ordering is
not substituted for Voidfront's canonical order.
[Pixi 8.23.0 batching](https://github.com/pixijs/pixijs/blob/v8.23.0/src/rendering/batcher/shared/Batcher.ts)
informed retained geometry, static/dynamic storage and pooled resource work.
[Rapier](https://github.com/dimforge/rapier) remains the pinned solver;
[MDN transfer ownership](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects)
informed the separate transport-memory lifecycle.
[Perfetto](https://github.com/google/perfetto) and
[MemLab](https://github.com/facebook/memlab) informed cross-thread trace evidence
and retained-object analysis. These references are engineering guidance, not
proof that Voidfront meets its hardware targets.
