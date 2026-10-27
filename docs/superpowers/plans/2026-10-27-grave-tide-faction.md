# The Grave Tide — Necromancer Faction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a 26th playable faction (`gravetide`, "The Grave Tide") that raises battle wreckage as timed ghost puppets, detonates wrecks, and drains shields into hull repair, wired end-to-end through selection, saves, presentation, and the regression suites.

**Architecture:** One new self-contained faction module (`41-grave-tide.js`) following the Assimilation Conclave interface exactly, registered into the science-fiction fleet registry so catalog, presets, faction pickers, and the shipyard pick it up data-driven; three small core wirings (a `spawnPuppet` resource-host primitive, an `onDeath` broadcast in the kill path, save-codec state rows); all new behavior strictly gated behind the faction or its mounts existing.

**Tech Stack:** Vanilla ES2020 UMD modules (no build step for `modular/js/*`), Python monolith builder, Node + puppeteer-core regression harness (`tools/*.mjs`).

**Spec:** `docs/superpowers/specs/2026-10-26-grave-tide-faction-design.md`

## Global Constraints

- Sim is deterministic at 1/60 fixed step: no `Math.random`, no `Date` in sim paths; effects use the existing `expansionEffect`/`sciFiArt.note` channels.
- New behavior runs only when `sciFiEnabled` and the Grave Tide faction/mounts are actually present; a battle without gravetide must not change state, counters, digests, or RNG draws by a single bit (frozen baseline suites must stay green untouched).
- Every module keeps the UMD wrapper style of `32-assimilation-conclave.js` (node `module.exports` + `root.VF...`), strict mode, `Object.freeze` on exported data.
- Registry rules in `33-sci-fi-fleets.js` are binding: exactly 4 specs and 4 weapons per fleet module, `kit.fleet===factionKey`, `kit.expansion===true`, unique mount kind names.
- Save compatibility: documents produced before this change must load unchanged (missing `gravetide` state ⇒ controller `empty()`); new sciFi ship/round metadata fields require the existing saved-rule-marker check (see `05-save-codec.js:879`) to keep rejecting unmarked metadata.
- Monolith `Voidfront_Ancients_Ascendant.html` + `tools/build_manifest.json` are rebuilt only via `python tools/build_monolith.py` (last task only; regression suites run against `modular/`).
- New `.js` and docs content is plain ASCII.
- Commits per task, conventional style used by `git log` (feat/test/docs prefixes).

## Review Focus

Failure modes no single task's happy-path tests cover; each line is pinned by a named test in the owning task:

1. **Pre-gravetide saves** — must load and keep replaying bit-identically after the registry grows to 6 fleets; expected: load succeeds, missing state defaults to empty, replay digest matches control. (Task 5)
2. **Non-gravetide battles** — the sixth controller exists inside `sciFi.controllers` for every sciFi battle; it must cost nothing and change nothing when it has no rows. Expected: conclave-vs-sporehost replay digest equals the pre-change digest. (Task 5)
3. **Puppets in casualty accounting** — puppet kills/expire must not create crew casualties, roster mismatches, or kill-log noise. Expected: `rosterAudit().mismatches` empty and crew totals unchanged when a puppet dies; enemy killer still earns the kill. (Task 4)
4. **Contested wreckage** — Inertial periapsis claims, catastrophe hazards, and debris reservations block raising; a wreck dying mid-channel cancels the channel cleanly. Expected: blocked counters increment, no puppet, no NaN, channel row dropped. (Tasks 2-3)
5. **Owner loss** — caster killed/captured (Conclave conversion!) mid-channel, mid-tether, or puppet expiry after owner death must leave no dangling rows or live puppets of a dead team. Expected: rows pruned within one tick; puppet retired with the quiet fade. (Task 3)

---

### Task 1: Module skeleton — identity, eight hulls, catalog and picker integration

**Files:**
- Create: `modular/js/41-grave-tide.js`
- Modify: `modular/js/33-sci-fi-fleets.js` (ordered list line ~5, length check line 11, `factionKeys` line 10, `validateSnapshot` line 25-26)
- Modify: `modular/js/34-sci-fi-arsenal.js` (controller key list line 6, `capture` line 7)
- Modify: `modular/js/10-component-core.js` (glyph switch near line 476 — one case per new mount kind)
- Modify: `modular/js/03-main.js` (FACTION_SOUND near line 7727; campaign site-name `extra` map near line 277; doctrine record near line 1842)
- Modify: `modular/index.html` (script tag after `32-assimilation-conclave.js`, before `33-sci-fi-fleets.js`)
- Test: create `tools/regress_grave_tide.mjs` (harness skeleton copied from `tools/regress_armaments.mjs` lines 1-17 and its summary/report tail)

**Interfaces:**
- Produces: `root.VFGraveTide` = `{VERSION:'gravetide-v1', faction, profile, doctrine, classes, specs, weapons, preset, initMount, validateMount, updateMount, validate, empty, create, goal, definition, nativeScale, workerSource}`. `weapons` kinds: `requiemLash`, `graveflare`, `censerTether`, `soulthiefBell`. Faction key `gravetide`; hull names fighter→flagship: `Grave Wisp, Caustic, Censer, Revenant, Sepulchre, Ossuary, Boneyard, Requiem Throne`.
- Consumes (later tasks reuse these exact names): mount kits
  - `requiemLash:{expansion:true,fleet:'gravetide',kind:'rocket',mechanic:'requiemLash',damage:10,range:1250,speed:380,cd:9,energy:12,ammoCost:2,penetration:0,arc:Math.PI*2,tracking:1.2,mass:.03,gravetide:true}`
  - `graveflare:{expansion:true,fleet:'gravetide',kind:'rocket',mechanic:'graveflare',damage:12,range:1150,speed:420,cd:7,energy:10,ammoCost:2,penetration:0,arc:Math.PI*2,tracking:1.2,mass:.03,gravetide:true}`
  - `censerTether:{expansion:true,fleet:'gravetide',kind:'rocket',mechanic:'censerTether',damage:6,range:1050,speed:400,cd:6,energy:8,ammoCost:2,penetration:0,arc:Math.PI*2,tracking:1.3,mass:.03,gravetide:true}`
  - `soulthiefBell:{expansion:true,fleet:'gravetide',kind:'laser',mechanic:'soulthiefBell',damage:0,range:900,speed:0,cd:999,energy:0,ammoCost:0,penetration:0,arc:Math.PI*2,noRound:true,gravetide:true}`
- Colors (10-slot palette, same slot meanings as conclave): `['#000000','#8d948f','#1c211f','#cfc7b0','#5fe6a6','#39433d','#0a0e0d','#9ff2cf','#2f7d5c','#e9f7ef']`.
- Hulls install per class like conclave `assemblies`: lash on frigate+, flare on bomber/frigate+, tether on cruiser+, bell on battleship+; carriers hangars. `profile` mirrors conclave's shape (`short:'gravetide'`, `pressure:74`, `color:colors[4]`, home/front/relief lists, `defaultDoctrine:'balanced'`). Doctrine display record: `gravetide:{name:'Grave inheritance', detail:'Fragile lines trade deaths for puppets; casters stay behind the line and feed on the dead.'}` plus a doctrine object like conclave's (`range:.5,flank:.14,...` — builder tunes by eye).

- [ ] **Step 1: Write the failing tests** in `tools/regress_grave_tide.mjs` (following the armaments harness): (a) `vf().__v3.factions()` contains key `gravetide` for both fleet selectors; (b) for all 8 classes `VFComponents.preset('gravetide',type)` is valid (`analyze().valid && components===1 && generation>=power`); (c) `VFComponents.catalog` has the 4 new kinds with distinct colors and `VFComponents.weapons[kind].fleet==='gravetide'`; (d) the module's `nativeScale` on a plain ship equals the conclave-style default (1 for stock-size, count-scaling capitals).
- [ ] **Step 2: Run to verify failure** — `node tools/regress_grave_tide.mjs` (same serve/launch environment the other regress tools use; see header comment of `regress_armaments.mjs`). Expected: FAIL "factions does not include gravetide".
- [ ] **Step 3: Implement** `41-grave-tide.js` with the data above. Assemblies: authored bone-white gothic polygons following the conclave file's `polys/rects/holes/guns/core/hangars` shape convention (one entry per class, `ratio` 0.85-1.05); the `preset(type,C)` installer copied structurally from conclave (reactor/bridge/warp first, faction guns at `guns`, support parts `index>=2`, reactor top-up loop, armor/frame fill, final `analyze` guard throwing on invalid). `goal()` from conclave's pattern: fighters sweep flanks; casters hold at ~`kit.range*0.6` behind local capitals; no wrecks logic yet. `nativeScale(s)` returns `s.gravetidePuppet?0.6:(custom||class<frigate?1:clamped 1..4 scale)` — the puppet branch is exercised in Task 4 but defined here. `definition(base,type)` mirrors conclave (range from installed guns; capitals slower). Glyph cases in `10-component-core.js`: four simple line icons (whip stroke, burst star, chain link, hanging bell).
- [ ] **Step 4: Wire registry** — add `'41-grave-tide.js'` to the ordered list in `33-sci-fi-fleets.js` (node `require` + browser `root.VFGraveTide`), bump the length check `5`→`6`, append `'gravetide'` to `factionKeys`; in `34-sci-fi-arsenal.js` append `'gravetide'` to the controller list and add `gravetide:controllers.gravetide.capture()` to `capture()`. `validateSnapshot` handling is Task 5 — for now include `'gravetide'` in its allowed-keys list and validate `modules.gravetide.validate(input.gravetide)` **after** defaulting `input.gravetide` when absent to `modules.gravetide.empty()` (decide default here, test it in Task 5).
- [ ] **Step 5: 03-main single-line entries** — FACTION_SOUND `gravetide:[62,.4,'sine']` (low dirge), site `extra` `gravetide:'Necropolis Reach'`, doctrine record entry from Interfaces.
- [ ] **Step 6: Run test → PASS** (`node tools/regress_grave_tide.mjs`); also `node tools/regress_armaments.mjs` to prove nothing existing broke (it enumerates all factions incl. expansion — gravetide must not appear in the legacy 146-grid lists because its preset dispatches through `sciFi.moduleForFaction`).
- [ ] **Step 7: Commit** `git add -A && git commit -m "feat(game): grave tide faction module skeleton with eight authored hulls"`.

### Task 2: `spawnPuppet` resource-host primitive

**Files:**
- Modify: `modular/js/36-sci-fi-resource-host.js` (new exported `spawnPuppet`, modeled on `spawnDrone` lines 88-102)
- Modify: `modular/js/03-main.js` inside `ensureSciFiRuntime` (host hooks object line 926: add `wreckEligible`)
- Test: extend `tools/regress_grave_tide.mjs`

**Interfaces:**
- Consumes: Task 1 preset (`C.preset('gravetide',cls)`), host hooks already present (`spawn`, `clearAt`, `launchRadius`, `retire`, `capPayload`-equivalent code inline, `mass`, `refresh`).
- Produces: `VFSciFiResourceHost.create(host).spawnPuppet(wreck, source, mountPart, options={})` → puppet ship or `null`. Ship flags set: `gravetidePuppet=true`, `sciFiSourceId=source.id`, `sciFiExpires=world().sim+15`, `factionKey='gravetide'`, `team=source.team`; velocity inherits the wreck's, then 15 % reduced `d.v/d.a/d.turn`. Puppet class selection: start from `wreck.type` (the fragment remembers it), downgrade one class while `wreck.model.componentRawMass < 0.35 * expectedMass(cls)` where `expectedMass` = the componentRawMass of the preset of that class (compute once, cache); floor at `fighter`; **never up**grade. Fighter-count governors identical to `spawnDrone`. `host.wreckEligible(w)` gate: `w?.alive!==false && w.isWreck && !hazards/reservations` — implemented in 03-main as `w=>w.alive!==false&&w.isWreck&&!catastrophe.activeHazard(w)&&!debrisReservations().has(debrisBodyKey(w))`. On success the wreck body is consumed: `host.retire(wreck,'consumed by the rite')` (retire is already on the resources hook). Returns the puppet for the module to record.
- Add to the resources return freeze list (line 152): `spawnPuppet`.

- [ ] **Step 1: Write failing tests**: kill a cruiser to make fresh wreckage; `vf().__sciFi.host().spawnPuppet(wreck,source,part)` raises a `gravetidePuppet` of class `cruiser` (or downgraded with reason logged), wreck becomes non-alive, `sciFiExpires≈sim+15`, damage factor 0.6 is what `SciFi.nativeScale(puppet)` returns; ineligible wreck (set `debrisHoldUntil` via reservations, or destroy eligibility by marking hazard with `catastrophe.activeHazard` fixture) → `null` and wreck survives; spawn blocked when `clearAt` veto; fighter-count cap respected.
- [ ] **Step 2: Run → FAIL.**
- [ ] **Step 3: Implement** per Interfaces. Position: `launchPoint`-style clear placement at the wreck's own position (`{x:wreck.x,y:wreck.y}` origin, radius from `launchRadius(bp,...)`), veto via `clearAt`. Pay nothing here — payment lives in the channel (Task 3); this primitive only enforces space/eligibility/caps, mirroring how `spawnDrone` splits payment between activate and spawn (accept `options.paid=true` from the controller that already paid ammo+energy).
- [ ] **Step 4: Run → PASS. Commit** `feat(game): puppet raising primitive on the sci-fi resource host`.

### Task 3: Controller state + Requiem Lash (channels, puppets, cleanup)

**Files:**
- Modify: `modular/js/41-grave-tide.js` (fill `empty/validate/create/update/onHit/capture/restore/clear/diagnostic/renderData/status`)
- Modify: `modular/js/03-main.js` (`updateSciFiMount` fire path: after line 992 add `if(kit.fleet==='gravetide')p.gravetide={kind:part.kind,ownerId:s.id,ownerGen:s._gen||0,mountPart:index,budget};` — plus the module needs `sciFiProjectileHit` routing, which already forwards any `p.sciFi` round through `sciFi.onHit`; confirm no change needed there)
- Test: extend `tools/regress_grave_tide.mjs`

**Interfaces:**
- Produces: controller state (exact rows, validated strict-mode like conclave `validate`):
  `empty()={version:'gravetide-v1',serial:0,channels:[],puppets:[],tethers:[],flares:[],bells:[],counters:{raised:0,surge:0,blocked:0,faded:0,drained:0,healed:0,cancelled:0}}`
  `channel={id,ownerId,ownerGen,mountPart,bodyId,bodyGen,expires,progress}` (`bodyKind` fixed `'wreck'` — assert, do not store; `expires=now()+LIMITS.channelGuard`, a staleness guard, while completion reads `progress`); `puppet={id,ownerId,ownerGen,mountPart,bodyId,bodyGen,expires}`; limits: `rows 4096`, `puppets 8 per team`, one channel per mount and per wreck.
- Constants (module-level `LIMITS`): `channelSeconds:4, channelGuard:20, puppetSeconds:15, tetherSeconds:8, flareFuse:.6, maxPuppetsPerTeam:8, surgeRadius:220, surgeDamage:150, flareRadius:240, flareDamage:180, tetherDrainPerSecond:14, repairRatio:.6, bellRadius:900`.
- `onDeath(body,by)` is Task 4; here keep `update()` handling channels, puppet TTL, and pruning.

- [ ] **Step 1: Write failing tests**: (a) end-to-end: spawn a gravetide frigate and an enemy frigate; kill the enemy (use `t.damageHull` cut pattern from regress_armaments); a gravetide frigate with a lash mount within 1250 raises a puppet within `4s + fuse`: exactly 8 puppet flags appear over ~240 sim steps only if multiple wrecks; assert the specific one. (b) Channel cancelled when target wreck removed early (`clearBattleDebris`), row count returns to 0, `counters.cancelled===1`. (c) Two casters same wreck: second `blocked`. (d) Caster killed mid-channel → channel pruned within 1 tick, no puppet later (Review Focus 5). (e) `vf().__v3.capture()/load()` is NOT here — Task 5. (f) puppet fights: after raising, over 600 steps puppet closes distance to an enemy and fires (round source is puppet id; per-round damage is 0.6x the kit value — assert `p.damage/damageOfSameKitOnNonPuppet===0.6`).
- [ ] **Step 2: Run → FAIL.**
- [ ] **Step 3: Implement**: `create(host)` mirrors conclave's index/refresh structure. `updateMount(m,kit,h)` for `requiemLash`: module scans `host.world().wrecks` via its own cached spatial pass (`refresh()` tick-cached Map like conclave), picks nearest wreck with `host.wreckEligible` in range `kit.range` with `firstContact` line from mount pose; sets `m.targetId=wreck.id`; returns `h.fire({id:wreck.id})` — kit is `kind:'rocket'`, so the standard round fires with the `p.gravetide` meta from the 03-main edit. `onHit(e)`: consume once (`round.gravetide.budget` zeroed after first read, conclave pattern lines 90-103): if `e.contactKind==='wreck'` and wreck eligible, not already channeled, team match, push channel `{expires:now()+Infinity-safe 20, progress:0}` (row outlives the visual channel; completion at `progress>=4`). `update()`: per channel — owner supported+powered (`power(host cost 6/s)`), wreck exists+eligible+line ok, else `cancelled++` and drop; `progress+=dt`; at 4 s: pay the completion tithe of 120 energy only (`componentState.energy` via host, refuse if unmet), call `host.spawnPuppet(wreck,owner,p)`; on success record puppet row, `raised++`, wreck retired by the primitive; on failure `blocked++` and drop. Puppets: when `expires<=now()`, `host.retire(body,'souls spent')` and `faded++`; prune rows whose bodies vanished. All counters/rows pass `validate()`.
- [ ] **Step 4: Run → PASS** (all Task 1-3 tests). **Commit** `feat(game): grave tide controller with requiem lash raising puppets from wrecks`.

### Task 4: Graveflare, Censer Tether, Soulthief Bell, Soulsurge, casualty immunity

**Files:**
- Modify: `modular/js/41-grave-tide.js` (extend update/onHit/updateMount for the three other mounts; add `onDeath`)
- Modify: `modular/js/34-sci-fi-arsenal.js` (add `function onDeath(body,by){for(const c of Object.values(controllers))if(c.onDeath)c.onDeath(body,by);}` and export it)
- Modify: `modular/js/03-main.js`: `explodeWreck` (line 1143) — replace `recordCasualty(s,by);` with `if(s.gravetidePuppet)delete s.spentHulkSince;else recordCasualty(s,by); if(sciFiEnabled&&sciFi)sciFi.onDeath(s,by);` (puppet deaths fire the surge via onDeath but create no crew casualty); the spent-hull retirement path (~line 483) adds `if(sciFiEnabled&&sciFi&&!s.gravetidePuppet)sciFi.onDeath(s,-1);` (puppets never spent-hulk).
- Test: extend `tools/regress_grave_tide.mjs`

**Interfaces:**
- Consumes: Task 3 state rows and `LIMITS`; `host.drainShield` (resource hook), `host.repairSurviving`, `host.damage(b,{x,y,amount,kind:'soulsurge'|'graveflare',by,sourceId})` (sciFiHost hook line 939, internal bypass-shield), `host.impulse`.
- Produces: `onDeath(body,by)`; surge/detonation helper `surge(x,y,radius,damage,team)` damaging enemy ships (`host.damage`) and pushing all bodies within radius (pair-impulse decay `(1-d/radius)*mass*speed`, unpaired-energy free style: apply equal impulses wreck→ship only, no self-forces).

- [ ] **Step 1: Write failing tests**: (a) Graveflare: wrecks nearby; gravetide bomber fires flare at a wreck; 1 s later enemy ship within 240 of blast loses hp ≈180 (internal), friendly ships lose 0, wreck gone. (b) Tether: censer-frigate tethers a cruiser; over 6 s the target's shield energy drops ≥50 and caster hull cells heal (>0 hp gained, ≤ drained×0.6 + epsilon), `counters.drained>0`; shields dead ⇒ `drainShield` returns 0, hull untouched. (c) Bell: gravetide cruiser with bell; enemy ship dies 700 away → bell owner hull+shield restored measurably, `counters.healed++`; second kill 1200 away → no further heal. (d) Soulsurge: shoot down a puppet at point P; enemy within 220 takes internal damage ≈`surgeDamage`, puppet death recorded **zero crew casualties** (compare crew ledger + `rosterAudit().mismatches.length===0`, Review Focus 3), killer's `kills` incremented. (e) TTL-faded puppet produces **no** surge damage (faded test from Task 3 extended). (f) Bell untethered from fire: a bell-only ship never emits rounds (`s.componentState.shots===0` after 600 steps of combat — `noRound` honored; if generic firing path emits for zero-damage laser kits, suppress: `if(kit.noRound)return false` after payment in `updateSciFiMount`... implementer: verify no-round behavior by test, add guard if needed).
- [ ] **Step 2: Run → FAIL.**
- [ ] **Step 3: Implement**: flare/tether onHit create rows exactly like the channel pattern (tether stores `cell` from hit like conclave anchors; validate tether requires `bodyKind==='ship'`, non-wreck). `update()`: tethers drain `tetherDrainPerSecond*dt` from the hit-side shield sector, repair caster `spent*repairRatio` (no overheal: `repairSurviving` enforces), effect note `'censer-tether'`; flares count down fuse then `surge(...,'graveflare')` and retire the wreck via damage already done by detonation + `host.retire`; bells: index supported mounts; `onDeath(body,by)`: if `body.gravetidePuppet` → remove puppet row, `surge(body.x,body.y,LIMITS.surgeRadius,LIMITS.surgeDamage,body.team)` (damages `team!==body.team`), `counters.surge++`, quiet effect `'soulsurge'`; else for each supported bell within `bellRadius` → `repairSurviving(bellOwner, deadShip.maxHP*0.06)` + shield restore `bellOwner.shieldCap*0.05` via existing shield bank fields (`bank.energy+=...cap`) + `healed++`.
- [ ] **Step 4: Run → PASS** (full gravetide suite). **Commit** `feat(game): grave tide flare tether bell soulsurge with crew-accounting immunity`.

### Task 5: Save/load — state rows, marker rules, legacy compatibility

**Files:**
- Modify: `modular/js/05-save-codec.js` (faction keys ~line 871; auxiliary-ship metadata block lines 928-933; sciFi state row validation next to conclave rows ~929-945; marker list line 879: add `p.gravetide` round field and ship `gravetidePuppet` to the same marker-gate)
- Modify: `modular/js/33-sci-fi-fleets.js` (`validateSnapshot`: `gravetide` defaults to `modules.gravetide.empty()` when the key is absent; all other fleets keep strict "missing controller" error)
- Test: extend `tools/regress_grave_tide.mjs`

**Interfaces:**
- Consumes: Task 3/4 state shapes; codec conventions (`owner(row,[kinds])`, `target(row,'wreck'|'ship')`).
- Produces: saved-doc validation where every `channels` row names a live eligible wreck and a gravetide owner with a supported `requiemLash` mount; every `puppets` row names a ship with `gravetidePuppet===true && sciFiSourceId===ownerId && sciFiExpires===expires` (provenance agreement like decoys line 928); `tethers/flares/bells` rows owner-validated like conclave link/launcher rows. Puppet ships must be allowed through the auxiliary metadata gate (line 928-933 currently permits decoy/drone only): extend to `gravetidePuppet===true` with the same `sciFiSourceId/sciFiExpires` requirements; puppets keep `componentCustom===true` but any class (not fighter-only — line 933's `body.type!=='fighter'` check must branch by auxiliary kind).

- [ ] **Step 1: Write failing tests**: (a) round-trip with live rows: raise a puppet + start a channel + attach a tether + a bell, `v.capture()`, step 120, digest A; `v.load(save)`, step 120, digest B; assert A===B (canonical normalize/hash from regress_armaments lines 50-53) and puppet survives reload with same `sciFiExpires`. (b) Legacy: same battle's save with `doc.globals.extras.v2.sciFi.gravetide` deleted (path where sciFi extras live — builder locates exact carrier via codec write path; strip key post-capture) loads and replays to digest A (Review Focus 1). (c) Tamper matrix (each must reject without mutating pre-load digest, armaments line 53 pattern): puppet row without ship flag; ship flag without row; channel target not a wreck; serial reuse; counters negative. (d) Review Focus 2: conclave-vs-sporehost battle digest recorded **before** Task 5's merge from the Task-4 build is unchanged after — pin by running the same fixture flow that regress_new_factions uses and comparing to its committed expected digests (suite already fails on drift; simply run `node tools/regress_new_factions.mjs` green).
- [ ] **Step 2: Run → FAIL.**
- [ ] **Step 3: Implement** validation + defaults per Interfaces. Capture side needs no codec change (state travels through `sciFi.capture()` → the existing extras carrier once `34` includes the key).
- [ ] **Step 4: Run → PASS** for `regress_grave_tide.mjs` and `regress_new_factions.mjs`. **Commit** `feat(game): grave tide save codec with legacy-safe defaults`.

### Task 6: Presentation and UX

**Files:**
- Modify: `modular/js/35-sci-fi-presentation.js` (per-fleet render styles: green soulfire palette, kinds `requiemLash` beam-to-wreck channel with progress glow, `censerTether` chain line, `graveflare`/`soulsurge` green burst rings honoring reducedFlash)
- Modify: `modular/js/03-main.js` (diagnostic-to-art wiring near lines 460-461: add the gravetide block listing `channels/tethers/flares` state into `sciFiArt`; mirror existing conclave/sporehost calls)
- Modify: `modular/js/22-fleet-studio-ui.js` (`showcaseHints`: add `graveyard:'Grave Tide casters raise a fresh wreck into a puppet while a Conclave boarding line burns against them.'` and register the scenario label the studio uses for hint keys — mirror how `'laboratory'` is wired)
- Test: extend `tools/regress_grave_tide.mjs`

**Interfaces:**
- Consumes: `renderData()` from the controller (Task 3/4 must return `{channels:[{x0,y0,x1,y1,progress}],tethers:[{x0,y0,x1,y1}],flares:[{x,y}],puppets:[{x,y,r}]}` — if Task 3 omitted `renderData`, implement here with that shape), `sciFiArt.note({kind,fleet:'gravetide',...})`.
- Produces: nothing downstream; presentation only, reads only, never mutates sim state.

- [ ] **Step 1: Write failing tests**: canvas-backend battle `start('gravetide','aegis')` for 30 s at 2× runs zero console errors, ends with finite invariants; `vf().__sciFi.state()` still byte-stable when presentation enabled vs disabled (capture digests equal after identical step counts with `setEffectsPresentation(true/false)`) — proves render-only reads; reduced-flash toggle mid-channel does not throw.
- [ ] **Step 2: Run → FAIL** (render styles/kinds missing).
- [ ] **Step 3: Implement** per Interfaces; keep particle budgets as-is (no new pools; reuse the conclave note kinds' draw routines with gravetide colors).
- [ ] **Step 4: Run → PASS. Commit** `feat(game): grave tide soulfire presentation and studio showcase` (plus `test:` if suite edits land separately).

### Task 7: Full-suite qualification, monolith, docs

**Files:**
- Modify: `Voidfront_Ancients_Ascendant.html`, `tools/build_manifest.json` (only via `python tools/build_monolith.py`)
- Modify: `CHANGELOG.md` (new dated section: "2026-10-27 — Grave Tide necromancer faction" summarizing: sixth sci-fi fleet, 8 authored hulls, 4 signature mounts, puppet/soulsurge/tether/bell contracts, save rules)
- Create: `docs/GRAVE_TIDE.md` (faction sidebar mirroring `docs/MILITIA_SQUADRON.md` structure: identity paragraph, roster table with one-line lore per hull, the four mounts, tactical notes: kill casters early, don't leave wrecks near bells)
- Modify: any doc that states faction/ship counts as living truth — `grep -rn "25 factions|218" docs` and update `docs/BASELINE_INVENTORY.md` / `docs/VOIDFRONT_MASTER_PLAN.md` counts to 26 factions / 226 ships **only where they are inventory, not history** (changelog lines stay historical).
- Test: the suites themselves.

- [ ] **Step 1: Run qualification**: `node tools/regress_grave_tide.mjs`, `node tools/regress_new_factions.mjs`, `node tools/regress_armaments.mjs`, then `npm --prefix tools run test:core` and `npm --prefix tools run test:compatibility` (the suite names also appear in `docs/evidence/vf068/receipt.json`). Expected: all green, zero new failures; frozen digests untouched.
- [ ] **Step 2: Human-proof run**: launch `Voidfront.cmd` equivalent (open `modular/index.html` via the usual local path), start Grave Tide vs Xenohive, watch a puppet rise with your own eyes; take one screenshot into `docs/images/` named `grave_tide_puppet.png` and reference it in `docs/GRAVE_TIDE.md`.
- [ ] **Step 3: Rebuild monolith** `python tools/build_monolith.py`; verify it reports the new module hash and writes the manifest; run `node tools/regress_grave_tide.mjs` once against the monolith path if the harness supports `VF_APP_PATH` pointed at the built file (it does — line 12).
- [ ] **Step 4: Docs + changelog** per Files; commit `build: regenerate monolith for grave tide faction` then `docs: grave tide sidebar, changelog and inventory counts`.

---

**Out of this plan (owner later):** balance pass on real hardware, `22b-faction-recipes.js` regeneration if the shipyard library is found not to auto-discover presets (Task 1 step 4 will already reveal this — if the presets do not list in the shipyard library modal, add a Task 4a: regenerate the library entries per the file's header comment "Generated from live Components.preset() output").
