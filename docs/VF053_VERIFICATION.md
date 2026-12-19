# VF-053 verification

This release corrects the requested capital durability and fighter movement.
Fully armed warships retain their working systems through sustained fire, and
fighters make repeated attack passes and use mounted thrusters to dodge
incoming collision courses. All factions retain their distinct silhouettes,
paint and arsenals. New combat outcomes intentionally change; previous saved
battles continue under their original rules.

Frozen application inputs: `8f9568d987f4a8db51895f9100af43b74f032a70`.
Final test harness: `7379b3b28af278bf3fff050c5db19a45126f36db`, with identical
application inputs. Frozen VF-052 reference:
`7c584fff0f8a1b42e043a1ff24682bbb0bdac753`.
The standalone uses eighteen inputs and builder `vf053-1`; SHA-256 is
`9115d68b71c33026c8c3e32a3a01703d197c5275bf8eea23e0b6af7d3a08d305`.
Documentation and evidence commits leave these game inputs unchanged. The
release report preserves each run's actual source stamp and proves that its
application inputs match the final candidate.

## Cause and correction

The earlier four-hit hull test did not exercise a capital's full opposing
arsenal. Fully armed VF-052 mirror duels could lose their only bridge, reactor
connections and useful thrust within four seconds, despite substantial rated
HP remaining. A construction cell represents more hull than an old artwork
voxel; the old damage footprint could remove whole critical assemblies.
Minimum integer wear also amplified a beam split into many low-energy ticks.

The new saved `warship-v1` rule adds the following HP multipliers to each
faction's existing `heavy-v1` definition. Fighter and bomber HP, weapon energy,
shield capacity, movement pacing and weapon cycles retain VF-052 values.

| Class | Additional rated hull multiplier |
|---|---:|
| Frigate | 1.2× |
| Destroyer | 2× |
| Cruiser | 3× |
| Battleship, carrier, flagship, bastion | 6× |
| Spear | 4× |

Damage footprints on reinforced construction hulls account for construction
cell scale. Fractional material wear accumulates until it removes an actual
integer cell unit; supplying the same energy in tiny beam pulses no longer
creates additional material damage. Saved fractional credit survives loading
and supplied full repair clears it. Reactors, control rooms, guns, engines,
structure and connections have calibrated casings and remain destructible.
Cutting hits, overwhelming damage and connected-section breakup remain real.

Cruiser and larger stock blueprints gain a second independently damageable
bridge where a separated, connected interior location fits. Four existing
structural cells become that bridge. The occupied outline and every existing
weapon, engine, shield and hangar placement remain. The Shipyard exposes a
mutable copy of exactly the blueprint used for stock spawning. All 138 faction
designs pass outline, functional-placement and validity checks; both-side
spawning checks cover 276 assemblies. Custom designs retain their own layouts.

Ordered fighter attack passes previously fought the capital-avoidance force
and settled at its boundary. Breakoff and approach goals now clear that
boundary, with faction doctrine differences retained. Both ordered and
autonomous pilots return for repeated passes.

Tactical agile fighters forecast hostile ballistic and guided flight lanes up
to 1.4 seconds ahead. A shared swept spatial field is built once per physical
tick and queried locally; the exhaustive comparison gate verifies candidate
coverage against scanning all rounds. Pilots commit briefly to a lateral
evasive direction and apply real mounted thrust. Acceleration, mass, torque,
collisions and hit detection remain authoritative. Friendly, spent,
intercepted and receding shots do not trigger evasions. Explicit Hold orders
remain stationary, and disabling agile/tactical behavior is honored. Evasion
memory is saved and consumes no additional random numbers.

## Fully armed duel results

These CPU simulations use actual mounted weapons, shields, physical rounds,
damageable construction and piloting. No direct-hit substitute supplies the
duel's damage. The seed is 79321, the normal starting distance is 1,000 units,
and the observation window is 150 simulated seconds. The Ancient flagship
fixture starts at 1,600 units. A disable is the first loss of useful engine or
weapon output on either ship; death is the first destroyed ship. A dash means
the event did not occur within the window, not unlimited survival.

| Duel | VF-052 death / disable, seconds | VF-053 death / disable, seconds |
|---|---:|---:|
| Aegis battleships | 4 / 4 | 91 / 91 |
| Machine battleships | 12 / 12 | — / — |
| Imperium battleships | 8 / 8 | — / — |
| Federation battleships | 4 / 4 | 139 / 139 |
| Aurora battleships | — / 4 | — / 55 |
| Xenohive battleships | 7 / 6 | — / — |
| Martian battleships | — / 4 | — / 45 |
| Helios battleships | 6 / 5 | 123 / 123 |
| Aegis versus Imperium battleships | 12 / 4 | 106 / 106 |
| Machine battleships, flank start | — / 4 | — / — |
| Aegis cruisers | 12 / 6 | 64 / 33 |
| Ancient flagships | — / 64 | — / — |

Both Aegis, Machine, Imperium, Federation and Aurora mirror battleships retain
working engines, guns and cores at 30 seconds. Damage and genuine casualties
remain. Modular and generated standalone run the same twelve duel gates.

The fighter comparisons below switch between classic and tactical pilots on
the same candidate and hull rules; they are not a pinned VF-052 binary
comparison. In the isolated 60-second ordered flight fixture, the classic
pilot covers 534.9 units and the tactical pilot covers 4,477.5, with a
post-warmup minimum speed of 40.5. Autonomous tactical passes cover 5,398.7 units
with an average speed of 89.8; the longest interval below 10 units/second is
0.183 seconds during an inertial turn.

A real capital volley kills the classic ordered pilot in 2.02 seconds. The
tactical pilot physically evades it with zero impacts and unchanged fighter HP.
Rapid point defense still hits: the isolated volley records one impact instead
of two. A 24-fighter attack against the capital's complete arsenal records 89
evasive commitments and actual casualties, with one fighter surviving the
120-second window. That battle records 309 total impacts versus 399 with the
classic pilot; these include outgoing impacts and are not a count of shots
received by fighters. A fighter explicitly ordered to Hold makes no evasions
and dies to the real heavy volley at 3.58 seconds.

## Compatibility and retained mechanics

Archives lacking `warship-v1` retain VF-052 or their earlier damage and pilot
rules. The frozen VF-052 gate captures a live armed Imperium duel, loads it in
the new release and reproduces 120 further ticks with an identical complete
state fingerprint. New saves include fractional wear and an active evasive
turn; their 120-tick continuation also matches exactly. Unknown combat rules
and malformed wear reject atomically. Historical setup normalization remains
compatible, including setup requests that are normalized into V3 construction.

The release report proves the original bodies of movement/contact helpers,
wide hull tracing, projectile impact, shield absorption/recharge, base faction
definitions, Terran battery launch, escalation and beam tracing are identical
to VF-052. The asset, component-core, battle-pacing and performance-core
modules remain byte-identical. All historical golden and evidence files stay
unchanged. Fixed 1/60 time, AI/steering cadence, three ordered contact passes,
shot ordering, full offscreen battles, actor/projectile storage and debris life
remain. Crew, production, relief, supply, refit, warp-anchor capture and arrivals,
manual controls, faction abilities and custom component ships retain their
existing gates.

## Qualification

All **45 final local runs pass**: 33 primary runs and 12 sustained, scale,
host-bridge and standalone runs. They report 3,414 passing assertion lines and
one expected unavailable-WebGPU-adapter skip in the Alpha hardware probe.
The release report binds 31 raw reports to the frozen application inputs and
records complete outputs, commands, environments and hashes. All 373 historical
golden/evidence files remain byte-identical.

Four three-system battles run 3,600 ticks (60 simulated seconds) with production,
reinforcements, all physical weapons, damage, destruction and 30-second debris.
Every physical state stays finite and every roster check passes. All four
complete 120-tick portable save continuations match uninterrupted combat.

| Scenario | Initial ships | Final live ships | Peak sampled rounds | Peak sampled wrecks | Continuation |
|---|---:|---:|---:|---:|---|
| Mixed | 1000 | 905 | 1839 | 498 | Exact |
| Militia | 600 | 359 | 1494 | 609 | Exact |
| Capital | 180 | 1704 | 2325 | 257 | Exact |
| Machine | 1000 | 1219 | 712 | 1546 | Exact |

The existing component, thruster force/torque, contact motion/recovery,
voxel-impact, faction weapon, pilot, doctrine, formation, sandbox, specialist,
save, spatial, roster, telemetry and Alpha suites pass. All 138 designs spawn
correctly on both sides. Visible Shipyard editing/deployment, saves, setup,
both-side faction/reinforcement controls and narrow-screen workspace flows
retain their interaction gates. Desktop and mobile anchor screenshots were
also inspected; browser-error checks stay clear.

The 1,000-, 2,000- and 5,000-ship fixtures use three alternating native/full-JS
pairs, 180 warmup ticks, 180 measured ticks and 60 rendered frames at
1,280×800/DPR 1. All nine complete-state, battle-pixel and minimap-pixel pairs
match exactly. The largest checkpoint contains 4,938 live, engaged ships.
The table reports the median of three per-sample mean timings; raw records
retain every sample, allocation count, fingerprint and backend status.

| Initial ships | Full JS simulation, ms/tick | Native simulation, ms/tick | Full JS render, ms/frame | Native render, ms/frame |
|---|---:|---:|---:|---:|
| 1000 | 18.60 | 14.01 | 10.39 | 10.23 |
| 2000 | 37.24 | 25.92 | 11.86 | 11.53 |
| 5000 | 86.92 | 62.96 | 18.57 | 18.99 |

Host packet preparation, mocked recovery and actual compiled host steering
also pass. The hardware WebGPU adapter is unavailable on this runner and is
reported as a skip, not a hardware pass. The modular and standalone combat
reports contain every duel trace and fighter observation; sustained and scale
reports retain complete continuation and state/pixel fingerprints.

Raw reports: `tools/perf_evidence/vf053-combat-modular.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf053-combat-standalone.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
`tools/perf_evidence/vf053-sustained.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)) and
`tools/perf_evidence/vf053-scale.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

Native/complete-JavaScript comparisons use identical new `warship-v1` content.
They establish state and painted-pixel fidelity of the backend, not equality
with the intentionally different VF-052 balance. Measurements use local
Chromium 151 with software SwiftShader and CPU simulation. They do not qualify
hardware GPU FPS. These short fixtures and one-minute sustained battles do not
establish hours-long memory behavior, every custom construction, every faction
pair/seed or every historical save. Local results do not establish remote
GitHub Actions status.

## Reproduce and rollback

Use the source-bound commands, environments, complete outputs and raw report
hashes in `tools/perf_evidence/vf053-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
The existing repository Chromium/Puppeteer workflow is used because the browser
plugin is unavailable. Serve the candidate modular application, root standalone
and frozen archives separately. Run one browser suite at a time.

Representative commands, with the servers from the recorded environment:

```sh
node tools/regress_combat_refinement.cjs
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:53041/ VF_COMBAT_REFERENCE_URL=http://127.0.0.1:53042/ node tools/regress_warship_combat.mjs
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:53041/ VF_COMPONENTS=1 VF_EDITION=v3 VF_SUSTAINED_TICKS=3600 node tools/regress_v2_sustained.mjs
python tools/build_monolith.py --check
```

CI includes the pure combat gate, fully armed modular/standalone combat gates
and the pinned VF-052 archive in addition to the existing suite.

Start or reset a battle to enable the new rules. Opening an older battle
continues its original rules. For rollback, revert all VF-053 commits in
reverse order on a normal branch, rebuild and qualify the restored VF-052
application, then merge normally. Do not rewrite main. Keep `warship-v1` saves
with a release that understands their damage and pilot state.
