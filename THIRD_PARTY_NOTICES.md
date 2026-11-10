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

This notice does not change Voidfront's project license status. See
`LICENSE_DEFERRED.md`.
