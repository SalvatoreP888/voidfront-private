# Fleet Warfare verification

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

Final 1,024-ship frame and progress measurements: pending.

Two separate 2,048-ship stability runs, each at least 900 actual wall seconds:
pending. Accelerated test steps do not count toward either duration. Stability
is reported separately from simulation throughput and reference qualification.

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
checks passed at 1,000 and 2,000 ships. Actual predecessor comparisons for the
legacy failures are running; an unmatched failure still requires repair.

The legacy mixed-fleet soak completed 900.29 actual wall seconds with finite
state and correct rosters at every sampled boundary. Its post-run 120-tick
full-continuation check failed. The separate Conclave/Sporehost legacy soak
stopped after 540.06 wall seconds with `A mounted salvo lost its reserved
physical supply.` It is an aborted run, not a completed 15-minute pass. Format 3
already queries ammunition in the active mount's service network; formats 1 and
2 retain the preceding global-reserve path. The raw reports, failure checkpoint
and candidate logs are preserved for comparison with actual `905b642`.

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
roughly 376 short-range shots instead of three. Its mirror still times out;
restoring firing does not make that duel a pacing pass.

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

Before/after footage uses the frozen merge and expansion First contact with
seed 54054, actual live wall-clock execution and no inserted damage or sped-up
simulation. It is presentation evidence and does not qualify performance.

Rollback uses the frozen baseline. Formats 1 and 2 remain portable there;
format-3 saves require the expansion. To recover an archived rule set for new
battles on the expansion, use `?clean=1`. No historical golden is rewritten as
part of release preparation.
