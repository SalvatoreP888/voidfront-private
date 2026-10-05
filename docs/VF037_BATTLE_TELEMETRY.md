# VF-037: battle telemetry and larger-fleet gates

The new **Perf** button opens an optional performance panel in Classic and
UX v2. It shows genuine frame intervals (including spikes), rolling FPS,
p95/p99 frame time, simulation cost per tick, scene drawing and HUD costs,
live ship/round/wreck counts, actual versus requested simulation speed,
actual compute/render backends, and the largest measured simulation stage.
It starts disabled, uses bounded independent buffers, refreshes at most twice
per second, and does not persist its enabled state. Close returns focus to
Perf; cinema hides it. Mobile controls occupy a separate row so the title
remains readable.

The bottleneck investigated is large-fleet simulation, particularly the CPU
AI/movement path. This change adds measurements and regression gates; it
does not claim a new simulation speedup. Existing physics, weapons, fleet
limits, production governors, timestep and visual quality stay unchanged.

## Reference and reproducibility

Baseline: `d9ebdfc24cbf7ade653fd03d7b2573f9bd3de577`.
Candidate implementation commit: `f87f0b83f9d23be08f20c9dcbc5baf9d5ed7a65d`.
The committed simulation source was checked against both evidence files.

Measured candidate `modular/js/03-main.js` SHA256:
`b7d759a57fac26d6275d9e30a9990a24ba14297b1bc01f1ef081d37bd55e6fd7`.
The raw measurements identify the pre-commit working tree honestly as dirty;
the implementation commit is subsequently pinned to this exact source.
Mobile CSS was polished after timing capture without changing the measured
simulation source. Generated monolith and build manifest are rebuilt together.

Raw data: `tools/perf_evidence/vf037-battle-scale.json`.
Chrome 151.0.7922.173, headless, SwiftShader flags, CPU simulation and Canvas
2D, 1280 × 800, DPR 1. This is **software evidence**, not hardware WebGPU.
One browser; sequential baseline/candidate runs, alternating order; three
samples per variant per fleet size. Each sample has independent warm-up,
then a fresh fixture, 120 pre-timing ticks, 180 timed ticks and 60 scene draws.
Stage profiling is enabled equally on both variants. No FPS threshold is used
as a substitute for fidelity or simulation throughput.

`tools/swarm_fixture.mjs` retains its original 460-ship default and accepts
an explicit even ship count. Each side has 18 cruiser/destroyer/frigate
escorts, 12 bombers, and enough fighters to reach the exact requested count.
Every placement is verified. Real orders, individual pilots, weapons,
shields, physical collisions, damage and wrecks run unchanged. Production
and reinforcement arrivals are disabled in this fixed-population fixture;
the actual game's population governors are untouched. Existing hulls are
removed only while constructing the test fixture. Starting ships are never
dropped to meet a frame budget.

## Measurements

Median synchronous battle simulation and scene drawing:

| Starting ships | Baseline ms/tick | Candidate ms/tick | Baseline scene ms/frame | Candidate scene ms/frame |
| --- | ---: | ---: | ---: | ---: |
| 500 | 8.395 | 7.942 | 9.587 | 8.017 |
| 1,000 | 17.382 | 18.184 | 9.512 | 9.503 |
| 2,000 | 38.161 | 36.420 | 10.335 | 9.950 |

The small mixed timing differences are not evidence of a speed improvement;
instrumented samples and software scheduling vary. In particular, the
1,000-ship candidate median is 4.6% slower in this instrumented comparison.
The default-off overlay does not allocate timing buffers or collect the new
subsystem samples. These timings do not establish zero performance overhead.

A separate default-off check ran **five paired 1,000-ship samples** with
`VF_PROFILE=0` and the player's overlay disabled during timing. Median
simulation was baseline **18.398 ms/tick** versus candidate **17.633 ms/tick**;
scene drawing was 8.515 versus 8.553 ms/frame; HUD 0.825 versus 0.805 ms/call.
All ten full-state hashes matched the same 1,000-ship reference. This does
not show a normal-play slowdown in this sample, but the mixed profiling and
non-profiling results still do not justify a speedup claim. Raw data:
`tools/perf_evidence/vf037-battle-default-off.json`. Its separate playback/load
smoke also passed; it reports 78 missing retired references rather than
suppressing them. The regular three-size raw evidence is retained separately.

Separate candidate playback runs request 1× speed for at least five real
seconds using the game's normal rAF loop with the overlay enabled:

| Starting ships | Achieved simulation speed | Mean frame interval | Frame p95 / p99 | Mean AI/movement ms/tick | Mean scene draw ms/frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| 500 | 0.979× | 19.002 ms | 33.4 / 50.0 ms | 3.776 | 2.195 |
| 1,000 | 0.659× | 26.328 ms | 49.9 / 50.1 ms | 10.193 | 2.023 |
| 2,000 | 0.402× | 40.920 ms | 50.1 / 66.7 ms | 21.155 | 2.254 |

Playback starts from a fresh fixture, so these are a different battle phase
from the warmed synchronous benchmark. They must not be compared directly
as if they were the same tick range. Frame statistics use up to 240 recent
intervals; playback speed above uses total wall time and simulation advance.
Hidden-tab transitions clear old frame samples. Paused simulation is labeled
explicitly rather than reporting a paused 60 FPS scene as fast combat.

AI/movement is the largest measured stage at 2,000 ships. Ship contacts
average 6.280 ms/tick and specialist weapons 3.690 ms/tick in that playback;
projectiles and wrecks are smaller in this fixture's opening phase. The next
optimization should profile steering/neighborhood searches inside movement
and preserve ordered targeting/contact/RNG behavior. Faster rendering alone
would leave the simulation slowdown largely unresolved here.

## Correctness and UI validation

All 18 paired samples produced identical complete canonical SaveCodec state
within each fleet size; only the codec's transient `_staticMark` query stamp
is excluded. This covers hulls, directional shields, damage, ordnance, orders,
individual pilot memory, crew bookkeeping, campaign state and RNG.

- 500 ships: `bafc59a4a9cf5ce0fa6ccbbf926c01718d6e1696c647f83fd123658af5493ac3`
- 1,000 ships: `109f77bc5bc5be6d5e2b1b4a0c4faaf838adc03ee67a868a0b7c15ac021435d6`
- 2,000 ships: `5ec97337b1af4a3c3f16478e900733ea7fb245ff3a2eef87cffc3263fe7af4b6`

All had live ordnance, finite physics and a clean roster. Encode/decode
round trips were byte-identical on both variants at every fleet size.
Supported reset/apply restored ship/round/wreck counts; 60 subsequent ticks
remained finite with clean rosters. The load report retains missing historical
entity references (68–72), including retired opening-fleet targets; these
are not silently discarded from evidence. This is a load smoke gate, not
proof of strict uninterrupted-versus-loaded equivalence for every subsystem.

Rendered QA uses installed Playwright because the Browser plugin is absent.
Flow: modular/monolith load → Perf click → live/paused timing panel → close
and keyboard reopen → Classic/UX v2 → cinema and return. Both builds were
checked at 1440, 1024, 768, 390 and 320 px. Page identity, meaningful screen,
console health, visible controls, no horizontal overflow, panel bounds,
readable header and keyboard/focus behavior pass. Desktop/mobile screenshots
are saved outside the checkout. Telemetry toggling preserves complete saved
state and the battlefield canvas pixels; 180 combat ticks with it on/off
produce identical complete saved state. These arms use fresh pages because
the existing process-local projectile impact-ID serial is not rewound by
a sector reset. The test isolates that existing reset behavior rather than
changing it or omitting the serial from the comparison. A forced main-thread stall appears
as an uncapped >200 ms frame interval rather than the physics wall clamp.

Final local targeted outcomes (software):

| Check | Outcome |
| --- | --- |
| Three-size paired battle / save-load gate | 0 fail / 0 skip; 18 matching samples |
| Default-off five-pair 1,000-ship gate | 0 fail / 0 skip; 10 matching samples |
| Telemetry UI / state / pixel / combat continuation gate | 0 fail / 0 skip |
| Individual pilots | 0 fail / 0 skip |
| Militia roster / weapons / load | 0 fail / 0 skip |
| Save codec / load / strict continuation | 0 fail / 0 skip |
| Alpha campaign | 0 fail / 1 unavailable-WebGPU skip |
| Playwright modular and monolith UI checks | Pass at all five widths; no app errors |
| Syntax, diff whitespace, workflow YAML and reproducible build | Pass |

Save strict continuation fingerprints match (`4e49e6b602d614d8`) in the
existing suite. This supplements, rather than overstates, the larger-battle
load smoke checks. The
pre-existing historical Classic golden discrepancy is unchanged; CI retains
its advisory audit and independent blocking parity gates. New overlay and
fleet-size checks are blocking, with raw evidence uploaded by CI. Local
validation does not establish live GitHub Actions completion.

## Run and rollback

```sh
node tools/serve.mjs 8742
# In another terminal, serve archived baseline modular files:
VF_SERVE_ROOT=/tmp/voidfront-vf037-baseline/modular node tools/serve.mjs 8743
CHROME_BIN=/usr/bin/chromium node tools/regress_telemetry.mjs
CHROME_BIN=/usr/bin/chromium VF_BASELINE_URL=http://127.0.0.1:8743/ VF_BASELINE_COMMIT=d9ebdfc24cbf7ade653fd03d7b2573f9bd3de577 node tools/regress_battle_scale.mjs
```

Set `VF_REPEAT=1` for a shorter fidelity gate or `VF_BATTLE_SIZES=500,1000`
for a deliberate subset; reports retain the selected sizes and repetitions.
The pinned large-battle evidence uses all three sizes and three repetitions.
`VF_PROFILE=0` disables harness stage profiling during timing; set
`VF_EVIDENCE_NAME=vf037-battle-default-off.json` to retain a separate report.

Rollback: revert the implementation commit and its generated monolith/build
manifest together; baseline remains runnable. No save schema migration or
player preference migration is required.

Untested: hardware WebGPU, other browsers, long sustained campaign growth,
capital-heavy thousands-ship fleets, and far denser ordnance than this
fighter-heavy opening. GPU scene figures are host submission timings and
cannot be presented as completed GPU execution time.
