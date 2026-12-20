# Third-party notices

## Rapier2D JavaScript compatibility runtime

Living Fleets uses `@dimforge/rapier2d-compat` **0.21.0** by Dimforge for
versioned rigid-body physics. Its self-contained JavaScript/WebAssembly bundle
is vendored at `modular/js/vendor/rapier2d-0.21.0.js`. That file starts with the
complete Apache License 2.0 from the pinned npm package; the same notice is
included in the generated single-file game.

Source: https://github.com/dimforge/rapier.js
Package: https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.21.0
License: Apache-2.0.

Regenerate with `node tools/build_rapier.mjs`; verify with `--check` after
`npm ci --prefix tools`. The wrapper exposes the unmodified compatibility
runtime as `VFRapier`; no external runtime asset request is needed.

This notice does not change Voidfront's project license status. Voidfront
itself is licensed under the MIT License; see `LICENSE`.

## Engine development tools and renderer experiment

The development lockfile pins TypeScript 7.0.2 (Apache-2.0), esbuild 0.28.2
(MIT), MemLab 2.0.6 (MIT), and PixiJS 8.23.0 (MIT). Their upstream license
files are distributed in their npm packages. MemLab is used only for diagnostic
heap analysis. PixiJS is used by the separately built renderer probe and is not
included in the shipping game bundle. Existing Rapier notices and the pinned
0.21.0 runtime remain unchanged.
