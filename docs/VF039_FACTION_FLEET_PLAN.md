# VF-039 — Faction and fleet cleanup plan

Prepared before gameplay implementation. Baseline:
`096a014f8045c076a6f94ac3fb5da8bc8e7bf4fc` (VF-038).

The goal is a coherent, reliable roster for every faction and more deliberate
ship formations, while keeping large battles, physical weapons and individual
pilot intelligence. The original plan was written before gameplay edits;
the checklist and execution record below now report the completed local work.
Remote workflow completion and hardware GPU validation remain separate.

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

- [x] Pin/archive the baseline and create a faction-by-hull coverage report.
- [x] Check definitions after repeated faction switches and in different orders;
      derived-stat caches must not leak one faction's values into another.
- [x] Check opening fleets, taskforces, direct/manual deployments, production,
      trials and specialist placement against each faction's roster rules.
- [x] Check names, weapon descriptions, shields, crew counts, model style and
      physical hardpoints for every allowed hull.
- [x] Exercise real faction-selector changes, not just fabricated ship objects.
- [x] Capture current guard/escort goal collisions and manual-order behavior.

Source review priorities: the shared human-definition cache is checked before
the Imperial capital override; faction restrictions exist in multiple places;
Concord's configured battery counts differ from the generic mount plan;
guard and escort offsets repeat for larger groups. Each needs a reproduced
case before being described as a verified defect.

Deliverable: an executable all-faction regression matrix and retained findings.

### B. Faction consistency fixes

- [x] Correct reproduced definition/cache problems without inventing new stats.
- [x] Use one roster decision for spawn and player-facing deployment controls;
      specialist variants retain their faction/side restrictions.
- [x] Keep Militia fighter-to-cruiser only, Concord without strike craft and
      Ancients capital only, including alternative deployment entry points.
- [x] Ensure configured batteries have real supported hull mounts. Any restored
      battery changes are explicitly documented as gameplay bug fixes.
- [x] Make unavailable actions disabled or clearly explained, and make the
      selected faction's description/weapon summary consistent with real ships.
- [x] Review all remaining faction/hull rows; preserve healthy behavior.

Deliverable: reproducible fixes with an all-faction coverage ledger.

### C. Stable fleet fan-out and individual pilots

- [x] Replace repeated tactical guard/escort positions with distinct, stable
      slots sized for physical ship radii and anchored to the assigned objective
      or escorted vessel.
- [x] Keep slots stable while unrelated ships spawn, die or receive orders;
      avoid reshuffling an entire fleet on every frame.
- [x] Keep formations local to a system and honor valid warp routes, obstacles,
      retreat, damaged engines and carrier launch behavior.
- [x] Preserve manual move/hold/attack priority and arrival settling.
- [x] Keep committed attack/break phases and individual pilot memory; verify
      that spreading out does not become idle orbiting or left/right jitter.
- [x] Keep Classic behavior available. Tactical behavior changes are intentional
      and validated with role/formation invariants, not falsely described as
      bit-identical to the old tactical state.
- [x] Share host-side goal logic between CPU movement and GPU preparation.

Deliverable: dedicated formation/ship-role regression cases and rendered proof.

### D. Gameplay, visuals and performance gates

- [x] Every faction/hull row resolves to allowed-and-tested or intentionally
      unavailable; no unexplained skipped rows.
- [x] Run faction, pilot, strict save, roster, spatial, weapons and relevant
      specialist checks, one browser suite at a time.
- [x] Preserve the original Classic golden file. Audit the known historical
      discrepancy explicitly; never recapture it to hide a new difference.
- [x] Run sustained mixed, Militia and capital engagements with normal
      production, reinforcements, off-screen combat and camera travel.
- [x] Repeat the 500/1,000/2,000-ship paired timing protocol and a projectile/
      wreck-heavy checkpoint if the new formation bookkeeping is measurable.
      Preserve raw samples and report noisy or slower cases honestly.
- [x] Check modular and rebuilt monolith: meaningful load, faction switching,
      deployment options, selection/weapon/AI details, Classic/v2 and desktop/
      narrow viewports. Browser plugin is unavailable; use installed Playwright.
- [x] Run syntax, diff, workflow and reproducible-build checks.

Correctness uses exact state comparison for unchanged paths and explicit
invariants for intended faction/formation fixes. A changed tactical battle's
winner is not by itself evidence that a weapon or save path is correct.
Hardware WebGPU, other browser engines and multi-hour campaigns need separate
coverage when that hardware/time is available.

### E. Release

- [x] Rebuild the monolith; update the changelog with user-visible changes,
      intentional behavior changes, validation and limitations.
- [x] Add blocking faction/formation checks to CI without suppressing existing
      failures or making unsupported GPU runs look verified.
- [x] Record exact baseline/candidate commits, evidence and remaining risks.
- [x] Commit on `perf/vf039-faction-polish`, fast-forward merge only after local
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

Rollback: revert the VF-039 implementation, generated monolith/manifest and CI
baseline pointer together. Preserve the VF-038 archive and historical golden;
this pass does not change the save schema. Prefer a revert on a new work branch
over rewriting or force-pushing history.

## 4. Follow-up after this release

1. Measure the remaining sustained projectile/targeting/rendering costs on
   actual player hardware and optimize the largest demonstrated hotspot.
2. Add large-battle presets for Militia defense, capital clashes and three-system
   wars with explicit workload counts.
3. Use repeated-seed matchup reports for a separately reviewed balance pass.
4. Continue the long-term architecture plan only behind independent correctness
   and recovery gates.

No parallel agents were used. With no clarification of that meaning of
"fan out", implementation focused on ship formations and used one integration
owner for the shared `03-main.js` file.

## 5. Execution record and evidence

### Revisions and reproducibility

| Revision | Purpose | `03-main.js` SHA256 |
|---|---|---|
| `096a014f8045c076a6f94ac3fb5da8bc8e7bf4fc` | Original VF-038 baseline | `40336bc8cddab7e77481da6ef6cef03f2f7b73af213dd24dedcba53b24ad486a` |
| `db78a1777ce544ac43b10ebe12a8dac06c6b8281` | Faction fixes and stable formation slots | `25d6b960915e39c5a1a271ee65991a21bfdcc05990368c1d06ad098521cd6758` |
| `3879977c0794b175b6a34d69ff4deb7125c259a5` | Reset/disposal cache cleanup; frozen new CPU reference | `4653227bb1d2780a4bd5846307a86de3c5af22948d085273038f10b93aba8a03` |
| `2961385bd870e5a9b6ba73c66508bc75b297f6f2` | Final gameplay source: automatic probe reservation isolation | `3a26efe1509a20f7a95fdaef619687de8a04e477aecf04504e6a26e184c59e31` |

The rebuilt monolith SHA256 is
`202482a105dc4cfd41f206177e7611a66ba167c219fa3e9cf327d4ab418911be`.
`python tools/build_monolith.py --check`, changed JavaScript syntax checks,
workflow YAML parsing and `git diff --check` pass. Later release commits only
add CI gates, documentation and retained evidence.

Evidence records source hashes, browser settings and actual backends. Some
runs were made with uncommitted changes: use their per-variant source hashes,
not just the recorded HEAD. In particular, the first scale run lists
`candidateCommit=096a014...` and `dirtyWorktree=true`, but its candidate source
hash is exactly the subsequently committed `db78a17...` implementation.

### Faction results

The `tools/perf_evidence/vf039-factions-baseline.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
reproduced the cache, deployment and mount contradictions before fixes.
The `tools/perf_evidence/vf039-factions.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) passes with
zero failures and zero skips:

- All 150 standard faction/hull combinations are accounted for: 138 allowed
  and 12 intentionally unavailable. Sixty specialist/ordnance combinations
  check side and faction restrictions separately.
- Real faction-selector changes check opening fleet legality, deployment
  labels, finite definitions, hull/model style, weapon descriptions and real
  mount counts/support. Six-second live engagements observe source firing
  from every one of the 15 factions; this is not a balance matchup study.
- Imperial frigate/destroyer/cruiser/battleship/carrier/flagship HP now remains
  `793/1736/4032/8840/7316/18850` across switch histories, matching the existing
  configured override. The previously cached generic values were
  `728/1568/3584/7616/6608/16240`. Existing Imperial speed/turn/damage overrides
  are likewise restored rather than retuned.
- Concord's frigate, destroyer, cruiser, battleship and carrier now have their
  configured extra physical guns/PD on supported voxels. Fighter/bomber spawn
  and the interceptor trial are unavailable consistently. Militia remains
  fighter-to-cruiser only and Ancients capital only.
- Eight defender refit briefs and faction-specific ship names now agree with
  their kits. Other healthy faction statistics and hull geometry are retained.

### Formation and pilot results

The `tools/perf_evidence/vf039-formations-before.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
captured guard/escort collisions in an intermediate source after faction
fixes but before new formations. It reports only 42 distinct goals for 280
guards (1,473 overlapping goal pairs), and four for 80 escorts (760 pairs).
Its source hash identifies that intermediate version; it predates the later
expanded all-class manual-order checks.

The [final formation gate](../tools/perf_evidence/vf039-formations.json)
passes with zero failures/skips:

- 280 mixed guards have 280 distinct slots, zero overlapping goal pairs and
  a minimum hull gap of 41.385 world units. Eighty strike-craft escorts have
  80 slots, zero overlaps and a minimum gap of 48; offsets follow their host.
- Unrelated fleet changes leave slots unchanged. A returning reassigned ship
  cannot reclaim an occupied slot (281 unique slots, zero overlaps).
- Manual hold/move/attack, retreat and cross-system intent keep priority.
  All ten standard classes execute an actual 120-unit move over 3,000 ticks
  plus 120 drift ticks; each settles within 11 units, below 0.5 speed and with
  zero measured subsequent drift. States remain finite and rosters clean.
- Formation pilot fields survive a byte-stable save/load with no missing
  references in this fixture. The derived cache is cleared on reset, load,
  pilot-mode change and disposal; the save schema is unchanged.
- Existing pilot checks retain committed attack/break behavior and finite
  restored tactical continuation. Allocation uses no additional RNG and
  limits allocation attempts, not ship counts or combat work.

The automatic growth probe initially restored ships but leaked temporary
formation reservations. The `tools/perf_evidence/vf039-probe-before.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
captures that intermediate failure. The [final 800-ship probe test](../tools/perf_evidence/vf039-probe.json)
passes: it exercises the real automatic-trial selection and reprobe path with
a fake engine, restores the live reservation cache before the asynchronous
await, and produces the same later goal hash as a control without a probe.
This proves host isolation only; it runs no compute shader or hardware GPU.

### Correctness and timing: intended changes are explicit

All measurements below use headless Chromium 151 on this machine, CPU movement
and Canvas 2D, fixed seeds/fixtures, a 1440×1000 viewport and unchanged 1/60
integration. They are software measurements, not real-device FPS promises.

The `tools/perf_evidence/vf039-battle-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
against the original VF-038 source retained five 500-ship state differences.
Do not describe that whole run as passing unchanged-state parity. The
`tools/perf_evidence/vf039-intended-difference.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
matches through tick 240 and first differs at the ten-tick checkpoint 250:
a finished attack order returns a ship to its new guard slot; new formation
memory/motion then changes firing angles and contacts. This is intended fleet
behavior. All twenty 1,000/2,000-ship saved snapshots in that run match the old
baseline exactly because those fixture paths have not returned to guard.

| Original-baseline comparison | Baseline median ms/tick | Candidate median ms/tick | Change |
|---|---:|---:|---:|
| 500 ships, five pairs | 7.166 | 7.263 | +1.35% |
| 1,000 ships, five pairs | 15.477 | 16.699 | +7.90% |
| 2,000 ships, five pairs | 33.711 | 33.272 | −1.30% |
| `tools/perf_evidence/vf039-1000-repeat.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) | 16.156 | 16.359 | +1.26% |

The initial 1,000-ship slowdown was not reproduced at the same magnitude in
the second window; all ten repeat-run states match. Preserve both windows.
These samples support neither a speedup claim for this cleanup nor a guarantee
of no cost on every machine or fleet configuration.

The frozen new gameplay reference is `3879977...`, after explicit faction and
formation validation. `tools/perf_evidence/vf039-scale-final.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
compares the final probe-isolation source `2961385...` to that reference: all
six snapshots match, save/load smoke checks pass and finite physics/rosters
remain clean. `tools/perf_evidence/vf039-battle-perf-final.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
also matches both complete states; its single-pair timing is diagnostic only.

`tools/perf_evidence/vf039-steering.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
and `tools/perf_evidence/vf039-steering-final.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
match exactly with two calls per case, including filtered memory, arriving
ships, boundary epsilons, cohort limits and both pilot modes. Canonical motion
inputs isolate the unchanged math from intentional Imperial stat corrections;
synthetic legacy Concord small craft cover math only, never bypass production
roster restrictions. The faction matrix verifies actual configured values.

### Sustained growth and save coverage

`tools/perf_evidence/vf039-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) uses
`3879977...` on both archived reference and candidate servers. Each scenario
runs 7,200 ticks (120 simulated seconds), normal production/reinforcements,
three-system combat, manual transfers, camera travel and the existing 30-second
debris setting. No visual/physics workload is reduced. All 72 saved checkpoints
(36 paired comparisons) and final Canvas pixel hashes match.

| Scenario | Initial ships | Peak ships | Peak rounds | Peak wreck fragments |
|---|---:|---:|---:|---:|
| Mixed | 1,000 | 1,135 | 1,255 | 2,763 |
| Militia defense | 600 | 642 | 626 | 1,258 |
| Capital opening | 180 | 1,642 | 2,462 | 1,350 |

Final saves are byte-stable; post-load counts and 120-tick smoke continuations
remain finite with clean rosters. Existing retired references produce the same
load-report missing counts on both variants (mixed 268, Militia 198, capital
912). This is not a claim that every transient runtime store in those large
saves continues identically to uninterrupted play. The independent strict-save
suite passes continuation in its dedicated fixtures.

The subsequent `2961385...` change only isolates the automatic probe's host
cache and adds its debug hook; final normal CPU battle/save/steering checks
match `3879977...`. The sustained evidence retains its actual earlier source
hash and is not presented as a run of the final revision or an optimization.

### Rendered QA, CI and remaining limits

`tools/perf_evidence/vf039-rendered-ui.txt` (archived; see [archived evidence](RELEASING.md#archived-evidence)) and
`tools/perf_evidence/vf039-faction-ui.txt` (archived; see [archived evidence](RELEASING.md#archived-evidence)) pass in modular
and rebuilt monolith: all 15 visible faction selections/deployment menus,
meaningful page identity, Classic/v2 at 1440/1024/768/390/320 px, readable
faction briefs, no page overflow, Perf keyboard/focus controls and cinema
hide/restore. A rendered 60-second guard flight has 32 distinct finite slots,
zero goal overlaps and no crowded assignments. No page/console errors occur;
six expected `No available adapters.` warnings in the faction UI run identify
the unavailable GPU and visible CPU/Canvas fallback.

`tools/perf_evidence/vf039-cpu-gates.txt` (archived; see [archived evidence](RELEASING.md#archived-evidence)) retain final factions,
formations, pilots, strict save, steering, scale, rounds and battle fidelity,
plus the earlier unchanged-path Militia, Imperial, spatial, roster, telemetry
and Alpha checks. Those CPU gates pass without skips; Alpha has one explicit
unavailable-WebGPU skip. Classic rounds match the accepted VF-038 reference
`bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5`.
The original historical `tools/golden/rounds_cpu.json` stays untouched, with
its pre-existing discrepancy still explicitly advisory in CI. This release
does not claim every historical suite is green.

CI now pins the verified new CPU reference and adds blocking all-faction,
formation, mock-probe, strict-save, spatial and roster gates alongside existing
fidelity checks. `npm ci` still runs in `tools` with its committed lockfile.
Git push verification confirms transport only; remote Actions completion is
not verified through an unavailable authenticated GitHub API.

Reproduce after `cd tools && npm ci`, then return to the repository root and
start candidate plus an archive of the pinned reference on separate ports:

```bash
VF_BASE_URL=http://127.0.0.1:8742/ node tools/regress_factions.mjs
VF_BASE_URL=http://127.0.0.1:8742/ node tools/regress_formations.mjs
VF_BASE_URL=http://127.0.0.1:8742/ node tools/regress_formation_probe.mjs
VF_BASE_URL=http://127.0.0.1:8742/ node tools/regress_save.mjs
VF_BASE_URL=http://127.0.0.1:8742/ VF_BASELINE_URL=http://127.0.0.1:8743/ node tools/regress_steering.mjs
VF_BASE_URL=http://127.0.0.1:8742/ VF_BASELINE_URL=http://127.0.0.1:8743/ VF_REPEAT=5 node tools/regress_battle_scale.mjs
VF_BASE_URL=http://127.0.0.1:8742/ VF_BASELINE_URL=http://127.0.0.1:8743/ VF_SUSTAINED_TICKS=7200 node tools/regress_sustained_battle.mjs
python tools/build_monolith.py --check
```

Run one browser suite at a time. Existing performance runners have historical
default output filenames; use `VF_EVIDENCE_NAME` where supported or retain the
output under a new name before restoring committed historical evidence.
Hardware WebGPU execution/fallback recovery, other browser engines, multi-hour
campaigns, dense moving-carrier screens for every hull mix and repeated-seed
balance matchups remain untested combinations. Browser plugin is unavailable;
installed Playwright was used for rendered QA.
