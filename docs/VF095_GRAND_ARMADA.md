# VF-095 — Grand Armada performance

Date: 2026-11-26. Source commit: `0b67435`.
Evidence: `docs/evidence/GRAND_ARMADA_CLOUD.json`; target definition:
`docs/PERFORMANCE_TARGETS.md#grand-armada`.

## Scope

Cloud software host only (4-core Xeon, SwiftShader); **not reference hardware**.
`referenceHardwareQualified: false`. Single host, same-machine alternating pairs.

## Measured result

Five 10-second paired runs of the Grand Armada opening (seed 1048576, 1024
ships, Director, 30× cinema speed, High quality, 1920x1080 DPR 1):

- Committed simulation ticks/s median: **7.04 → 11.51** (+63.5%).
- Trace windows remain **8.2–10.5 committed ticks/s**; display p95 is
  **32.1–56.1 ms** (opening vs combat). Both miss real-time simulation and the
  30 FPS presented-frame target.
- Parity passed: exact full save/RNG/pixel checks at ticks 0/60/120/600 and
  three interpolation fractions.

## Verdict

Optimization is real on this cloud software host but **does not qualify** the
reference i5-1135G7 / Iris Xe / 16 GB laptop and makes no 60 Hz/60 FPS claim.
Open items remain listed in `docs/PERFORMANCE_TARGETS.md#grand-armada`.
