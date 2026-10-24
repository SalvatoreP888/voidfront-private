# VF-001 — Baseline & Fidelity Inventory (docs only, no game-code changes)

> Constraint: implement nothing, change no game behavior. All claims below are from
> source reading (game was not run); every claim cites `file:line`.

## 1. Pinned reference

- Reviewed baseline: `65d0735a5d78f7a268c27199197bde023feae407`
  ("Normalize line endings", 2026-10-02) — handoff §Mission pins this hash
  (`_scratch/inbox/VOIDFRONT_AGENT_HANDOFF.md:10`).
- Branch: `perf/vf001-vf004-foundation`.
- Current HEAD: `9a48df5d0bad7deb10569a404a7220dafd689aba`
  ("feat(imperium): heavies hunt (SEEK) + brawl flank lanes + 25% charge speed",
  2026-10-02 21:38:58 -0400).
- HEAD is exactly 9 commits ahead of baseline (`git log 65d0735..HEAD`), oldest first:

| # | Hash (short) | Date | Subject |
|---|--------------|------|---------|
| 1 | `15ddb32` | 2026-10-02 | chore(tools): add static server + puppeteer-core dep so the headless harness can run |
| 2 | `ad8a37c` | 2026-10-02 | test(hooks): add `__test.bench()` timing probe (measurement only, no behaviour change) |
| 3 | `fcfc9ae` | 2026-10-02 | test(perf): add perf_bench harness + committed pre-optimization baseline |
| 4 | `75556cd` | 2026-10-02 | feat(debris): clear debris in 3s by default, slider range 3-30s, fade scales with lifetime |
| 5 | `032d4b6` | 2026-10-02 | perf(main): broadphase hoists + allocation removal in per-tick paths (inconclusive perf gain) |
| 6 | `f4780e1` | 2026-10-02 | test(imperium): red regression suite for unique Gilded Covenant armament (15 checks) |
| 7 | `0f0af11` | 2026-10-02 | feat(imperium): unique 40K Imperial Navy weapons per ship/turret + gothic hulls |
| 8 | `b68d8b6` | 2026-10-02 | feat(imperium): brawl doctrine — capitals (incl. carriers) charge; launcher no-store |
| 9 | `9a48df5` | 2026-10-02 | feat(imperium): heavies hunt (SEEK) + brawl flank lanes + 25% charge speed |

- Source of truth: `modular/js/03-main.js` (4716 lines), plus
  `modular/js/01-compute.js` (138 lines) and `modular/js/02-renderer.js` (248 lines).

## 2. Uncommitted-work statement

- Re-verified 2026-10-03 via `git status --porcelain --untracked-files=all`:
  the tracked tree is NOT clean (concurrent sibling-agent activity).
  Modified: `Voidfront_Ancients_Ascendant.html`, `modular/js/03-main.js`
  (+13 lines vs HEAD — 4729 working vs 4716 committed, VF-004
  probe-isolation work, see §6), `tools/regress_alpha.mjs`,
  `tools/regress_imperium.mjs` (both refactored onto the new
  `tools/harness.mjs` helper), `tools/serve.mjs` (`VF_PORT` env +
  `cache-control: no-store`). Untracked: `tools/harness.mjs` (11114 bytes,
  VF-002 test-only helper), `tools/regress_probe.mjs` (5302 bytes, VF-004
  probe suite — NEW file, not a modification), `tools/perf_fixtures.mjs`,
  `tools/README_FIXTURES.md`, `tools/dbg_boot.mjs`, `tools/dbg_probe.mjs`,
  `tools/dbg_spawn.mjs`. Stated honestly: `03-main.js` is dirty-modified
  while `regress_probe.mjs` is untracked-new — both are the sibling
  worker's, neither is this task's work, which wrote ONLY
  `docs/BASELINE_INVENTORY.md`.
- All `file:line` citations below refer to **committed HEAD `9a48df5`**
  content as read during the inventory, not to the shifting working tree.
  Re-verify with `git status --porcelain --untracked-files=all` and
  `git stash list` / `git diff HEAD --stat` before trusting any perf gate,
  and re-pin line numbers if sibling work lands.

## 3. Fidelity inventory (source reading)

### 3a. Factions (`modular/js/03-main.js:69-104`)

- `FACTION_LIBRARY` (`03-main.js:69-86`) is keyed `team0/team1`:
  team 0 (humans) has 6 keys — `aegis`, `martian`, `helios`, `nomad`, `imperium`,
  `federation` (`03-main.js:71-76`); team 1 (attackers) has 6 keys — `xenohive`,
 `machine`, `reavers`, `choir`, `crystal`, `pirates` (`03-main.js:79-84`).
- Defaults: `factionChoice={0:'aegis',1:'xenohive'}` (`03-main.js:87`); accessor
  `faction(team)` (`03-main.js:88`); `setFaction(team,key,hardReset)` validates
  against `FACTION_LIBRARY[team]` then resets (`03-main.js:101-104`); UI selects
  `humanFaction`/`enemyFaction` call it (`03-main.js:1221`); Ancients are a
  side-condition, not a library entry (`isAncientSide`, `03-main.js:4255`,
  `ANCIENT_PROFILE`, `03-main.js:4249`).
- Per-faction doctrine/pressure/relief tuning lives inline per entry: `pressure`
  48–108, `defaultDoctrine`, `fighterWave`/`bomberWave`/`bomberEvery`,
  `reliefPeriod` 58–104, `siteWing`/`frontWing`, `home`/`relief`/`front`
  compositions (`03-main.js:71-84`).
- Imperium specifics (Gilded Covenant, `03-main.js:75`): fighterWave 14,
  bomberWave 10, bomberEvery 2, reliefPeriod 84, siteWing 8, frontWing 14, triple-
  battleship `front` line; hull multipliers in `shipDefinition` — Fury fighter
  override and +22–30% HP / +12–20% damage per capital class
  (`03-main.js:3380-3381`); per-hull weapons via `IMPERIUM_WEAPONS` + `armamentFor`
  (`03-main.js:1300-1314`); gothic hull extras (prows, spires, blisters, fins,
  hammerheads) in `shapeCell` (`03-main.js:2920,2925,2941-2949`); own PD/beam
  ammo (`03-main.js:2037-2038`); own escalation layouts nova/adeptas/melta/macro
  (`03-main.js:2398-2408`).

### 3b. Weapon systems (`modular/js/03-main.js:1284-1314,2035-2038,2318-2376`)

- `WEAPONS` (`03-main.js:1284-1297`): 12 faction keys (aegis, martian, helios,
  nomad, xenohive, machine, reavers, choir, crystal, pirates, federation,
  imperium), each a multiplier set `{speed, damage, shield, penetration, pellets,
  splash, …}` applied to base hull stats.
- `IMPERIUM_WEAPONS` (`03-main.js:1300-1311`): 10 per-hull entries
  (fighter, bomber, frigate, destroyer, cruiser, battleship, carrier, flagship,
  bastion, spear); `armamentFor(s)` returns the per-hull imperium entry, else the
  faction entry (`03-main.js:1312-1314`).
- `ESC_GUNS` (`03-main.js:2349-2375`): 25 escalation guns (longbow, redline,
  sunforge, needlefan, rupture, spine, spore, plasma, gauss, sentinel, siegepod,
  rockets, scrap, broadside, grapeshot, nullchord, crescendo, lance, prism,
  macro, nova, melta, adeptas, graviton, hellstorm); `ESC_SIZE` gates hulls
  (`03-main.js:2376`); layouts per faction in `escalationLayout`
  (`03-main.js:2395-2417`); mounts snapped to live hull cells, HP/roles untouched
  (`03-main.js:2418-2443`); beam guns carry `beam:true,on,ramp`
  (crescendo `03-main.js:2366`, adeptas `03-main.js:2372`).
- PD / beam ammo: `PD_AMMO` kind `pd` (`03-main.js:2035`), `BEAM_AMMO` kind
  `beam` (`03-main.js:2036`), `IMPERIUM_PD_AMMO` / `IMPERIUM_BEAM_AMMO`
  (`03-main.js:2037-2038`); escalation PD `sentinel` kind `pd`
  (`ESC_AMMO`, `03-main.js:2331`); escalation beams `crescendo`
  (`03-main.js:2337`) and `lance40k` (`03-main.js:2344`); full `ESC_AMMO` table
  `03-main.js:2318-2347`.

### 3c. Shields (`modular/js/03-main.js:1277-1278,1322-1378,3677-3678`)

- `SHIELD_CLASS` (`03-main.js:1278`): `[cap, regen, delay]` for spear, destroyer,
  cruiser, battleship, carrier, flagship, bastion (fighters/bombers/frigates have
  no entry → unshielded; machine faction gets `null` config → no shields,
  `03-main.js:1324`).
- `FED_SHIELD_MOD` frozen `{capMul:1.25, regenMul:1.40, delayDelta:-1,
  resist:.35, duration:6, cooldown:18}` (`03-main.js:3678`), gated by
  `fedShieldMod.enabled` (`03-main.js:3677`).
- 4-bank model: `initCombatShip` builds 4 banks at cap/4 with ellipse radii
  (`03-main.js:1322-1331`); faction multipliers choir 1.3 / helios 1.10 /
  federation `FED_SHIELD_MOD.capMul`, plus team-0 ×1.15 (`03-main.js:1325-1326`);
  `updateShield` recharges with focus weighting and 2.5× federation surge
  (`03-main.js:1356-1365`); `absorbBank` applies `weapon.shield` resistance and
  federation `resist` reduction (`03-main.js:1366-1376`); surge clock
  `fedShieldSurgeClock` (`03-main.js:1355`).

### 3d. Voxel destruction (`modular/js/03-main.js:223-294,540-606`)

- Materials/roles: `VX` enum ARMOR/FRAME/INNER/ENGINE/CORE/HANGAR/BRIDGE/GUN/
  STRIPE (`03-main.js:223`); live volumes in `templates` map
  (`03-main.js:224`); debris stores `wrecks=[], chips=[]`, serial counter,
  `destruction={removed,detached,impacts,repairVoxels}` (`03-main.js:225-226`).
- `shapeCell(type,f,x,y)` (`03-main.js:2910-2949+`) is the procedural hull
  predicate (human/alien/branch per faction incl. imperium gothic and federation
  saucer variants).
- `gridComponents(mat,nx,ny,nz)` (`03-main.js:284-294`): 6-neighbour BFS with
  GPU-topology cache check (`simulation.topology`); reference for the GPU BFS in
  `01-compute.js:11` / `referenceComponents` (`01-compute.js:135`).
- Pipeline: `splitHull` keeps the reactor/bridge-weighted main piece, detaches
  the rest via `makeFragment` (`03-main.js:583-589`); `makeFragment` builds a
  bounded sub-volume wreck inheriting velocity + separation impulse
  (`03-main.js:566-582`); `explodeWreck` (aliased `destroy`,
  `03-main.js:666`) seeds 3–8 impact-biased regions and fractures each region's
  connected components (`03-main.js:591-606`); sub-5-cell fragments become chips
  via `chipAt`, capped at 1600 chips (`03-main.js:562-565`); wreck lifetime is
  simulation-time based, default 3 s, slider 3–30 s (`03-main.js:228-260`).

### 3e. Production governors (`modular/js/03-main.js:888-975,1092-1125,1803-1805`)

- Fighter-count caps are existing governors, not unlimited spawning (master-plan
  §2 item 5): `fighterCount=[0,0]` via `countFighters` (`03-main.js:888`);
  cap `fighterCount[t] < (t===1?1000:500)` enforced at wave spawn
  (`03-main.js:958`), site builds (`03-main.js:975`), carrier hangar launches
  (`03-main.js:1094` and GPU-path mirror `03-main.js:1805`), and pending-queue
  drain (`03-main.js:1141`, mirrored `03-main.js:1889`).
- Relief waves: per-faction `reliefPeriod`/`fighterWave`/`bomberWave`/
  `siteWing`/`frontWing` (`03-main.js:71-84`); wave sizing with hive/machine
  bonuses (`03-main.js:957-959`); `homeTimer[t]` scaled by sites held
  (`03-main.js:961`); carrier/flagship/bastion hangar launches gated on
  `options.production`, hangar integrity, faction exclusions (federation never:
  `03-main.js:1092`, `03-main.js:1803`)
- Machine production: machine `fighterWave:18, reliefPeriod:84`
  (`03-main.js:80`); machine `front`/`home` compositions (`03-main.js:80`);
  Needle-drone tides via fighterBalance/drone tender hooks (`03-main.js:956,
  03-main.js:1124`); biter broodship hooks for xenohive (`03-main.js:955,
  03-main.js:1123`).

### 3f. Three-system travel (`modular/js/03-main.js:3328-3473`)

- `SYSTEMS` (`03-main.js:3328-3332`): Sol (id 0, home 0), Alpha Centauri (id 1,
  neutral), Nidus Expanse (id 2, home 1); links `SYSTEM_LINKS`
  (`03-main.js:3333`), neighbors (`03-main.js:3334`), no direct Sol↔Nidus edge
  (`03-main.js:3366-3368`); jump entries `JUMP_ENTRIES` (`03-main.js:3369-3372`).
- Transfer driver: `beginSystemTransfer` (alias `beginTransfer`,
  `03-main.js:931`) validates drive/cooldown/structure, phases
  charging→cruise→emerging (`03-main.js:3419-3437`); `updateSystemTransfer`
  advances per-tick with collision-safe arrival sampling (`03-main.js:3448-3473`);
  stats in `interstellar` (`03-main.js:3373`); full hook surface on `__triad`
  (`03-main.js:4711`); warp legality (`canSystemJump`, `03-main.js:3394`), route
  BFS (`03-main.js:3389-3393`), boundary confinement (`03-main.js:3402-3406`).
  (Task brief says `warpTransfer`; the actual symbol is
  `beginSystemTransfer`/`updateSystemTransfer` — no `warpTransfer` exists.)

### 3g. Manual controls (`modular/js/03-main.js:655,794-819,1217,3618-3630`)

- `orderAt(x,y,target)` (`03-main.js:794`): attack-order if enemy target, else
  grid-spread move orders; clears route/AI velocity, sets `retreating=false`.
- `$('hold')` sets `{kind:'hold',x,y}` (`03-main.js:818`); `$('auto')` clears
  `order` (returns ship to AI, `03-main.js:818`); `$('move')` arms click-
  destination mode (`03-main.js:818`); right-click issues contextual order
  (`03-main.js:802`); `deployAt` sandbox placement (`03-main.js:655`);
  stronghold assignment `$('sendSite')` (`03-main.js:1217`); cross-system manual
  legs `dispatchSelectedSystem` (`03-main.js:3618-3630`).

### 3h. Save/export behavior — what actually exists

- Prefs only: `PREFS_KEY='voidfront.prefs.v1'` (`03-main.js:4636`);
  `writePrefs` persists options/graphics/simulation/quality/living/debris
  (`03-main.js:4637-4642`) via `localStorage.setItem` with silent catch
  (`03-main.js:4642`); `loadPrefs` restores with validation (`03-main.js:4666-
  4688`); auto-save on whitelisted controls `PREFS_CONTROLS`
  (`03-main.js:4689-4691`).
- Exports (downloads, not saves): battlefield PNG via `battlefieldPNG`
  (`03-main.js:60-62`) + `$('photo')` anchor download (`03-main.js:819`);
  compute diagnostics JSON download (`03-main.js:1974-1976`, button
  `03-main.js:1979`); casualty ledger JSON download `downloadLedger`
  (`03-main.js:3274`).
- Honest negative: **no campaign/battle save-load exists** — no battle-state
  serializer, no `localStorage` battle snapshot, no save-file import. Do not
  claim otherwise.

### 3i. Backend combinations

- Simulation backends (`03-main.js:1721-1762`): `simulation.preference` in
  `{auto, webgpu, cpu}`, default `auto`, active default `cpu`
  (`03-main.js:1721-1725`); `selectSimulation` compiles WGSL + runs device
  fixtures, falls back to CPU compatibility sim (`03-main.js:1745-1762`);
  UI `simulationSelect` (`03-main.js:1731,1979`); per-tick paths
  `prepareComputeRecord` (`03-main.js:1769`), `computeTick`
  (`03-main.js:1941`), `applyComputeResult`
  (`03-main.js:1850`), `benchmarkReferenceMotion` (`03-main.js:1891`),
  `maybeReprobeGPU` every 30 ticks (`03-main.js:854,1914-1949`).
- Compute engine (`01-compute.js`): `ComputeEngine.create`
  (`01-compute.js:19-24`); `motion()` fixed `DT=1/60`, STRIDE=96
  (`01-compute.js:12,73-97`); `components()` voxel BFS (`01-compute.js:107-118`);
  `selfTest` fixtures (`01-compute.js:119-131`); explicit HYBRID disclaimer
  (`01-compute.js:2-8`); status/limits reader (`01-compute.js:132`).
- Renderer backends: `graphics.preference` in `{auto, webgpu, canvas}`
  (`03-main.js:29-32`); `selectRenderer` / `useCanvas` never touch sim state
  (`03-main.js:7-9,29-60`); UI `rendererSelect` (`03-main.js:15,1218,4655`);
  WebGPU renderer `GPUCanvas2D` (`02-renderer.js:68-77`, `create`
  `02-renderer.js:78-91`); simulation and rendering backends switch
  independently — 2×3 matrix, assert separately.
- SwiftShader (software GL): all headless harnesses launch with
  `--enable-unsafe-swiftshader` — `tools/regress_alpha.mjs:6`,
  `tools/longrun_alpha.mjs:2`, `tools/perf_bench.mjs:28`,
  `tools/ab_perf.mjs:18`; such runs must be labeled software WebGPU, never
  hardware performance (docs/PERF.md:38-40).

## 4. Fixture manifest (exact setup via existing hooks)

Conventions: hooks live on `root.__test` (`03-main.js:4713`) — `step(n)`,
`state()`, `spawn`, `deployAt`, `orderAt`, `select(id)`, `pause(v)`,
`setControl`, `bench`, `invariants`, `metrics`, trial loaders
(`loadArsenalTrial`, `loadHumanTrial`, `loadCombatRange`, `fractureLab`),
`cutAt`, `gridComponents`, `beginTransfer`. `__test` does **not** expose
`setFaction` or `reset`; use the DOM instead: set
`document.getElementById('humanFaction'|'enemyFaction').value` + dispatch
`change` (handler `03-main.js:1221` → `setFaction`, `03-main.js:101-104`),
and `document.getElementById('reset').click()` (handler `03-main.js:819` →
`reset()`, `03-main.js:1103-1127`). Faction changes via `setFaction(*,*,true)`
hard-reset the sector, so set factions *before* stepping. Default seed is
`79321` (`03-main.js:157`), re-seeded on every `reset()`
(`03-main.js:1108`); `reset()` also rebuilds the opening fleets
(`03-main.js:1111-1125`).

1. **Opening fixture** (baseline load; cf. docs/PERF.md pause→reset→720 ticks = 367 ships).
   1. Fresh page load (defaults: aegis vs xenohive, `03-main.js:87`; seed 79321).
   2. `vf().__test.pause(true)`; click `#reset`.
   3. `vf().__test.step(720)` (fixed `DT=1/60`, `03-main.js:1136-1142`).
   4. Record `vf().__test.bench(600,180)` + `vf().__test.state()` (ships, rounds,
      sim, factionChoice) + viewport/DPR/commit.
2. **Dense-fleet fixture** (capital furball at Alpha triad).
   1. Opening setup (steps 1–2 above).
   2. `vf().__test.deployAt(0,'taskforce',2, <x>,<y>)` and
      `vf().__test.deployAt(1,'taskforce',2, <x>,<y>)` near site 6
      (CENTAURI CONCORD, `03-main.js:3352`) — `deployAt` at `03-main.js:655`.
   3. `vf().__test.step(N)` (N=900 suggested); record same as above plus
      `__triad.status()`.
3. **Projectile-heavy fixture** (escalation arsenals firing).
   1. `vf().__test.loadArsenalTrial()` (`03-main.js:2637-2646`; spawns held
      duel pair with `order:{kind:'hold'}` + live escalation mounts).
   2. `vf().__test.step(1200)`; sample `escalationStats`, `rounds.length`,
      `combatStats` from `state()`.
   3. Alternative: `vf().__test.loadHumanTrial()` (`03-main.js:2298-2310`).
4. **Machine-production fixture** (governor soak).
   1. Set `#enemyFaction` to `machine` + change; click `#reset`
      (machine profile `03-main.js:80`; production path `03-main.js:1092-1094`).
   2. Ensure `options.production=true` (default `03-main.js:160`).
   3. `vf().__test.step(3600)`; assert `fighterCount[1] ≤ 1000` invariant via
      `state().ships` filter `type==='fighter'`; record `launched`, `pending`.
5. **Destruction fixture** (fracture/wreck/chip pipeline).
   1. `vf().__test.fractureLab()` (`03-main.js:642-650`: battleship vs carrier,
      cutter mode).
   2. `vf().__test.cutAt(x,y,r)` sweeps across both hulls (`03-main.js:638-641`)
      then `vf().__test.step(600)`; record `state().wrecks/chips/destruction`
      (`detached`, `impacts`) and `__debris` counts.
   3. Alternative capital-kill path: arsenal/human trial + long step until
      `destruction.detached>0` and `wrecks.length>0`.

## 5. Known-issues pointer

- `docs/BUGS.md`: 27-item table (all `file:line` located, severity + confirmed/
  suspected confidence, `docs/BUGS.md:20-48`) with details from `docs/BUGS.md:52`.
  GPU-relevant: flagship nukes never run on WebGPU compute (`docs/BUGS.md:30`,
  item 9), Concord shield surge never runs on WebGPU compute (`docs/BUGS.md:31`,
  item 10), WGSL steer/topology/contact-count divergences from the CPU
  reference (items 17–19). Do not reopen historically fixed bugs solely because
  their descriptions remain in `docs/BUGS.md` (handoff §First assignment).
- `docs/PERF.md`: committed pre-optimization baseline `simMsPerTick 1.0443`,
  `renderMsPerFrame 0.7745`, `hudMsPerCall 0.3200` (`docs/PERF.md:25-30`); min-of-7
  estimator, 367 deterministic ships (`docs/PERF.md:20-23`); host declared too noisy
  to trust the gate — use `tools/ab_perf.mjs` A/B instead (`docs/PERF.md:42-58`);
  two harness defects (query-string 404, ±1 triad-contest drift,
  `docs/PERF.md:60-66`); landed vs admitted findings table (`docs/PERF.md:70-84`).
- Fidelity contract: master-plan §2 (preserve timestep, factions, weapons,
  shields, voxel breakup, wrecks, production, warp, manual controls;
  500/1,000 caps are governors, `_scratch/inbox/VOIDFRONT_MASTER_PLAN.md:48-60`)
  and VF-001 row "Freeze baseline and feature/fidelity inventory —
  Pinned reference, known issues, seed/settings manifest"
  (`_scratch/inbox/VOIDFRONT_MASTER_PLAN.md:501`).

## 6. HEAD-deltas note (repair pass 2026-10-03; §1 pinned baseline untouched)

60+ `file:line` spot-checks were re-run against committed HEAD `9a48df5`
(`03-main.js`, `01-compute.js`, `02-renderer.js`, `tools/`, `docs/BUGS.md`,
`docs/PERF.md`, `CHANGELOG.md`). Citations stay pinned to committed HEAD, NOT to
the shifting working tree (`03-main.js` is 4729 lines working vs 4716
committed, +13 from uncommitted sibling work — re-pin before trusting any
perf gate).

- Line fixes applied in this pass: `isAncientSide` is `03-main.js:4255`
  (`ANCIENT_PROFILE` stays `03-main.js:4249`); Fury/capital hull multipliers
  span `03-main.js:3380-3381`; `computeTick` is `03-main.js:1941`
  (`prepareComputeRecord` stays `03-main.js:1769`); `loadArsenalTrial`
  `03-main.js:2637-2646`, `loadHumanTrial` `03-main.js:2298-2310`;
  `docs/BUGS.md` item-9 row is `docs/BUGS.md:30`, item-10 row is `docs/BUGS.md:31`
  (details section still `docs/BUGS.md:52`). Everything else checked out
  unchanged (faction ranges, 12-key `WEAPONS`, 10-entry `IMPERIUM_WEAPONS`,
  25-gun `ESC_GUNS`, shield/shatter/production/travel/manual/save-backend
  lines, `01-compute.js`/`02-renderer.js` blocks, `docs/PERF.md` ranges,
  committed SwiftShader flag lines `regress_alpha.mjs:6`,
  `longrun_alpha.mjs:2`, `perf_bench.mjs:28`, `ab_perf.mjs:18`).
- Probe-isolation hooks `runReprobe` / `setTrialDecision` / `autoTrial` /
  `rngState` are NOT in committed HEAD — they exist only in the dirty
  working tree (`__test`, working `03-main.js:4726`; VF-004 sibling work:
  `probeIsolation` flag, `resetAutoTrial()`, `trial.reprobing`, and
  `benchmarkReferenceMotion(jobs,probe)` with the extended snapshot-restore
  field list). The untracked `tools/regress_probe.mjs` requires them
  ("Requires the __test hooks: runReprobe, setTrialDecision, autoTrial,
  rngState"). `templateStats`, by contrast, IS committed in HEAD
  (`__test`, `03-main.js:4713`).
- `IMPERIUM_WEAPONS` + `armamentFor` (`03-main.js:1300-1314`), gothic hulls
  in `shapeCell` (`03-main.js:2920,2925,2941-2949`), and Imperium PD/beam
  ammo (`03-main.js:2037-2038`) are committed HEAD content (commits
  `0f0af11`, `f4780e1`; `CHANGELOG.md` "Gilded Covenant" entry) — recorded
  here so the inventory reflects the current tree, not the reviewed
  baseline.
- Brawl AI is committed HEAD content (commits `b68d8b6`, `9a48df5`;
  `CHANGELOG.md` "brawl doctrine" + "hunt + flank" entries): Imperium
  team-0 line ships (`s.r>=20`) with a live target drive to `t.r+320` with
  no stop (`BRAWL / …` aiMode, flank `lane=(s.id%4-1.5)*220`), charge cruise
  `×1.25` (`cruise*=1.25`), mirrored in `moveShip` (`03-main.js:1071-1076`,
  `×1.25` at `:1073`) and the GPU-prep mirror (`03-main.js:1788-1791`,
  `×1.25` at `:1788`); heavies SEEK hunt at `03-main.js:921-924`
  (`SEEK / …` aiMode).
- `tools/harness.mjs` (shared puppeteer helpers; `DEFAULT_ARGS` with
  `--enable-unsafe-swiftshader` at `harness.mjs:33`) and
  `tools/regress_probe.mjs` are untracked working-tree files, absent from
  HEAD (`git ls-tree HEAD tools/` lists only `ab_perf`, `longrun_alpha`,
  `perf_bench`, `regress_alpha`, `regress_imperium`, `serve.mjs` plus
  `build_monolith.py` / `package.json` / `perf_baseline.json`). In the
  working tree the regress suites were refactored onto `harness.mjs` and
  `serve.mjs` gained `VF_PORT` env + `cache-control: no-store` (which also
  resolves the docs/PERF.md §60-66 query-string 404 class of defect).
- Fixture manifest (§4): no repair needed — every cited hook exists in HEAD
  `__test` (`03-main.js:4713`): `step`, `state`, `spawn`, `deployAt`,
  `orderAt`, `select`, `pause`, `setControl`, `bench`, `invariants`,
  `metrics`, `templateStats`, `loadArsenalTrial`, `loadHumanTrial`,
  `loadCombatRange`, `fractureLab`, `cutAt`, `gridComponents`,
  `beginTransfer`.
