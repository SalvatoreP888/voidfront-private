# VF065 five-faction expansion verification

**Status: work in progress; final qualification pending.** This document tracks
implemented source separately from verified results. The integration owner must
record final candidate/source hashes, exact commands, outcomes, skips, raw
evidence and performance before a completion claim or promotion. A new registry
entry or passing isolated controller check is insufficient.

The user authorized concurrent implementation of the five remaining factions.
The original master specification remains
[Issue #1](https://github.com/SalvatoreP888/voidfront-private/issues/1); the already
merged Frontier vertical slice is
[Issue #2](https://github.com/SalvatoreP888/voidfront-private/issues/2) and
[VF064 verification](VF064_VERIFICATION.md).

## Source inventory

| Inventory | Merged VF064 baseline | VF065 addition | Current source total |
| --- | --- | --- | --- |
| Playable faction identities | 20 | 5 | 25 |
| Individually authored stock blueprints | 178 | 40 | 218 |
| Military-archetype expansion ships | Frontier's 8 | 40 | 48 across six factions |
| Military-archetype signature systems | Frontier's 4 | 20 | 24 across six factions |

Each added faction has fighter, bomber, frigate, destroyer, cruiser, battleship,
carrier and flagship designs with original component geometry, physical mounted
weapons, sufficient installed reactors, positional thrusters and actual carrier
hangars. The modules register through the existing component engine; the source
exposes them in V3 Battle, Fleet Studio and Shipyard. Procedural assets and
silhouettes are original; no franchise ship designs or third-party assets are
imported.

| Fleet | Source / guide | Local tactical identity |
| --- | --- | --- |
| Prismatic Synod | `28-prismatic-synod.js` / [guide](PRISMATIC_SYNOD.md) | Shield-led advance, paid shield overcharge and reserve-triggered withdrawal. |
| Obsidian Dominion | `29-obsidian-dominion.js` / [guide](OBSIDIAN_DOMINION.md) | Slow casemate wall, forward charged siege rays and local fighter/escort screens. |
| Free Worlds Coalition | `30-free-worlds.js` / [guide](FREE_WORLDS_COALITION.md) | Flank, strike, evade and regroup; physical decoys and contacted-reactor disruption. |
| Sporehost Communion | `31-sporehost-communion.js` / [guide](SPOREHOST_COMMUNION.md) | Disable, physically breach and maintain finite paid infection/tendons. |
| Assimilation Conclave | `32-assimilation-conclave.js` / [guide](ASSIMILATION_CONCLAVE.md) | Grapple/disable, bounded paid adaptation, real drones and conserved salvage repair. |

The additive registry is `33-sci-fi-fleets.js`; controller dispatch is
`34-sci-fi-arsenal.js`; presentation is `35-sci-fi-presentation.js`; physical
resource transactions are `36-sci-fi-resource-host.js`. The authoritative host
still owns fixed `1/60` timing, contact order, RNG, physical damage/fractures,
directional shields, production governors, recoil, player commands and travel.

## Preservation and save contract

The exact historical reference is merged VF064 commit
**`d1dde3d3cfb0baed398844268aa12c0560b295a0`**. The preservation gate compares
all 20 prior identity records and 178 stock blueprints, both original and refit
compiled physical volumes/mass metadata and component outputs against that
actual archive. The historical golden is retained without regeneration.

Fresh expansion battles save matching `sciFi: 'sci-fi-v1'` markers and the
`sciFiState` stores. Their nested versions are `freeworlds-v1`, `sporehost-v1`
and `conclave-v1`. Synod/Dominion charge and burst timers reside on saved real
mounts. Controller data retains timers, generations, actual anchor cells,
resource stores, event attribution and ownership work. Host and worker share
canonical module validators; invalid imports must leave the active battle intact.

Historical saves acquire no new factions, parts, doctrine, infection, adaptive
memory, decoys or boarding mechanics merely by loading. Reset/new battles use
the current registry. Converted ships retain actual surviving geometry, damage,
components, mass/inertia and ammunition. Real wreck material is removed before
it funds surviving-cell repair. Shield protection, finite resources, minimum
progress time, cutting anchors, restored defenses, scram and withdrawal remain
counterplay.

The **fighter ammunition failure correction is independent of the expansion**.
It uses matching `fighterSafety: 'fighter-safety-v1'` markers and preserves
unmarked historical cookoffs, bomber magazines and capital hazards. Its actual
published-engine reproduction, local containment rule and targeted evidence
are documented in [VF065 fighter combat fix](VF065_FIGHTER_COMBAT_FIX.md). The
final release profile must include both features on the same frozen source.

## Completed development observations

These observations describe targeted development runs, not a final release
qualification. Source may still change before the final freeze.

| Command / observation | Recorded result | Limit |
| --- | --- | --- |
| `flock /tmp/voidfront-vf065-tests.lock node tools/regress_sporehost.cjs` | 16/16 contracts passed on the integrated production catalogue. | Physical construction, finite contact resources, counterplay, exact isolated continuation and local inspector status; no browser, full-release or FPS claim. |
| Fighter containment reproduction and both-build targeted checks | Recorded in [the independent fighter report](VF065_FIGHTER_COMBAT_FIX.md). | Must be rerun or included against the final source freeze; does not qualify new faction balance. |

Other focused results and any failed development probes must be recorded by
the integration owner with their exact source revision/raw reports. Do not
infer a passing result from a test's presence or substitute a short helper run
for a required long-run/profile gate.

## Final qualification record — pending

| Required gate | Status / exact result | Source and raw evidence |
| --- | --- | --- |
| Candidate commit and tracked source freeze | Pending | Record commit, input hashes and qualification start/end drift checks. |
| Generated standalone rebuild and `python tools/build_monolith.py --check` | Pending | Record builder command/version, input count and manifest/output SHA-256. |
| All five faction pure contracts | Pending final-source run | Synod, Dominion, Free Worlds, Sporehost and Conclave results, including failure/skip counts. |
| Registry/layout preservation gate | Pending final-source run | `tools/regress_sci_fi_fleets.cjs`: 25/218 inventory, 40 new physical hulls, 20 unique systems and exact 20/178 preservation. |
| Canonical host/worker saves and physical resource gate | Pending final-source run | `tools/regress_sci_fi_save.cjs`, `tools/regress_sci_fi_resources.cjs`; malformed stores/references and transactional rejection. |
| Modular and standalone faction browser gates | Pending final-source run | Both sides/mirrors, all mounted systems, actual carrier production, editing/trials, responsive UI, full mid-effect save futures and runtime errors. |
| Final fighter containment browser/pure coverage | Pending release inclusion | Both builds and exact historical/new marked continuation against VF064. |
| Core profile | Pending | `npm --prefix tools run test:core`; exact pass/fail/skip counts and run ID. |
| Smoke profile | Pending | `npm --prefix tools run test:smoke`; exact pass/fail/skip counts and run ID. |
| Compatibility profile | Pending | `npm --prefix tools run test:compatibility`; full archive state/pixels and distinct pre-existing audit outcome. |
| Release profile | Pending | `npm --prefix tools run test:release`; required gates, unavailable GPU assertions, source freeze and actual 900-second wall-clock soak. |
| Paired expansion performance evidence | Pending | Same-seed/native-vs-ordered-JS state, minimap/pixels, real tick/render times and backend/hardware details. |
| Balance observations | Pending | Representative opposed and mirror seeds, doctrine/counterplay evidence, unresolved mismatches and no artificial equal-win-rate claim. |
| GitHub review/checks and draft PR | Pending | PR link, exact checked head, summary, limitations and rollback; do not auto-merge. |

## Performance record — pending

Use `tools/regress_sci_fi_performance.mjs` on identical seeded physical scenes.
Its default matrix is Synod/Dominion, Coalition/Sporehost and Conclave/Synod at
1,000 and 2,000 initial ships, three alternating paired samples, 120 measured
ticks and 20 rendered frames. The optional VF064 reference compares the same
retained Frontier/Machine archive separately; comparing different arsenals does
not establish an optimization.

Record actual CPU model, logical CPU count, memory, OS, Node/Python/Chromium
versions, launch flags, requested and actual compute/render backends, adapter
classification, raw timings and complete-state/pixel fingerprints. Production,
reinforcement, actor/projectile lifetimes, physical contacts and simulation
work must remain active as documented. A measured tick/render batch is not an
observed sustained 60 FPS result.

No VF065 real-hardware GPU qualification or massive-battle **60 FPS** result is
claimed here. Software Chromium/Canvas and SwiftShader remain software evidence.
The actual 900-second wall-clock release soak, its achieved simulation advance,
save/resume future, invariants, source stability and any presentation limitation
must be reported explicitly.

## Review and rollback

Keep the five faction modules and their registry, host, save, UI and generated
build changes reviewable on the feature branch. The private repository and
deferred license remain unchanged. Promotion requires owner review and exact
final qualification; this report does not authorize a merge or publication.

For rollback, revert the expansion integrations and new modules together, then
regenerate the standalone using the normal builder. Back up VF065-era scenes
and live saves before using VF064: that older application cannot understand the
new parts or rule versions and must reject them instead of silently changing
their world. The independent fighter-safety change can be reviewed/reverted
separately only with its matching source, save, presentation and generated
artifact changes and compatibility tests kept together.
