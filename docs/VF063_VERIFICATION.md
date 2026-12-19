# VF-063 fighter and sandbox spectacle verification

New V3 fighters use 55% of their previous physical dimensions. Their reactor
failures damage their own core cells without applying reactor pressure or an
impulse to nearby ships. Small death bursts, fracture cues and wreck outlines
follow the actual hull size. Capital and bomber reactor failures retain their
existing blast behavior. See the [player guide](SANDBOX_SPECTACLE.md).

Agile fighters commit to firing passes and moving breakaways. System transfers
gain staged departure/arrival art and fleet framing while retaining their actual
travel rules and the player's chosen simulation speed.

## Source identity

Published reference: `486f70c436717fd2b3e0b88ae93a1f6dcc5f4b11`.
The candidate is a working-tree update on `perf/vf059-review-hardening`; its
parent commit alone does not identify the tested source.

The standalone is generated from the same 33 ordered inputs as the modular
build. SHA-256: `633778869b2e1544bee7da8afafcdf5c5e154cc56e740db00b12a4a85bbbdbf1`.
The source freeze records every input, the output, build manifest, test manifest
and functional workflow. Fixed `1/60`-second ticks and steering WASM are retained.

## Focused qualification

Both actual builds passed **46 checks each, zero failures and zero skips**.
The tests fetch and execute the published VF-061 reference, compare all legal
stock fighter/bomber classes and exercise real weapons, damage and transfers.

- All 19 stock factions retain their legal class inventory. Hull cells, bounds,
  mounts, center of mass, mass and inertia use coherent fighter scaling; bomber
  geometry and existing part/weapon budgets remain intact.
- Real initialized projectiles conserve launch momentum. Repeated firing passes
  and breakaways carry speed, obey manual orders and preserve carrier-loss
  regroup priorities.
- Full saves match immediately after load and after another 120 fixed ticks,
  including active passes, breaks, warning fuses, detached cores and transfers.
  Actual published saves keep their old fighter rules and exact future. Invalid
  or disagreeing rule markers and incomplete maneuver anchors reject atomically.
- A physical reactor hit kills the affected fighter through actual core loss.
  Twelve nearby fighters inside the former blast radius receive no reactor
  pressure at commit and develop no secondary reactor fuse or death afterward.
  Ordinary subsequent debris collisions remain physical. Detached fighter cores
  follow the local rule; real capital and published fighter controls retain
  damaging collateral blasts.
- Intact ammunition transfers into actual fragments with its total reserve
  preserved and no magazine warning or burst caused by the local failure.
- Actual rotating fighter destruction conserves surviving cell count, mass,
  linear/angular momentum and rigid-motion energy, including portable replay.
  The old minimum fragment mass would have changed a 0.2178-mass fighter into
  three fragments totaling 0.24; compact-only physical floors remove that error.
- Real fleets traverse charging, cruise, emergence and arrival. Render calls
  preserve the full saved world and RNG, follow framing fits the transferring
  fleet, manual camera controls retain precedence, and reduced effects produce
  stable quieter art.

The expected checkpoints and inputs to the loader are independently cloned to
prevent the loader's active chronicle from mutating a test's expected object.
Only the existing derived `_staticMark` is excluded from canonical save hashes.
Screenshot review also caught and corrected oversized default fracture markers
and guidance rings on compact fighter wrecks.

The initial full release exposed an angled lightning contact outside a compact
hull: the swept ray center included contact padding, although the contact
already identified the actual material cell. Compact exotic hull hits now apply
damage at that cell center. Shield, capital and archived hit handling retain
their existing coordinates. The complete faction-weapon suite passes.

Review of the attack-pass gate also found that navigation overwrote committed
phases for explicit attack orders. Compact tactical attack orders now preserve
their actual maneuver until combat ends it. The focused browser gate observes
unchanged anchors, bearings and deadlines across real movement ticks. The
warship observer measures close approaches and actual outward/return legs,
retaining its minimum of three physical passes and its existing fire, speed,
path and no-hover requirements; archived flight comparisons keep their original
observer and literal oracles.

## Release and performance qualification

The 120-step full release completed with **118 required steps passing**, one
required fixture failure and the existing historical VF-048 audit failure.
The runner's original **failed result and exit code 1 are preserved** in
`tools/perf_evidence/vf063-release-qualification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
The required failure used the old large-fighter clearance for compact fighters.
Its corrected setup uses one 145-unit clearance for both compact doctrines,
preserves the published 235-unit heavy and 130-unit classic literals, and keeps
the same assertion that Militia breaks early while the Hive maintains pressure.
The corrected test passed against both the unchanged final candidate and the
actual published reference, with no failures, skips or browser errors. This
qualifies all **119 required steps across the full run and corrected rerun**;
it is not represented as a clean 120-step full run.

All 37 application/manifest/workflow paths remained frozen. Of the 199 frozen
application, tooling and workflow paths, the only later change was that fixture.
The durable evidence records both tool hashes, both served source hashes and
the exact rerun commands. The historical literal oracle and immutable published
VF-061 qualification artifact are unchanged. Three adapter-dependent assertions
were skipped: the requested WebGPU compute path and the modular/standalone
WebGPU damage-rendering paths. This cloud browser has no compatible adapter.

The real-wall-clock soak passed **900.1355 seconds in 30 windows**, starting with
2,000 ships and allowing normal combat, production and relief waves. It advanced
289.15 simulation seconds, stayed finite with no roster or browser errors, and
matched the complete saved state after load and after another 120 ticks.
The separate modular sustained gate passed all five mixed, Militia, capital,
Machine and Veyra cases at **3,600 fixed ticks plus 120 continuation ticks** each,
with exact resumed futures and native steering storage released on reset/load.
Both builds also passed their focused 46-check suite and the applicable full
release browser gates. A separate five-case standalone sustained run is not
claimed.

The final-source focused profiler passed **120 checks across 24 samples**, with
zero failures, skips or browser errors. Evidence is recorded in
`tools/perf_evidence/vf063-fighter-performance.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
Each scale fixture retained all 2,000 actors (1,940 fighters, 36 escorts and 24
bombers). The warp fixture retained 128 real ships: 64 charging and 64 emerging,
all phase endpoints visible. Effect-on/off comparisons use the same full
checkpoint and preserve its RNG and complete future after 120 fixed ticks.

Software Chromium 154 on the cloud AMD EPYC 9V74 host, CPU simulation and Canvas,
1280×800/DPR 1, produced these medians over three trials:

| Diagnostic workload | Tick | Overview / warp render | Close fighter render |
| --- | ---: | ---: | ---: |
| Current rules, original-scale 2,000 | 28.97 ms | 8.08 ms | 2.05 ms |
| Current rules, compact 2,000 | 28.05 ms | 7.93 ms | 2.84 ms |
| Compact, added decoration disabled | — | — | 2.08 ms |
| 128 simultaneous visible warps | 0.46 ms | 15.39 ms | — |
| Same warp save, added decoration disabled | — | 9.19 ms | — |
| Current replay of actual published markerless save | 30.70 ms | 8.78 ms | — |
| Actual published VF-061 replay of that save | 30.97 ms | 8.18 ms | — |

Scale rows use different gameplay rules and are not an optimization A/B result.
Close views use legal zoom 1,000 and actual powered nozzles: 34 visible compact
nozzles, with distinct effect-on/off pixels. Overview uses zoom 12 and keeps all
2,000 actors. The deliberately dense warp scene adds about 6.20 ms of render work.
Tick and paused-render timings are separate diagnostics, not a complete-frame
budget. No actors, fixed steps or requested simulation speed are capped.

The final short live compact battle recorded **19.45 RAF Hz**, p50/p95/p99
intervals of **50.0/66.7/66.7 ms**, and 42 authoritative ticks (0.700 simulation
seconds) over 2.108 wall seconds: **0.332× achieved at requested 1×**. These are
software callback measurements, not presented frames on a physical display.
The massive-battle **60 FPS goal remains unmet**, and native GPU/display hardware
is unqualified. Earlier samples varied: the prior observed 7.8% markerless tick
overhead did not repeat in this final-source run; the small overlapping ranges
do not establish a stable gain or absence of overhead. The separate
[VF-062 plan](VF062_PERFORMANCE_PLAN.md) remains the next optimization work.

Two initial profiler diagnostics were corrected without changing the app:
canonical comparison excludes only the established derived `_staticMark` stamp,
and close-zoom coverage restores its priming observer before timing. The raw
report records both rules and every actor/phase/render bound. Source locks were
rechecked after the final run.

The requested whole-wiki Cosmoteer research remains blocked by the active cloud
network policy; no wiki pages have been read. Its domain has been added to the
saved environment draft, which does not change the running network policy.
