# VF-078 projectile trajectory channel

`?transport=packed-v1` selects a dedicated trajectory representation over
protocol 4. Every committed point retains its original `t`, `x`, `y`, `vx` and
`vy` in Float64 storage. No projectile, point, collision leg or terminal trace
is dropped. The default remains legacy; the full engine overhaul remains open.
The correctness oracle is `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.

## Ownership and lifecycle

`TrajectoryFrameWriter` is a strict TypeScript module with readonly source
interfaces. It owns reusable per-round numeric arrays and stable publication
containers. It copies presentation samples after authoritative simulation has
committed. Its arrays are never authoritative memory and are not transferred
directly; the transport copies/deltas them into its existing storage.

Retired arrays wait one encode before reuse. The unused scratch pool evicts
storage above 4 MiB; this limits cached scratch only, never live samples or
physical actors. Round/terminal entries are removed when absent from a published
frame, even if the authoritative projectile pool still owns retired rounds.
World replacement and host disposal clear all owned buffers and references.

The renderer consumes the packed representation directly, using the same
interpolation expressions and evaluation order as the object representation.
It stores terminal view objects in a private WeakMap rather than writing `view`
onto published rows. Frozen terminal records and frozen round prototypes work.
All authority-side sampling functions, save representation, fixed phase/RNG
order, ammunition, physics configuration and numerical solver remain unchanged.
The maintained kernel hash remains
`8c7ca4e7e4d1b3acaa07ad729ce58dc13141aaae476c93cf9f55e13ce65dc114`.

## Verification

The targeted pure differential covers 302 publications and 89,238 exact
interpolation comparisons against the prior committed module, including
ricochets, consumed rounds, pool reuse, reset, signed zero, nonfinite sample
values and a 6,667-point trace. Malformed packed rows reject before replacing a
committed frame. A frozen terminal row renders without mutation.

The 1,024-ship differential compares all other published fields, graph aliases,
array holes and material bytes exactly. Within the explicitly changed trajectory
channel it compares every point value; point-object identity is replaced by
numeric storage. Only the physics timing diagnostic is excluded. It covers the
checkpoint plus 1, 19, 40 and 60 additional paid ticks, cumulatively. Simultaneous
worlds in this test are correctness-only and supply no timing evidence.

Full-image worker handoff, manual orders, read-only inspection/rendering and
fallback execution pass the targeted checks. The live-image test uses isolated
pages and the public load/activate/advance APIs. It compares full saved state and
native Canvas images at five interpolation fractions for mixed and heavy-ordnance
fleets, at ticks 21, 60 and 120. Draw-call counts prove that 4–10 active traces
and up to four consumed traces are actually visible. Fractional pixels change
while authoritative state remains unchanged.

The first image fixture put the camera between firing lanes and supplied weak
coverage. Framing actual projectiles then exposed a mismatch in a driver that
manually reused one renderer for two worlds. An A/A control using two lane worlds
reproduces the exact same mismatch. That driver is unsuitable for channel pixel
comparison; both failures and the A/A script remain archived. Isolated public
lifecycle images pass all six cases. Handoff images alone are insufficient
because restore clears transient samples.

The first 43-check profile also rejected two new property reads for review and
ran its new standalone step in sync mode. The reviewed readers are precisely
`Object.defineProperty` and the frame's `format` in `50-weapon-feel.js`; the actor
allowlist is unchanged. The standalone step now explicitly selects worker mode,
matching the existing portable test. These corrections only change test code;
production inputs and the measured implementation remain identical.

The clean engine profile passes all 43 checks. A separate packed-channel oracle
passes all 26 factions, 226 stock designs and two custom designs. Twenty lifecycle
cycles per execution path complete with zero MemLab leak clusters; raw heaps,
post-reset samples and worker usage remain separate from the full memory budget.
The failed first profile and both pixel controls are preserved beside the clean
results. Exact paths and source hashes are indexed in
[`VF078_PUBLICATION_RESULTS.json`](evidence/VF078_PUBLICATION_RESULTS.json).

## Measurement and adoption

The paired runner retains frozen-baseline and current legacy controls, declares
`steady-v2`, records cold catch-up separately, and includes five runs for each
arm. Instrumented diagnostics and unprofiled comparisons are kept separate.
Results must exceed run-to-run noise before supporting a speed claim.

The unprofiled comparison on `5285d9f` completed all 20 arms (five each):
every complete saved future is identical, including RNG and solver state.

| Diagnostic | Frozen | Current legacy | Numeric lanes | Packed trajectories |
| --- | ---: | ---: | ---: | ---: |
| Snapshot median / p95 | 198.5 / 388.4 ms | 215.5 / 331.6 ms | 164.6 / 418.8 ms | 143.1 / 332.8 ms |
| Step + snapshot median / p95 | 328.1 / 588.7 ms | 334.1 / 467.9 ms | 304.5 / 882.0 ms | 279.6 / 476.8 ms |
| Worker V8 used after GC | 98.66–98.73 MiB | 94.08–94.17 MiB | 102.36–103.41 MiB | 98.48–99.88 MiB |
| Main V8 used after GC | 48.51–48.55 MiB | 48.40–48.63 MiB | 42.61–42.85 MiB | 42.35–42.46 MiB |

Calibration spread was 3573.8%, above the unchanged 18% tolerance.
Timing evidence fails the gate; these values do not establish a speedup.
All raw samples and cold catch-up costs remain in `_scratch/vf078/paired/paired.json`.
Packed trajectories reduce retained worker V8 heap versus numeric lanes in this
fixture, while still retaining more than legacy. Main readings include the
paused source world and decoded view. These scopes omit full external storage
and GPU textures and cannot qualify the complete game-owned memory budget.

A preliminary correctness-only graph run at the final checkpoint reported
84,181 → 81,537 retained records and 3,017,888 → 2,165,944 numeric bytes for
lanes versus packed. These are workload-specific transport counts, not timing
or physical simulation reductions. Final profile evidence retains the fresh
counts separately.

This changes one presentation channel. Ships, equipment, assets and UI still
use the compatibility projection; the publication budget is not thereby met.
No reference-device frame-rate, complete memory or hardware claim is made.

The final core profile passes 77 of 78 checks. Its only failure is the inherited
Rust custom-name metadata mismatch. All nine frozen embedded WASM binaries and
all rebuilt noncustom executable sections match; historical goldens are unchanged.
Performance-tool regressions pass. Production source hashes match the paired
benchmark implementation despite the later test-only corrections.

## Reproduction

```sh
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/regress_trajectory_transport.cjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 \
  VF_VIEW_TRANSPORTS=lanes-v1,packed-v1 node tools/regress_lane_views.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 node tools/regress_trajectory_pixels.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 \
  VF_PAIR_CASES=baseline,legacy,lanes,packed VF_PAIR_RUNS=5 VF_PAIR_TICKS=30 \
  VF_PAIR_METHOD=steady-v2 node tools/benchmark_engine_pairs.mjs
```

Run suites sequentially. Roll back to `?transport=legacy` to leave the channel.
