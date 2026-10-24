# Voidfront — Performance Ledger

## VF-058 — expanded physical arsenal load checks (2026-10-08)

The twelve new component weapons deliberately change projectile profiles and
battle outcomes. No speedup is claimed. WeakMap caches reuse normalized primary
and native battery profiles; stock ships retain existing mount counts rather
than running a second set of component guns. Refitted native beam presentation
uses simulation timestamps, avoiding an extra per-tick scan of stock mounts.
Actor caps, debris, physical arithmetic and movement kernels are unchanged.

Three source-bound repetitions at each requested size measured:

| Requested ships | VF057 original CPU ms/tick | Fresh refit CPU ms/tick | Fresh refit Canvas ms/frame |
|---:|---:|---:|---:|
| 1,000 | 20.34 | 19.41 | 12.76 |
| 2,000 | 38.59 | 42.72 | 18.04 |
| 5,000 | 88.70 | 90.43 | 24.94 |

Medians follow 180 warmup ticks, 180 measured ticks and 30 renders. The arsenals
produce different evolving work, so these are load diagnostics, not identical-work
optimization or performance-regression verdicts, and not hardware FPS.

All nine actual VF057 archives preserve uninterrupted complete physical state
and match complete resumed state and painted battle/minimap pixels between
versions. Historical saves intentionally omit transient hit flashes; both
versions therefore load the same checkpoint before comparing resumed images.
Camera shake is the existing wall-clock presentation option and is disabled
on both compared scenes. No actors or effects are removed. An unchanged VF057
self-reload reproduced the original diagnostic's flash difference; resumed old
and new renders matched exactly. Current served sources are hashed before/after.

Five sustained scenarios complete 3,600 ticks each with production, relief,
physical damage and exact portable continuation. These are accelerated functional
stress checks. A separate 180.06-second unpaused player-loop smoke starts with 2,000
ships, retains healthy kernels and exact save continuation, and is explicitly
nonqualifying for 15-minute duration or a leak proof. It advances 56.25 simulated
seconds; its falling ship count prevents an early/late speedup claim.
The existing 900-second wall-clock soak remains in CI. See
[VF058 verification](docs/VF058_VERIFICATION.md) for commands and compatibility limits.

## VF-057 — measured movement work and wall-clock stress checks (2026-10-07)

A source-frozen updated-engine profile still places movement first, followed
by ship contacts and weapon updates. Keep ship movement and propulsion
semantics intact: goal evaluation updates persistent pilot decisions, turret
tracking remains visible on arsenal ships, and the thruster solver is a small
fraction of the measured tick. Diagnostic batching, contact entry-word hoisting
and a shared numeric steering packet cache did not produce a reliable
5,000-ship speedup and were rejected. Physical arithmetic, pair order and
original diagnostic increments remain unchanged.
`node tools/regress_contact_packets.mjs` compares all 24 header words,
live actor records and ordered grids against frozen VF-056 source, including
host mutation and resumption.

The retained candidate skips navigation coordinates immediately discarded by
an engaged tactical attack, while still running formation cleanup and each
combat decision. Pending home assembly, manual orders, withdrawal and classic
pilots retain their original path. Both CPU and staged compute paths agree.
Tiny movements keep the original suppression threshold and world clamps while
avoiding unnecessary collision-region preparation. Independent gates cover
7,872 navigation/formation scenarios and 27,949 original movement sweeps.

Against frozen VF-056, three alternating autonomous 5,000-ship CPU/Canvas
pairs measured median simulation time of 88.48 → 81.93 ms/tick (7.40% less).
Individual paired gains were 2.63%, 6.08% and 9.04%. Complete state and painted
battle/minimap pixels matched in every pair. These measurements isolate the
optimization with the new teamwork and damage presentation disabled; they
are software CPU timings, not device FPS or a hardware-GPU claim. Rendering
produced matching pixels; its median varied 1.67% slower with mixed paired results.

The same three-pair protocol at 1,000 ships measured 21.46 → 19.23 ms/tick
(10.37% less time); at 2,000 ships it measured 40.62 → 39.24 ms/tick (3.40%).
All 1,000-ship pairs favored the candidate. The 2,000-ship paired gains were
3.80%, -6.00% and 13.31%, so smaller-load results remain noisy. There is no
consistent adverse simulation trend, but three repetitions do not establish
a universal performance guarantee. Every complete-state and canvas gate passed.

Run a real 15-minute player-loop stress check with:

```bash
CHROME_BIN=/usr/bin/chromium VF_BASE_URL=http://127.0.0.1:8742/ \
VF_SOAK_SECONDS=900 VF_SOAK_SHIPS=2000 \
VF_SOAK_OUTPUT=/tmp/voidfront-soak.json node tools/regress_battle_soak.mjs
```

Use 1800 seconds for a 30-minute run. The soak does not accelerate simulation
or cap actors. It records actual wall time and simulation time separately,
30-second bounded metric windows, roster/kernel health, heap and fleet growth,
real production/relief, and complete portable continuation. A shorter smoke
is explicitly nonqualifying. Archives do not retain every transient visual
particle; the soak records battle pixels separately and gates complete saved
state and tactical minimap continuation. `VF_EVIDENCE_DIR` redirects legacy
harness output without changing historical default paths or golden records.

Corrected source `2276d6f` passes 71 command gates and a real 900.090-second
unpaused battle with 2,000 initial ships, production and relief enabled. All
30 windows pass finite-state, roster and native-kernel checks. Complete portable
state and 120 subsequent ticks match exactly; reset/load release peak steering
storage. The test caught an existing Biter registry load-order bug, now fixed
by preserving ordered active and retained projectile references.

The actual soak advances 367.883 simulated seconds. Its early/late step medians
are 30.21/26.22 ms under changing ship, round and wreck counts; reported heap
fluctuates between 47 and 79 MB. These observations do not establish a paired
speedup or prove the absence of leaks.

The isolated 7.40% result above retains its actual `e95b7f0` source identity;
later setup/save fixes change no simulation hot loop. Fresh corrected-build
legacy comparisons against VF-055 show mixed pairs: 5,000 ships has a 1.91%
median tick reduction, while 2,000 ships is 5.78% slower. The current engine's
WebAssembly/ordered-JavaScript comparison has a 19.06% median tick reduction
at 5,000 ships, with identical state and pixels; this measures retained backend
acceleration. Rendering timings are mixed, and hardware WebGPU is unavailable
on this host. [VF-057 verification](docs/VF057_VERIFICATION.md) records the
source bindings, complete tables, adverse results and qualification limits.

## VF-046 — exact dense-battle steering (2026-10-06)

Against released VF-045 (`f1fef09`), three alternating same-browser software
CPU/Canvas repetitions measured 22.1%, 28.4%, 27.9% and 32.1% less simulation
time at 1,000, 2,000, 5,000 and 10,000 initial ships. Autonomous 5,000-ship
repeats measured 34.1% less. All complete states and paired painted battle/
minimap pixels match. Small timing differences, including a single sparse
Militia slowdown that did not repeat, remain subject to host noise.

The accepted implementation embeds an original Float64 ordered steering loop,
keeps native `Math.hypot`, updates live packets within the existing movement
phase, avoids neighbor copies, factors exact voxel slabs and reduces redundant
Canvas state calls. Compiled contacts and other low-yield experiments were
discarded. All 21 functional suites pass, including sustained production,
portable continuation, both shipped builds, heavy hits, all factions and V1.
The physical GPU adapter check is skipped; these numbers are not hardware FPS
or a 10,000-ship production promotion. Details/raw evidence/rollback:
[VF-046 large battles](docs/VF046_LARGE_BATTLES.md).

Gate for every entry: `node tools/perf_bench.mjs` (no metric worse than baseline) AND
`node tools/regress_alpha.mjs` (18/18 PASS) AND `python tools/build_monolith.py` clean.

## Instrument (Phase 0, done)

- `tools/serve.mjs` — static server on 8742 (required by both harnesses).
- `tools/perf_bench.mjs` — timing gate; `__test.bench()` added at `03-main.js:4652`.
- `tools/perf_baseline.json` — captured pre-optimization.
- Static server must be running: `node tools/serve.mjs 8742` (background).

## Pre-existing failures

None. `tools/regress_alpha.mjs` passes 18/18 against HEAD `15ddb32` with zero console
errors, on both the CPU and WebGPU compute backends.

## Noise floor

`--repeat 7`, estimator = min-of-7. Ship count is deterministic at **367** after
pause→reset→720 ticks, which is what makes the comparison meaningful: an earlier harness
version let the RAF loop consume ticks between `reset` and the measurement and produced
368/370 alternating, invalidating the baseline.

| Metric | Baseline (ms) | Observed spread (max−min)/min | Gate tolerance |
|--------|---------------|------------------------------|----------------|
| `simMsPerTick`   | 1.0443 | 7.7–13.5 % | 6 % |
| `renderMsPerFrame` | 0.7745 | 67–75 % | 8 % |
| `hudMsPerCall`   | 0.3200 | 45–98 % | 12 % |

Raw spread is large because a single browser tab on a shared Windows box is noisy, but
the **min estimator is reproducible**: a back-to-back re-run of the gate reproduced
`simMsPerTick` to −0.2 %, `renderMsPerFrame` +4.4 %, `hudMsPerCall` +1.6 %. Conclusion:
`simMsPerTick` is the trustworthy gate; `renderMsPerFrame` and `hudMsPerCall` can catch a
large regression but cannot certify a small win. Improvements are therefore confirmed by
`simMsPerTick` plus repeat runs, never by a single render/HUD number.

Headless Chrome runs `--enable-unsafe-swiftshader`, so WebGPU paths render on the CPU.
WebGPU-renderer findings are gated on allocation counts and `simMsPerTick`, not on
`renderMsPerFrame`.

## Measurement is currently unusable on this host

`tools/perf_bench.mjs` compares against a committed baseline, which presumes the host is
stable between runs. It is not. Evidence gathered 2026-10-02:

- The **same source** measured `simMsPerTick` 1.0443 ms early in the session and 2.742 ms
  later, with no code change in between.
- Host load average sat at ~14.9 throughout, with zero chrome/node processes attributable
  to this session.
- The committed baseline was itself captured at 156% within-run spread, so it cannot gate
  anything.

**Consequence: do not trust a `perf_bench` PASS or FAIL until the host is quiet.** Use
`tools/ab_perf.mjs` instead — it alternates the two candidate versions inside one browser
process, so each A measurement is paired with the B measurement that immediately follows it
and slow drift cancels out. Its verdict on the first perf pass was "inconclusive", which is
the correct answer and is recorded as such in `CHANGELOG.md`.

Two harness defects found, to fix before the gate is trusted again:
1. `tools/serve.mjs` returns **404 for any URL with a query string** (`curl "…/?ab=1"` → 404,
   `curl "…/"` → 200). Anything that cache-busts by query string silently fails to boot.
2. The triad-contest assertion in `tools/regress_alpha.mjs` drifts ±1 between runs of
   identical source (161 vs 162) because async WebGPU boot shifts the RNG call sequence
   before the seed is consumed. Weak signal — do not treat a ±1 change as a regression
   without first re-running the *unmodified* build.

## Findings

| # | Location | Cost measured | Proposed change | Risk | Status |
|---|----------|---------------|-----------------|------|--------|
| F01 | `03-main.js:194`, `:200` | ~4 float divides per query + 4 per candidate | Hoist cell bounds + query edges | none | **landed** |
| F02 | `03-main.js:1013`, `:1019` | `ships.filter().length` twice per ship per tick, O(N²) | Early-exit counting loops | low | **landed** |
| F03 | 11 sites, e.g. `:905`, `:921`, `:4346` | Array literal allocated per evaluation in per-tick loops | Hoist to module `Set`s | none | **landed** |
| F04 | `03-main.js:3204` | 4 traversals + 3 arrays per frame | Single accumulation pass | low | **landed** |
| F05 | `03-main.js:1194` | `visible()` (3 divides) before the cheap reject | Reorder guards | none | **landed** |
| F06 | `03-main.js:1123` `clearAt` | 2 arrays per call, up to 7,200 per `safePoint` | Module scratch buffers | low | admitted, not landed |
| F07 | `03-main.js:1829` `applyComputeResult` | 24-element array + closure per actor per tick (740/tick) | Hoist frozen constant, de-closure | low | admitted, not landed |
| F08 | `01-compute.js:80` `motion` | Immutable rock buffer re-uploaded every tick | Skip identical `writeBuffer` | low | admitted — **needs the `rockCapacity` invalidation at `:60` or asteroid collision silently dies** |
| F09 | `03-main.js:1167` | 34 lane links stroked every frame, no culling | Cull links fully outside view rect | low | admitted, not landed |
| F10 | `03-main.js:2252`, `:3503`, `:4519` | 10–32 `stroke()` calls where 1–4 suffice | Batch sub-paths into one path | low | admitted, not landed |
| F11 | `css/01:4`, `:13`, `:31`, `:44` | `style.width`/`left` at 5 Hz forces layout | `transform: scaleX/translateX` | low | admitted — **verify by screenshot diff** |
| F12 | `css/02:46` | 14 panels restyled/laid out at 5 Hz | `content-visibility:auto` | medium | deferred — changes scrollbar geometry |

## Rejected

| Finding | Why rejected |
|---------|--------------|
| Lazy `$()` element cache (est. 0.2 ms/s) | High risk: 5 sites rebuild panels via `innerHTML`/`replaceChildren`, so a cache captures detached nodes. Saving is ~0.2% of one frame every 5 frames — invisible. |
| `Math.hypot` → `Math.sqrt(dx*dx+dy*dy)` (131 sites) | Real win, but `hypot` is the more accurate; swapping perturbs the last ulp and can flip a `d<safe` collision test. Cannot meet the bit-identical bar. |
| Replace `x/sc` with `x*(1/sc)` | Changes the last ulp of every dash length, rect width and label offset. A floating-point rewrite disguised as an optimisation. |
| Merge the two ship-draw passes at `:767` | The two-pass structure fixes painter order (capitals first, fighters last). Merging changes overlap blending of every fighter over a capital. |
| Add a radius pre-filter inside `Grid.near` | Changes the returned *set*, not just cost. `:4040`'s `local.length>1` and `:1014`'s `.find()` are order/count sensitive. |
| Replace `Grid.cells` Map with a flat bucket array | Removes hash lookups, but clamping out-of-range cells merges border buckets and can change candidate sets. Needs a quiet host to justify. |
| Lower `backdrop-filter` blur radii | Changes pixels the user sees; the agent that found the cost explicitly recommended no change. |
| Cache `siteThreats` to the 1.1 s AI period | Feeds `n.force`, which drives a steering goal consumed **every tick**. Caching freezes steering for up to 1.1 s — a gameplay change. |
| Buffer-pools for compute records / readback | Cross-tick aliasing turns a crash into a silent wrong value. Deferred until a quiet host allows real measurement. |

## Still open

The audit produced ~60 findings; the 12 above are the unconditional, provably
behaviour-identical ones. Everything touching floating-point *order*, iteration order,
painter order, candidate sets, or visual fidelity is in the Rejected table — that is the
valuable output of this pass, not the code changes.
