# VF-052 verification

This release implements the requested slower, heavier battles and unarmed
owned warp anchors. Faction designs, palettes, Shipyard assemblies, independent
pilots, shields, native weapon families, physical impacts, crew, reinforcements,
production, repairs, sandbox commands and the existing performance kernels
remain. New-battle outcomes intentionally change with the new pacing rule.

Frozen game source: `91b6a4f34a37b75ed8ecad36362983ec89c32eec`.
Frozen pre-pacing VF-051 archive: `e2e23ad7b8f499f54574c383142a8469dd3a4b1a`.
The build uses seventeen inputs and builder `vf052-1`; standalone SHA-256 is
`2fc639c4252bf066988eb895692e0eaa42b8e4568f71af8c64d8c3b7d448f783`.
The release report binds the exact source, commands, complete outputs, raw
measurements, saved-state fingerprints and build manifest. Documentation and
raw evidence commits leave those game inputs unchanged.

## New battle behavior

The saved `heavy-v1` rule scales each faction's own definition. These are
multipliers of its previous class values, not replacements for faction identity.
Custom Shipyard ships use the same class baseline and retain their construction
ratios, connected parts and actual mounted force/mass/inertia physics.

| Class | Speed | Acceleration | Turn rate | Hull strength | Ballistic main recovery |
|---|---:|---:|---:|---:|---:|
| Fighter | 0.72× | 0.70× | 0.85× | 1× | 1× |
| Bomber | 0.65× | 0.55× | 0.65× | 1× | 1× |
| Frigate | 0.62× | 0.48× | 0.55× | 1.25× | 1.10× |
| Destroyer | 0.55× | 0.38× | 0.45× | 1.50× | 1.15× |
| Cruiser | 0.48× | 0.30× | 0.36× | 1.80× | 1.25× |
| Battleship | 0.42× | 0.24× | 0.30× | 2.20× | 1.35× |
| Carrier | 0.42× | 0.24× | 0.30× | 2× | 1.35× |
| Flagship | 0.40× | 0.22× | 0.28× | 2.25× | 1.35× |
| Bastion | 0.38× | 0.20× | 0.25× | 2.30× | 1.35× |
| Spear | 0.44× | 0.26× | 0.32× | 2× | 1.30× |

Cruisers and heavier hulls hold their heading through small correction vectors
at a firing station. Their angular demand has a deadband and damped torque;
intentional broadside facing still works. Mounted jets, damaged-drive drift,
unpowered inertia, real mass-center rotation and detached-piece velocity remain.
Warp spooling also obeys each hull's slow turn limit.

Hull reinforcement changes actual material damage calibration through rated
hull strength. It does not discard hits or add invulnerability: reactors,
engines, guns and connected blocks can fail, and overwhelming hits still kill.
Existing directional shield capacities, recharge and weapon hit energies remain.
A test battleship takes four 350-energy hull hits with shields disabled, retains
both core and engines, then accelerates under its surviving actual thrusters.

Ordinary ballistic muzzle speeds halve; rail/gauss/relic energy rounds use 0.60×,
seekers/ram drones 0.55× and point defense 0.70×. Aim prediction, guided engine
acceleration/braking and main-shot expiry use the slower flight speed. Main
weapon range and the guided ordnance's useful reach remain. Parent/daughter
motion, spall, fuses, interception, obstruction, ricochet and voxel hits remain
physical. Continuous beams keep their existing behavior, as does point-defense
recovery. Longer ballistic main recovery uses normalized weapon heat.

## Warp anchors

Sites 5–9 (Sol Transit Gate, Concord, Centauri West/East and Outer Nidus Gate)
are unarmed ring/pylon anchors. They retain their footprint, capture zone,
supply links and refit access. Their target stays empty and they generate no
shots. Ordinary outposts keep their real defensive batteries.

Either side can receive its fleet at its closest supplied, uncontested owned
anchor in the next system. Neutral, enemy, isolated, contested or disabled
anchors cannot receive that fleet. Losing eligibility while charging/cruising/
emerging redirects to the ordinary arrival lane. Arrivals remain collision-safe;
blocked lanes wait without losing actors. Sol to Nidus still requires two
adjacent jumps and a real Alpha arrival/stabilization. The existing Concord
warp option controls owned-anchor arrivals, and the manual Concord order remains.

## Archives and fidelity

New battles, reset and reusable setups enable the new pacing. Running saved
battles without the marker retain their original definitions, velocities,
weapon recovery and gate behavior. Save validation rejects unknown or
inconsistent pacing before changing the current battle. Definitions are
reconstructed from the document's rule before the loader commits its globals.
The controller has no unsaved history; physical drive angular velocity remains
saved, with exact continuation.

The frozen VF-051 comparison uses a real 600-ship engagement and full save
continuation. Earlier V3 and V2 archive gates retain their independent VF-049
and VF-048 references. Historical golden files and earlier release evidence
remain byte-identical. The original faction definition body, hull damage body,
static motion, circle intersection and complete JavaScript contact body are
also byte-identical to VF-051; the release report records their body hashes.
Fixed 1/60 time, AI cadences, three ordered contact passes, production governors,
projectile ordering, wreck/debris lifetimes and offscreen simulation remain.

## Qualification

All **42 final local runs pass** (31 primary and 11 sustained/scale/standalone
runs), with one expected unavailable hardware-adapter skip. The raw release
report contains all complete outputs; 29 qualified reports bind to the frozen
source. All 343 historical golden/evidence files remain unchanged.

Pacing/anchor gates cover all 138 designs on both sides, 30-second heading
stability, slow deliberate broadside turns, damaged-capital forward thrust,
overwhelming lethality, physical muzzle speed, moving-target leading, guided
engine speed/life, weapon heat, ten owned-gate arrival combinations, denied
arrivals and ownership loss, mobile controls, atomic invalid-save rejection,
new save continuation and a frozen VF-051 600-ship archive. Modular and
standalone both pass. Existing component, force/torque, contact/rollback,
54,000 voxel-trace, all-faction weapon, workspace, editor, AI, formation,
sandbox, specialist, save, spatial, roster, telemetry and Alpha gates pass.

Four 3,600-tick three-system scenarios retain production, reinforcements,
damage, destruction and exact 120-tick portable continuation:

| Scenario | Initial ships | Final live ships | Peak sampled rounds | Peak sampled wrecks | Save continuation |
|---|---:|---:|---:|---:|---|
| Mixed | 1000 | 726 | 1258 | 465 | Exact |
| Militia | 600 | 318 | 1155 | 800 | Exact |
| Capital | 180 | 1377 | 2789 | 327 | Exact |
| Machine | 1000 | 999 | 536 | 1674 | Exact |

The 1,000-, 2,000- and 5,000-ship scale fixtures use three alternating
native/complete-JavaScript pairs, 180 warmup ticks, 180 measured ticks and
60 rendered frames per sample at 1,280×800/DPR 1. Every full-state,
battle-pixel and minimap-pixel pair matches exactly. The 5,000-ship checkpoint
has 4,909 live, engaged ships. Host packet/recovery and native contact failure
checks also pass. No ship/projectile/contact work is discarded.


All timings use local Chromium software CPU/Canvas. Native/fallback comparisons
use identical new content and pacing. They are correctness/stability evidence,
not a performance gain claim against a differently balanced older release or a
hardware-device FPS qualification. GPU host recovery is tested with mocked
packets; the hardware-adapter probe has one expected skip. These listed short
fixtures and one-minute sustained battles do not qualify an hours-long memory
plateau or every historical save. Local results do not establish remote GitHub
Actions status.

## Reproduce and rollback

Run the source-bound commands/environments in
`tools/perf_evidence/vf052-release-verification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)),
one browser suite at a time. Serve modular, standalone and the frozen archives
with `tools/serve.mjs`. Run `python tools/build_monolith.py --check` for exact
standalone parity. CI has new modular and standalone pacing/anchor gates.

Start a new battle to use this release's pacing; opening an older battle keeps
its original rules. For rollback, restore the full frozen VF-051 revision on a
normal branch and verify it, then merge normally. Never rewrite main. Keep new
pacing saves with the release that understands their rule; do not reinterpret
reinforced HP or anchor ownership using older game definitions.
