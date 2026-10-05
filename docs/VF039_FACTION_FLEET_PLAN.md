# VF-039 — Faction and fleet cleanup plan

Prepared before gameplay implementation. Baseline:
`096a014f8045c076a6f94ac3fb5da8bc8e7bf4fc` (VF-038).

The goal is a coherent, reliable roster for every faction and more deliberate
ship formations, while keeping large battles, physical weapons and individual
pilot intelligence. This is an execution plan; unchecked items are not claims
of completed work or proven defects.

## 1. Scope and faction identities

Audit every faction option and every standard ship class, plus the Drone
Tender, Biter Broodship and ordnance-only drones/Biters. Distinguish allowed
rosters from classes that intentionally cannot spawn. Keep the existing
faction names and identities:

| Side | Faction | Identity to preserve and clarify |
|---|---|---|
| Defender | Terran Aegis | Balanced defense, layered escorts, kinetic batteries |
| Defender | Martian Compact | Aggressive cruiser line, rail assault |
| Defender | Helios Combine | Heavy capitals, thermal siege, deliberate relief |
| Defender | Nomad Flotilla | Mobile escorts, carrier wings, flechette screens |
| Defender | Gilded Covenant | Armored cathedral hulls, brawling broadsides and lances |
| Defender | Aurora Covenant | Split-wing ivory/violet hulls, ion wards, escort screens |
| Defender | The Militia | Patched civilian fighters through cruisers, volunteer swarms |
| Defender | Starfleet Concord | Capital-only shield line, phasers and overlapping defense |
| Attacker | Xenohive | Living swarms, broodships, organic siege weapons |
| Attacker | Machine Collective | Drone tides, foundry hulls and physical construction |
| Attacker | Reaver Clans | Fast raids, rocket saturation and close scrapshot |
| Attacker | Void Choir | Shield disruption, coordinated pushes and sustained beams |
| Attacker | Crystalline Swarm | Dense siege hulls, fractal lances and splitting shards |
| Attacker | Pirate Freebooters | Refitted human hulls, ember broadsides and grapeshot |
| Attacker | The Ancients | Capital relics, finite shield reserves, charging weapons |

No added faction is required. Cleanup must reinforce these distinctions rather
than turn every navy into the same roster with a different color.

## 2. Work order and concrete deliverables

### A. Audit and reproduce first

- [ ] Pin/archive the baseline and create a faction-by-hull coverage report.
- [ ] Check definitions after repeated faction switches and in different orders;
      derived-stat caches must not leak one faction's values into another.
- [ ] Check opening fleets, taskforces, direct/manual deployments, production,
      trials and specialist placement against each faction's roster rules.
- [ ] Check names, weapon descriptions, shields, crew counts, model style and
      physical hardpoints for every allowed hull.
- [ ] Exercise real faction-selector changes, not just fabricated ship objects.
- [ ] Capture current guard/escort goal collisions and manual-order behavior.

Source review priorities: the shared human-definition cache is checked before
the Imperial capital override; faction restrictions exist in multiple places;
Concord's configured battery counts differ from the generic mount plan;
guard and escort offsets repeat for larger groups. Each needs a reproduced
case before being described as a verified defect.

Deliverable: an executable all-faction regression matrix and retained findings.

### B. Faction consistency fixes

- [ ] Correct reproduced definition/cache problems without inventing new stats.
- [ ] Use one roster decision for spawn and player-facing deployment controls;
      specialist variants retain their faction/side restrictions.
- [ ] Keep Militia fighter-to-cruiser only, Concord without strike craft and
      Ancients capital only, including alternative deployment entry points.
- [ ] Ensure configured batteries have real supported hull mounts. Any restored
      battery changes are explicitly documented as gameplay bug fixes.
- [ ] Make unavailable actions disabled or clearly explained, and make the
      selected faction's description/weapon summary consistent with real ships.
- [ ] Review all remaining faction/hull rows; preserve healthy behavior.

Deliverable: reproducible fixes with an all-faction coverage ledger.

### C. Stable fleet fan-out and individual pilots

- [ ] Replace repeated tactical guard/escort positions with distinct, stable
      slots sized for physical ship radii and anchored to the assigned objective
      or escorted vessel.
- [ ] Keep slots stable while unrelated ships spawn, die or receive orders;
      avoid reshuffling an entire fleet on every frame.
- [ ] Keep formations local to a system and honor valid warp routes, obstacles,
      retreat, damaged engines and carrier launch behavior.
- [ ] Preserve manual move/hold/attack priority and arrival settling.
- [ ] Keep committed attack/break phases and individual pilot memory; verify
      that spreading out does not become idle orbiting or left/right jitter.
- [ ] Keep Classic behavior available. Tactical behavior changes are intentional
      and validated with role/formation invariants, not falsely described as
      bit-identical to the old tactical state.
- [ ] Share host-side goal logic between CPU movement and GPU preparation.

Deliverable: dedicated formation/ship-role regression cases and rendered proof.

### D. Gameplay, visuals and performance gates

- [ ] Every faction/hull row resolves to allowed-and-tested or intentionally
      unavailable; no unexplained skipped rows.
- [ ] Run faction, pilot, strict save, roster, spatial, weapons and relevant
      specialist checks, one browser suite at a time.
- [ ] Preserve the original Classic golden file. Audit the known historical
      discrepancy explicitly; never recapture it to hide a new difference.
- [ ] Run sustained mixed, Militia and capital engagements with normal
      production, reinforcements, off-screen combat and camera travel.
- [ ] Repeat the 500/1,000/2,000-ship paired timing protocol and a projectile/
      wreck-heavy checkpoint if the new formation bookkeeping is measurable.
      Preserve raw samples and report noisy or slower cases honestly.
- [ ] Check modular and rebuilt monolith: meaningful load, faction switching,
      deployment options, selection/weapon/AI details, Classic/v2 and desktop/
      narrow viewports. Browser plugin is unavailable; use installed Playwright.
- [ ] Run syntax, diff, workflow and reproducible-build checks.

Correctness uses exact state comparison for unchanged paths and explicit
invariants for intended faction/formation fixes. A changed tactical battle's
winner is not by itself evidence that a weapon or save path is correct.
Hardware WebGPU, other browser engines and multi-hour campaigns need separate
coverage when that hardware/time is available.

### E. Release

- [ ] Rebuild the monolith; update the changelog with user-visible changes,
      intentional behavior changes, validation and limitations.
- [ ] Add blocking faction/formation checks to CI without suppressing existing
      failures or making unsupported GPU runs look verified.
- [ ] Record exact baseline/candidate commits, evidence and remaining risks.
- [ ] Commit on `perf/vf039-faction-polish`, fast-forward merge only after local
      gates pass, push to GitHub and verify the remote commit.

Remote Actions completion is a separate check. Git transport works here;
GitHub API authentication was unavailable in VF-038, so a successful push
must not be represented as a successful remote workflow.

## 3. Boundaries and acceptance

Keep fixed 1/60 integration, physics, directional shields, friendly obstruction,
voxel destruction, physical wrecks, weapon/event ordering, production governors
and off-screen battles. Do not improve timings by dropping ships, rounds,
effects or debris, changing cadence, or hiding combat outside the camera.

Existing healthy hull geometry, stat values and weapon kits are retained.
Changing a contradictory roster or restoring configured-but-missing guns is
an intentional gameplay fix and receives separate evidence. Sweeping balance
changes and a new renderer/worker architecture are future work, not implicit
requirements of this cleanup.

Acceptance: all 15 factions covered, all hulls accounted for, reproduced defects
fixed, distinct stable tactical slots, manual/save behavior verified, no new
unexplained test failures and no repeatable unexplained performance regression.

Rollback: revert the implementation plus generated monolith/manifest together.
Preserve the pinned VF-038 baseline; avoid a save-format migration for this pass.

## 4. Follow-up after this release

1. Measure the remaining sustained projectile/targeting/rendering costs on
   actual player hardware and optimize the largest demonstrated hotspot.
2. Add large-battle presets for Militia defense, capital clashes and three-system
   wars with explicit workload counts.
3. Use repeated-seed matchup reports for a separately reviewed balance pass.
4. Continue the long-term architecture plan only behind independent correctness
   and recovery gates.

Parallel agents are optional only if the user confirms that meaning of
"fan out". The shared `03-main.js` file requires a single integration owner;
parallel reviews/test files can have separate owners without competing edits.
