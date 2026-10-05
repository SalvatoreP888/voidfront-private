# VF-040 — performance and faction tactics

Written before gameplay edits. Reference: VF-039 release
`b8ef02308de611da125d9b8c8ec59abf73aadf13`.

The requested work is next steps 1, 2, 3 and 5. Battle presets (step 4) are
excluded. Automated battle fixtures are test workloads, not player presets.

## Work order

1. Check the latest main workflow, validate its configuration and reproduce
   applicable gates locally. The private repository's Actions API currently
   returns `Forbidden`; report that limitation instead of declaring CI green.
2. Sample the current 2,000-ship CPU battle and sustained combat with actual
   projectiles, production and wrecks. This environment has no GPU device nodes.
   Add a reproducible hardware diagnostic that identifies the real adapter,
   backends, counts and frame distributions; unavailable hardware is reported
   explicitly, never represented by SwiftShader measurements.
3. Optimize the largest demonstrated hotspot conservatively. Retain ordered
   iteration, exact contributing arithmetic, RNG, 1/60 physics, collision/
   targeting cadence, visuals, production and off-screen combat. Verify this
   implementation against VF-039 before introducing intentional AI changes.
   Keep raw profiles and at least five alternating timing pairs where practical;
   preserve slower measurements and do not promise hardware FPS from CPU data.
4. Implement individual faction tactics as a separately switchable layer over
   existing individual pilots. Ship stats/weapons/rosters remain unchanged.
   Manual orders, withdrawal, damaged-engine handling and warp priority win.
   Classic remains available. Save/load preserves the tactics choice and pilot
   memory. Explain the current tactic in Systems and the selected-ship inspector.
5. Verify all 15 factions, actual firing, formations, manual arrival, strict
   saves, spatial/roster consistency, host probe isolation, telemetry, Classic
   rounds and sustained multi-system battles. Use explicit invariants for new
   tactics; compare unchanged paths exactly. Preserve the historical golden.
6. Rebuild the monolith/manifest, check both rendered builds at desktop/mobile
   sizes, update CI/changelog, record provenance/limits, commit and push only
   after local checks pass. Never claim push success proves Actions success.

## Tactical identities

| Faction | Autonomous behavior to implement |
|---|---|
| Terran Aegis | Balanced firing lines and priority interception of threats to allied capitals |
| Martian Compact | Forward assault lanes, committed cruiser advances |
| Helios Combine | Deliberate long-range siege lanes |
| Nomad Flotilla | Stable flank approaches, wider strike passes and carrier screens |
| Gilded Covenant | Close broadside lines with deliberate hull alignment |
| Aurora Covenant | Escort interception and ranged ion support |
| The Militia | Early evasive turns, dispersed volunteer attack passes, interception of threats to civilians |
| Starfleet Concord | Consistent shield-line positions and overlapping capital defense |
| Xenohive | Close swarm pressure and quick committed reforming passes |
| Machine Collective | Ordered standoff attacks protecting foundry hulls |
| Reaver Clans | Wide committed hit-and-run passes |
| Void Choir | Longer target commitments and coordinated pressure lanes |
| Crystalline Swarm | Patient siege range and broad firing deadbands |
| Pirate Freebooters | Flanking broadside raids |
| The Ancients | Deliberate ranged relic assaults, retaining existing relic/shield rules |

Use fixed per-pilot sides/lanes, target identity and maneuver memory rather
than rerolling directions each frame. Target preference must use existing
sensor candidates; avoid adding a whole-fleet scan per ship/tick. No automatic
hits, artificial damage buffs, dropped actors, shortened debris life or changes
to production governors are permitted for performance.

## Acceptance and evidence

- Performance-only source matches complete VF-039 saved state and relevant
  adversarial math/index tests. Profiling overhead is excluded from throughput.
- Tactics have real, distinguishable goal/target/facing effects for all 15
  factions, produce finite live combat and preserve manual/retreat priorities.
- Tactics off restores the previous individual-pilot decision path. Enabling
  tactics intentionally changes battle outcomes; document and pin an accepted
  gameplay reference after independent checks instead of hiding differences.
- CPU and host-only mock checks are labelled accurately. Hardware GPU execution,
  recovery and timings are complete only when a physical adapter is available.
- Browser plugin is unavailable. Rendered QA uses installed Playwright; logs
  and screenshots stay outside source. Retain reproducible test tools and raw
  performance evidence in the repository as required by CONTRIBUTING.md.
- Record commits/source hashes, fixtures/settings, all observed failures/skips,
  timing variability, real Actions access status and rollback instructions.

Rollback by reverting implementation and generated artifact/manifest together,
along with the CI reference pointer. Keep VF-039 runnable. Prefer a new revert
commit; never rewrite history or force push.

## Execution record

Pending implementation and validation. The external Actions check and physical
GPU measurements are currently blocked by API access and absent GPU hardware.
