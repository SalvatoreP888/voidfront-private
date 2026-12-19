# VF-049 verification

VF-049 makes V3 the default and replaces every newly generated stock hull with
a faction-specific component blueprint. The original colors and native weapon
families remain. This is the requested change to fleet construction: new
geometry, physical support placement and battle outcomes intentionally differ
from VF-048. No performance kernel, shader, timestep, production governor or
runtime dependency has been replaced.

Candidate game source: `769e18fb634cd0aaea7423065f1deb821c940d84`.
Frozen archive reference: `8269b4a2f350563a93edcd6f3088c028624fc13d` (VF-048).
The final [build manifest](../tools/build_manifest.json) and
`tools/perf_evidence/vf049-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) identify
the exact source hashes, test outputs and generated standalone file. The later
verification commit adds the final raw evidence and release report.

## Default fleets and faction identity

- All 138 legal faction/class outlines are different physical occupancy grids.
  Every assembly is connected and contains working bridge, generation,
  propulsion, weapon support and supply parts. All start at full power;
  energy-heavy designs carry a second real reactor.
- Thirteen factions have separately authored fighter layouts. Concord and
  Ancients retain their established class restrictions; Militia remains
  fighter-to-cruiser. Every legal design spawns on both sides.
- Original faction palettes paint the actual grid. Hull and Systems views
  change the displayed colors without changing the battle graph. Real gaps,
  struts, turrets, hangars and missing damaged cells remain physical.
- V1/V2 preferences and reusable setups migrate to V3 while retaining factions,
  seed, production and reinforcement choices. New and reset battles use only
  V3 assemblies. Legacy selectors and hull generators are removed.

[Faction guide and actual blueprint gallery](V3_FACTIONS.md).
`tools/perf_evidence/vf049-v3-modular.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
`tools/perf_evidence/vf049-v3-standalone.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

## Combat, editor and saved battles

The full 24-suite sequence passes with no failures. Alpha has one expected
skip for the unavailable GPU adapter; other suites have no skipped assertions.
Presentation label corrections were followed by targeted V3 and workspace
checks in both distributions. Browser suites ran sequentially using software
Chromium, CPU simulation and Canvas.

- 840 pure component assertions cover all presets, connectivity, density,
  component failure, unique outlines, open structures, power and paint.
- All 48 Shipyard checks pass in modular and standalone builds: editing,
  rotation/mirror, undo/redo, safe resizing, browser persistence, real file
  import/export, both-side deployment, touch layout and every functional part.
  Each legal custom design fires and renders independently on both sides.
- All 679 unchanged physical-impact assertions pass in both builds: light and
  medium damage, capital overmatch, shields, ricochets, friendly obstruction,
  direct native capital weapons and real outpost fire.
- Native faction weapons, legal rosters, specialist saves, pilots, tactics,
  formations, spatial bookkeeping, telemetry and sandbox controls pass.
  280 guards retain unique slots; 80 escorts retain safe carrier positions.
  V3 fixes idle strike-wing overrides of formations/transfer and preserves
  fighter cover for withdrawing wing leaders. Archived V1/V2 keep their
  original coordination behavior.
- The independent kernel suite checks ordered broadphase and 54,000 physical
  voxel traces. CPU/GPU host input packets match byte-for-byte at 1,000/2,000
  ships between native and ordered JS steering; real native calls are checked.
- A cut ship leaves physical wrecks with inherited mass. Component health,
  native supports, custom names and mixed fleets survive portable restoration.
  Machine continuation now includes dead target references and pooled ordnance
  identities; only the derived `_staticMark` cache stamp is excluded.
- Four representative archived battles run for 120 ticks identically to
  independently served VF-048: V1 native, V2 native, V2 components and V1 custom.
  The comparison includes stored damage and custom statistics. Only the new
  explicit custom-stat basis metadata and derived cache stamp are omitted.
  Resetting each archive begins a new V3 fleet. This is bounded compatibility
  coverage, not an exhaustive claim for every historical save or campaign.

Initial medium-hit failures exposed power cores at vulnerable edges. The
assemblies now protect those cores; damage assertions and weapon energy were
not reduced. New hull outcomes also required a larger pagination fixture and
a real severed-fragment fixture for saves. Existing assertions still require
multiple roster pages and live ordnance/wrecks. Nested pilot memory comparisons
ignore object-key insertion order while checking every saved value.

The first sustained capital continuation exposed an encoding mismatch after
production recreated a template: identical blueprints, density and room data
were redundantly stored as damage fields because their object identities
differed. The compact encoder now compares their complete canonical values.
A test that failed before the fix checks identical copies and genuine nested
changes, including a one-bit density change. No physical fields are omitted.
The initial failed run remains in
`tools/perf_evidence/vf049-sustained-before-hull-encoding-fix.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

`tools/perf_evidence/vf049-workspace-modular.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf049-workspace-standalone.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf049-v3-impacts.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf049-factions.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf049-kernels.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf049-host-bridge.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

## Large-battle measurements

The paired fixture uses the same V3 source, ships, seed and settings for both
paths. The comparison explicitly disables WebAssembly; the candidate uses the
retained Float64 steering kernel with its ordered JS fallback. Three alternating
pairs per scale use 180 warmup ticks, 180 measured ticks and 60 render frames.
Complete saved graphs, actual painted battle pixels and minimap pixels must
match. These compare arithmetic implementations of identical new content;
they do not establish a speedup over the old fleet geometry.

| Initial ships | JS simulation / tick | Native simulation / tick | Less simulation time | JS render / frame | Native render / frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 16.90 ms | 13.38 ms | 20.8% | 11.48 ms | 10.53 ms |
| 2,000 | 34.14 ms | 26.52 ms | 22.3% | 14.30 ms | 12.96 ms |
| 5,000 | 88.43 ms | 64.87 ms | 26.6% | 20.08 ms | 24.13 ms |

These are three-sample medians on this software runner. Render results vary
and are slower for the native path at 5,000; no overall rendering speedup is
claimed. All eighteen complete-state samples and nine paired battle/minimap
pixel comparisons pass. At 5,000 initial ships the final fixture retains 4,784
living ships, 4,734 engaged ships, 276 active rounds and 50 wrecks. Its full-state
fingerprint is `9f886bbde40bfb55bfe849800751f6c6bf07baf798010f9cd1e452e430f1436e`.

`tools/perf_evidence/vf049-v3-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

Four sustained cases run 3,600 ticks across all three systems, with production,
reinforcements and 30-second physical debris enabled. Every sample has finite
combat and a correct roster. All four restore after switching factions, then
continue for 120 ticks to the identical complete graph. Reset/load release the
packed steering allocation; membership changes use the correct ordered JS
fallback rather than dropping work.

| Scenario | Initial ships | Living at tick 3,600 | Peak active rounds | Peak wrecks | New ships still alive |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mixed | 1,000 | 726 | 896 | 434 | 289 |
| Militia | 600 | 316 | 571 | 923 | 198 |
| Capital | 180 | 1,042 | 2,026 | 376 | 942 |
| Machine | 1,000 | 853 | 266 | 1,918 | 589 |

`tools/perf_evidence/vf049-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).


## Visual review, limits and rollback

Actual 1,440×1,000 desktop and 390×844 phone screenshots were inspected,
including the fifteen-faction blueprint gallery, painted hulls, systems view,
setup and a six-faction tactical fleet. Mobile deployment stays visible and
there is no horizontal dialog overflow. The screenshots use real component
blueprints and the game's shared painter.

These runs qualify software CPU/Canvas behavior, not hardware GPU throughput,
device FPS or an unlimited sustained battle size. Custom missiles remain
unguided rockets; cargo is structural payload. Crew pathfinding/logistics and
new exhaust physics are not part of this release. The established blueprint
grid/radius validation and fighter production governors remain. New fleets
cannot select old designs; archived saves retain their stored physical hulls.
Historical goldens and VF-048 evidence remain untouched. Local verification
does not establish a GitHub Actions run as green.

For a release rollback, restore `8269b4a` and its generated standalone file.
Export V3 battle saves and custom blueprints first: VF-048 does not understand
the new V3 edition flag. The separate VF-047 fighter impact correction remains
in that rollback reference. See [component mechanics and compatibility](COMPONENT-SHIPYARD.md).
