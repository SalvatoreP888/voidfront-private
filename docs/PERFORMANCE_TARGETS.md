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
