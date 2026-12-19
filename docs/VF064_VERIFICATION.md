# VF064 Frontier phase 1 verification

This qualifies Issue #2, Phase 1 of Issue #1: Frontier Defense Command only.
Current content is **20 factions / 178 stock designs**, including eight new
Frontier designs and four new physical weapon parts. The five remaining
factions await later reviewed phases.

## Source and environment

- Published baseline: `169e760e208667c52d5ed3dc73c4dce761238bb3`.
- Qualified application and tooling: `d7e4ba78eefbfef6650b1a46460f4265e3711cb8`
  on `perf/vf064-frontier-defense-command`.
- Linux cloud host, Python 3.12.14, Node 24.19.0, Chromium 154.0.8037.57, CPU simulation /
  Canvas rendering. Software flags are recorded in the raw browser reports.
- Frozen application, tooling, build, golden and workflow inputs: 197 paths.
  Final drift check: zero changed paths.
- Standalone generated from 34 modular inputs with builder `vf064-1`;
  output digest: `8733f2ba57d9692f6edacb0923fad6cdc7c4e3cf186cf6a8ae2af4f34fd5fd8d`.

## Required profiles

| Profile | Required checks | Historical audit | Duration |
| --- | ---: | --- | ---: |
| core | 45/45 passed | — | 36.8 s |
| smoke | 60/60 passed | — | 221.9 s |
| compatibility | 34/34 passed | Failed, pre-existing frozen audit | 645.8 s |
| release | 124/124 passed | Failed, pre-existing frozen audit | 2761.5 s |

Counts are runner steps; each step may contain multiple assertions, and profiles
reuse some steps.

Commands, run serially with `CHROME_BIN=/usr/bin/chromium`:

```sh
node tools/run_tests.mjs core
node tools/run_tests.mjs smoke
node tools/run_tests.mjs compatibility
node tools/run_tests.mjs release
```

The frozen historical golden audit is reported separately, exactly as in the
existing runner. It runs actual VF048 and retains its pre-existing mismatch;
its expected golden file was not rewritten. GPU-dependent assertion skips are
listed individually in the evidence (3 skipped assertions). Native GPU/display behavior remains
unqualified on this host.

## Frontier and preservation coverage

- Nine pure contracts prove original registry identity, eight connected and
  individually shaped physical assemblies, power/ammo/propulsion, four finite
  kinetic controllers, charge/burst timing and cancellation, strict mount
  validation, local doctrine and deferred idle contact work.
- All 19 prior faction identities, 170 blueprints, refitted blueprints, complete
  compiled volumes and component outputs compare exactly against published
  `169e760`. Historical 146/24 inventory counts and literal fingerprints remain
  intact; old inventory fixtures explicitly enumerate the prior catalogue.
- Four save contracts execute host and worker paths. Version mismatches,
  nonfinite/fractional timers and malformed phases reject before replacing the
  live world. Charged mounts, pending bursts and real stores round-trip.
- Frontier browser checks cover every native class on both sides; real damage,
  ammunition and recoil; directional shield absorption; torpedo interception,
  expiry and finite cost; actual anti-fighter flak; severed guns/engines; own
  tiny carrier fighters; nearby escort screens and manual/withdrawal priority;
  seeded Aegis/Machine/mirror battles; all eight edited ships; Fleet Studio
  trials; resource-status UI; and the published VF063 full 120-tick future.
- Both modular and generated standalone execute these Frontier checks.
  Full Canvas-pixel, HUD, ARIA, save and RNG comparison includes a Frontier
  fixture as well as the existing fleet/physical fixtures, with no crops or
  pixel tolerances. Paused rendering does not advance simulation or RNG.

Long-run release evidence: five growing-fleet fixtures (mixed, militia, capital, machine, veyra) each completed 3,600 authoritative ticks plus exact 120-tick portable-save continuation. The live RAF soak started with 2,000 ships, completed 900.15 real wall seconds (288.00 simulated seconds), and passed finite-world, exact-roster, real production/relief and save-continuation checks. The continuation's complete saved state and tactical minimap match; battle Canvas equality is recorded separately as `false` because existing archives omit some transient presentation state.

## Measured performance and limits

The Frontier performance tool requests 1,000 and 2,000 actual ships across
three systems, with autonomous movement and production/reinforcement settings
still enabled. Each size has three fresh measurements: 60 warmup ticks,
180 measured ticks and 30 measured Canvas renders. These short batch samples
are not a sustained live-frame-rate qualification. Initial counts, final live
counts, real shots, rounds, wrecks, per-stage timings and pool statistics are
retained; no actor, projectile, damage or production caps are introduced.

Final frozen-source measurements on AMD EPYC 9V74, five available logical CPUs,
35,743,784,960 bytes host memory, Chromium 154.0.8037.57:

| Initial ships | Tick ms, three runs | Render ms, three runs | Median tick ms |
| ---: | --- | --- | ---: |
| 1,000 | 24.82, 18.76, 19.85 | 9.97, 12.21, 10.03 | 19.85 |
| 2,000 | 41.97, 44.63, 43.26 | 14.34, 14.45, 14.60 | 43.26 |

The focused before/after experiment used the same fixture code, host and
settings. Median 2,000-ship tick time changed from 61.43 ms to 42.56 ms; the
1,000-ship median changed from 23.18 ms to 17.41 ms. Recovering Frontier mounts
now defer contact/muzzle work and rotating batteries reacquire when ready;
active charges and bursts still validate their live solution. This changes
new-mount tracking timing, so the raw new-faction shot counts differ slightly.
It is not a bit-identical comparison of new combat outcomes. The 19 existing
factions retain their tested behavior.

**Sustained 60 FPS during massive battles is not qualified.** The final
software-host timings and the growing-world soak are evidence of actual costs,
not a desktop hardware FPS promise. Balance is initial; broad matchup
win-rate equality and the remaining five factions are not claimed complete.

## Evidence and observed corrections

Raw qualification bundle: `tools/perf_evidence/vf064-release-qualification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

- Size: 50652474 bytes.
- SHA-256: `1fc5b4503c70eae12d4a26afda3206b645df9228ac44dbf9bf9572a18f3cd60b`.
- Includes final profile metadata, raw JSON reports/logs, source hashes,
  individual GPU skips, focused before/after measurements and initial failures.

Early runs exposed old inventory/armor-fixture assumptions, a missing legacy
rule guard in an extracted test context, a render-reference template drift,
and a two-frame caption check that raced HUD refresh. The original assertions
and historical fingerprint oracles were retained; Frontier has separate
physical coverage. The caption test now waits for the visible state within a
bounded deadline while retaining exact framing and manual-control assertions.
Final review also corrected the new arsenal panel's empty-magazine readiness.
An older interrupted qualification left an orphaned runner alongside the final
functional profiles and part of `armament-scale`. It was stopped before
`frontier-performance`, `scale-native-js`, `scale-vf056`, `scale-vf055`, the
sustained fixtures and the live soak. Those later steps ran after the extra
test workload ended; earlier functional checks still passed under that load.
The overlapping armament-scale timings do not establish clean throughput.
The interrupted older release metadata is retained separately.

## Review and rollback

See the [Frontier guide](FRONTIER_DEFENSE_COMMAND.md),
[roster preview](images/vf064-frontier-roster.png) and
[Shipyard preview](images/vf064-frontier-shipyard.png).

Revert the VF064 feature commits together and regenerate the standalone to
roll back. Back up new Frontier saves: older builds cannot resume unsupported
new components/rules. Older saves remain supported. This qualification was presented as a draft
for owner review; main, licensing and repository visibility were unchanged at
that point. The owner subsequently authorized merging Phase 1. The remaining
five factions are future implementation phases.

## Merge-readiness follow-up

GitHub's first Windows run failed the normal/reduced-motion art comparison.
The renderer also respects the operating system's media preference. Forcing
Chromium to request reduced motion reproduced that single failure locally;
both normal and reduced renders were correctly quiet. The fixture now records
the host preference and explicitly selects `no-preference` before comparing
the player's actual motion and flash options. All original state and pixel
assertions remain.

The corrected fighter cinematic gate passed **46/46** in both modular and
standalone builds on a forced-reduced-motion host. Frontier pure contracts
(**9**), host/worker save contracts (**4**) and both-build browser gates
(**30/30** each) passed again, serially. Workflow YAML parsed successfully.
GitHub CI now runs those Frontier checks against actual published VF063 and
retains their reports.

The application, standalone, golden and build inputs match the original
qualification. Follow-up tooling changes explicitly control the motion fixture,
register Frontier in CI, and use portable artifact paths; gameplay assertions
remain unchanged.
The full source-bound release results above still describe that application;
the follow-up has separate `tools/perf_evidence/vf064-merge-readiness.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The next Windows run passed Frontier and cinematic checks, then failed while
writing a screenshot to hard-coded `/tmp` (`D:\tmp` on that runner). Eight
browser tools now use `path.join(os.tmpdir(), ...)` for screenshots and default
reports. All eight parse; arsenal, workspace and thruster gates passed in
both builds (six serial suites). Application and generated-build bytes remain
unchanged. See `tools/perf_evidence/vf064-portable-ci.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The third Windows run exposed a detached-element race while Puppeteer scrolled
and clicked the trial timeline. Results intentionally replace their DOM every
500 ms. That interaction now uses a bounded locator which reacquires refreshed
elements; the original open, scroll and periodic-refresh assertions remain.
All **37/37** destruction checks passed in both builds, with no skips.
Application/build sources still match the release qualification. See
`tools/perf_evidence/vf064-timeline-ci.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
