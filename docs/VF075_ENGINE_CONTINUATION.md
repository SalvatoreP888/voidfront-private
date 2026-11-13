# VF-075 engine continuation

This release continues the engine work with verified authority, lifetime and
publication fixes. The full performance overhaul is **incomplete**, and the
reference-device performance contract remains **unqualified**. Legacy transport
stays the default. No gameplay, numerical solver, ammunition, naval-time or
historical golden change is included.

Correctness oracle: `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
Merged foundation: `bd1b8e3da3cb551ca4ab15d00c79eba855cfc18b`.
Product candidates: `88b8b51` for the typed host/publication continuation and
`936248a` for the final fatal-channel shutdown fix. The earlier diagnostic,
lifecycle, archive and endurance records identify their actual pre-shutdown-fix
source hashes. That follow-up affects fatal transport failures; it changes no
ordinary simulation, publication or rendering phase. The final engine profile
and isolated paired comparisons cover the shutdown fix. The maintained
numerical kernel is unchanged:
`8c7ca4e7e4d1b3acaa07ad729ce58dc13141aaae476c93cf9f55e13ce65dc114`.

## Shipped changes

- The worker scheduler is strict TypeScript, shared by the Blob worker and
  MessageChannel fallback. Clock, commands, input, publication and inspection
  use explicit simulation ports. The retained historical numerical kernel and
  cold diagnostic adapters remain JavaScript; this is not a complete conversion
  of every authoritative dependency into typed system modules.
- A simulation core exclusively owns its host until disposal. Disposal restores
  the host API and releases exported world closures. Closed fallback handles,
  transport state, timers and retained snapshot arrays have explicit cleanup.
- A typed RPC client retains request ownership through decoding. Corrupt replies
  reject the request being decoded and all other pending requests. Ordinary
  command rejection keeps the channel healthy; close/send failures release timers.
  Fatal decode/channel failure now also stops the owned fallback core or worker.
  A negative control against `88b8b51` reproduced the previous unreachable running
  host; the current test verifies single, idempotent release for both executions.
- Lightweight command barriers and committed-tick queries return actual tick,
  simulation time, RNG, pause/run state, worker debt and in-flight frame counts.
  They do not publish a complete world or advance simulation.
- Default transport now publishes in-place equipment damage and repair by
  component revision. The reproduced defect left `[1, 1]` visible after actual
  health became `[1, 0.2]`. Tests also cover a health array shared by an immutable
  owner. Packet transport additionally fixes nested failure revisions and bounds
  cyclic refreshes without rescanning unchanged assets through fresh containers.
- An audited presentation-field contract and retained Float64 scalar caches are
  selectable experiments. Full capture remains authoritative, and detailed
  selected-ship inspection remains a cold acknowledged request.
- Live benchmarks distinguish stale publication from stopped authoritative
  progress. Comparison arms now use one fresh page/worker at a time and record
  CPU calibration drift. Failed fixtures do not prevent separate remaining
  diagnostic/stability attempts from running.

The modular build and portable standalone share the pinned esbuild dependency
graph. The Blob bootstrap invokes that graph directly; it no longer stringifies
a function that can depend on module-local helpers. Embedded WASM and the pinned
Rapier 0.21.0 representation are unchanged. No SharedArrayBuffer, special headers
or online asset service is required.

## Verification

The final engine profile passed **all 26 suites**. It includes exact saves, RNG and
solver continuation against the frozen oracle for all **26 factions, 226 stock
designs and two custom designs**. Worker, fallback, packet, projection and
numeric-cache variants pass full-image handoff and render/save isolation checks.
Desktop/mobile setup, saved presets, live exterior/interior turret angles and
both archived rule launch flows pass. The standalone runs offline through both
worker and blocked-worker fallback with reduced motion/flashes and existing
audio limits. Managed Chromium blocks direct `file://` navigation; its identical
standalone is tested through authorized loopback and then made offline. Direct
file launch remains a separate browser-policy limitation of this cloud test.

The broader core profile passed **77 of 78 suites**. Its sole failure is the
inherited Rust WASM embedded-name metadata difference under the current Rust
toolchain. The retained numerical kernel and embedded executable code are not
repinned to hide that failure. Raw current and earlier records remain separate.

Archived-rule, lifecycle, performance, footage and long-run results are recorded
in [the generated release record](evidence/VF075_ENGINE_RESULTS.json). Read the
individual `complete`, error, timing-usability and budget fields; completion of
a diagnostic does not imply a performance pass. Earlier failed attempts remain
in the verification package.

Both 20-cycle lifecycle tests completed with zero MemLab leak clusters. The
main fallback's sampled main heap rose from 24.08 MB in cycle 0 to 25.91 MB in
cycle 19, then fell to 23.81 MB after resetting the world. The worker case's UI
heap changed from 14.43 MB to 14.82 MB and ended at 14.78 MB. Raw heaps, per-cycle
samples and retainer output are retained. These small-world lifecycle tests do
not establish the full 1,024-ship game-owned memory or texture budget.

Screenshots were reviewed with the Game Playtest checklist:
the mobile setup retains a reachable Start button, close-up turrets align with
their mounting wells, and the offline battle/HUD remains readable. Screenshots
alone do not establish animation quality or frame pacing; deterministic image,
interpolation, input and live-frame checks supply separate evidence.

## Measurements and decisions

The first live software diagnostics used a 1920×1080 window with a **1610×930
battle canvas beside the HUD**, at 1:1 backing resolution. They use acknowledged
authoritative ticks. These are complete game-callback intervals, **not measured
display presentation or full-canvas 1080p qualification**:

| Workload | Wall seconds | Physical ticks / wall second | Callback p95 ms | Callback max ms |
| --- | ---: | ---: | ---: | ---: |
| 1,024 opening | 15.19 | 3.35 | 100.0 | 216.6 |
| 1,024 after 600 paid damage ticks | 15.17 | 3.10 | 116.6 | 183.4 |
| 2,048 endurance A | 922.16 | 1.11 | 200.1 | 106,495.8 |
| 2,048 endurance B | 900.77 | 1.53 | 150.1 | 25,015.7 |

All 11 diagnostic workloads and both endurance attempts completed with no
reported game errors and finite sampled motion. Both endurance windows exceed
15 minutes; both fail real-time progress and frame pacing. The long callback
and sampling gaps remain in the raw results. Their cause is not established by
the timing data alone. No sample deletion, speed substitution or adaptive
resolution is used to make these windowed/high-quality diagnostics pass.
The follow-up native-canvas records are separate. Qualification mode now
requires an actual 1920×1080 backing/CSS canvas, origin-aligned and visible at
DPR 1 and full render resolution, rather than inferring that from window size.
It also enables display tracing; `VF_HEADED=1` supports headed collection on the
reference machine. Missing display feedback still cannot pass.

The initial full-canvas setup attempt stalled in the headless fullscreen API
before timing began and is retained as failed/incomplete evidence. The verified
path exercises the game's Expand fallback and Cinema controls, then asserts
the actual canvas dimensions and bounds. Trace events stream to disk and are
summarized after the measurement window, avoiding a retained graph of trace
objects in the controller. Stream/JSON/statistics and CDP failure-cleanup tests
pass in the separate `performanceTools` profile.

| Actual 1920×1080 canvas, DPR 1 | Wall seconds | Physical ticks / wall second | Callback p95 ms |
| --- | ---: | ---: | ---: |
| 1,024 opening | 15.99 | 2.00 | 183.3 |
| 1,024 after 600 paid damage ticks | 15.41 | 2.92 | 200.0 |
| 1,024 with streamed tracing | 15.40 | 2.47 | 150.0 |

All three pass the canvas size/bounds gate and have no reported game errors;
all fail performance. The trace contains 126,787 events and compositor feedback,
which does not qualify a physical display or the named GPU in headless software.
These tool follow-ups change no game inputs: the product remains covered by the
26-suite engine gate, with separate trace-tool and native-browser verification.

Earlier `paired-projection` and `paired-numeric` runs each performed six
replicates with exact full saved-future checks. Their timings are **excluded
from optimization decisions** because multiple comparison worlds cohabited the
browser. Balanced order alone does not remove that memory/foreground bias.
The raw values and the old harness source remain available. Final comparisons
use fresh pages and bracketing arithmetic calibration, with a separate
identical-build control. CPU drift above the recorded tolerance invalidates
timing conclusions while retaining correctness results.

Both final configurations completed six replicates with identical full saved
futures. The baseline/current/numeric run's calibration spread was 134.4%, and
the identical-build control's was 135.7%, against an 18% tolerance. Both timing
sets are marked **unusable for optimization decisions**. Their raw medians,
tails and regressions remain in the release record; none is converted into a
claimed speedup or an adopted default.

The separate instrumented 1,024-ship profile excludes snapshot publication.
All 1,024 ships fired, with 2,627 peak paid rounds, and the worker/main complete
future matched after 120 ticks. Worker step median was 90.4 ms and p95 201.9 ms;
the pinned solver's measured median was 7.5 ms and p95 18.4 ms. These short,
instrumented cloud results are not a hardware lower-bound proof or an unprofiled
comparison. They show that publication changes alone do not resolve the observed
simulation budget. No arithmetic, solver configuration or physical clock was
changed to reduce the measurements.

The retained-grid experiment passed 7,200 ordered spatial queries and the full
stock/custom oracle. Its measured benefit was inconclusive, so it is removed
from the shipping dependency graph. Its reproducible source stays under
`tools/experiments/`. The earlier Pixi 8.23.0 experiment also remains excluded;
no renderer backend is promoted without its CPU/GPU/presentation gates.

Production uses legacy transport. Developer comparison URLs are
`?transport=packet-v3`, `?transport=projection-v1` and `?transport=numeric-v1`.
These experiments preserve physical actors and outcomes; they do not change
rules format 3, schema 3 or `fleet-warfare-v1`. Their substantial rich-graph
traversal remains a limitation. No 1 ms publication claim is made.

Available hardware is a cloud Xeon with a four-core cgroup quota and software
graphics. It cannot qualify **Core i5-1135G7, Iris Xe, 16 GB dual-channel,
current Chrome, native 1080p**. Callback timing does not prove actual display
presentation. The release record preserves worker progress, debt, frame
percentiles, memory scope and backend identity; absent display/GPU evidence
cannot pass the corresponding gate. A responsive renderer with delayed
simulation remains a failed performance result.

## Reproduction and delivery

Run from a private clone with history. Install the pinned toolchain/dependencies
as documented by the environment setup, and set `CHROME_BIN` to Chrome.

```sh
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm run test:engine --prefix tools
npm run test:core --prefix tools

# Browser diagnostics need the loopback source server.
node tools/serve.mjs 8742
VF_ORACLE_FORMAT=1 VF_EVIDENCE_DIR=_scratch/vf075/oracle-format1 node tools/regress_engine_oracle.mjs
VF_ORACLE_FORMAT=2 VF_EVIDENCE_DIR=_scratch/vf075/oracle-format2 node tools/regress_engine_oracle.mjs
VF_LIFECYCLE_EXECUTION=main VF_EVIDENCE_DIR=_scratch/vf075/lifecycle-main node tools/regress_engine_lifecycle.mjs
VF_EVIDENCE_DIR=_scratch/vf075/lifecycle-worker node tools/regress_engine_lifecycle.mjs
VF_PAIR_CASES=baseline,legacy,numeric VF_PAIR_RUNS=6 VF_PAIR_TICKS=30 VF_EVIDENCE_DIR=_scratch/vf075/paired-final node tools/benchmark_engine_pairs.mjs
VF_PAIR_CASES=legacy,control VF_PAIR_RUNS=6 VF_PAIR_TICKS=30 VF_EVIDENCE_DIR=_scratch/vf075/paired-null node tools/benchmark_engine_pairs.mjs
VF_WORKER_TICKS=120 VF_EVIDENCE_DIR=_scratch/vf075/profile-final node tools/profile_fleet_worker.mjs
node tools/analyze_engine_profile.mjs _scratch/vf075/profile-final
VF_EVIDENCE_DIR=_scratch/vf075/performance-final node tools/run_engine_performance.mjs diagnostic
VF_FLEET_NATIVE_CANVAS=1 VF_PERF_CASES=scale-1024,damaged-1024,trace-1024 VF_EVIDENCE_DIR=_scratch/vf075/native-verified node tools/run_engine_performance.mjs diagnostic
VF_EVIDENCE_DIR=_scratch/vf075/stability-final node tools/run_engine_performance.mjs stability
node tools/run_tests.mjs performanceTools
node tools/report_engine_continuation.mjs
node tools/package_engine_continuation.mjs
```

Run suites sequentially and use new evidence directories when retaining an
earlier attempt. `qualification` mode provides the three five-minute fixture
runs with native-canvas assertions and tracing. On the reference machine use
`VF_HEADED=1 VF_HARDWARE=1` for headed collection without the software-rendering
override; that mode has not been validated on the named device here. Running
qualification in the cloud does not qualify
that hardware. Full capture, exact continuation and the frame budget must all
pass before a new default can replace legacy transport.

The evidence package includes modular/standalone source archives, the frozen
oracle archive, lockfiles, maps/manifests, raw reports and traces, heap snapshots,
matched-start footage, screenshots, research copies, failed attempts and a
SHA-256 index. The independent VF-074 package is preserved. Research sources,
applicability and the blocked direct-arXiv access are documented in
[the research record](VF075_ENGINE_RESEARCH.md).

Remaining work is explicit in the release record: complete the minimal view
migration and remaining typed system boundaries, migrate measured authoritative
hot storage, clear publication/render/CPU/GPU/memory gates, and qualify the named
device. Exact parity constrains these changes; no solver replacement, lower
collision quality, slower physical clock or suppressed actor is used to force
a pass. Roll back this continuation with normal `git revert` commits; no history
rewrite or golden replacement is necessary.
