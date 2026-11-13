# Rejected canonical Node backend experiment

This directory is outside the production build. It is not an alternative game
backend, a correctness oracle, or performance-adoption evidence. Native Node
V8 13.6.233.17-node.58 did not preserve the frozen Chrome V8 15.6.75.27 future.
Do not relax equality or change production arithmetic to make this experiment pass.

The actual maintained core runs without a document or graphics operations. Its
adapter owns VM containers, ordered inputs, async stepping/capture/inspection,
and disposal. Native structured clones copy storage; containers are rebuilt in
the VM realm while retaining optional undefined fields, signed zero, cycles,
aliases, sparse arrays, maps/sets and buffer-view relationships. Shared memory
is deliberately unsupported. The clone regression passes.

A 16-ship scene reached 120 real ticks with zero graphics access. That smoke
was not sufficient: the independent frozen Chrome worker comparison matched
immediately after load, but failed at tick 60 in the first Aegis/Martian pair
(including two custom frigates). Complete Rapier state still matched there;
angles and projectile velocities differed at the last bits. The candidate was
rejected before a full roster or performance adoption run.

An independent 8,192-input worker/VM math probe found one-ULP differences in
sin (247), cos (283), tan (292), and atan2 (1,440). Hypot, sqrt and the sampled
pow inputs matched. These are sample counts, not exhaustive function proofs.
Pinned upstream sources confirm the corresponding V8 implementation change:
Node's source retains its older fdlibm bodies; Chrome's source delegates those
trig functions to LLVM libc. Raw source bytes, versions, hashes, complete failed
saves and probe vectors are retained with VF-082 evidence.

```sh
node tools/experiments/vf082-node-host/regress_node_clone.mjs
CHROME_BIN=/usr/bin/chromium VF_EVIDENCE_DIR=_scratch/vf082/reproduced-math \
  node tools/experiments/vf082-node-host/math_fingerprint.mjs
# This exact-parity gate is expected to reject the documented runtime pair:
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 VF_TEST_EXECUTION=sync \
  VF_NODE_FACTIONS=aegis,martian VF_EVIDENCE_DIR=_scratch/vf082/reproduced-node \
  node tools/experiments/vf082-node-host/regress_node_oracle.mjs
```

Run one script at a time. The failed canonical comparison must stay visible;
its nonzero exit is not a production regression or a passing parity result.
Future runtime pairs must establish complete parity independently. Chrome
remains the canonical execution backend. No Node timing or reference-hardware
qualification claim follows from this experiment.
