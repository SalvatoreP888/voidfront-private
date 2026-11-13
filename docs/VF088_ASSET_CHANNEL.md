# VF-088 separate presentation assets

The optional `?transport=assets-v1` path removes already immutable definitions
from steady hot-graph publication. The existing legacy default is unchanged.
The comparison predecessor is `bf4837a1d6771b8c7f40ef994e12bc98aae284aa`;
combat correctness remains pinned to
`aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.

## Ownership and compatibility

A version-5 presentation envelope contains the existing exact Float64 hot
packet and an optional definition packet with a separate ID namespace. The
asset registry admits only roots already immutable in the old presentation
contract: installed definitions, blueprints, initial component ratings and
thruster axes. Source objects and authoritative buffers are never changed or
transferred. Mutable hull material stays on its revisioned live path.

The registry checks new roots before admitting them. Existing hot descendants,
accessors, unsupported prototypes and embedded live actors keep their original
hot ownership. Aliases across namespaces resolve to the same published object.
Active roots and preceding committed hot references retain shared children;
unused assets retire. World replacement resets both namespaces. Numeric
transport buffers return to their own bounded pools.

The renderer, HUD, director and inspector still consume their compatibility
view objects through `ViewStore`. This is a step toward milestone 2, not its
completion: compact actor records and further consumer migration remain.
Save format 3, `fleet-warfare-v1`, historical rules and Rapier 0.21.0 remain.
No combat arithmetic, order, cadence, actor count or projectile is removed.

## Corrected-product paired evidence

The final product `fff0b8c8bed36e1bc81252b78b7e1f9037168f11` repeats all five
pairs with the public API restored. All ten complete saved futures still match.
Raw snapshot median is 191.2 ms for the control and 194.9 ms for assets; combined
p95 is 951.7 and 841.3 ms. Three candidate pair medians are lower and two higher.
Calibration spread is 1,156.1% against 18%, so these are not speedup or causal
regression evidence. The control includes a 5,026.3 ms snapshot outlier; the
candidate maximum is 619.5 ms. Neither tail nor median qualifies a CPU budget.

Main-VM heap increases in all pairs by 113,336–468,624 bytes. Worker differences
are mixed, from 221,084 fewer to 1,493,468 more bytes. No retained-memory win is
claimed. The optional channel remains disabled by default. The initial results
below remain separate and cannot substitute for this final source comparison.

## Initial paired evidence before API correction

Five fresh-page comparisons load the same paid 1,024-ship checkpoint into the
same-build `packed-v1` control and `assets-v1` candidate. All ten complete saved
futures, RNG states and solver states match. The candidate actually uses the
version-5 namespace; metadata includes publications, skipped unchanged snapshots,
active assets, hot records and transferred bytes.

Raw snapshot round-trip median is 329.7 ms for the control and 195.6 ms for
the candidate; combined p95 is 1,798.6 and 868.5 ms. Each pair has a lower raw
candidate snapshot median. Calibration spread is 302.7% against the unchanged
18% limit. These timings do not establish a CPU speedup, causal regression or
budget pass. All samples and outliers remain in the package.

The candidate retains more heap in all five pairs: 398,528–1,644,256 worker
bytes and 74,632–600,420 main-VM bytes. The separate registry has an ownership
cost, and moving records out of a hot graph does not remove those records from
the whole game. The main VM also retains a paused source world. These are scoped
post-GC measurements, not the whole-game memory qualification.

The opening hot graph has 50,895 records instead of 61,911. At the final damaged
checkpoint it has 71,314 instead of 81,537, plus 15,329 cold records. The latter
includes anchors awaiting committed-reference retirement. Combat creates and
retires definitions, so those sampled damaged frames still publish asset deltas.
Unchanged paused/movement-only definitions can skip publication; no claim is made
that every combat frame skips the registry. The default remains unchanged.

## Verification status

Targeted codec and registry regressions pass 812 and 207 frames respectively.
The registry test includes 200 consecutive movement/material-damage frames
without republishing definitions, shared-child retirement, generations,
late hot overlap, accessor fallback and undetached authoritative arrays.
All 68 engine checks pass on the final production hashes. Default and selected
asset paths preserve frozen full saves, RNG and solver state for all 26 factions,
226 stock designs and two player designs. Both older rules formats separately
match their frozen counterparts across the full stock roster; their documented
Frontier/Dominion fresh-versus-restored difference remains labeled inherited.
Schema-3 rigid and schema-2 archives preserve load, continuation, RNG and pixels
in both distributions. Offline worker/fallback, reduced effects, paused rendering,
manual orders and save barriers pass. Managed Chrome blocks direct file navigation;
the same standalone is verified over loopback and then offline.

Each execution mode completes 20 measured world/load/deploy/trial/dispose cycles
with populated inspection reports and zero MemLab retained leak clusters. Worker
mode retains one current worker, fallback zero. All heap snapshots and separate
worker samples remain available; this small fixture is not whole-game memory
qualification.

Core passes 77/78: only the inherited Rust custom-metadata mismatch remains.
All nine historical WASM embeds and rebuilt executable sections match exactly;
performance reporting checks pass 2/2. No historical golden is repinned.
[Indexed final results](evidence/VF088_ASSET_RESULTS.json) contain commands,
source hashes, complete attempts and qualification limits. The path remains
explicitly selectable and disabled by default. There is no CPU speedup or
reference-hardware qualification claim.

## Independent review

[Astra's independent assessment](VF088_ASTRA_REVIEW.md) reviews fresh legacy and
asset profiles, a private exact ordnance guard, and a live main/worker calibration
diagnostic. It confirms publication remains the largest measured cost and gives
an explicit projectile-record channel priority over further generic bookkeeping.
No private optimization or failed timing result is promoted by the review.

## Research

Primary source retrievals and content hashes are retained under
`_scratch/vf088/research/retrieval.json` in the verification package.

- [PixiJS 8.23.0 Cache](https://github.com/pixijs/pixijs/blob/v8.23.0/src/assets/cache/Cache.ts)
  records aliases together for removal. Its
  [asset unloading implementation](https://github.com/pixijs/pixijs/blob/v8.23.0/src/assets/Assets.ts)
  separates cache removal from resource disposal and requires consumers to
  release assets first. Voidfront owns assets per world and retains referenced
  children before retirement; no Pixi code or backend change is introduced.
- [Comlink transfer and release](https://github.com/GoogleChromeLabs/comlink/blob/main/src/comlink.ts)
  makes transferable ownership explicit and releases pending listeners with
  endpoints. Voidfront keeps its typed RPC and explicit close/reset ownership;
  GC finalization is not required for transport correctness.
- The current [Brax author repository](https://github.com/google/brax) links
  [arXiv:2106.13281](https://arxiv.org/abs/2106.13281) and now says that only its
  training package is actively maintained. Its accelerator pipelines do not
  preserve Voidfront's pinned solver/arithmetic and are not adopted. Direct
  arXiv retrieval again returns proxy HTTP 403. Only the retrieved author
  material is reviewed; unavailable full paper text is not claimed.

Earlier source reviews and rejected experiments remain in
[VF-075](VF075_ENGINE_RESEARCH.md), [VF-086](VF086_VIEW_PROGRAMS.md) and
[VF-087](VF087_PUBLICATION_RESEARCH.md). External performance claims do not
qualify Voidfront. Cloud software measurements cannot qualify the named Core
i5-1135G7/Iris Xe/native-1080p target.

## Reproduction and remaining work

Install pinned dependencies and build both distributions, then run one suite
or benchmark at a time with unchanged production inputs:

```sh
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/serve.mjs 8742
```

From another terminal:

```sh
node tools/regress_asset_references.cjs
node tools/regress_asset_registry.cjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_PAIR_CASES=packed,assets VF_FLEET_SHIPS=1024 VF_PAIR_RUNS=5 VF_PAIR_TICKS=30 VF_EVIDENCE_DIR=_scratch/vf088/paired node tools/benchmark_engine_pairs.mjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs engine
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=assets-v1 VF_APP_PATH='?transport=assets-v1' VF_LIFECYCLE_CACHED_INSPECTION=1 VF_TEST_EXECUTION=worker VF_EVIDENCE_DIR=_scratch/vf088/lifecycle-worker node tools/regress_engine_lifecycle.mjs
```

The fallback lifecycle adds `VF_LIFECYCLE_EXECUTION=main` and a separate output
directory. Keep legacy transport available as rollback. Minimal actor/material
transport, further consumer migration, the internal core/data work, qualified
rendering, native reference-device budgets and final sustained runs remain open.

## Initial verification attempt

The first full engine run passes 66/68 checks. `engine-trajectory-pixels`
times out during fresh-page navigation before it compares images. The navigation cause
is unconfirmed. Host snapshots show no OOM kill or process-limit denial;
the original attempt, full profile and diagnostics are retained.

The image harness now uses the repository's existing isolated browser-context
helper and closes each context after use. This gives heavy image worlds
explicit renderer/resource ownership, matching the harness's documented Chrome
resource-exhaustion precaution. Production inputs and images are unchanged.
The subsequent complete fresh suite passes 68/68; the original failed attempt
remains separately indexed. No golden or public API reference is changed.

The other failed check catches an accidental public export of the internal
asset registry. The export is removed; its unit check compiles the maintained
internal module directly. The frozen API/descriptor reference is unchanged.
All production sources are rebuilt and the five paired comparisons are repeated
on that final product before the complete suite rerun.

The user's follow-up makes [30 FPS the next qualification target](PERFORMANCE_TARGETS.md).
Cinematic 30x still requires 60 physical ticks per second with exact outcomes.
Original 60 Hz reports and their failed thresholds remain unchanged; neither
presented-frame target is qualified by this milestone.
