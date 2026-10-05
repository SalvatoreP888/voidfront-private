# VF-040 — performance and faction tactics

Written before gameplay edits. Reference: VF-039 release
`b8ef02308de611da125d9b8c8ec59abf73aadf13`.

The requested work is next steps 1, 2, 3 and 5. Battle presets (step 4) are
excluded. Automated battle fixtures are test workloads, not player presets.

## Work order

1. Check the latest main workflow, validate its configuration and reproduce
   applicable gates locally. The private repository's Actions API currently
   returns `Forbidden`; report that limitation instead of declaring CI green.
2. Sample the current 2,000-ship CPU battle and sustained combat with actual
   projectiles, production and wrecks. This environment has no GPU device nodes.
   Add a reproducible hardware diagnostic that identifies the real adapter,
   backends, counts and frame distributions; unavailable hardware is reported
   explicitly, never represented by SwiftShader measurements.
3. Optimize the largest demonstrated hotspot conservatively. Retain ordered
   iteration, exact contributing arithmetic, RNG, 1/60 physics, collision/
   targeting cadence, visuals, production and off-screen combat. Verify this
   implementation against VF-039 before introducing intentional AI changes.
   Keep raw profiles and at least five alternating timing pairs where practical;
   preserve slower measurements and do not promise hardware FPS from CPU data.
4. Implement individual faction tactics as a separately switchable layer over
   existing individual pilots. Ship stats/weapons/rosters remain unchanged.
   Manual orders, withdrawal, damaged-engine handling and warp priority win.
   Classic remains available. Save/load preserves the tactics choice and pilot
   memory. Explain the current tactic in Systems and the selected-ship inspector.
5. Verify all 15 factions, actual firing, formations, manual arrival, strict
   saves, spatial/roster consistency, host probe isolation, telemetry, Classic
   rounds and sustained multi-system battles. Use explicit invariants for new
   tactics; compare unchanged paths exactly. Preserve the historical golden.
6. Rebuild the monolith/manifest, check both rendered builds at desktop/mobile
   sizes, update CI/changelog, record provenance/limits, commit and push only
   after local checks pass. Never claim push success proves Actions success.

## Tactical identities

| Faction | Autonomous behavior to implement |
|---|---|
| Terran Aegis | Balanced firing lines and priority interception of threats to allied capitals |
| Martian Compact | Forward assault lanes, committed cruiser advances |
| Helios Combine | Deliberate long-range siege lanes |
| Nomad Flotilla | Stable flank approaches, wider strike passes and carrier screens |
| Gilded Covenant | Close broadside lines with deliberate hull alignment |
| Aurora Covenant | Escort interception and ranged ion support |
| The Militia | Early evasive turns, dispersed volunteer attack passes, interception of threats to civilians |
| Starfleet Concord | Consistent shield-line positions and overlapping capital defense |
| Xenohive | Close swarm pressure and quick committed reforming passes |
| Machine Collective | Ordered standoff attacks protecting foundry hulls |
| Reaver Clans | Wide committed hit-and-run passes |
| Void Choir | Longer target commitments and coordinated pressure lanes |
| Crystalline Swarm | Patient siege range and broad firing deadbands |
| Pirate Freebooters | Flanking broadside raids |
| The Ancients | Deliberate ranged relic assaults, retaining existing relic/shield rules |

Use fixed per-pilot sides/lanes, target identity and maneuver memory rather
than rerolling directions each frame. Target preference must use existing
sensor candidates; avoid adding a whole-fleet scan per ship/tick. No automatic
hits, artificial damage buffs, dropped actors, shortened debris life or changes
to production governors are permitted for performance.

## Acceptance and evidence

- Performance-only source matches complete VF-039 saved state and relevant
  adversarial math/index tests. Profiling overhead is excluded from throughput.
- Tactics have real, distinguishable goal/target/facing effects for all 15
  factions, produce finite live combat and preserve manual/retreat priorities.
- Tactics off restores the previous individual-pilot decision path. Enabling
  tactics intentionally changes battle outcomes; document and pin an accepted
  gameplay reference after independent checks instead of hiding differences.
- CPU and host-only mock checks are labelled accurately. Hardware GPU execution,
  recovery and timings are complete only when a physical adapter is available.
- Browser plugin is unavailable. Rendered QA uses installed Playwright; logs
  and screenshots stay outside source. Retain reproducible test tools and raw
  performance evidence in the repository as required by CONTRIBUTING.md.
- Record commits/source hashes, fixtures/settings, all observed failures/skips,
  timing variability, real Actions access status and rollback instructions.

Rollback by reverting implementation and generated artifact/manifest together,
along with the CI reference pointer. Keep VF-039 runnable. Prefer a new revert
commit; never rewrite history or force push.

## Execution record

### Source provenance

| Stage | Commit | SHA-256 of `modular/js/03-main.js` |
|---|---|---|
| Original VF-039 | `b8ef02308de611da125d9b8c8ec59abf73aadf13` | `3a26efe1509a20f7a95fdaef619687de8a04e477aecf04504e6a26e184c59e31` |
| Performance only | `34c0d193a217ae1c4b574c6731855638bfd6a3e9` | `b305e8895620b3452653e59ea4236ff11edcf01fe678597a941b89e4a8df0596` |
| Validated tactics implementation | `f034b1954934299080bc8e8f93551a944790e165` | `71c006d5b940d90443da2b84fc971996d91b48f51731f98f6be3fa1e359f8c2a` |

Archived references were served separately; performance-only tests continued
against their frozen source while tactics were developed. Raw `candidateCommit`
identifies the checkout at capture time; the served per-variant source hash
identifies the actual implementation. Dirty-worktree flags are retained.
Node 24.19.0, Python 3.12.14 and Chromium 151.0.7922.173 were used locally.
CI uses Node 22 / Windows; that runner has not been verified remotely.

### Measured optimization

CDP sampling of 2,000 ships attributed 10,334 ms inclusive to movement and
4,177 ms to steering. A performance-only repeat sampled 3,347 ms in steering,
with 333,292 cache hits / 64,230 misses. Profiling changes runtime and these
samples are hotspot evidence, not throughput measurements.

Unprofiled, five alternating pairs, identical CPU/Canvas software fixture,
seed 79321, viewport 1280×800, 120 warmup ticks, 180 timed ticks:

This fixed swarm retains opening attack orders and disables production and
reinforcements to isolate density. It measures ordered-attack steering, real
weapons, collisions and wrecks. It does not measure autonomous target selection
or production growth; the busy checkpoint and sustained gates cover those.

| Requested ships | VF-039 median ms/tick | Performance-only median ms/tick | Measured reduction |
|---|---:|---:|---:|
| 500 | 8.081 | 7.621 | 5.69% |
| 1,000 | 17.203 | 16.874 | 1.91% |
| 2,000 | 36.834 | 34.033 | 7.61% |

All 30 complete saved states match VF-039. The cache is bounded to 2,048
stored queries, not ships or candidates; eviction recomputes the full ordered
query. Build/insertion counters invalidate membership while object references
supply live positions, flags and velocities. Numeric cell keys retain exact
rectangles and use tuple-string fallback for extreme coordinates/radii.
Lifecycle tests compare 4,817 original ordered queries through movement,
insertion, reverse rebuild, eviction, reset and disposal. Canonical steering
matches VF-039 across 7,200 cases with two calls each.

A separate busy checkpoint starts at tick 1,800 with 999 ships, 943 rounds and
2,763 wreck fragments. All ten restored runs preserve full state. Five-pair
medians are 29.892 → 29.137 ms/tick (2.53% reduction). Existing missing
references in this checkpoint refer to retired actors; both variants report
the same 309 misses, preserve counts and produce identical continuation.
This does not establish equivalence to an uninterrupted battle at that point;
strict uninterrupted save continuation is a separate passing gate.

The first hoist-only attempt measured just 0.12% at 2,000 ships; the intermediate
string-key cache measured 1.63%. Those samples remain alongside final numeric
cache evidence. An early tactics-off sample was 3.12% slower at 2,000 ships;
its raw window remains in `vf040-tactics-off-before.json`. Final repeated
compatibility measurements use five alternating pairs per size; all 30
complete gameplay states match VF-039 after removing only the explicit false
choice:

| Requested ships | VF-039 median ms/tick | Current tactics-off median ms/tick | Result |
|---|---:|---:|---|
| 500 | 7.319 | 7.488 | 2.31% slower |
| 1,000 | 17.159 | 16.211 | 5.52% reduction |
| 2,000 | 34.651 | 32.653 | 5.76% reduction |

The earlier 2,000-ship slower single pair did not recur as a median regression,
but the 500-ship median is slower by 0.169 ms/tick. Its baseline/candidate sample
ranges span 7.103–7.972 / 7.107–7.936 ms/tick. All windows remain available; an
isolated 500-ship repeat is recorded separately. The isolated five-pair repeat measures
8.437 → 7.576 ms/tick (10.20% faster), with all ten states matching. This does not
reproduce a persistent median regression at 500 ships; both slower and faster windows
are retained and variability prevents a universal performance guarantee.
No universal speedup, lag-free battle guarantee or hardware FPS claim is made.

### Faction behavior and compatibility

All 15 profiles produce finite physical goals, stable capital firing lanes,
committed strike escapes where those hulls are legal, and distinguishable
range/flank/target behavior. Siege profiles hold farther ranges than assault
profiles; Nomad/Reaver flank lanes exceed Aegis; Militia breaks early and
prioritizes threats to civilian cruisers while Hive keeps close pressure.
Imperial/Pirate hulls actually turn into broadside lanes within existing turn
limits; fore artillery, manual orders, withdrawal and warp bypass that facing.
Target weights use existing sensor candidates and consume no extra RNG.
Hull definitions, weapons, shields, production and update cadences are unchanged.

Systems exposes a labelled tactics checkbox, current defender brief and enemy
doctrine. Selected-ship inspection names its tactic. Toggling preserves the
live world; Classic disables this layer while retaining the choice. Saves and
local preferences retain the boolean. Legacy extra objects lacking the field
restore original role tactics; absent extra objects continue to inherit current
settings as before. New tactical outcomes intentionally differ from VF-039.
CI pins the independently validated implementation above, with a separate
blocking tactics-off check against VF-039. That compatibility gate removes
only the new explicit false choice field; all gameplay fields remain compared.

### Local checks

- All-faction gate: 15 factions / 150 standard faction-hull combinations,
  specialist restrictions, physical weapons and Imperial cache history pass.
- New faction-tactics, existing pilots, Militia, Imperium, strict save,
  spatial, roster, telemetry and Classic projectile gates pass with zero failures.
- Formations: 280 guard and 80 carrier-escort goals are unique with zero
  overlaps; repeat goals, manual/withdrawal priority, moving hosts, cross-system
  assignments and save memory pass. All ten classes settle after manual orders.
- Mock compute probe: the 800-ship host reservation isolation gate passes.
  This validates host behavior, not physical GPU execution.
- Alpha passes with one unavailable-WebGPU skip. The historical golden stays
  unchanged; its already documented mismatch remains an explicit advisory.
  Final audit exposed that the CLI ignored `--expect=path` and ran capture
  mode instead. It now accepts both argument forms; CI uses the documented
  separate form. Corrected comparison result: expected exit 1,
  current `bdf78c31…` versus preserved `a80212f3…`. Current matches the accepted
  same-runner Classic reference, so this is the documented historical discrepancy.
- Default tactics: 500/1,000/2,000-ship independent runs match the accepted
  implementation, with byte-stable saves, finite playback and clean rosters.
- Additional autonomous scale cases release all opening orders before warmup
  and timing. They exercise actual target selection, commitment and attack
  goals both on against the accepted implementation and off against VF-039:
  both modes pass at 500/1,000/2,000 ships (12 full-state samples), including
  finite combat, byte-stable saves and post-load rosters. The autonomous off
  2,000-ship single pair is 0.40% slower; the on comparison uses identical
  implementation hashes and differs by 4.57% in timing on this same host.
  These one-pair windows establish fidelity, not a throughput improvement.
- Sustained multi-system growth: three scenarios × two independent runs × 7,200 ticks
  (120 simulated seconds) pass all 72 complete state checkpoints, identical
  final battlefield pixels, byte-stable saves and 120 post-load ticks. Normal
  production and reinforcement waves continue across three systems. Peaks:
  1,650 live ships, 2,241 active rounds and 2,771 wreck fragments. End-load
  missing references to retired actors remain visible in raw reports; strict
  uninterrupted continuation is verified by the separate save gate. Both
  variants run the accepted tactics source; these windows are fidelity evidence,
  not an old-versus-new speedup claim.
- Rendered modular and monolith builds pass at 1440, 1024, 768, 390 and 320 px
  in Classic/v2. Actual controls, labelled descriptions, faction switches,
  preference reload, inspector text, keyboard/focus, telemetry and cinema pass.
  No framework overlay, app console errors or page errors. Only expected
  unavailable-adapter warnings occur. Playwright QA logs/screenshots live
  outside the repository in `/tmp/vf040-*`; they are workspace-local evidence.
- Frozen npm install with writable cache, changed JavaScript syntax, YAML
  parsing and reproducible monolith checks pass. Final build hash:
  `ad508c01bbcb777b76edc8fb1a00aed913961cf0054e57700a980b6a10fca3a5`.

### Raw evidence and reproduction

Retained under [`tools/perf_evidence`](../tools/perf_evidence):

| Evidence | Purpose |
|---|---|
| `vf040-baseline-profile.json`, `vf040-cache-profile.json` | Raw CDP samples, hotspot attribution and cache counts |
| `vf040-scale-performance.json`, `vf040-cache-probe.json` | Intermediate attempts including small/no demonstrated gain |
| `vf040-scale-cache-final.json`, `vf040-busy-performance.json` | Five-pair performance-only state parity and raw timings |
| `vf040-steering-*.json` | Intermediate/final exact math and cache lifecycle results |
| `vf040-factions.json`, `vf040-faction-tactics.json` | Actual rosters, weapons, tactical effects and priorities |
| `vf040-formations.json`, `vf040-probe.json` | Goal spacing, manual arrival, memory and mock host isolation |
| `vf040-tactics-off-before.json`, `vf040-tactics-off.json` | Slower early window and final original-pilot compatibility |
| `vf040-scale-tactics.json`, `vf040-sustained.json` | Accepted new gameplay, save/load and production-growth evidence |
| `vf040-scale-autonomous.json`, `vf040-tactics-off-autonomous.json` | Actual autonomous decisions on/off at all three sizes |
| `vf040-swarm-tactics.json`, `vf040-tactics-off-500-repeat.json` | CI combat-fidelity gate and isolated slower-window repeat |
| `vf040-historical-audit.json` | Actual original-golden comparison after fixing ignored CLI syntax |
| `vf040-hardware-unavailable.json` | Honest native-adapter availability result, no timing cases |

Run only one browser suite at a time. Serve current modular source and an
archived reference on separate unused ports. Set `CHROME_BIN`, `VF_BASE_URL`,
`VF_BASELINE_URL`, `VF_BASELINE_COMMIT` and a distinct `VF_EVIDENCE_NAME`.
Use `regress_battle_scale.mjs` with `VF_REPEAT=5 VF_PROFILE=0` for throughput;
add `VF_TACTICS_OFF=1` only for VF-039 compatibility. Use the frozen
performance-only source to measure unchanged battles, rather than comparing
new tactics to old outcomes. `regress_sustained_battle.mjs` defaults to 7,200
ticks per scenario with normal growth and player-selectable 30-second debris.
Use `VF_AUTONOMOUS=1` to release initial attack orders at every fixture reset;
the default keeps the historical manual-attack workload unchanged.

On a desktop with a physical GPU, serve the game, set the installed Chrome
path and base URL, then run `node tools/benchmark_hardware.mjs`. It defaults
to headed Chrome, 1,000 and 2,000 ships, three-second warmup and 60 seconds per
case. Opening manual orders are released so autonomous pilots and normal
production run across three systems. It records adapter identity, host/browser,
actual backends, simulated progress, one-second workload counts and bounded
telemetry frame distributions. `VF_HARDWARE_SECONDS` changes duration and
`VF_HARDWARE_OUTPUT` selects the JSON path (default is the OS temp directory).
`VF_HEADLESS=1` records an explicit override; use it only when the machine
exposes its real GPU in headless Chrome. SwiftShader is never enabled by this
tool. Undisclosed/software/missing adapters are blocked with exit 2; backend
failure retains evidence and exits 1. Its physical-adapter path cannot be
verified in this cloud workspace.

### External status, setup and release

GitHub's private Actions API returns `Forbidden`; latest-job status cannot be
read here. Native diagnostic returns no WebGPU adapter, zero hardware cases
and exit 2. These remain external validation limits, not successful GPU/CI
checks. Git transport is available; fetching confirms the original main
reference. Release integrates the validated commits and evidence on `main` by
fast-forward. Publication is verified separately with `git ls-remote origin
refs/heads/main` against the release HEAD; it does not establish Actions success.

The clean install first failed when npm used `/home/agent/.npm` outside writable
roots. Frozen `npm ci` with `/workspace/.npm` succeeds without modifying the
committed lockfile or disabling integrity checks. The onboarding configuration
draft's install script and start instructions were updated and saved after
reading its existing state. It requires review/publish in environment settings;
saving the draft does not apply it or provision/test a fresh machine.

For rollback, disable faction tactics in Systems for original role decisions.
This does not undo outcomes already simulated with the new tactics. To undo the
release, revert the implementation/generated artifact and CI-reference changes
together in new commits, back to VF-039; retain existing save backups and raw
evidence. A save carrying the new optional field remains readable by the old
codec, which ignores unknown extra fields. Never force push.
