# Voidfront V2 preview — VF-043

Open **V2 Preview** at the top of the game, choose **V2 · rebuilt hulls
preview**, and start a battle. The same workspace offers V1, personal battle
setups, saved battles, exports/imports, camera bookmarks and contributor follow
buttons. Starting or loading a battle replaces the current fight; the workspace
states this before the action. Loading leaves the battle paused.
The header preselects V2. **Systems → Hull geometry → V2** opens the same setup;
V2 is available before and after preference reload. Cancel keeps the current
battle, and choosing an older style from V2 opens V1 setup before switching.
The **UX v2** switch controls interface layout separately.

V1 remains the initial game version. The original implementation is preserved
at commit `65394667862d3e2902cd180d34242e3c6c3d2770`. V2 content has intentional
new geometry and pilot behavior, so its outcomes can differ from V1. Kernel
experiments compare identical content with both implementations and require
complete ordered-state parity.

## Playable content

`07-v2-assets.js` defines 138 legal physical faction/class hull designs across
all fifteen factions. Each has a versioned asset ID, revision, dimensions,
engine anchors and gun anchors. The construction grammar produces connected
material, layered decks, real holes and destructible system supports. The
existing weapons, shields, crews, specialist ships and class restrictions use
these rebuilt hulls.

| Faction | Construction style |
|---|---|
| Aegis | Armored naval spines |
| Martian | Industrial rail wedges |
| Helios | Radiator banks and solar armor |
| Nomad | Linked modules and outriggers |
| Gilded Covenant | Cathedral prows and broadside decks |
| Aurora | Joined polar wings and ion channels |
| Militia | Asymmetric workboats and patched cargo hulls; fighter–cruiser |
| Concord | Sensor saucers and paired nacelles; capital fleet |
| Xenohive | Carapace chambers and brood lobes |
| Machine | Connected lattice rails, reactors and foundry outriggers |
| Reavers | Hooked attack blades |
| Choir | Resonance hoops and ribbed chambers |
| Crystalline | Faceted prisms and joined shard branches |
| Pirates | Mismatched stolen gun decks |
| Ancients | Relic arches, nested wards and emitter vaults; five capital classes |

V2 bomber groups own independent strike leaders and launch plans. Cover pilots
commit to a local wing instead of sharing one system-wide leader. Machine
escorts coordinate with local foundries and locally detected targets. Each
attacker still needs its own sensor contact. Manual orders, withdrawal, transit
and warp retain priority.

## Heavy impacts — VF-045

V2 projectile damage is applied to the solid voxel that the swept projectile
actually contacts. A projectile's center can remain outside a small ship at
first contact; previously, outpost shells and large main-battery rounds could
hit but excavate empty space, leaving the ship unharmed.

When the energy remaining after shields and incidence is at least half the
target's rated hull HP, the damage footprint grows with the energy-to-hull
ratio and hull dimensions, up to the physical volume's diagonal. This avoids
discarding an overwhelming shot's energy after excavating a tiny fixed crater.
Material resistance, directional penetration and actual voxel/system damage
still determine the result. Direct 350/730-point site shells and heavy capital
shots now destroy fighters and bombers in the controlled all-faction fixtures.
Light fire remains localized; shields, ricochets, misses, holes, friendly
obstruction, warp/transit and offscreen combat retain their physical rules.

This is an intentional V2 damage correction. V1 keeps its original damage
path. Existing V2 saves load normally, then continue with the corrected rules;
their future battle outcomes can differ from earlier builds. No ship stats,
production limits, debris lifetimes or timestep values changed.
Compact damage pages now compare against the actual base stored in the save,
including when destruction and later production recreate a class template.
Sprite cache warmth (`dirty`) is omitted alongside the sprite itself; sprites
rebuild on demand after loading. Physical voxel bytes and system metadata
remain exact, independently of which hull drawing caches were previously warm.

Agile V2 fighters retain acceleration-limited integration and physical aiming.
An analytic intercept lead and a short hold on tiny reversed steering requests
reduce course oscillation. Large corrections and immediate obstacle avoidance
can override the hold. Classic steering remains available.

## Storage and presentation

- Base hulls remain shared per allegiance/class after loading. Loaded damage
  owns its HP/height arrays and shares unchanged material with its base template.
  The experimental lazy-material kernel extends this to fresh damage and copies
  material when a cell is first removed. It is disabled by default. Wrecks own
  independent volumes. Shared template heights must never be mutated by damage.
- New saves use schema 2, little-endian typed bytes, 256-element damage pages,
  one base template per class, and full independent wreck volumes. They preserve
  Float64 values, actual wave/campaign counters, stable IDs, weapon references,
  projectile reuse generations/retirement order and allocator state. Fragment
  damage definitions, combat/travel settings, laboratory restore settings and
  the casualty ledger also survive player saves. Short-lived target claims,
  destroyed cached targets, retired wings in hangars, and referenced recycled
  rounds retain their exact graph and object identity. Removed objects stay
  outside the active actor arrays; saving them never resurrects a vessel.
  Weapon integrity caches reference their owning hull instead of duplicating
  its arrays or rendered image. Stale pre-repair caches remain independently
  frozen. Wreck fragments never replace a wiped-out class's pristine base.
- Schema 1 and the existing v0 migration remain readable. Invalid IDs, array
  lengths, page ranges, asset revisions or schemas are rejected before commit.
  Legacy wreck damage can leave unused HP/cache-version metadata as `NaN`;
  compact saves retain those specific fields with explicit markers. V2 fragments
  initialize their version so unchanged contact proxies can actually be reused.
  Wreck survival still uses material/lifetime. Raw non-finite values and `NaN`
  markers in physical coordinates are rejected. Errors name the failing path.
- Snapshot capture and world restoration run at a committed fixed tick. Native
  gzip runs in a Blob worker. Snapshot construction and JSON serialization still
  run on the host; this release does not move combat into a worker.
- Browser slots use IndexedDB with separate metadata and binary stores. Listing
  slots does not read every battle payload. Exported `.vfb` files contain gzip
  JSON, or plain JSON when browser gzip is unavailable. Standalone HTML uses the
  same embedded worker source. IndexedDB availability can vary for `file:` URLs;
  exports and the included localhost launcher remain available.
- The complete fleet registry is paginated in groups of forty. Refresh reuses
  visible rows/icons and preserves focused vessels. Search and side filtering
  reset pagination. There is no first-seventy browsing limit.
- V2 hull sprites use four pixels per physical voxel instead of V1's eight/ten.
  Geometry and surviving damage still come from the full voxel arrays.

The player test measures actual allocated canvas dimensions, not an assumed
scale factor. For five Aegis classes, hull texture storage falls by 68–71%:

| Class | V1 RGBA bytes | V2 RGBA bytes | Reduction |
|---|---:|---:|---:|
| Fighter | 299,904 | 91,632 | 69.45% |
| Destroyer | 852,240 | 251,312 | 70.51% |
| Cruiser | 1,069,200 | 310,000 | 71.01% |
| Carrier | 1,418,640 | 424,560 | 70.07% |
| Flagship | 1,553,744 | 499,888 | 67.83% |

This measures hull textures only, not total browser or GPU memory. On the real
120-actor combat fixture (117 surviving ships, 287 rounds and eight wrecks),
compact JSON is 2,445,127 bytes versus 16,620,610 legacy bytes: 85.3% smaller
before gzip. A later real exported battle is 414,164 gzip bytes from 2,736,771
JSON bytes and restores the entire captured state after a different V1 setup.
These measurements describe those fixtures, not a fixed ratio for every battle.

## Verification and qualification

Run suites sequentially with the local app served and `CHROME_BIN` configured:

```bash
node tools/regress_v2_core.cjs
node tools/regress_v2_save.cjs
node tools/regress_v2.mjs
VF_V2_CONTENT=1 VF_EVIDENCE_NAME=vf043-v2-factions.json node tools/regress_factions.mjs
node tools/regress_v2_sustained.mjs
VF_AUTONOMOUS=1 node tools/regress_v2_perf.mjs
```

The core suite checks 600 randomized ordered voxel traversals against the
shipped reference, complete spatial traversal/insertion/rebuild/cache eviction,
typed-byte precision, material ownership, bounded fighter requests and all 138
raw connected hull grammars. Browser tests exercise actual damage, distant wings
and foundries, complete compact continuation, invalid-load isolation, saved slots,
  real gzip-file export/import, corrupt-file isolation, reload persistence,
  keyboard focus and desktop/mobile layouts. The faction suite
checks every faction on both sides, all legal classes and live physical weapons.
The sustained suite exercises mixed, Militia, capital and Machine fleets with
normal production and relief in all three systems. It compares portable-save
continuation against uninterrupted combat after starting a different V1 battle.
Serve the repository root on a separate port and set
`VF_APP_PATH=Voidfront_Ancients_Ascendant.html` to run the player suite against
the generated standalone game as well.

The final modular and standalone player suites, all-faction physical checks,
V1 saves/specialists/sandbox, Classic parity, full V1 state comparison and
500/1,000/2,000-ship V1 scale checks pass. Six core checks, seven compact-save
checks and all 24 legacy save-unit checks pass. The sustained V2 suite passes
all four 3,600-tick battles with normal production, relief and three systems:

| Battle | Initial ships | Largest recorded live fleet | Most recorded rounds | Exact continuation |
|---|---:|---:|---:|---|
| Mixed | 1,000 | 1,608 | 1,347 | Pass |
| Militia | 600 | 600 | 672 | Pass |
| Capital | 180 | 1,679 | 2,246 | Pass |
| Machine mirror | 1,000 | 1,656 | 395 | Pass |

Counts are recorded at setup and 600-tick checkpoints, not every intermediate
tick. Immediate loaded snapshots and another 120 ticks of complete continuation
match uninterrupted combat in every case. This includes switching edition and
both factions before loading. The
`tools/perf_evidence/vf043-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) ties the
final checks to exact source hashes. The GPU alpha check has one adapter skip;
no physical GPU qualification is claimed. Remote GitHub Actions status could
not be queried because API access returns `Forbidden`; these are local results.

Raw results are retained under `tools/perf_evidence/vf043-*.json`, with exact
source hashes, browser, flags, counts, settings and fingerprints. Test rendering
here uses CPU/Canvas and Chromium's software flags. No physical GPU adapter is
available in this cloud environment. FPS/hardware promotion is pending the gates
in [LARGE_BATTLE_GATES.md](LARGE_BATTLE_GATES.md). A 1,000-ship functional case
does not qualify 1,000 ships plus 5,000 ordnance at sustained 60 FPS.

All three new performance kernels are disabled in player defaults. Repeated
timing did not justify promoting them: five paired V1 samples with all kernels
were 3.98% slower by median simulation time; a narrowed query cache remained
2.74% slower. Three paired 1,000-ship V2 samples were 1.71% faster with all
kernels, while topology plus lazy material alone were 7.64% slower. These noisy
software results support keeping the established engine as the default, and do
not establish a general CPU speed improvement.

Every qualified paired sample retained the complete ordered battle state. The
1,000-ship V2 case ended with 999 alive ships, 731 engaging, 154 damaged and 375
projectiles; it exercised actual combat. Query misses always traverse the
complete rectangle; eviction removes derived cache entries only. Actor counts,
projectile events, offscreen combat, fixed cadence and production governors
remain intact. Experiments are explicitly enabled by the test harness and their
flags are recorded in the saved configuration and evidence.

The `kernels-pilot` and `kernels-pilot-fixed` files retain rejected development
attempts with state divergence. They led to fixes for shared template heights
and wreck material ownership. `kernels-pilot-qualified` is a single corrected
sample, not a timing promotion. The subsequent `kernels-paired`,
`kernels-qualified`, `v2-paired` and `v2-memory-kernels` records are the repeated
complete-state comparisons used for the default-off decision. Historical
golden data was not rewritten. The Militia test's old command-button wording
also failed on preserved V1; its expectation now uses the existing Hearth name.

## Architecture and research decisions

The engine remains the existing CPU/WebGPU hybrid. `06-v2-core.js` extracts
deterministic kernels, typed-byte storage and worker compression. It does not
replace the renderer or physics implementation. `04-engine-core.js` and the
save codec are now included in the player bundle and standalone build.

Incremental voxel-block research informed the bounded damage-page format and
shared base hulls. The implementation is original; it does not implement a
TSDF/ESDF distance field, CUDA volume engine, MAPF solver or ORCA steering.

| Evaluated reference | Decision for this preview |
|---|---|
| [Voxblox](https://arxiv.org/abs/1611.03631), [author code](https://github.com/ethz-asl/voxblox) | Adapt the incremental-block idea to lossless damage pages; preserve exact material rules |
| [nvblox](https://arxiv.org/abs/2311.00626), [author code](https://github.com/nvidia-isaac/nvblox) | GPU dirty-block ideas remain a later WGSL prototype; CUDA is not a browser dependency |
| [MAPF definitions](https://arxiv.org/abs/1906.08291), [LaCAM](https://arxiv.org/abs/2211.13432), [LaCAM*](https://arxiv.org/abs/2308.04292), [code](https://github.com/Kei18/lacam3) | Gate/arrival routing experiments remain separate from continuous combat |
| [RVO2](https://github.com/snape/RVO2) | Future avoidance experiments must respect thruster/turn constraints and ordered collision resolution |
| [PixiJS](https://github.com/pixijs/pixijs), [Three.js](https://github.com/mrdoob/three.js), [Babylon.js](https://github.com/BabylonJS/Babylon.js) | Renderer migration needs representative hardware measurements before choosing a replacement |
| [Comlink](https://github.com/GoogleChromeLabs/comlink), [fflate](https://github.com/101arrowz/fflate), [Dexie](https://github.com/dexie/Dexie.js) | Native worker messaging, gzip and IndexedDB cover current needs without adding runtime dependencies |
| [Blockbench](https://github.com/JannisX11/blockbench), [meshoptimizer](https://github.com/zeux/meshoptimizer) | Authoring/mesh experiments remain optional; game assets in this preview are original procedural material |
| [bitECS](https://github.com/NateTheGreatt/bitECS) | Current main is MPL-2.0; no automatic ECS dependency or license assumption |

The earlier research verified available author/repository sources; arXiv and
GitHub API access were restricted. No external game art or library code is
embedded. The repository is now licensed under the MIT License; see the root `LICENSE`.

## Next promotion work

1. Qualify representative physical GPUs, including sustained growth and reset
   loops, gate congestion, capital damage and all three systems simultaneously.
2. Profile movement, ship contacts and physical arsenals at each tier; these
   dominate the current large CPU case. Promote changes only after paired full
   state and visible-damage checks.
3. Prototype simulation-worker ownership and a shared renderer/compute device
   behind the committed command/snapshot boundary. Migrate every readback consumer
   before attempting resident GPU authority; prove recovery before promotion.
4. Run an editor/export pipeline experiment using versioned faction assets, then
   measure optional mesh rendering and GPU dirty-volume work against this preview.

Rollback content through the workspace's V1 selection. The preserved V1 commit
also provides a complete independent code rollback. Export valuable battles
before starting another fight or switching versions.
