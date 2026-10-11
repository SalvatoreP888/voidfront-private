# Fleet Studio

Open **Fleet Studio** in the navigation bar to build an original faction,
compose a battle, or test the current Shipyard design. The existing browser
runtime and standalone HTML both include the studio.

## Build a faction

1. Choose **My factions → New faction**. The roster starts empty.
2. Set its name, description and hull, trim and engine colors.
3. Choose a ship class and **Build a new roster ship**. Shipyard opens a blank
   grid with the full component catalogue. **FRONT →** always points right,
   including while inspecting, panning or editing on a narrow screen.
4. Build a valid connected ship and **Save blueprint**. It is added to the
   faction roster. Repeat for every design you want to field.
5. Set each design's opening count, production setting and role tag. Multiple
   designs can share a class. A count of zero reserves a design for production
   or carrier launches without placing it in the opening fleet.
6. Assign a fighter in **Carrier launch design** if your ships have hangars.
   An unassigned custom carrier produces no stock replacement craft.

**Add current shipyard design** explicitly copies a design into the roster.
New factions do not receive automatic stock ships. One valid starting design
is enough to field a faction; building every class is optional.

Roster entry IDs survive edits. The last 20 previous blueprints are retained
per entry, with mass/hull comparisons and restore controls. Editing a library
faction does not change the roster revision or colors of an active battle.

Export `.vffaction` packages to back up or share your identity, complete
roster, launch assignment and design history. Importing the same faction ID
updates the local library. Package imports validate the schema, designs and
physical size before writing; failed storage writes preserve the old library.
Unreadable libraries expose backup and recovery controls that preserve the
original bytes before replacement.

## Compose and watch

In **Battle builder**, select each faction and add designs with their counts,
or use a custom faction's opening roster. Choose a seed, formation and fleet
separation. Carrier production and reinforcement waves are separate options.

**Watch this battle** starts the requested matchup in open space. Save scenes
locally or export `.vfscene` packages. A saved scene retains its embedded
faction revisions and ships. **Rematch** repeats the last started scene with
the same seed and rules. Failed setup validation preserves the current battle;
placement failures restore its checkpoint.

The Director gives player designs and damaged ships more attention. Use a
trial result's **Follow** button to pin a surviving ship and disable automatic
camera selection.

## Test and revise

Use **Test ship** in Shipyard or **Test** on a roster card. Choose an actual
opponent hull and seed. Trials stop at a fleet loss or 60 simulated seconds.
Reports show hull, available power/thrust, surviving weapons and the first
disabled system, using the actual component state. Destroyed vessels report
zero available systems.

**Retry same matchup** recreates its initial gameplay state and RNG; session
bookkeeping epochs still advance. **Edit tested ship** opens the tested design.
Save changes, then test the current design to compare its behavior. **Return to
previous battle** restores the saved actors, projectiles, damage and RNG.
Studio and Shipyard keep the background battle paused while transferring
between editors. Closing them, or returning from a trial, restores the prior
battle's pause setting.

## Combat presentation and movement

New battles use `effects-v2`: actual mounted-thruster exhaust, maneuvering jets,
weapon-colored muzzle flashes and trails, layered beam art, directional impact
sparks, shield ripples, explosion waves and cooling breach rims. Custom weapon
fire receives sound cues and heavy firing/hits have a capped low-frequency
audio layer. Decoration never consumes simulation RNG or removes actors.
The decorative event queue has 800 slots; detail settings affect visual cues.
Exhaust detail is suppressed at subpixel scales while ships remain simulated.

**Refined maneuvering** is enabled by default in scenes and trials and is also
available in V3 Battle setup. Its `flight-v2` controller smooths acceleration,
braking and heading changes through the existing physical thruster solver.
Surviving engine placements, power, mass and inertia still determine the
available force and torque. The fixed tick and existing collision/damage
systems remain authoritative.

Older battle saves retain their original effects and exact legacy arithmetic.
Starting a new scene or resetting the sector enables the current presentation.
The design direction draws inspiration from Cosmoteer's shipbuilding and
sandbox battles; all implementation and procedural art here are original.

Validation and qualification limits: [VF-060 verification](VF060_VERIFICATION.md).

Frontier Defense Command ships and all four kinetic parts are available in scenes, rosters and trials. See the [Frontier fleet guide](FRONTIER_DEFENSE_COMMAND.md).
