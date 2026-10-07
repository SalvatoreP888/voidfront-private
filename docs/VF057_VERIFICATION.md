# VF-057 verification

VF-057 shows the real condition of damaged component ships, adds fleet relief
and reserve decisions, and fixes reinforcement controls that left placement
armed or moved the page away from its controls. The sandbox retains its faction
designs, physical weapons, fighter attack passes and existing production rules.

Corrected application and harness freeze:
`2276d6f71c61e5e4f0b2f2bb3404f579e16a3d3d`.
The driver records **89 actual guarded inputs** and fingerprint
`ee0f025316a29624709586ddd37967b22fd77e3f50e1f4f33e8bbcbc71156762`.
The regenerated tracked manifest matches all 22 application inputs. The standalone
contains 1,163,983 characters; SHA-256
`0aaffa460015050cda502fe87a0c523d9115c2a89d7156318d58cdce12e01311`.

All **71 command gates complete successfully** on this unchanged source and
89-input fingerprint. The separately recorded successful 900-second soak ran
before the final matrix; both retain this source identity. There are 4,449 logged
PASS assertions, zero FAIL assertions and three explicit hardware-adapter SKIPs in the command matrix.
All earlier 68-gate / 4,418-PASS figures refer specifically to the archived
pre-registry-fix `e5890eaa3b2092e4c399d6fd0a0ca4f5a23d76ca` matrix under
`/tmp/vf057-pre-registry-fix-e589/`. Its earlier 86-input fingerprint and monolith
hash are historical evidence, not the corrected build identity.

## Component damage

New V3 battles save `damage-v1`. Breached armor edges, damaged-system flicker,
emergency-power status and venting are derived from surviving component health,
actual available power and damaged thrusters. They add no energy, protection,
actors, physical particles or healing. Revision-keyed caches and limited visual
detail keep these cues separate from the simulation; the limits apply to cues,
not ships, projectiles or debris. A real refit clears the damaged presentation.

The pure presentation gate covers all 146 stock designs and records 593 passing
checks. The rendered gate records 13 passing checks and one explicitly unavailable
hardware-WebGPU check. Its wounded capital survives with five damaged parts, one
failed part, three breaches and 54.52% of rated thrust. The emergency-power fixture
reports 69.34% actual available power. The wounded capital keeps moving and firing
with identical physical continuation when cues are enabled or disabled. That
comparison excludes only the deliberately different damage-rule markers and the
derived `_staticMark` scratch field. Repeated rendering itself preserves the
complete portable state and RNG.

Canvas reference and instanced rendering produce matching real damage pixels.
The interior view and mobile battlefield remain usable. Physical hardware
WebGPU rendering is unqualified because this cloud browser exposes no compatible
adapter; a software Canvas result is not a hardware GPU result.

## Fleet teamwork

New V3 battles save `teamwork-v1` together with the existing frontline and doctrine
versions. Shared local plans divide the approach into nine lanes, identify
pressure from actual allied sensor locks, commit rear wings and direct nearby
ships to attack the pursuers of wounded allies. Each faction retains its own
support, lane and cell profile. Fighters receive moving attack goals and retain
their individual attack and evasion passes.

Coarse proximity alone cannot reveal an enemy. Every ship still acquires a real
target through its own sensors and fires through the existing physical weapon
rules. Active locks and attack runs, manual commands, repair withdrawal, home
assembly, committed transfers and warp take priority. Support is an attack
decision; it does not heal the damaged ship or improve its statistics.

The rendered teamwork gate passes 29 checks, including all sixteen factions,
both-side intervention and reserves, sensor bounds and command priorities. Its
physical fixture records 14 and 32 fighters firing on the two sides, 440 impacts,
finite physics and an exact live roster. These counts prove participation, not
equal faction win rates.

At tick 125, portable saves preserve observed contacts, pressure and empty
decisions. Immediate roundtrip and uninterrupted/resumed continuation match.
Ten malformed version, context and decision-plan variants reject before mutation.
The pure gate retains 10,017 contacts without truncation and compares 136,000
pre-cache decisions exactly after recreating derived contexts.

The 800-ship mock-engine probe retains its three historical classic/frontline/
doctrine pairs and adds a fourth full-teamwork pair. A real nearby allied sensor
lock is saved in the fourth pair's committed contact plan. All eight control/probe
runs preserve live world, RNG, pilot, wing and shared decision memory and produce
equal subsequent goals. This proves host-side probe isolation; the mock does not
exercise physical GPU shaders.

## Reinforcement controls

Arming placement now focuses the battlefield with `preventScroll`, keeping the
player's command controls in view. The existing deployment button becomes an
explicit **Cancel placement** action. Escape works from class and count fields,
right-click cancels, and changing panels or opening another workspace removes
hidden placement. Cancellation preserves selected ships. The same routing covers
Arsenal placement without removing drones, tenders or broodships.

The focused gate passes 94 checks across Modern UI and the original interface at
1280×800 and 390×844. Actual wheel and touch gestures scroll while armed; each
mobile touch check moves the appropriate page or panel by 153 pixels. Tests use
visible faction, side, class and count controls, place two full fighter wings,
repeat with Shift, pan without deployment, cancel, and select a physical ship
afterward. Battle-dialog scrolling/focus and custom Shipyard deployment remain
usable, with no application console errors.

Browser plugin is not available in this environment. Validation uses the existing
repository Puppeteer/Chromium harness. Reports and screenshots are written outside
the repository; temporary output defaults use `os.tmpdir()` for Windows portability.
`VF_EVIDENCE_DIR` can direct historical evidence writers to a separate directory
without changing their default output locations.

## Implementation fidelity and compatibility

Profiling identified expensive movement and contact work before edits. Copied
contact packets and native-bookkeeping experiments were rejected when their
large-battle gains were not reliable. The accepted changes skip navigation
coordinates that an engaged pilot would discard and redundant preparation for
tiny movement, while retaining decisions, home assembly, formation cleanup,
physical arithmetic and diagnostics. Native kernels and their original ordered
arithmetic remain available.

Independent gates compare 7,872 extracted navigation/transit scenarios across
factions, classes, both sides, all three systems and staging boundaries. A frozen
VF-056 contact oracle checks 30 packets, 1,034 host resumptions and 22,905,792 exact
actor/header/grid values, including aliases, singular contacts, statics and
diagnostic counters near the Float64 integer precision boundary. Existing
movement, steering, projectile, contact and archive gates remain in qualification.

A frozen VF-056 battle resumes with identical complete state, battlefield canvas
and tactical minimap without the new teamwork marker. Older saves retain their
recorded tactics and presentation; start a fresh battle to use both new versions.
New-version saves require this release. Historical outcome-sensitive fixtures
explicitly pin their earlier teamwork rule; fresh-start and new-feature gates use
the current defaults. The V3 migration gate also exercises archives created by
the real frozen V1/V2 references.

Preservation against VF-056 commit
`78b4e22a60647742bf21bf845a3626e0b2d60202` finds all **520 historical golden and
evidence files unchanged**. Original faction/design/combat modules
`07-v2-assets.js`, `10-component-core.js`, `12-battle-pacing.js`,
`13-combat-refinement.js`, `14-veyra.js` and `15-frontline.js` are byte-identical.
The original `09-performance-core.js` and `tools/steering-kernel.ts` are also
unchanged. Corrected-source preservation is recorded in
`/tmp/vf057-preservation-corrected-final.json`.
No unit cap, projectile cap, debris-lifetime change, damage-stat change or ship
redesign is part of this release. New teamwork intentionally changes fresh-battle
decisions and outcomes.

## Specialist registry continuation

The actual 900-second run exposed a saved-state continuation error after all 30
live windows passed. Swap-pop deletion had changed the active Biter specialist
registry order, but loading rebuilt that registry in a different order. Direct
reproduction at tick 6,011 finds the same 40 live weapons in a different sequence;
the first divergence follows at tick 6,012. Immediate portable state matches, but
120 subsequent control/resumed ticks differ in exact numeric state. Matching
battlefield and minimap pixels do not satisfy that continuation assertion.

This is a codec ordering error in the existing specialist path; the failing
assertion remains strict. The implemented repair conditionally records
`runtime.specialists` version 1 ordered Biter and ram-drone references: kind 0
addresses active objects, kind 1 retained objects. Atomic preflight checks version,
kind, ID, bounds, duplicates and completeness before loading. Removed objects are
not revived; retained allocator and battery references preserve their aliases.
Old markerless archives retain their original canonical representation. The fix
does not change steering arithmetic, weapons or physical simulation.

Targeted evidence now proves the repair: the pure ordered-registry gate passes
28 checks. The final source-bound modular and standalone browser gates each pass
15 checks, including source guards, and the existing specialist-save gate records
zero failures. These focused successes also pass in the complete 71-command
final matrix. Replaying the mature fixture at ticks 611 and 3,011
retains the original saved and continuation hashes. At tick 6,011 all 40 active
swarm entries preserve their sequence; immediate roundtrip and all 120 subsequent
control/resumed ticks match exactly with no reported differences. The fixed
uninterrupted control also matches the original pre-fix uninterrupted physical
document after excluding only new `runtime.specialists` metadata and the existing
derived `_staticMark`; both comparisons retain zero retained objects. This checks
that serializing the missing order repairs loading without changing uninterrupted
combat. Raw reports are `/tmp/vf057-registry-fixed-continuation-report.json` and
its `control`, `replay`, `saved` and `registries` companion files.

The source-bound modular and standalone registry gates qualify this targeted
repair on the corrected frozen build. The corrected full-duration soak and
complete qualification rerun both pass.

## Qualification status

The corrected **71-command matrix completes with all exit codes zero** on source
`2276d6f` and the recorded 89-input fingerprint. Logs contain **4,449 PASS lines,
zero FAIL lines and three SKIP lines**; summed command duration is 1,966.08 seconds.
PASS lines are individual assertions, not separate command gates. Reports are
`/tmp/vf057-final-suite-summary.json` and
`/tmp/vf057-suite-results-corrected-final.json`. Source and guarded inputs remain
unchanged throughout qualification.

The three skips are hardware-WebGPU damage rendering in modular and standalone
builds, and the alpha gate's requested WebGPU compute remaining CPU because no
compatible adapter is available. CPU/Canvas qualification does not qualify these
unavailable hardware paths.

The archived **pre-registry-fix e589 matrix** previously completed 68 gates with
4,418 PASS lines, zero FAIL lines and the same three adapter SKIPs. Those results
belong to the archived source and 86-input fingerprint; they are not substituted
for any corrected-source final rows.

The archived e589 soak runs for **900.102 seconds of actual wall time** and
378.383 simulated seconds. All 30 live windows report finite state and an exact
roster. It nevertheless **fails qualification**: the final 120-tick portable
continuation hashes differ, with one failed assertion and zero skips. Immediate
roundtrip and both output images match, but that does not make the run successful.
The raw failed report and diagnostic evidence are preserved; no excluded numeric
fields or relaxed tolerance hide the failure.

The corrected soak passes all 73 checks with zero failures, zero skips and no
browser errors on unchanged `2276d6f` source. It completes **900.090 actual wall seconds** and
**367.883 simulated seconds**, with all 30 live windows passing. Immediate full
portable state and a subsequent 120-tick ordered continuation match exactly;
battlefield and minimap pixels also match. Reset and reload release peak native
steering storage. The corrected successful report is
`/tmp/vf057-evidence/vf057-corrected-final-battle-soak.json`. The earlier failed
run remains archived and is not replaced by an unreported success.

Temporary raw QA lives under `/tmp`, including
`vf057-suite-results-corrected-final.json`, `vf057-final-suite-summary.json`,
`vf057-suite-frozen-inputs.json`, `vf057-damage-final.json`,
`vf057-teamwork-final.json`, `vf057-reinforcement-ui-final.json`,
`vf057-preservation-corrected-final.json` and `/tmp/vf057-evidence/`. These are local
qualification records, not a claim that remote GitHub Actions completed.

## Qualified performance measurements

The primary optimization comparison uses the released **VF-056** reference
`78b4e22a60647742bf21bf845a3626e0b2d60202`. Both sides keep native kernels and
the existing doctrine; new teamwork and damage presentation are disabled to
isolate the movement optimization. V3 component ships remain enabled on both
sides. The raw metadata field `components:false` means the explicit harness
`VF_COMPONENTS=1` override was absent; it does not disable the actual component
system, which V3 defaults, setup normalization and fixture reset enable. Reports
are `vf057-goal-tiny-scale.json` and
`vf057-goal-tiny-small-scale.json` under `/tmp/vf057-evidence/`.

These throughput measurements bind to the accepted pre-compatibility-fix build
`e95b7f0`, with main-module SHA-256
`5aa011a4bcf7451b0499c360fd22224aebc2ef37e1d05e2e3b2d40e32735adbf`.
The subsequent `e5890ea` change normalizes battle-setup component rules; its diff
changes no simulation hot loop. The accepted 7.40% timing result belongs to the
actual `e95b7f0` build. The completed registry fix and final source-bound matrix
are documented separately; these timing records must not be relabeled as
measurements from either a later main module or the corrected release.

Each size runs three alternating pairs, 180 warmup ticks, 180 measured ticks and
60 rendered frames, with seed 79321, autonomous acquisition, 1280×800 viewport,
DPR 1 and stage profiling disabled. Complete state, battlefield pixels and minimap
pixels match in all nine pairs, excluding only the derived `_staticMark` scratch
field.

| Initial ships | VF-056 ms/tick | Accepted VF-057 ms/tick | Median tick time reduction | VF-056 render ms/frame | Accepted VF-057 render ms/frame |
|---|---:|---:|---:|---:|---:|
| 1,000 | 21.457 | 19.232 | 10.37% | 12.432 | 12.650 |
| 2,000 | 40.620 | 39.239 | 3.40% | 17.553 | 15.607 |
| 5,000 | 88.477 | 81.928 | 7.40% | 23.670 | 24.065 |

At 5,000 ships all three paired tick reductions are positive: 2.63%, 6.08% and
9.04%. Median rendering submission time increases by 1.67%. The 2,000-ship pairs
are mixed at 3.80%, −6.00% and 13.31%; its median reduction is not an all-runs
improvement. These finite CPU/Canvas fixtures do not guarantee a universal
speedup, unchanged rendering cost or the user's Mac FPS.

The instrumented full-default profile, `vf057-final-default-profile.json`, records
82.49 ms/tick, with measured mean movement 50.70 ms, contacts 11.20 ms, arsenals
11.96 ms and rounds 6.07 ms. It identifies remaining work in the current game.
Instrumentation and changed decisions make this diagnostic profile unsuitable
as a paired release-gain measurement.

The following VF-055 comparison is secondary historical fidelity and performance
context; it does not measure the accepted optimization against VF-056.

The fresh corrected-build legacy-AI comparison uses **VF-055**
`baadbb6a5ea090e89256c17927b0ee0482d42e18` as its reference. It disables doctrine,
teamwork and damage presentation on both sides while retaining native kernels.
It is secondary historical fidelity/performance context, not the primary VF-056
optimization measurement above. Reports are `vf057-legacy-scale.json` and
`/tmp/vf057-final-legacy-measurements.json`; candidate identity is corrected
`2276d6f`, main-module SHA-256
`088c5db87071729289f1479592672ada5de40af385b3a77bc39e3ee6bc283e26`, unchanged before
and after all measurements. Three alternating pairs per size use 180 warmup ticks,
180 measured ticks and 60 rendered frames; stage profiling is disabled. All nine
complete ordered-state, battlefield-pixel and minimap-pixel pairs match exactly,
excluding only derived `_staticMark`.

| Initial ships | VF-055 ms/tick | Corrected VF-057 ms/tick | Median tick time reduction | VF-055 render ms/frame | Corrected VF-057 render ms/frame |
|---|---:|---:|---:|---:|---:|
| 1,000 | 20.157 | 19.541 | 3.06% | 11.880 | 12.815 |
| 2,000 | 37.594 | 39.766 | −5.78% (slower) | 14.493 | 15.368 |
| 5,000 | 86.140 | 84.497 | 1.91% | 24.285 | 24.033 |

Paired tick reductions are mixed: 1,000 ships 16.55%, 1.25%, −1.10%; 2,000 ships
−6.33%, −8.71%, 9.80%; 5,000 ships 9.22%, 0.98%, −6.35%. Median rendering time is
7.87% higher at 1,000 ships, 6.04% higher at 2,000 and 1.04% lower at 5,000.
The adverse 2,000-ship timing and mixed three-pair results must remain disclosed:
exact feature/state fidelity does not guarantee no slowdown across workloads.
These small finite samples do not establish a universal speedup, constant FPS or
a statistically guaranteed gain on the user's device. Instrumented profiles
remain diagnostic and cannot replace uninstrumented comparisons.

The fresh corrected-source scale gate completes all nine exact complete-state,
battlefield-pixel and minimap-pixel pairs with zero failures and zero skips. It
compares the same current tactics and damage presentation on corrected `2276d6f`
using complete ordered JavaScript versus WebAssembly CPU kernels. Both variants' main
module is `088c5db87071729289f1479592672ada5de40af385b3a77bc39e3ee6bc283e26`, unchanged
before and after measurements. Stage profiling is disabled. Reports are
`vf057-scale.json` and `/tmp/vf057-final-backend-measurements.json`.

| Initial ships | Ordered JS ms/tick | Native ms/tick | Median native tick reduction | JS render ms/frame | Native render ms/frame |
|---|---:|---:|---:|---:|---:|
| 1,000 | 22.414 | 18.586 | 17.08% | 12.002 | 11.193 |
| 2,000 | 46.657 | 40.834 | 12.48% | 14.325 | 15.288 |
| 5,000 | 111.562 | 90.294 | 19.06% | 23.257 | 24.702 |

Each of the three tick-time pairs improves at all three sizes. The 5,000-ship
paired reductions are 19.06%, 18.10% and 25.64%; its median rendering submission
time is **6.21% higher**. This measures retained backend acceleration on the
current game, not incremental VF-057 release gain. It must remain separate from
the primary source-bound e95/VF-056 7.40% optimization measurement.

## Sustained battles and wall-clock limits

The corrected `2276d6f` source completes five seeded three-system scenarios with
3,600 ticks (60 simulated seconds), retaining carrier production, relief, damage
and debris. Every sampled state is finite with an exact roster. All five complete
portable checkpoints reproduce 120 subsequent ticks of uninterrupted combat, and
reset/load native steering capacity returns to zero. Reports are
`vf057-sustained.json` and `/tmp/vf057-final-sustained-measurements.json`, bound to
the final main-module hash `088c5d…`. These shorter checks are supplemented by the
successful full wall-clock soak below.

| Scenario | Initial ships | Final live ships | Peak sampled rounds | Peak sampled wrecks |
|---|---:|---:|---:|---:|
| Mixed | 1,000 | 869 | 2,164 | 543 |
| Militia | 600 | 358 | 1,405 | 598 |
| Capital | 180 | 1,569 | 3,059 | 547 |
| Machine | 1,000 | 1,198 | 812 | 1,620 |
| Veyra | 1,000 | 629 | 2,206 | 1,050 |

The corrected full-duration mixed battle starts with 2,000 ships across three
systems. It finishes with 945 live ships, including 621 surviving ships created
after the initial fixture; this latter count is not cumulative production. Carrier
launch counters grow from 1,029/1,161 to 1,441/4,275, and relief advances from wave
1 to wave 9. The final workload includes 1,178 rounds, 659 wrecks, 1,582 chips and
452 damaged ships. Sampled peaks are 2,267 rounds, 903 wrecks and 1,600 chips.
Initial state retains both new-version markers and active component systems.

| Corrected soak measurement | Result |
|---|---:|
| Actual unpaused wall duration | 900.090 seconds |
| Simulated combat progress | 367.883 seconds / 22,073 ticks |
| Live windows passed | 30 / 30 |
| Initial / final live ships | 2,000 / 945 |
| Final surviving newly produced ships | 621 |
| Initial / final carrier launch counters | 1,029 / 1,161 → 1,441 / 4,275 |
| Final active rounds / wrecks | 1,178 / 659 |
| Exact resumed continuation | 120 ticks |
| Errors / failures / skips | 0 / 0 / 0 |

All windows retain finite physics and an exact roster; native steering/contact
kernels have no invalidations or unexplained stage fallback. The saved-state hash
matches immediately, and the complete ordered control/resumed hash after 120
ticks is `68c16e9b468fab1589149a3a3804670adde25d25f4c7999134578db136d21098`.
Only the pre-existing derived `_staticMark` scratch field is excluded. Saved
specialist ordering participates in exact state comparison. Battlefield and
minimap pixels match separately, and reset/load both report zero native steering
capacity and zero native steering memory bytes.

The first/last third's median measured step mean is 30.21/26.22 ms, while median
movement mean rises 10.80/11.52 ms. Workload changes at the same time: median ships
942→1,027, rounds 1,575→988, wrecks 474→422 and damaged ships 485→437. Median
reported heap grows from 62.44 to 69.12 MB (decimal bytes); the final sampled heap
is 78.97 MB. These evolving-workload diagnostics neither prove a paired
performance gain nor establish absence of a memory leak. They show successful
finite-duration operation and storage recovery under this specific battle.

The wall-clock soak uses the player's real unpaused animation-frame path without
accelerated stepping or new actor caps. Its bounded metric windows compare an
evolving workload: increases in ships, rounds, damage and debris must be reported
alongside timings and heap observations. Early/late timing differences are not a
paired performance regression verdict; heap growth alone is not a leak proof.
Paused continuation checks occur afterward and are excluded from its wall duration.

Chromium 151 uses software CPU/Canvas rendering on the cloud host. Physical GPU
performance, the user's Mac FPS, other browsers and indefinite sessions remain
unqualified. Hardware adapter checks that cannot execute are reported as skips.
The existing historical VF-048 golden audit retains its already documented
baseline mismatch; it is not silently rewritten or claimed as a passing release
gate. Rollback uses a normal revert and monolith rebuild; older releases cannot
continue new teamwork/damage versions.

