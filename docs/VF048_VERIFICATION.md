# VF-048 verification

VF-048 adds the requested connected component ships and custom editor as an
opt-in V2 fleet rule. VF-047's fighter damage correction is a separate commit,
`7a719fd7f088e8a9f251fe6ae175027b4d7a7644`. Ordinary-V2 comparisons serve that
commit independently; it is not a reference generated from the candidate.
The accepted V1 and frozen VF-045 geometric oracles remain unchanged.

The final candidate is identified by all source hashes in
[`build_manifest.json`](../tools/build_manifest.json) and
`tools/perf_evidence/vf048-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
No shader, performance kernel, external engine or runtime dependency is
replaced. The original historical golden is untouched; the already documented
accepted classic fingerprint is
`bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5`.

## Functional and physical checks

- Pure compiler checks: 836 assertions, including all 138 legal faction/class
  presets, occupancy/connectivity, rotated footprints, canonical identities,
  support output, component weights and malformed inputs.
- The visible editor is exercised in modular and single-file distributions:
  keyboard controls, mirrored edits, whole-edit undo/redo, inspect drag pan,
  safe resize, browser-local save, real file import/export, either-side
  deployment, new fleet setup, and a 390×844 mobile viewport.
- Every custom preset is independently placed on both sides against a real
  target and runs 120 combat ticks. Five custom weapon families physically
  damage targets. Cutting real engines, shields, sensors, ammo, reactor, warp,
  workshops and mounted weapons changes actual output. Stock batteries bind
  to physical parts. Ancient shields cannot bypass a destroyed generator.
- A severed assembly produces physical fragments; an analytic unequal-mass
  two-block body checks mass, center and inertia. The fragment mass reference
  is retained even when a small piece breaks again.
- Different custom hulls of the same class retain separate canonical template
  keys. Custom/native mixed fleets and per-part damage survive portable save
  restoration. After switching through a V1 battle, the loaded save continues
  for 120 ticks to the identical complete graph. Malformed saved component
  state rejects before mutating the current battle.
- The existing 679 physical-impact assertions run against component hulls;
  their heavy-hit and light-hit contracts are unchanged. All native faction
  kits run in the existing all-faction harness against the new geometry.
- Four 3,600-tick production/reinforcement cases cover mixed, Militia, capital
  and Machine fleets, three systems and complete portable continuation.
  Mixed and Machine are repeated on the final fast-path source. Machine's
  stock capital presets use armor rather than an inert shield module.

All browser suites run sequentially, using the existing Puppeteer harness,
software Chromium, CPU simulation and Canvas. Before the final optional-path
isolation, the full 34-suite release sequence passed with zero failures. Its
one Alpha suite skip is the existing unavailable hardware-GPU device gate.
The final focused sequence repeats the changed hot paths and editor behavior:
all fourteen suites pass with zero failed or skipped checks. The linked
source-hashed report records each exit status. The earlier complete
sequence and the Machine armor follow-up retain their source hashes and result
summaries in
`tools/perf_evidence/vf048-preflight-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
and `tools/perf_evidence/vf048-armor-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

## Visual review

The generated UI concept and final 1440×900 desktop, 390×844 mobile and tactical
battle screenshots were inspected with `view_image`. The existing Puppeteer
harness provided browser QA. Both distributions pass all 48 editor/physical
checks, and the final manual browser flow reports no page/console errors.

| Element | Final comparison with the concept |
| --- | --- |
| Palette and hierarchy | Navy panels, blue-gray borders, lavender active/primary buttons, green flight checks |
| Desktop layout | Brand/title and identity rows; parts/grid/inspector columns; separate status/file/deployment controls |
| Editing controls | Paint/erase/inspect, rotation, mirror, undo/redo, numbered grid and zoom; drag pan adds touch access |
| Physical part glyphs | Original plated armor, cross-braced frame, corridor channels, colored systems and turret marks, with faction palettes |
| Inspector and feedback | Four actual flight checks, connected status, real catalog stats, both-side count/deploy and file feedback |
| Real design data | Intentional 44-part connected Ward design; actual 240 HP/block and mass 0.65 replace illustrative concept values |
| Phone layout | Category/palette rows, compact toolbar and Details toggle; no horizontal overflow, 324.67px canvas and visible deploy footer |
| Live fleet | Tactical image shows Aegis/Machine assemblies, real weapon fire, Aegis directional shields and shieldless stock Machine hulls |

The final QA independently exercises save, mirrored paint/undo, deployment,
component fleet setup and all-preset validation. Its screenshot hashes and
observed metrics are retained in
`tools/perf_evidence/vf048-visual-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
No high-priority visual issue remains open from the review.

## Compatibility and scale

Ordinary V1/V2 comparisons check the complete portable graph, actual painted
battle pixels and minimap pixels against independently served accepted code.
The large-battle fixture starts with 1,000/2,000/5,000 ships; rosters, finite
combat and real native calls are checked. Both sides still use their existing
500/1,000 fighter production governors. The host bridge checks every input
byte for V1/V2 at 1,000/2,000 ships and verifies preparation preserves the
complete reference state. WebAssembly-disabled V2 retains the full ordered
JavaScript path. Native arithmetic and geometric/kernel oracles remain exact.

Component geometry intentionally changes combat outcomes when selected. Its
native-versus-JavaScript comparison uses the same final build, seed 79321,
CPU/Canvas, 1280×800 DPR 1, 180 battle warmup ticks, 180 measured ticks and
60 render frames. Every complete graph and paired painted surface must match.
Three alternating samples at each scale retain timing distributions, actual
kernel/fallback counts and source hashes in the raw report. These comparisons
measure the retained native kernel on the new fleet; they are not a claim that
new geometry costs less than the previous geometry.

| Initial ships | Ordered JS sim/tick | Native sim/tick | Less simulation time | JS render/frame | Native render/frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 16.70 ms | 13.43 ms | 19.6% | 10.38 ms | 11.17 ms |
| 2,000 | 34.26 ms | 27.10 ms | 20.9% | 13.05 ms | 13.55 ms |
| 5,000 | 81.85 ms | 63.62 ms | 22.3% | 19.61 ms | 20.74 ms |

These are three-sample medians, not device FPS. Render medians are higher in
the native runs. Individual render ranges overlap at 2,000 and 5,000 ships;
at 1,000 they are 10.10–10.55 versus 10.68–11.56 ms/frame. No rendering
improvement is claimed. All eighteen complete-state samples and nine paired battle/minimap
checks pass. At 5,000 ships the final graph is
`71cfc10b285cc9e084a581aa676d4d6efcb5c1e8a0344b4f8ebb9c2b4176fa4c`.
`tools/perf_evidence/vf048-component-scale-certified.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The 5,000-ship native samples each execute 594,843 compiled calls with zero
phase invalidations, plus 835 legitimate small-neighborhood JS calls. Their
numeric kernel allocation is 1,179,648 bytes. The comparison path executes
595,678 full JS calls with WebAssembly explicitly unavailable. Neither method
omits actors, neighbors or impacts.

Long production battles naturally invalidate packed phases when live spatial
membership changes, and sparse later fleets use the full JS neighborhood
loop. Their raw counters document these correct fallbacks. Both final mixed
and Machine portable continuations match exactly; reset/load return packed
kernel memory to zero. `tools/perf_evidence/vf048-component-sustained-certified.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The final ordinary-V2 5,000-ship comparison used three alternating pairs:

| Path | Simulation ms/tick, median (range) | Render ms/frame, median (range) |
| --- | ---: | ---: |
| Independent VF-047 | 55.29 (53.12–56.25) | 15.54 (15.29–16.28) |
| VF-048, component mode off | 54.03 (53.45–59.72) | 14.86 (14.74–15.99) |

All complete states and paired surfaces match. Timing ranges overlap and one
candidate sample is slower, so the small median difference is not a claimed
speedup. The original optional-field overhead was reduced without changing
the old battle result. `tools/perf_evidence/vf048-legacy-boolean-repeat.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

A single final WebAssembly-disabled 1,000-ship sample measured 8.2% more
simulation time. Three fresh alternating pairs did not reproduce that result:
VF-047 measured 17.09 ms/tick (16.16–17.75), VF-048 16.90 (16.75–17.81).
Every state and paired surface still matches. The overlapping distributions
do not support a fallback speedup or a consistent fallback slowdown.
`tools/perf_evidence/vf048-legacy-wasm-fallback-certified.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
and `tools/perf_evidence/vf048-legacy-fallback-repeat.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

## Development evidence and limits

Raw development results remain alongside release measurements rather than
being overwritten. `vf048-component-impacts.json` includes the six initial
coarse-cell bomber/glance failures; scaling only the local footprint fixed
them, and subsequent unchanged impact assertions pass. Early component scale
runs precede the inherited small-fragment mass correction and should not be
used for final outcomes. The before-fragment report is explicitly named.

A first all-custom mirrored duel assumed both identical ships could fire
before destruction. A read-only tick audit showed a Choir beam disabled the
other ship's actual turret on tick one, so the target-side zero-shot result
was real component damage. The final test independently exercises both sides
against a nonfiring native target; no weapon or damage rule was weakened.
`tools/perf_evidence/vf048-custom-duel-fixture-before-correction.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf048-custom-duel-fixture-aligned.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
and `tools/perf_evidence/vf048-custom-duel-audit.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

Legacy repeated measurements initially showed about 4% additional simulation
time. Looking up optional fields on every old hull and repeatedly reading the
component Set size were rejected hot-path implementations. A maintained
primitive presence flag now bypasses component work when the registry is
empty. Earlier raw timing reports remain clearly named; the final repeated
measurements identify the actual released source.

Hardware GPU/device throughput, particular-device FPS, exhaust simulation,
crew pathfinding and crew logistics have not been added or qualified. Custom
missiles are unguided rockets. Cargo is structural payload. Blueprints are
limited to 6–64 cells per dimension and physical radius 420; violations are
reported before deployment. No limit silently discards simulated work.
Closed editor rendering is dormant; templates and component health are shared
or revision-based, respectively. Old and new modes can be selected separately.

## Rollback

For a player, start a normal V1/V2 battle with Component fleets unchecked.
Export component blueprints and battle saves before returning to an older
executable: component saves require VF-048 or newer. A release rollback can
revert VF-048 while retaining the separate VF-047 fighter correction.

The [shipyard guide](COMPONENT-SHIPYARD.md) records the controls, component
semantics and four GitHub repositories reviewed, with commit IDs and licenses.
The GitHub workflow adds these component gates while preserving existing
compatibility gates. Local results do not establish a GitHub Actions run as
green; the actual pushed commit is the CI input.
