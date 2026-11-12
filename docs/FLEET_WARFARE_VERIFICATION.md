# Fleet Warfare verification

The subsequent battle-workspace and live-turret fixes have a
[separate verification record](VF073_BATTLE_FIXES.md). The original expansion
measurements and release package below remain pinned to `cfe4f79`; they are
not a new performance qualification for the updated UI/art bundle.

Baseline: merged Clean Combat `905b6428ceda46454863c5248bd9f7496f490353`.
The expansion changes fresh format-3 combat; archived formats 1 and 2 retain
their own rules. Historical expectations have not been repinned.

This report accompanies [the implementation and reproduction instructions](FLEET_WARFARE.md).
Raw reports, source hashes, test logs and recordings belong in the downloadable
verification package. The tables below are completed from those reports during
release verification; pending entries are not passing results.

The latest viewing baseline is naval mission time: 30× is the cinematic pace,
and 1× unfolds 30 times more slowly. Physical model time and its fixed 1/60 step
remain explicit. Calibration seconds are model seconds (wall seconds at 30×).
Frame gates require 60 physical ticks per wall second and model progress within
1% of wall time, rather than accepting the slower 1× mission-clock mode.
Actual worker and main-host playback checks cover both 1× and 30×.

## Qualification status

The reference-laptop goal remains **unqualified**: Core i5-1135G7, Iris Xe,
16 GB dual-channel memory, current Chrome, 1080p. Cloud software measurements
cannot establish a pass on that machine. A pass requires presented-frame p95
at most 16.67 ms and authoritative simulation progress within 1% of wall time.
Rendering completed states while simulation accumulates debt does not pass.

The current cloud host uses an Intel Xeon Platinum 8573C, a four-core CPU quota,
a 32 GiB memory limit and Chromium 156.0.8078.79. Simulation is canonical
CPU/Rapier2D WASM in a Blob worker.
No WebGPU adapter is available; Canvas 2D is the reported rendering backend.
Browser arguments and exact viewport/backend identities are retained in every
benchmark report. These are software diagnostics, not hardware qualification.

## Engine milestone

Before the new damage and planning systems, 1,024 ships ran 300 real fixed
ticks in both canonical hosts. All 1,024 fired and paid ordnance peaked at
3,030. Complete future saves, RNG and solver state matched, SHA-256
`4b894c305d45e814c1fc34a3cdc8fb16cf6433a4d36505ccf780466b3f17d2c2`.
Worker step median/p95: 76.8/176.8 ms. Main step plus HUD: 100.2/568.8 ms.
Those scopes differ and do not establish a worker speedup or presented FPS.

The first complete-frame expansion diagnostic advanced 1.85 simulation seconds
in 60.05 wall seconds; p95 frame interval was 83.3 ms. After reducing graph
snapshot allocation and fixing mutable wreck-volume publication, the repeat
advanced 2.8 simulation seconds in 60.08 wall seconds; p95 was 183.4 ms.
Both fail throughput. The second run reaches more damaged material, so the
different late workloads and single samples do not establish an overall
presentation speedup. Raw intervals and physical counts are preserved.

A separate instrumented CPU profile attributed most worker time to graph
snapshot traversal and allocation. It is retained as profiling evidence and
excluded from throughput comparisons. Publication now compares actual values
and references, rebuilds child sets only when references change, caches stable
material revisions, and reuses transfer buffers. Damaged wreck volumes remain
mutable and publish their real material revisions.

## Final presented frames and stability

The final full-frame runs use a 1920 × 1080 viewport, Auto presentation,
normal cinematic 30× (model rate 1), actual paid combat and the frozen release
inputs. Both fail the complete-frame and real-time simulation gates.

| 1,024-ship fixture | Wall seconds | Model seconds | Physical ticks / wall second | Model progress | Frame median / p95 / max, ms | Missed 60 Hz budgets / intervals |
| --- | --- | --- | --- | --- | --- | --- |
| Fresh | 60.088 | 2.733 | 2.729 | 4.55% | 33.4 / 99.9 / 266.6 | 1,132 / 1,360 |
| Damaged, after 600 paid ticks | 60.384 | 2.583 | 2.567 | 4.28% | 33.4 / 100.0 / 633.4 | 1,123 / 1,243 |

The late warmup is excluded from the timed minute. It starts with 755 live
ships, 376 with damaged material, and ends with 686 live ships and 165 wrecks.
The fresh run ends with 988 live ships, 78 wrecks and 537 active rounds. Retained
destroyed bodies, live ships, wrecks and projectiles remain finite; neither
run reports a browser or execution error. Auto reaches 0.65 resolution, with
a 1047 × 605 battle backing surface inside the full viewport. The simulation
and active physical actors are unchanged by that presentation choice.

| Fixture | Main / worker heap, MiB | Worker backing, MiB | Browser PSS / RSS, GiB |
| --- | --- | --- | --- |
| Fresh | 90.0 / 291.9 | 31.8 | 1.167 / 1.440 |
| Damaged | 82.8 / 344.9 | 31.2 | 1.666 / 1.942 |

These are maxima among samples, not continuous memory peaks. RSS double-counts
shared browser pages; PSS apportions them. Main animation-callback p95 is
39.5 ms fresh and 40.9 ms damaged; complete presented intervals above also
include time outside that callback. Raw intervals and per-sample worker,
transport, resource and memory observations are retained.

All final frame/stability reports record fixture version
`fleet-warfare-armada-v2`, SHA-256
`2120e45dcea0b861a06de854c4e900edd7a1a3f2a7b5efb93123e89cd0534f72`.
An earlier 2,048-ship setup failed validation before simulation because one
scene entry exceeded the existing 100-ship limit. Adjacent identical entries
are now split legally; all 2,048 ships remain. The original 1,024-ship scene
configuration is identical. Earlier completed 1,024 measurements and the
zero-case setup failure are preserved in `pre-split-fixture/`, including the
exact old scripts. Repeating the complete set after this fixture-only repair
does not establish a performance improvement.

Both independent 2,048-ship battles completed at least 900 actual wall seconds
with all 2,048 initially deployed, finite sampled motion throughout, no browser
errors and no execution failure. These are completed stability runs, **not**
real-time simulation or frame-rate passes. They use the same stock Aegis/Veyra
composition and seed 1048576 in separate fresh worlds, sequentially in one
browser. No accelerated steps contribute to either measured duration.

| Run | Wall seconds | Model seconds | Physical ticks / wall second | Model progress | Frame median / p95 / max, ms | Missed 60 Hz budgets / intervals | Final live ships / wrecks |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 900.129 | 18.067 | 1.204 | 2.01% | 50.0 / 183.3 / 11616.1 | 11,463 / 11,591 | 1,088 / 219 |
| 2 | 900.119 | 26.250 | 1.750 | 2.92% | 50.0 / 116.7 / 2966.5 | 14,717 / 15,059 | 920 / 119 |

| Run | Main / worker heap, MiB | Worker backing, MiB | Browser PSS / RSS, GiB |
| --- | --- | --- | --- |
| 1 | 133.1 / 752.5 | 64.6 | 1.805 / 2.083 |
| 2 | 131.3 / 783.7 | 59.3 | 1.815 / 2.091 |

Memory values have the same sampled scope as the 1,024-ship table. The two runs
end with 21,134 and 24,015 recorded component shots, respectively. They reach
only 18.07 and 26.25 model seconds during their fifteen wall minutes; neither
qualifies fifteen minutes of real-time physical combat. Different completed
physical workloads and large stalls also prevent a performance-improvement
claim between these two runs. Other 2,048-ship faction combinations and the
named reference laptop remain untested. Stability, deterministic continuation
and throughput are separate results.

## Correctness and compatibility

The final cinematic fixture drives actual stock ships through their mounted
thrusters, with weapons disabled only for this controlled motion measurement.
Starting perpendicular to a distant movement order, the battleship turns about
50 degrees over 20 model seconds and reaches 6.78 world units per model second;
the fighter completes the turn and reaches 176.91. Measured peak linear
acceleration is 0.704 versus 83.30, and peak angular acceleration is 0.0055 versus
1.8 radians per model second squared. These are simulation units, not a claim
of a particular real-world vessel mass. At 30× they describe viewing seconds;
at 1× the same maneuver takes thirty times longer. The controller constrains
actual resultant thruster force and torque rather than clamping velocity.

A real paid battleship volley changes hull speed by approximately 0.000219
world units per model second, with the opposite projectile impulse preserved.
The barrel animation remains visible. Installed primary batteries produce
salvos near model seconds 0, 11 and 22; the measured longest reload gap is
10.77 model seconds. Point defense keeps its own caliber and firing cycle.
A partially paid rated burst resumes its complete saved future exactly.
These measurements are in the final release's `cinematics.json`.

Focused checks cover ordered armor interception, finite penetration and blast
budgets, physical blast obstruction, disconnected-section momentum, battery
energy, fractional wear, ammunition, active burns and finite cookoffs. A full
checkpoint during splitting and a live cookoff continues every saved field,
RNG and solver state exactly. Finite local salvage now commits connectivity
through the damage boundary and separates a wreck after its last connecting
material is removed.

Worker checks compare complete saves and continued solver/RNG state across
native and exotic factions. They also cover ordered commands, acknowledged
barriers, read-only snapshots, malformed-import atomicity, live ownership,
main-host fallback and full Canvas image equality at interpolation fractions
0, 0.5 and 1. Expanded format-3 Sporehost/Conclave and Stormglass/Loom cases
are included in the final release runner.

Live output now follows current battery stores and reactor state without
advancing resources during inspection. A checkpoint after manual reactor
intervention and exhausted batteries resumes its withdrawal motion and plan
exactly. Retained destroyed ships and scheduled breakup cues also preserve
their checkpoint through worker publication and continued simulation. The
committed event journal owns its saved sequence, including exotic effects.

Player-flow checks exercise encounter and live stances, Systems inspection,
manual camera priority, quality changes without save mutation, paid trials,
retry and exact return, a 390-pixel mobile viewport, and reduced effects.
Screenshots are inspected alongside DOM and state assertions.

Managed Chromium prohibits direct `file://` navigation with
`ERR_BLOCKED_BY_ADMINISTRATOR`. The same standalone is therefore loaded over
authorized loopback and then tested with the network disabled, including its
Blob worker and a deliberately unavailable-worker main fallback. Direct local
file navigation remains unverified in this managed browser. This is a browser
policy limit, not a tested pass or a reason to weaken offline checks.

The completed release profile ran all **213** steps: **127 passed, 85 failed**
and one pinned historical-reference audit failed. The overall runner result is
**failed**, not a blanket compatibility pass. All new expansion worker, damage,
cinematic, naval-clock, player-flow and portable checks passed; the dedicated
standalone repeats also passed. Current-engine versus ordered-JavaScript scale
checks passed at 1,000 and 2,000 ships.

All 84 failed browser steps were replayed against actual frozen `905b642`.
Seventy-nine reproduce the candidate's named assertions or fatal message.
Three golden scripts use JSON rather than named `FAIL` lines: their complete
reported payloads, observed fingerprints and RNG detail match the predecessor
exactly, while both versions fail the same older pins. These are **82 inherited
failed steps**, not 82 passing tests. `inherited/inherited.json` preserves the
original comparison, and `inherited/golden-failure-evidence.json` interprets the
unchanged golden logs without rewriting either report or expectation.

The two remaining failures were modular and standalone `render_parity` fixture
construction: old strict source substitutions no longer recognized expansion
dispatch and mount-angle branches. A versioned fixture now reverses those exact
forms while retaining the new mechanics. Its contract proves that reference
outputs for frozen `905b642` remain byte-identical for every module, current
reversals compile, and missing or duplicate source blocks still reject.
The unchanged full-image tests then **passed in both distributions**, including
uncropped Canvas images, complete saves/RNG, HUD, ARIA and focus at fractions
0, 0.5 and 1, multiple zooms, reduced effects and a live physical-failure fixture.
The affected pure catastrophe-presentation suite also passed again.

This is an explicit supplement to the original red run. Every originally
captured runtime input, standalone byte, selected assertion file and golden
remains unchanged. Only the reference-construction dependency changed; its
before/after hashes, original bytes, contract and retest logs are retained in
`fixture-repairs/`. No failed result is silently converted to a pass. The other
two separate failure categories are the inherited steering-WASM embed check
(compiler custom metadata differs; the embedded module is byte-identical to
`905b642`, and executable sections match the local rebuild) and the pinned
historical-reference audit. Neither is repinned or claimed as a passing gate.

The legacy mixed-fleet soak completed 900.29 actual wall seconds with finite
state and correct rosters at every sampled boundary. Its post-run 120-tick
full-continuation check failed. The separate Conclave/Sporehost legacy soak
stopped after 540.06 wall seconds with `A mounted salvo lost its reserved
physical supply.` It is an aborted run, not a completed 15-minute pass. Format 3
already queries ammunition in the active mount's service network; formats 1 and
2 retain the preceding global-reserve path. The raw reports, failure checkpoint
and candidate logs are preserved. Actual `905b642` reproduces the same
mounted-salvo supply error after 780.07 wall seconds and also fails the mixed
soak's complete-continuation assertion. These legacy failures are not claimed
as successful expansion stability or continuation tests.

Archived source-extraction fixtures now declare their original version flags
and transient mount caches and execute the real refactored aim/camera helpers.
Their assertions remain intact. The art-wiring selector also recognizes the
existing `clean` property while retaining its five-site assertion; its preceding
failure was reproduced on actual `905b642`. The interrupted fixture run and
paired art logs remain separate diagnostics in the package.

## Paid calibration

The completed table describes the released naval-clock runtime, canonical
source SHA-256
`8aea3186514e9b0e4312abf135b7e0f8a812afde376f5c9d25a68e948a404d52`.
The preceding full preview remains separately in `calibration-pre-cinematic/`.

All 226 stock layouts pass construction, critical power-connectivity and
silhouette checks. Automatic militia refits receive a separate construction
and connectivity audit. Player construction is preserved.

Full calibration runs each stock design against its own class with seeds
54054 and 79321 in both deployment orientations: 904 paid trials. Carrier
trials retain actual production. The 150-second simulation limit is censored;
a timeout remains a finding. Times start at first discharge and identify
disabled versus hull-loss endpoints. Target bands are 5–15 seconds for small
craft, 15–45 for frigates/destroyers and 45–120 for larger hulls.

Calibration exposed two fleet failures that were corrected: capital batteries
chasing one passing fighter, and engagement spacing based on an intact but
power-isolated long-range gun. Capitals now retain pressure on observed fleet
assets; nearby escorts handle craft. Range and role planning use surviving
powered, supplied equipment. A damaged Martian cruiser now closes and fires
roughly 376 short-range shots instead of three in a **pre-cinematic diagnostic**.
That diagnostic mirror still timed out; its earlier tuning is separate from
the released matrix below. Restoring firing alone was not a pacing pass.

All **904/904** paid trials completed with zero nonfinite states and zero layout
audit findings. There were 520 disabled-ship endpoints, 52 hull-loss endpoints
and 332 timeouts. **271/904** trials finished within their class band. Four
Veyra bomber mirrors recorded no discharge. The roster does **not** meet all
pacing targets; the full per-design outliers remain in the package.

| Class | Target seconds | Finished / trials | In band | Timeouts | Median finished |
| --- | --- | --- | --- | --- | --- |
| fighter | 5–15 | 96 / 96 | 88 | 0 | 5.83 |
| bomber | 5–15 | 92 / 96 | 30 | 4 | 4.85 |
| frigate | 15–45 | 46 / 100 | 12 | 54 | 23.63 |
| destroyer | 15–45 | 66 / 100 | 22 | 34 | 41.07 |
| cruiser | 45–120 | 38 / 104 | 26 | 66 | 69.67 |
| battleship | 45–120 | 56 / 100 | 30 | 44 | 86.12 |
| carrier | 45–120 | 58 / 100 | 29 | 42 | 85.38 |
| flagship | 45–120 | 34 / 100 | 12 | 66 | 61.13 |
| bastion | 45–120 | 38 / 56 | 22 | 18 | 49.98 |
| spear | 45–120 | 48 / 52 | 0 | 4 | 4.90 |

Medians describe finished trials only; they do not describe the 332 censored
fights. Fixed seeds, mirrored positions, actual production and resource
constraints are retained. Calibration resumed only after exact input checks;
execution segments record its sequential, batched and streamed worker schedulers.
A batched automation RPC timeout is retained separately. Sixteen streaming-pool
checks of the pre-cinematic runtime match their earlier outcomes in every
reported simulation field.

The complete 904-trial model calibration immediately before the naval-clock
change is also retained in `calibration-pre-naval-clock/`. All 904 reported
physical trial records and their outcomes match the final runtime exactly;
only diagnostic wall cost and derived mission time are excluded from that
comparison. These trial records are not complete saves. Separate seven-case
worker/main tests compare the full saves, RNG and continued solver state.

At 30×, the table describes viewing seconds; at 1×, durations are thirty times
longer. These units do not excuse an out-of-band result. For example, the
Martian cruiser mirror ends at 4.73 model seconds, while many shield-heavy
capital mirrors reach the 150-model-second limit. Neither result is recorded
as a calibrated role or an intentional counter without further evidence.

The first full pass stopped after 836 completed trials at a Loom contact fault:
an earlier dart's anchor could lose its supporting material before the paired
dart arrived. Format 3 now verifies both supports before creating a link.
All 28 exotic-arsenal contracts pass, including removed support on ships and
wrecks and an expired anchor body. The 16 larger Loom replays finish without
errors. The original partial report remains under `calibration-pre-anchor-fix`;
the final full calibration uses the rebuilt runtime rather than combining
those inputs silently. Formats 1 and 2 retain their preceding path.

Paid 15-versus-15 task-force fixtures also test control ships alongside escorts.
The final 30-model-second Loom/Aegis engagement recorded 144 paid control activations,
10 surviving links and 4,031 tension applications; Stormglass/Martian recorded 27 paid
activations and 11 actual arc contacts. These fixed-tick role diagnostics do
not qualify frame rate or turn a failed mirror duel into a pacing pass. The
fresh-manifest reports are included separately.

## Distribution and rollback

The single HTML embeds canonical worker dependencies and WASM. Transferable
buffers require neither SharedArrayBuffer nor special server headers. Modular
and standalone checks retain their actual distribution identity.

Before/after footage records one actual wall minute of First contact from the
frozen merge and the released expansion, both at seed 54054. The predecessor
uses 1× and the expansion cinematic 30×; both request model rate 1. They advance
58.68 and 59.98 model seconds during capture, respectively, with finite state
and no browser errors. No damage is inserted and no playback time is shortened.

Both battles start with 48 ships. Per side, the preceding roster has two
cruisers, three destroyers, three frigates and sixteen fighters; the expansion
has one battleship, two cruisers, three destroyers, four frigates and fourteen
fighters. Mechanics, formations and physical workloads differ. This is a
qualitative presentation comparison, not a controlled performance comparison.
The labeled comparison uses expansion audio only. Distributed MP4 cadence is
resampled to 30 FPS without changing duration; raw WebMs, source hashes,
rosters, timing and encoder commands remain in the verification package.
Streaming WebM duration is measured from packet timestamps when its container
has no finalized duration header; the exported MP4 duration is checked against
that measured span. The initial export's metadata error and corrected export
log are retained separately; neither changes the underlying recordings.

Rollback uses the frozen baseline. Formats 1 and 2 remain portable there;
format-3 saves require the expansion. To recover an archived rule set for new
battles on the expansion, use `?clean=1`. No historical golden is rewritten as
part of release preparation.
