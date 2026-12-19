# VF-046: exact CPU work for large battles

Baseline: `f1fef09bee1917e5bdc7efb27fd776031b9869cc` (VF-045).
The candidate is identified by the source hashes in the raw evidence and build
manifest. The release commit and this branch retain the same rules and assets.

## Bottleneck and implementation

CDP sampling of two real 2,000-ship V2 battles identified movement, ordered
neighbor traversal, ship contacts, specialist arsenals and physical projectile
traces as the expensive work. The sampler aggregates are retained in
`tools/perf_evidence/vf046-profile-baseline.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
Sampling overhead is included; those timings are diagnostic, not speedup claims.

- A 1,181-byte embedded WebAssembly kernel transcribes the ordered neighbor
  arithmetic using Float64. No fast-math, float narrowing, reciprocal changes,
  approximate distance, independent RNG or altered iteration order. `Math.hypot`
  remains the browser's original implementation. Integration, steering goals,
  smoothing, AI decisions and physical contact resolution remain JavaScript.
- Packing belongs to a synchronous movement phase. Earlier moved ships and
  impact impulses update their records immediately. Build/insert changes
  invalidate the packed phase and use the full original loop. Small fleets and
  neighborhoods skip compilation overhead. These thresholds choose a method;
  they never discard an actor or a neighbor.
- Ordered live bucket views avoid repeatedly copying actor references into flat
  arrays. The original coarse cells, traversal order, stale-build membership,
  tie rules and public flat diagnostic API remain intact.
- Wide voxel rays factor the original slab calculation by row and conservatively
  omit unreachable columns. Every candidate cell keeps its original order,
  contact equations and normal. Tiny ray boxes retain the original loop.
- Tiny wrecks/chips and minimap marks retain every existing draw in painter order
  while avoiding redundant native Canvas state operations. Large debris keeps
  its original transforms. Existing quality controls and lifetimes are unchanged.
- Weapon selectors reject already ineligible classes before calculating their
  distance. CPU/GPU timing probes and failed-device reference recovery use the
  same CPU movement optimization. GPU shaders, integration and buffers are
  unchanged; host input fidelity has its own check.

The kernel is embedded in both modular and single-file distributions, so offline
play needs no runtime download. Its actor/group/bucket registries use weak keys;
typed records hold only numbers. Reset/load/dispose release peak allocations.
Unsupported or blocked WebAssembly selects the complete existing JavaScript
loop. AssemblyScript 0.28.20 is a pinned **build-only** dependency in the tools
lockfile; `node tools/build_steering_wasm.mjs --check` proves the checked-in bytes
match the original algorithm source without fast-math.

## Fidelity and measurement

The final dense-swarm run used Chrome 151.0.7922.173, CPU simulation, Canvas 2D,
viewport 1280×800, DPR 1 and seed 79321. Three alternating A/B repetitions per
size measured 180 fixed ticks after 180 battle warmup ticks, with compilation
warmed on a separate reconstructed fixture. Timings below are medians in ms.
Raw settings, every sample, hashes and counters:
`tools/perf_evidence/vf046-v2-scale-final.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

| Initial ships | Released sim/tick | Candidate sim/tick | Less simulation time | Released render/frame | Candidate render/frame |
|---|---:|---:|---:|---:|---:|
| 1,000 | 17.54 | 13.66 | 22.1% | 11.59 | 9.56 |
| 2,000 | 36.88 | 26.40 | 28.4% | 13.40 | 11.10 |
| 5,000 | 80.35 | 57.89 | 27.9% | 17.41 | 15.44 |
| 10,000 | 145.30 | 98.66 | 32.1% | 23.31 | 22.88 |

All 24 complete-state comparisons and 12 paired painted battle/minimap checks
passed. Live/engaged actors were respectively 849, 1,800, 4,792 and 9,802 after
combat; damage, rounds, destruction and full rosters matched the release.
Every native steering phase had zero invalidations in this fixture. Numeric
kernel storage was 256 KiB, 384 KiB, 1,152 KiB and 2,240 KiB respectively.
The 10,000-ship rendering difference is too small for a strong rendering claim;
the repeated CPU improvement is the substantial result. These absolute times
also do **not** establish 60 FPS or full-speed 10,000-ship play on this host.

Autonomous comparisons also pass complete-state and paired-pixel checks at
2,000/5,000 ships. Two alternating repetitions measured 21.7%/34.1% less
simulation time (`tools/perf_evidence/vf046-autonomous.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))).
Longer 1,200-tick paired Militia, capital and Machine battles match the full
released state and visuals. A single sparse Militia run was 8.1% slower;
three fresh alternating repetitions measured 3.6% less median simulation time,
with all states and pixels exact
(`tools/perf_evidence/vf046-militia-paired.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf046-militia-repeat.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))). The single slowdown
was not reproduced; small timing differences remain subject to host noise.

All 21 compatibility suites passed. Four 3,600-tick V2 production battles
exercise mixed fleets, Militia, capitals and Machine across three systems;
each portable save continues exactly after switching to another V1 battle.
Observed peaks reached 1,258 live ships, 1,871 projectiles and 2,314 wrecks
(different cases). Reset and load returned numeric kernel memory to zero in
every case. Both modular/standalone builds passed all 314 physical heavy-hit
checks, player controls, saves and responsive layouts. All faction assets and
weapons, ordered cache lifecycle, static contacts, V1 large-battle parity,
Classic projectiles, strict legacy saves and performance-overlay fidelity pass.

Host input packets match VF-045 byte for byte at 1,000/2,000 ships in both
editions, with compiled steering explicitly exercised. The 800-ship mock-engine
timing probe restores the entire live world. These tests qualify **host input
and isolation**, not GPU shader/device behavior. The unavailable WebAssembly
2,000-ship run also matches complete state and painted pixels.

The only skipped compatibility check is the unavailable physical GPU adapter.
The existing historical `a80212f3…` golden remains unchanged; Classic matches
the accepted baseline's same-runner `bdf78c31…` reference, including its already
documented historical discrepancy. Verification, source hashes and check logs:
`tools/perf_evidence/vf046-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The scale harness alternates baseline/candidate order in one browser process,
warms compilation separately, reconstructs identical seeded battles, then
records fixed-step simulation and rendering separately. Each repeat compares
the complete compact graph (materials, reference order, damage, RNG, pending
production and all saved state), excluding only the existing derived static
query stamp `_staticMark`. It also checks finite combat, actual engagement,
projectiles and a complete roster.

Pixel checks read the painted `#space` battle canvas and `#map` minimap. Both
must match exactly within each A/B pair. The surface must contain a real image.
Canvas raster warmup changes the released baseline's pixels between its first
and later repetitions; that does not weaken complete-state comparisons, which
always match the first independent baseline across every repetition.

Software CPU/Canvas results do not qualify physical GPU performance or a
universal FPS target. 5,000/10,000-ship fixtures exercise correctness and scaling;
they are not production-tier promotions under
[`LARGE_BATTLE_GATES.md`](LARGE_BATTLE_GATES.md). Production governors, weapon
output, AI periods, voxel resolution, debris, shields, faction assets and
reinforcement/warp rules retain the released values.

## Experiments retained, not shipped

All original measurements remain under `tools/perf_evidence/vf046-*.json`.
Numeric grid caches and steering subcell refinement offered too little benefit.
Compiled contact resolution passed 24,900 exact mutable contact solves but
packing/callback overhead reduced the overall win, including a lower query
threshold trial. It was removed; the original contact arithmetic stays.

The first grid/bucket/voxel experiments accidentally hashed an unused transparent
renderer canvas. Their timing and complete-state results remain valid; their
pixel results **are not visual evidence**. The refinement experiment fixed the
surface but compared warmed baseline pixels to the first repeat and reported
four failures. Every actual A/B pair matched. The final harness explicitly
requires a painted surface and paired battle/minimap pixels; raw failures and
earlier files are preserved, not edited into passes.

## Reproduce and roll back

Serve the candidate and an independently archived VF-045 build on different
ports. Install tools with `npm ci --prefix tools`, verify the kernel/build, then:

```bash
CHROME_BIN=/usr/bin/chromium \
VF_BASE_URL=http://127.0.0.1:52631 \
VF_BASELINE_URL=http://127.0.0.1:52632 \
VF_BASELINE_COMMIT=f1fef09bee1917e5bdc7efb27fd776031b9869cc \
VF_BATTLE_SIZES=1000,2000,5000,10000 VF_REPEAT=3 \
VF_EVIDENCE_NAME=local-v2-scale.json node tools/regress_v2_battle_scale.mjs
```

`VF_AUTONOMOUS=1` clears manual attack orders. `VF_KIND` selects swarm, mixed,
Militia, capital or Machine fixtures. `VF_WASM_OFF=1` proves the full fallback;
`VF_EDITION=v1` exercises V1. Override `VF_TICKS`, `VF_WARM` and `VF_FRAMES` to
record longer windows; never mix diagnostic profiling into performance claims.
CI blocks kernel reproducibility, independent ordered/physical checks and full
battle/pixel parity; it records timings without imposing noisy CI speed gates.

Rollback is a normal revert of the VF-046 commit, followed by a monolith rebuild.
No save schema, authoritative ship metadata or external migration was added.
