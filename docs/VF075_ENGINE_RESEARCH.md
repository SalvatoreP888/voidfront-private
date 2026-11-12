# VF-075 implementation research

Correctness remains pinned to `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
The merged foundation is `bd1b8e3da3cb551ca4ab15d00c79eba855cfc18b`.
This continuation retains Rapier 0.21.0, the naval clock, combat arithmetic,
iteration order, saves and the offline build. It adds no combat mechanics.

## Sources and decisions

| Source inspected | Application and constraint |
| --- | --- |
| [Comlink RPC implementation](https://github.com/GoogleChromeLabs/comlink/blob/main/src/comlink.ts) | Explicit request identity, transfer ownership and release. The new typed RPC owner keeps requests pending until reply decoding succeeds, so decoding exceptions cannot strand promises. |
| [Flecs query architecture](https://github.com/SanderMertens/flecs/blob/master/docs/Queries.md) | Cache stable structure while treating changing values and invalidation separately. Equipment health now follows its component revision; nested failures refresh through their owning revision. Fresh containers do not invalidate unchanged shared descendants. |
| [bitECS data layout](https://github.com/NateTheGreatt/bitECS) | Ordered component storage and explicit data access inform further hot-path work. Canonical actor order remains required; adopting an ECS package or its removal order is not assumed safe. |
| [PixiJS 8.23.0 batcher](https://github.com/pixijs/pixijs/blob/v8.23.0/src/rendering/batcher/shared/Batcher.ts) | Reusable attribute/index storage and resource pools remain useful patterns. The previous Pixi experiment failed its adoption gate, so the existing renderer remains the production backend. |
| [DiffTaichi author implementation](https://github.com/taichi-dev/difftaichi), [arXiv:1910.00935](https://arxiv.org/abs/1910.00935) | Compiler passes, data layout and avoiding redundant work are research leads. Its differentiable simulator and numeric choices cannot replace the pinned authoritative solver under exact parity. |
| [Brax author implementation](https://github.com/google/brax), [arXiv:2106.13281](https://arxiv.org/abs/2106.13281) | Batched physics/data-flow is a useful comparison. Its solver and accelerator execution would change Voidfront's solver state and arithmetic, so they are outside this pass. |

GitHub source copies, retrieval metadata and SHA-256 hashes are retained in the
verification evidence. Direct arXiv requests were blocked by the active cloud
network policy. A minimal domain-access draft was saved; it had not taken effect
when the requests were checked. The paper entries above were verified through
their author repositories. Full paper text has not been claimed as reviewed.
Reported speedups in other projects are not evidence about Voidfront.

## Presentation contract

`tools/presentation_audit.cjs` follows named view roots and their main-module
function dependencies, and conservatively includes UI/presentation modules,
destructured property names and literal-key reads. The committed actor-field
contract is checked by `tools/regress_presentation_fields.cjs`; changes to view
readers require review before updating that contract. Runtime uses the committed
contract, with no AST analysis during play.

`?transport=projection-v1` selects the narrower actor projection. Ordinary
snapshots omit simulation-only steering, construction and bookkeeping fields.
Full capture remains an ordered authoritative operation, while selected systems
use the existing cold inspection RPC. The wire retains Float64 numeric values,
reusable transferable storage, hull revisions and acknowledged committed events.
Legacy transport remains the default until the release gates pass.

`?transport=numeric-v1` uses the same projection and wire format, with retained
Float64 scalar caches instead of repeatedly storing changing doubles in mixed
reference arrays. Its 1,600-packet differential check includes mixed-type
transitions, signed zero, NaN, sparse material and property churn. Six paired,
unprofiled 1,024-ship comparisons against the frozen oracle and projection had
one identical complete saved future. Median snapshot time was 185.1 ms for the
oracle, 157.7 ms for projection and 156.4 ms for the numeric cache. Combined
p95 was 509.5, 583.8 and 522.5 ms, respectively. These early runs kept the
comparison worlds open together, a method that the repository's earlier audit
had found susceptible to memory/foreground bias. They are retained as rejected
timing attempts; their exact saved-future checks still stand. They cannot
establish an optimization win. The final runner opens and closes a fresh page
and worker for every arm, brackets measurement with fixed arithmetic calibration
and marks timings unusable when CPU drift exceeds the recorded tolerance.
No experimental path meets the publication budget or is promoted on the
strength of the earlier median values.

The retained ordered-grid experiment passed 7,200 frozen ordered queries and
the complete 226-design/2-custom-design oracle before being removed from the
shipping graph. Its isolated comparisons were noisy and did not show a
repeatable benefit at 2,048 ships. Reproducible experiment sources remain under
`tools/experiments/`; the shipping kernel's SHA-256 is unchanged from VF-074.

The worker scheduler is now strict TypeScript. It receives a `Kernel` with
explicit clock, input, publication, inspection and command ports. A retained
historical adapter handles legacy API names and control IDs. Cores exclusively
own their host until disposal; disposal restores the host API and releases
world closures even when a caller retains the closed host. This is an explicit
authority and lifetime boundary, not a claim that the retained numerical kernel
and every legacy dependency have been rewritten in TypeScript.

The default transport also had a reproduced stale-health defect: after an
in-place change from `[1, 1]` to `[1, 0.2]`, it still published `[1, 1]`.
Health publication now follows the owning component revision and preserves the
published array identity. Damage, disablement, repair, replacement and a shared
immutable owner are covered without changing authoritative health.

Live benchmark samples include an acknowledged committed-tick/RNG query in
addition to the last published view. A stale view no longer proves that the
worker itself stopped. Reports retain publication lag, worker debt, inspection
latency and stall classifications. Stalls still count in frame pacing; no
responsive-renderer or delayed-simulation result qualifies the performance goal.

The projection and request-lifetime changes passed targeted transport and real
browser image checks. Final roster, performance and sustained-run results must
be recorded separately before adopting a new default. Cloud software cannot
qualify the named Core i5/Iris Xe hardware.
