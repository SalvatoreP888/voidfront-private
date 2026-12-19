# VF-036: large-battle performance and Militia

Measured simulation time fell **19.3%** in the paired 460-ship combat fixture.
Serialized gameplay state matched the accepted baseline in all ten samples, including
ship motion, pilot memory, directional shields, live ordnance, hull damage,
wrecks, crew and RNG (scratch-grid query stamps are excluded). No simulation timestep, battle-size limit, visual quality,
existing faction balance, projectile ordering or contact policy was changed.

## Source identity and measurement

Baseline: `90ac3eb2fb4282482dc8aacbb3fa180c2c2ad35a` (accepted UX v2 build).
Candidate: [`1bdbfca51c8330f926fa67b96c6ee42f8ea5bd56`](https://github.com/SalvatoreP888/voidfront-private/commit/1bdbfca51c8330f926fa67b96c6ee42f8ea5bd56).
The captured working-tree main-module SHA-256 is `7e64461916b2b0bf2cc2c29c2d0a40d16f5535688a376726b5f8b0cc5d7bc024`.
Baseline main-module SHA-256: `9bf69b8ca8e77f2302d49682fe0fde1054e340997c3cea9b3ab10fce7fcd2a92`. Both served files were checked
against their corresponding sources after measurement. The raw file records the
actual capture-time HEAD and dirty-worktree state; it is not relabeled as a
post-commit run.

Raw evidence: [`vf036-swarm-paired.json`](../tools/perf_evidence/vf036-swarm-paired.json).
Initial campaign profile: `tools/perf_evidence/20261004-232414-90ac3eb.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
The old projectile fixture did not reach its 100-round threshold; its
[raw result](../tools/perf_evidence/20261004-232822-90ac3eb.json) is retained, but
it is not used to claim busy-battle improvement. The follow-up
`tools/perf_evidence/20261005-000233-90ac3eb.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) has
1.966 ms/tick versus 2.035 baseline (about 3.4% less simulation time). Its
render median is 8.989 versus 8.796 ms/frame, within the observed software
render timing spread; no renderer speed improvement is claimed.

Chrome 151.0.7922.173, headless Linux, 1280×800, DPR 1, CPU simulation and
Canvas 2D. SwiftShader flags were present; **software only, no hardware-GPU
performance claim**. Five fresh samples per build alternate execution order in
one browser. Reset seed is 79321; 400 fighters, 24 bombers and 36 escorts use
real weapons. Production is disabled for this fixed-population fixture; all
other combat rules stay active. Each sample warms up independently and then
runs 120 warm-up ticks, 300 measured ticks and 120 rendered frames.

| Median | Baseline | Candidate |
|---|---:|---:|
| Simulation, ms/tick | 10.109 | 8.155 |
| Render, ms/frame | 8.650 | 8.223 |
| HUD, ms/call | 0.720 | 0.760 |

All samples finish with 456 living ships, 279 live rounds and 99 wreck fragments.
Complete-state fingerprint: `5c6cd6a42366ae4850b0673a87b114840d2bc0563548e47a54218945aaed8be2`.
Rendering timing varies (including occasional long frames); this change targets
simulation work. These short runs do not establish p99 latency, sustained
multi-thousand-ship capacity, 30× playback throughput, or hardware-GPU speed.

## Measured bottlenecks and changes

CPU sampling identified movement/steering, grid candidate enumeration and
projectile updates as the largest simulation costs. The implementation:

- Reuses the ordered steering neighborhoods for obstacle-smoothing checks.
- Filters impossible projectile/hull pairs with conservative per-hull boxes,
  preserving the original cell and actor iteration order and exact narrowphase.
- Reuses identical turret/shot aim solutions and unmodified acceleration lengths.
- Caches the exact undamaged-engine spin damping value.
- Skips expensive system-boundary length calculations inside a conservative
  interior square; the reference boundary response still handles the edge.

## Militia identity

Only fighter, bomber, frigate, destroyer and cruiser hulls are legal. Opening
fleets, shipyards, relief waves, manual deployment, task forces and sandbox
trials enforce the same rule. A mining cruiser provides the command camera;
there are no carriers, battleships, flagships, bastions or Drone Tenders.
Existing population governors are retained; no new cap is introduced.

The civilian fleet has asymmetric cargo pods, exposed trusses, patched amber
and sea-green hulls, volunteer crews and civilian names. Its five classes use
scrapshot repeaters, quarry demolition charges, salvage coilguns, scatter
batteries and freight mass drivers. Cutters add bottle-rocket racks; cruisers
mount a physical repurposed quarry cutter. Specialist mounts can be disabled
by damage. Reinforcement convoys and shipyards favor large volunteer wings.

## Validation and CI

The lockfile is now committed, `npm ci` is verified, and the static server root
is portable. CI serves the candidate and archived accepted baseline and blocks
on full battle-state parity, Classic outcomes, pilot behavior, Militia rules and
core invariants. A missing explicitly supplied Classic reference fails the gate.

The historical `a80212f3…4ca4d0` golden file remains untouched. Baseline and
candidate both produce `bdf78c31…31a3be5`; the historical audit remains visible
and advisory in CI. It is not silently recaptured or presented as passing.

Rollback: revert the implementation commit and rebuild the monolith. This
also reverts its CI repair; retain the lockfile and portable server changes in
a follow-up if only the gameplay change needs rollback.
Local checks passed for pilots, Militia, imperium, roster, save, spatial and
Classic rounds compared to the accepted baseline. Alpha has one unavailable-GPU
skip. The impact suite fails the same four checks on baseline and candidate:
two legacy-golden comparisons and two fault-injection checks assuming an
impact on the final tick. Ordering, candidate equivalence, topology and finite
physics pass. Desktop/mobile QA passed modular and monolith flows with zero
console/page errors; a same-tick Canvas combat image matched pixel-for-pixel.

Hardware WebGPU render/compute, long battles and device-specific frame pacing
remain unverified in this cloud environment.
