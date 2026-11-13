# VF-092: prepare propulsion limits once per maneuver

The optional `?propulsion=prepared-v1` path prepares routed propulsion once for
one synchronous maneuver. The existing implementation remains the default.
This removes repeated work without changing thrust, torque priorities, physical
movement, combat rules, resources or the naval timescale.

## Repeated work removed

A fleet maneuver may try one, three or seven solves to trade translation for
requested torque. Previously every trial re-entered routed state, checked live
reactor output and rebuilt identical per-jet power limits. No shot, damage,
transfer, reactor action or clock advance occurs between those synchronous trials.

The new entry prepares those limits once, then runs the original four-pass
solver for every trial in the original order. It retains double precision,
clamps, reductions, throttle reset, torque tests, four bisections, selected
fraction, physical force caps and final force application. Nothing is cached
across maneuvers or other ship actions. The next action reads live power again.

The old solver remains unchanged for comparison and historical rules. The
integration adds one option, one helper and one entry guard to the local runtime
and maintained kernel. Removing those additions restores the previous files
byte for byte. The source gate also proves every old routed-system AST node and
the prepared solver's complete four-pass/reduction tail match the predecessor.
No golden, save schema, rule marker or Rapier setting changes.

## Verification

- 1,800 isolated cases compare result fields and every throttle exactly against
  production `2c11f73`, including depleted energy, reactor changes, equipment
  damage, disconnected topology and restored state. Reactor-scale calls fall
  from 17,190 to 3,694 in this fixture, a 78.5% reduction in that counted work.
- The frozen `aeb706c` oracle matches all 26 factions, 226 stock designs and two
  player designs across local/worker execution, publication and save continuation.
  The optional projectile transport is exercised alongside prepared propulsion.
- All nine focused checks pass: strict types/build, source proofs, isolated
  differential, actual worker parity, live view, standalone and offline fallback.
  They include ordered commands, paused rendering, reduced effects and audio limits.

The inherited frozen Free Worlds restore-validator issue remains separately
identified by the existing oracle harness. Historical goldens are unchanged.
The inherited Rust build-metadata discrepancy is not rerun or relabeled here;
this change modifies no Rust source or embedded physics bytes.

## Measurement scope

The first five isolated pairs pass the prespecified 18% calibration gate and
show lower wall time in all five pairs. The first candidate arm nevertheless
uses 5.38% more process CPU; both first arms are substantially slower than later
arms. All raw values are retained. Background compilation is a hypothesis, not
a conclusion established by timing alone.

A separately prespecified follow-up increases application warmup from eight to
256 full passes, leaving the workload, five paired orders, arithmetic probe and
18% gate unchanged. That run also passes calibration, with lower wall and process
CPU time in all five pairs. These measurements cover isolated maneuver work,
including its wrapper. They do not qualify the complete engine or a frame rate,
and do not retroactively rescue any historical timing run.

Those two private helper runs lack the complete production-input provenance
required for a release decision. A final maintained benchmark repeats five
pairs using the actual production module and frozen control, recording all 130
candidate input hashes, helper/control/harness hashes, Node/V8 and host identity
before timing. Its calibration fails at 45.69%. Its raw timings are retained,
but no CPU speedup is qualified. The reduced lookup count and exact outcomes
remain the verified result. No further timing retries are used to select a pass.

The paid 1,024-ship comparison uses an untouched production archive, exact
source/build/runtime identities, identical seeds and transport, and full saved
future comparisons. It stops after one complete pair: measured probes span
157.7–7,342.4 ms, yielding 3,873.15% spread against the unchanged 18% gate.
Four capture barriers prove the probe blocks leave the full save unchanged.
Both completed paid futures match, including RNG and solver state; 1,976 rounds
remain active. All raw results, including slower candidate measurements, are
retained in [the evidence index](evidence/VF092_PROPULSION_RESULTS.json).
This is not five completed pairs. No causal whole-engine gain or regression
follows, and the new path stays opt-in.

The named-hardware 30 FPS target, 60 physical ticks/s at cinematic 30x, the
original 60 FPS stretch target and long 2,048-ship stability gates remain
unqualified. Software cloud diagnostics cannot qualify them.

## Reproduction

Build using pinned tools, then run the focused profile:

```bash
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm --prefix tools run test:prepared-propulsion
```

The isolated benchmark is `node tools/benchmark_propulsion_unit.cjs`. It records
its actual frozen control from the regression helper and verifies unchanged
blueprint/component inputs before measuring.

Run the complete worker comparison separately:

```bash
VF_BASELINE_COMMIT=2c11f73bfc8de65064ed5896644734f7b401a859 \
  node tools/benchmark_prepared_propulsion.mjs
```

Run one suite or benchmark at a time. The benchmark requires an explicit exact
baseline commit and records actual candidate hashes. It never substitutes a
historical label for the served code. Its renderer-disabled simulation RPC,
publication and decode timings are separate from presented-frame qualification.
Remove `propulsion=prepared-v1` to roll back to the existing default. The option
can be combined with the projectile presentation option; neither is enabled by
this milestone.
