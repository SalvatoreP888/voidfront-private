# VF-090 private projectile-record research

Neither prototype is adopted. Main and standalone retain the verified engine.
The templates preserve the initial checked record channel and the bounded
canonical-ownership revision, including measured 300M harness bytes. Complete
results, failures and scopes are documented in `docs/VF090_PROJECTILE_RESEARCH.md`.

Use this research commit in a fresh private clone with history and pinned tools.
Production files must match baseline `fff0b8c8bed36e1bc81252b78b7e1f9037168f11`;
bootstrap checks all 125 inputs and standalone bytes. Verify without installing:

```sh
node tools/experiments/vf090-projectile-records/bootstrap.mjs --verify-only
```

Then restore private sources into the expected ignored prefix:

```sh
node tools/experiments/vf090-projectile-records/bootstrap.mjs
```

The paired harness also needs the independent frozen oracle. In a fresh clone,
prepare it once without editing any reference:

```sh
mkdir -p _scratch/vf074/oracle
git archive aeb706cfe7e7d76f2c8e523bd017262df9c926ba | tar -x -C _scratch/vf074/oracle
```

Existing results are never overwritten. Measured originals remain intact;
`.replay.mjs`/`.replay.cjs` copies normalize only the known quoted full-game paths,
with both hashes recorded in `REPLAY_COPIES.json`. Read the two restored README
files and run correctness before timing, one suite at a time. Full-game builders
recreate the exact audited FFF archive and use the normal Python distribution
builder. Install a compatible Chrome and set CHROME_BIN explicitly.

The generic harness generator emits the predecessor 3M variant; the executed
300M harness is preserved separately. Use its replay copy for that protocol,
with FFF production packed as predecessor, five pairs, all probes/outliers and
the unchanged 18% gate. Raw evidence is in the separate verification package.
These files are private experiments, not a runtime entry or new default.
