# The Grave Tide — space necromancers of the soulfire rite

The Grave Tide does not build a navy; it inherits one. Bone-white reliquary
barges wrapped in chain and tattered wing-mantles fight softly behind their
own line, because every death on the battlefield — friend or foe — is raw
material. When a hull dies within reach, a powered Soulthief Bell drinks the
escaping heat and patches the living. When a wreck cools, a Requiem Lash
caster opens a green channel over the corpse and rings its soul back into
motion as a puppet: the wreck's remembered class, ghost-green, slower, and
fierce for exactly fifteen seconds before the flame gutters out.

![A Grave Tide puppet rising with green soulfire in a live battle, framed by drifting ossuaries](images/grave_tide_puppet.png)

## Roster (modular/js/41-grave-tide.js)

All eight classes exist, from fighter to flagship, and heavier hulls carry
more of the rite:

- Grave Wisp — fighter — a wisp of chain and candlelight.
- Caustic — bomber — carries graveflares to blow the dead early.
- Censer — frigate — the smallest lash caster.
- Revenant — destroyer — lash and censer in a fast shrine.
- Sepulchre — cruiser — twin lashes; the standard wreck-raiser.
- Ossuary — battleship — twin lashes, tether, and its first bell.
- Boneyard — carrier — two hangars, a bell, and a raised-flight deck.
- Requiem Throne — flagship — the full arsenal: lashes, censers, flare, bell.

## The four signature systems

- Requiem Lash — fires a soul tether at one real nearby wreck. A powered,
  unobstructed channel burns for four seconds, then consumes the corpse and
  raises a green-flamed puppet of its remembered class at reduced strength.
  Hazardous or claimed wrecks resist the rite. Where the Grave Tide fights,
  the dead linger: while a live tide hull holds the field, true wrecks stay
  on the battlefield for at least nine seconds — enough for a lash to fly and
  its rite to finish — no matter how short the debris slider is set. Battles
  without the Grave Tide keep the configured cleanup timing byte for byte.
- Graveflare Mortar — a finite soul round whose impact on a wreck detonates
  the corpse early in a bounded green soul-burst. Ordinary impacts still
  strike like shells.
- Censer Tether — an interceptable anchor whose powered chain drains live
  shield energy from the bound hull and reweaves part of it as real repair
  material on the caster. Cutting the chain or the shield ends the tithe.
- Soulthief Bell — a passive powered bell. When any ship dies within its
  tolling radius, escaping souls partially restore this hull and its
  shields. It never fires; it waits.

## How a puppet behaves

A puppet is the Grave Tide preset of the wreck's class, riding the same hull
the faction's live fleet flies today. If the corpse is too mangled (under 35
percent of the preset's raw mass) the rite settles for the next smaller
class. Puppets inherit the wreck's drift, move at 0.85 drive, and expire
after fifteen seconds — their crews were never really aboard. They count as
Grave Tide ships to the tactics layer, can be fought normally, and their
death is ordinary death: nothing is spawned from nothing. Each team may hold
eight puppets at once.

## Counterplay

Shoot the casters before they choose their corpses. Break the line of sight
or kill the mount and the channel cancels. Detonate the wreck, shoot it apart
mid-channel, or catch the rite on a corpse the tide has already lost (its
nine-second protection ends with its last live hull). Blast the puppet itself
— fifteen seconds is a gift, not a lease. Shields end a censer tithe
instantly, and the bell only tows while powered.

## Proof

Run `node tools/regress_grave_tide.mjs` for the full contract suite
(identity, rite mechanics, save round-trip, presentation, and the Graveyard
Rite studio showcase).
