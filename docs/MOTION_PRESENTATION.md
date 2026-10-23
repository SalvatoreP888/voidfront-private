# Presentation motion time base

Added 2026-10-23. Records how a rendered frame picks the instant it draws, which
object classes share that instant, and what was measured on real hardware while
this was being decided. Simulation rules are unchanged: authoritative `1/60` s
tick, deterministic RNG, and presentation never feeds back into simulation.

## The rule

A frame may show a position interpolated between the last two committed ticks.
It may never show a position beyond the newest committed tick.

`LARGE_BATTLE_GATES.md` forbids using stale-state simulation to smooth the UI.
This is the presentation-side counterpart: smoothing comes from drawing
*between* recorded ticks, never from advancing, freezing or replaying the
simulation for cosmetic reasons, and never from inventing a future position.

## Where the rendered instant comes from

The frame loop (`modular/js/03-main.js`) spends `accum` on whole ticks and then
calls `render(paused?1:Math.min(1,accum/DT))`. After a tick, `x/y` is the state
at `sim` and `px/py` is the state at `sim - DT`, so a fraction `f` draws the
scene at `sim - DT*(1 - f)`.

That is up to one tick (16.7 ms) behind wall time. Removing the delay needs the
state at `sim + accum`, which does not exist yet, so it would be extrapolation,
excluded by the rule above. At roughly one tick per presented frame `f` stays
near zero, so each presented frame advances exactly one tick: the offset is a
constant delay, not judder. An earlier plan item claimed this interpolation
"renders stale state" and proposed dropping it; that was wrong, and the item was
dropped. `docs/LARGE_BATTLE_GATES.md` non-goals also rule out the alternative
of retiming the simulation.

`renderFraction` is deliberately coupled to `combatPresentation`, and it gates
paths that can only paint committed ticks: the `pose.x===s.x` early-out in
`shipArt` (`03-main.js:1414`) and the resident ordnance fast path, which
requires `renderFraction>=1`. Decoupling motion from the effects toggle would
cost those paths their fast case, so the coupling stays. It is a measured
performance trade, not an oversight.

## Which time base each class uses

| class | previous-tick data | rendered position |
| --- | --- | --- |
| ships | `px/py`, `omega` | `Visual.pose(s, renderFraction, DT)` in `js/21-combat-presentation.js` |
| wrecks (hull fragments) | `px/py` recorded in `step()`, spin `w` | lerp `px -> x`; angle back-stepped by `w * lag` |
| debris chips | velocity and spin constant within a tick | position and angle back-stepped by `lag` |
| particles (sparks, markers, glows) | velocity constant within a tick | back-stepped by `lag` |
| ordnance (rounds, beams, special projectiles) | `px/py` exists | committed tick, on purpose (below) |
| hit and contact effects | fixed world point of impact | committed tick, on purpose |
| camera shake | phase from `sim` | suppressed while paused; decay frozen while paused |

`lag` is `(1 - f) * DT`, from `motionLag`, with `motionFraction` clamping a
non-interpolating frame to `1`. Wrecks, chips and particles are advanced inside
`step()`, so painting them at their tick positions left every spark and fragment
up to a full tick ahead of the hull it came from: a fighter crossing the screen
moves about 6.7 px per tick, so its exhaust, debris and hot glow trailed the
painted hull by a visible margin.

Chips and particles integrate `x += vx * DT` with velocity untouched inside a
tick, so back-stepping by `lag` reproduces the same rendered instant exactly;
nothing is invented. Wrecks lerp the previous position their own tick already
recorded and back-step their angle the way `Visual.pose` back-steps `omega`.
`motionPoseX/motionPoseY` fall back to the committed position when a body has no
finite `px/py` or moved more than `MOTION_JUMP` (600) in one tick, so a
teleported or re-seeded body cannot smear across the frame.

Ordnance keeps a time base of its own. Each projectile kind is painted by a
different helper (`drawSaucerRound`, `drawBiter`, `drawRamDrone`, `drawSeeker`,
`drawEscalationRound`, `drawAncientProjectile`, plus `residentRoundQuads`), all
reading `p.x/p.y`. Interpolating some of them would draw one salvo at two
instants, which is worse than a uniform one-tick offset, and it would also cost
the resident rounds fast path its `renderFraction>=1` precondition. A round that
is one tick ahead of nothing in particular is not an observable defect; a shell
drawn ahead of the hull that just fired it is.

## Camera shake

Shake phase came from `performance.now()`, so a paused battle kept wobbling and
two captures of the same saved battle could not agree on a frame. The decay
(`shake*=Math.exp(-dt*8)`) also ran while paused.

Phase is now `sim*41` and `sim*37+1`, the same frequency at real-time speed.
The offset is not applied while paused, and the decay is gated on `!paused`, so
pausing holds a pending shake instead of silently consuming it. This matches the
rule already written into `js/16-damage-presentation.js:83`: "cue cools with
simulation time, so pausing also freezes damage animation".

## Changes made 2026-10-23

- `modular/js/03-main.js`: added `MOTION_JUMP`, `motionFraction`, `motionLag`,
  `motionPoseX`, `motionPoseY` above `drawWrecks`; wrecks, chips and particles
  now draw at the same rendered instant as hulls; camera shake phase moved to
  `sim` and both shake offset and decay disabled while paused.
- `tools/regress_warp_cinematics.cjs`: the `updatedCamera` slice runs in a `vm`
  sandbox that enumerates the globals it uses, so `paused:false` was added to
  that box, and a check now asserts a running battle cools shake while a paused
  one does not.
- `Voidfront_Ancients_Ascendant.html` and `tools/build_manifest.json`
  regenerated (`python tools/build_monolith.py`, then `--manifest`).

Verification: `node --check modular/js/03-main.js` clean; `node tools/run_tests.mjs
core` passes; the pinned optimized/reference block contract in
`tools/performance_reference.mjs` still matches every block, and `shipArt` was
not edited.

Browser profile, measured rather than assumed. Clean `HEAD` (`8463d41`) in a
separate worktree scores 88 steps, 84 passed, 4 failed: `fighter_cinematics`,
`sci-fi-fleets`, `sci-fi-counterplay` and `open-space`. This tree scores the same
88 steps with 86 passed and 2 failed, so this change fixes the two
manifest-parity suites and breaks nothing:

- `sci-fi-fleets` and `sci-fi-counterplay` failed at `HEAD` because
  `tools/build_manifest.json` declared stale hashes for `01-compute.js`,
  `02-renderer.js`, `03-main.js` and the monolith. `HEAD`'s monolith itself is
  fresh (`build_monolith.py --check` passes there); only the manifest had drifted
  from its own sources. Regenerating it repairs both.
- `open-space` crashes with `Cannot read properties of undefined (reading
  'godCast')` because `tools/regress_open_space.mjs:83` and
  `tools/regress_battle_pacing.mjs:58` still call `vf().__origins`, the debug
  namespace commit `648ad6e` (VF-069) deleted from `modular/js/03-main.js`. The
  test needs a replacement handle; nothing in this change touches it.
- `fighter_cinematics` fails two capture-stability checks. The recorded digests
  are byte-identical at `HEAD` and here (`85d3f1f2...`, `8a0e46b3...`), which is
  expected: `__fc.pixels()` calls `t.render()` with no argument, so
  `render(fraction=1)` sets `renderFraction=1`, `motionFraction()` returns 1,
  `lag` is 0, and every helper in this change returns the committed position.
  The instability is pre-existing and elsewhere; it is not caused by, and not
  fixed by, this change.

## Hardware qualification context

All earlier animation discussion assumed the existing performance evidence was
software-rendered. That assumption was stale: `VF069_RESIDENT_VERIFICATION.md`
(2026-10-20) already measured `amd/rdna-3` non-fallback hardware, and the
README/status claims of "no hardware-GPU numbers" were wrong. The table below is
new hardware evidence for the question the animation work actually needed: where
the live game stops keeping real-time, and how much of a frame presentation owns.

Method: `node tools/benchmark_hardware.mjs` with `VF_HARDWARE=1` (SwiftShader
flags dropped), Chrome 155.0.8059.85 `headless=new`, viewport 1440x1000,
`adapter amd/rdna-3 fallback=false`, AMD RYZEN AI MAX+ 395 w/ Radeon 8060S,
Windows 11 (10.0.26100), speed 1, 30 s per sample, mixed battle across three
systems with production, reinforcement and debris enabled.
Source under test `modular/js/03-main.js` sha256
`2dea01659032e37b7efc3ca9a18e66d139b94128b9769bb24e797211f5d213da` (commit
`8463d41`, i.e. before the change recorded above), harness sha256 `e6eb9214`.

| requested ships | live ship/round/wreck records | sim rate over 30 s | fps | ticks/s | tick ms p50/p95 | `renderScene` ms p50/p95 | render share |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 100 | 1,597 | 0.999 | 57.9 | 59.9 | 10.8 / 14.2 | 3.4 / 7.1 | 17% |
| 150 | 2,315 | 0.928 | 49.5 | 55.7 | 14.5 / 19.0 | 3.8 / 6.4 | 17% |
| 250 | 2,465 | 0.844 | 47.6 | 50.6 | 16.3 / 21.4 | 4.4 / 8.2 | 19% |
| 500 | 3,008 | 0.621 | 36.0 | 37.3 | 23.4 / 30.3 | 4.8 / 7.8 | 17% |
| 1,000 | 3,823 | 0.435 | 26.0 | 26.1 | 34.3 / 46.4 | 6.0 / 9.5 | 14% |

At 1,000 requested ships the tick mean splits as movement 11.5 ms,
`updateRounds` 5.9 ms, arsenals 4.6 ms, shipContacts 1.9 ms, `updateWrecks`
0.5 ms.

Reading:

- Real-time (sim rate about 1.0, 60 ticks/s, `fps` equal to ticks/s) holds at
  100 requested ships and is already lost by 150. This is the live game with
  presentation enabled, not a simulation-only slice, so it is a stricter number
  than the resident-path ticks in `VF069_RESIDENT_VERIFICATION.md`.
- Ticks/s tracks fps: one tick per presented frame. So `renderFraction` sits
  near zero in the healthy regime, exactly as described above, and sub-tick
  interpolation only earns its keep when frames arrive faster than ticks
  (high-refresh displays) or when a frame gets no tick at all.
- `renderScene` is 14-19% of frame time and grows slowly with actor count,
  because ships are painted on Canvas rather than instanced. The frame budget
  goes to the tick, not to drawing.
- Evidence: `tools/perf_evidence/motion-20261023-hardware-crossover.json`
  (100/150/500/1,000) and `tools/perf_evidence/motion-20261023-hardware-smoke.json`
  (250). Both record adapter, browser, host, and source hashes.

## Open items

- Ship GPU instancing is dormant for fidelity reasons, not oversight.
  `uploadResidentShips()` exists, but `drawShipsResident()` deliberately runs the
  Canvas `shipArt` path verbatim, because instanced quads cannot express voxel
  hulls, turrets, damage states and shield art. Making the largest single
  presentation cost instanced is a hull-art project, not a switch.
- Motion policy is still derived from `accum` and gated by `combatPresentation`.
  A dedicated motion setting would let effects-off keep the same smoothness, but
  it has to first pay back the `shipArt` early-out and the resident ordnance
  precondition described above.
- Ordnance and hit effects stay on the committed tick. If ordnance ever needs a
  sub-tick pose, `residentRoundQuads` re-packs per frame and has `px/py`
  available, so the resident path could carry it without losing the fast case.
- Hardware evidence is one machine class (`amd/rdna-3`, this box). Release-wide
  60 FPS claims remain unqualified, and `VF_REQUIRE_GPU=1` still proves only
  requested GPU coverage, never hardware performance.
