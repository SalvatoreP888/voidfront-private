# Current performance targets

On 2026-11-13, the user asked whether 30 FPS is achievable. The next presented-
frame qualification target is 30 FPS at 1,024 ships, native 1080p, on the named
Core i5-1135G7 / Iris Xe / 16 GB dual-channel / current Chrome reference device.
The original 60 FPS target remains the stretch goal; historical measurements
and thresholds are preserved rather than relabeled.

| Requirement | Next target | Stretch target |
| --- | ---: | ---: |
| Presented-frame p95 | <=33.333 ms | <=16.667 ms |
| Physical simulation at cinematic 30x | 60 ticks/s | 60 ticks/s |
| Simulation progress against real time | within 1% | within 1% |
| Combat, RNG and solver outcomes | exact | exact |

Lower rendering frequency does not authorize slower physics or playback.
Presentation publication may run less often only while retaining every committed
outcome, ordered command, acknowledged critical event and required interpolation
sample. A responsive renderer with delayed simulation does not pass either goal.
The earlier worker/main/GPU/memory headroom budgets remain engineering objectives.

Neither target is currently qualified. Cloud software measurements do not
qualify the reference device. Existing benchmark `missedBudgets`/pass fields use
their original 60 Hz threshold; live reports now expose explicit 30/60 Hz thresholds in `frameTargets`.
The legacy `performancePass` stays at 60 Hz and now also requires complete game
callback pacing. Archived fields and raw results remain unchanged. Test cases, raw outliers,
source/runtime identity and complete simulation progress remain required.

See [VF-088 evidence](VF088_ASSET_CHANNEL.md) and the
[independent profile review](VF088_ASTRA_REVIEW.md).

## Grand Armada

The Grand Armada benchmark uses the Observatory launch button, seed 1048576,
and the original Aegis and Veyra formations. It starts with 512 ships on each
side and uses the Director, cinematic 30×, High effects and a 1920×1080
canvas at DPR 1.

Run a ten-second cloud diagnostic from the repository root with the installed
tool dependencies and Chrome.

```sh
node tools/run_grand_armada.mjs diagnostic
```

On the Core i5-1135G7 reference laptop with Iris Xe, 16 GB dual-channel memory
and current Chrome, run the qualification command. The flag confirms the
installed memory configuration and browser version. The runner also checks the
reported processor, memory, GPU, compositing and drawable canvas.

```sh
node tools/run_grand_armada.mjs qualify --reference-verified
```

Qualification launches three fresh five-minute battles and exits successfully
only when all three meet the 30 FPS callback and display budgets and maintain
59.4–60.6 authoritative ticks per second. Reports include the original
formation digest, committed and published ticks, worker encode and decode
times, accumulated simulation debt, browser memory and Chrome traces. The
runner starts its own loopback server and writes under `_scratch/armada/`.
Set `CHROME_BIN` to use a Chrome installation outside the detected locations.

For a paired comparison, pass a checkout of the previous build. This runs five
alternating pairs from the authored opening and three 256-ship control pairs.
The reported calibration spread must be at most 18% to support a relative
timing claim. The parity check compares full saves, RNG and canvas pixels at
three interpolation fractions after the same paid ticks.

```sh
node tools/run_grand_armada.mjs compare /path/to/previous/checkout
node tools/regress_grand_armada.mjs /path/to/previous/checkout
```

Fleet Warfare battles that initially publish at least 1,024 ships use the
fleet view. It keeps ship, shield, mount and drive updates in recycled numeric
storage and carries the projectile view's ordered trajectory samples. At most
two complete tick samples share a worker message. Smaller battles keep their
existing presentation transport. The priority propulsion solver prepares
thruster power once per maneuver in fleets of at least 512 ships.
`?transport=legacy&propulsion=legacy` selects the earlier transport and solver.

At ticks 0, 60, 120 and 600, full saves, RNG state and native 1080p canvas
pixels matched the original build. Each checkpoint included three interpolation
fractions. At tick 600 the battle had 46 damaged ships and 14 wrecks. A
separate 256-ship battle also matched at tick 120, including effects that
extend across the cinema bars.

In five paired ten-second runs of the Grand Armada opening, the original
build had a median of 7.04 committed ticks per second and the current build
had a median of 11.51, a 63.5% increase on this cloud host. Calibration
spread was 17.6% against the 18% limit. The comparison ran without tracing.

Two ten-second cloud traces measured the current build at native 1080p High.

| Measurement | Opening | Combat from tick 600 | Target |
| --- | ---: | ---: | ---: |
| 95th-percentile display interval | 32.1 ms | 56.1 ms | ≤33.333 ms |
| 95th-percentile game callback interval | 33.4 ms | 50.1 ms | ≤33.333 ms |
| Committed simulation ticks per second | 8.2 | 10.5 | 59.4–60.6 |

The simulation missed real time in both windows. The combat window also
exceeded the display budget. Reference-laptop qualification remains open.
[Cloud measurements and parity results](evidence/GRAND_ARMADA_CLOUD.json)
