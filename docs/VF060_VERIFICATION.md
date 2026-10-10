# VF-060 verification

The Fleet Studio and combat upgrade is implemented in the working tree on
`perf/vf059-review-hardening`, preserving the earlier VF-059 fixes.
Base: `7d2386123a6cacc7b1ee6e3ec15b7e760589e057` (VF-058 main).
The base commit alone does not identify this tested working-tree candidate.
See [the player guide](FLEET_STUDIO.md) for the implemented behavior.

## Source identity

The generated standalone has 28 ordered inputs: the HTML shell, five
stylesheets and 22 script modules. Its SHA-256 is
`7e9515997b05618b478ebdd42b839b3983e23906209a59dfa219fd7dae2e8544`.
`tools/build_monolith.py --check` verifies the generated file. The existing
steering WASM and fixed `1/60`-second simulation tick are unchanged.

The final application/tooling source map is
`_scratch/vf060/final-source-hashes.json` (683 files, including historical
fixtures); its fingerprint is
`41ea0dceaa54ae17ac591003f11f738e7f58827a203dd69da204956545918e60`.
The release runner separately records every runtime input, standalone,
test-manifest, golden and harness-lockfile hash in its `run.json`.
Evidence under `_scratch/` is ignored local output, not published fixtures.

## Qualification

The final release run completed on October 10, 2026, from 17:12:50.865 to
17:50:04.702 UTC. **All 91 required test steps passed.** The separate frozen
VF-048 golden audit reproduced its documented mismatch; the runner exited 0
with `required-gates-passed-with-historical-audit-failure`, not an all-passed
label. That audit runs the unchanged VF-048 archive against its old fixture,
not the upgraded candidate. Earlier interrupted diagnostic runs do not qualify
the final candidate.

Evidence:
`_scratch/vf059/test-runs/2026-10-10T17-12-50-864Z-84994/run.json`,
`_scratch/vf060/release-qualified.log` and
`_scratch/vf060/qualification-summary.json`.

The release profile ran 25 build/pure/tooling steps and 67 browser steps.
Actual execution was software CPU/Canvas. Three explicit capability skips
remain: alpha WebGPU compute and modular/standalone WebGPU damage rendering.
There was no compatible adapter. The pure Fleet Studio suite passed ten
contracts; the browser suite passed 27 checks in each build. The CI workflow
includes both new suites and matching old effects for historical scale checks;
its YAML parses successfully. Local validation does not claim a Windows CI run.

Current native-versus-JS and matching VF-056/VF-055 comparisons passed complete
ordered state and exact battlefield/minimap images at both 1,000 and 2,000
ships. All five 3,600-tick sustained scenarios passed: mixed, militia, capital,
Machine and Veyra. The host bridge retained exact reference input bytes.

The real animation-frame soak began with 2,000 ships across three systems,
with production and relief enabled. It completed **900.056 actual wall seconds**,
328.883 simulated seconds and 19,733 ticks. All 30 windows passed finite
physics, exact rosters and native-kernel checks. Eight relief waves ran.
It ended with 938 live ships, including 540 surviving newly produced ships,
and zero failures, skips or browser errors.

Immediate complete-state restoration and the following 120-tick continuation
matched exactly, including tactical minimap images. The continuation hash is
`ac45b2cd05c9bfbe05eaebb56e9abe56d7041bca41760a5f6a5ac75e0af7ee37`;
only the existing derived `_staticMark` field is excluded. Reset/load released
native steering storage to zero. Battlefield images differ after portable
continuation because transient presentation events/clocks are not serialized;
the unchanged soak test records this separately from its state/minimap gates.
Raw evidence: `battle-soak-vf_soak_output.json` in the final run directory.
Timing and heap snapshots measure evolving workloads, not a paired performance
comparison or proof of absence of a leak.

Every file in the 683-file final source map and every runtime hash captured
by the release runner was rechecked with **zero drift**. `git diff --check`
passes, and all 73 local links in the eleven changed Markdown files resolve.

## Focused contracts and observed behavior

The pure Fleet Studio suite checks empty independent identities, explicit
roster variants and launch assignments, schema/size/storage failures, retained
design history, bounded presentation events, mounted-drive output, independent
drive caches, bounded braking torque and read-only pose interpolation.

The browser suite runs against both modular and generated standalone builds.
It exercises actual custom weapons and physical damage, exact future
continuation with custom rosters and `flight-v2`, immutable deployed revisions,
portable faction restoration without a local library, actual assigned carrier
craft, no stock carrier fallback, real trial metrics, retry/return, and the
New faction → blank Shipyard → Save → roster revision workflow.
Inherited object properties cannot be selected as factions; malformed
embedded faction data rejects before replacing a running battle.

Trial retry retains complete gameplay state and RNG. Only the existing
session bookkeeping epochs advance: the player damage ledger, Biter registry
and each ship's ledger epoch. Returning from a trial restores the original
ordered actors, projectiles, damage and RNG without excluding these fields.
Destroyed trial vessels report zero hull, available power/thrust and weapons.

Pause transfers are tested through real UI controls: opening Shipyard from a
running battle keeps the background paused, returning to Studio and closing
resumes that battle, and returning from a live trial preserves a previously
paused battle. Checks wait for the browser's asynchronous dialog close event.
Desktop/mobile screenshots confirm **FRONT →** remains visible during
inspection and Fleet Studio has no horizontal overflow at 390 pixels.

An additional nine-check browser flow exercises the real scene Save, Export,
Import, Watch and Rematch controls. Imported scenes retain their embedded
faction revision after library edits without overwriting the library. All
three formations place ten requested ships with finite separated hulls.
There were no browser/console errors. Evidence:
`_scratch/vf060/scene-ui/report.json` and its actual `.vfscene` export.

The refreshed damage fixture is recorded in `_scratch/vf060/visual/`.
Its 16 samples over 240 fixed ticks match the pre-upgrade fight's timeline
exactly: two surviving ships, 11 live rounds, five wrecks and 249 impacts at
the final boundary. Six screenshots show the new combat cues and editor on
desktop/mobile. There were no browser or console errors. This demonstrates
presentation changes without changing that fixture's gameplay; it is not a
hardware performance measurement.

Sound was checked through the real browser Sound control in a firing scene.
At least one voice became active, paused playback drained to zero voices, and
the browser reported no errors. The bounded audio implementation allows up to
24 oscillator voices; that check does not claim a 24-voice stress test.
Evidence: `_scratch/vf060/audio-qa.json`.

The unsigned Linux desktop archive was rebuilt with the pinned Electron
toolchain. All 34 modular files and both host files match the source in the
unpacked package. The archive contains the same 34 modular files and identical
host ASAR; gzip integrity passes. Evidence:
`_scratch/vf060/desktop-package-parity.json`,
`_scratch/vf060/desktop-archive-parity.json` and
`_scratch/vf060/desktop-package.log`. These are packaging checks, not a
hardware desktop playtest or Windows/macOS qualification.

## Compatibility and limits

New presentation is versioned as `effects-v2`; refined movement as `flight-v2`.
Older saves keep their unmarked presentation and exact legacy arithmetic,
including the original acceleration division order. New scenes/trials select
refined movement; ordinary sector battles retain the existing movement unless
the option is selected. The actual thruster solver, mass, inertia, power and
surviving components determine the available force/torque.

The historical VF-055/VF-056 scale comparisons explicitly select the old
presentation, as they already select matching older arsenal/doctrine/damage
rules. They retain complete-state and exact battlefield/minimap assertions.
The current native-versus-JS comparison exercises the new presentation on
both sides. No additional gameplay fields or pixel assertions are excluded.

The 800-slot effects ring discards only decorative events. Far-camera exhaust
detail is suppressed below subpixel scales. These budgets neither cap actors
nor alter damage, projectiles, RNG or simulation progression. Portable battle
saves omit transient presentation events/clocks, retaining the existing
limitation on battlefield pixels immediately after continuation. Full-state
and tactical minimap continuity remain required gates.

Software CPU/Canvas qualification does not establish hardware WebGPU
performance or a supported real-time battle-size envelope. GPU capability
skips and the separate historical VF-048 golden audit must remain explicit
in the completed qualification result.
