# VF-090 projectile publication research

Neither private projectile-record prototype is adopted. All 125 production
inputs, standalone bytes, physics, combat and defaults remain verified main
`decce035`. The oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
[Indexed results](evidence/VF090_PROJECTILE_RESULTS.json) retain exact source
hashes, scopes, failed attempts and raw comparisons.

## Implementation and correctness

Astra implemented a separate Float64 record channel, identity-preserving view
decoder and joint reachability tracing across projectile/actor/map/trace edges.
It actually excludes admitted rounds from generic rows, but still reconstructs
ordinary view objects and traces their outgoing references. The initial codec
passes 250 differential frames against the production codec. Its 1,024-ship
graph comparison passes six checkpoints through 240 paid ticks and save/load.

Profiling measured descriptor validation as an added CPU cost. Sampling also
identified substantial allocation in record scanning; stack attribution cannot
assign every byte to one expression. Numeric prior values already use Float64.
A separate avoidable allocation built reference tokens before detecting that
nothing changed.

The bounded revision defers those tokens and validates actual canonical rounds
at admission/generation changes. Strict and checked modes retain per-record
invariant rejection. The optimized internal mode requires a pinned audited
producer contract; it is not an unchecked public switch. Values, optional types,
field presence, pooled generations and retired aliases remain live. Unowned
metadata and restored placeholders keep their generic identity within a generation.

Strict, owned and checked variants each pass 250 codec frames. Natural and
explicit-alias 1,024-ship fixtures each pass six checkpoints through 240 ticks,
including mid-run load, complete canonical saves/RNG/solver and read-only
publication. The alias fixture requires nonzero saved pool/retired references;
reuse reaches 3,138. Its dormant legacy target records are artificial stress
owners, separate from the ordinary performance fixture.

Two retained setup failures are not relabeled parity failures: a test adapter
tried to assign getter-only module exports, and the alias fixture initially
looked for absent legacy mounts in an all-component fleet. Both were corrected
in private harnesses before their complete passing reruns. No golden is repinned.

## Measurements and decisions

The initial five pairs preserve all complete saved futures, but every raw
candidate snapshot median is worse. Pooled medians are 189.5 ms control versus
305.3 ms candidate; combined p95 is 874.9 versus 1,332.3 ms. Worker heap increases
103,728–1,436,724 bytes; main heap increases 92,264–570,472 bytes in every pair.
Calibration spread is 893.64% against 18%, so these timings establish no causal
regression. This version is rejected. Its timing control is the private
hook-enabled packed fork, explicitly distinct from untouched production.

Before observing revised timings, the next protocol was fixed: a pure arithmetic
leaf, caller-side timing, 300M iterations, six recorded warmups and three
before/three after probes in both main and worker. Five pairs retain all 120
warmups and 120 measured probes. The same 18% max-minus-min/median gate uses
every measured probe. Twenty complete-save barriers prove the probe blocks
leave authority unchanged. No trace/profiler runs inside the paired window.
Older failed runs are not rescued by this protocol.

The revised comparison uses untouched production packed at `fff0b8c` against
the private candidate. All ten complete futures match. Calibration still fails:
307.65% spread, with both main and worker individually failing. Raw snapshot
medians are 317.4 ms production and 301.5 ms candidate; three pair medians are
lower and two higher. Retained heap differences are mixed. The candidate's step
RPC has a 13.93-second maximum, retained in full. No CPU gain, causal regression
or FPS qualification follows.

Total identities and field reads are relocated rather than eliminated; final
transferred buffer capacity increases 524,288 bytes. Passing representation
checks and moving records between tables do not satisfy the performance goal.
The revision remains unadopted. All-channel/faction rendering, malformed packet,
CSP, standalone/fallback and lifecycle adoption gates are not claimed completed.

## Next implementation boundary

[The concrete next slice](VF090_NEXT_VISUAL_DOMAIN.md) migrates projectile
rendering, live/terminal traces, specialist UI and counts together into compact
ViewStore data. It replaces render-facing source-round aliases with visual keys
or endpoints, then rejects any remaining authoritative round reachable through
the generic publication graph. Combat/save parity and complete consumer-visible
coverage remain gates; raw DTO shape need not constrain a migrated private view.
The estimated node opportunity is structural, not an observed removal or speedup.

## Reproduction

[The replay bundle](../tools/experiments/vf090-projectile-records/README.md)
contains 42 source/harness/note templates. Bootstrap verifies all 125 pinned
production hashes and standalone bytes, preserves measured originals and creates
separate path-normalized replay harness copies. Use this research commit in a
fresh private clone with history, pinned dependencies and explicit CHROME_BIN.
Run one correctness suite or benchmark at a time. The 81-file post-run integrity
index is not retroactive pre-run provenance; original manifests and measured
harness hashes remain separately available.

The presented target is 30 FPS while cinematic 30x still executes 60 physical
ticks/s. Renderer-disabled cloud comparisons qualify neither 30 nor 60 FPS on
the named reference hardware. The full engine overhaul remains in progress.
