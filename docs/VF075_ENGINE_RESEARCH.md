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

The projection and request-lifetime changes passed targeted transport and real
browser image checks. Final roster, performance and sustained-run results must
be recorded separately before adopting a new default. Cloud software cannot
qualify the named Core i5/Iris Xe hardware.
