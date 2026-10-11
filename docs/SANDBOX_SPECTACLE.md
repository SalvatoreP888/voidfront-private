# Compact fighters and cinematic jumps

New V3 battles use smaller physical fighters and committed attack runs. Fighters
have 55% of their previous linear dimensions; bombers and capital ships retain
their sizes. Original faction silhouettes, part layouts, HP and weapons remain.
Hull cells, collision radii, mounts and mass centers use the same scale. Mass
follows area, and rotational inertia follows the resulting geometry. Mounted
propulsion retains its acceleration limits. Lighter ships respond more strongly
to the existing physical weapon recoil.

Fighter reactor failures stay local to their own reactor cells. They consume the
remaining reactor charge and can destroy a fighter through actual core loss,
but do not send damaging reactor pressure into nearby ships. Detached fighter
reactors follow the same rule. Their warnings are proportional to the small
physical hull, and death bursts are brief. Warning fuse timing is unchanged.
Capital ships and bombers keep their existing destructive reactor behavior.
This prevents densely packed fighter
wings from turning into chains of capital-scale reactor blasts. Ordinary
collisions with the remaining physical debris can still damage a ship.

With **Individual pilots** and **Agile fighters** enabled, a fighter intercepts
its target, commits to a nose-gun pass, then carries its velocity into a breakaway
turn. Manual orders, withdrawal, carrier-loss regrouping and squadron priorities
still take precedence. Maneuver state lives on the saved pilot, so resuming a
battle preserves an active pass or breakaway.

Close views add a short exhaust curve at each working main thruster. The curve
uses the real throttle and velocity, has a radius-based length limit, and stores
no trail history. Distant views and reduced-motion/reduced-flash preferences skip
it. Fighter muzzle flashes also follow the smaller physical radius.
Combat impacts use one visual path, avoiding doubled shockwave rings from the
same physical hit. Shield impacts retain directional feedback.

System jumps now show field charging, a final departure pull, an exit wave,
an opening destination aperture, emergence and a settling wave. Following a jump
frames nearby ships sharing the route and group. Director/follow captions name
the current stage and route. These effects read the existing transfer state;
travel duration, physical arrival, crew, damage, weapons and RNG stay intact.
**Follow a warp** keeps the player's chosen simulation speed.

## Try it

Download the current GitHub **main** ZIP into a fresh folder and launch
`Voidfront.cmd`. Choose **V3 Battle → New battle** or **Reset sector** to use the
new fighter rules. Stage a carrier/fighter matchup, select a fighter and follow
it at close zoom. **Systems → THREE-SYSTEM THEATER → Follow a warp** starts a
real campaign jump. You can also send selected capital ships to another system.

Existing live saves retain their recorded fighter dimensions and handling.
Starting a new battle applies the `compact-fighters-v1` rule; importing a
blueprint into a new battle uses the new physical scale for its fighter class.

## Performance and research

Added fighter traces and warp rings use fixed primitive counts, detail thresholds
and view culling. Fleet warp framing caches one numeric frame per followed ship
and tick. These are bounded presentation changes, not a claim of 60 FPS during
massive battles. The [VF-062 performance plan](VF062_PERFORMANCE_PLAN.md) remains
the separate path to qualifying that goal on real gaming hardware. See
[VF-063 verification](VF063_VERIFICATION.md) for this update's measured results.

The requested [Cosmoteer wiki](https://cosmoteer.wiki.gg/) research is pending
network access. The active cloud proxy rejected the home page, API, robots and
sitemap before reaching the site. A narrow `cosmoteer.wiki.gg` domain requirement
has been saved in the environment draft; the draft must be applied/published in
environment settings. No wiki pages have been read, and this implementation is
not presented as a completed whole-wiki analysis.
