# VF-082 runtime provenance and rejected Node experiment

Benchmark results now record Chromium's actual product, revision, JavaScript
engine version and CDP protocol version separately from the Node controller's
V8 version. Collection runs before timing, releases its CDP session, rejects
missing identities and preserves the primary error if cleanup also fails.
Paired comparisons, complete presented-frame measurements and instrumented
publication profiles use the same helper. Existing browser/build metadata
remain available; no historical report is relabeled.

No production game input, solver, tuning, save rule or transport default changes.
The full game verification from VF-081 still applies to the identical 122
production hashes. This milestone hardens measurement provenance; it does not
claim a speed improvement or reference-hardware qualification.

## Why the distinction matters

The maintained core successfully ran 120 ticks of a 16-ship scene under Node
with no document and no graphics calls. The independent complete-state check
then rejected that backend. Loading the frozen checkpoint matched, but after
60 ticks the first Aegis/Martian pair differed in angles and projectile
velocities. Complete Rapier state still matched at that checkpoint. The full
canonical state did not, so this backend was not adopted.

The actual runtime pair was Node V8 `13.6.233.17-node.58` and Chrome V8
`15.6.75.27`. An 8,192-input probe ran identical code in a Chromium worker and
a Node VM. It found one-ULP differences for sin (247 inputs), cos (283), tan
(292) and atan2 (1,440). Hypot, sqrt and sampled pow values matched. No tolerance
was substituted for exact comparison.

Two pinned upstream implementations were retrieved and inspected:

- [Node v24.22.1 V8 ieee754.cc](https://github.com/nodejs/node/blob/v24.22.1/deps/v8/src/base/ieee754.cc)
  retains the older fdlibm implementations.
- [V8 15.6.75.27 ieee754.cc](https://github.com/v8/v8/blob/15.6.75.27/src/base/ieee754.cc)
  includes LLVM libc math and delegates atan2/sin/cos/tan to that library.

The failed saves, exact runtime identities, probe vectors, float bit patterns
and upstream source bytes/hashes are retained. An initial diagnostic adapter
initialization-order error was fixed before the genuine parity failure; both
attempts remain recorded. Experimental code lives under
[tools/experiments/vf082-node-host](../tools/experiments/vf082-node-host/README.md)
and is outside the shipping graph. It must not be used as a canonical oracle
or performance-adoption result. No math shim, solver replacement, reduced
precision, altered golden or changed game arithmetic was introduced.

The broader GitHub/arXiv research and its direct-access limitation remain in
[VF-075](VF075_ENGINE_RESEARCH.md) and [VF-076](VF076_RETAINED_PUBLICATION.md).
This follow-up inspected pinned implementation source; it makes no new claim
of having read blocked arXiv full text.

## Verification and remaining work

The actual browser-runtime identity and cleanup regression passes. Both
performance-tool profile checks pass, alongside the runner-inventory and
experimental clone checks. A 64-ship, ten-second presented-frame smoke and a
ten-tick instrumented publication smoke both record the correct runtime
identities. Five paired 64-ship runs per arm produce one identical saved future
across ten arms. Their 152.3% arithmetic-calibration spread exceeds the 18%
tolerance, so timings remain rejected evidence.

All 122 game inputs and the standalone output remain identical to VF-081.
Its 47-step engine check and historical/core/lifecycle verification are carried
forward with explicit source-hash checks, rather than represented as new runs.
The original complete heap evidence remains in the VF-081 package. Current
raw reports, rejected experiments and hashes are in
[VF082_RUNTIME_RESULTS.json](evidence/VF082_RUNTIME_RESULTS.json).

The full engine performance overhaul remains incomplete. Minimal presentation
channels/consumer migration, remaining core/data work, measured simulation and
rendering improvements, complete memory accounting and reference-device gates
remain open. Node did not provide a shortcut around exact parity.

```sh
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs performanceTools
node tools/regress_test_runner.mjs
```

The 64-ship benchmark smoke validates report plumbing and actual paid futures;
it is not a 1,024-ship adoption comparison or a hardware qualification run.
