# Fidelity contract (non-negotiable, applies to every item)

From master plan §2, condensed as the working gate list:

VF-045 applies the user's requested heavy-impact correction to V2 only:
contact damage uses the actual swept voxel, and overmatching energy expands
the physical damage footprint (see `docs/V2_PREVIEW.md`). V2 outcomes are
intentionally different from `ef13d8e`; V1 must preserve its complete ordered
state against that accepted baseline. The original historical golden remains
untouched; its already documented baseline mismatch is not a new regression.

VF-047 corrects the V2 strike-craft half-strength damage cliff: the shock
footprint grows continuously between half and full rated hull strength.
Ricochet chips and internal burn/corrosion remain local on fighters/bombers.
Direct heavy hits, near explosions, V1, capital hulls and weapon stats retain
their accepted behavior. V2 battles intentionally change in this damage band;
implementation fidelity compares the same corrected damage rules.

VF-048 adds the user-requested component-grid fleet as an explicit new battle
rule. Its new geometry and component failures intentionally change outcomes
when enabled. Ordinary V1/V2 preserve full state and pixels against the accepted
references. V2 outcome-sensitive gates now pin VF-047; the original VF-045
geometry/steering oracles and accepted V1 reference remain independent. Custom
ships may coexist with native hulls and use distinct blueprint template keys.
No fighter governors, AI cadences, ordered impact paths or performance kernels
are replaced. See `docs/COMPONENT-SHIPYARD.md` for compatibility and rollback.

1. Fixed `1/60` timestep and current subsystem cadences. Render
   interpolation may change presentation, never authoritative combat state.
2. Preserve factions, weapon behavior, directional shields, shield surges,
   nuclear strikes, voxel-supported mounts, connected-component breakup,
   wreck interactions, crew accounting, production, refitting, legal warp
   travel, and manual/sandbox controls.
3. Preserve off-screen battles. Camera/zoom must not change damage,
   collision outcomes, production, targeting cadence, or survival.
4. No silent caps: never drop ships, projectiles, impacts, or destruction
   for speed. Exhausted resources grow/chunk storage, drain work, use a
   correct fallback, or pause with an explicit diagnostic.
5. Balance values stay: the 500/1,000 fighter checks are existing production
   governors. Consolidate into documented config without changing values;
   raising them is a separate balance/scenario change (see
   `docs/LARGE_BATTLE_GATES.md`).
6. No automatic hits, no ignored friendly obstruction, no shortened debris
   life, no undocumented contact-iteration reduction.
7. Ordered gameplay is behavior: CPU iteration order, target reservations,
   RNG consumption, spawn timing, shield depletion, interception, and
   penetration order.
8. Keep a runnable pinned reference + independently switchable backends. A
   failed candidate must not invalidate the stable release.
9. Projectiles: stable compaction only (no blind swap-remove); no globally
   time-sorted solver; no readback removal before consumers migrate; GPU
   impacts need an ordered, revisioned, overflow-handled protocol.

Enforcement: golden fingerprint `a80212f3…4ca4d0`
(`tools/golden/rounds_cpu.json`) bit-identical at every commit; the 8
regression suites green with 0 fail / 0 skip.
