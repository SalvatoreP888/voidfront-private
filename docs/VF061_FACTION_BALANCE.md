# VF-061 faction balance pass

The pass corrects native battery calibration and engagement distance for Stormglass Assembly, Meridian Loom, and Inertial Court. It preserves their control mechanics and treats shields, interception, separation, and absent salvage as real counters. The data does not establish equal win rates.

Native exotic damage now uses the adjacent saucer battery calibration, `clamp(3 * classDamage / 96, 1, 18)`. Fighters, bombers, and player-built ships retain catalogue damage. Actual linear forces, torque limits, energy, ammunition, cooldowns, and all nine weapon settings are unchanged. The resulting native factors are frigate 1.125, destroyer 2.4375, cruiser 5.3125, battleship 11.25, carrier 1.625, and flagship 16.875. The helper rejects unknown and inherited faction names.

Native engagement range now derives from the longest installed combat weapon, capped by the class range. Periapsis pickup range is excluded. This corrects Stormglass cruiser standoff from `.70 * 2200 = 1540` to `.70 * 1600 = 1120`, and Court cruiser standoff from `.67 * 2200 = 1474` to `.67 * 1450 = 971.5`, before individual pilot modifiers. Their opener ranges are 1100 and 1300 respectively. Court carriers use 1300 rather than parking according to the inactive 1800 wreck pickup radius.

## Measurement

`tools/perf_evidence/vf061-faction-balance.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) retains the real inventory of all 170 native class designs across 19 factions, weapon variants, source hashes for the final runs, seeds, integer fleet counts, unspent budget, initial and final hull/shield/material measurements, surviving carrier fighters, and exotic counters. It contains 120 actual 30-second CPU/Canvas combat observations: six exploratory pre-calibration fights, 36 mirrored cruiser fights, 60 context fights, and 18 close autonomous fights including six exact repeats.

Voidfront has no purchase-price system. The common budget is **initial physical body tonnage**, with different hull prices sometimes leaving unused tonnage. Most cruiser matches use 440 tonnes and two ships per side. Militia spends 374 of 440; the Ancient matchup uses two 790-tonne cruisers against seven 220-tonne Aegis cruisers, leaving Aegis 40 of 1580 tonnes unused. Carrier launches add real fighters after the initial cap; their counts and masses are reported separately. The salvage fixture severs a real Aegis frigate and records its finite wreck mass outside the fleet budget.

Both sides use real powered mounted weapons and working shields. Reinforcements are disabled. Production is disabled except carrier launches. Held fixtures isolate firing and control; autonomous fixtures retain live scans, targeting, steering, retreat decisions, and standoff. Seeds are 61103 and 61117; repeating 61103 produces identical complete outcome rows for all three new factions in both close autonomous placements. Several held outcomes are insensitive to these seeds; carrier outcomes vary.

## Observations

The pre-calibration held cruiser fights left the Aegis reference at full hull and full final shields. After calibration, Stormglass and Court produce substantial transient shield pressure, but do not defeat this shielded, defended reference in 30 seconds. The same held reference also counters several historical factions. Larger numerical damage alone would not solve intercepted hooks or a missing connected pair of tags, so the pass stops at class calibration rather than increasing force caps or replacing the unique weapons.

Close autonomous fights demonstrate actual engagement for all three new factions: Stormglass records 17–22 arcs, Loom emits hooks and records real tension in one placement, and Court records 9–20 point brakes. A 2100-distance autonomous start remains outside the new batteries for much of the 30-second window, exposing approach vulnerability; that result is retained separately from the close engagement check.

Stormglass's clustered fighter fixture records 214 contacts from 89 arcs, compared with 93 contacts from 93 arcs when dispersed. The chain benefit is real and bounded. Loom's carrier fixture records 23 cuts in one seeded placement, with supported hooks and actual tension updates. Court's cut-debris carrier fixtures record 2–5 captures and 1–2 releases of existing wrecks. Its brake-only fighters can stalemate separated stationary targets; this is their utility role, while native bomber/frigate/cruiser rosters carry paired mass tags. These observations do not justify adding generic guns or changing the authored rosters.

The following held-cruiser observations use seed 61103. Each pair is **faction hull fraction / Aegis hull fraction** after 30 seconds; the second placement exchanges teams and starting sides. They are unfinished-match measurements, not win rates.

| Faction | Normal placement | Exchanged placement |
| --- | ---: | ---: |
| Aegis | Reference | Reference |
| Martian | .986 / .252 | .972 / .235 |
| Helios | .926 / .804 | .914 / .612 |
| Nomad | .898 / .811 | .918 / .754 |
| Imperium | .937 / .817 | .922 / .827 |
| Aurora | .913 / .577 | .932 / .566 |
| Militia | .312 / .960 | .553 / .952 |
| Federation | .899 / .636 | .892 / .818 |
| Xenohive | .269 / 1.000 | .300 / 1.000 |
| Machine | .910 / .761 | .882 / .793 |
| Reavers | .381 / .985 | .394 / 1.000 |
| Choir | .356 / 1.000 | .351 / .998 |
| Crystal | .127 / 1.000 | .316 / 1.000 |
| Pirates | .613 / 1.000 | .465 / 1.000 |
| Veyra | .428 / 1.000 | .425 / .997 |
| Stormglass | .341 / 1.000 | .288 / 1.000 |
| Loom | .215 / 1.000 | .222 / 1.000 |
| Inertial Court | .348 / 1.000 | .339 / 1.000 |
| Ancients | 1.000 / .689 | 1.000 / .674 |

Tiny-fighter fixtures show a strong side bias for all three new factions. Mirroring deliberately preserves actual team mechanics; it does not make the teams identical. This pass audits all factions but uses one defensive reference, rather than an all-pairs tournament, and does not predict campaign strength, multiplayer parity, or completed duel outcomes. Exploratory runs preceded source-hash capture and are explicitly marked as such in the evidence.

These measurements preceded the final save/load attribution and causal-history corrections. The recorded calibration, weapon settings, loadouts and engagement rules are unchanged; [release qualification](VF061_VERIFICATION.md) identifies and checks the final source separately.

## Reproduce and guard

`node tools/regress_native_balance.cjs` passes 182 contracts, including all new class ranges, native calibration, full-catalogue custom independence, inherited-key rejection, and the exact hash of all 146 historical stock assemblies. The nine distinct weapon settings and authored loadouts remain unchanged.

With the local modular app served on the harness's configured base URL:

```sh
CHROME_BIN=/usr/bin/chromium VF_BALANCE_PHASE=all VF_BALANCE_CASES=cruiser VF_BALANCE_SEEDS=61103 node tools/regress_faction_balance.mjs
CHROME_BIN=/usr/bin/chromium VF_BALANCE_PHASE=new VF_BALANCE_CASES=autonomous,fighter-swarm,fighter-spread,carrier,carrier-debris VF_BALANCE_SEEDS=61103,61117 node tools/regress_faction_balance.mjs
CHROME_BIN=/usr/bin/chromium VF_BALANCE_PHASE=new VF_BALANCE_CASES=autonomous-close VF_BALANCE_SEEDS=61103,61117,61103 node tools/regress_faction_balance.mjs
```

The browser harness records invariants, roster integrity, mounted engagement, fixed-seed repeat identity, raw outcomes, and a screenshot. It is a reproducible evidence tool; the long measurement bracket is not required in every release gate.
