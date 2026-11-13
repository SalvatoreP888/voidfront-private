# VF-088 separate presentation assets

The optional `?transport=assets-v1` path removes already immutable definitions
from steady hot-graph publication. The existing legacy default is unchanged.
The comparison predecessor is `bf4837a1d6771b8c7f40ef994e12bc98aae284aa`;
combat correctness remains pinned to
`aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.

## Ownership and compatibility

A version-5 presentation envelope contains the existing exact Float64 hot
packet and an optional definition packet with a separate ID namespace. The
asset registry admits only roots already immutable in the old presentation
contract: installed definitions, blueprints, initial component ratings and
thruster axes. Source objects and authoritative buffers are never changed or
transferred. Mutable hull material stays on its revisioned live path.

The registry checks new roots before admitting them. Existing hot descendants,
accessors, unsupported prototypes and embedded live actors keep their original
hot ownership. Aliases across namespaces resolve to the same published object.
Active roots and preceding committed hot references retain shared children;
unused assets retire. World replacement resets both namespaces. Numeric
transport buffers return to their own bounded pools.

The renderer, HUD, director and inspector still consume their compatibility
view objects through `ViewStore`. This is a step toward milestone 2, not its
completion: compact actor records and further consumer migration remain.
Save format 3, `fleet-warfare-v1`, historical rules and Rapier 0.21.0 remain.
No combat arithmetic, order, cadence, actor count or projectile is removed.

## Verification status

Targeted codec and registry regressions pass 812 and 207 frames respectively.
The registry test includes 200 consecutive movement/material-damage frames
without republishing definitions, shared-child retirement, generations,
late hot overlap, accessor fallback and undetached authoritative arrays.
Full browser, frozen-oracle, paired-performance and lifecycle gates are in
progress. The path remains explicitly selectable and disabled by default.
There is no speedup or reference-hardware qualification claim.

## Research

Primary source retrievals and content hashes are retained under
`_scratch/vf088/research/retrieval.json` in the verification package.

- [PixiJS 8.23.0 Cache](https://github.com/pixijs/pixijs/blob/v8.23.0/src/assets/cache/Cache.ts)
  records aliases together for removal. Its
  [asset unloading implementation](https://github.com/pixijs/pixijs/blob/v8.23.0/src/assets/Assets.ts)
  separates cache removal from resource disposal and requires consumers to
  release assets first. Voidfront owns assets per world and retains referenced
  children before retirement; no Pixi code or backend change is introduced.
- [Comlink transfer and release](https://github.com/GoogleChromeLabs/comlink/blob/main/src/comlink.ts)
  makes transferable ownership explicit and releases pending listeners with
  endpoints. Voidfront keeps its typed RPC and explicit close/reset ownership;
  GC finalization is not required for transport correctness.
- The current [Brax author repository](https://github.com/google/brax) links
  [arXiv:2106.13281](https://arxiv.org/abs/2106.13281) and now says that only its
  training package is actively maintained. Its accelerator pipelines do not
  preserve Voidfront's pinned solver/arithmetic and are not adopted. Direct
  arXiv retrieval again returns proxy HTTP 403. Only the retrieved author
  material is reviewed; unavailable full paper text is not claimed.

Earlier source reviews and rejected experiments remain in
[VF-075](VF075_ENGINE_RESEARCH.md), [VF-086](VF086_VIEW_PROGRAMS.md) and
[VF-087](VF087_PUBLICATION_RESEARCH.md). External performance claims do not
qualify Voidfront. Cloud software measurements cannot qualify the named Core
i5-1135G7/Iris Xe/native-1080p target.
