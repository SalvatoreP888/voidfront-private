# VF-051 verification

VF-051 batches the unchanged ordered three-pass contact solver for large
battles. The frozen reference is VF-050 `3270e23dff3276ea10589eba6c3bbca75feda0c8`.
New and archived physics, AI, weapons, component ships, all factions, production,
reinforcements, effects, debris lifetimes and fixed timestep remain unchanged.
No actors or interactions are omitted.

Source-bound final measurements and verification are recorded after the frozen
candidate completes its regression gates. The build manifest identifies the
modular inputs and generated standalone distribution.

The native solver preserves row/cell/insertion order, size classes, mass weights,
impulses, clamps and all three passes. It uses the browser's original `Math.hypot`.
Prepared rectangles include every possible static hit, with original cell and
insertion ranks for ties. A singular vector or movement outside its rectangle
returns to the unchanged host solver. After eight such callbacks, the complete
stage restores its entry snapshot and replays every JavaScript pass; this is an
interop cost threshold, never a contact or actor cap. Native failure uses the
same atomic replay. Smaller fleets and unavailable native execution use the
complete JavaScript solver.

Published grids retain original ordered candidates, build counts and occupancy.
Weak actor caches, numeric scratch buffers and reference cleanup prevent native
storage from retaining retired fleets. Peak buffers and static packets are
released on reset/load. Native memory grows with the full workload.

Measurements use local Chromium software CPU/Canvas. Hardware GPU performance
and device FPS are unqualified. Rollback uses a normal revert/release to
`3270e23` and its matching standalone file. Save format and movement rules are
unchanged; retain portable exports before rollback.
