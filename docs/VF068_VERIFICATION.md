# VF068 verification — full arena armadas and carrier launches

The final runtime is frozen at `b84f21a4edce45047c2f9cf41c826076e26eef1c`
on `perf/vf068-open-space-armadas`, in [draft PR #8](https://github.com/SalvatoreP888/voidfront-private/pull/8).
Main remains the merged VF067 source `56f3435`. The generated standalone is
SHA-256 `72c549cb325998ca0b7d74884e18d15df47694b3f0cbbb78cba8be1565cfe3e7`,
produced by builder `vf068-1` from 47 recorded inputs. No generated HTML was
edited manually. The faction registry remains 25 factions and 218 physical
stock designs; no fighter weapon, thrust, material, shield or simulation-cadence
balance change is part of this feature. See the [player guide](VF068_OPEN_SPACE_ARMADAS.md).

## Final qualification

All **163 required software gates are verified** against the final runtime,
using a complete 164-invocation release execution and a three-gate archive
follow-up. This is a combined qualification, not a relabeled passing full run.
The original full execution passed 161 required gates and failed its two
independent fresh-format archive comparisons; the historical golden audit
remained a separate negative. The follow-up passes `scale-vf056`, `scale-vf055`
and `scale-native-js` using the same actual pinned warm checkpoint in both
variants. Complete state, RNG, actor and pixel assertions remain. Runtime,
build inputs and test-manifest hashes match between both executions; only the
archive comparison harness changed, in `63822d0`.

The [qualification index](evidence/vf068/qualification.json) binds each of the
163 successful unique required gates to its actual command, timestamps and log.
Full run `2026-10-13T16-06-27-687Z-536653` retains its original `failed` result;
follow-up `2026-10-13T17-25-07-110Z-556611` passed all three invocations. The
runner's dirty-worktree flag refers to pending documentation/screenshots; a
separate inventory verifies 233 tracked runtime/harness files at the frozen
runtime commit. The updated harness and its original version are both retained.
Profile memberships overlap: core 60, smoke 86, compatibility 45 (44 required),
release 164 (163 required). These are not four independent profile executions.

Both actual 900-second, 2,000-ship CPU/Canvas endurance runs passed with 30
complete windows, zero failures/skips/errors, exact full restored state and
ordered 120-tick future/RNG, and identical tactical minimap pixels.

| Endurance case | Actual wall seconds | Simulated seconds |
| --- | ---: | ---: |
| Mixed Aegis/Xenohive fronts | 900.156806871 | 227.483333333 |
| Conclave/Sporehost fronts | 900.210859723 | 246.483333333 |

Both include real production, relief and all-system combat, and verify served
source hashes and release of peak native storage after reset/load. Transient
battlefield particle pixels differ after portable restoration; that preexisting
presentation limit is recorded separately and does not replace the complete
saved-state or tactical-minimap assertions. These wall/simulation ratios are
endurance evidence, not 60 Hz or hardware frame-rate qualification.

Three optional WebGPU assertions skipped (`alpha`, `damage_presentation` and
its standalone variant) because no compatible adapter was available. The
historical VF048 audit produced `bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5`
against expected `a80212f3907adca4b8972b58666e7c5f7ec482a518ce158d2196152674dca4d0`.
That archived Linux negative is retained and never counted as a passing gate.

## Focused verification

The initial implementation's 13-gate focused run `2026-10-13T13-49-49-894Z-503380` passed all its
invocations. Both builds use the same modular source and generated artifact.

| Suite | Verified checks |
| --- | ---: |
| Pure armada stock, layout and clear placement | 204 |
| New armadas, arrivals, carriers and historical continuation | 29 per build |
| Existing open-space commands, aftermath, imports and UI | 184 per build |
| Spent-hull cleanup and hazard/reservation lifecycle | 77 per build |
| Capital tactics and marked/unmarked archive behavior | 54 per build |
| Shipyard editing, deployments and UI transitions | 64 per build |
| Existing native/ordered-JavaScript host bridge | 11 |

The complete eight-class opening has 162 real ships on each side; legal extra
classes create the Aegis/Dominion fixture's 330 actors. Actual physical radii
place all hulls within the arena without overlap, at opposite ends with a
6,400-unit clear corridor. Their warp clocks block propulsion and firing.
Manual reinforcements reserve actual hulls; an outside-arena attempt changes
neither actor count nor RNG. The visible side/class/quantity/button/canvas flow
is exercised, not only the deployment API.

Host and canonical import worker decode identical mid-arrival checkpoints.
Restoring them reproduces the complete ordered state and RNG over 150 ticks.
Missing arrival data, unbounded warp, impossible clock and negative duration
reject atomically without mutating the live battle. Actual frozen VF067
arena-v2 checkpoints reproduce their original complete 120-tick future and
retain blocked production/manual placement. Completed arenas remain immutable.

The carrier fixture uses actual Aegis and Frontier component carriers, with
weapons suppressed to isolate production. Its first launch clock is aligned
to open a queue; subsequent launches use the unchanged natural cadence.
Both parents advance from four children to 24, using their own faction's real
fighter assemblies. Queued launches decode on host/worker and replay exactly
for 120 ticks. Cutting actual hangar cells leaves a powered, living parent
with zero hangar output and zero newly launched children. Automatic home waves
remain disabled; the existing 500/1,000 fighter production governors remain.

The full stock arena separately advances with original weapons, speeds,
resources and opposing physical geometry. Both fighter wings and both capital
lines fire actual mounted weapons and damage surviving hull material. This
test does not manufacture contact by increasing projectile damage or ship speed.
Opening, reinforcement and engagement screenshots were reviewed and retained.

The separate native arena run `2026-10-13T14-00-42-840Z-505062` passes six checks.
Native WASM and ordered JavaScript begin with identical complete state/RNG and
reach the same complete state after 1,200 ticks of arrivals, production and
approach: `4ddad93714739e5860d6df589d80b8243bd0bb1a2286d5d9ac917b1282b29767` (initial implementation; final-format hashes are retained in the full run).
Native counters confirm 103 actual compiled calls; the JavaScript variant
reports native unavailable and 128,923 ordered JavaScript calls. These are
CPU arithmetic paths, not GPU performance measurements. The pure warp observer
test passes 17 checks, including real v3 hull presentation, reduced motion and
unchanged older-arena presentation without simulation or RNG mutation.

## Carrier governor replay correction

The first complete release at `325024a` ran all 162 invocations: 160 required
passes and one required failure, plus the separate historical audit negative.
Both live endurance durations completed. The mixed case ran 900.111877324
wall seconds and 223.716666667 simulated seconds, but failed its 120-tick
continuation. The Conclave/Sporehost case passed after 900.170761853 wall seconds
and 248.216666667 simulated seconds. The failed mixed run is not qualification.

A deterministic regeneration of all 13,424 ticks produced the identical original
checkpoint SHA-256 `444deff897a7536b114a45bf986f269c2c2a201afc27343f99ace3a97d97c47d`.
Its production cache was `[501,999]`, while the live fighter roster was
`[501,1000]`. Loading recomputed the cache immediately, suppressing a queued
carrier launch before the next scheduled 10-tick count poll and shifting RNG.
Restoring only the cached count reproduces the original complete future hash
`8c3ba6cb21dba1b1db6e73195a9d9c0b3ddeeaafc12b44a4021dccbeb3b20c42`.
Restoring the tactical grid alone does not fix it. Shorter cold-load comparisons
against both current source and merged VF067 agree; those do not prove the
original long warm checkpoint replay was valid.

Commit `785d894` records the cached count in allocator version 2 and restores it
independently of the real roster. Legacy version-1 exports retain their original
rebuild/capture behavior. Existing launch cadence, governors and simulation
remain unchanged. Host and worker reject malformed counts atomically. Older
readers reject allocator version 2 rather than ignoring it.

The new actual-carrier regression passes 14 checks per build: a real hangar
crosses 499→500 between polls, a current save preserves the exact 120-tick future,
and the legacy loader demonstrates the missed physical launch. Six malformed
variants reject without state mutation. Eight focused gates passed at this phase.

The next release attempt caught a different initial snapshot count inherited
from the bootstrap battle: native/JS initial cached red counts were 194 and 70.
That was the only initial difference; both 1,200-tick futures agreed. The run
was interrupted and remaining gates were unrun. Commit `b84f21a` clears the
production poll state when resetting a fresh battle. Six final focused gates
pass, including exact initial/native/JS future, both 14-check governor cases,
and both 29-check armada cases. The release oracle still compares complete
current state and RNG; no assertions were relaxed. The original failed-boundary
remediation comparison excludes only the intentional two new allocator format
fields when comparing its physical future with the old format.

## Earlier failures retained

The first armada browser runs failed their capital firing assertion because
the observer counted component shots alone while Aegis uses its actual native
mounted arsenal. The corrected observer reads both real weapon paths; the
natural engagement requirement remains. These earlier runs also predate the
final 6,400-unit opening and continued carrier production.

The first carrier-era open-space runs failed on old fixtures that changed the
marker to arena-v2 while retaining production=true from the new v3 configuration.
Those are correctly invalid legacy saves. Legacy fixtures now explicitly use
their original production=false contract; all original assertions remain.

An earlier 60-gate core run passed 59 and failed the extracted warp-render VM
with `ReferenceError: arenaState is not defined`. The VM now supplies the
original non-arena context and separately tests v3 arrivals. Its original
failed log remains a negative; a corrected focused assertion does not turn
that old whole-core execution into a pass. Earlier incomplete intermediate
source snapshots are not claimed reconstructable or qualified.

The full `b84f21a` run's two archive scale assertions compared independent
fresh exports with intentionally different allocator formats. The follow-up
loads an actual checkpoint authored by each pinned source into both builds;
no new state fields are deleted from the oracle. Its first fixture attempt
failed before loading because a post-JIT reset retained retirement timestamps
from the previous simulated interval. Capturing after the existing warmup makes
that checkpoint valid without changing runtime or allocator validation. Those
original comparison and fixture failures remain explicit negatives.

## Platform and performance limits

Managed Linux reports AMD EPYC 9V74, five logical CPUs, Node 24.19.0,
Python 3.12.14 and Chromium 154.0.8037.57. Browser checks use actual CPU
simulation and Canvas 2D. Unavailable WebGPU paths are recorded separately,
and software flags do not supply native GPU or hardware 60 FPS qualification.
The larger default battle intentionally increases actor counts; this feature
does not claim a general performance improvement or remove production governors.

The final `b84f21a` CPU diagnostics retain three repeats, 120 measured ticks
and 20 paused render calls per variant. At 2,000 initial actors, current
native/ordered-JavaScript median tick means are 43.903/43.086 ms for
Synod/Dominion, 22.389/24.924 ms for Free Worlds/Sporehost and 32.495/37.042 ms
for Conclave/Synod. At 1,000 actors, native means are slower in all three
measured matchups. These compare arithmetic paths on identical current content,
not VF068 before/after throughput. Retained Frontier/Machine checkpoints
compare archived VF064/current means: 20.734/21.458 ms at 1,000 actors
(adverse 3.49%), and 40.888/41.345 ms at 2,000 (adverse 1.12%). Its 2,000-actor
paused render means are 13.535/13.695 ms (adverse 1.18%). Complete state and
pixel checks pass; every sample and slower timing remains in the raw report.
The earlier `325024a` timings are retained separately, including its adverse
12.10% archived 1,000-actor tick comparison and 8.36% 2,000-actor render result.
These stage diagnostics neither establish a feature-specific performance gain
nor remove the need for actual hardware frame-rate qualification.
The inherited 900-second endurance fixtures exercise live campaign fronts;
they are not 15-minute arena-v3 runs. The new arena's opening, production,
physical engagement and replay are covered separately by its focused checks.

GitHub Windows run [38427775855](https://github.com/SalvatoreP888/voidfront-private/actions/runs/38427775855)
did not start and executed zero steps. The check annotation says:
"The job was not started because recent account payments have failed or your
spending limit needs to be increased." Its failure is an infrastructure block,
not a passing Windows test and not evidence of a runtime failure. The API
metadata and annotation are retained; no account configuration was changed.

## Durable evidence

The [receipt](evidence/vf068/receipt.json) binds 1,356 original files, including
all raw release/follow-up reports, failed checkpoints, regeneration/cached-count
experiments, original and final harnesses, source snapshots, CI metadata and
screenshots. Sixteen chunks retain 127,359,639 compressed bytes; their exact
sizes and SHA-256 hashes are in the receipt and [SHA256SUMS](evidence/vf068/SHA256SUMS).
Combined archive SHA-256:
`cbcf6507abd0d87f55e2252bd15ff427b6a360e01d2011607da77c136a3bee68`.

The standard-library decoder checks all chunk, archive and file hashes and safe
paths before writing a new destination. Actual reconstruction verified all
1,356 bindings; its [record](evidence/vf068/reconstruction.json) is retained.
Earlier incomplete intermediate source snapshots are not claimed reconstructable
or qualified. Pinned repository history is still needed to reproduce the
archived source servers; the package contains the exact runtime/harness inputs.

```bash
python3 docs/evidence/vf068/reconstruct.py /tmp/voidfront-vf068-evidence
```

## Reproduction and rollback

Install the harness from the committed lockfile with `npm ci --prefix tools`,
make repository history available and run `node tools/run_tests.mjs release`.
Set `CHROME_BIN` if Chromium is not at a supported location. The manifest pins
all historical reference commits. Build parity is checked with
`python3 tools/build_monolith.py --check --manifest tools/build_manifest.json`.

Rollback restores complete source and generated HTML at `56f3435`, or reverts
the VF068 commits and regenerates standalone. Keep arena-v3 or allocator-v2 exports
for a compatible loader; the original loader cannot import their new markers. Never
remove markers to force new saves through an old engine.
