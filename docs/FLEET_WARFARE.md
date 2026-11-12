# Voidfront — Fleet Warfare

Fleet Warfare continues from Clean Combat merge `905b642`. Fresh battles use
rules format 3, marked `fleet-warfare-v1`, while schema 3 retains the exact
Rapier solver representation. Existing factions, shipbuilding and custom rosters
remain. Archived formats 1 and 2 retain their own simulation and tuning.
The standalone includes worker code and WASM and runs offline without
SharedArrayBuffer or special server headers.

Managed Chromium blocks direct `file://` navigation with
`ERR_BLOCKED_BY_ADMINISTRATOR`. Offline bundle verification therefore loads the
same single HTML over loopback, disables the network, and tests both the Blob
worker and a deliberately unavailable-worker fallback. Direct local-file
navigation remains unverified in this managed browser.

## Naval mission time

The user's clarified viewing target is comfortable combat at **30× playback**.
Fresh expansion encounters therefore use naval mission time: **one model second
represents 30 mission seconds**. At 1×, one mission second passes per wall second;
at 30×, thirty mission seconds pass per wall second. A 60-model-second engagement
lasts 30 mission minutes at 1× and one wall minute at 30×. All movement, salvos,
resources, failures, projectile flight and effects share that pace.

The authoritative solver still uses a fixed 1/60 model-second step. Normal
cinematic 30× runs 60 complete physical ticks per wall second; 1× advances two.
Rendering interpolates completed states. Saves retain model time and viewing
speed. Formats 1 and 2 retain their original clock units. Shipyard timing labels
state the selected viewing speed. Fast-forward to contact can use 900× mission
time; reported actual speed reflects any CPU limit.

Duel target bands and calibration reports use **model seconds**, equivalent to
wall seconds at normal cinematic 30×; mission durations are 30 times longer.
This supersedes the earlier seconds-long 1× viewing baseline. Frame qualification
still requires **60 physical ticks per wall second and model progress within 1%
of real time**, measured at cinematic 30×. Reports include mission time, model
time, viewing speed and physical tick rate. A smooth renderer at slowed model
progress cannot pass.

## Engine milestone

The canonical engine is extracted mechanically into a headless host with the
same physics, ordered updates, resources and save functions. Browser view,
control, surface and storage adapters are explicit. A Blob worker executes
actual ticks, accepts ordered commands and exposes acknowledged capture/load
barriers. A MessageChannel host supplies the same main-thread fallback.

Presentation uses identity-preserving deltas and transferable numeric buffers.
It copies material arrays rather than detaching authoritative storage. Snapshot
capacity grows with the world; recycling three publication buffers does not
limit physical actors. Main-thread controls, camera, inspection and rendering
consume completed states. Actual simulation progress is measured separately
from presentation cadence.

The initial 1,024-ship test ran 300 real fixed ticks in both hosts. All ships
fired, peak paid ordnance reached 3,030, and complete future saves including RNG
and the Rapier solver snapshot matched. Future SHA-256:
`4b894c305d45e814c1fc34a3cdc8fb16cf6433a4d36505ccf780466b3f17d2c2`.
Software worker step median/p95 were 76.8/176.8 ms. Main step plus HUD timings
were 100.2/568.8 ms; the different scopes do not establish an overall speedup.
Raw report: `_scratch/fleet-warfare/engine-milestone/milestone.json`.

Additional checks cover seven native/exotic faction and rule pairings, exact
continued saves after restore, FIFO commands, malformed-import atomicity, transferable
snapshot identity and read-only publication. Live-game handoff retains exact
full images, controls reach the worker, and fallback retains the complete save.
Actual format 2 and schema 2 archives also match merged Clean Combat in full
state, RNG and uncropped pixels.

## Release target

The hardware qualification goal is 1,024 ships at real-time 60 Hz simulation and
60 FPS: full-frame p95 ≤16.67 ms and simulation progress within 1% of real time.
Reference configuration: Core i5-1135G7, Iris Xe, 16 GB dual-channel memory,
current Chrome, 1080p. Cloud CPU/Canvas measurements cannot qualify that goal.
Separate 15-minute 2,048-ship runs cover stability and late wreck workloads.

Hardware qualification is pending. Software results must report both complete
frame intervals and actual simulation progress, including the late damaged
fleet. A renderer at 60 FPS while authoritative ticks fall behind does not pass.
Stability and deterministic continuation are separate checks from throughput.


## Combat and physical construction

Impacts traverse occupied material columns in order. Armor consumes a finite
budget before residual penetration reaches internal equipment. Ricochets,
spall, explosive payloads and chemical effects reserve shares of the same
incoming budget. Blast allocations are finite across victims; surviving hulls
and terrain obstruct propagation. Internal reactor rays must cross surviving
source material before they can reach another ship. Existing scram, vents and
bulkheads remain real safety equipment.

Equipment reports operational, degraded, disabled or destroyed conditions.
Power routes, available local energy and finite magazines determine whether a
mount can fire. Damaged propulsion and equipment progressively lose output.
A disabled vessel remains a physical body; encounter completion waits for its
remaining rounds and active hazards rather than treating every surviving plate
as an operational combatant.

Removed material is visible to subsequent hits immediately. Structural
connectivity commits once per damaged body per tick. Only disconnected material
becomes a separate section; a connected dead hull remains one wreck. New
sections recalculate mass, center and inertia and inherit the parent's rigid
point velocity and angular velocity. They retain ammunition, reactor fuses,
routed battery energy, fractional material wear and finite burns. No random
separation kick supplies unpaired momentum in format 3.

## Fleets and controls

Capital ships build angular momentum gradually and brake through their installed
thrusters. The drive limits the complete resultant force/torque, including the
jets used to turn. Saturated jets prioritize the turn before additional lateral
acceleration; velocity and rotation are never snapped. Fighters retain much
higher speed and acceleration and coast through a turn. Committed firing
stations use a saved approach bearing instead of orbiting a moving offset.

Conventional capital batteries coordinate firing windows and then reload.
Battleships use an 11-second battery cycle with a 2.1-second firing window;
cruisers use 8/1.8 seconds. Conventional battery output is concentrated into
these salvos, with class limits of 4× for frigates/cruisers, 6× for destroyers
and 8× for larger hulls (spinal artillery retains 4×), with matching energy cost.
Larger autocannon installations fire heavier shell contacts. Faction-specific
controllers retain their own weapon ratings. Actual bursts and charges finish
normally and pay for each emitted shot. Point defense, fighter weapons, beams and specialized
continuous controllers retain their own cycles. Point defense retains its own
caliber output; it does not inherit the primary battery’s class damage boost.
Shipyard and equipment-based fleet planning read the same weapon policy.
Projectile caliber mass is independent of damage and class damage scaling;
real launch-relative momentum remains conserved without exaggerated hull kick.
First contact includes battleships, cruisers, escorts and fighter wings at cinematic 30×.


Fleets are autonomous by default. Shared plans refresh every 12 ticks from
observed contacts; steering and physics still run every tick. Stable slots are
reused when ships are lost. Nearby class groups form task forces around their
larger ships. Escorts screen their useful firing lanes, artillery holds range,
flankers approach from the side, and damaged ships withdraw to a fixed position
before recovering behind the line. Target commitment and withdrawal cooldowns
prevent constant switching. Standoff uses surviving installed weapons.

- Choose **Balanced**, **Aggressive** or **Defensive** for each team during
  encounter or custom-battle setup. Use **Fleet orders** to change a live stance.
- Open **Systems** to see a vessel's role, decision, equipment condition,
  network power, energy and accessible ammunition. Existing component targeting
  and manual movement/attack orders retain priority over shared plans.
- **Director** frames approaching exchanges and holds major committed failures
  for 2.4 seconds, with at least 3 seconds between subject changes. Manual camera
  input immediately takes over. Reduced motion suppresses distant hard cuts.
- **Auto** presentation quality adjusts decorative density, distant art and
  backing resolution. It never changes physical simulation, weapon outcomes or
  resource spending. Reduced flashes and the 24-source audio limit remain.

The four showcase battles use the expanded stock layouts and retain their
fixed seeds. First contact is the initial selection; Grand armada remains the
explicit 1,024-ship encounter. Shipyard and Fleet Studio retain the complete
build–watch–refit loop, including paid trials, retry and return to the saved
battle. Player construction is retained. All stock designs and automatic militia
fighter refits use the expansion's layout policy.

## Tuning and calibration

`modular/js/57-fleet-balance.js` is the expansion tuning policy for hull strength,
propulsion, shield capacity/recovery, weapon cycles, damage families, energy and
ammunition. Runtime definitions and Shipyard ratings use that same policy.
Format 3 bypasses the previous expansion HP/speed/damage multiplier stack.
Weapon caliber mass is independent of gameplay damage scaling.
Stock fleets, authored encounters and player trials use the installed component
batteries in format 3; the preceding virtual native battery controllers remain
in archived formats. Flak mounts can spend real ammunition on physical incoming
ordnance. Exotic damage and mounted weapon ratings pass through the same policy.

The layout audit checks all 226 stock designs for valid construction, critical
power connectivity and preserved silhouettes. Separated backup reactors,
bridges and magazines replace existing structural cells where there is room;
fixed mounts move toward useful firing positions. Original faction finishes,
weapons and specialties remain recognizable.

`tools/calibrate_fleet_warfare.mjs` runs actual paid same-class combat with fixed
seeds and mirrored deployments. Timing starts at the first discharge and ends
at actual hull loss or a vessel remaining disabled for three seconds. Those
endpoints are reported separately. A timeout is retained as a finding, never
reported as a successful kill. Carrier trials enable actual production. Desired
bands are 5–15 seconds for fighters/bombers, 15–45 for frigates/destroyers and
45–120 for larger ships; faction and support-role outliers remain visible in
calibration reports.

`VF_CALIBRATION_WORKERS=4` runs independent worlds in four isolated workers
within this suite. Execution segments record concurrency and the harness hash;
per-trial wall time under that load is not a performance qualification. Resume
requires identical simulation, tuning, build-manifest, audit and fixture inputs.
Sixteen pre-cinematic pool-check cases, including different preceding battles, match their
earlier outcomes in every reported simulation field. Compare reproduced trials
by faction, class, seed and mirror orientation; completion order and diagnostic
wall time depend on the recorded execution concurrency. Frame benchmarks run
separately.

## Reproduce

Install tools with `npm ci --prefix tools`, then build with
`python3 tools/build_monolith.py --manifest tools/build_manifest.json`.
The builder regenerates the canonical headless core and refuses stale output
under `--check`. Serve development source with `node tools/serve.mjs 8742`.
Set `CHROME_BIN` to your installed Chrome/Chromium path.

Focused checks:

```bash
node tools/regress_layered_damage.cjs
node tools/regress_fleet_tactics.cjs
node tools/regress_frame_wire.cjs
node tools/regress_simulation_worker.mjs
node tools/regress_worker_execution.mjs
node tools/regress_fleet_warfare.mjs
node tools/regress_fleet_cinematics.mjs
node tools/regress_naval_clock.mjs
node tools/regress_fleet_failures.mjs
node tools/regress_fleet_frontend.mjs
node tools/regress_battle_workspace.mjs
node tools/regress_fleet_portable.mjs
```

`npm --prefix tools test` runs the core profile; `test:smoke`,
`test:compatibility` and `test:release` run sequential browser profiles.
Historical suites explicitly use format 2 and synchronous execution. Expansion
suites explicitly use format 3 and exercise the worker. Goldens stay pinned.

The completed release profile and its raw failures remain immutable. To verify
the strict, versioned optimization-reference dependency and repeat its affected
assertions against that same frozen runtime, use:

```bash
node tools/regress_performance_reference.mjs
node tools/verify_fleet_fixture_repairs.mjs "$(cat _scratch/fleet-warfare/release-report.path)"
node tools/classify_fleet_goldens.mjs
```

The supplement requires the original release inputs and selected assertions to
remain byte-identical. Golden classification compares the complete already
recorded candidate/predecessor payloads and verifies unchanged pins. It does
not turn inherited failures into passing tests.

Full presented-frame measurement at 1080p, and two independent stability runs:

```bash
VF_FLEET_SHIPS=1024 VF_FLEET_SECONDS=60 VF_EVIDENCE_DIR=_scratch/fleet-warfare/presented-final node tools/benchmark_fleet_warfare.mjs
VF_FLEET_SHIPS=1024 VF_FLEET_SECONDS=60 VF_FLEET_WARMUP_TICKS=600 VF_EVIDENCE_DIR=_scratch/fleet-warfare/presented-late node tools/benchmark_fleet_warfare.mjs
VF_FLEET_SHIPS=2048 VF_FLEET_SECONDS=900 VF_FLEET_RUNS=2 VF_EVIDENCE_DIR=_scratch/fleet-warfare/stability-2048 node tools/benchmark_fleet_warfare.mjs
```

The timing window uses normal live wall-clock execution, including rendering,
HUD and transfer work. No accelerated steps contribute to its duration. Reports
include actual backend identity, frame intervals, missed budgets, worker debt,
simulation rate, physical workload, transport storage and memory. Software
flags are labeled explicitly. The late-fleet fixture advances 600 actual paid
ticks before timing; those fixed steps are excluded from throughput and wall
duration. Its measured minute uses normal live cinematic 30× execution (one model
second per wall second). Passing cloud runs cannot qualify the named
reference laptop. `tools/record_fleet_warfare.mjs` records actual before/after
seeded battles; footage is presentation evidence, not a performance benchmark.

All final measurements record the version and SHA-256 of the shared armada
fixture, plus the benchmark script hash. Each side has the same ordered stock
composition: 8 cruisers, 24 destroyers, 80 frigates and 400 fighters at 1,024
ships, doubled at 2,048. Adjacent identical entries are split at the existing
100-ships-per-scene-entry limit. Every actor remains active. The original
1,024-ship scene configuration is unchanged. Earlier completed measurements
and the rejected, zero-case 2,048-ship setup are retained under
`pre-split-fixture/`; they are diagnostics, not a completed stability run.

After the timed runs, record with `node tools/record_fleet_warfare.mjs` and
encode with `node tools/encode_fleet_footage.mjs`. Recording expects frozen
`905b642` under `_scratch/fleet-warfare/baseline/`, served from the repository
root on port 8745, alongside the candidate modular server on 8742. It verifies
both source hashes. The encoder requires the completed measurement reports and
preserves recording duration. Distributed 30 FPS MP4s are viewing artifacts;
raw WebMs and their metadata remain available. The comparison labels its
different rosters and uses the expansion's audio.

The root server command is `VF_SERVE_ROOT=. node tools/serve.mjs 8745`.
The baseline recording URL names `modular/index.html` explicitly because the
static server does not resolve index files inside nested directories.

Package the completed evidence and portable build with:

```bash
VF_RELEASE_REPORT="$(cat _scratch/fleet-warfare/release-report.path)" node tools/package_fleet_warfare.mjs
```

Packaging verifies current runtime, fixture, assertion, recording and report
provenance. It preserves the original failed release result, inherited
comparisons and separate successful fixture-repair evidence.

## Compatibility and rollback

Start with `?clean=1` for preceding format-2 fresh battles, or load an archived
save to retain its original rules. `?execution=sync` suppresses automatic worker
ownership for synchronous diagnostics; the same canonical main-thread host is
also the production fallback when workers cannot start. Normal worker tests
use `await vf().__execution.advance(ticks)` while paused and
`await vf().__execution.barrier()` to acknowledge preceding commands. Save
capture/load/start remain asynchronous. Inspection reads published snapshots.

Planner, material wear, detached stores and hazard state validate before atomic
restore. Historical full-save/RNG/pixel checks compare with actual frozen builds.
Inherited golden or compiler metadata failures are reported separately without
repinning their historical expectations. The rollback boundary is `905b642`;
portable format-1/2 saves remain usable there, while format-3 saves require this
expansion.
