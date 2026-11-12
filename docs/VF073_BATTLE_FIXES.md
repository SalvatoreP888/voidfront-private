# Battle setup and live turret fixes

Baseline: Fleet Warfare merge `cfe4f792fb3f8ddff49c522afdb1343c853cdcbf`.
This update fixes the reported battle-launch rejection and a duplicate,
stationary weapon layer in exterior ship artwork.

## Player-visible changes

Custom battle rebuilt format-3 settings with `effects-v3`, although Fleet
Warfare requires `effects-v4`. Pressing Start returned **Unsupported Fleet
Warfare rules**; saving a reusable setup used the same broken settings.
The form now preserves the correct effects version for each rules format.
The header also identifies Fleet Warfare instead of labeling it Clean Combat.
Validation still rejects incompatible settings.

Exterior hulls had gun barrels painted into their cached texture, underneath
the live mounted weapons. Those barrels stayed at the construction orientation
while the actual mounts tracked their targets, making the guns look stuck or
doubled. Format-3 exterior caches now contain stationary mounting wells.
The live weapon renderer owns the barrel, aiming, charging and recoil. The
fleet finish revision advances to invalidate the preceding exterior cache.
Archived exterior artwork retains its original pixels.

The authoritative simulation, weapon tracking speeds, salvos, mass, resources
and fixed timestep are unchanged. `03-main.js` and its generated headless core
retain source SHA-256
`8aea3186514e9b0e4312abf135b7e0f8a812afde376f5c9d25a68e948a404d52`.
The earlier fleet-performance and calibration evidence remains pinned to its
original build. This fix adds no hardware qualification or FPS claim.

## Verification

The new `regress_battle_workspace.mjs` exercises actual controls, including the
reusable-setup drawer, rather than invoking the start API in place of the form:

- Desktop and 390-pixel mobile Custom battle launches under format 3, covering
  open space and the three-system battlefield.
- Save, swap and reload a reusable setup, then launch it. Formats 1 and 2 also
  retain their valid setup and launch behavior.
- Invalid format-3/effects-v3 combinations still reject.
- Six real battleship fixtures: Aegis, Martian, Gilded Covenant, Machine,
  Veyra and Ancients. Published worker turret angles match the complete saved
  simulation while the guns continue tracking through reloads.
- Conventional mounts render their actual angle and firing history in both
  close-up views at interpolation fractions 0, 0.5 and 1. Veyra's separate lens
  renderer is covered by worker-angle continuation and save-preserving
  rendering, without claiming the conventional-renderer argument checks for it.
- Rendering is checked against full committed saves in both ship views.

A separate pixel comparison uses the actual predecessor exterior module.
Changing only a gun's live beam/barrel appearance changes **406 channels** in
the predecessor's cached hull, reproducing the frozen layer. It changes **zero**
channels in the corrected stationary hull cache. Archived exterior pixels are
byte-identical to the predecessor, and retain the original weapon artwork.

The modular and standalone targeted workspace suites each completed **13
checks**, four real form launches and six faction fixtures with no browser
errors. The existing player-flow suite passed nine checks in each distribution;
the portable worker/main-fallback suite passed seven. Workspace storage,
catastrophe presentation and the strict reference-construction contract passed
1, 21 and 5 checks, respectively.

The full-image parity suite passed **221 checks in each distribution**, with
zero failures or skips. Its five real fixtures include 2,000 ordinary ships,
specialized fleets, shield phases, actual beams, fractures and hazards. It
compares uncropped images, complete saves/RNG, HUD, focus and ARIA at multiple
zooms and interpolation fractions, including reduced effects and cutaways.
These legacy-format comparisons accompany the new format-3 worker and turret
checks; they are not a rerun of every historical release test.

Managed Chromium still blocks direct `file://` navigation. Portable checks
therefore load the bundle over loopback, disable the network and exercise both
its Blob worker and unavailable-worker main fallback. Direct local-file
navigation remains unverified in this managed browser.

## Reproduce

Install the existing tool dependencies, build the bundle and run one suite at
a time. Set `CHROME_BIN` to the installed Chrome/Chromium executable.

```bash
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/serve.mjs 8742
```

In another terminal:

```bash
node tools/regress_battle_workspace.mjs
node tools/regress_fleet_frontend.mjs
node tools/regress_fleet_portable.mjs
```

For the standalone workspace test, serve the repository root on another port:

```bash
VF_SERVE_ROOT=. node tools/serve.mjs 8745
```

Then:

```bash
VF_BASE_URL=http://127.0.0.1:8745/ VF_APP_PATH=Voidfront_Ancients_Ascendant.html node tools/regress_battle_workspace.mjs
```

Raw reproduction logs, screenshots and targeted results are retained under
`_scratch/vf073/` and copied into the bug-fix verification package. The original
Fleet Warfare verification package remains unchanged. Its inherited failures,
calibration outliers and failed performance gates are not relabeled as passes;
see [the original verification record](FLEET_WARFARE_VERIFICATION.md).
