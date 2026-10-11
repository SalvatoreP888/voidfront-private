# VF-061 code review and confirmed fixes

The October 10–11, 2026 review covered the first-party browser modules 01–26,
their host integration, desktop startup/security boundary, local launchers,
build scripts and regression runner. The generated standalone is rebuilt from
these sources. Third-party dependencies, native graphics drivers and operating
system implementations were outside this source review.

The fixes below address reproduced failures or violations of explicit runtime
contracts. The final [verification report](VF061_VERIFICATION.md) records the
completed release result and capability limits; this review cannot establish
that every possible bug has been eliminated.

| Confirmed problem | Fix and meaningful verification |
| --- | --- |
| New or enlarged GPU grid-head allocations could retain invalid membership on a compact rebuild. | Require a clear after allocation and consume that requirement in either rebuild path. Eight mock-device allocation, growth and stamp-rollover contracts exercise the real compute host. GPU hardware execution is separate. |
| Query storage growth during lazy steering ordinals could erase earlier candidates in a dense bucket. | Reserve the complete query before lazy ordinal creation. Ordered reference comparisons include 700 new actors and check 101,616 numerical values. |
| Imported ship allocators could reuse a retained actor ID; failed faction definition lookup could leak temporary bindings. | Validate `idNext` above all saved actor IDs and restore bindings before any world commit. Full/worker codecs also reject inconsistent rule markers, resources, pending events and exotic pair identities atomically. |
| Periodic cleanup retained a destroyed ship with active hazards but removed its damage-attribution identity; loading restored that identity and changed later hero records. | Under the new rules, keep registry entries for actual retained ships in both CPU and compute cleanup, retiring them with their physical source. A real 600-tick battle reproduced the first mismatch seven ticks after loading; the existing full 180-tick continuation comparison remains required without excluding chronicle state. |
| The new hazard save schema rejected valid negative fort and manual-drone emitter IDs after battle damage. | Keep bounded signed safe integers for causal `sourceId` in both component hazards and pending events. Physical body references and attacker fields retain their contracts. A real 3,600-tick Militia battle reproduced source −100 from GAIA SHIELD; main-thread and worker tests require exact signed round trips and reject fractional, non-finite and unsafe IDs atomically. |
| A decoded retained ancestor could lose its weak causal link to a surviving fragment, dropping later failures from the original timeline while active physics remained exact. | Reconnect decoded identities after world restoration using weak links, and remove the duplicate controller restore that erased those links. Removed ancestors remain outside physical arrays. Direct and refractured descendants require exact future timelines, events, projectiles, controller state and cleanup history. |
| A removed ultimate ancestor could cause restore to promote an intermediate wreck to the original, adding later descendant events to the wrong retained timeline. | Reconnect only a body whose physical reference matches the declared original. Missing originals retain a null weak link. Successive refractures and delayed magazine bursts compare complete future state and timelines. |
| GPU Canvas lacked text metrics and middle-baseline handling used by selected shield labels, forcing a rendering fallback. | Delegate unscaled text metrics, preserve the baseline in saved Canvas state, and use baseline-aware glyph caching. Actual renderer-method contracts check metrics, selected labels and physical state; native GPU execution requires hardware. |
| Private target bucket views and exotic body indexes could retain an earlier fleet after reset/load into a battle that never queried them again. | Clear all strong bucket/grid identities immediately on navigation reset and clear disposable exotic indexes on reset or successful restore. Invalid restores remain atomic. Actual lifecycle and garbage-collection contracts cover no-query battles and replaced cell maps. |
| A rejected IndexedDB open stayed cached forever; a late connection after a blocked request could leak. | Clear the rejected shared promise and close abandoned connections. Storage tests exercise error recovery, blocked opens, concurrent requests and later availability. |
| Blueprint component lookup accepted inherited object properties such as `constructor` and produced invalid analysis. | Require an own catalogue entry. Negative normalization/analysis/compile cases accompany all 170 legitimate faction/class designs. |
| New native exotic capitals retained small fixed catalogue damage and could hold beyond the opener’s real range. | Apply bounded native class calibration and derive standoff range from installed contact weapons, excluding wreck pickup. Equal-tonnage mirrored battles measure the change; custom catalogue ratings and all 146 old assemblies remain exact. |
| Repeated HUD updates appended the same system name to the selected ship reason. | Recompose the trailing system suffix idempotently. An actual browser regression repeatedly refreshes the selected vessel and requires its system name exactly once. |
| Editing a roster ship could restore stale counts, production or role; deleting it could leave a stale editor capable of recreating it. | Preserve current roster settings on replacement and clear deleted editing identities. Actual Fleet Studio interactions verify both paths. |
| Timeline polling could reset scroll/focus or lose descendant failures once debris was removed. | Preserve interaction state while polling and mirror deduplicated causal events to the original actor. Browser cases exercise intervention, refit, cleanup and repeated polling. |
| A spent fragment could keep pending hazards or lose finite inventory; physical cookoff source identity could be confused with attacker credit. | Retire all physical stores/contacts centrally, preserve committed failures through transfer, and distinguish ship/wreck collision identity from credit. Actual damage, friendly shields and overlapping IDs exercise the collision paths. |
| Fragment motion and projectile reactions could create momentum or use a stale angular velocity. | Inherit live rigid motion at fragment centers, integrate wreck rotation around its center of mass, use actual contact-point velocity and initialized projectile mass, and pair launch/penetration/shield reactions. Numerical and browser tests measure linear/angular conservation. |
| The ballistic diagnostic reference selected a hull but dropped its actual contact metadata because a colon formed a JavaScript label. | Assign the earliest hull contact. An extracted actual-function check requires the returned contact object, actor, fraction and shield flag; existing ordered ballistic browser checks remain required. |
| A filament could cut a nearer vessel before noticing terrain blocking the same cable. | Check the physical terrain segment first. A regression places terrain behind the nearer crossing hull and requires the cable to break without either hull being cut. |
| Desktop construction/load failures during startup or macOS activation could escape handling. | Handle synchronous window construction and asynchronous loading failures. Mock Electron policy contracts exercise both startup and activation failure paths. |
| The readiness probe could wait indefinitely after receiving stalled response headers. | Abort headers/body processing under the overall deadline. Actual loopback servers exercise stalled headers, stalled bodies and retry/recovery. |
| The test runner could spawn a suite before discovering that its evidence log was unwritable or already existed. | Open an exclusive log before spawning. Runner regressions require no unlogged child and preserve the existing file on `EEXIST`/`ENOENT`. |

The performance review also removed redundant unchanged component health and
blackout recomputation, unnecessary exotic broadphases when the host already
provides them, and empty arsenal render queries. These changes retain actor
counts, physics work, fixed ticks and ordered saves. Their observed timing and
exact-state A/B evidence belong in the verification report.

Mounted weapons now reuse ordered weapon-slot indices and bounded target bucket
views. Repeated multi-mount scans memoize at most 128 numerical distances while
still searching every candidate and reading eligibility live. Private bucket
views are bounded at 512 entries and cleared immediately on reset/load. The
refined flight branch omits pure angular calculations it never consumed, and
rendering avoids pose work for culled ships and redundant transforms at the
current pose. Actual movement comparisons and full-image reference checks
require unchanged physics, RNG, pixels, HUD state and focus.

Review areas without an additional confirmed defect include renderer resource
ownership, engine command boundaries, versioned pacing, threat/navigation and
fleet teamwork, modal input routing, HUD metrics, custom-faction portability,
Python loopback serving and the desktop preload/security policy. Existing
regressions remain required; absence of a new finding is not a universal
correctness claim.
