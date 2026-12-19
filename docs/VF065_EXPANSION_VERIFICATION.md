# VF065 five-faction expansion verification

**Status: required software qualification completed; draft review remains open.** Hardware GPU/60 FPS and broader faction balancing remain unqualified. No merge or repository publication was performed.

Candidate: `25c97573e6da7ca6e54652ac0e9903ce1d0c41c1`. The 217-file freeze was captured before qualification at `_scratch/vf065/qualification-source-freeze-final-25c9757.json`. Generated standalone SHA-256: `6d8285d78978ef1366f9413113c38053c7b951f596b4512aa96d9d8e847843fc`; builder `vf065-1`, 44 ordered inputs, 1,686,036 characters. Generate with `python3 tools/build_monolith.py --manifest tools/build_manifest.json`, then check with the same command plus `--check`.

The expansion implements [Issue #1](https://github.com/SalvatoreP888/voidfront-private/issues/1) after the merged Frontier slice in [Issue #2](https://github.com/SalvatoreP888/voidfront-private/issues/2). Review is [draft PR #5](https://github.com/SalvatoreP888/voidfront-private/pull/5), stacked on the independently qualified [fighter hotfix PR #4](https://github.com/SalvatoreP888/voidfront-private/pull/4). Main remains the accepted VF064 baseline until owner review.

## Source inventory

| Inventory | Merged VF064 baseline | VF065 addition | Current source total |
| --- | --- | --- | --- |
| Playable faction identities | 20 | 5 | 25 |
| Individually authored stock blueprints | 178 | 40 | 218 |
| Military-archetype expansion ships | Frontier's 8 | 40 | 48 across six factions |
| Military-archetype signature systems | Frontier's 4 | 20 | 24 across six factions |

Each added faction has fighter, bomber, frigate, destroyer, cruiser, battleship,
carrier and flagship designs with original component geometry, physical mounted
weapons, sufficient installed reactors, positional thrusters and actual carrier
hangars. The modules register through the existing component engine; the source
exposes them in V3 Battle, Fleet Studio and Shipyard. Procedural assets and
silhouettes are original; no franchise ship designs or third-party assets are
imported.

| Fleet | Source / guide | Local tactical identity |
| --- | --- | --- |
| Prismatic Synod | `28-prismatic-synod.js` / [guide](PRISMATIC_SYNOD.md) | Shield-led advance, paid shield overcharge and reserve-triggered withdrawal. |
| Obsidian Dominion | `29-obsidian-dominion.js` / [guide](OBSIDIAN_DOMINION.md) | Slow casemate wall, forward charged siege rays and local fighter/escort screens. |
| Free Worlds Coalition | `30-free-worlds.js` / [guide](FREE_WORLDS_COALITION.md) | Flank, strike, evade and regroup; physical decoys and contacted-reactor disruption. |
| Sporehost Communion | `31-sporehost-communion.js` / [guide](SPOREHOST_COMMUNION.md) | Disable, physically breach and maintain finite paid infection/tendons. |
| Assimilation Conclave | `32-assimilation-conclave.js` / [guide](ASSIMILATION_CONCLAVE.md) | Grapple/disable, bounded paid adaptation, real drones and conserved salvage repair. |

The additive registry is `33-sci-fi-fleets.js`; controller dispatch is
`34-sci-fi-arsenal.js`; presentation is `35-sci-fi-presentation.js`; physical
resource transactions are `36-sci-fi-resource-host.js`. The authoritative host
still owns fixed `1/60` timing, contact order, RNG, physical damage/fractures,
directional shields, production governors, recoil, player commands and travel.

## Preservation and save contract

The exact historical reference is merged VF064 commit
**`d1dde3d3cfb0baed398844268aa12c0560b295a0`**. The preservation gate compares
all 20 prior identity records and 178 stock blueprints, both original and refit
compiled physical volumes/mass metadata and component outputs against that
actual archive. The historical golden is retained without regeneration.

Fresh expansion battles save matching `sciFi: 'sci-fi-v1'` markers and the
`sciFiState` stores. Their nested versions are `freeworlds-v1`, `sporehost-v1`
and `conclave-v1`. Synod/Dominion charge and burst timers reside on saved real
mounts. Controller data retains timers, generations, actual anchor cells,
resource stores, event attribution and ownership work. Host and worker share
canonical module validators; invalid imports must leave the active battle intact.

Historical saves acquire no new factions, parts, doctrine, infection, adaptive
memory, decoys or boarding mechanics merely by loading. Reset/new battles use
the current registry. Converted ships retain actual surviving geometry, damage,
components, mass/inertia and ammunition. Real wreck material is removed before
it funds surviving-cell repair. Shield protection, finite resources, minimum
progress time, cutting anchors, restored defenses, scram and withdrawal remain
counterplay.

The **fighter ammunition failure correction is independent of the expansion**.
It uses matching `fighterSafety: 'fighter-safety-v1'` markers and preserves
unmarked historical cookoffs, bomber magazines and capital hazards. Its actual
published-engine reproduction, local containment rule and targeted evidence
are documented in [VF065 fighter combat fix](VF065_FIGHTER_COMBAT_FIX.md). The
final release profile includes both features on the same frozen source.

## Qualification record

The serial wrapper runs the repository's named core, smoke, compatibility and release profiles, in that order, under `flock /tmp/voidfront-vf065-tests.lock`. Its exact entry is `node _scratch/vf065/run-final-profiles.mjs`; each child executes `node tools/run_tests.mjs PROFILE` with `CHROME_BIN=/usr/bin/chromium`. Equivalent documented entry points are `npm --prefix tools run test:core`, `test:smoke`, `test:compatibility` and `test:release`. Profiles overlap; counts are not additive.

| Profile | Required suites passed | Separate historical audit | Outcome |
| --- | ---: | --- | --- |
| Core | 55/55 | None | Passed |
| Smoke | 73/73 | None | Passed |
| Compatibility | 37/37 | Frozen VF048 Linux golden failed | Required gates passed; audit retained |
| Release | 143/143 | Frozen VF048 Linux golden failed | Required gates passed; audit retained |

Inner capability skips: core 0, smoke 1 (alpha compute), compatibility 1 (standalone damage rendering), release 3 (alpha compute and both damage renderers). These five repeated WebGPU checks were unavailable and are separate from outer suite pass counts. No unavailable hardware device is counted as tested. The unchanged historical expected fingerprint is `a80212f3907adca4b8972b58666e7c5f7ec482a518ce158d2196152674dca4d0`; the exact archived VF048 engine gives `bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5` on this Linux host. No golden was regenerated. The independent Windows hotfix run actually matched the original golden.

Qualification ran serially from 02:19:29 through 03:44:17 UTC on 2026-10-12. All four runs record clean commit `25c9757`; their 48 recorded application/build hashes match the broader 217-file pre-run freeze. All 217 files still match their committed blobs after the final soak. Raw soak `sourceCommit` fields are null; their parent `run.json`, wrapper and frozen served-module inventories bind them to this exact candidate.

Both modular and standalone new-fleet fixtures pass 253 assertions, physical counterplay 20 and fighter safety 12. The actual dead-fighter reproduction changes four positive-damage wreck rounds to zero. Full marked/unmarked save graphs and futures remain exact. New pure gates cover Synod 10, Dominion 12, Free Worlds 15, Sporehost 17, Conclave 24, resources 17 and inspector 12 contracts, together with canonical saves and exact 20/178 preservation.

The audit also corrected signature metadata/guidance leaking from pooled rounds (392 production-helper reuse transitions and 56 marker-free host/worker round trips), auxiliary launch momentum using actual child mass/world center of mass, and frigate escort iteration without requiring iterator helpers. Modern Node/Chromium may provide iterator `.find`; the helperless iterable regression covers environments that do not. No original assertion or golden is disabled.

## Measured performance and balance

The final paired performance report has 48 samples and 288/288 passing assertions, zero failures/skips/runtime errors, exact 24 full-state/minimap pairs and 24 uncropped battle-pixel pairs. Eighteen pairs compare new-faction WASM-enabled/disabled arithmetic; six compare retained Frontier/Machine against actual VF064. Both retained modes prepare the same seeded procedural stars and load the same archived checkpoint; twelve initial state/pixel assertions also pass. Source hashes stayed fixed throughout.

Actual backends are CPU/Canvas: 30 samples show real WASM steering/contact execution and 18 show ordered JavaScript execution. Sparse JS steering remains part of enabled mode. Each sample has 60 warm-up ticks, 120 measured fixed ticks and 20 paused render calls; three systems are active, with part of the battle visible. These costs are not observed sustained FPS or a full-frame percentile.

| New scene, 2,000 starting ships | Median tick ms | Median paused render ms |
| --- | ---: | ---: |
| Synod / Dominion, WASM enabled | 65.309 | 12.140 |
| Coalition / Sporehost, WASM enabled | 38.959 | 14.205 |
| Conclave / Synod, WASM enabled | 51.525 | 14.525 |

The retained comparison records 22.647 vs 20.775 ms at 1,000 starts and 43.507 vs 41.847 ms at 2,000: candidate median tick costs are 9.0% and 4.0% higher in this short run. Three repeats do not establish a cause or statistical confidence. This is not a throughput-improvement claim. Movement is the largest measured new-faction stage; arsenal bursts and Conclave projectile work follow.

Balance diagnostics pass 129 checks across 80 matches: five factions versus Aegis, four scenarios, two seeds and mirrored sides, each lasting 30 simulation seconds. Actual rows start at equal physical tonnage. Most scenarios hold position; only autonomous-close exercises approach doctrine. New cruiser HP remains roughly 0.394–0.442 versus Aegis 0.992–1.000 in the held trials. Some fighter fixtures show strong mirrored-side sensitivity. All starting carriers survive, but their HP ratio excludes produced children. These are recorded tuning limitations, not an all-faction balance certification. Legacy Aegis `componentState.shots` is zero despite real incoming damage; that field is not a universal fire counter.

## Endurance

Both real RAF runs start with 2,000 physical ships across three systems, carrier production and both reinforcements enabled, and the selected 30-second wreck lifetime. They use actual CPU/Canvas, with real WASM steering/contact execution and sparse JavaScript steering. Each contains thirty diagnostic windows and finishes with zero failures, skips, fatal errors or browser/console errors.

| Fleet pair | Actual wall seconds | Simulation seconds advanced | Final live ships | Relief wave |
| --- | ---: | ---: | ---: | ---: |
| Aegis / Xenohive | 900.158261077 | 280.583333333407 | 1,293 | 1 → 7 |
| Conclave / Sporehost | 900.211470213 | 191.083333333378 | 1,625 | 1 → 4 |

Production counters advance from `[1029,1161]` to `[1091,3834]` in the retained scene and `[1027,1029]` to `[1659,2492]` in the new scene. Real births, deaths and reinforcements change the workload; the final live counts are not cumulative production. All 37 served modules and the modular entry remain identical before/after both runs. Both full save/load and 120-tick futures match exactly, including ordered state and tactical minimap pixels. Battle-space pixels differ after reload because transient presentation is not fully saved; these are not full battle-image continuation passes. Reset/load releases peak native steering storage.

The natural new-fleet soak records 80 infection pods, 2,450.2 corrosion damage, 14,382 tendon impulses, 19 tractor anchors/1,683 impulses, 13,155 adaptation learning events and 187 physical drone launches. Forty-three drones survive (36 intercept, 7 repair); Conclave salvage is 5.233255718954249 material and actual repair 2.775440316477469. Boarding and both conversion counters remain zero in this natural battle. Their separate twenty-case counterplay suites pass in both builds; do not count them as observed long-soak conversions.

Neither run maintains real-time simulation on this cloud host. Evolving early/late timing and heap statistics are diagnostics, not a matched optimization verdict, leak proof or hardware FPS qualification.

## Environment and remaining limits

Managed Linux 6.18.44; Node 24.19.0; Python 3.12.14; Chromium 154.0.8037.57; AMD EPYC 9V74 model, five reported logical CPUs, separately observed available parallelism four, 35,743,784,960 bytes reported host memory. This is not an 80-core allocation or a consumer-hardware qualification. Requested/actual CPU/Canvas and kernel counters are in the raw reports. No compatible native WebGPU adapter was available.

Hardware GPU and sustained massive-battle 60 FPS remain unqualified. Original oscillator cues have source verification, not subjective listening acceptance. Longer autonomous balancing, mirrored fighter behavior and retained-fleet overhead tracing remain follow-ups. Repair drones need live nearby scrap under the player's selected cleanup lifetime; the default short lifetime can expire before a long approach.

## Evidence, review and rollback

The `tools/perf_evidence/vf065-release-qualification-index.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) bind all four passing profiles to `25c9757` and the 217-file freeze. Six gzip/base64 bundles preserve 1,631 original raw files (492,915,918 bytes); all checkpoint graphs, reports, screenshots and logs are retained. The decoder was executed and verified every reconstructed byte count and SHA-256. Final core/smoke/compatibility/release bundles are separate from failed/interrupted development and focused observations. Reference archives/checkouts are excluded; their exact commits are recorded. Earlier pool and pixel failures, repair probes, interrupted candidates and the transcript-only launch/iterator development note remain labeled honestly. Passing rows from an earlier failed wrapper do not count toward final qualification.

[Windows hotfix run 38185881031](https://github.com/SalvatoreP888/voidfront-private/actions/runs/38185881031) completed successfully on head `95ff8f1`, including actual 900.471768 wall seconds and the original golden match. The [final expansion source run 38195363014](https://github.com/SalvatoreP888/voidfront-private/actions/runs/38195363014) also completed successfully on exact head `25c9757`. Actual checkout is synthetic merge `ecc8ade0e038d2dfcf94453a92ed3d3c36ec2b28`; all 48 recorded application/build/tool hashes and 37 served soak modules match the qualified source. Downloaded raw both-build fleet/counterplay/fighter checks pass 253/20/12 each, performance 288/48 samples and balance 129/80 matches pass, and its real mixed-fleet soak completes 900.108875600 wall / 222.966666667 simulation seconds with zero failures/skips. Complete save/future/minimap match; portable battle pixels differ. The actual raw historical audit is `ok:true` with the original expected fingerprint. `tools/perf_evidence/vf065-windows-source-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) records original file hashes and provenance, separately from the local four-profile evidence. The earlier [949deb3 run](https://github.com/SalvatoreP888/voidfront-private/actions/runs/38193017970) failed six retained-scene pixel assertions and remains failed development context. Complete passing platform raw payloads stay in Actions artifacts/logs, with exact head/link metadata; source-bound Windows success is established from actual completed reports. Documentation/evidence changes preserve the 217 qualified source files; these results describe `25c9757`, not an unobserved subsequent CI rerun.

A later [documentation-only Windows run 38201864176](https://github.com/SalvatoreP888/voidfront-private/actions/runs/38201864176) on `040dc45` failed the unchanged steering-cache suite when the browser reported `net::ERR_NO_BUFFER_SPACE`. Its 4,817 comparisons, live-reference/insertion/rebuild and bounded reset/disposal assertions all passed; the no-browser-errors assertion failed. All 217 qualified source files are byte-identical to `25c9757`. Three isolated Linux reruns of the original four-check suite passed with no errors. `tools/perf_evidence/vf065-post-qualification-cache.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) preserve this result; no assertion was weakened, and these isolated checks are not a full Windows rerun. The prior full source-bound qualification remains pinned to its actual successful commit.

The [next performance plan](VF065_NEXT_PERFORMANCE_PLAN.md) uses these actual measurements and preserves physical behavior while targeting documented hardware and full-frame timing.

Revert the complete expansion modules/integrations together and regenerate the standalone for rollback. Preserve the independent fighter hotfix. Back up new-rule scenes/live saves and retain a compatible build: VF064 cannot understand the new parts/controllers. Private status and licensing remain unchanged. No merge or repository publication is performed by this qualification.
