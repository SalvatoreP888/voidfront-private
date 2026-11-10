# Voidfront — Clean Combat

The 2026-11-10 update refines actual firing, projectile travel, recoil, beam
presentation and progressive damage. Launch a fresh battle to use the update.
The portable game remains `Voidfront_Ancients_Ascendant.html`.

## Firing and presentation

`50-weapon-feel.js` is the shared contract for weapon family timing, recoil,
barrel exits, hull endurance and finite magazine capacity. Generic rapid
batteries emit short paid bursts. Native heavy batteries stagger their barrels
over at most 200 ms; new missile salvos finish their sequence within eight
fixed ticks. Rail mounts prepare for four ticks before their discharge.
Shotguns keep simultaneous pellets. Point defense and the existing Frontier,
exotic, Ancient and expansion charge/burst controllers keep their controllers.

Cooldown begins at cycle start. Each actual emission spends its own ammunition
and share of the cycle's energy and applies real launch-relative recoil.
Losing a target, power, physical mount or access to ammunition cancels the
remaining emissions. The normal cooldown remains and unspent resources remain
in their stores. Projectile speeds, ranges, per-round damage and completed
cycle costs retain their prior values.

The presentation clock samples the committed fixed step. Projectile histories
include swept contact points, so a ricochet follows both legs. Brief terminal
traces let a consumed projectile approach its contact before disappearing.
Turret angles interpolate across angle wrapping; recoil has a quick kick and
slower return. Rapid shots blend recoil impulses without snapping the barrel
forward. The rendered muzzle, flash and first projectile sample share the same
interpolated mount geometry. Beam cores have stable endpoints and smooth visual fades.
The fixed simulation remains 60 Hz.

Kinetic tracers have narrow heads, missiles have visible bodies and tapered
exhaust, and energy discs, plasma and crystal retain their materials. Hit art
uses restrained contact light and spall. Scorch and cooling breach rims follow
actual damage. Failed equipment stays dark; decorative damage does not create
fires or resource leaks. Small debris renders as rotating material slivers
with its original physical motion and lifetime. Damaged interior and exterior
rasters reuse their canvases and repaint affected regions. Repair restores the
real hull and clears its damage presentation.

The existing 96-sprite, 1,000-effect and 24-audio-source budgets remain.
Presentation budgets do not remove physical ships, contacts or projectiles.
Reduced flash and motion preferences continue to apply.

## Endurance measurement

New frigate-and-larger hulls have **1.5× hull endurance** and physical magazines
hold **720 rounds instead of 480**. Fighters and bombers keep their previous
endurance and magazine capacity. Shields, reactor generation, local energy
capacity and projectile yields retain their values. Ammo cookoffs still use
the actual finite ammunition remaining in the magazine.

The frozen reference is merged commit `0e22aa847a38ed4ccca22cbe9963f7033fdfe2f2`.
Stock Aegis–Machine destroyer pairs and Aegis–Veyra cruiser pairs use seeds
54054, 79321 and 1048576 in an empty arena, with mutual attack orders and no
production or reinforcement. All shots and contacts use the real engine.

The multiplier grid is 1.5–3.0 in increments of 0.1. The selected 1.5 setting
gives first-loss times of **63, 42 and 46 seconds**, against **31 seconds** in
each of the three finishing reference duels: a **1.484× median ratio**. The
reference cruiser cases stop firing without a loss, so their first-loss ratios
are undefined. The selected setting adds no stalemate to the finishing cases;
the three existing cruiser stalemates remain. The 48% result is a calibration
result for the finishing pairs, not a promise for every matchup.

The complete measurements, censoring and rejected multipliers are in
[CLEAN_COMBAT_CALIBRATION.json](evidence/CLEAN_COMBAT_CALIBRATION.json).
`tools/calibrate_clean_combat.mjs` reproduces the duels. Set `VF_BASE_URL` to
the desired build, `VF_CALIBRATION_OUT` to an output file, and optionally
`VF_HULL_SCALES=1.5,1.6,...,3.0`. The multiplier override is browser-test-only
source interception; it is never saved as a supported rule variation.

## Save compatibility and verification

New battles use **rules format 2**, `weapon-feel-v1`, `progressive-hull-v1` and
`effects-v3`. **Save schema 3 remains unchanged.** Pending cycles are ordinary
JSON on their owning mounts. Import validates installed weapons, exact
schedules, cycle payment, target identity and physical magazine capacities
against the incoming rules before committing the battle. Prior readers reject
rules format 2. Rules format 1 archives keep the original simulation,
endurance, supply and presentation behavior.

`regress_weapon_feel.cjs` checks the timing/geometry contracts and piecewise
projectile/contact interpolation. `regress_clean_combat.mjs` exercises actual
paid bursts, exact full-save/RNG continuation, interruption, malformed imports,
read-only rendering and budgets. `regress_clean_archives.mjs` compares complete
schema 2/3 continuations with the actual merged predecessor. Existing regression
assertions and historical golden expectations remain in place.

`profile_clean_combat.mjs` compares the old and new renderers on identical
saved, paid combat states with 1,024 and 2,048 ships. Its paused preview switch
changes presentation only; it does not enable new combat rules in an archive.
All cloud measurements use CPU/Canvas software rendering. They do not establish
a hardware frame-rate claim. See the delivered verification JSON for measured
timings, completed gates and any pre-existing check failures.

## Software render measurements

These are warm render-call milliseconds on the cloud Chromium CPU/Canvas
backend, at 1440×900. Both renderers load the same saved physical combat and
receive the same 240 real hit effects. The protocol warms Canvas readback and
32 frames, then alternates three paired trials of 40 frames each. All 120
samples per renderer are retained. The gate is candidate p95 ≤ 1.10× baseline.

| Physical ships | Baseline p95 | Clean Combat p95 | Ratio | Gate |
| --- | ---: | ---: | ---: | --- |
| 1,024 | 68.0 ms | 56.1 ms | 0.825 | Pass |
| 2,048 | 139.0 ms | 131.0 ms | 0.942 | Pass |

The paired checkpoints contain actual paid projectiles and every ship has
fired. Full saves and RNG remain unchanged by rendering. These timings cover
the renderer; they do not include simulation cost and do not establish a
real-time frame rate. Final muzzle alignment and recoil blending were verified
separately at close view after this overview benchmark.

Separate 300-tick runs of the new combat rules exercised 1,024 and 2,048 ships.
All ships fired; peak paid projectiles were 3,030 and 5,673 respectively. Both
runs kept finite physics, zero projectile accounting drift, zero roster
mismatches and no browser errors. At 2,048 ships, the software step plus HUD
p95 was 384 ms; large fleets remain CPU intensive on this cloud machine.

## Delivery and limits

The before/after movies use the same seed and authored stock-fleet deployment.
They capture one actual fixed simulation tick per encoded frame offline, at
60 frames per second. Their encoding rate is not an interactive performance
measurement. Combat trajectories differ because the new firing and endurance
rules are intentional changes.

Core checks, actual combat and portable saves, archived full-state/pixel
comparisons, cinematic/input/observatory/living-fleet journeys and strict
optimization render parity accompany the update. The existing Rust embedded
steering-kernel freshness check remains blocked by a pre-existing custom name
metadata mismatch; executable sections are unchanged. Historical golden files
were not repinned. Hardware WebGPU performance and every possible custom fleet
or specialist combination have not been qualified by these software runs.

Rollback is a normal Git revert of the Clean Combat feature commit, followed
by regenerating the standalone file. Keep rules format 2 saves with this or a
newer reader; older readers deliberately reject those new rules. Archived
rules format 1 battles continue to use their original policies in this build.
