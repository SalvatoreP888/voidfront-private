# VF-093: ordered spatial queries in the simulation core

Authoritative `Grid` now lives in a strict TypeScript module under
`engine/spatial/`. Both the Blob worker and hosted main-thread fallback use it
through the shared simulation dependency graph. This is a core extraction with
unchanged behavior, not a claimed performance improvement. It adds no option,
rule version, gameplay mechanic or runtime dependency.

## Boundary and identity

The factory receives the existing live `v2Engine` object and existing query
implementation object. It reads their properties at the same points as before;
cache toggles and implementation changes remain live. It receives no DOM,
controls, rendering scheduler, storage or world globals.

The pinned compiler erases all interfaces, generic parameters, non-null
assertions and `declare` fields. The complete resulting class AST matches the
previous canonical class: every constructor assignment, expression, method,
branch, iteration and counter update. The class receives no additional runtime
fields. The only remaining kernel changes are one import and one factory binding;
restoring the proven original class restores every other kernel byte.

The local UI retains its original class unchanged. Its source is byte-identical
to the predecessor. No cache representation, actor storage, query membership,
physical radius, candidate tie-breaking, bucket order or pruning rule changes.
All actors remain active. Existing cache limits and synchronous borrowed-bucket
ownership remain in place.

The earlier prepared-propulsion source gate first independently proves this
extraction, restores the class for its historical comparison, then checks every
other byte as before. This does not replace a historical hash or accept an
unverified changed class.

## Verification

The isolated differential uses the actual previous canonical class and actual
cached-query implementation. It covers 1,024 actors across 160 builds and 9,232
ordered queries, with 14 abandoned-cell pruning events, a cache-capacity clear
and 4,746 cached-query calls per implementation. It compares actor identity,
order, counters, Map order, bucket ownership and cache records. Cases include
live toggles, duplicate insertion, dead/transit exclusion, output reuse, unknown
or non-finite radius metadata, colliding cache hashes, distant coordinates,
replacement builds, empty worlds and insertion after a cached result.

The 14-check focused profile checks strict ES2022-only types, complete source identity,
normal worker execution, published views, standalone and offline fallback.
Frozen-oracle checks cover all 26 factions, 226 stock designs and two player
ships in format 3, plus Aegis/Machine continuation in formats 1 and 2. The raw
results and exact completion status are indexed in
[evidence/VF093_SPATIAL_RESULTS.json](evidence/VF093_SPATIAL_RESULTS.json).

Browser checks preserve ordered commands, save barriers, interpolation, paused
rendering, reduced effects, audio limits and load replacement. The inherited
frozen Free Worlds validator issue remains separately identified by the oracle
harness. Historical goldens remain unchanged. Physics, damage, tuning, saves,
naval time and resource code are unchanged.

## Evidence isolation correction

The initial 13 checks passed, but packaging exposed an inherited runner limit:
only the `engine` profile gave each step a separate directory. The new profile's
three oracle runs and two view variants reused fixed report filenames. Their
logs survived, but later variants overwrote earlier raw reports.

The runner now isolates every step in every profile. A regression launches two
real child processes writing the same basename and verifies that both reports
survive. The expanded 14-check profile regenerates each variant's evidence in
its own directory. All 132 game-input hashes are unchanged by this correction.
The original run, its reporting limitation and the new reports are retained;
missing historical reports are not reconstructed or retroactively replaced.

## Reproduction and remaining work

Use the pinned dependencies and standard builder:

```bash
python3 tools/build_monolith.py --manifest tools/build_manifest.json
npm --prefix tools run test:spatial-core
```

Run one suite or benchmark at a time. The verification package retains actual
source/build/runtime identities, class proofs, candidate-order digest and raw
profile results. Its package index is post-run integrity metadata, not a
replacement for per-run provenance.

The rest of the retained kernel still needs system extraction. This module
provides a boundary for later data-layout work without introducing a framework.
The failed timing gates from previous milestones remain failed. No new timing
retry, CPU speedup, named-hardware 30/60 FPS result or 2,048-ship stability
qualification is claimed here. Those gates and the complete engine overhaul
remain open.
