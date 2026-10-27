# The Grave Tide — Necromancer Faction Design (draft, pending owner approval)

**Intent / why.** A 26th playable faction: space necromancers who raise the battle
dead. The roster already converts *living* ships (Assimilation Conclave) and
*throws* wrecks (Inertial periapsis), but nothing ever **raises the dead** — the
single most dramatic thing the game's real physical wreckage system enables.
The owner chose this fantasy in brainstorming and delegated all details
("surprise me"). Success: a demo battle where fresh wrecks visibly rise as
green-flamed puppets and turn the fight, and the owner's reaction is
"that's exactly the fantasy."

**Goals.**
1. `gravetide` faction registered as the sixth science-fiction fleet: eight
   authored hulls (Grave Wisp, Caustic, Censer, Revenant, Sepulchre, Ossuary,
   Boneyard, Requiem Throne), bone-white/iron-grey with soul-green (#5fe6a6)
   trim, selectable on every fleet picker for either team, full profile,
   doctrine and faction sound entry.
2. **Requiem Lash** (ritual channel): fires a soul tether at one nearby wreck,
   channels ~4 s (power, line of sight, wreck still present), then physically
   consumes that wreck and raises a **puppet**: a real ship of the class the
   wreck remembers (wreck fragments carry the source `type`), built from a
   Grave Tide ghost preset, TTL ~15 s, ordinary AI, original-class guns at 60 %
   damage.
3. **Soulsurge**: a puppet destroyed by damage explodes in a bounded green
   soul-burst (finite area damage + physical impulse). A puppet whose TTL
   merely expires fades out quietly instead.
4. **Censer Tether**: sustained beam onto an enemy ship that drains shield
   energy and converts it (at a loss) into hull repair on the caster. Uses the
   existing resource-host `drainShield` + `repairSurviving`.
5. **Graveflare**: pays power + ammo to detonate one nearby wreck early as a
   soul-burst.
6. **Soulthief Bell** (passive mount): when any ship dies within its radius,
   the caster's hull and shields are partially restored. This realizes the
   promised "every kill heals them" life-drain as a real component.
7. Save/load: `gravetide` state (channels, puppets, bell charges) round-trips;
   every pre-existing save loads unchanged, defaulting missing state to empty.
8. Determinism holds (fixed-seed parity), a new regression suite passes,
   monolith + manifest rebuild, docs + changelog entries.

**Non-goals / anti-goals.**
- Not exact ghost replicas of the dead ship. Verified in code: a wreck
  fragment keeps only the class (`type`) and material, never the blueprint or
  custom paint. Puppets are Grave Tide ghost hulls **of that class**. Chasing
  exact-hull ghosts would require surgery on destruction, save codec and
  renderer for marginal gain — anti-goal.
- No raising hazard-active or reserved wrecks (catastrophe hazards, debris
  reservations, Inertial periapsis claims all block the lash).
- No crew-ledger casualties for puppets (the dead have no crew), no
  production output, no salvage credit for expired puppets.
- No unbounded snowball: hard puppet cap per side and one channel per lash
  mount. A Grave Tide that wins only because the graveyard ran out of holes
  is a failure; kills still win.
- No new save-format version; no changes to existing 25 factions, stock
  hulls, `fleet-hulls-v1` rule, or the frozen 20-faction baseline battles —
  new behavior is strictly gated behind the faction being selected, like the
  Conclave's.

**Constraints.**
- Module interface follows `32-assimilation-conclave.js` exactly: faction,
  profile, doctrine, exactly 4 specs/weapons (enforced by `33-sci-fi-fleets.js`
  registry), preset(type, C) authored assemblies, initMount/validateMount/
  updateMount, validate(state)/create(host), goal, definition, nativeScale,
  transferFragment, diagnostic, workerSource.
- All spawning goes through the resource-host pattern (`36-sci-fi-resource-
  host.js` `spawnDrone` is the model): paid ammo+energy, analytic launch point,
  occupancy veto, `capPayload`, launch recoil, fighter-count governors, TTL via
  `sciFiExpires`. New sibling call: `spawnPuppet(wreck, mount, options)` —
  consumes the wreck body and spawns the ghost at its place.
- Soul-bursts route through the existing bounded explosion commit path (the
  nuclear-strike AoE precedent), with radius/energy caps; shields and terrain
  stop them like any blast. No free damage.
- Death broadcast: the host calls `controllers.gravetide.onDeath(dyingBody,
  killerId)` from every death-commit site in `03-main.js` (catastrophe
  `commitDeath` and plain kill paths). One host hook serves both the bell and
  the soulsurge.
- Registry/save wiring: `33-sci-fi-fleets.js` (module list, key count check
  5->6, `validateSnapshot`), `05-save-codec.js` (faction keys ~line 871,
  sciFi state rows validated like Conclave drone rows, puppet ship fields),
  `03-main.js` (controller wiring, mount round meta `kit.fleet==='gravetide'`
  like conclave/sporehost, FACTION_SOUND, campaign site-name entry),
  `10-component-core.js` glyphs for the four new mounts.
- `modular/index.html` + `tools/build_manifest.json` updated; monolith rebuilt
  only via `python tools/build_monolith.py`.
- Existing digest/determinism suites stay green; Grave Tide content changes
  nothing when the faction is not picked.

**Approaches considered.**
1. *Data-only custom-faction path* (the Militia route): zero core edits, but
   it physically cannot raise the dead. Rules itself out — it deletes the
   fantasy.
2. *Conclave-pattern faction module* (picked): proven interface; precedents
   exist for every needed primitive — team conversion, TTL spawns, wreck
   consumption/salvage, shield drain, hull repair, wreck targeting
   (periapsis). Costs a modest set of core wirings listed above.
3. *Deep wreck rework* (ghosts remember exact hulls): invasive across
   destruction/save/render, violates the historical-save promise. Rejected.

**Decided (owner, in conversation).** Necromancer faction; puppets rise from
wrecks green-flamed and reduced-strength; soulsurge on violent puppet death;
life-drain healing on kills; the three signature weapons (lash, flare,
tether); name "The Grave Tide"; hull names and the fragile "dying is
ammunition" doctrine; bone-white/soul-green identity; eight-hull roster.

**Decided (agent judgment, owner may veto).**
- Puppet = Grave Tide ghost preset of the wreck's remembered class (code
  reality: exact dead-ship identity is not stored on wrecks).
- Fourth mount = Soulthief Bell, chosen to satisfy the registry's four-weapon
  rule while delivering the promised kill-heal as real, inspectable hardware.
- Puppets die two ways: damage -> soulsurge; expiry -> quiet green fade.
- One wreck raises a puppet of its class, downgraded by consumed-wreck mass
  thresholds (a wing-sized fragment never raises a battleship-class ghost;
  heavy classes require a heavy wreck fragment).
- Caps: 8 puppets per side, 1 active channel per lash mount; Grave Tide's own
  dead count for everything (raising them and ringing the bell).
- A lash locks its target wreck with a state row (periapsis-claim precedent);
  two casters cannot raise the same corpse.
- Conclave-converted ships that later die feed the bell and can be raised.

**Left to the builder.** Exact tuning (ranges, energy/ammo costs, cooldowns,
mass thresholds, burst radius/damage) chosen by eye against a big-battle
capture; glyph artwork for the four mounts; showcase hint text in the fleet
studio; whether `22b-faction-recipes.js` must be regenerated for shipyard
library listings (depends on preset auto-discovery — verify during the plan);
seeded test fixtures.

**Risks.** Core wiring touches hot files (`03-main.js`, save codec); mitigated
by the strict gate (faction not selected = zero behavior change), the existing
Conclave test pattern, and fixed-seed parity checks.
