# VF-091: optional projectile presentation transport

The projectile consumers now read a dedicated presentation store instead of
mirrored simulation rounds. This is an optional, verified architecture change;
it has **no qualified CPU or FPS improvement**. The existing transport remains
the default. The complete engine overhaul and reference-hardware gates remain
open.

Use `?transport=projectile-visual-v1` for checked views. Append
`&projectileView=trusted-v1` to remove Proxy traps for the audited renderer
consumers. Both distributions support the option, including the main-thread
fallback. Remove the query parameters to return to the existing default.

## Implementation

Version-7 presentation envelopes carry ordered active and terminal projectile
rows, specialist registries, Float64 transforms, flags, colors, kinds and flat
trajectory/path storage. Every physical actor and source sample remains present.
Visual keys distinguish pooled generations and retained targets. Canonical
rounds reaching the generic graph are rejected rather than silently mirrored.
Other actors still use the existing graph transport.

The renderer, interpolation, counts, drone focus and specialist HUD consume the
new store. Inspection remains an explicit cold request. Hosted physical
diagnostics use `await vf().__execution.invariants()`; detailed projectile
internals are not normal frame-publication data. Published root identity remains
stable between replacement events.

One aligned transport-owned numeric arena replaces separate projectile numeric
buffers. Three returned buffers are retained for reuse. The bridge holds the
previous/current visual buffers until their readers finish, then acknowledges
the matching generation, ticket and capacity. Explicit captures may allocate
additional storage; they never limit actors or samples. Simulation memory is
never transferred. World replacement invalidates old leases.

The kernel change is one pure read-only accessor for existing specialist, pool
and retired arrays and counters. An independent source/AST guard verifies that
removing this assignment restores the predecessor byte for byte: all 1,225
existing statements, initializers, function bodies, signature and surrounding
code are unchanged. Save format 3, `fleet-warfare-v1`, rules 1/2, Rapier 0.21.0,
naval timing and all resource/combat calculations remain in place.

## Correctness and presentation evidence

[The indexed results](evidence/VF091_PROJECTILE_RESULTS.json) identify source
hashes, private-versus-root scopes, initial failures and targeted rechecks.

- Frozen-oracle continuation covers all 26 factions, 226 stock designs and two
  player designs, fresh and restored. Canonical saves, RNG and solver state
  match. A paid 1,024-ship fixture also matches through tick 260 with a middle
  save/load and 514,301 consumer-value comparisons.
- Checked/trusted view tests cover 120 frames, exact interpolation arithmetic,
  generation reuse, terminal traces, expiring paths, malformed lanes and arena
  recycling. Trusted rows are confirmed to have no Proxy.
- Mixed and heavy-ordnance fixtures match 30 fractional image hashes and six
  complete saved futures against a private packed control. Separate paid Biter,
  drone, retained-specialist and two-system placement fixtures cover registry
  ownership, focus, HUD, counters and images. The old packed view omitted
  `systemId` and had stale specialist data; these comparisons use canonical
  authority for those fields rather than preserve that projection defect.
- The engine matrix has 65 passing checks plus successful targeted rechecks of
  four corrected boundaries. The 12-check optional-path profile has 11 passing
  checks plus a successful build-manifest recheck. Its stale metadata was rebuilt
  with six game/distribution artifacts proven byte-identical. These are aggregate
  results, not claims that the initial full runs passed.
- Portable tests exercise real worker execution, blocked-worker fallback,
  standalone/offline operation, paused rendering, reduced effects, audio limits,
  ordered commands, save barriers and load replacement. Rules 1/2 start and
  actual legacy saves remain covered.
- The core matrix has 76 initial passes and a passing contact-renderer fixture
  recheck with its historical trace unchanged. The inherited Rust rebuild
  metadata discrepancy remains a failure; all nine historical embedded modules
  and executable WASM sections are checked separately without repinning them.
- Twenty measured start/load/build/trial/dispose cycles in each execution mode
  exercise real inspector caches. MemLab 2.0.6 finds zero retained clusters in
  either persistent main VM. Final main JS heap usage is 14,637,180 bytes for
  worker execution and 26,291,940 bytes for fallback execution. Worker usage is
  sampled separately; different worker heaps are never diffed as one VM. These
  small diagnostic fixtures do not qualify the 1,024-ship memory budget.

Software browser results do not qualify GPU backends or reference hardware.
The new path has not completed a dedicated accelerated-backend adoption gate,
complete presented-frame performance gate or 2,048-ship stability qualification.

## Allocation result and failed timing gate

An isolated differential retains 120 complete packets / 3,060 visual rows and
proves equal published values. Reusing private Snapshot records reduces their
distinct identities from **2,880 to 27**, including three generation changes.
This counts one private record type. It is not total allocation, retained heap,
CPU time or an FPS result.

The generic graph loses projectile nodes and fields, but five of six early
fixtures use greater transfer capacity. Moving representation alone is not a
speedup. End-to-end producer, transfer, decode, render and storage must be measured.

A prespecified comparison against untouched production `fff0b8c` used 1,024
ships, identical seeds/settings and 300M-iteration main/worker calibration probes,
with Chrome constrained to an independently checked single CPU. The unchanged
calibration gate was 18%. Only one pair completed; its saved futures match.
After 29 measured probes, the minimum possible final spread was already 62.90%.
The run stopped rather than spend resources completing invalid comparisons.
Raw probes, partial next arm, affinity checks, timings and the abort reason are
retained. **No five-pair result, causal speedup/regression or default promotion
follows.** Earlier failed experiments remain failed.

The target remains 1,024 ships at presented 30 FPS/native 1080p on the specified
i5-1135G7/Iris Xe/16 GB machine, with 60 physical ticks/s at cinematic 30x and
simulation progress within 1% of real time. The original 60 FPS target remains a
stretch goal. Neither is qualified by these cloud software diagnostics.

## Reproduction and remaining work

Use the pinned dependencies and distribution builder:

```bash
npm --prefix tools ci
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm --prefix tools run test:projectile-visuals
```

Run one suite or benchmark at a time. The verification package retains raw
reports, failed attempts, source/build identities, private harnesses and heap
snapshots. Its archive index is post-run integrity evidence, not a replacement
for the original per-run provenance.

Remaining work includes other presentation domains, the real DOM-free core
extraction, measured simulation/physics hot paths, accelerated renderer adoption,
valid paired performance comparisons, named-hardware qualification and long
stability runs. Fatal worker callback recovery remains inherited/unqualified.
This milestone does not finish those gates or change gameplay to bypass them.
