# VF-080 publication scratch allocation

The numeric-lane publisher now reuses its residual key layout while the fixed
projectile schema remains active. Generic property lists are freshly owned
scratch, so numeric keys can be compacted in place. Schema transitions recompute
the residual list. The previous fixed schema is read from existing row state;
there is no extra retained per-record cache or authoritative mutation.

This preserves protocol 4, every packet byte, field order, actor/projectile
coverage, getter reads, save rules and the default legacy transport. It changes
no simulation arithmetic or resource accounting. The frozen combat oracle is
`aeb706cfe7e7d76f2c8e523bd017262df9c926ba`; the immediate production control is
`b4220b092f98324a2b71aee7599a9164a7b9c586`.

## Targeted evidence

A 1,282-frame differential compares complete transferred packets and decoded
views against the actual previous bundle. It covers fixed-to-generic-to-fixed
changes, changing own properties, mixed types, arrays, cycles, maps, sets,
material revisions, pool reuse and reset. An authoritative getter records reads;
its order matches exactly. A fixed 80-frame synthetic window records
56,560 → 0 calls to native Array.filter. That is an allocation mechanism count,
not a whole-game timing or memory qualification.

The unchanged historical lane suite, 1,024-ship graph differential and six
isolated full-image combat checkpoints pass targeted checks. New packets remain
byte-identical to the previous transport; no consumer migration or version bump
is needed for this internal change.

## Measurement and limits

The paired runner can explicitly select the predecessor's transport. This lets
both the previous and current builds use `packed-v1`, with the frozen legacy
oracle retained as an independent control. Archives verify their actual commit,
source and standalone output; results record the predecessor transport.

Five rotated runs per arm use the same paid checkpoint, one fresh page and one
worker at a time. Cold catch-up is recorded separately from continuous paid
publication. Timings must exceed the noise gate before supporting a speed claim.

This removes one recurring allocation path. Rich compatibility publication and
further simulation/data/rendering work remain open. The full overhaul and the
named Core i5/Iris Xe qualification are unfinished; cloud results cannot qualify
the 1,024-ship/60-FPS target.

## Reproduction

```sh
npm run typecheck --prefix tools
python3 tools/build_monolith.py --manifest tools/build_manifest.json
node tools/regress_publication_scratch.cjs
CHROME_BIN=/usr/bin/chromium VF_RULES_FORMAT=3 \
  VF_PAIR_PREDECESSOR=b4220b092f98324a2b71aee7599a9164a7b9c586 \
  VF_PAIR_PREDECESSOR_TRANSPORT=packed-v1 \
  VF_PAIR_CASES=baseline,predecessor,packed VF_PAIR_RUNS=5 VF_PAIR_TICKS=30 \
  VF_PAIR_METHOD=steady-v2 node tools/benchmark_engine_pairs.mjs
```

Run suites sequentially. `?transport=legacy` leaves the experimental publisher.
