# VF-051 verification

VF-051 reduces collision-stage overhead while preserving VF-050's complete
physical behavior. All 15 factions, 138 unique connected stock designs, paint,
native weapons, Shipyard parts and controls, thruster placement physics, AI,
reinforcements, production governors, debris, effects, saves and sandbox flows
remain. No actors, projectiles, contacts, collision passes or subsystem cadences
are cut. Save format and movement rules do not change.

Frozen game source: `77d5c283ed9482ae3f9496da8f007d105e57b779`.
Frozen VF-050 reference: `3270e23dff3276ea10589eba6c3bbca75feda0c8`.
[Build manifest](../tools/build_manifest.json): sixteen inputs, builder
`vf051-1`, standalone SHA-256
`89c174093e723e5ba3042202929cd2843d24dfb3107fa4002046f1542f6d2b12`.
The `tools/perf_evidence/vf051-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
binds commands, environments, complete outputs, raw reports and source hashes.
Subsequent documentation/evidence commits leave those game inputs unchanged.

## Exact batched contacts

The previous hot path crosses JavaScript objects repeatedly while traversing
candidate buckets and resolving contacts. Large stages now pack every actor
once, build sparse native point grids and complete all three original ordered
passes in one native call when possible. The Float64 solver preserves original
row/cell/insertion order, alias handling, radius classes, structural-mass weights,
impulses, clamps and the early exit after a contact-free pass. Its reproducible
AssemblyScript build disables fast math; browser `Math.hypot` remains the original
distance implementation. Rendering, compute shaders and component rules are
unchanged.

A weak actor cache prepares local rectangles containing every possible static
hit. Static sweeps retain all original intersections, slide passes and the
original cell/insertion tie order. A singular vector or movement outside a
prepared rectangle returns that exact pair to the retained host solver. If a
stage needs more than eight host callbacks, it restores its entry snapshot and
replays **every** JavaScript pass. Native exceptions, including after successful
chunks and host pairs, use the same atomic replay. The callback threshold and
512-live-entry native activation threshold choose a cheaper complete path;
neither is a contact, actor or work cap.

The retained `moveSafe`, `segCircle` and renamed `separateShipsJS` function bodies
are byte-identical to VF-050. Published spatial grids preserve original ordered
membership, contact-stage build counts and occupancy, including the fighter
grid's original final-pass-start membership. Weak caches and cleared actor lists
release retired fleets. Numeric scratch capacity grows with the full workload;
reset/load discard peak buffers and static packets.

## Final paired measurements

Chromium `Chrome/151.0.7922.173`, local **software CPU/Canvas**, 1,280×800,
DPR 1, seed 79321. Each fixture uses **five alternating reference/candidate pairs**
and 60 render frames. Swarms and the small battle use 180 warmup and 180 measured
ticks. The growing capital fixture uses 1,200 warmup and 600 measured ticks,
production, reinforcements, three systems and 30-second physical debris.
Both builds retain mounted thruster physics; neither native execution nor that
movement rule is disabled. Stage profiling is off.

| Fixture | Initial ships | VF-050 sim ms/tick | VF-051 sim ms/tick | Sim time saved | VF-050 / VF-051 render ms/frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Swarm | 1,000 | 15.31 | 14.23 | 7.0% | 11.28 / 10.66 |
| Swarm | 2,000 | 31.28 | 27.78 | 11.2% | 13.50 / 14.09 |
| Swarm | 5,000 | 72.16 | 63.54 | 12.0% | 21.85 / 20.86 |
| capital | 600 | 30.30 | 29.82 | 1.6% | 23.25 / 23.13 |
| small battle | 200 | 4.62 | 4.17 | 9.7% | 7.80 / 7.58 |

Every complete saved graph matches the independent reference across all repeats.
Every A/B battle-pixel and minimap-pixel pair matches, reading the actual selected
Canvas surface rather than a spare overlay. All fleets are finite, physically
engaged and roster-consistent. These are fixture medians on this runner; render
timing varies despite identical render inputs and pixels. No general rendering
speedup, hardware GPU throughput, device FPS or unlimited-battle claim is made.
The 200-ship fixture uses the retained complete JavaScript solver; its timing
difference is not attributed to the new native contact solver. Growing-capital
simulation remains roughly level in this sample.

`tools/perf_evidence/vf051-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf051-capital-performance.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf051-small-battle-performance.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The following deterministic counters come from the first candidate sample for
each fixture. Additional samples remain in the raw reports. Whole-stage replays
are complete original JavaScript work, never missing interactions. Prepared
region fallbacks are exposed separately from native failures.

| Fixture / initial ships | Completed native stages | Host pairs | Complete JS stage replays | Native failures | Native bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| scale / 1,000 | 360 | 0 | 0 | 0 | 589,824 |
| scale / 2,000 | 360 | 0 | 0 | 0 | 1,114,112 |
| scale / 5,000 | 360 | 0 | 0 | 0 | 2,097,152 |
| capital / 600 | 1,800 | 0 | 0 | 0 | 1,114,112 |
| small battle / 200 | 0 | 0 | 0 | 0 | 0 |

## Sustained battles and regression coverage

All **43 final verification runs** pass. Alpha has one expected
hardware-adapter availability skip; every other final gate has zero skips.

- Independent contact response: **118,400 exact position/velocity values**,
  **160 ordered grids**, dense chains, radius boundaries, crossing buckets,
  zero-distance pairs, world edges, unavailable native execution, failure after
  partial native writes and prior published chunks, and fully completed native
  stages. Both modular and standalone distributions pass.
- Independent static motion: **30,000 exact coordinates or atomic fallback
  values** across 15,000 cases, overlapping/tied circles, large rocks, grazing,
  world edges, long sweeps, geometry replacement and an empty world. Peak native
  storage and actor references release on reset. Both distributions pass.
- **101,608 exact steering values**, **54,000 independent voxel traces**,
  **148 force/control assertions** covering all stock designs, and all
  **679 physical-impact assertions** in each distribution.
- All factions on both sides, native arsenals, AI/pilots, formations, militia,
  manual orders, reinforcements, Concord transfers, rosters, telemetry, component
  editing, import/export, undo/redo, portable saves and mobile workspace controls.
- Modular/standalone construction, thruster flight and exact saved continuation;
  representative frozen VF-049 movement and VF-048 save compatibility. Complete
  CPU/GPU host packets and successful/failed compute recovery remain covered;
  mocked recovery is host coverage, not real shader/device qualification.

Mixed, Militia, capital and Machine battles run **3,600 ticks** across all three
systems with production, reinforcement waves and 30-second debris. Every
sample has finite combat and a correct roster. All four reset/load and resume
for 120 ticks to the exact uninterrupted graph. The independent frozen VF-050
build repeats all four scenarios and reaches the **same complete battle graphs
and saved continuations**.

| Scenario | Initial ships | Living at tick 3,600 | Peak sampled rounds | Peak sampled wrecks | Newly built ships still alive |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mixed | 1,000 | 718 | 990 | 489 | 304 |
| Militia | 600 | 313 | 583 | 856 | 201 |
| Capital | 180 | 1,046 | 2,001 | 321 | 945 |
| Machine | 1,000 | 772 | 304 | 2,157 | 557 |

`tools/perf_evidence/vf051-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf051-sustained-reference.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf051-contacts.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
[static motion oracle](../tools/perf_evidence/vf051-contact-motion.json),
`tools/perf_evidence/vf051-host-bridge.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

## Development evidence and limits

Profiles and rejected prototypes remain in raw evidence and are explicitly
excluded from final passed gates. Per-pair native scans, per-actor responses,
query caches, widened empty-space steering and propulsion packets did not show
a dependable total-tick gain and are absent from the shipped implementation.
Draft coverage failures and a discarded propulsion save mismatch are preserved
as failures, not counted as passes. Initial small native-motion rectangles
fell back correctly but failed the positive-native-execution assertion; final
motion/contact gates replace them. The first setup check omitted `--manifest`'s
required path and failed before executing the build; its corrected check passes.
All 279 historical golden/evidence files are unchanged.

The largest short fixture starts with 5,000 ships. Sustained coverage is 3,600
ticks plus continuation, not an hours-long memory plateau. Representative
archive cases do not establish every possible historical-save combination.
Real GPU shader throughput and hardware presentation are unqualified. Local
tests do not report GitHub Actions status.
An attempted Actions API read returned `Forbidden`; its status remains unobserved.

Rollback uses a normal revert/release to VF-050 `3270e23` and its matching
standalone file. Physical rules and save format are unchanged; retain portable
exports before rollback.
