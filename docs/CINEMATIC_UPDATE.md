# Voidfront — Cinematic Update

This records the preceding presentation revision. The current
[Living Fleets update](LIVING_FLEETS.md) adds versioned physics and systems.

The 2026-11-09 update makes **spectacular fleet battles you create and watch**
the main experience. It ships as the same self-contained HTML game and the
same modular application. Existing saves and combat rules retain their meaning.

## What changed

Ships now have continuous armor, broad faction markings, layered plating,
weapon housings, engine nozzles and small windows. Naval, saucer, organic,
machine, militia and relic construction have distinct finishes. The exterior
is baked through the exact occupied physical cells: a destroyed column opens
a real transparent hole. Systems/cutaway remains available for engineering.
Cached deep-space scenery adds restrained parallax behind the fleets.

The new renderer distinguishes hot kinetic tracers, elongated rail shots,
physical rockets, pulsating plasma, lens discs and crystal shards. Their noses
follow the real projectile positions. Existing seeker, ram-drone, biter,
ancient-spear and specialist beam presentation keeps its dedicated path.
Impacts show localized shield arcs or hot hull spall. Real destruction events
animate through ignition, expanding shock, embers and fading smoke. Plumes
follow the mounted thrusters and their actual thrust. Idle shield outlines
are subdued so that impacts and the ship itself remain readable.

The sound mix uses original layered oscillator/noise synthesis, separate
weapon families, stereo positioning, filtered transients, low engine ambience
and compression. Launch exposes an explicit Battle audio checkbox and opens
the audio context in the launch gesture. The cinema dock provides Sound on/off.
Pause, hidden-page and sound preferences gate the mix; disposal stops its
sources. The budget is 24 audio sources with per-family event spacing.

The director uses recent firing, damage and reactor failure to choose subjects,
alternating close shots with fleet context. Cinema view can start directly
from an encounter. The archive contains three repeatable, finite fleets, with
real blueprint previews and immediate contact distances. Custom battle,
Shipyard and Fleet Studio remain available. Actual arena completion opens an
aftermath view with the winner, survivors, losses, leading contributor, final
battle image and same-seed replay.

## Engine boundary and resource use

`43-cinematic-art.js` owns cached hull finish and scenery.
`44-battle-audio.js` owns disposable Web Audio resources.
`45-cinematic-engine.js` owns cached projectile/effect sprites and animation.
`42-observatory.js` owns staging, director controls and aftermath UI.

Previously, common projectile rendering rebuilt trail geometry and changed
Canvas state for every round. Common projectiles now use one cached sprite
draw each. GPUCanvas2D has a direct textured-quad path through its existing
atlas; Canvas uses the same sprite artwork. The sprite cache holds at most 96
entries. Existing presentation-event rings feed age-based effects; no extra
simulation particle list is created. At most 1,000 presentation events are
drawn per frame. These budgets apply to decoration and sound, never actors,
physical projectiles, damage, contacts, ammunition or wreck lifetimes.

The fixed timestep, ordered RNG, AI, weapon values, component geometry,
shields, damage and physics kernels are unchanged. Spectacle preferences
disable the new animated projectile/effect layer. The original component
cutaway and specialized projectile renderers remain available.

## Verification and limits

Run suites sequentially with the repository's Chromium harness:

```bash
export CHROME_BIN=/usr/bin/chromium
node tools/regress_cinematic_update.mjs
node tools/regress_observatory.mjs
node tools/regress_input_ui.mjs
node tools/regress_render_parity.mjs
python3 tools/build_monolith.py --check --manifest tools/build_manifest.json
```

Both new journeys are registered in smoke and standalone compatibility. Set
`VF_BASE_URL` to the repository-root server and
`VF_APP_PATH=Voidfront_Ancients_Ascendant.html` for standalone. The cinematic
suite saves separate `modular/` and `standalone/` receipts under
`_scratch/cinematic/verified/` by default. The observatory suite writes to
`_scratch/deslopify/verified/`.

The cinematic gate verifies six factions' physical alpha masks, including
deleted material; full-save/RNG read-only rendering; repeatable paused pixels;
actual battle projectile drawing; bounded warmed caches; audio output and
clipping; and the engine's genuine completion/replay lifecycle. Its controlled
elimination fixture tests completion handling, not natural battle balance.

The final focused run on Linux Chromium 156 passed:

- **42 observatory checks and 16 cinematic checks on each entry point.**
  This includes the correction that keeps Close-up closer than Fleet view
  for giant Ancient ships, and opening audio when a saved preference is enabled.
- **148 input/focus checks per entry point**, plus the routing unit gate,
  across desktop/mobile and Modern/classic UI.
- **221 modular render-parity assertions** across ordinary, storm, inertial,
  frontier and physical fixtures; **89 standalone assertions** across ordinary
  and physical fixtures. They compare complete pixels, saves, RNG, HUD/ARIA,
  focus, finite physics and exact rosters. The ordinary fixture retains all
  2,000 requested actors. These rendering gates preceded the final director-only
  framing correction; the final camera paths were rerun in both journey suites.
- Test-runner inventory, generated build freshness and whitespace checks.

Offline mixed audio has peak 0.2582 and RMS 0.02660, without clipping. Its event
storm stays within 24 sources. The final build artifact SHA-256 is
`8438ed16fd9931b23ea13edd932ba5f92d548caac5edf1f7e88d172bd786a912`.
The source/standalone checksum record is `tools/build_manifest.json`.

The final preview records the actual running game canvas and master audio bus:
16 seconds, 960×600, H.264/AAC, encoded at 15 fps. Simulation advances from
11.6833 to 27.6333 seconds during the capture. Audio peaks at 18 active sources
within its 24-source budget; the renderer uses 21 cached sprites within 96.
There are no application console/page errors. The capture rate is an export
setting, not a hardware performance qualification. Raw capture and telemetry
are retained in `_scratch/cinematic/live-recording.json` and the WebM source;
the playable HTML and MP4 are copied to `/workspace/artifacts/` for review.

A paired CPU/Canvas comparison used the prior observatory build (SHA-256
`78ae65463d3c39b2dc0d5ed874144f21fdc973f8bee45e3f7a4ebabd51e5c699`)
and the cinematic working tree over the same 48-ship Aegis/Veyra encounter,
seed 54054, separation 1600 and 720 fixed ticks. Their **complete canonical
782,359-byte saves match with no excluded fields**:
`1b3b0654faf05befcacc3e3649c3b943a8169e05ef474f2ffcaa1c6f8ed43246`.
Both end at RNG 3898073241, 47 ships and 116 rounds. Raw saves, images and
`comparison.json` are retained under ignored `_scratch/cinematic/`.
Forty frozen-frame samples had medians 5.8 ms / 2.1 ms and p95 98.1 ms /
118.5 ms; the noisy tail did not improve. These diagnostics establish no FPS,
battle-size or hardware-GPU performance claim.

The current projectile golden gate fails with **the same result in untouched
repository HEAD, the prior observatory build and this update**, fingerprint
`18505cf69efd321cc21ca60b764aaf2627b009136084338537ee859cee0bcf69`
against the existing `f315a2f5…` expectation. The expected file is untouched.
The logs are retained as `projectile-golden{,-baseline,-head}.log`; HEAD's
bundled artifact is SHA-256
`9c76399926281922c6c65884b21068043f22fa001d3fc4b75325a45ba93fb8c8`.
The earlier Rust embed reproducibility check also remains blocked by custom
WASM name metadata; executable sections matched in onboarding. Neither is
reported as a green gate.

All current browser evidence is CPU/Canvas software rendering. No WebGPU
adapter was available; direct GPU quads and hardware performance are
unqualified. Managed Chromium blocks direct `file://` navigation with
`ERR_BLOCKED_BY_ADMINISTRATOR`, so the bundled HTML is exercised over HTTP.
Full release, large-battle and soak qualification were not repeated.

## Rollback

This is one presentation work item based on `ae67941ac1c1d11d266e6fe4bcb1b7a15614efd2`.
Reverting the update's modular scripts, styles, integration hunks and builder
registration, then regenerating the monolith, restores the prior presentation.
There is no save migration or kernel/embed change to undo. Generated evidence
and temporary recordings remain outside version control.
