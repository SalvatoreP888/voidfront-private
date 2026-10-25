# Staged Star Wars Destruction — Design (approved)

**Intent / why.** Every destruction beat reads as a single clean pop: fighters die in a
0.45s flicker, capitals in a one-second bloom-and-ring, hits are thin arcs. Goal:
movie-feel destruction — staged capital deaths, punchy impacts, felt scale.

**Goals.**
1. Multi-stage capital deaths: secondaries walk real breached damage sites, then
   venting/flicker, main fireball + traveling shockwave, breakup into the wreck
   system, lingering drifting debris.
2. Snappier impacts: harder flash, faster spark fan, expanding rings.
3. Subtle distance-scaled camera kick on big deaths via the existing shake system.
4. Fighter kills register (real flash + small fireball) while staying fast.

**Non-goals / anti-goals.** No sim changes (stage timings feed from existing
reactor/failure/damage-site state only); no audio; no beam/shield changes; no
readability loss on hit feedback; never strobing or uncapped particles. If
reduced-flash mode can't stay safe, that piece gets cut, not the mode.

**Constraints.**
- Presentation-only: no sim, save-format, or damage-number changes.
- Deterministic, world-RNG-free (existing integer-hash scatter only).
- Existing budgets keep their structure (hitEffects 240, catastrophe ring 512,
  Visual events 800, BLOOM 520 / TRAIL 200 / SPARK 520).
- reducedFlash respected on every new pass; spectacle-off frozen digest stays
  green unless the owner signs a re-baseline (granted here if an off-path moves).
- Monolith + manifest rebuilt only via `python tools/build_monolith.py`.

**Approaches considered.** Full staging (picked) vs tuning-only pass (keeps the
forgettable one-pop feel) vs throwaway spike first (slower to the real thing).
Picked full staging: the sim already tracks damage sites, failure timelines,
wrecks, and shake — the data exists, this is purely a presentation build.

**Decided.** Staging driven by existing `Destruction` status/timeline state;
secondaries, fireball, shockwave, debris live in the presentation layer
(`21-combat-presentation.js`, `26-catastrophe-presentation.js`, hit-effects
path in `03-main.js`); camera kick folded into current shake prefs; reduced
flash dims every new pass.

**Left to the builder.** Exact seconds, radii, flash peaks (tune by eye against a
big-battle capture); debris via existing wreck/chip records vs transient
particles; digest re-baseline only if an off-path moves.

*Approved by owner in chat; execution authorized with "execute".*
