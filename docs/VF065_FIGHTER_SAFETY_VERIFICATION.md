# VF065 fighter ammunition containment verification

The published VF064 fixture emitted **four positive-damage friendly-fire
cookoff rounds from dead fighter fragments**. The contained fixture emitted
**zero**. Both modular and generated standalone builds passed all twelve browser
checks, including exact complete historical and marked checkpoint graphs and
180-tick futures and genuine V1/V2 archive-to-fresh-V3 reset transitions.
This evidence isolates the magazine-cookoff engine path seen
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
| `node tools/regress_test_runner.mjs` | Passed profile inventory, pinned references, strict GPU scope, prerequisites, child exits, log failures and isolated settings. |
| `node tools/regress_fighter_combat_safety.mjs` against modular | 12 passed; four published wreck rounds versus zero contained rounds; correct actual V1/V2 reset transitions; no runtime errors. |
| Same browser gate against generated standalone | 12 passed; same before/after result, exact 180-tick futures and historical reset behavior; no runtime errors. |
| `python tools/build_monolith.py --check` | Passed; 1,483,616 characters; 34 build inputs; builder `vf065-fighter-safety-1`. |

All suites ran serially under `/tmp/voidfront-vf065-tests.lock`. The browser
runner created temporary local servers for the candidate and an actual
`git archive` of the published baseline, forced `VF_COMPONENTS=1`,
`VF_EDITION=v3`, `CHROME_BIN=/usr/bin/chromium`, CPU simulation and Canvas
rendering, and set `VF_FIGHTER_SAFETY_REFERENCE_URL` to that archived baseline.
The standalone run selected `VF_APP_PATH=Voidfront_Ancients_Ascendant.html`.
Every browser report records the actual URLs, launch arguments, backend
readback, complete checkpoints and future states, all check details, source
hashes before and after, and runtime error arrays.

The extended gate also serves actual VF048 commit
`8269b4a2f350563a93edcd6f3088c028624fc13d` through
`VF_FIGHTER_SAFETY_LEGACY_REFERENCE_URL`. It creates genuine V1 and V2
checkpoints in that application, loads them in the candidate and invokes the
installed Reset button handler. Historical loads must keep safety disabled;
reset must then create compact V3 components with the safety flag and both
markers enabled. Before the reset correction, the previous hotfix application
passed ten of these twelve checks and failed only the two new-reset marker
checks. Reset had read the restored edition before changing it to V3. Setting
safety directly from the new compact-fighter rule fixes both paths. This
failure and the complete successful reruns are retained in the final evidence.

The generated application SHA-256 is
`91322329373eccd0fd99c763ea03a3cf14893dc9c9c1e2d0742c72405c592cb2`.
The final evidence freezes forty-two application/build/harness/test/CI source hashes and
independently proves exact baseline bytes for the component engine, faction
assets, Frontier module, modular entry and original golden file. The standalone
was generated exclusively by `tools/build_monolith.py`; it was not edited by
hand.

Complete raw evidence is committed in
`tools/perf_evidence/vf065-fighter-safety-reset-qualification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).
It retains the exact raw report/log text with hashes and byte counts, the
ephemeral-server runner, build manifest, frozen sources and commands. The
artifact SHA-256 is
`282683977909605b3c01073eaf79dd16d114f94924175d3c8feb7118a56626ee`.
Its `rawEvidence.data` stores the complete 71,637,133-byte qualification JSON
as reproducible gzip/base64, keeping the self-contained artifact to 6,193,662
bytes. Decode it with `gzip.decompress(base64.b64decode(data))` and verify
`rawEvidence.uncompressedSha256`. No raw checkpoint or future graph was
dropped. The initial eight-check qualification remains unchanged in
`tools/perf_evidence/vf065-fighter-safety-qualification.json` (archived; see [archived evidence](RELEASING.md#archived-evidence)).

The environment was Linux x86-64/glibc 2.41, Node 24.19.0, Python 3.12.14,
Chromium 154.0.8037.57, and an AMD EPYC 9V74 host with five available CPUs.
These are targeted CPU/Canvas functional results. Full core, smoke,
compatibility and release profiles were not repeated for this isolated patch;
the PR’s release workflow remains the broader integration gate. No hardware
GPU, screenshot-based visual acceptance, sustained massive-battle FPS or
performance improvement is claimed by this hotfix.

The manifest now includes the pure safety contract in core and the modular and
standalone browser contracts in smoke/compatibility/release, with explicit
VF064 and VF048 references. Windows functional CI serves the archived VF064
application on port 8755, runs the pure and both-build safety gates, and
retains their reports. Workflow YAML parsing and the manifest runner contract
passed locally; this local branch has not yet executed its Windows CI.

Rollback is a reviewed revert of the hotfix commit and regeneration of the
standalone from the reverted modular source. Keep a hotfix-capable build
available for archives bearing `fighter-safety-v1`, since resuming them with
the previous engine would restore the unwanted magazine-salvo behavior.
Unmarked historical archives continue in either build exactly as tested.
