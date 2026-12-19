# VF-050 verification

VF-050 implements placement-dependent thruster physics for new V3 battles
and reduces repeated work during fleet growth and destruction. All 15 faction
identities, 138 stock component designs, palettes and native weapons remain.
Movement and consequent battle outcomes intentionally change for new battles.
Archived battles retain their saved movement rules.

Candidate game source: `b976be73c427b815f495fe05776e55ac4291fa56`.
Frozen VF-049 reference: `800dfac883d4b59fb9bc20520182b5e3701d0330`.
The [build manifest](../tools/build_manifest.json) identifies all sixteen inputs
and the generated standalone file. The `tools/perf_evidence/vf050-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
binds the final test outputs and raw evidence to this source commit. Subsequent
documentation/evidence commits do not change the game inputs.

## Mounted forces and control

Main engines apply force in their actual rotated direction at their physical
component centers. Maneuver modules provide opposed lateral/forward pairs.
The bounded allocator uses those forces and their torque about the surviving
center of mass. A damaged or unpowered engine cannot supply a fictitious
correction. Surviving mass and rotational inertia determine acceleration;
turning pivots around that mass center. Detached sections inherit the parent's
drive rotation and the velocity at their position.

The controller calibrates engine strength from existing class thrust and turn
ratings, including the existing agile-fighter multipliers. Empty editor margins
do not change authority. It remains an arcade fleet controller without fuel,
exhaust obstruction or crew routing. No weapon values, subsystem cadences,
production governors, timestep, ship limits or debris lifetimes are changed.

The Shipyard flight check reports **Engine balance** in grid cells; **Systems**
marks the mass center. Desktop 1,440×900 and mobile 390×844 views were inspected
in Chromium. The balance readout is reachable on mobile with no horizontal
overflow. Existing editing, mirrored placement, undo/redo, import/export and
deployment controls pass in modular and standalone builds.

New saves retain the movement rule and drive angular velocity. A save without
the new rule uses the archived motion path. A frozen VF-049 V3 save continues
for 120 ticks to the identical complete graph; resetting it creates new V3
physics. The existing four representative VF-048 archive cases also pass.
Malformed angular state is rejected before replacing the running battle.

Component forces integrate once on the host when compute is selected.
Full and compact readbacks retain that motion; a failed readback completes
the tick on CPU without integrating it twice. Shields and contact processing
remain available on compute. Successful/failed full/compact recovery coverage
uses a mock host bridge; it does not qualify a real device or shader.

## Sustained work and correctness

Native steering now packs only actors required by dense queries. It reuses the
candidate count already obtained by the ordered neighborhood traversal. New
ships and changed spatial buckets can be registered during the same tick;
they no longer invalidate native steering for every remaining actor. Capacity
growth retains earlier records and complete candidate packets. Sparse queries
continue through the existing ordered JavaScript arithmetic. Shared intact
component output and propulsion matrices avoid repeated voxel scans and matrix
construction. Damaged hulls retain independent revision-based state. Damaged
sprite canvases are reused and their atlas version changes after repainting.

The independent steering oracle verifies 101,608 exact scalar values, including
700 dynamic comparisons covering births, duplicate insertions, new buckets,
capacity growth and rebuilds. The original WASM arithmetic binary is unchanged.
Reset/load release packed allocations. Historical goldens and earlier release
evidence are unchanged.

All 36 final verification runs pass. Alpha has one expected adapter-availability
skip; the other runs have no skipped assertions. Coverage includes:

- 148 physical force/control assertions, including every stock design,
  off-center torque, jet compensation, rotated engines, health/power limits,
  center-of-mass changes and empty-margin invariance.
- Actual browser flight: stable healthy engines, turning after drive/jet loss,
  repair stabilization, unpowered coasting, physical pivot and fragment motion.
  A new save resumes for 240 ticks to the identical complete graph.
- All 679 unchanged physical-impact assertions in each distribution, including
  capital/outpost fire against fighters, shields, ricochets and obstructions.
- All factions on both sides, native arsenals, specialist saves, pilots,
  tactics, formations, manual orders, reinforcements, Concord transfers,
  rosters, telemetry, spatial bookkeeping and 54,000 independent voxel traces.
- Exact native/JavaScript CPU and GPU host input packets, full-state and pixel
  comparisons, modular/standalone construction and save continuation.

[Flight and save evidence](../tools/perf_evidence/vf050-thrusters.json),
[mock compute recovery](../tools/perf_evidence/vf050-thruster-bridge.json),
`tools/perf_evidence/vf050-wasm-kernel.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf050-impacts.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf050-factions.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf050-host-bridge.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

Four sustained cases run 3,600 ticks across all three systems, with production,
reinforcements and 30-second physical debris enabled. Every sampled state has
finite combat and a correct roster. All four restore and continue for 120 ticks
to identical complete graphs. All finish with zero steering invalidations.

| Scenario | Initial ships | Living at tick 3,600 | Peak sampled rounds | Peak sampled wrecks | Newly built ships still alive |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mixed | 1,000 | 718 | 990 | 489 | 304 |
| Militia | 600 | 313 | 583 | 856 | 201 |
| Capital | 180 | 1,046 | 2,001 | 321 | 945 |
| Machine | 1,000 | 772 | 304 | 2,157 | 557 |

`tools/perf_evidence/vf050-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

## Paired performance measurements

The frozen VF-049 comparison isolates the performance changes by disabling
only the new movement rule on both builds. Both use native ordered steering.
The capital fixture starts with 600 ships across three systems, with production,
reinforcements and 30-second debris. Three alternating pairs use 1,200 warmup
ticks, 600 measured ticks and 60 render frames at 1,280×800, DPR 1, seed 79321.

| Same old movement | VF-049 | VF-050 |
| --- | ---: | ---: |
| Median simulation / tick | 27.92 ms | 27.97 ms |
| Median render / frame | 22.32 ms | 22.51 ms |
| Packed actor records | 2,551,946 | 32,240 |
| Steering invalidations | 373 | 0 |

This sample uses 0.2% more simulation time and
98.7% fewer packed actor registrations. All six complete saved graphs,
three battle-pixel pairs and three minimap-pixel pairs match VF-049 exactly.
At tick 1,800 the fixture has 2,024 living ships,
458 engaged ships, 1,579 rounds and
459 wrecks. State fingerprint:
`fe04f930df907c49e0420a98ec78410cb7dc9ebdab4a04b906e29001be587457`.
These three-sample medians describe this runner and fixture only.

`tools/perf_evidence/vf050-capital-performance.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The separate scale comparison uses identical new physics on both paths,
disabling WASM only for the JavaScript reference. It measures the retained
native arithmetic against ordered JavaScript, not a release speedup over
VF-049. Each scale uses three alternating pairs, 180 warmup ticks, 180 measured
ticks and 60 render frames. Seed, viewport and battle settings match.
Graph comparisons omit only the derived `_staticMark` drawing-cache stamp.

| Initial ships | JS simulation / tick | Native simulation / tick | Less simulation time | JS render / frame | Native render / frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 19.38 ms | 15.74 ms | 18.8% | 10.66 ms | 10.92 ms |
| 2,000 | 38.79 ms | 28.19 ms | 27.3% | 13.45 ms | 12.67 ms |
| 5,000 | 88.90 ms | 74.80 ms | 15.9% | 21.36 ms | 22.45 ms |

All eighteen complete-state samples and nine paired battle/minimap pixel
comparisons pass. The 5,000-ship fixture finishes with 4,803 living/engaged
ships, 232 rounds and 50 wrecks. Its full-state fingerprint is
`0482fc54d7e46f149c9b71f5f6b965c3fecc7c87cc2c6e44a491d3c5e94b6226`.
Native rendering is slower at 1,000 and 5,000 in these samples. No overall
render speedup, real-time battle-size guarantee or hardware FPS gain is claimed.

`tools/perf_evidence/vf050-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

Initial capital optimization attempts preserved state/pixels but were slower.
They are retained as development measurements: the
`tools/perf_evidence/vf050-capital-performance-initial.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf050-capital-before-query-count.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
and `tools/perf_evidence/vf050-capital-profile.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
Their draft source hashes differ from the released source and their timing
results do not qualify the release. The
`tools/perf_evidence/vf050-sustained-before-fragment-motion.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
preceded the detached-drive-rotation correction. The
`tools/perf_evidence/vf050-scale-before-fragment-motion.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
was intentionally stopped after the 1,000/2,000 cases to apply that correction;
its recorded TargetCloseError and incomplete result are excluded from the final
passed gates. Final reports rerun these cases against the corrected source.
An initial standalone runner URL ended in `.html/`, returning 404 and timing
out before any assertions. Its `tools/perf_evidence/vf050-v3-standalone-before-url-correction.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
has zero assertion counts but process exit 1; it is excluded from passed gates.
The corrected base URL plus `VF_APP_PATH` passes without a game-source change.

## Limits and rollback

These are local Chromium 151 software CPU/Canvas runs. One GPU adapter gate
is skipped, and mock compute recovery is bounded host coverage. Hardware GPU
throughput, hardware device-loss behavior and GitHub Actions status were not
observed. The largest short fixture starts at 5,000 ships; the four sustained
fixtures cover 60 seconds of simulated time. They do not establish an unlimited
battle size or hours-long memory plateau. Normal three-second debris default,
supported blueprint grid/radius bounds and existing production governors remain.
No actors, contacts, projectiles or damage are omitted to improve timing.

For rollback, restore `800dfac` and its generated standalone file through a
normal revert/release, without rewriting branch history. Export saves first
and retain the matching VF-050 build with new-physics saves: VF-049 may ignore
the new movement rule. Existing older saves remain compatible with VF-050
within the archive fixtures above. See [component mechanics](COMPONENT-SHIPYARD.md).
