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
