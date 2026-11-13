# Contributing to Voidfront

## Branch and merge rule

- One work item per branch: `perf/vfXXX-short-name`.
- Verify, then merge. Never force-push, never rewrite history.
- Never hand-edit `Voidfront_Ancients_Ascendant.html` — rebuild it with
  `python tools/build_monolith.py` and commit builder + artifact together.
- `modular/js/46-living-physics.js`, `47-routed-systems.js`,
  `55-layered-damage.js`, `56-fleet-tactics.js`, `57-fleet-balance.js` and
  `60-engine.js` (including their maps)
  are generated from `engine/`. Edit the TypeScript sources and use the same
  Python distribution builder.
- Keep `CHANGELOG.md` current in the same pass.
- Leave `_scratch/` uncommitted (it is gitignored).

## Fidelity first

Every change honors `docs/FIDELITY.md`: fixed `1/60` timestep, existing
factions/weapons/shields/voxel/wreck/production/refit/warp/manual/off-screen
rules, ordered CPU iteration/RNG/spawn/shield order, no silent caps, no
swap-remove of projectiles, no readback removal without consumer migration.

The golden fingerprint (`tools/golden/rounds_cpu.json`,
`a80212f3…4ca4d0`) must stay bit-identical. A change that alters it is a
fidelity break until proven otherwise.

## Shared-file coordination

`modular/js/03-main.js`, `01-compute.js`, `02-renderer.js` are edited by
multiple tracks. Before writing to a file another track owns, message that
track's owner; the integration owner serializes `03-main.js` hunks
(byte-exact draft + uniqueness proof + `node --check` on a scratch copy).

## Tests

Run only slice-targeted checks mid-flight (no project-wide suites,
formatters, or linters until the end):

```bash
node tools/serve.mjs 8742        # foreground; kill when done
node tools/regress_<slice>.mjs   # your slice's gate, foreground
```

One suite at a time. Label software (SwiftShader) runs as software.

## Definition of done (master plan §15)

A change states its bottleneck; names baseline + candidate commits; uses
identical fixture/hardware/settings; keeps raw measurements; passes required
correctness/visual tests; shows no unexplained fallback or hidden
balance/fidelity change; has a rollback plan; documents untested combinations.
