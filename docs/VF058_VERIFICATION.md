# VF-058 verification

VF-058 fits twelve additional physical weapon families to all 146 stock component designs and exposes them in the Shipyard. Faction hulls, paint, armor, room footprints, propulsion and existing specialist weapons remain available. Reset sector starts the latest arsenal; existing saved battles keep their recorded loadouts and reinforcement version.

Application freeze: `1a684f310d93dd45c4f7aac9da972c370c46c0b4`.
The first 28 gates use harness freeze `91d82d33fbae1b0fb6b1d14e62dec9fc2fe868fd`. The corrected original-cannon evasion gate uses `556934d8295bb9787f22875b689ad2b07d515c7f`. The final scale/sustained gates use `1e7f87476eabc569d8720f8542ebdf81e9bfc886`, adding the shake-free comparison against actually resumed VF057 archives. These are harness-only corrections: all application inputs remain unchanged.
Final 109-input harness/application fingerprint: `894e7ba29b984a5d8ccdba8c8f947985913c9a414c494b2e7bff54fbfd955fef` (SHA-256 of sorted compact JSON path/hash map).
Standalone: 1,177,097 characters; SHA-256 `bf1f34bb1467c8217dbb965a5ec7e3fe3c9b398e764fd734163c95bb5a688636`.
All 22 tracked build-manifest inputs match a fresh build. Later documentation commits do not change this freeze.

## Weapon behavior

| Component | Actual behavior |
|---|---|
| Twin-burst autocannon | Two physical slugs share salvo damage |
| Flechette scattergun | Three narrow-fan physical needles share salvo damage |
| Ion disruptor | Shield pressure and temporary local system disruption |
| Thermal plasma projector | Slow bolts ignite the hull patch they hit |
| Prism shard accelerator | Armor penetration and physical impact fragments |
| Coherent cutting beam | Short ray, occluded by friendly hulls, wrecks and terrain |
| Heavy coil penetrator | Stronger penetration with deliberate firing cadence |
| Breaching torpedo rack | Slow unguided torpedo and small local blast |
| Caustic pod organ | Corrosion on surviving components at the physical impact |
| Phase-shear lens | Paired converging discs with stronger shield pressure |
| Phase convergence chamber | Charged triple converging discs with local heavy blast |
| Split-pulse projector | Two narrow energy pulses share their damage budget |

Kinetic guns and biological pods retain ammunition requirements. Energy-only weapons require working power and mount support; the refit does not add ammunition dependence. Weapon rooms can fail independently, and real repairs restore them. Scatter divides existing damage rather than multiplying it by the pellet count. Stock refits occupy existing mounts rather than adding a second set of guns.

Native human fighter beams and Kestrel seekers remain available. Their physical primary receives 20% of the same powered beam-burst budget, held in a finite saved reserve and spent only through real firing lanes, aim and cadence. Capital banks use the actual nearest support component and stop when it fails. Guardian/Imperium point defense, original specialist batteries, Ancient capacitors, Veyra charging and guidance, carriers and production remain present. The refit changes intended weapon tradeoffs; it does not claim identical new-battle balance.

## Faction refits

| Faction | New component emphasis |
|---|---|
| Aegis | Twin bursts and cutting beams |
| Martian | Heavy coil penetration |
| Helios | Plasma and breaching torpedoes |
| Nomad | Flechettes and breaching torpedoes |
| Imperium | Twin bursts and cutting beams |
| Aurora | Ion disruption |
| Militia | Flechettes and breaching torpedoes |
| Federation | Ion disruption and breaching torpedoes |
| Xenohive | Caustic pods and plasma |
| Machine | Heavy coil penetration |
| Reavers | Breaching torpedoes and flechettes |
| Choir | Ion disruption |
| Crystal | Prism shards and heavy coil penetration |
| Pirates | Flechettes and breaching torpedoes |
| Ancients | Cutting-beam support and heavy coil penetration |
| Veyra | Phase lenses, convergence chambers and split pulses |

Remaining generic rails/missiles in class-specific presets use the coil/torpedo refits. Existing faction specialist arsenals are retained. The inspector appends fitted refit names to specialist readouts; Shipyard descriptions identify actual physical behavior. Desktop and mobile Shipyard views were rendered and inspected.

## Compatibility and preservation

`arsenal-v1` is recorded consistently in rules and portable scalar extras. Unknown, inconsistent or invalid markers reject before battle mutation. Markerless archives retain the historical stock generator and reinforcement loadouts. New weapons, physical rounds, damaged mounts, beam visualization and interceptor reserves survive exact 120-tick portable continuation. Invalid reserve values reject atomically.

The pure arsenal gate performs 1,026 assertions. It compares all 146 original presets with frozen VF-057, then checks each refit for exact part positions/rotations/footprints, casing HP, mass, idle power, generation and every compiled voxel/material/role/density/weapon-support grid. Nonweapon rooms and thrusters match exactly; full-power component output is unchanged.

The movement/performance core, asset designs, pacing, warship damage rules, Veyra specialist module, frontlines, damage presentation, teamwork, SaveCodec, steering kernel and dependency lockfile are unchanged from frozen VF-057. Existing golden datasets were not rewritten.

## Qualification

The command matrix covers nine pure gates, both rendered arsenal builds, Shipyard/V3, all factions and tactics, thrusters and their native bridge, portable and specialist saves, independent impacts and ordered kernels, presentation/teamwork, reinforcement UI, wide fronts, pacing, Veyra and fully armed warship combat. The completed 29 functional gates are followed by the source-bound scale and sustained gates below. One explicit damage-presentation hardware-WebGPU check is unavailable.

Both modular and standalone arsenal gates pass 51 checks, including natural stock firing for every faction/class on both teams (292 cases), all twelve physical families, blocking/repair/ammo behavior, actual native fighter refits and existing weapons, exact saved reserves, malformed-save rejection, and desktop/mobile Shipyard controls.

The large-battle gate passes all 49 checks. For each of three repetitions at 1,000, 2,000 and 5,000 ships, actual VF057 produces the checkpoint and uninterrupted reference. Reloading that archive in VF057 retains the complete physical state/minimap; the candidate then matches both complete state and actual resumed battle/minimap pixels. Only the established derived `_staticMark` scratch field is excluded. An original custom-laser archive additionally matches actual shield/hull impact-family telemetry, physical state and both painted images.

Fresh refitted battles run the same requested fleet sizes with real rounds, valid native kernels, finite actors and an exact roster. Every repeat has the same final ship/round/wreck counts within its own refitted scenario. Actual served entry/scripts remain frozen before/after, and each command guards local source hashes.

| Requested ships | VF057 original ms/tick | Fresh refit ms/tick | Fresh refit render ms/frame |
|---:|---:|---:|---:|
| 1,000 | 20.34 | 19.41 | 12.76 |
| 2,000 | 38.59 | 42.72 | 18.04 |
| 5,000 | 88.70 | 90.43 | 24.94 |

These are medians of three software CPU/Canvas trials after 180 warmup ticks and over 180 measured ticks/30 rendered frames. Weapons deliberately change evolving battle work, so the table is diagnostic, not an identical-work speedup or performance-regression verdict. Archived runs additionally include complete native-cache reconstruction and are not warm player-loop throughput comparisons.

The sustained gate passes 66 checks over 3,600 real simulation ticks in each of five scenarios: mixed (1,000 starting ships), Militia (600), capitals (180), Machines (1,000), and Veyra (1,000). All retain three-system combat, actual weapons/damage/wrecks, carrier production, capital relief and exact complete 120-tick portable continuation after a faction/edition reset. Peak packed memory is released by reset/load. Final live ships are 873, 405, 1,635, 1,048 and 663 respectively; all reach relief wave two. These accelerated deterministic ticks are functional stress coverage, not a 15-minute wall-clock qualification.

All **31 command gates complete successfully**: 2,897 logged PASS lines, zero logged FAIL lines and one explicit unavailable hardware-WebGPU check. Pure aggregate checks such as the 1,026 arsenal and 888 component assertions are reported separately and are not inflated into the logged-PASS count. All guarded application/harness inputs remain frozen within each completed gate.

A separate correctly source-labeled CPU/Canvas player-loop smoke starts with 2,000 ships and runs for **180.06 real wall-clock seconds**, advancing 56.25 simulation seconds. Six bounded 30-second windows retain finite actors, exact rosters and healthy native kernels with no unexplained fallback. Actual production creates new ships and real combat produces damage and wrecks. The final archive restores complete state immediately, continues exactly for 120 ticks, preserves the tactical minimap and releases packed memory on reset/load. The battle canvas differs after reload because transient flashes are intentionally unsaved; that existing behavior is separately proven by the VF057 self-reload comparison above.

This smoke is explicitly nonqualifying for a 15-minute soak or gradual-leak proof. Early/late instrumented step medians are 42.14/31.18 ms while the median ship count drops from 1,288 to 967; these changing workloads do not establish a speed gain. The longer 900-second soak remains in CI. A prior incorrectly labeled smoke invocation was stopped; only the completed report bound to the actual source commit is used here.

## Reproduce

Serve the modular app and an archive of VF-057 (`0a89311e9e668993c1f09c8869b42c3568de55e2`). Set `CHROME_BIN` to a compatible Chromium executable when needed.

```bash
node tools/regress_armaments.cjs
VF_BASE_URL=http://127.0.0.1:8758/ node tools/regress_armaments.mjs
VF_BASE_URL=http://127.0.0.1:8760/ VF_APP_PATH=Voidfront_Ancients_Ascendant.html node tools/regress_armaments.mjs
VF_BASE_URL=http://127.0.0.1:8758/ VF_ARMAMENT_REFERENCE_URL=http://127.0.0.1:8759/ VF_BATTLE_SIZES=1000,2000,5000 VF_REPEAT=3 node tools/regress_armament_scale.mjs
VF_BASE_URL=http://127.0.0.1:8758/ VF_SUSTAINED_TICKS=3600 VF_SUSTAINED_KINDS=mixed,militia,capital,machine,veyra VF_EVIDENCE_NAME=vf058-sustained.json node tools/regress_v2_sustained.mjs
# New-arsenal player-loop smoke; explicitly not a 15-minute qualification.
VF_BASE_URL=http://127.0.0.1:8758/ VF_SOAK_SECONDS=180 VF_SOAK_SHIPS=2000 VF_SOAK_OUTPUT=/tmp/vf058-battle-smoke.json node tools/regress_battle_soak.mjs
# Extended reproduction: use VF_SOAK_SECONDS=900 (or 1800).
python tools/build_monolith.py --check --manifest /tmp/vf058-build-manifest.json
```

CI adds the pure arsenal gate, both rendered builds, source-bound archived/updated 1,000/2,000-ship battles and VF058 evidence upload patterns. The existing long soak and historical parity steps remain; historical-only comparisons explicitly select old arsenal rules.

## Limits and historical audit

Hardware WebGPU is unavailable in this cloud browser. CPU/Canvas coverage does not establish hardware-GPU performance or a universal absence of regressions. More projectiles and deliberately different weapon effects mean updated fleets do different evolving work: timings are load diagnostics, not an identical-work optimization claim.

The separate historical `regress_impact.mjs` audit still reports four failures against an older tracked rounds fingerprint: the ordinary/overflow fingerprints differ and a final-tick journal fixture contains no impact to drop/replay. Running the same audit against unchanged VF-057 reproduces the same four failures. These are not counted as successful qualification gates, and the historical golden was not changed. Current independent physical-impact/kernel gates and exact frozen-VF057 archive continuation provide the relevant evidence for this update. 

Two isolated Veyra UI expectations were updated to assert the refitted parts/names while keeping original emitters in the isolated physics fixture. The historical single-cannon evasion oracle now explicitly uses its original arsenal: slower refit rounds missed without triggering the expected dodge. Fully armed fleet tests retain the refit. Its original active-evasion checkpoint and exact continuation remain mandatory. 

Two stopped scale diagnostics matched complete physical state and minimaps but differed in battle pixels. The first enabled wall-clock camera shake; the second isolated the existing omission of hit flashes from saves. An unchanged-VF057 self-reload reproduced the visual difference (364 pixels in the 1,000-ship probe), while resumed VF057 and resumed candidate produced identical painted images. The final fixture disables the existing shake option on both scenes, requires exact uninterrupted/reloaded physical state, and compares actual resumed battle/minimap pixels between versions. No actors, effects or physical work are removed. 

One initial invocation of the kernel gate omitted its required evidence filename; it was corrected and rerun before qualification.
