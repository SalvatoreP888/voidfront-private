# The Voidfront observatory

The current [Living Fleets update](LIVING_FLEETS.md) adds a fourth encounter,
**Grand armada** (1,024 physical ships), plus working interiors and system
inspection/targeting. The original experience review below remains dated.

The primary experience is **spectacular fleet battles you create and watch**.
The interface should make staging an encounter inviting and make the ships,
their decisions and their destruction easy to see.

## Experience review — 2026-11-09

Screenshots were captured from the actual app before implementation, then
inspected locally. The review covered these steps:

1. **Opening battle / overview — visually crowded.** A full header, seven
   boxed tabs and a large purple briefing compete with the ships. The initial
   battle is still mustering, so the opening screen does little to show the
   game's spectacle. The physical hulls and faction silhouettes are the
   strongest material on the screen.
2. **New-battle workspace — capable, but demanding.** The ship previews are
   useful. A large options form, version labels and lengthy rules explanations
   stand between arriving and watching a distinctive encounter.
3. **Fleet Studio — powerful, but an expert starting point.** An empty custom
   library and engineering controls are useful to returning builders. They
   give a new spectator little guidance about what to create first.

The original screenshots are in ignored `_scratch/deslopify/01-before-desktop.png`,
`02-before-staging.png` and `03-before-studio.png`. These are current-run evidence,
not generated concepts. The review did not establish full accessibility
compliance or hardware performance.

## Implemented direction

- A consistent charcoal, warm-white and amber instrument theme replaces
  the mixture of purple cards, large rounded tabs and mismatched tool panels
  in Modern UI. Existing ship paint and faction identity remain the artwork.
- The overview gives three encounters an explicit starting point. The
  Encounter Archive previews actual authored component blueprints, names the
  matchup, identifies something to watch and exposes the repeatable seed.
- Launch is explicit and warns that it replaces the current battle. Browsing
  pauses the current fight; cancel restores its prior pause state. Rapid
  close/reopen is handled synchronously instead of depending on delayed native
  dialog events. Invalid seeds cannot start an encounter.
- Authored scenes run through the existing validated Fleet Studio API, in open
  space, with finite starting fleets and no automatic waves or carrier launches.
- Launch activates the cinematic director and yields the side panel to the
  battle. Close-up framing shows a real subject's hull, weapons and damage.
  Fleet view restores wider subject/target context. Warp framing retains its
  existing behavior. The ordinary director defaults to its original framing.
- Ship inspection restores the original fleet panel. Advanced theater and
  casualty information is under a disclosure; flagship and engagement camera
  controls remain directly available. Custom Battle, Fleet Studio and Shipyard
  remain the entry points for deeper creation.

| Encounter | Fleets | Starting ships | Watch for |
| --- | --- | ---: | --- |
| First contact | Terran Aegis / Veyra Visitors | 48 | Curving lens salvos against naval batteries |
| Against the swarm | The Ancients / Xenohive | 31 | Four relic capitals spending finite weapon reserves |
| Scrap & steel | The Militia / Machine Intelligence | 39 | Civilian wings against shieldless lattice hulls |

These are authored scenes, not balance ratings or large-battle performance claims.

## Validation

```bash
export CHROME_BIN=/usr/bin/chromium
node tools/serve.mjs 8742
# Second shell:
node tools/regress_observatory.mjs
node tools/regress_input_ui.mjs
python3 tools/build_monolith.py --check --manifest tools/build_manifest.json
```

The observatory journey exercises all three real encounters, seed validation,
pause/cancel and custom-workspace handoff, camera framing without changing the
battle, inspection, Fleet Studio, layout at five viewport widths, mobile
launching, browser errors and disposal. Its screenshots and current-run receipt
are written under `_scratch/deslopify/verified/modular/` by default. Set
`VF_BASE_URL` and `VF_APP_PATH=Voidfront_Ancients_Ascendant.html` to exercise the
standalone entry point; its evidence uses a separate `standalone/` directory.
The suite is included in smoke and standalone compatibility profiles.

Browser checks use the repository's software harness. They establish the
tested CPU/Canvas interaction paths, not hardware-GPU quality or performance.
The initial focused run passed 39 observatory checks on each of modular and standalone
HTTP entry points, and all 148 existing input/focus checks across desktop/mobile
and Modern/classic UI. Build freshness, test-runner inventory and whitespace
checks passed. Direct `file://` navigation could not be exercised: managed
Chromium rejected it with `ERR_BLOCKED_BY_ADMINISTRATOR`; the standalone HTML
was tested through the repository's loopback server instead.
The pre-existing Rust embed name-metadata reproducibility failure remains
separate from these presentation changes. Full release/soak qualification is
outside this focused pass.

## Cinematic Update

The subsequent [Cinematic Update](CINEMATIC_UPDATE.md) implements the deeper
battle overhaul: physical exterior finishes, a cached projectile renderer,
staged destruction and impact animation, thruster plumes, original stereo
combat audio, an engagement director, cinema launch and real aftermath/replay.
It includes a separate verification gate and paired complete-save evidence.
