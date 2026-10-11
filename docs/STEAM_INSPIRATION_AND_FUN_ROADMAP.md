# Steam inspiration and the next fun improvements

Research date: October 10, 2026. Sources are the games' current Steam store
pages, retrieved through Steam's public app-details API. The comparisons below
use developer descriptions, not an independent hands-on playtest or a survey
of player reviews. Recommendations are original adaptations for Voidfront.

Voidfront's chosen fantasy is **build ships, author a faction, and watch
spectacular sandbox battles**. Preserve the full component catalogue and quick
build–test–refit loop. Detailed systems should explain interesting outcomes
without making a large fleet require individual micromanagement.

| Reference and source | What the store page establishes | Useful adaptation for Voidfront |
| --- | --- | --- |
| [Cosmoteer](https://store.steampowered.com/app/799600/) | Individual modules and floor plans affect combat; autonomous crew operate systems and carry munitions; modules can be targeted and destroyed, and ships split apart; unlimited-resource Creative Mode and shared designs. | Make layout failures readable, provide repeatable design trials, and let players aim at exposed systems. Model supply as connected compartments first, before considering individually simulated crew. |
| [Reassembly](https://store.steampowered.com/app/329130/) | A quick ship designer, growing modular vessels, ships producing fleets, reactive AI, weight-bearing physics, and asynchronous sharing of player creations. | Fast faction roster iteration, portable challenge packs and faction tournaments. Let victories reveal which designs deserve a refit. |
| [NEBULOUS: Fleet Command](https://store.steampowered.com/app/887570/) | Individually simulated subsystems, hardpoint assignments, damage control, radar occlusion, electronic warfare, fleet point budgets, and asteroid cover. | Clear shield-facing decisions, role-based formations, cover-aware scenarios and a later sensor/jammer layer. Keep the spectacle readable in 2D. |
| [From the Depths](https://store.steampowered.com/app/268650/) | Modular custom weapons, creative design testing, faction campaigns, automation and physics recalculated when blocks are added or destroyed. | A meaningful test range and design telemetry; later, limited weapon assembly and simple behavior cards. Mass, inertia and surviving thrusters should explain damage-induced handling changes. |
| [Nimbatus](https://store.steampowered.com/app/383840/) | Physically simulated parts, unlimited sandbox controls, autonomous sensor/logic construction and competitive arenas with different objectives. | Push-out, escort and salvage challenges alongside annihilation. Small behavior presets can make a design feel purposeful without requiring a programming interface. |
| [Airships: Conquer the Skies](https://store.steampowered.com/app/342560/) | Module layout matters; high-level commands include ramming and boarding; ships can burn, explode and break apart; authored missions and conquest. | Give players visible decisions around scram, retreat, venting and recovery. Later, rescue and boarding objectives can make disabled ships useful instead of disposable. |

## What this update already contributes

The destruction/faction update implements finite reactor intervention windows,
magazine cookoffs, isolation and venting, real hazardous fragments, causal
failure timelines, three original faction rosters, nine distinct weapon
mechanics, and authored showcase battles. Fleet Studio already supports custom
factions, scenes and repeated trials. These are the foundation for the ideas
below; a complete crew simulator, campaign overhaul, multiplayer and Steam
Workshop integration are separate future projects.

## Recommended additions, in order

1. **Faction tournament with instant refit and rematch.** Choose saved factions,
   fleet budgets and a fixed seed; run mirrored matchups, show wins, damage,
   survivors and cost efficiency, then jump directly to the losing design.
   Provide a small preset bracket and a repeatable same-opponent rematch.
   Acceptance: swapped sides and repeated seeds reproduce outcomes; the result
   links to the exact roster designs; changing a design does not alter old
   recorded results. This creates a repeatable reason to build every roster
   ship, with relatively little new simulation work.

2. **Subsystem targeting and counterplay.** Add optional orders to suppress
   weapons, breach a selected shield facing or disable propulsion. Resolve
   targets through surviving exposed material and real firing lines. The
   inspector should explain blocked shots and destroyed targets.
   Acceptance: shields and cover still intercept; a removed component cancels
   or reacquires the order; autonomous fleets retain a useful default.
   This is the strongest next Cosmoteer-inspired combat addition.

3. **Layout telemetry and failure replay markers.** Show thrust vectors and
   center of mass in the editor, plus weapon arcs, generator coverage and
   isolated compartments. After a trial, mark the first lost supply path and
   consequential failures on the blueprint. Add event-camera bookmarks before
   pursuing full rewind, which needs deterministic checkpoints and input logs.
   Acceptance: overlays are derived from the same simulation data; editor and
   trial agree; reading or drawing telemetry never advances time or RNG.

4. **Salvage, rescue and objective battles.** Disabled hulls and actual wreck
   mass become recoverable objectives. Start with an escort route, a wreck
   retrieval zone and a defend-the-reactor comparison challenge. Reward a
   recovered design or roster variant rather than introducing a compulsory
   economy into Creative Mode.
   Acceptance: wrecks retain finite inventories and hazards; rewards cannot
   duplicate salvage; scenario success is independent of camera/rendering.

5. **Simple autonomous behavior cards.** Per-roster presets such as broadside,
   flank, screen, retreat on a specified shield failure, and recover debris.
   Add a small condition/action surface only after preset behavior is clear.
   Acceptance: the inspector explains the active decision; saves preserve the
   order; large-fleet CPU cost is measured; no new actor-count shortcuts.

6. **Physical supply compartments.** Connected power/ammo routes make protected
   corridors, batteries and distributed stores valuable. Start with bounded
   graph updates on topology changes and visible routing failure, rather than
   thousands of additional crew actors. Provide an optional advanced rule and
   migration marker because this changes existing blueprint balance.
   Acceptance: supplies are conserved through splitting and saves; routes
   rebuild only after real changes; old rules continue to reproduce old games.

## Three original challenge ideas

- **Lightning court:** Stormglass fights around conductive relay wrecks. Win by
  keeping a vulnerable command ship powered while breaking enemy seed circuits.
- **The impossible tow:** Meridian Loom retrieves a failing reactor section
  through an asteroid gap. Win by venting safely and delivering the real wreck.
- **Heavyweight sumo:** Inertial Court competes to push opposing surviving hulls
  out of a marked arena. Momentum and useful thruster placement determine the
  outcome; damage is optional.

These are proposed scenarios, not claims of implemented modes. Their visual
language, names, blueprints and mechanics should remain original to Voidfront.
