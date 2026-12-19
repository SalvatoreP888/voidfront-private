# VF-061 destruction, faction and performance verification

The update adds staged physical destruction, three original faction rosters,
shield feedback and conserved projectile/fragment reactions. It also includes a
confirmed-bug review and measured performance changes. See the
[player guide](DRAMATIC_DESTRUCTION.md), [code review](VF061_CODE_REVIEW.md),
[faction balance pass](VF061_FACTION_BALANCE.md) and
[Steam research roadmap](STEAM_INSPIRATION_AND_FUN_ROADMAP.md).

**All 110 required release gates passed**, including the actual 900-second live
battle soak. The separate historical audit reproduced its known failure, and
three adapter-dependent assertions were skipped because this host has no native
WebGPU adapter. **The measured 2,000-ship battle does not meet 60 FPS or normal
1× simulation speed on this software host.**

## Source identity

Branch: `perf/vf059-review-hardening`. Parent commit:
`4bbac6c227d98a0385fb2961dcb0779e9b5ccb01`. The parent alone does not identify
this tested working-tree candidate.

The standalone is generated from 33 ordered inputs: the HTML shell, six
stylesheets and 26 script modules. The frozen application digests are:

| Source | SHA-256 |
| --- | --- |
| Main host | `041744eb8c797f4a7481b1a96d83de6b3e527dcd0f7b0639d68aff67266c2f86` |
| Save codec | `943be2c3e81fbd5545e6c412f958ea01625087c426909a6e2c00c6731543d275` |
| Destruction controller | `216d95862d54aadc311a86424d9abd79c428e474af0236e67af65cc9fa499fc0` |
| Exotic arsenal | `0cd0fd2d63b87efab01e7919a39d7ecbc713d5e82724f866cf2a38dda20ddacf` |
| Catastrophe presentation | `b8bf70682cd13cafb9a28b424b85fd8cb295df56029428ea49a67d0b8533d485` |
| Generated standalone | `9b593be0ef91a9b9f0aca426cd600f95f29946de79c5a4a03a46b7624c31352e` |
| Build manifest | `8942250fe64cd7f2d76e84f37523c5d1e04261465c82c0c4c92bdeb16f18ed33` |

The build manifest records every ordered input. The fixed `1/60`-second tick
and committed steering WASM remain unchanged.

The final application/tooling/workflow/evidence source map was captured
October 11, 2026 at 01:47:27.439839 UTC, after both-build endurance and final
performance measurements and before the release profile. It contains 708
paths: 186 application/tooling/workflow paths and 522 evidence paths. Map
SHA-256: `bf8f2a7c2de0bc7ab70c00028bc71a22578d7fdea0b4422c3c02656bed95d91a`.
The release runner separately captures 37 runtime, standalone, fixture,
lockfile and test-manifest hashes. `_scratch/` holds ignored local evidence;
the `tools/perf_evidence/vf061-release-qualification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
provides the durable source map, execution logs and individual reports.

## Release qualification

Command: `CHROME_BIN=/usr/bin/chromium node tools/run_tests.mjs release`.
The final run started October 11, 2026 at 01:47:27.762 UTC and ended at
02:29:27.786 UTC. It executed 111 steps: **110 required gates passed** and the
separate historical audit failed with its previously documented mismatch.
The process exited zero with result
`required-gates-passed-with-historical-audit-failure`. Mounted-targeting,
movement and exact render-parity gates ran in addition to the existing checks.

Run directory: `_scratch/vf059/test-runs/2026-10-11T01-47-27-761Z-192143/`.
`tools/perf_evidence/vf061-release-qualification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
embeds the manifest, run, all 111 unique step logs, individual JSON reports,
both focused endurance builds and final performance evidence. Artifact SHA-256:
`1515b1a8009c7dcdf06042106bbbf7f133b4c74c7f26dc6946569e6e0046d170`.
All 708 frozen application/tooling/workflow/evidence paths and the runner's
37 runtime hashes remain unchanged.

The live soak lasted **900.113 actual wall-clock seconds** across 30 windows,
starting with 2,000 full component ships in three systems. Production, capital
relief waves, live weapons, damage and wrecks remained active. Every window
advanced with finite physics, exact rosters and no unexplained native-kernel
fallback. Actual simulation progress was **290.767 seconds**; this is not a
claim of 900 simulation seconds or normal 1× speed.

After the soak, complete ordered portable state matched immediately on load
and after another 120 fixed ticks, including RNG, components, controllers,
ordnance and histories. Only the existing derived `_staticMark` is excluded.
The uninterrupted/resumed future hash is
`e5a42b541cf41468eaa9d4b8af498ac68c7cf57e92add7727e4cb5b744c4c51e`;
tactical minimap pixels also match. Battle-space pixels remain diagnostic for
save/load because archives omit transient presentation particles and clocks.
Rendering parity against the optimization reference is checked separately
without those exclusions in both actual builds.

An earlier diagnostic run at
`_scratch/vf059/test-runs/2026-10-11T00-01-45-937Z-168534/` passed 104 of its
106 required steps before sustained Militia combat exposed valid negative
fort/drone source IDs rejected by the new hazard validator. Its soak was
interrupted after two windows. That failure and its logs remain preserved;
it does not qualify the candidate. The corrected final run above is authoritative.

The historical audit runs unchanged VF-048 commit
`8269b4a2f350563a93edcd6f3088c028624fc13d` against frozen
`tools/golden/rounds_cpu.json` (SHA-256
`73146c98fec67caae286493d35d9ab3838756c5e5b63c91d4c28fe152f6dc216`).
The final run reproduces the mismatch already documented in
[VF-059](VF059_VERIFICATION.md) and [VF-060](VF060_VERIFICATION.md): expected
`a80212f3907adca4b8972b58666e7c5f7ec482a518ce158d2196152674dca4d0`,
observed `bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5`.
Neither the expected hash nor assertions have been replaced. Its result is
reported separately as `historical-audit-failed`.

## Confirmed save correction

An initial release attempt found a real continuation difference seven ticks
after loading: a destroyed ship still had a live reactor/magazine hazard but
periodic cleanup had removed its damage-attribution registry entry. Loading
recreated that entry, changing hero damage and the target's recorded source.

Both CPU and compute cleanup now retain identities for actual retained ships
under expansion rules and retire them with their physical source. Markerless
cleanup keeps its original behavior. The existing full-state comparison retains
chronicle fields and array ordering. Focused modular and standalone checks both
produce the same full 180-tick continuation hash:
`8622b17dac82d7ea9e49ef84ec9f8686952a9b9df74be66261fffe8300d0abc9`.
Both have zero failures, skips or browser errors. Gzip export/import also
matches. Final-source focused hardening passes 32 checks and destruction/UI
passes 37, including exact active-hazard and collateral 120-tick continuation.
Evidence: `_scratch/vf061/save-debug/registry-fixed/`.

## Signed fort and drone attribution

The endurance gate reproduced a second real save failure. At 3,600 ticks a
Militia battle had 497 ships, 1,402 rounds, 50 wrecks and 177 new ships. Its
fighters 925 and 979 retained reactor/magazine damage source `-100`, the existing
emitter ID of GAIA SHIELD at site zero. Physics and rosters were valid, but both
codec decode and actual load rejected that source under the new hazard schema.

Causal emitter IDs are separate from positive physical body references. Both
component and pending-event source validators now require bounded signed safe
integers. Geometry, references, team attribution, resource limits and atomic
rejection remain checked. Main-thread and worker tests preserve exact fort and
drone records and reject fractional, non-finite and unsafe values in either
sign. The portability suite passes 18 contracts; actual controller futures cover
positive, fort and drone attribution. The final modular and actual standalone
Militia endurance runs both pass the complete 3,600 + 120-tick continuation.
Before-fix evidence: `_scratch/vf061/save-debug/registry-fixed/sustained-source-before.json`.

## Retained ancestor history restoration

The corrected signed-source endurance run exposed another real continuation
failure in capital and Machine battles. Complete state matched at load, and
all active actor physics matched afterward, but the original ship lost a later
magazine-burst record from a surviving wreck. That ancestor was retained only
through saved object references, after leaving the physical fleet. Restoration
had rebuilt weak causal links from active actors alone.

The codec now supplies the complete decoded identity list to an optional
post-world restoration hook. The destruction controller reconnects weak links
using that list and live wrecks; a temporary lookup is discarded. The host also
removes its redundant second destruction-controller restore, which would erase
the newly connected links. Removed ancestors are not added to physics arrays.

Pure tests require byte-identical codec recapture and the same reconstructed
object identities, then compare full direct-child and refractured-grandchild
future timelines, events, projectiles, component/controller state and cleanup
history. A subsequent Machine-battle check reproduced a missing original:
restoration had promoted an intermediate wreck to the ultimate ancestor,
adding a later descendant failure to the wrong retained timeline. Weak causal
links now resolve only when the physical reference matches the declared
original; a missing original retains a null link. Successive refractures and
delayed magazine bursts compare complete future state without reviving removed
actors. All five fleet kinds pass 3,600 ticks plus complete 120-tick continuation
in both modular and the actual generated standalone. Every chronicle/timeline
field and array order remains part of the existing oracle. Both reports have
zero failures, skips or browser errors; physical samples and future hashes
match across builds. Before/after source locks and the served standalone digest
are unchanged. Final full continuation hashes:

| Fleet | Uninterrupted, resumed and cross-build SHA-256 |
| --- | --- |
| Mixed | `ae8a9cc80daaaffee1e65b0f2dad2aaa1e084c6ae8413c9b84d31c194b558f6f` |
| Militia | `ea91c5600c36bd71a7a3894326383b81b08db36a1c02a221e531c658368f6390` |
| Capital | `1f98fd4f0dc6a2f407bc523a243a9d090d09927e7e049c42bc3b8120f1ee6156` |
| Machine | `4cf7701a1b0d6e5e64e365349ba1bb19d811d65d19a951bbe7b0993f5430c82c` |
| Veyra | `314d7da4319b4bd575607c06b11c8db2cec0af22f5d6fbb5b8d02c04efba084e` |

Focused reports: `_scratch/vf061/save-debug/registry-fixed/sustained-origins-{modular,standalone}.json`.
The tracked release qualification embeds both reports and verifies that the
release endurance gate produced those same five hashes. All 15 final fleet
executions agree across the focused modular build, actual standalone and
release run, with no failures, skips or browser errors.

## Versioned fighter movement oracle

A subsequent diagnostic run exposed a fixture mixing its older minimum-speed
and classic/refined travel-ratio assumptions with conserved launch recoil.
The current armed ordered fighter averages 84.54 units/second, spends at most
0.183 seconds below ten units/second, fires ten real positive-mass projectiles
and completes eight physical approach/breakaway cycles. A weapon-muted probe
has no low-speed interval. This did not require a gameplay or physics change.

The original `minimum speed >25` and `refined path >4 * classic path`
assertions remain literal and run with explicitly checked matching markerless
physics. Their observed result is 39.49 minimum speed and 4462.38/532.94 path.
All existing current-default duels, evasion, fleet and continuation cases remain.
A separate new-mode gate requires live mounted firing, finite physics, retained
attack orders, unique actor identity, sustained speed, short slow intervals and
at least three physical attack cycles. The complete modular and standalone suites each pass 32
checks with no failures, skips or browser errors. Evidence: `_scratch/vf061/order-diagnostic/`.

## Versioned fragment momentum oracle

The old fragment fixture measured a newly detached rotating piece at the hull
bounding-box origin. Expansion physics measures its physical center of mass.
The fixture now independently weights material density to compute that center,
then requires inherited angular velocity and both linear velocity components
within `1e-8`. Independent linear and angular momentum calculations for the
fragment material also agree within `1e-8`. The fixture duplicates material for
an isolated inheritance check, so it does not claim parent-plus-fragment
conservation; actual partition conservation remains covered by hardening.

The original markerless origin and velocity assertions remain literal in their
own versioned case. All current healthy, damaged, repaired, coast, pivot, save
and UI cases remain. Both modular and standalone suites pass all 15 checks with
zero failures, skips or browser errors. Evidence:
`_scratch/vf061/thruster-diagnostic/`. No production change was needed.

## Versioned historical scale fixtures

The VF-055 and VF-056 comparisons explicitly disable expansion rules during
reset, before fixture actors are placed. Their historical builds have no such
rules. The same-source native/JavaScript comparison retains current expansion
rules. Each reset checks configured and serialized markers and actual actor
metadata; requested fleet sizes, tick counts, pixel checks and full ordered
state assertions are preserved. The test hook defaults remain unchanged.
All three comparisons pass their full 1,000- and 2,000-ship cases with zero
failures, skips or browser errors and exact complete state, battle and minimap
pixels. Focused evidence:
`_scratch/vf059/test-runs/2026-10-10T23-55-11-829Z-167481/`.

## Expansion coverage

The final release logs record these required pure gates:

| Gate | Passing contracts |
| --- | ---: |
| Destruction | 48 |
| Faction expansion | 9 |
| Exotic arsenal, including real GC lifecycle checks | 27 |
| Expansion save portability | 18 |
| Presentation | 14 |
| Physical launch/recoil | 38 |
| Native balance | 182 |
| Actual mount and target behavior | 3,106 |
| Actual movement optimization | 3, with 16,370 exact steps across 170 designs |

The component suite checks 1,036 cases across 146 historical and 24 new designs.
The original 146 stock blueprint hash remains exact.

Both required render-parity gates pass 177 checks each, comparing 40 uncropped
RGBA views per build across ordinary, Stormglass/Loom, Inertial/Stormglass and
physical shield/beam/hazard fixtures. Each view requires exact pixels, complete
portable state/RNG equality without excluded fields, matching HUD/ARIA/focus,
finite physics and clean rosters. Three zooms, three interpolation fractions,
X-ray and reduced flashes are covered. The standalone uses the actual monolith,
and strict source reversals must match every optimized block exactly once
(twice for the shared mount-drawing loop).

Both builds run actual 101-check new-faction suites, 32-check physical hardening
and 37-check destruction/UI suites. These exercise all 24 new native ships on
both teams, all nine mounted weapon mechanics, carrier launch assignments,
finite stores/fuses, physical counterplay, real cut/captured wrecks and complete
future continuation. Shield checks cover four-bank contacts, collapse, reboot,
recharge, lost power/emitters and supplied refit. Desktop/mobile checks cover
FRONT visibility, roster edits, preserved failure timelines and reduced flashes.

The original 14-faction impact matrix remains intact: 224 heavy, 168 light,
56 graduated, 112 local, 42 splash, 14 repeated and 42 rotated cases. Separate
expansion cases require a damaged bomber's reactor warning and physical cell
loss rather than an instantaneous replacement kill. Historical comparisons
explicitly use their matching versioned rules; no gameplay fields are removed
from continuation checks.

## Faction balance

The pass audits all 19 factions and measures 120 actual combat observations:
six exploratory pre-calibration fights, 36 mirrored cruiser fights, 60 varied
context fights and 18 close autonomous fights including six exact repeats.
Budgets use initial physical tonnage; carrier births and cut salvage are
reported separately. Native exotic capitals receive bounded class calibration
and engagement ranges derived from installed combat weapons. Custom catalogue
ratings and old assemblies stay exact.

These are short, unfinished battles against one defensive reference and varied
counterplay, rather than an all-pairs win-rate claim. Seeds, side bias, unused
budgets, raw outcomes and source identities are preserved in
`tools/perf_evidence/vf061-faction-balance.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
The balance measurements preceded the final save/load attribution and history corrections; weapon
settings, calibration and engagement rules did not change afterward.

## Massive-battle performance target

The latest target is a 2,000-ship battle at 60 presented frames per second while
advancing the fixed simulation at normal 1× speed. That gives the complete
frame a 16.7 ms budget. Movement, targeting and presentation were measured
separately, followed by live frame intervals and actual simulation/wall speed.
A faster isolated simulation tick or paused rendering does not establish this
target. **The final live software-host measurements do not meet 60 FPS or
normal 1× simulation speed. Hardware 60 FPS remains unqualified.**

`tools/perf_evidence/vf061-massive-battle-profile.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
records independent navigations, identical cache priming, 120 uninstrumented
ticks, 120 paused rendered frames and a separate five-second live observation
per fixture. Profiling preserves complete state/RNG, and repeated rendering
preserves complete state plus battle and minimap pixels. It reports zero
failures, skips or browser errors and unchanged application sources.

| Live fixture | Average presented Hz | Median frame ms | p95 frame ms | Actual speed at requested 1× |
| --- | ---: | ---: | ---: | ---: |
| 2,000 ordinary combat ships | 24.801 | 33.4 | 50.1 | 0.415× |
| 1,000 Stormglass/Loom ships | 22.401 | 33.4 | 83.3 | 0.398× |

The host is Linux x64, AMD EPYC 9V74 with five visible logical CPUs, headless
Chrome 154.0.8037.57, CPU simulation and software Canvas at 1280×800 / DPR 1.
Separate uninstrumented tick/paused-render times are 23.636 / 9.250 ms for
ordinary and 17.841 / 16.169 ms for exotic combat. They are diagnostic absolute
measurements, not another A/B improvement percentage. Paused rendering draws
the minimap every frame; normal running keeps its existing cadence. Their sum
is not a measured live frame. These short live samples do not replace the
900-second release soak or qualify other machines and battle configurations.

The remaining ordinary live costs include movement at 14.4 ms median,
contacts at 3.9 ms and weapons at 5.2 ms; the complete tick is 26.9 ms median
and drawing 4.5 ms. Current Float64 steering/contact WASM is already active.
Exotic weapon work reaches 46.3 ms at p95. The first substantial next project
is persistent packed actor records and an ordered Float64 movement/propulsion
pipeline, followed by further exact target-query reductions. Rendering needs
measured GPU batching or equivalent reductions in Canvas painting. These are
remaining projects, not implemented gains. Preserving this host's live drawing
cost would require roughly 55% less simulation time plus frame headroom to
approach the target; actor limits, omitted physics and changed volley/scan
cadence would change the game and are not part of this optimization.

## Final paired performance

[Raw performance evidence](../tools/perf_evidence/vf061-expansion-performance.json)
records three alternating reference/candidate pairs per fixture, 120 warmup
and 120 measured fixed ticks, and 30 separate rendered frames. All 18 full
saved-state/material/component/controller/ordnance/RNG fingerprints match
exactly, with finite physics, correct rosters and zero failures, skips or browser
errors. Only the existing derived `_staticMark` is excluded; array order is
preserved. Profiling runs are separate from the percentage measurements.

| Fixture | Reference median ms/tick | Candidate median ms/tick | Reduction |
| --- | ---: | ---: | ---: |
| 1,000 scrammed ships, 500 damaged volumes | 8.668 | 2.011 | 76.8% |
| 2,000 ordinary combat ships | 27.363 | 25.099 | 8.3% |
| 1,000 Stormglass/Loom ships, 16 wrecks, 302 rounds | 23.681 | 20.616 | 12.9% |

Reference/candidate ranges in ms/tick are 8.328–9.234 / 2.008–2.051 for
blackout, 26.496–30.209 / 24.829–26.338 for ordinary combat, and
23.500–25.453 / 20.028–22.664 for exotic combat. The ranges are separated in
this run. These are three software CPU/Canvas samples per variant; they do not
establish hardware FPS, every battle's speed or a consistent Canvas rendering
gain. No actor cap, physics omission, reduced tick count or changed outcome
accounts for the improvement.

Ordinary paused-render medians are 11.127 → 8.930 ms (19.7% less), with ranges
11.003–12.530 / 8.493–10.133. Exotic render medians are 16.590 → 17.210 ms,
with overlapping ranges 16.527–17.733 / 16.507–17.267: no consistent rendering
gain is demonstrated there. Blackout rendering likewise has no demonstrated
gain. Exact rendering parity is required separately in both builds.

Captured October 11, 2026 at 01:42:27.471 UTC. All four optimized module
identities match the frozen candidate. The previous diagnostic report is
preserved under `_scratch/vf061/perf/stale-evidence/`.

`CHROME_BIN=/usr/bin/chromium node tools/regress_expansion_perf.mjs` reproduces
the benchmark from a clean checkout. It derives the reference in memory by
reversing only the asserted cache/indexing optimizations. Correctness fixes,
weapons and gameplay are identical on both sides; no duplicate reference app
source is required.

## Capability limits

Execution uses headless software Chromium, forced CPU simulation and Canvas.
Three adapter-dependent assertions are explicit skips: requested WebGPU compute
in alpha, and the WebGPU damage-rendering path in modular and standalone tests.
The host has no compatible WebGPU adapter. Expansion, conservation, historical
scale and performance checks have no skips.
Browser screenshots and state checks do not establish a human playtest,
hardware GPU performance, native Windows/macOS operation or multiplayer parity.
Mock-device compute-grid and Electron policy checks exercise host contracts,
not those native capabilities. The Steam comparison uses current developer
store descriptions and identifies proposed additions separately from features
implemented here.
