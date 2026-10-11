# VF065 fighter ammunition containment verification

The published VF064 fixture emitted **four positive-damage friendly-fire
cookoff rounds from dead fighter fragments**. The contained fixture emitted
**zero**. Both modular and generated standalone builds passed all eight browser
checks, including exact complete historical and marked checkpoint graphs and
180-tick futures. This evidence isolates the magazine-cookoff engine path seen
in the fighter recording; it does not identify every casualty in that video.

This is an isolated hotfix on `perf/vf065-fighter-magazine-safety`, based on
published main commit `d1dde3d3cfb0baed398844268aa12c0560b295a0`.
The existing twenty factions, 178 physical blueprints, component catalogue,
fleet registries, script order and licensing are unchanged. The five additional
factions being developed in parallel are outside this hotfix.

Only fresh compact V3 component battles using physical catastrophe stores
save the matching `fighter-safety-v1` marker in player rules and
`extras.v2.fighterSafety`. Unmarked imports explicitly select the historical
behavior. Marked ammunition failures consume their actual remaining reserve
once, restrict internal damage to that store’s surviving cells, and emit no
external round, area blast or cookoff recoil. Normal magazine capacity remains
480, and normal weapon firing still consumes real ammunition. Bombers,
capital ships, ordinary fragments and old saved rules retain their behavior.

| Gate | Exact result |
| --- | --- |
| `node tools/regress_fighter_combat_safety.cjs` | 11 passed, including host and canonical worker marker validation and atomic rejection. |
| `node tools/regress_catastrophe.cjs` | 48 passed. |
| `node tools/regress_catastrophe_presentation.cjs` | 20 passed, including historical drawing-command preservation. |
| `node tools/regress_catastrophe_save.cjs` | 18 passed, including existing failure/controller continuation. |
| `node tools/regress_fighter_combat_safety.mjs` against modular | 8 passed; four published wreck rounds versus zero contained rounds; no runtime errors. |
| Same browser gate against generated standalone | 8 passed; same before/after result and exact 180-tick futures; no runtime errors. |
| `python tools/build_monolith.py --check` | Passed; 1,483,636 characters; 34 build inputs; builder `vf065-fighter-safety-1`. |

All suites ran serially under `/tmp/voidfront-vf065-tests.lock`. The browser
runner created temporary local servers for the candidate and an actual
`git archive` of the published baseline, forced `VF_COMPONENTS=1`,
`VF_EDITION=v3`, `CHROME_BIN=/usr/bin/chromium`, CPU simulation and Canvas
rendering, and set `VF_FIGHTER_SAFETY_REFERENCE_URL` to that archived baseline.
The standalone run selected `VF_APP_PATH=Voidfront_Ancients_Ascendant.html`.
Every browser report records the actual URLs, launch arguments, backend
readback, complete checkpoints and future states, all check details, source
hashes before and after, and runtime error arrays.

The generated application SHA-256 is
`f7aa4109a04b942c14bd9f964e1afa351d161f82fd86295df08cf3a9d1650cb1`.
The evidence freezes forty application/build/harness/test source hashes and
independently proves exact baseline bytes for the component engine, faction
assets, Frontier module, modular entry and original golden file. The standalone
was generated exclusively by `tools/build_monolith.py`; it was not edited by
hand.

Complete raw evidence is committed in
[vf065-fighter-safety-qualification.json](../tools/perf_evidence/vf065-fighter-safety-qualification.json).
It retains the exact raw report/log text with hashes and byte counts, the
ephemeral-server runner, build manifest, frozen sources and commands. The
artifact SHA-256 is
`63a9e28b313ea072b7679915cdc419af1b0cd6e1389e151df124935cdad7afed`.

The environment was Linux x86-64/glibc 2.41, Node 24.19.0, Python 3.12.14,
Chromium 154.0.8037.57, and an AMD EPYC 9V74 host with five available CPUs.
These are targeted CPU/Canvas functional results. Full core, smoke,
compatibility and release profiles were not repeated for this isolated patch;
the PR’s release workflow remains the broader integration gate. No hardware
GPU, screenshot-based visual acceptance, sustained massive-battle FPS or
performance improvement is claimed by this hotfix.

Rollback is a reviewed revert of the hotfix commit and regeneration of the
standalone from the reverted modular source. Keep a hotfix-capable build
available for archives bearing `fighter-safety-v1`, since resuming them with
the previous engine would restore the unwanted magazine-salvo behavior.
Unmarked historical archives continue in either build exactly as tested.
