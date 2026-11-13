# VF-084 inspection request ownership

Baseline: `148f5a773b00c5bb88bbf491c140c7edec92f3b5` (VF-083).
The combat oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
All 53 engine checks and both 20-cycle cached-report lifetime runs passed.
[Complete evidence](evidence/VF084_INSPECTION_RESULTS.json) includes source hashes,
heap findings and inherited failures. This viewer correctness change makes no
simulation, balance, physics, save-format or performance-qualification claim.

The preceding bridge tracked pending inspection work in a set of ship IDs.
Changing worlds cleared cached details but left that set populated. A new ship
with the same ID could remain blocked behind an old request. Clearing the set
alone was insufficient: the old promise's cleanup could remove a newer request
for that ID, and an old rejection could pause the current battle. Cached details
also used physical tick alone, missing changes from commands while paused.

The bridge now binds inspection state to the host and world revision, gives
each request a unique cleanup token, and tags cached reports with the actual
published frame. A superseded reply cannot replace current details or remove
current pending work. Superseded errors are ignored; current errors retain the
existing error path. A new publication refreshes a selected inspector even if
the simulation tick has not advanced. Closed and deactivated hosts release the
cached reports and owner reference.

Only requested inspector details are fetched. Normal frame publication does not
build complete reports for every actor. Reports contain real acknowledged host
results; no simulation progress or resource value is synthesized.

The shipping-bridge regression reproduces the original world-change failure
against the exact baseline and checks delayed fulfillment/rejection, replacement
owners, repeated revisions, cleanup and paused publication. Browser coverage
uses actual worker and fallback hosts, an acknowledged paused reactor SCRAM,
and deliberate delivery delays after the real host has produced an inspection.
The complete suite and lifetime results are recorded in the linked evidence.

The ownership/lifetime approach follows the existing
[Comlink/GitHub research](VF075_ENGINE_RESEARCH.md) and the explicit publication
ownership documented in [VF-083](VF083_PUBLICATION_OWNERSHIP.md).
The replacement transport, strict internal core migration, further measured
simulation/render optimization and named hardware qualification remain open.

## Verification and reproduction

The expanded engine profile passed all 53 checks, including the six controlled
request-lifetime scenarios and actual worker/fallback inspection in both
modular and standalone distributions. The browser case performs a real paused
reactor SCRAM, verifies changed inspection data at the same physical tick, and
holds an old reply across world replacement while the new request is pending.
Inspection reads preserve the complete save. Full frozen-state checks cover
all 26 factions, 226 stock designs and two player designs.

The focused lifetime audit explicitly populates a cruiser's UI-owned cached
report before each heap sample and compares it with an acknowledged host
inspection. The direct RPC lifetime audit is retained separately; it does not
stand in for cached-report coverage. Both real worker and fallback execution completed 20 populated-cache cycles,
with zero MemLab main-heap leak clusters. Exactly one worker survived each
worker cycle; deliberate fallback had zero. The earlier direct-RPC lifetime
runs also completed 20 cycles per mode with zero clusters. Raw heaps and the
pre-extension lifecycle script are retained separately.

Core verification passed 77/78, with only the inherited Rust custom-metadata
rebuild mismatch. All nine historical embedded binaries and all rebuilt
executable sections remain exact. Reporting checks passed 2/2. Archived full
loads, continuations, RNG and pixels pass in both distributions. The source
manifest changes only the viewer bridge among its 122 production inputs; all
worker, simulation, tuning, damage, physics, rendering and publication modules
are byte-identical to VF-083. No CPU speedup is claimed.

Run one suite at a time with source/build files unchanged:

```sh
# Expected baseline failure: a reused ship ID stays blocked.
VF_EXECUTION_BRIDGE_REF=148f5a773b00c5bb88bbf491c140c7edec92f3b5 node tools/regress_inspection_ownership.cjs

node tools/regress_inspection_ownership.cjs
CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs engine
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=legacy VF_LIFECYCLE_CACHED_INSPECTION=1 VF_EVIDENCE_DIR=_scratch/vf084/lifecycle-cache-worker node tools/regress_engine_lifecycle.mjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_FLEET_TRANSPORT=legacy VF_LIFECYCLE_CACHED_INSPECTION=1 VF_LIFECYCLE_EXECUTION=main VF_EVIDENCE_DIR=_scratch/vf084/lifecycle-cache-main node tools/regress_engine_lifecycle.mjs
```

The lifecycle commands require the modular development server. Build with
`python3 tools/build_monolith.py --manifest tools/build_manifest.json`, then
run `node tools/serve.mjs 8742` in a separate terminal. Dependencies remain
pinned; no package is added by this change. No CPU speedup or hardware FPS
qualification is inferred from these correctness/lifetime checks.
