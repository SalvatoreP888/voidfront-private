# Fleet Warfare verification

Baseline: merged Clean Combat `905b6428ceda46454863c5248bd9f7496f490353`.
The expansion changes fresh format-3 combat; archived formats 1 and 2 retain
their own rules. Historical expectations have not been repinned.

This report accompanies [the implementation and reproduction instructions](FLEET_WARFARE.md).
Raw reports, source hashes, test logs and recordings belong in the downloadable
verification package. The tables below are completed from those reports during
release verification; pending entries are not passing results.

## Qualification status

The reference-laptop goal remains **unqualified**: Core i5-1135G7, Iris Xe,
16 GB dual-channel memory, current Chrome, 1080p. Cloud software measurements
cannot establish a pass on that machine. A pass requires presented-frame p95
at most 16.67 ms and authoritative simulation progress within 1% of wall time.
Rendering completed states while simulation accumulates debt does not pass.

The current cloud host uses an Intel Xeon Platinum 8573C and Chromium
156.0.8078.79. Simulation is canonical CPU/Rapier2D WASM in a Blob worker.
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

Final release-runner results and inherited failures: pending.

## Paid calibration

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

Final aggregate timings, outliers and resource invariants: pending. Full raw
trials and per-design results remain in the package, including misses.

The first full pass stopped after 836 completed trials at a Loom contact fault:
an earlier dart's anchor could lose its supporting material before the paired
dart arrived. Format 3 now verifies both supports before creating a link.
All 28 exotic-arsenal contracts pass, including removed support on ships and
wrecks and an expired anchor body. The 16 larger Loom replays finish without
errors. The original partial report remains under `calibration-pre-anchor-fix`;
the final full calibration uses the rebuilt runtime rather than combining
those inputs silently. Formats 1 and 2 retain their preceding path.

Paid 15-versus-15 task-force fixtures also test control ships alongside escorts.
An initial 30-second Loom/Aegis engagement recorded 148 paid control activations,
12 cuts and 1,725 tension applications; Stormglass/Martian recorded 11 actual
arc contacts. These fixed-tick role diagnostics do not qualify frame rate or
turn a failed mirror duel into a pacing pass. The final fresh-manifest reports
are included separately.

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
