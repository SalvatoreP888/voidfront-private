# VF-055 verification

VF-055 fixes stationary fighter checkerboards behind the gates and commits
both fleets to the active front. It implements the user's request for fighters
to head to the battle and for both sides to fight with their full fleets.

Application freeze: `bd29b89da859bac8c504896e5d224eeca441fc57`.
Harness freeze: `bd29b89da859bac8c504896e5d224eeca441fc57`.
Baseline: `1a0953d774e5aab6cc25ffec2519a053bfdd579c` (VF-054).
Builder `vf055-1` uses twenty inputs. The standalone SHA-256 is
`edac2347bf117b092e1e065b420cc96eb6fb33c2bc1211aa3a6a1489d40d5b30`
and it contains 1,121,560 characters. Later documentation and evidence commits
leave all twenty game inputs unchanged.

## Cause and resulting behavior

The individual-pilot transit layer replaced moving patrols and assault goals
with stationary, stored square-spiral formation slots. Hundreds of fighters
accumulated behind each gate, outside their own sensors. Fighters that did find
capital targets could also receive a bomber-cover goal instead of an attack
pass. Machine fighters also had a passive foundry-screen goal against capitals. Nearby enemies were still acquired correctly; the ships had never
advanced into acquisition range.

A controlled frozen VF-054 reproduction parked all 320 physical fighters in
80-unit rows, about 8,036 units from the opposing fleet. Their sensors reached
1,350 units for Helios and 1,098 for Veyra. Moving an enemy within those sensors
immediately enabled combat. The original read-only diagnosis is retained in
the release evidence.

New battles save `frontline-v1`. Unengaged ships share strategic contact
selection by team and objective through the existing tactical spatial grid
at five Hz. This is navigation intelligence; each ship's own sensors, firing
solutions, weapon filters and physical projectiles still determine combat.
Approach lanes vary by ship ID and narrow near contact. Fighters without an
enemy sweep a moving patrol; uncontested rear guards are reassigned to the
front. Capital class speeds and turn rates are unchanged.

Active fighters make their own attack passes instead of waiting in a passive
bomber-cover position. Bomber launch windows, fighter threat priorities and
four-second carrier-loss regroup remain. Machine fighters also keep vector
breaks while larger escorts retain their foundry screen. Explicit commands, damaged-capital
repair withdrawals, home staging, laboratory fixtures and committed warp
transfers take priority. All 146 faction/component designs and their paint,
weapons, shields and production limits are unchanged.

## Physical battle and compatibility

The new gate places 160 Helios and 160 Veyra fighters in their old actual
formation slots, then enables the new rule and advances the real engine for
120 seconds. It does not teleport them forward or guarantee weapon hits.
All 320 receive moving forward goals through just two navigation cohorts.
At 20 seconds the two fleets have advanced an average of 2,147 and 1,935 units.
By 40 seconds both fleets have firing ships and live engagements. In total,
156 Helios and 158 Veyra fighters fire, and both sides take physical damage.
This isolated fighter matchup tests participation; it does not rebalance
faction effectiveness or imply equal casualty totals.

All sixteen factions pass both-side frontline checks with legal native
component ships; all fourteen fighter-bearing factions also pass active capital
attack checks with a friendly carrier or large escort present. Fighter, bomber, frigate, cruiser, battleship and carrier
cases retain manual hold/move/attack, withdrawal, staging, transfer and active
sensor-lock priority. Clearing opposition produces moving fighter patrols.

Strategic contact IDs, including cached empty contacts, are committed AI
memory and are serialized. A real checkpoint at tick 1,205 restores the exact
complete save immediately and reproduces the entire saved graph after 120
more ticks. Unknown versions, mismatched rule markers, future decision frames,
duplicate cohorts and invalid sites reject without altering the current game.
An 800-ship host probe checks both legacy formations and new frontline patrols:
probe preparation restores pilot, wing, RNG and navigation memory and cannot
change subsequent goals.

Live VF-054 Helios/Veyra archives resume for 120 more ticks with identical
complete state, battle pixels and minimap pixels. Older VF-053/VF-052/VF-051/
VF-049/VF-048 archive gates remain independent. Old live archives retain their
recorded AI rules; starting a new battle enables frontline commitment. Old
saved setups also start with the new rule, unless explicitly marked classic.
New-rule saves require this release.

## Qualification

The `tools/perf_evidence/vf055-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence))
contains the exact source commits, build manifest, browser settings, raw
measurements and complete command output. Raw slice evidence lives beside it.
The application and harness are frozen before final qualification.

All 51 command gates pass on the frozen game. Historical files remain byte-identical: 439 goldens and prior evidence records. 1 optional hardware/API check is skipped; the raw report states the reason.

Five three-system scenarios run 3,600 ticks with production, relief, real destruction and 30-second debris. Every complete 120-tick portable continuation matches uninterrupted combat.

| Scenario | Initial ships | Final live ships | Peak sampled rounds | Peak sampled wrecks |
|---|---:|---:|---:|---:|
| Mixed | 1000 | 840 | 2126 | 485 |
| Militia | 600 | 357 | 1491 | 680 |
| Capital | 180 | 1593 | 3013 | 510 |
| Machine | 1000 | 1206 | 778 | 1568 |
| Veyra | 1000 | 666 | 2165 | 1001 |

The 1,000-, 2,000- and 5,000-ship comparisons use three alternating pairs, 180 warmup ticks, 180 measured ticks and 60 rendered frames. Autonomous orders replace fixture attack orders, so ships acquire their own sensor targets and use the new frontline rule. The complete JavaScript reference and retained native kernels run identical new content, seed, settings and browser. All nine complete-state, battle-pixel and minimap-pixel pairs match.

| Initial ships | JS simulation, ms/tick | Native simulation, ms/tick | JS render, ms/frame | Native render, ms/frame |
|---|---:|---:|---:|---:|
| 1000 | 22.47 | 19.96 | 12.27 | 11.93 |
| 2000 | 51.38 | 41.80 | 15.05 | 14.72 |
| 5000 | 114.25 | 89.09 | 24.27 | 24.12 |

These are median per-sample mean timings from isolated runs. They compare the same new AI with retained native versus complete JavaScript arithmetic; they are not a speed-gain claim against the previous parked fleets. An earlier cancelled test driver continued running, so timing-sensitive checks were stopped and repeated with only one driver. The first 39 functional gates remain correctness evidence; their wall times do not qualify performance.

Reports: `tools/perf_evidence/vf055-frontline-modular.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), `tools/perf_evidence/vf055-frontline-standalone.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), `tools/perf_evidence/vf055-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), `tools/perf_evidence/vf055-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)), and `tools/perf_evidence/vf055-frozen-fighter-grid-diagnosis.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

Final timing measurements use one Chromium 151 instance at a time, CPU simulation and
software Canvas/SwiftShader settings. They do not qualify hardware WebGPU,
the user's Mac FPS or long sessions beyond the measured windows. Managed
Chromium blocks `file://` navigation here, so standalone checks serve the
identical generated HTML over loopback. No enterprise browser policy is
bypassed. The desktop battle and mobile setup were also visually inspected.

Rollback uses a normal revert of the VF-055 application change followed by
the monolith rebuild; never rewrite history. Keep the VF-054 pinned reference
available for older saves. A rollback cannot continue the new frontline AI rules.
