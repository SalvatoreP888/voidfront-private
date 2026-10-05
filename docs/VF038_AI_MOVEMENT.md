# VF-038: preserve steering, reject impossible neighbors earlier

The optimization removes unnecessary neighbor calculations inside
`steeringVelocity`. It preserves individual pilots, their decision cadences,
steering smoothing, formation order, fixed 1/60 physics, all existing weapon
and collision behavior, fleet growth rules and visual quality. No ship,
projectile or gameplay event is dropped to meet a frame budget.

## Reference and measurement identity

- Baseline: `7cd1ba0e29fb894e18d8b561ccaaa62065c4b748` (accepted VF-037).
- Candidate implementation: `b97ff6d06512faffae95c535d78f62c585aebd06`.
- Baseline main source SHA256:
  `b7d759a57fac26d6275d9e30a9990a24ba14297b1bc01f1ef081d37bd55e6fd7`.
- Final candidate main source SHA256:
  `40336bc8cddab7e77481da6ef6cef03f2f7b73af213dd24dedcba53b24ad486a`.

Evidence was captured in the pre-commit worktree and truthfully records that
commit/worktree state; the implementation is subsequently checked against
these source hashes. The monolith is generated from modular sources with its
build manifest, never edited independently.

All local performance evidence is **software**: Chrome 151.0.7922.173,
headless, SwiftShader flags, CPU simulation and Canvas 2D, 1280 × 800, DPR 1.
Baseline and candidate run sequentially in one browser. No hardware WebGPU
performance claim is made.

## Profile and change

A sampled CDP CPU profile of a real 2,000-ship battle identified movement and
steering as the dominant path, with substantial time in `dist` and spatial
queries. The hottest movement source location calls steering; inlined code
can be attributed to its caller, so sampled self time is not a literal
independent subsystem duration.

Raw profiles are `tools/perf_evidence/vf038-baseline-profile.json` and
`vf038-candidate-profile.json`; `tools/profile_movement.mjs` reproduces them.
Each variant runs the same initial warm-up, then profiles 120 warm-up ticks,
300 timed ticks and HUD refreshes. Rendering is not benchmarked in this
profile (`renderFrames=0`); its null render metric is not a failure. The
profiles are diagnostic and do not replace unprofiled throughput evidence.

The dynamic grid can return nearby buckets containing ships too distant to
influence the current ship. Two conservative axis bounds now avoid work:

1. Separation uses `safe`; predictive avoidance is gated by `safe + 180`;
   capital avoidance is inside `o.r + 170`; small-ship cohesion is inside 240;
   smoothing safety is inside `s.r + o.r + 22`. The union is contained by
   `max(small ? 240 : 0, safe + 180)`. Candidates outside that bound, with
   an extra unit of rounding slack, cannot contribute to any of those effects.
2. The exact smoothing distance is computed only inside a conservative box
   around its own close-obstacle radius, also with one unit of slack.

The ordered bucket traversal is unchanged. Surviving candidates use the
original hypot, squared-distance, time-to-approach and accumulation formulas.
Arriving ships still participate in smoothing safety. Cohesion still uses
the same first eligible 20 neighbors. All values come from current positions;
there is no cache requiring invalidation after movement, damage or spawning.
The shared host steering function serves CPU and GPU preparation, although
hardware GPU execution remains unverified.

An initial single-bound probe reduced median 2,000-ship simulation time from
37.271 to 34.610 ms/tick (7.1%), with all six states matching. Its intermediate
source hash is retained in `vf038-steering-probe.json`; it is not mislabeled
as the final implementation. The final change adds the close-obstacle box.
Sampled steering inclusive time fell from 5.312 to 4.089 seconds in the two
profile runs, but profiling overhead and attribution make the paired
unprofiled tests below the basis for the performance claim.

## Paired throughput and fidelity

`tools/regress_battle_scale.mjs` ran five alternating-order pairs for each
starting population, with both stage profiling and the player overlay off
during timing. Every sample has independent warm-up followed by a fresh
fixture, 120 warm-up ticks, 180 timed ticks and 60 scene draws. Actual
simulation uses real pilots, weapons, shields, collisions, damage and wrecks.
Production/reinforcement are disabled only in these fixed-size fixtures.

Raw evidence: `tools/perf_evidence/vf038-battle-scale.json`.

| Starting ships | Baseline ms/tick | Candidate ms/tick | Less simulation time | Baseline / candidate scene ms/frame |
| --- | ---: | ---: | ---: | ---: |
| 500 | 7.765 | 7.284 | 6.2% | 7.957 / 7.842 |
| 1,000 | 18.081 | 16.269 | 10.0% | 9.080 / 8.535 |
| 2,000 | 36.728 | 33.347 | 9.2% | 9.870 / 9.835 |

All **30** complete canonical SaveCodec states match within their population
size; only `_staticMark`, the transient static-query stamp, is omitted.
Fingerprints remain the accepted VF-037 values:

- 500: `bafc59a4a9cf5ce0fa6ccbbf926c01718d6e1696c647f83fd123658af5493ac3`
- 1,000: `109f77bc5bc5be6d5e2b1b4a0c4faaf838adc03ee67a868a0b7c15ac021435d6`
- 2,000: `5ec97337b1af4a3c3f16478e900733ea7fb245ff3a2eef87cffc3263fe7af4b6`

Each sample had live ordnance, finite physics and a clean roster. Save
roundtrips matched byte-for-byte on both variants at each size. Candidate
normal playback and large load smoke checks also passed. The separate
candidate playback runs are not a paired reference speed comparison.

The gain is useful but below the initial aspirational 15–25% target. It is
not a promise of 60 FPS, 1× playback at 2,000 ships, or a speedup in every
possible composition. Rendering code is unchanged; small rendering/HUD
measurement differences are not presented as renderer optimizations.

## Adversarial steering gate

`tools/regress_steering.mjs` compares both variants across **7,200 cases**,
with two steering calls per case. It covers:

- Classic and tactical modes; fighter, bomber, frigate and cruiser movement.
- Aegis, Militia, Aurora, Gilded Covenant and Starfleet definitions.
- Battle/non-battle, arriving/ordinary neighbors, cohesion beyond 20 members.
- Separation/smoothing, predictive and cohesion radii; coincident and distant
  neighbors; offsets on either side of thresholds.
- Synthetic neighbor radii 16, 80 and 420 to stress large-hull coverage.

Velocities, smoothing memory, routes and turn side match exactly in the
comparison, with finite output and no console/page errors. Both result sets
hash to `de53f7586cef38ea2bb5bfc418596d41120e220a734ba426d33f43aa4e94849d`.
Raw outcome/source identities: `vf038-steering-cases.json`.

## Sustained growth gates

`tools/sustained_fixture.mjs` creates three simultaneous fights in Sol,
Alpha and Nidus. Normal production and reinforcements stay enabled. Initial
orders clear after ten seconds so pilots resume autonomous behavior. Manual
cross-system movement orders and a camera move exercise command and
travel paths. The existing player-selectable 30-second debris lifetime is
selected for wreck pressure; the game's default is unchanged.

`tools/regress_sustained_battle.mjs` runs baseline and candidate for **7,200
ticks / 120 simulated seconds per scenario**, checking full saved state,
finite physics and roster consistency every 600 ticks. Scenarios begin with
1,000 mixed ships, 600 Militia/Xenohive ships, or 180 capital ships. New
production, a reinforcement wave, save roundtrip, final Canvas pixels and
load followed by 120 continuation ticks are checked. Other systems remain
simulated while off screen. Primary state comparisons retain camera and
selection rather than excluding presentation fields.

All **72 checkpoints** (12 per variant per scenario) matched complete saved
state with finite physics and clean rosters. Each scenario had real new
production, reinforcement waves, completed transfers, identical final Canvas
pixels, stable saves and successful load/120-tick continuation. Raw evidence:
`tools/perf_evidence/vf038-sustained.json`.

| Scenario | Peak live ships | Peak rounds | Peak wrecks | Baseline / candidate mean ms/tick |
| --- | ---: | ---: | ---: | ---: |
| Mixed | 1,083 | 1,118 | 2,874 | 18.825 / 19.489 |
| Militia | 658 | 610 | 1,262 | 7.878 / 7.571 |
| Capital opening | 1,590 | 2,287 | 1,406 | 25.497 / 24.079 |

The mixed single-run mean was **3.5% slower**, while Militia and the capital
opening were faster. These are single runs per variant with evolving phases,
and are not presented as a repeatable sustained speedup or an explanation
of the mixed timing difference. A separate fixed-checkpoint paired replay
investigated that observation:

`tools/regress_busy_battle.mjs` generates the accepted mixed battle at tick
1,800 (30 seconds), with 978 live ships, 959 rounds and 2,839 wrecks. It
restores that identical save on fresh pages, then runs five alternating-order
unprofiled pairs with 120 warm-up and 180 timed ticks. Baseline median was
**28.210 ms/tick**, candidate **25.802 ms/tick** (8.5% less). All ten resulting
complete state hashes match:
`28f5689fd48839b7911b8fac2e0096134ebd5bb496d9d6757524b35df80e3776`.
Both scene medians were approximately 11.3 ms/frame. The fixed checkpoint
did not reproduce the single-run slowdown, but it does not prove a speedup
through every phase of a sustained campaign. Original long-run measurements
remain intact. Raw paired data: `vf038-busy-checkpoint.json`.

The checkpoint replay compares two equally loaded arms, not uninterrupted
versus loaded execution. Input counts match on all ten loads; the 337
retired-reference misses remain in the report.

Final saved state fingerprints:

- Mixed: `6ada7cfcaf0ab61be33145cb98efcceb9aaecff0a0ee79bc11e06487de715c05`
- Militia: `cb6a060c6a33067501faadf9cca82d821fedd41abe310557080bdb2bef85358a`
- Capital: `21ecd0b9605b059c57573f47799934429aef3193f9b019a9ee413f8fcd39eb95`

Load reports contain the same 271, 216 and 851 retired-reference misses on
both variants, respectively. They remain visible in the raw evidence.

Load reports retain unresolved references to retired entities. Large-load
checks establish matching entity counts and finite continuation; they do
not claim uninterrupted-versus-loaded equivalence of all runtime stores.
The existing strict save continuation suite supplements this coverage.

## Validation, CI and rollback

Local targeted validation completed successfully:

- Pilots, Militia, strict save continuation, spatial indexing, roster, Imperium,
  telemetry and rounds: zero failures and zero skips.
- Alpha: zero failures; one unavailable-WebGPU skip. Hardware GPU behavior
  remains unverified.
- Rounds used the explicitly retained accepted-baseline Classic reference,
  fingerprint `bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5`.
  The historical golden file was not changed.
- Modular and generated monolith UI checks passed at 1440, 1024, 768, 390
  and 320 pixels: Classic/v2 layout, telemetry keyboard/focus behavior,
  cinema hide/restore, no horizontal overflow and no console/page errors.
- JavaScript syntax, workflow YAML parsing, diff whitespace and reproducible
  monolith build checks passed.

CI archives
the accepted VF-037 baseline, retains the previous independent fidelity
gates, and adds steering and sustained-growth gates. CI uses 3,600 ticks
per sustained scenario to keep routine runs shorter; the retained local
evidence uses 7,200. The unchanged historical Classic golden discrepancy
remains an explicit advisory audit, never silently recaptured or suppressed.
Live GitHub Actions completion is not established by local validation.

Reproduce (one browser suite at a time):

```sh
node tools/serve.mjs 8782
VF_SERVE_ROOT=/tmp/voidfront-vf038-baseline/modular node tools/serve.mjs 8783
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:8782/ VF_BASELINE_URL=http://127.0.0.1:8783/ VF_BASELINE_COMMIT=7cd1ba0e29fb894e18d8b561ccaaa62065c4b748 node tools/regress_steering.mjs
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:8782/ VF_BASELINE_URL=http://127.0.0.1:8783/ VF_BASELINE_COMMIT=7cd1ba0e29fb894e18d8b561ccaaa62065c4b748 VF_REPEAT=5 VF_PROFILE=0 VF_EVIDENCE_NAME=vf038-battle-scale.json node tools/regress_battle_scale.mjs
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:8782/ VF_BASELINE_URL=http://127.0.0.1:8783/ VF_BASELINE_COMMIT=7cd1ba0e29fb894e18d8b561ccaaa62065c4b748 node tools/regress_sustained_battle.mjs
```

Rollback: revert the implementation and its generated monolith/build
manifest together. The reference commit remains runnable; no save or player
preference migration is required.

Untested: hardware WebGPU, other browser engines, multi-hour campaigns,
and thousands of capital ships. CPU/Canvas correctness and software timings
must not be presented as hardware-GPU validation.
