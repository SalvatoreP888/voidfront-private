# VF-056 verification

VF-056 distributes attacking wings across a wider front, gives factions distinct
approach and firing behavior, and optimizes measured movement, targeting and
projectile-query costs. Fighters continue their physical attack and evasion passes.

Application and harness freeze: `9bb2c9f7ee1c79134770ad89d939951baefe0387`.
The final harness strengthens projectile-generation coverage; game inputs are
byte-identical to application commit `2e948004683dbd1dca67f9c00cef9437508c3ca0`.
Reference: `baadbb6a5ea090e89256c17927b0ee0482d42e18` (VF-055).
Builder `vf056-1` uses twenty inputs. The generated standalone contains
1,134,878 characters; SHA-256
`7045105f5135dcef8a1522012e81655a3891d5826d1bb4593c391a605e45a237`.
Documentation and evidence commits do not change these application inputs.

## Wider fronts and faction tactics

New default V3 battles save `doctrine-v1`, alongside the existing `frontline-v1`.
A shared five-Hz navigation plan collects every eligible local opposing contact
through the tactical spatial grid. Stable wing assignments distribute approaches
across those contacts. Militia uses broad flanks, Veyra pairs approach from
opposing angles, Machine cells share local focus preferences, and human capitals
maintain firing lines. Other factions retain distinct profile widths and angles;
broadside ships retain their original physical battery positioning.
Physical avoidance and collisions can bend approach lanes. Veyra pairing
coordinates approach angles; its existing emitter timing and disc physics remain
unchanged. Existing capital range holds remain until repositioning is needed.

Lateral approach offsets fade near contact. Fighters keep their existing physical
attack passes rather than holding a capital firing position. Each ship still
acquires and fires through its own sensors, weapon eligibility, reservations and
interception calculation. Focus preferences cannot expose unseen targets. Manual
commands, repair withdrawal, staging, existing sensor locks and committed warp
journeys take priority.

A real 336-ship Militia/Veyra fixture starts 160 fighters and eight cruisers per
side. Its fighter approach spans grow from approximately 833 units to 4,153 and
5,596 units, with moving forward goals and just two shared navigation cohorts.
Over 60 simulated seconds, 71 Militia and 160 Veyra fighters fire; 2,550 physical
impacts occur. All sixteen factions pass both-side approach and firing-position
checks with their own component designs. Machine cell tests exercise actual
sensor selection, manual target priority and sensor bounds. Participation and
behavior checks do not establish equal faction win rates.

## Optimization and fidelity

The frozen VF-055 5,000-ship diagnostic averaged 85.06 ms/tick under stage
instrumentation. Movement accounted for approximately 60.7%, arsenals 15.2%,
ship contacts 13.8% and rounds 7.5%. These diagnostic timings identify work;
the final comparisons below disable profiling.

- Target scans iterate ordered sensor buckets without repeatedly copying contacts.
  Candidate ordering, live eligibility, claims and interception remain unchanged.
- Projectile queries reuse exact broadphase membership while reevaluating threats
  against live velocity, age and state. Small fields retain the original traversal.
- Steering rejects only geometrically proven noncontributing neighbors, retaining
  Float64 arithmetic and the original operation order for contributing neighbors.
- Movement skips static sweeps only when an existing valid empty-region certificate
  covers the whole segment. Cold, stale or nonempty regions use the original sweep.
- Arsenal scans reuse arrays and repeated eligibility checks; tactical movement
  avoids redundant distance calculations. Scan preferences are prepared once per
  query rather than once per candidate.

The independent pure gates check 1,923 ordered target outcomes, 1,781 projectile
queries, 6,655 motion sweeps and 41,472 steering boundary cases. The doctrine
weight fixture compares 272,000 Float64 weights against the original formula.
No ships, rounds or debris are culled by these optimizations. Design geometry,
paint, weapons, damage, timestep, physics, collision iterations, debris lifetimes
and production governors are unchanged.

## Saves, probes and interface

Shared doctrine decisions, including empty contact plans, are saved AI memory.
A checkpoint at tick 125 reproduces the complete save immediately and after
120 more ticks. Seven malformed version/cache cases reject before mutation.
Projectile guard checks also compare pre-save/restored and uninterrupted/resumed
references. Naturally stale references in severed mounts are retained in the saved
graph; actual firing functions reject their mismatched generations without
mutating the save. Healthy copied mounts also reject forced generation mismatches.
Compute-probe preparation restores doctrine, frontline, pilot, wing and RNG
memory. The 800-ship probe gate covers classic, frontline and doctrine rules.

A live frozen VF-055 archive resumes with identical complete state, battle pixels
and minimap pixels. Independent older archive gates remain in the release matrix.
Old live saves preserve their stored AI; start a fresh battle to use the new
faction tactics. New-doctrine saves require this release.

The modular and generated standalone interfaces cover visible V3 start, Modern
UI, desktop 1280×800 and mobile 390×844 layouts, interactions and console errors.
Standalone HTML is served unchanged over loopback because managed Chromium blocks
file URLs. The browser policy is not bypassed.

## Qualification and measurements

All **58 command gates pass** against the same frozen application and harness. 476 historical golden and evidence files remain byte-identical. One optional hardware-WebGPU check is skipped; the raw report gives its reason.

The `tools/perf_evidence/vf056-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) contains commands, environments, source hashes, raw output and build manifest. Timing suites ran sequentially with no other browser tests.

### Implementation speed against VF-055

The legacy-AI comparison disables only the new doctrine on both applications and retains native kernels on both. Each size uses three alternating pairs, 180 warmup ticks, 180 measured ticks and 60 rendered frames; seed 79321, viewport 1280×800, DPR 1. All nine complete-state, battle-pixel and minimap-pixel pairs match. Ships acquire targets autonomously. State comparisons exclude only the derived `_staticMark` query scratch field.

| Initial ships | VF-055, ms/tick | VF-056, ms/tick | Tick time reduction | VF-055 render, ms/frame | VF-056 render, ms/frame |
|---|---:|---:|---:|---:|---:|
| 1,000 | 20.51 | 20.22 | 1.44% | 13.53 | 13.02 |
| 2,000 | 40.60 | 41.21 | -1.51% | 15.52 | 16.21 |
| 5,000 | 90.96 | 86.82 | 4.55% | 25.78 | 25.60 |

These are median per-sample mean timings from finite cloud CPU/Canvas fixtures. They establish implementation changes on identical legacy behavior; they do not imply a constant FPS or the same gain on every device.

Timing samples overlap. The three matched 5,000-ship pairs have tick-time reductions of 4.96%,
-0.95% and 0.22%; their paired median is 0.22%. At 2,000 ships, the paired
mean slowdown is 0.349 ms with a 1.843 ms sample standard deviation. These
small samples support a modest, qualified optimization result. They establish
neither a universal speedup nor regression-free performance. Feature, state
and pixel preservation are verified independently of those timings.

### New faction tactics: native versus complete JavaScript

This separate comparison uses identical new tactics on the same application, with complete ordered JavaScript arithmetic as the reference. All nine complete-state and both pixel comparisons match. These values measure retained native acceleration; they are not a gain claim against VF-055.

| Initial ships | Ordered JS, ms/tick | Native, ms/tick | JS render, ms/frame | Native render, ms/frame |
|---|---:|---:|---:|---:|
| 1,000 | 22.44 | 20.88 | 12.38 | 13.90 |
| 2,000 | 54.33 | 39.84 | 17.90 | 16.53 |
| 5,000 | 110.88 | 86.56 | 22.56 | 24.15 |

### Sustained battles

Five three-system scenarios retain production, relief, destruction and 30-second debris for 3,600 ticks. Every full-state portable checkpoint reproduces 120 further ticks of uninterrupted combat.

| Scenario | Initial ships | Final live ships | Peak sampled rounds | Peak sampled wrecks |
|---|---:|---:|---:|---:|
| Mixed | 1,000 | 849 | 2,156 | 498 |
| Militia | 600 | 358 | 1,393 | 634 |
| Capital | 180 | 1,604 | 3,141 | 627 |
| Machine | 1,000 | 1,199 | 813 | 1,591 |
| Veyra | 1,000 | 649 | 2,153 | 1,011 |

Raw evidence: `tools/perf_evidence/vf056-fronts-modular.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), `tools/perf_evidence/vf056-fronts-standalone.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), `tools/perf_evidence/vf056-legacy-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), `tools/perf_evidence/vf056-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), `tools/perf_evidence/vf056-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), and `tools/perf_evidence/vf056-baseline-swarm-profile.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).


The existing CI historical-golden audit remains nonblocking against frozen
VF-048, as before this change. Its already documented baseline mismatch is
unchanged; the release gates use complete frozen-archive continuation and
same-content comparisons. Original golden expectations are retained.

An intermediate application freeze (`a98fa6df6cefc2730a23a53f55d10b204ee561be`)
matched all nine legacy-AI state and pixel pairs and reduced the 5,000-ship median
by 9.34%, but its 2,000-ship median was 5.13% slower. That mixed result motivated
the final bucket, sparse-query and cached-certificate changes. Intermediate
measurements remain labeled as historical evidence rather than final results.
An earlier fixture reset accidentally reenabled doctrine during a purported
classic comparison; that run was stopped and excluded. The qualification driver
also initially pointed the thruster archive gate at VF-048 instead of VF-049;
the correct frozen reference was selected before rerunning that gate. The sandbox
gate initially assumed every inactive turret reference must have a current
projectile generation. A severed Clockwork turret disproved that assumption before
saving; exact restoration and actual firing rejection were verified, and the gate
was strengthened to exercise these guard semantics. Application code was unchanged
by that test correction.

Final timing measurements use one Chromium 151 instance at a time on the cloud
host, CPU simulation and Canvas/software rendering. They do not qualify the
user's Mac FPS or physical hardware WebGPU performance. Sustained checks cover
five fixtures for 3,600 ticks (60 simulated seconds), rather than indefinite
sessions. Host-bridge recovery tests include mocks.

Rollback uses a normal revert and monolith rebuild, without rewriting history.
Keep the pinned VF-055 reference for prior saves. A rollback to VF-055 cannot
continue the new doctrine rules.
