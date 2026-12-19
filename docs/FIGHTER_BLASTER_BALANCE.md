# Fighter blaster balance

Fresh V3 fighters use one small physical blaster based on the Free Worlds Coalition's Sting Dart Cannon. They have no beam laser, missile rack, torpedo, boarding weapon or additional native interceptor arsenal. Stock, custom, carrier-produced and Conclave drone fighters share the same rule. The two factions without fighters keep that restriction.

| Per mount | Coalition reference | New fighter blaster |
| --- | ---: | ---: |
| Damage | 7 | 4 |
| Fire interval | 0.22 s | 0.60 s |
| Nominal damage per second | 31.82 | 6.67 |
| Rated range | 950 | 650 |
| Armor penetration | 0.35 | 0.15 |
| Projectile speed before existing pacing | 1,150 | 1,150 |
| Physical projectile mass | 0.005 | 0.005 |

The new mount retains the reference's orange bolt appearance. Damage and cadence reduce nominal damage per second by about 79%; heat, support loss, evasion, obstruction, shields and ammunition affect actual outcomes. This is a fighter balance change, not an all-faction win-rate certification.

The blaster spends one real ammo unit and one unit of weapon energy per successful shot in the current physical combat rules. Its projectile has finite travel time, a range-derived lifetime, material/shield contacts and conserved recoil. It has no guidance, splash, corrosion, fire, shield disruption or beam damage.

## Physical designs and editing

`VFComponents.fighterRefit` replaces the first offensive mount with one forward-facing blaster. Remaining weapon casing becomes real armor. Every occupied hull cell is retained; names, faction identity, non-weapon rooms and connected silhouettes remain intact. Fighters that previously lacked ammunition receive a physical store within existing armor cells when space permits. Unarmed designs remain unarmed.

All 23 stock fighter designs remain connected, powered and supplied. Other ship classes retain their exact authored/refitted blueprints. Carrier and auxiliary production use the same authoritative spawn path. Conclave repair drones retain their finite, power-dependent repair service; their new blaster does not grant frequency-beam adaptation.

Shipyard shows only the permitted weapon for fighters and rejects placing a second mount. Loading an older fighter design into the current editor refits its actual parts. Deploying an imported design also applies the same rule, so editing a blueprint file cannot restore multiple guns or missiles in a current-rules fighter. Other ship classes retain the full weapon catalogue.

## Saves and activation

The rule is saved as matching `fighterBlasters: 'fighter-blasters-v1'` markers in authoritative V3 extras and player rules. The host and canonical import worker reject unknown, disagreeing or incompatible markers before replacing a battle.

Unmarked historical battles retain their stored weapons and exact continuation. Reset the sector or start a fresh V3 battle to use the new fighter balance. Explicit historical configuration rules retain their original armaments.

## Verification

Core **56/56**, smoke **75/75**, compatibility **38/38 required**, and **143 targeted browser checks in each build** passed. Compatibility separately retains the unchanged historical VF048 Linux golden mismatch; two inner WebGPU checks across these profiles were unavailable. Windows CI is still running; a new full release profile and hardware GPU/60 FPS qualification are not claimed. The actual 44 ordered runtime inputs and generated application match committed gameplay candidate `02e31208b020fc892a01cc38e2d2dc77e69a97e9`; compatibility ran on `d1d0f478e4ac145a389fbf812b2ecd110b5a48e1`, which only adjusts historical test scopes. Targeted coverage exercises actual firing for every fighter faction, finite ammo and physical damage, launch momentum, autonomous approach, carrier production, custom imports, marked save/future continuation, editor restrictions and atomic rejection. The generated standalone comes from modular source.

Software CPU/Canvas checks do not establish hardware GPU performance or sustained 60 FPS.

The `tools/perf_evidence/fighter-blaster-qualification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) retains 291 original report/log/screenshot files, including full marked checkpoint/future graphs. Its reproducible gzip/base64 payload is 142,309,042 bytes before compression. Independent decoding verified each original byte count/SHA-256 and the source hashes against committed blobs. Reference archives are excluded but their exact commits remain in run records.

Earlier failed development runs exposed missing extracted-helper dependencies and outdated legacy weapon assumptions; no assertion or golden was deleted. Compact-geometry and faction/refit weapon fixtures hold armaments fixed under legacy rules. Current-mode firing, power, ammo and attack-pass assertions check the actual physical blaster.

This was checked on managed Linux, Node 24.19.0 and Chromium 154.0.8037.57 using CPU simulation and Canvas rendering. Actual unavailable GPU checks remain separate from suite passes. These are source-bound correctness observations and nominal weapon calibration, not universal faction balance or performance guarantees.
