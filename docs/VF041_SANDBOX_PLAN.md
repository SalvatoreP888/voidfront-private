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
