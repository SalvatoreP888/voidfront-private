# Large-battle promotion gates (VF-034 — last item, hardware-gated)

Raising battle scale is a **promotion**, not a tuning tweak. The current
production governors (500/1,000 fighter checks) are existing balance rules
(plan §2.5): consolidating them into documented config must not change their
values, and raising them is a separate balance/scenario decision by the
owner. **This track changes no governor.**

## Promotion tiers (proposed workloads, not support claims)

| Tier | Ship actors | Ordnance | Promotes when… |
|---|---|---|---|
| Release candidate | 1,000 | 5,000 | Alpha envelope holds on hardware (§below) |
| Large | 5,000 | 25,000 | Scale-track bridge graduated (VF-021→VF-025) + gates below |
| Extreme | 10,000 | 50,000 | GPU-resident path qualified (VF-028) + recovery proven (VF-029) |
| Exploration | 25,000+ | reported | Limits-found runs only; no release promise |

Biters, ram drones, seekers, and ordinary rounds need separate counters —
a "10,000-unit battle" label must state what was actually simulated and how
many were engaged, visible, colliding, and damaged. Each tier runs the full
scenario matrix: open-space transit, dense furball, gate arrival,
projectile-heavy combat, sustained shield fire, capital engagement,
three-system simultaneity, zoomed-out rendering.

**Measured ordnance vs the Ordnance column (VF-070, 2026-10-23).** The Ordnance column
is a target, and the shipped Step 10 battery has not reached it: auditing the committed
evidence with `node tools/resident_step10_battery.mjs --census-only` shows 14 of 16
gate-matrix legs held **zero** live rounds for the entire leg, the one scenario that
compresses both walls into gun range (`projectile`) peaked at **83** rounds against
5,000 ships, and the highest live count ever sampled anywhere in the evidence is **957**
(5,000-ship 1,800 s soak). Zero of 19 legs reached 25,000. The cause is fixture design,
not measurement: only `spec.rounds` repositions the fleets inside weapon range, so
`furball`, `gate-arrival`, `shield-fire`, `capital`, `three-system` and `zoomed-out`
burn their whole window closing distance. Those legs still validate their own claims
(orders, arrivals, rendering, shields as configured) but they are **not** ordnance
throughput evidence, and a green gate on them must not be read as one. The battery now
prints the census plus a `warn:` line per leg, and `VF_REQUIRE_ORDNANCE=N` turns a live
peak of N into a hard promotion gate; it is deliberately unset by default so no
historical verdict changes without an owner decision.

## Gates (all required, all on hardware)

1. **Sustained throughput:** sim ≥0.98× at requested 1× over the benchmark
   window; p95 frame ≤20 ms, p99 ≤40 ms (60-FPS profile) with
   loading/compilation measured separately.
2. **Fidelity:** golden fingerprint unchanged; per-tier fixtures show no
   dropped units, no event-buffer drops, no unexplained fallback; dense-cell
   candidate counts show no truncation (overflow grows/chunks/falls back
   correctly, never silently).
3. **Recovery:** device-loss reconstruction to the committed tick (VF-029);
   until proven, resident paths stay experimental and the hybrid default
   ships.
4. **Soak:** repeatable spawn/destruction/reset cycles with no unbounded
   memory trend; longer campaign/thermal runs clean.
5. **Honest labeling:** every published number names device, browser,
   viewport, DPR, settings, seed, and commit; software runs never stand in
   for hardware runs.

## Explicit non-goals

No reduced spawn rates, weapon output, wreck lifetime, collision fidelity,
neighbor coverage, or damage detail for speed. No 1 Hz strategic-mode
substitution for combat. No stale-state simulation to smooth the UI.
