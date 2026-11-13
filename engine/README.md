# Maintained engine boundary

The shipping format-3 host and its fallback execute `simulation/kernel.js` through
`createSimulation`. The kernel is maintained source, not an AST slice of the DOM
application. Keep its fixed phase order, expression order and RNG calls stable.
`03-main.js` retains the synchronous browser implementation for archived rules,
UI integrations and independent regression comparisons. A change to shared
simulation behavior must pass the frozen full-state oracle before either path
ships. Do not regenerate the kernel by slicing the browser entrypoint.

TypeScript contracts, worker orchestration, host ownership, diagnostics and
presentation transport use strict checks. Routed systems, physics integration,
layered damage, fleet tactics and tuning have strict numeric subsystem ports.
The retained numerical kernel remains JavaScript behind typed declarations;
the internal core migration is incomplete.
The compatibility bootstrap still accepts the former control IDs; a fully
configuration-based internal core remains an open migration.
Legacy game-system dependencies are explicitly ordered in `worker/dependencies.json`.
This is a compatibility boundary, not a claim that every internal dependency is
an ES module. `ordered-store.ts` provides tested stable handles for future
migrations; authoritative ship/projectile iteration still uses canonical arrays.

## Commands

From the repository root:

```sh
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm run test:engine --prefix tools
```

The build pins esbuild and TypeScript, normalizes newlines, emits source maps and
hashes its dependency graph. Standalone builds inline the same engine, worker
catalogue and pinned Rapier WASM. No special headers, SharedArrayBuffer or network
assets are required. Full saves retain their original schema and solver state.

## Transport and lifetime

The existing transport remains the production default while the performance gate
is open. `?transport=packet-v3` selects reusable presentation storage. It sends
Float64 column updates, registers immutable assets once, revisions mutable hulls,
and keeps selected-system reports on an acknowledged inspection RPC. Sparse material blocks avoid a retained decoder binding for each damaged cell.
The older `packet-v2` query is accepted as an alias for this experimental backend.
`?transport=retained-v1` selects the experimental ordered active-record scan.
It caches child references, compiles projectile field programs, reuses publication
containers and collects detached asset cycles. Its blueprint mount programs
include inactive weapon slots and are revoked on incomplete/refitted layouts.
The first five paired runs did not clear the adoption gate; no speedup or
publication-budget claim follows from passing its correctness checks.
`?transport=lanes-v1` adds protocol-4 numeric record blocks. Shared layouts are
registered once per world generation; changed Float64 slots and explicit
deletions use masks in reusable transfer storage. References and optional
mixed-type fields retain the compatibility path. Large records use multiple
32-slot blocks. Transport version 4 does not change combat rules or save format.
This remains an experiment pending the same correctness and timing gates.
The legacy implementation now allocates child/reference sets and value maps only
when needed. A frozen-codec differential proves byte-identical packets, including
material revisions and graph churn. `?transport=legacy-eager` retains the eager
storage control for paired comparisons; it uses the same gameplay and wire data.
Numeric transport storage is separately owned and recycled; simulation storage is never
transferred. A generation reset invalidates published identities atomically.

The view store belongs to its host. Renderers and UI consume published data and
must not use it as authoritative state. Capture and command barriers always cross
the host, and save compression remains in the existing utility worker after
committed capture. Close disposes the core, ports, buffers, handlers and pending
RPC timers; a replacement world is installed only after a successful start/load.

The new packet protocol still carries compatibility records for the existing UI
and renderer. Eliminating those records requires a further consumer migration;
the current implementation does not meet the 1 ms publication budget.

## Rendering experiment

`render/pixi-probe.ts` is excluded from the production dependency graph. Build it
with `node tools/build_pixi_probe.mjs`, then run
`node tools/benchmark_render_backends.mjs`. It submits the complete existing
scene geometry through retained Pixi meshes on actual WebGL2. Adoption requires
both visual coverage and a measured CPU gain without a material GPU regression.
Unsupported GPU timings or cloud-only results cannot clear the hardware gate.

See [VF-074 verification](../docs/VF074_ENGINE_HEADROOM.md) for evidence and the
remaining performance and migration limits.

`?transport=packed-v1` adds the `trace-f64-v1` projectile presentation channel
on protocol 4. `TrajectoryFrameWriter` owns reusable numeric samples; it never
transfers authority-side sample storage. `50-weapon-feel.js` consumes its values
directly with the historical interpolation arithmetic. Entry retirement, one-
encode buffer quarantine and explicit world/dispose reset own the lifecycle.
Legacy remains the default. See `docs/VF078_TRAJECTORY_CHANNEL.md`.

The connected-room simulation now lives in `simulation/routed-systems.ts` with
explicit design/state/host ports. `simulation/tsconfig.routed.json` verifies its
ES2022-only dependency boundary. The single build graph emits the historical
script/CommonJS API through `compat/routed-entry.ts`, and the engine script API
through `compat/engine-entry.ts`. Both JS entries and source maps are generated;
rebuild through the Python distribution builder. See `docs/VF079_ROUTED_CORE.md`.


The default legacy publisher reuses its own containers and bounds returned
numeric-buffer capacity. `?publication=fresh` selects the preceding policies for
comparison. This remains a compatibility graph, with no 1 ms publication-budget
claim. See [VF-083](../docs/VF083_PUBLICATION_OWNERSHIP.md).

The viewer inspection bridge binds reports to their host, world and published
frame. Unique pending-request tokens prevent superseded cleanup or errors from
interfering with a replacement world; paused commands refresh details without
advancing simulation. See [VF-084](../docs/VF084_INSPECTION_OWNERSHIP.md).

The optional `?transport=packed-v1&view=schema-v1` decoder owns bounded object
factories and numeric-layout writers. It preserves ordinary published objects,
property order/descriptors and strict errors, and falls back to generic decoding
when CSP blocks runtime compilation. Five real 1,024-ship pairs retain
1.665–1.955 MiB less main-thread heap than the same-build generic packed view.
CPU calibration fails; the path remains opt-in. This does not remove the
compatibility graph or pass a CPU/FPS budget. See
[VF-086 evidence and research](../docs/VF086_VIEW_PROGRAMS.md).

`?transport=assets-v1` adds a version-5 envelope with separate immutable
presentation-definition ownership. Blueprints, definitions, initial ratings and
drive axes leave the hot graph; mutable material and actor state remain live.
`ViewStore` resolves cross-namespace aliases and resets both owners on replacement.
The registry stays internal to the worker, preserving the historical script API.
The legacy default remains in place: final paired results do not clear timing or
memory adoption gates. See [VF-088](../docs/VF088_ASSET_CHANNEL.md) and the
[independent Astra review](../docs/VF088_ASTRA_REVIEW.md).
