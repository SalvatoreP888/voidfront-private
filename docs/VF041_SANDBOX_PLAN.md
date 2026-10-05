# VF-041 — fleet sandbox expansion

Written before implementation. Runnable reference: VF-040 release
`d4cc0975ddb85b93a4ae1b3c12be19a46f5811c9`.

The user accepted fleet coordination, combat readability, performance work,
faction presentation and battle stories. Recommendation 5 (mission objectives)
is excluded. This remains a sandbox for watching fleets fight.

## Implementation order

1. Make all 15 factions selectable on either side, including mirror matches.
   Audit hull geometry, physical weapons, shields, production, special craft,
   deployment, UI and saved games. Faction identity owns faction restrictions;
   team identity owns allegiance, home bases and opposing fire. Preserve the
   existing 500/1,000 side production governors and explain them in controls.
2. Add independent defender/attacker reinforcement switches. Keep hangar
   production separate. Retain the existing master switch and saved-game
   compatibility; disabled sides receive no automatic relief/invasion waves.
   Resume timers without accumulating a backlog of instantaneous waves.
3. Make captured central Concord a forward warp arrival point for its owner.
   Require supply and uncontested control; validate ownership at departure.
   Preserve safe arrival reservations, travel time, manual orders, withdrawal
   and already committed transfers when ownership changes.
4. Add switchable agile fighter handling with higher acceleration and turning
   response, retaining velocity integration, collisions and physical aiming.
   Add switchable squadron coordination: shared bomber strike windows,
   fighter cover, and deliberate regrouping after carrier loss. Individual
   pilots and user orders retain priority. Use stable identifiers, bounded
   decision cadence and no per-ship whole-fleet scans.
5. Add optional selected-fleet order paths, range rings and threat markings.
   Keep these in presentation, independent of camera and simulation. Improve
   faction engine/weapon/shield cues with existing rendering and procedural
   audio, without trimming actors or effects to meet frame targets.
6. Add a battle chronicle with real damage contributions, losses, capture
   turning points and standout surviving ships. Use incremental accounting
   and a bounded visible event history; preserve totals and saved continuity.
7. Profile growing battles, optimize demonstrated work where exact fidelity
   can be verified, and retain raw paired measurements. Physical GPU timing
   requires an actual adapter; cloud CPU/Canvas results cannot substitute.
8. Verify all factions on both sides, wave independence, Concord eligibility
   and capture changes, actual fighter maneuvering, coordination priorities,
   save/load continuation, spatial/roster consistency and large battles.
   Check unchanged feature-off paths against VF-040. Independently validate
   intentional gameplay changes before pinning a new accepted CI reference.
9. Rebuild the generated monolith/manifest, test rendered modular and monolith
   controls at desktop/mobile sizes, update CI/changelog and push verified
   commits to GitHub. Keep the historical rounds golden unchanged and report
   its already documented discrepancy, hardware skips and Actions access.

## Added scope — Machine Intelligence rebuild

The user also requested a complete Machine faction rebuild during this pass.
Rebuild its connected lattice silhouettes, class identities, physical weapon
kits and distributed foundry/screen/siege behavior on both sides. Retain actual
projectile impacts, mount support, wreck reclaim and production governors.
Test all ten hulls and both allegiances, actual specialist fire, target
legality, manual priorities and strict save continuation. This is an explicitly
authorized faction and balance change, separate from exact performance work.

## Guardrails and rollback

Keep fixed 1/60 physics, subsystem cadence, physical projectile/shield/hull
rules, off-screen combat, stable actor iteration and complete fleets. Do not
add actor/projectile limits or silently reduce effects. New tactics and agile
handling intentionally change enabled battles; existing/off settings remain
available. Legacy saves receive compatibility defaults for new controls.

Revert implementation, generated artifact/manifest and CI reference together
with a new revert commit. Never rewrite history or force-push. Test scripts
and raw performance evidence belong in the repository; temporary screenshots
and browser logs stay in `/tmp`.

## Execution evidence

The first movement optimization attempt matched all 30 full-state comparisons
in five alternating pairs at 500/1,000/2,000 ships, but simulation timings were
mixed (-7.53% / +3.13% / -2.28% reductions). It was discarded. Raw attempt data
is retained in `tools/perf_evidence/vf041-autonomous-paired.json`; it is not
evidence for a shipped speedup. Remaining final checks and limitations follow
before release. A successful Git push does not establish a successful Actions run.


## Delivered behavior

All 15 factions share the two side selectors, with identity-based hull, weapon,
shield and specialist restrictions. Mirrored fleets retain real allegiance.
Independent home/shipyard switches freeze each disabled side's timer; the old
master switch and separate hangar production remain. The UI reports master-off
status. Supplied, uncontested Concord opens forward arrivals on both routes;
committed transfers keep their destination when control changes.

Individual fighter pilots receive 1.6× acceleration and 1.45× turn response
when agile handling is enabled, plus faster steering response. Top speeds,
physical aiming, collisions and 1/60 integration remain. Classic bypasses it.
Bomber groups share targets within each pilot's sensor envelope and a 2.4-second
rally window; fighters cover strikes/withdrawals and regroup for four seconds
after carrier loss. Orders and retreats take priority.

Machine Intelligence has connected graphite lattice hulls, new class identities,
Vector needles, Anchor foundries, Root intelligence and Axiom accelerators.
Its Axiom gauss slugs, Clockwork interceptors and Breach induction pods remain
physical. Siege hulls share detected hostile focus within their own sensors;
interceptors screen their own foundry. Shieldless hulls retain wreck reclamation
and construction. Both allegiances and mirror battles are covered independently.

Selected-fleet guides show paths, weapon ranges and targeting threats, and hide
in cinema. All 15 factions have engine/shield colors and procedural weapon and
destruction signatures. Sound remains off by default. The chronicle tracks
actual enemy hull damage, losses, Concord changes and named contributors; its
visible history is bounded while damage/loss totals continue accumulating.
Top-three contributor selection is linear, with stable ties. Concord and wave
status DOM text is written only when it changes. No effects or actors are cut.

## Defects found and repaired

- Infinite projectile fuses previously encoded as JSON `null`; numeric tags and
  legacy restoration preserve untimed rounds. Battery targets resolve after all
  ships and ordered rounds exist, with projectile generation checks retained.
- Cadenced arsenal candidate lists now survive load. Station collision references
  resolve to restored sites. Saved extras are deep snapshots, not live chronicle
  aliases. Saved faction identity is applied before reconstructing definitions.
- Ancients, Biters and ram drones rebuild their active registries from restored
  actors; serials, special trial flags, Ancient network cadence and counters
  persist. Independent before-fix tests reproduced six failures; after-fix tests
  verify resumed steering and emitter cycles on both allegiances.
- Tender placement/trials now choose an eligible side and target opponents.
  Controls are unavailable when neither faction has that kit. Militia remains
  fighter-to-cruiser only; it does not acquire human carrier specialists.
- A host backend timing probe could consume a live bomber group's strike review.
  Probes now use isolated coordination/circuit indexes and restore group strikes
  before awaiting the device. The expanded 800-ship mock test reproduced the
  failure and passes with bombers and fighters; it does not validate shaders.
- The master reinforcement status now updates immediately while paused. Space
  activates a focused button normally instead of being intercepted by the global
  pause shortcut; Space on the battlefield still controls pause.
- Trial eligibility refreshes when either faction changes; an added before-fix
  check reproduced the stale attacker restriction. Militia escort counts and
  faction command-ship labels follow either side, and help/stronghold copy uses
  defender/attacker terminology and describes Concord's forward arrival rule.

## Verification and practical limits

Original release: `d4cc0975ddb85b93a4ae1b3c12be19a46f5811c9`.
Independently checked feature/save reference:
`6b3ae566050616c2feb1a98a234975e3557dcd7f`.
Raw evidence includes loaded source SHA-256 hashes and backend identity. Dirty
worktree provenance in measurements is intentional; hashes identify actual code.
CI pins the feature reference and retains a separate VF-040 comparison with new
sandbox behavior disabled. That comparison omits only new preferences,
chronicle accounting/source metadata and a null forward-arrival label. Existing
authoritative state, actors, ordered rounds, damage and RNG remain in the hash.

Core CPU/Canvas gates pass for pilots, faction tactics, steering cache, Militia,
formations, roster, spatial state, telemetry and saves. All 30 faction/side
combinations cover 300 standard hull cases, specialist legality and live firing;
Ancient beam cycles are measured as real weapons. The new sandbox gate covers
reinforcement independence, actual completed Concord transfers after ownership
changes, real reverse maneuvers, host drive packing, bomber/cover priorities,
Machine focus/screen legality and tender/Hive allegiance.

A live Machine checkpoint continues for 120 ticks with identical gameplay,
RNG and chronicle totals after restore. Transient projectile-pool identities
(`_gen`, `_impactId`, corresponding target-generation IDs and static query tags)
are excluded from this continuation comparison; valid generation guards are
checked separately. General save gates also compare continuation fingerprints.

VF-040 feature-off manual and autonomous fixtures match at 500/1,000/2,000
ships. Both 7,200-case steering comparisons pass. The first five-pair movement
attempt remains explicitly rejected above. Three later scale pairs preserve
full state; timings are variable and establish no general simulation speedup.
The retained HUD changes reduce work structurally. CPU/Canvas timing is not
physical GPU performance or a guarantee of real-time playback at huge sizes.

Four 7,200-tick (120 simulated second) growth scenarios preserve all 48 paired
full-state checkpoints (96 snapshots) and all four end battlefield images, with production, reinforcements,
off-screen fights and 30-second debris enabled. Mixed fleets start at 1,000 ships,
Militia at 600, capitals at 180 and Machine mirrors at 1,000. Peaks across those
samples are 1,670 ships, 2,329 active rounds and 2,670 wreck fragments. End saves
roundtrip byte-stably and resume for 120 ticks with finite state and clean rosters.
This is load/consistency coverage, not strict long-run continuation parity: the
separate Machine and general save gates cover exact continuation as described
above. References to previously destroyed targets can remain unresolved on load.

That first long-run invocation reported two fixture-setup failures because the
test expected 180 ships for the Machine case, although the fixture correctly
created 1,000. All subsequent battle checks passed. The expected count is repaired
without changing the game or relaxing state comparisons. Original raw measurements
remain in `vf041-sustained.json`; the corrected 3,600-tick CI-sized rerun is retained
separately in `vf041-sustained-verified.json`. The long run used source SHA-256
`50b6d2202a5a92ee4ce1318b707526bf22b9c071af087ab26143416d8953537c`;
subsequent keyboard/status/eligibility/label fixes change presentation only.
The corrected rerun passes with zero failures/skips at all 24 paired checkpoints.
Three alternating swarm pairs also pass full-state fidelity, live ordnance and
finite physics; timing variation still does not establish a general speedup.

Rendered checks use installed Playwright/Chromium as the browser-tool fallback.
Both generated and modular builds cover 1,440/768/390/320-pixel widths, no horizontal
overflow, all 15 options on each side, mirrors, side/master wave switches, Concord
orders/status, native Space activation, Classic disabled controls, battle-preserving
UX switching and remembered preferences. Real combat exercises both builds' native
Machine audio graph; speaker output is unverified. Screenshots remain temporary;
raw control/layout/audio results are in `vf041-rendered.json`.

The optional compact-bridge diagnostic reports nine failures/two skips: eight
require an unavailable WebGPU adapter and one is the known historical golden
discrepancy. It was not a blocking CI gate before or after this change. Alpha
reports zero failures/one GPU skip. CPU behavior gates and host-packing/mock probe
coverage cannot validate the unavailable shaders, device transport or hardware FPS.
The historical golden file remains byte-for-byte unchanged (SHA-256
`73146c98fec67caae286493d35d9ab3838756c5e5b63c91d4c28fe152f6dc216`).

Classic projectile activity and parity pass against the archived, accepted
runner reference, fingerprint `bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5`.
The separate original-golden audit still reports its known `a80212f3…` mismatch.
The native-adapter diagnostic has no adapter and records zero timing cases,
exit 2, in `vf041-native-adapter.json`. GitHub's private Actions API is Forbidden;
remote workflow status cannot be read here. Windows CI retains frozen `npm ci`
in `tools`, independent compatibility and new behavior gates, raw VF-041 artifact
uploads and only the pre-existing historical audit as advisory.

Final source SHA-256: `278f74df39401b49cfc6539d0137df0ee1261b1adf14e1b9d2af26e3c9a24b01`.
Final generated monolith SHA-256:
`cd34a6e15238317f061994b0ea2068f2519501828677ee8ae024261767d51c52`.
Fresh build/manifest, syntax, whitespace, workflow YAML and frozen dependency
install checks pass. `vf041-release-checks.json` records 21 blocking suite
invocations with zero failures (one Alpha GPU skip), before-fix reproductions,
the final rendered checks and the separate bridge/golden/device limitations.
Source hashes identify the frozen full-battle runs and final UI-only follow-ups.
