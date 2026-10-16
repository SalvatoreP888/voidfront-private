# VF067 — Open-space battles and hull lifecycle

**Required software qualification is complete at `fa6f06e`.** The [verification record](VF067_VERIFICATION.md) contains all 157 passing required release gates, both full 900-second soaks, the final 368-check CPU matrix, adverse timings and hardware limits. This guide describes the player behavior; hardware 60 FPS remains unqualified.

## Player behavior

This section describes the original arena-v2 contract. Current new battles use
[VF068 arena-v3](VF068_OPEN_SPACE_ARMADAS.md), which adds larger opposing armadas,
warp arrivals, manual reinforcements and carrier launches. Existing v1/v2 saves
retain the behavior below; the capital and spent-hull rules continue in v3.

V3 Battle and Fleet Studio offer **Open space · Last fleet standing**. The starting fleets meet in a clear, bounded arena; its footprint expands to accommodate their physical hull sizes and formation. The camera and minimap frame that arena. Campaign planets, sites, rocks, capture objectives and interstellar travel are absent. Production, reinforcement waves, Concord arrivals and manual reinforcement placement are disabled. Ships still use their real weapons, component damage, shields, propulsion and collision rules. Paid, finite weapon reserves, including drones, remain available.

The arena counts surviving real fleet actors, excluding wrecks and decoys. New version-2 arenas wait for already launched ordnance, delayed damage and active god strikes, plus every live physical wreck and finite exotic links/payload claims, Sporehost tendons/residues/colonies and Conclave links/boarding, before recording a winner or mutual elimination. Wrecks continue moving and colliding through their ordinary lifetime and fade, including after a released payload's claim has ended. Cosmetic effects, cooldowns and adaptive memories do not delay victory. Completion then pauses the battle. A surviving but recoverable disabled ship can keep a match unresolved; the arena does not award victory from a damage percentage or arbitrary time limit. Manual orders can also prevent an automatic engagement.

Capital line tactics run the existing faction goal first, then shorten excessively distant ordinary firing stations relative to the current contact. Faction approach bearings, maneuver phases and committed attack/break/support behavior remain inputs to that decision. Carriers and other guardian hulls can retain a rear station behind a suitable escort. Fixed weapons and broadsides request an appropriate facing through the existing motion controllers. Heavy hulls still turn through physical thrust and inertia; this is not an instant rotation or movement-speed increase. Fighters and bombers retain their own combat maneuvers.

**Retire spent hulls** in Debris Cleanup enables conservative retirement of irrecoverable remnants. A live physical component hull must have lost all bridge, power-generation and repair-workshop material, with no surviving corresponding component health, before its 15-simulation-second grace period begins. Active hazards, incoming nuclear strikes, travel and valid salvage reservations prevent retirement. Recovering eligibility or gaining a reservation resets the timer. Checks occur once per simulation second, so retirement can occur slightly later than 15 seconds after the physical loss. Drones and decoys are excluded.

Retirement removes the remnant from the live fleet and converts remaining material into a physical wreck without a fresh explosion or impulse. Casualty recording occurs once, with no invented enemy kill; already launched rounds continue. The existing 3–30-second debris setting continues to govern finite cleanup. Under the new lifecycle rule, wrecks remain while real hazards or valid finite salvage reservations exist, then receive a short fade. Reservations include exotic anchors and payload claims and Conclave links and boarding, and Sporehost tendons, residues and colonies, with a living matching owner and unexpired deadline. Re-fracturing a wreck inherits its elapsed cleanup state and hold deadline. Automatic expiry and lifetime changes preserve those active hazards and reservations. **Clear debris now** retains its explicit force-clear behavior, including removal of wreck hazards and pending contact records, without recording another casualty.

Version-2 arenas always apply this safe automatic wreck cleanup, including the operable-engine hazard test, reservation holds and fade after hazards resolve. Turning **Retire spent hulls** off in these arenas disables live-hull retirement while preserving wreck safety and the requirement to resolve physical aftermath. The checkbox remains an explicit opt-in for retiring live hull remnants in an older archived battle.

## Versioned rules and archives

| State | Contract |
| --- | --- |
| Capital line tactics | New V3 battles use `capitalAdvance: 'capital-line-v1'` in player rules and V3 save extras. |
| Spent-hull lifecycle | New V3 battles use `spentHulks: 'spent-hulks-v1'` in player rules and V3 save extras. |
| Historical archives | An absent marker keeps the corresponding historical behavior on load. Loading an old battle does not silently enable retirement. The **Retire spent hulls** checkbox is the explicit opt-in for that battle. |
| Invalid markers | Unknown or disagreeing rule/save markers are rejected. These rules require V3 physical component fleets. |
| Arena configuration | `map: 'open-space'` selects the mode; new arena save extras use version 2 and contain bounds, outcome and completion time. Version 2 requires physical aftermath to resolve and safe automatic wreck cleanup even without the spent-hull marker. Saved active arena god strikes retain their separate version-1 state. |
| Version-1 arena archives | Loading preserves their prior outcome rules and cleanup behavior under their saved lifecycle settings. They are not silently upgraded to version 2; a historically completed version-1 arena may still contain inert wrecks. |

Arena save validation rejects campaign objects, production, escaping live ships, impossible outcomes and completed outcomes with unresolved physical ordnance. A completed version-2 arena additionally rejects live physical wrecks or pending finite exotic, Sporehost or Conclave aftermath. Scene import/export and battle saves must retain their actual rule markers and arena version. Retirement and fade continuation use saved entity fields `spentHulkSince`, `spentHulkRetiredAt` and `debrisHoldUntil`; the latter remains valid for version-2 arena wrecks with live-hull retirement disabled. Reset creates current defaults; continuation preserves the loaded battle's rules. Save/load continuation, malformed-save rejection and checkbox opt-in pass the integrated qualification below.

## Bugs addressed and limits

The reported lifecycle problem has three distinct parts: irrecoverable hull material could remain counted as a living ship; damaged detached engines could retain charge without being able to spend it, preventing cleanup indefinitely; and a wreck held past its nominal lifetime could disappear abruptly when its hazard ended. The retirement test and hazard-aware finite fade target those cases. Intact but disabled bridges, scrammed reactors, surviving repair material and temporarily unavailable propulsion are deliberately insufficient grounds for retirement.

Arena follow-up inspection found another early-completion case: an active physical effect or a released wreck's remaining collision momentum could still alter the surviving fleet after its final opponent disappeared. Version 2 waits for those effects and physical wrecks to resolve before pausing. This changes outcome timing; it does not change the underlying engine physics.

Additional integration fixes address Frontier spawning classes outside its authored roster and a delayed Fleet Studio dialog-close event observed in Windows CI that could interfere with a newly opened Studio session. Their final required regressions pass. The failed preliminary performance run was an experiment-source cleanup problem; its raw failure remains separate from final qualification.

## Measured CPU experiment

The figures in this section describe the earlier isolated experiment. The [final six-case matrix](VF067_VERIFICATION.md) binds the measured code to the released source and retains every paired timing, including adverse cases.

The completed evidence is `_scratch/vf067/agents/perf_evidence/pushdown-final-ab/report.json`, created 2026-10-13, against frozen parent `8ba562cc54e0118ef04d1b45484334524b64c8b2`. It contains **20 samples, 102 passing checks and five matched reference/candidate pairs per scene**, with no recorded browser errors. Each sample measures 60 cold ticks, 120 warm ticks and 40 paused render calls per timing phase. The host was managed Linux on an AMD EPYC 9V74, reporting five logical CPUs, with Chrome 154, CPU simulation and Canvas 2D. No compatible WebGPU adapter was available.

The candidate moves faction-specific escort class rejection ahead of expensive distance/system checks while retaining lazy iteration, candidate order, broadphase coverage and the original eligibility predicates. Synod, Dominion and Frontier consume their appropriate capital classes; Conclave uses its boarding-leader classes; consumers requiring all classes keep the unfiltered path. This is query work reduction, not an actor cap or reduced simulation cadence.

Times below are milliseconds. “Median” is the median of the five warm run means; p95/p99 pool the individual warm calls.

| Dense scene | Warm tick median, reference → candidate | Tick p95 / p99, reference → candidate | Paused render median, reference → candidate |
| --- | --- | --- | --- |
| Synod / Dominion, 2,000 starting actors | 57.604 → 40.377 | 73.5 / 85.0 → 56.7 / 71.3 | 12.048 → 12.555 |
| Free Worlds / Sporehost, 2,000 starting actors | 27.281 → 26.173 | 39.9 / 53.8 → 37.5 / 44.3 | 8.913 → 8.348 |

Synod/Dominion paired tick changes were **−26.00%, −29.91%, −33.43%, −28.36%, −31.84%**; the ratio of median run means improved about 29.9%. Its render changes were +5.93%, +2.41%, +14.25%, −0.39%, +3.02%, and render p95/p99 worsened from 34.7/40.2 to 38.0/42.5 ms. These adverse results remain part of the evidence.

Free Worlds/Sporehost paired tick changes were **−20.90%, +9.96%, −2.67%, −6.96%, +0.91%**. That scatter does not establish a dependable speedup for this matchup. Render p95/p99 changed from 30.3/32.0 to 30.1/33.6 ms. Both variants ended with the same actor counts: 1,997 for Synod/Dominion and 2,000 for Free Worlds/Sporehost. The checks include matching complete initial/future saved-state fingerprints and uncropped battlefield/minimap pixels for these frozen scenarios.

The earlier render-only candidate was rejected for general integration because its benefit was inconsistent and Synod tails worsened. Preliminary failed and adverse experiments remain in the evidence directory. The final escort experiment does not qualify all VF067 gameplay changes together, other fleet sizes or distributions, all factions, long battles, native GPU behavior, or sustained displayed frame rate. CPU ticks and paused Canvas render calls are separate measurements; they do not establish 60 FPS.

## Qualification record

The clean final release at `fa6f06e54531ab730cdbb79deeafacf58f955ab9` passes all 157 required suite invocations. Both 2,000-ship soaks completed over 900 real wall seconds with zero failures/skips and exact saved-state, 120-tick future and minimap continuation. The known historical Linux golden mismatch remains a separate failed audit. Portable transient battlefield pixels remain unequal. Both builds pass the 184 arena and 77 lifecycle checks; capital movement, paid firing, commands, historical rules and atomic host/worker rejection are covered. The final matched CPU matrix passes 368/368 correctness/source checks. See [full results and durable evidence](VF067_VERIFICATION.md).

The queued `_scratch/vf067/agents/astra_perf_final` matrix was cancelled before acquiring the browser lock when this aftermath change became necessary. Its `UNRUN.json` records exit 143, no active processes and only a preparation gate. No browser measurement ran, and that directory supplies no performance qualification. Its cancellation record is retained separately from the completed final-source matrix in `astra_perf_final_v2`.

## Rollback

Export and retain battle saves before changing versions. Restore the complete source and generated build at `8ba562cc54e0118ef04d1b45484334524b64c8b2` to return to the pre-VF067 fleet/editor version. Implementation commits are `6265d12`, `a045a7a` (CI) and `fa6f06e`; the verification update changes no runtime code. Keep save copies containing the new markers and arena state for a compatible version; do not delete markers to force them through an older loader. Opting an old archive into retirement changes its subsequent battle history, so retain the original archive if that continuation matters.
