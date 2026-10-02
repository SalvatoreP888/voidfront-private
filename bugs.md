# Voidfront — Ancients Ascendant · Bug List

Static analysis plus live browser verification of the shipped source (headless
Chromium + WebGPU over a local HTTP server: control sweep, faction matrix, long-run
invariant series, renderer/compute failover). Findings are grounded in specific lines;
each is tagged **confirmed** (reproduced in the running game or the code clearly does X)
or **suspected** (plausible but not fully exercised). Severity estimates assume the
game otherwise plays: most of these are edge cases or perf, not game-stoppers.

## Legend

- **Severity**: critical / high / medium / low / info
- **Confidence**: confirmed | suspected
- Location format: `file:line`

---

## Summary

| # | File | Line | Severity | Confidence | Title |
|---|------|------|----------|-----------|-------|
| 1 | modular/js/03-main.js | 3466 | medium | confirmed | `triadFrontFor` fallback front is swapped to the opponent's home |
| 2 | modular/js/01-compute.js | 126 | low | confirmed | `status()` reads `device.limits` outside try/catch — throws after device loss |
| 3 | modular/js/01-compute.js | 66 | info | confirmed | one WebGPU compute pass opened per dispatch (~21/fixed step) |
| 4 | modular/js/03-main.js | 947 | low | suspected | site-capture log hardcodes "the hive" for every enemy faction |
| 5 | modular/js/03-main.js | 3976 | info | confirmed | biter `pickBiterTarget` registers a claim even when the hatch fails |
| 6 | modular/js/03-main.js | 4162 | **high** | confirmed | `#droneTrial` throws on Ancients enemies after already destroying the sector |
| 7 | modular/js/03-main.js | 1727 | medium | confirmed | `drainGameActions` mislabels any deferred-handler exception as a compute error |
| 8 | modular/js/03-main.js | 3344 | low | confirmed | `interstellar.arrivalsWaiting` is a monotonic counter, never decremented |
| 9 | modular/js/03-main.js | 1954 | **high** | confirmed | flagship nuclear strikes never run when the WebGPU compute backend is active |
| 10 | modular/js/03-main.js | 1353 | **high** | confirmed | Starfleet Concord shield surge never runs on the WebGPU compute backend |
| 11 | modular/js/03-main.js | 2358 | low | confirmed | `spear` hull is excluded from escalation arsenals (`ESC_SIZE` has no entry) |
| 12 | modular/js/03-main.js | 1111 | info | confirmed | `fedSwarm` hangar tuning is unreachable dead branch (guarded out two tokens earlier) |
| 13 | modular/js/03-main.js | 4132 | low | suspected | `loadBiterTrial` / `fractureLab` deref `spawn()` results unguarded, unlike the other four trial loaders |
| 14 | modular/js/03-main.js | 678 | info | confirmed | dead code: 5 functions + the legacy central-battery globals they alone wrote |
| 15 | Voidfront_Ancients_Ascendant.html | 1 | medium | confirmed | stale self-contained build ships next to the modular app and is missing three factions and nukes |
| 16 | modular/js/03-main.js | 2865 | info | confirmed | `cleanup()` leaks the capture-phase god-mode `keydown` handler; `uiAbort` covers only one listener |
| 17 | modular/js/01-compute.js | 10 | medium | confirmed | WGSL `steer` drops the Imperium fighter capital-avoidance factor the CPU reference applies |
| 18 | modular/js/01-compute.js | 10 | low | confirmed | GPU flock cohesion ignores the star-system boundary the CPU reference enforces |
| 19 | modular/js/01-compute.js | 72 | low | confirmed | compute runs 6 contact passes per fixed step where `separateShips()` runs 3 |
| 20 | modular/js/01-compute.js | 82 | medium | confirmed | fixed step clears a 250 210-cell grid 7× and blocks on a full readback, so Auto keeps the CPU path |
| 21 | modular/js/03-main.js | 4130 | low | confirmed | trial loaders switch `biterOptions.enabled` / `fighterBalance.drones` on and nothing switches them back |
| 22 | modular/js/03-main.js | 208 | low | confirmed | base `Grid` never releases visited buckets — the prune exists only in `BiterSpatialGrid` |
| 23 | modular/js/03-main.js | 1017 | info | confirmed | 48 broadphase queries allocate a throwaway result array per call, defeating the file's own scratch buffers |
| 24 | modular/js/03-main.js | 829 | info | confirmed | `#reset`'s lab-mode option restore is overwritten by `reset()` 296 lines later — provably dead branch |
| 25 | modular/js/03-main.js | 3055 | medium | confirmed | `CREW_COMPLEMENTS` has no `spear` entry for any attacker table — Spear crews are booked as 0 souls |
| 26 | modular/index.html | 14 | low | confirmed | Deployment dropdown shows a literal `\u00b7` escape in the Spear option label |
| 27 | modular/js/03-main.js | 2216 | low | confirmed | A declared incoming nuclear detonation silently cancels if the launching flagship dies or retreats during the 3 s telegraph |

---

## Details

### 1 — `triadFrontFor` fallback front is swapped to the opponent's home — medium / confirmed
**File:** `modular/js/03-main.js:3466`
```js
function triadFrontFor(team){
  ...
  return best||sites[team?0:16];
}
```
`SYSTEM_SITE_SPEC` documents the two home sites as **id 0 = GAIA SHIELD** (human, `home:0`)
and **id 16 = HIVE SPIRE** (attacker, `home:1`) (lines 3317 / 3325). The fallback ternary
`team ? 0 : 16` resolves the opposite way:

- `team === 0` (humans) → `sites[16]` = HIVE SPIRE — the **enemy** home.
- `team === 1` (attacker) → `sites[0]` = GAIA SHIELD — the **human** home.

It should read `sites[team ? 16 : 0]` so each side falls back to its own home stronghold.
Only reached when a team owns no site that is also linked into the network (late-game
collapse), but once triggered every freshly spawned wave / retreating fleet is steered to
the opponent's home as "the front" (`campaignProduction` lines 970/985, `triadCommanders`
line 3491). No crash — just semantically wrong AI in that regime.

### 2 — `status()` reads `device.limits` outside try/catch — low / confirmed
**File:** `modular/js/01-compute.js:126`
```js
status(){
  let info={};
  try{ const i=this.adapter.info; ... }catch{}
  return { ..., limits:{ maxStorageBufferBindingSize:this.device.limits.maxStorageBufferBindingSize,
                         maxBufferSize:this.device.limits.maxBufferSize } };
}
```
The `adapter.info` read is guarded, but the returned `limits` object dereferences
`this.device.limits` **outside** the try/catch. If the device has been lost or disposed
(`dispose()` calls `this.device.destroy()`), that access can throw. This is reachable:
`root.__compute.status()` (03-main.js:4675) calls `simulation.engine?.status?.()`, and the
device-lost path disposes the engine. A diagnostics/status read should never throw on a dead
device — wrap the `limits` access in its own try/catch or guard with `this.device?.limits`.

### 3 — one WebGPU compute pass opened per dispatch — info / confirmed
**File:** `modular/js/01-compute.js:66`
```js
dispatch(encoder,pipeline,binding,groups){
  const pass=encoder.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0,binding);
  pass.dispatchWorkgroups(groups);
  pass.end();
}
```
Every `dispatch()` opens and closes its own compute pass. Inside `motion()` (lines 81–83)
that means, per fixed step with the default `collisionPasses=6`:
`rebuild()`(clear_grid + build_grid) + integrate + 6×(`rebuild()` + collide) ≈ **21 passes/step**.
There is no correctness reason to split these — they could share a single pass (and one
command encoder submit). Pure perf; worth a follow-up but not urgent.

### 4 — site-capture log hardcodes "the hive" for all enemy factions — low / suspected
**File:** `modular/js/03-main.js:947`
```js
if(old!==n.owner){ ...
  log(n.name+(n.owner<0?' · neutralized':' · '+(n.owner===0?'human control restored':
    'overrun by the hive')),n.owner);
```
The attacker-failure string is literally `'overrun by the hive'` regardless of which enemy
faction actually captured the site (machine, reavers, choir, crystal, pirates, ancients).
Should use `FACTIONS[n.owner]` / `faction(n.owner).name` for the correct faction label.
Cosmetic; flagged because it will read wrong as soon as non-hive factions are in play.

### 5 — biter `pickBiterTarget` registers a claim even when the hatch fails — info / confirmed
**File:** `modular/js/03-main.js` (lines 4046, 4051-4052, 3976)

`pickBiterTarget` increments the per-target claim counter at line 3976 (`if(best)biterClaims.set(best.id,(biterClaims.get(best.id)||0)+1);return best;`) **before** `hatchBiter` is attempted. In `updateBiterBroods`, the burst loop calls `pickBiterTarget(s)` (line 4051) then `hatchBiter(s,target)` (line 4052); if no clear spawn spot exists, `hatchBiter` returns null, the burst breaks (`b.emit=0;break;`) and **no biter ever spawns against that target** — yet the claim was already registered. So failed-hatch attempts still add targeting pressure to a target that received nothing.

Impact is small: `updateBiterBroods` clears `biterClaims` every tick (line 4041), so the skew never accumulates beyond one tick and there is no unbounded growth or crash. It can, however, make one target slightly less attractive to sibling broodships in the same tick. Fix later if biter pressure tuning feels off: only increment the claim after a successful `hatchBiter`, or decrement it on failure.

### 6 — `#droneTrial` throws on Ancients enemies after already destroying the sector — **high** / confirmed
**File:** `modular/js/03-main.js:4156-4166` (throw at `4162:62`)
```js
function loadDroneTrial(){ … fractureLab(); resetWingUpgrade();
  const host=spawnDroneTender(0,CX-820,CY,false),foe=spawn(1,'frigate',CX-20,CY-160,false),support=spawn(1,'frigate',CX+180,CY+260,false);
  for(const s of [host,foe,support]){s.order={kind:'hold',x:s.x,y:s.y}; … }
```
**Repro** (fresh load): set **Enemy faction = The Ancients · Relic Armada**, click
**Drone tender trial · replaces sector** (`#droneTrial`).
```
Uncaught TypeError: Cannot read properties of null (reading 'x')   js/03-main.js:4162:62
```
`spawn` (`:658`) returns `null` on its first guard — `if(isAncientSide(team)&&!ancientAllowed(type)){ancientStats.blockedSmallCraft++;return null;}`
— the Ancients field capital ships only, so both enemy frigates come back `null` and the
`[host,foe,support]` loop dereferences them.

Damage is already done before the throw, so the sector is destroyed and the UI is stranded:
`statics 492 → 0`, `rocks 440 → 0`, `ships → 1`, `groups 0`, `pending 0`, `mode:'cut'`,
HUD `HULL CUTTER`, `#controlText` = `DRONE TENDER TRIAL`, toast `Drag across either ship to
sever it…`, and the button stays `disabled:false`. Deferred (`simulation.inFlight`) the same
exception is re-labelled as a compute error (see #7) instead of reaching the console.

`loadBiterTrial` has exactly the guard this function is missing — the enablement at `:4120`
(`$('biterTrial').disabled=!enabled`) plus the `isAncientSide(1)` check at `:4127`.
`loadDroneTrial` has neither. Measured matrix after `#reset`, one faction per sample:
xenohive / machine / reavers / choir / crystal / pirates → `ships 11`, `groups 1`, clean;
**ancients → `ships 1`, `groups 0`, crash.** Human-side options contain no ancient faction,
so only team 1 can trigger it (the tender itself is a team-0 carrier and always spawns).
Re-measured 2026-10-02 (WebGPU compute): the trigger is the **enemy** faction, not the human one — it
reproduces for all six human factions (`aegis / martian / helios / nomad / federation / imperium` ×
`#droneTrial`, 6/6 crashed) once `#enemyFaction` = Ancients, and it repeats: `reset()` does not restore
`factionChoice`, so after an `#ancientAwaken` / `#ancientEncounter` every later drone-trial click throws
again. Post-crash state was `ships 1 · statics 0 · rocks 0 · mode 'cut'`, and `#controlText` reads
**`FRACTURE LAB`** (set by `fractureLab` at `:654`, never overwritten because the throw happens at
`:4162`), not the trial label. One `#reset` click fully recovers: `ships 1→115`, `statics 0→492`,
`rocks 0→440`, `mode 'observe'`, `paused false`, `#controlText` `GAIA SHIELD / HUMAN`, and 120 further
compute steps run clean — so the blast radius is the current sector plus a stranded HUD, not permanent
corruption, and recovery is one button the toast text does point at.

### 7 — `drainGameActions` mislabels any deferred-handler exception as a compute error — medium / confirmed
**File:** `modular/js/03-main.js:1727`
```js
function drainGameActions(){if(simulation.inFlight||simulation.disposed)return;const actions=simulation.actions.splice(0);for(const fn of actions){try{fn();}catch(e){recordComputeError(String(e.message||e));}}}
```
Every game handler gated by `shouldDeferGameAction()` (`simulation.inFlight && !simulation.executing`,
`:1725`) — `setFaction`, `reset`, the trial loaders, `restoreShield`, … — runs later through this
loop. Any exception it throws is pushed into `simulation.errors` (capped 30) by `recordComputeError`
(`:1724`) and then presented by `simulationUI()` / `exportComputeDiagnostics()` (`:1969`) as a
GPU/simulation failure, never reaching the console. So an ordinary gameplay bug in the deferred
path gets re-branded as a WebGPU problem — exactly the wrong diagnosis, and it hides the stack.
Related: `disposeCompute` (`:1982`) does `simulation.actions.length=0`, silently discarding queued
actions on teardown.

### 8 — `interstellar.arrivalsWaiting` is a monotonic counter, never decremented — low / confirmed
**File:** `modular/js/03-main.js:3344`
Declared at `:3344`, reset only in `resetInterstellar()` (`:3367`), incremented only in the
cruise-retry branch (`:3431`, when `safeSystemArrival` returns `null`). It is never decremented —
neither on the retry that succeeds nor in the emerge branch (`:3436-3443`). Observed value `3`
persisting indefinitely with `transit:0` and `completed === started === 323`, so
`root.__triad.status().arrivalsWaiting` (`:4680`) reports historical contention events as live
waiters. Diagnostics only — the visible HUD uses the live count at `:3614`
(`ships.filter(s=>s.alive&&s.transit).length`).

Worth noting while in this code: the two retry branches set the wait differently — cruise adds
(`t.left+=.35`, `:3431`) while emerging overwrites (`t.left=.2`, `:3437`) — inconsistent, though
not provably wrong.

### 9 — Flagship nuclear strikes never run when the WebGPU compute backend is active — **high** / confirmed
**File:** `modular/js/03-main.js:1954` (missing call), definition at `:2216`, sole call site `:1158`

The nuclear-strike feature is driven by one function, and it is wired into only one of the two
simulation paths:

```js
// step()  — CPU reference path, line 1158
...updateHumanArsenals();updateFlagshipNukes();updateEscalationArsenals();updateAncients();updateRounds();...

// computeTick() — WebGPU compute path, line 1954
simulation.deferTopology=!!(applied&&engine.ready);updateHumanArsenals();updateEscalationArsenals();updateAncients();updateRounds();updateWrecks();
```

`updateFlagshipNukes` (`:2216`) is the *only* consumer of `NUKE` (`:2212` — cooldown 90 s, range
3600, radius 750, damage 1500, 3 s telegraph) and the only caller of `nukeBlast` (`:2213`),
`nearestNukeTarget` (`:2214`) and `nukeShotClear` (`:2215`). Repo-wide there are exactly two
occurrences of the identifier: its definition and the `step()` call. Nothing in
`computeTick()`, `endComputeTick()` (`:1881`) or `flushComputeTopology()` (`:1873`) runs it.

Live proof (same ship, same conditions, 120 fixed steps per path):

```
human flagship, nukeCd seeded to 5.000
  WebGPU compute (__compute.step(120)) -> nukeCd 5.000, nukeInbound null   # never advanced
  CPU reference  (step x120)           -> nukeCd 3.000                       # -2.0 == 120 * DT
```

Impact:
- With `#simulationSelect` = `webgpu` — and with the shipped default `auto`, which promotes to
  `webgpu` once the fleet passes the timing trial (`maybeReprobeGPU`, `:1908`) — human flagships
  never detect, telegraph or detonate a nuclear strike. `s.nukeCd` is not even initialised, since
  the lazy `if(s.nukeCd===undefined)s.nukeCd=20` lives inside the missing function. The feature is
  silently backend-dependent: switching to "Compatibility simulation" makes it work.
- Switching CPU → WebGPU **while a strike is in the air** strands state permanently: `s.nukeInbound`
  is only decremented inside `updateFlagshipNukes`, so the 3 s telegraph freezes, its detonation
  never happens, and the inbound marker is never cleared (`nukeBlast` + the `tick%30` flash are in
  the same unread code path).
- `exportComputeDiagnostics()` (`:1969`) advertises the host as owning "projectile/material event
  rules", so a report reviewer has no signal that an entire weapon system was skipped.

Fix direction: call `updateFlagshipNukes()` in `computeTick()` next to `updateHumanArsenals()`
(`:1954`), matching the `step()` ordering.


### 10 — Starfleet Concord shield surge never runs on the WebGPU compute backend — **high** / confirmed
**File:** `modular/js/03-main.js:1353` (surge clock `:1356`, regen factor `:1358`), resistance `:1367`, compute-side mirror `:1761`/`:1762`

`fedShieldMod` (`:3649`, enabled by default) is the Concord's signature: every 18 s a 6 s surge gives **2.5× shield regen** and, while it is up, shield damage is taken at **−35 %** (`FED_SHIELD_MOD`, `:3650`).

```js
// updateShield()  :1356  — the only place the surge is advanced
if(s.factionKey==='federation'&&fedShieldMod.enabled&&sim>=(s.fedModNext||0))
  {s.fedModUntil=sim+FED_SHIELD_MOD.duration;s.fedModNext=sim+FED_SHIELD_MOD.duration+FED_SHIELD_MOD.cooldown;}
//               :1358
const rate=(s.shieldRegen/4)*(focused==null?1:focused===i?2.2:.6)*power*(sim<(s.fedModUntil||0)?2.5:1);
```

`updateShield` is reached only through `moveShip` (`:1078`), i.e. only from `step()`. The compute path replaces it:
`prepareComputeRecord` (`:1767`) snapshots via `shieldSnapshot` (`:1761`), which carries
`{eligible,power,banks,regen,delay,focus}` — **no `fedModUntil`/`fedModNext`** — and
`applyReferenceShield` (`:1762-1766`) recomputes regen from `snap.regen/4*focus*snap.power` with no surge
factor. The GPU kernel writes bank energy straight back (`:1850`), so nothing else advances it either.

Consequence: `s.fedModUntil` stays `0` forever (initialised at `:1326`), therefore
`sim<(s.fedModUntil||0)` is permanently false and **both** halves die — the 2.5× regen *and* the −35 %
resistance at `:1367`, even though `absorbBank` itself is backend-independent.

Live proof (headless Chromium + WebGPU, `http://127.0.0.1:8731/`, human faction = Starfleet Concord,
one ship, identical seed `shield=0`, banks online, `fedModNext=0`, 240 fixed steps per path):

```
WebGPU compute (__compute.step(240))  fedModUntil 0      shield 885.5
CPU reference  (__test.step(240))     fedModUntil 10.017 shield 2213.7   # exactly 2.5x
```

And at matched sim time from a fresh `#reset` on the campaign (federation vs xenohive, 1 200 steps each,
combat statistics otherwise identical between backends):

```
webgpu: alive 300  shieldHits 0  fedMod ships  0 of 28
cpu:    alive 291  shieldHits 0  fedMod ships 25 of 28
```

This is the shipped default path: `simulation.preference='auto'` promotes to `webgpu` once the fleet
passes the timing trial (`maybeReprobeGPU`), and `#simulationSelect` = `webgpu` is offered explicitly.
Same class as #9 — a whole feature silently conditional on the backend — but on a faction-identity system,
so a Concord player on WebGPU gets a strictly weaker navy than the same player on "Compatibility
simulation".

Fix direction: advance the surge clock outside `updateShield` (a per-tick loop over `ships`, called from
both `step()` and `computeTick()`), or carry `fedModUntil` through `shieldSnapshot` and multiply the rate
in `applyReferenceShield` as well.

### 11 — `spear` hull is excluded from escalation arsenals — low / confirmed
**File:** `modular/js/03-main.js:2358` (table), `:2378` (guard), `:2380` (count map)
```js
const ESC_SIZE={frigate:.48,destroyer:.68,cruiser:1,battleship:1.32,carrier:.9,flagship:1.65,bastion:1.38};
function escalationLayout(s){const t=s.type,f=s.factionKey;if(!ESC_SIZE[t])return []; ...}
```
`ESC_SIZE` is the only escalation table with no `spear` key, so the guard at `:2378` returns an empty
layout for every Spear, and the team-0 mount-count map at `:2380`
(`{frigate:0,destroyer:1,cruiser:2,battleship:3,carrier:1,flagship:4,bastion:3}`) omits it too. Everywhere
else the Spear is a first-class capital hull: `DEF.spear`, `SHIELD_CLASS.spear` (`:1298`),
`TERRAN_LOADOUT.spear` (`:1989`), `IMPERIUM_LOADOUT.spear` (`:1998`), `FED_LOADOUT.spear` (`:2007`),
`TERRAN_DECKS.spear`, dedicated art (`:2922`), names in all six human profiles, and a `#shiptype`
deploy option.

Live census of one campaign (`team 0`, per type `{ships, withTerranArsenal, withEscalationArsenal}`):

```
cruiser    8 / 8 / 8      destroyer 11 / 11 / 11     battleship 1 / 1 / 1
carrier    3 / 3 / 3      frigate    3 / 3 / 0       flagship   1 / 1 / 1
spear      1 / 1 / 0     <-- terran arsenal yes, escalation battery never
```

`escalationRange`/`launchEscalation` scale with `ESC_SIZE[s.type]||1` (`:2444`, `:2536`), so the tables
disagree about whether the Spear exists at all: if a mount were ever granted it would silently be sized
as a cruiser. Fix: add `spear` to `ESC_SIZE` (and the `:2380` count map), or drop `spear` from the three
loadout tables if the exclusion is intentional.

Related, same line: the team-0 faction map at `:2380`
(`{aegis:'longbow',martian:'redline',helios:'sunforge',nomad:'needlefan',imperium:'macro'}[f]||'longbow'`)
has no `federation` entry, so Concord hulls fall back to Aegis longbow railguns. `ESC_GUNS`
(`:2320`-`:2357`) has no phaser mount, so today the fallback is the only option — but it means the
Concord's escalation identity is Aegis's, with nothing in the source marking that as a choice.

### 12 — `fedSwarm` hangar tuning is an unreachable dead branch — info / confirmed
**File:** `modular/js/03-main.js:1111` (identical block duplicated at `:1799` for the compute path)
```js
...&&!(s.team===0&&factionChoice[0]==='federation')&&!s.retreating){
  const hiveSwarm=...,fedSwarm=s.team===0&&factionChoice[0]==='federation';
  const launchDelay=(...)*(hiveSwarm?.85:fedSwarm?.95:1);
  const packet=s.type==='flagship'?(hiveSwarm?14:fedSwarm?11:impSwarm?12:10):...
```
The block's own guard already excludes exactly the condition `fedSwarm` tests, so `fedSwarm` is `false`
on every path that reaches it: the `×0.95` launch delay and the `11 / 7 / 9` wing packets can never apply.
Behaviourally harmless (the Concord is meant to field no strike craft — `:968`, `:985`, `:1135-1137` all
honour `profile.noFighters`), but it is duplicated in both simulation paths, so it reads as live tuning
and will drift. Either delete the `fedSwarm` terms or drop the outer guard, not neither.

### 13 — `loadBiterTrial` derefs `spawn()` results that the other trial loaders guard — low / suspected
**File:** `modular/js/03-main.js:4131-4132`, `:4135`; also `fractureLab` `:652-653`
```js
const host=spawnBiterBroodship(1,CX+820,CY,false),human=spawn(0,'frigate',...),support=spawn(0,'frigate',...);
for(const s of [host,human,support]){s.order={kind:'hold',x:s.x,y:s.y}; ...}   // no null check
...
host.brood.next=sim+.8;selected.add(host.id);                                  // second unguarded deref
```
`spawn()` returns `null` when `safePoint(x,y,d.r)` finds no clear spot (`:658`), and
`spawnBiterBroodship` returns `null` on its own guards (`:3958-3960`). Four of the six loaders in this
file already defend against exactly that — `:2297`, `:2298`, `:2613`, `:4594` all use
`for(const s of [...]) if(s){...}` — and the one that does not is the shipped crash in #6
(`loadDroneTrial`, `:4162`). `loadBiterTrial` and `fractureLab` are the remaining two.

Not reproduced: the trial wipes `ships/rocks/statics` first (`fractureLab`, `:650`), so a `safePoint`
failure needs an unusual overlap. But when it happens the damage profile is identical to #6 — the sector
is already destroyed and the exception lands in `simulation.errors` (see #7), stranding the UI. Cheapest
fix: apply the `if(s)` form used at `:4594`.

### 14 — Dead code: five functions and the legacy central-battery globals — info / confirmed
**File:** `modular/js/03-main.js:156`, `:678`, `:1064`, `:2703`, `:3369`

Reference-counted over the whole file (a single occurrence = the definition itself, no call sites):

| function | line |
|---|---|
| `weaponSpec` | 156 |
| `controlPoint` | 678 |
| `legacyFighterAttackGoal` | 1064 |
| `priorGuidedMissiles` | 2703 |
| `systemApproach` | 3369 |

`controlPoint` is the interesting one. It is the only writer of `fortTimer`, `fortAngle` and
`fortRecoil` (declared `:175`, zeroed `:1127`), and no draw or logic path outside that dead function
reads them at all — they exist purely as reset bookkeeping for a battery that is no longer simulated.
`fortFired` by contrast stayed live: the site-battery loop in `captureSites` increments it (`:955`),
which is exactly what the legacy global was for once the battery became a regular site.

One dead clause survives in the same family, `updateRounds` `:1550`:
`if(a.station&&a.id===p.siteSource||a.core&&p.source===0)continue;`. The first half is live — site rounds
carry `siteSource:n.id` (`:955`) — but `p.source===0` can never hold: ship ids start at 1 (`id=1` at
`:1127`, `spawn` does `id++`), site rounds use `source:-100-n.id`, wrecks use `source:s.id`, and ram
drones `source:-2000000-n`. The literal `0` was the old central-battery `source:0` inside the dead
`controlPoint` (`:680`). Harmless today, but it means the "own projectile ignores its emitter" rule has
an unenforced branch: if any future emitter ever uses id `0`, its shells will start colliding with every
`core` static.

### 15 — Stale self-contained build ships alongside the modular app — medium / confirmed
**Files:** `Voidfront_Ancients_Ascendant.html` (5 201 lines), `Voidfront_Ancients_Ascendant.bak.html`
(5 045 lines), `Voidfront.cmd`

`Voidfront.cmd` launches `modular/launcher.py`, which serves `modular/` — that is the real product. But
the folder also contains a fully self-contained older copy of the game whose name *is* the product name,
so double-clicking it (no launcher, no server) yields a different game. Occurrence counts, `modular/js`
vs monolith vs `.bak`:

| identifier | modular | monolith | .bak |
|---|---|---|---|
| `updateFlagshipNukes` / `nukeBlast` / `nukeCd` | 2 / 2 / 5 | 0 / 0 / 0 | 0 / 0 / 0 |
| `federation` | 27 | 0 | 0 |
| `imperium` | 35 | 0 | 0 |
| `noFighters` | 6 | 0 | 0 |
| `FED_LOADOUT` / `IMPERIUM_LOADOUT` | 2 / 2 | 0 / 0 | 0 / 0 |
| `dronetender` | 5 | 6 | 0 |

So the monolith predates the Gilded Covenant, Starfleet Concord, Pirate Freebooters, flagship nuclear
strikes and (in `.bak`) the Drone Tender — roughly the 403-line whitespace-insensitive drift measured
against `03-main.js`. Two consequences: a user who opens the `.html` plays an older, unpatched build, and
every future fix has to be applied twice or silently diverges further. Fix: delete both HTML copies or
generate them from `modular/` at release.


### 16 — `cleanup()` leaks the god-mode capture-phase `keydown` handler — info / confirmed
**File:** `modular/js/03-main.js:2865` (registration), `:849` (teardown), `:3161`/`:3281` (`uiAbort`)

```js
// :2865  — document-level, capture phase, no signal
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mode==='god')
  {e.preventDefault();e.stopImmediatePropagation();$('godCancel').click();}},{capture:true});
```

`cleanup()` (`:849`, reached when `!root.isConnected` in `frame`, `:851`) removes
`window` `keydown`/`keyup`/`blur` and `document` `fullscreenchange`/`visibilitychange`, and calls
`uiAbort.abort()` — but only **one** listener was ever registered with `uiAbort.signal`
(`:3281`, the interior-dialog focus trap). Of the 31 `addEventListener` calls in the file, 26 are on
nodes inside `#vf` and die with the detached subtree; this one is on `document` and is never removed, and
neither its signal nor a matching `removeEventListener` exists (5 removals total in the file).

Consequences after the widget is unmounted: the handler keeps running for the life of the page, and if
`mode` was `'god'` at teardown every subsequent Escape calls `$('godCancel').click()` on a detached
button, re-entering game code after `disposeCompute()` / `disposeGraphics()`. Secondary (only if the
interior dialog can be open while `mode==='god'`): both handlers are capture-phase on `document` and
`:2865` registers first, so its `stopImmediatePropagation()` wins and the dialog's own Escape-to-close
contract at `:3281` never runs.

Fix: pass `signal:uiAbort.signal` at `:2865` (the mechanism is already there), and consider routing the
`:831` window/document listeners through the same controller instead of five manual removals.

### 17 — WGSL `steer` drops the Imperium fighter capital-avoidance factor — medium / confirmed
**Files:** `modular/js/03-main.js:1054` (reference), `modular/js/01-compute.js:10` (`MOTION`, `steer()`), `:15` (`F`)

Reference separation term for a fighting fighter inside an enemy capital's shell:

```js
// 03-main.js:1054
if(fighter&&s.battle&&o.team!==s.team&&o.r>=20&&d2<(o.r+170)**2){const od=Math.sqrt(d2)||1,
  f=(1-Math.min(1,(od-o.r)/170))*.55*(s.factionKey==='imperium'?.35:1);sepX+=ox/od*f;sepY+=oy/od*f;}
```

```wgsl
// 01-compute.js:10 — MOTION / steer(), the same branch
if(fighter&&battle&&o.v[19]!=s.v[19]&&o.v[4]>=20.0&&d2<(o.v[4]+170.0)*(o.v[4]+170.0)){
 let od=max(1.0,sqrt(d2));sep+=diff/od*((1.0-min(1.0,(od-o.v[4])/170.0))*0.55);
}
```

The `?.35` is gone, and it cannot be recovered downstream: `F` (`01-compute.js:15`) has no faction index and
`packComputeRecords` (`03-main.js:1820-1837`) writes no faction-derived scalar. The faction rules that *do*
reach the GPU are goal-shaping only — attack-pass distance (`:1782`) and standoff (`:1785`) are evaluated
host-side and packed as a goal point — so no other term can stand in for a steering coefficient.

Measured live: paused default campaign, one human fighter and one parked, disarmed enemy battleship
(r = 132), fighter placed at r+120 = 252 px, i.e. inside the `(r+170)` band, identical initial state,
12 fixed steps per cell:

| fighter faction | backend | vx | vy | \|v\| |
|---|---|---|---|---|
| aegis | cpu | −42.60 | −9.03 | 43.55 |
| aegis | webgpu | −42.60 | −9.03 | 43.55 |
| imperium | cpu | −55.80 | −15.85 | 58.00 |
| imperium | webgpu | −52.51 | −14.59 | 54.50 |

Aegis matches to every decimal, so this is not float drift through the pack/readback path. Imperium diverges
by 6.0 % in speed and 5.9 % in vx, in exactly the predicted direction: the shader applies the full `0.55`
where the reference applies `0.1925`, pushing the ship out of the capital's shell 2.86× harder. Confirmed
over a longer horizon (six fighters on a 252 px ring, 180 steps): mean standoff 279 px / min 208 px on CPU
vs 282 px / 221 px on WebGPU.

Why it matters: that coefficient *is* the Gilded Covenant fighter doctrine — it lets their fighters screen
inside the swarm around a capital while every other faction circles it. On the compute backend Imperium
fighters behave like Aegis ones. Same defect class as #9 and #10 (faction rule implemented once, in the
reference path only), different subsystem.

Fix: pack a steering-bias scalar (e.g. `F.SEPBIAS`) as `s.factionKey==='imperium'?.35:1` and multiply it
into that `sep` term, so future faction steering rules live in one place instead of two languages.

### 18 — GPU flock cohesion ignores the star-system boundary — low / confirmed
**Files:** `modular/js/03-main.js:1055` (reference), `modular/js/01-compute.js:10` (`MOTION`, `steer()`)

```js
// 03-main.js:1055
if(small&&o.group&&grp&&o.group===grp&&systemOf(o)===sysS&&d2<240*240&&n<20){cohX+=o.px;...}
```

```wgsl
if(small&&s.v[24]>0.0&&s.v[24]==o.v[24]&&d2<57600.0&&n<20u){coh+=vec2<f32>(o.v[40],o.v[41]);avg+=vec2<f32>(o.v[42],o.v[43]);n++;}
```

`57600 = 240²`, `v[24]` is `s.group?.id`, the neighbour source is the linked-cell `heads`/`next` list built
over the *whole* 72 000 × 42 000 world at `cell=220`, and only `systemOf(o)===sysS` is missing. Group ids
survive a jump (`updateGroups` keys on the fleet, not the system), so a small hull within 240 px of a system
boundary steers toward group-mates that already emerged on the far side — and `enforceSystemBoundaries`
(`:3378`) then cancels the outward velocity component, a correction the reference never asks for. Transiting
hulls are handled correctly (`LIVE` is packed as `s.alive&&!s.transit`, `:1828`), so this is limited to ships
that have already arrived; that is why it is low rather than medium.

Fix: pack `systemId` (biters already carry it, e.g. `:3766`, `:3988`) and compare it in that predicate, or
seed the GPU grid per system.

### 19 — Six contact passes per fixed step on GPU, three in the reference — low / confirmed
**Files:** `modular/js/01-compute.js:72`, `modular/js/03-main.js:1154`, call sites `:1924` and `:1944`

```js
// 03-main.js:1154 — the authoritative solver
function separateShips(){...;let contacts=0;for(let pass=0;pass<3;pass++){contacts=0;sg.build(ships);...
// 01-compute.js:72 — the GPU solver
async motion(data,obstacles,{time=0,width=72000,height=42000,maxRadius=248,collisionPasses=6}={}){
```

Neither call site passes the option (`03-main.js:1924` in `maybeReprobeGPU`, `:1944` in `computeTick`), so
every fixed step iterates the hull-contact solver 6 times where the reference iterates it 3. Each extra pass
also costs a full grid rebuild plus two dispatches (see #20). Behaviourally, a crowded pile converges to a
looser and differently-shaped formation on GPU, and it is the *same* solver whose output
`__test.invariants().visualOverlapPairs` grades — so the two backends are held to different overlap
standards while both claim the fixed-step contract stated in the `01-compute.js` header comment.

Fix: export one constant from `VoidfrontCompute` used by both `separateShips()` and `motion()`, or pass
`collisionPasses:3` at the call sites.

### 20 — Fixed step clears a 250 210-cell grid 7× and blocks on a full readback — medium / confirmed
**File:** `modular/js/01-compute.js:72-91` (`motion`), `:67-71` (`read`)

Live page, auto policy, default campaign after `#reset` — 337 actors, 440 asteroids, 503 voxel volumes, all
nine compute self-tests passing:

| metric | value |
|---|---|
| `__compute.status().stats.lastTickMs` (GPU tick) | 4.10 ms |
| `__compute.status().stats.cpuTickMs` (reference tick) | 1.72 ms |
| `…device.metrics.readbackMs` | 2.90 ms — 71 % of the GPU tick |
| `…device.metrics.dispatchMs` | 2.90 ms |
| `…device.metrics.bufferMiB` | 1.39 MiB |

Two structural causes, both visible in the source:

```js
const cell=220,gw=Math.ceil(width/cell),gh=Math.ceil(height/cell),cells=gw*gh;      // :77, called with width:W=144 000, height:H=84 000 → 655 × 382 = 250 210
const rebuild=()=>{ …clear_grid over every cell…; …build_grid… };                    // :81
rebuild();dispatch(integrate);                                                       // :82
for(let k=0;k<collisionPasses;k++){rebuild();dispatch(collide);}                      // :83 → 6 more rebuilds
enc.copyBufferToBuffer(…);submit(…);const out=await this.read(this.readback,bytes);   // :84
```

- `clear_grid` (`MOTION`) resets **all 250 210** atomics — `ceil(250210/128)=1 955` workgroups — although at
  most `n` = 337 buckets can be occupied, and it runs **7 times per fixed step** (once before `integrate`,
  once before each of the 6 `collide` passes): ≈ 1.75 M atomic stores per tick to erase an array that was
  0.13 % touched. The oversized heads buffer shows up in the memory metric too — `nextPow(cells*4)` = 1 MiB of
  the reported 1.39 MiB (`ensureMotion`, `:55`), i.e. three quarters of the engine's VRAM is grid bookkeeping.
  The clear-only-live pattern already exists in this codebase on the JS side
  (`BiterSpatialGrid.build`, `03-main.js:3924`); the shader form is a per-cell generation stamp or a compact
  touched-cell list.
- `:84` awaits `mapAsync` for the entire agent array (337 × 96 × 4 = 129 KB) *every* tick, so the host
  cannot queue the next step while the GPU runs and the GPU idles while results are applied. `readbackMs`
  alone is 1.7× the whole reference tick. #3 already covers the pass-object overhead of the same 21
  dispatches; this entry is the clearing volume and the serialisation.

Consequence: `finishAutoTrial` (`03-main.js:1894-1905`) does its job and rejects the device —
`keep = gpu <= Math.max(cpu*1.2, cpu+.5)` → `4.10 > 2.22` — so a stock game on this machine plays on the JS
reference and reports *"Device tests passed, but the reference simulation was faster at 337 actors"*. The
headline engine stays unused, and `maybeReprobeGPU` only re-times once the fleet reaches
`Math.max(750, actors*1.5)` (`:1913`), a size the campaign rarely hits, so CPU is effectively locked in for
the session. Fix: the two items above, plus keep two steps in flight (dispatch step N+1 before awaiting N)
or read back every second tick and interpolate.

### 21 — Trial loaders turn simulation options on and nothing turns them back off — low / confirmed
**Files:** `modular/js/03-main.js:4130` (`loadBiterTrial`), `:4160` (`loadDroneTrial`), `:1318` (`resetCombat`)

```js
// :4130
biterTrial=true;humanTrial=true;combatRange=true;…;biterOptions.enabled=true;$('biterEnabled').checked=true;
// :4160
droneTrial=true;humanTrial=true;combatRange=true;…;fighterBalance.drones=true;$('ramDronesEnabled').checked=true;
```

`resetCombat()` is the shared teardown for every trial and lab mode:

```js
function resetCombat(){resetAncients();resetBiters();resetLedger();resetOriginRules();resetTerranCombat();resetEscalation();droneTrial=false;damageBatch.clear();hitEffects=[];combatRange=false;rangeTarget=rangeShooter=null;rangeTimer=0;for(const k of Object.keys(combatStats))combatStats[k]=0;}
```

It clears the trial *entities* — `resetBiters()` (`:3948`) empties `biters`, both biter grids, the claim map
and `biterStats` — but restores neither flag. `writePrefs` (`:4607`) persists only `options`, `graphics` and
`simulation`, so nothing is restored later either: after a single click on the Biter trial the campaign keeps
seeding broodships and biting larvae for the rest of the session (`:1142` spawns one whenever
`biterOptions.enabled && factionChoice[1]==='xenohive'`), and after the Ram-drone trial every eligible hull
builds drones, in a campaign the player started with both options off. The checkboxes do mirror the state, so
this is a silently lost setting rather than a hidden-UI mismatch — but both flags change difficulty.

Fix: snapshot the two flags when a trial starts and restore them in `resetCombat()`, or derive them from the
active trial so there is no shadow state.

### 22 — Base `Grid` never releases visited buckets; only the biter subclass prunes — low / confirmed
**File:** `modular/js/03-main.js:208` (`Grid`), `:3911`/`:3924` (`BiterSpatialGrid`)

```js
class Grid{constructor(cell){this.cell=cell;this.cells=new Map();this.active=[];}
 key(x,y){return y*16384+x;}
 build(items){for(const a of this.active)a.length=0;this.active.length=0; …
   let bucket=this.cells.get(k);if(!bucket){bucket=[];this.cells.set(k,bucket);} …}
```

`build` empties the buckets it used and forgets them, but the `Map` entry lives forever, so `cells` grows
monotonically with the number of *distinct* cells its contents have ever occupied. The subclass exists
specifically because of this — `BiterSpatialGrid.build`, `:3924`, with the comment *"Release abandoned buckets
from old systems. Live entities stay untouched."*:

```js
if(this.cells.size>Math.max(256,this.active.length*4)){const live=new Map();…;this.cells=live;}
```

Against the full 144 000 × 84 000 world (`W`,`H` at `:66`), the four `Grid` instances rebuilt on the hot path
have no prune: `sg` (cell 220 → 655 × 382 = 250 210 possible keys, `:217`), `fighterCollisions` (cell 64 →
2 250 × 1 313 = 2 954 250 keys, `:895`), `ramDroneGrid` (cell 160 → 900 × 525 = 472 500 keys, `:3655`) and
`debrisGrid` (cell 240 → 210 000 keys, `:238`). Fighters chase retreating fleets across system after system
and `separateShips()` rebuilds `sg` plus `fighterCollisions` three times per tick (`:1154`), so a long
campaign leaves tens of thousands of dead `[]` + `Map` entries (~100 B each) that are never reclaimed;
`resetBiters()` (`:3948`) calls `build([])`, which by design does not prune either. The ceiling is
world/cell², not actor count — for `fighterCollisions` that is ~3 M entries, i.e. hundreds of megabytes,
where a typical session reaches a few megabytes and the biter grids stay flat because they prune.

Fix: lift the prune from `BiterSpatialGrid` into `Grid.build` (the subclass then needs only its row index).

### 23 — 48 broadphase queries allocate a throwaway result array per call — info / confirmed
**File:** `modular/js/03-main.js` — 48 calls on 46 lines, e.g. `:996`, `:1017`, `:1147`, `:1495`, `:2134`,
`:2486`, `:2679`, `:4391`

`Grid.near` and `StaticGrid.near` both take an `out` buffer (`:208`, `:214`) and the file maintains reusable
ones deliberately — `scratch`/`scratch2` (`:217`), `strategicScratch` (`:896`), `biterNear`,
`biterGridItems`, `biterTargetScratch`, `biterShipScratch`, `biterRockScratch` (`:3936`),
`biterSeparationNear` (`:3939`) — yet 48 query sites pass a fresh `[]` literal. The hot ones are in the
fixed-step path: `obstacleGoal` allocates inside its two-side candidate loop (`:1017`) *and* again through
`staticHit` (`:1147`), `aiGoal` allocates on every target scan (`:996`), and every round, debris, beam and
escalation line-of-sight query allocates one (`:1495`, `:2134`, `:2486`, `:2679`, `:4391`). With ~300 actors
re-steering every 3rd–6th tick at 60 Hz that is on the order of 10³ short-lived arrays per second in a title
that otherwise does no per-tick allocation (0 `Math.random()`, pre-sized buffers, reused buckets).

The literals are not pure carelessness: `scratch` cannot be shared by nested queries today — `:1017`
(`obstacleGoal`) and `:1047` (`steeringVelocity`) are on the same call chain — so reusing it there would
corrupt the outer result. Fix: add one dedicated buffer for static queries (`staticScratch`) plus one for LOS
queries, and note the non-nesting rule next to `scratch` so the next reuse does not have to allocate.

### 24 — `#reset`'s lab-mode option restore is immediately overwritten — info / confirmed
**Files:** `modular/js/03-main.js:829` (`#reset` handler), `:1125` (`reset()`'s lab restore)

```js
// :829
$('reset').onclick=()=>{if(labMode){options.production=options.reinforce=true;
  $('production').checked=$('reinforce').checked=true;}reset();notice('Sector reset. …');};
```

`reset()` calls `resetCombat()` at `:1124` and then:

```js
// :1125
if(labMode&&labOptions){Object.assign(options,labOptions);labOptions=null;
  for(const k of ['production','reinforce','director'])$(k).checked=options[k]; …}
```

Every code path that sets `labMode=true` also sets `labOptions` first — `fractureLab()` (`:650`) and all
seven trial launchers (`:1694`, `:2292`, `:2610`, `:2845`, `:4128`, `:4158`, `:4590`) do
`const saved={...options};fractureLab();labOptions=saved;` — so inside the handler the guard at `:1125` is
always true and `Object.assign(options,labOptions)` replaces exactly the two fields `:829` just wrote, plus
their checkboxes, in the same synchronous click. The branch is provably inert: it cannot reach `writePrefs`
(`savePrefs` is debounced 300 ms and nothing calls it here), cannot be observed (the checkbox is re-set
before the browser repaints) and cannot affect the new campaign.

The intent is legible — leave a trial and hand back a *live* campaign with production and reinforcement on —
and that intent is silently dropped: clicking Reset inside a trial returns you to the pre-trial option state,
which for a player who entered the trial from a production-off campaign is a sector that builds nothing.
Same family as #21 (trial mode mutating shared option state without a defined restore).

Fix: either delete the branch, or apply it *after* the restore — e.g. drop the `:829` writes and have
`reset()` re-enable `production`/`reinforce` instead of `Object.assign`-ing the snapshot when the caller asks
for a live campaign.

---

### 25 — `CREW_COMPLEMENTS` has no `spear` entry for any attacker table — medium / confirmed
**File:** `modular/js/03-main.js:3055`
```js
const CREW_COMPLEMENTS={
 human:{fighter:2,bomber:3,frigate:48,destroyer:160,cruiser:420,battleship:1200,carrier:1800,flagship:4200,bastion:5600,spear:650},
 xenohive:{fighter:1,bomber:3,frigate:80,...,flagship:9000,bastion:7200},
 machine:{...}, reavers:{...}, choir:{...}, crystal:{...}, pirates:{...}
};
```
`registerCrew` (`:3068-3069`) does `const n=table[s.type]||0`. The `spear` hull was added to `DEF`,
`FLEET_CLASSES`, `SHIELD_CLASS`, `FORCE`, `TERRAN_DECKS`/`TERRAN_LOADOUT`/`IMPERIUM_LOADOUT`, the
`human` crew table and the deployment dropdown (`index.html:14`) — but no attacker table carries a
`spear` key, and a spear is spawnable for team 1 (`deployAt` only gates biterbroodship/dronetender/
ramdrone/federation-fighters by team). Consequence: if the Spear ever serves the attacking side, every
destroyed Spear contributes **0 souls** and 1 ship to the casualty ledger — silently under-counting,
against this file's own ledger rule ("Once per destroyed ship: crew complement is credited"). The
Starfleet Concord names `spear:'Trident spear'` in `FACTION_LIBRARY` (`:76`), and human spears are
fine; only the attacker tables are missing the row. Same shape as known #11 (`ESC_SIZE` never
learned `spear`) — the Spear rollout skipped the ledger/arsenal tables.
Fix: add `spear:` to every attacker table (or route through a default with an explicit value).

---

### 26 — Deployment dropdown shows a literal `\u00b7` escape in the Spear option label — low / confirmed
**File:** `modular/index.html:14`
```html
<option value="spear">Spear railgun \u00b7 long-range</option>
```
Every other separator in the file is a real character or a numeric entity (`·`, `&amp;`); this one is a
JavaScript-style `\uXXXX` escape pasted into HTML, where it has no meaning. The dropdown literally
renders `Spear railgun \u00b7 long-range` to the player. Cosmetic, but the only mojibake-level label in
the entire UI.
Fix: replace `\u00b7` with `·` (or `&middot;`).

---

### 27 — A telegraphed nuclear detonation silently cancels if the launching flagship dies or retreats during the 3 s warning — low / confirmed
**File:** `modular/js/03-main.js:2216`
```js
function updateFlagshipNukes(){for(const s of ships){if(!s.alive||s.team!==0||...||s.retreating)continue;
 if(s.nukeInbound){const n=s.nukeInbound;n.t-=DT;...if(n.t<=0){...nukeBlast(n.x,n.y,s.team);}continue;}}
```
The "incoming" nuke state (`s.nukeInbound`) lives on the launching ship, and the same guard that stops a
dead/retreating flagship from *starting* a launch also skips the tick that *detonates* an already-
announced one. Sequence the game advertises to the player — "Nuclear launch detected — clear the blast
zone" + pulsing marker at the target — can then fizzle: kill (or AI-retreat, `:3477`) the flagship
within the 3-second telegraph and the blast never happens, marker disappears, no log line. The blast is
a *committed event* with its own fixed ground position; its resolution should not depend on the
launcher's continued fitness (compare `s.transit`, which is also cleared on destroy via `sg` removal —
but `nukeInbound` is never swept). Consequence is mild (player-side nukes only, so it reads as
"lucky interruption"), but it makes the warning text unreliable.
Fix: iterate `s.nukeInbound` unconditionally (detonate even for `!s.alive`, or move in-flight nukes to a
`ships`-independent list drained by `step()`/`computeTick`).

---

## Notes on what was checked (and found clean)

To avoid noise, these high-risk areas were read and looked correct:
- `step()` / `solarStep()` fixed-tick loop (03-main.js:1155, 991)
- projectile stepping + detonation (`updateRounds`, 1545) with bounded contact chains
- `damageHull` voxel carving + deferred connectivity (1437)
- warp/system-transfer state machine (`beginSystemTransfer`/`updateSystemTransfer`, 3392–3446) — same-step arrivals are implicitly reserved: the emerge branch clears `s.transit` before `sg.insert(s)` (3438-3443), so `clearAt` already sees each fresh arrival
- casualty ledger epoch dedup (`recordCasualty`, 3075) and crew allocation
- renderer atlas/page management + error scopes (02-renderer.js)
- compute self-tests and finite-output validation (01-compute.js:87, 113)
- **Second round (2026-09-29):** read ~85% of `03-main.js` plus all of `01-compute.js`, `02-renderer.js`, and `launcher.py`. Confirmed the codebase is deliberately anti-bug. Clean areas this round: compute packing/result mapping + CPU fallback (`packComputeRecords`/`applyComputeResult`/`validateCommittedMotion`, 1840-1872), supply BFS routing (`updateSupply`, 914), ram-drone two-block lifecycle (3769-3871), ancient ward-link balancing + spear/beam (4405-4523), interceptor pulse-beam + guided missiles (2674-2747), god arsenal gravity/EMP/lance/scythe (2780-2803), crew/casualty accounting and largest-remainder room allocation (3068-3094), biter flock steering init (3937-3947). No new high-severity defects found in the areas listed; see #9 for a backend-omission defect found by the differential pass described in the third-round notes.
- **Third round (2026-10-01, live browser):** control sweep over all 164 controls (every button/option/range extreme/checkbox) — sole failure `#droneTrial` (#6); 7-faction × trial matrix (only `ancients` crashes); 11 200-step invariant series (`visualOverlapPairs 0`, `projectileDrift 0`, `validVelocityEvents true`, no NaN in HUD text); renderer `auto|webgpu|canvas` and compute `auto|webgpu|cpu` switching under load plus synthetic `__graphics.loseDevice()` + `#retryGPU` — battle kept advancing, badges/`reason` text matched state, zero console errors; DOM-id contract (193 ids in `index.html`, no duplicates, all 231 ids referenced by JS resolve); defect-class scan — 0 `Math.random()` (fully deterministic), 0 uncomparator `sort`, 0 `reduce` without init, all 7 loose-equality hits intentional `==null`, all 4 `for-in` loops are stats-object resets, single `JSON.parse` guarded (4637); every module-level Map key space bounded (voxelPaint `team:mat:tone`, rockSprites `seed` cleared at 3498, celestialCache `kind+tint`, shipSprites cleared by `#hullStyle` 3280, modelTints `hex:amount` with literal amounts).
- **Fourth round (2026-10-02, mechanical + live parity):** *Faction/data-table coverage* — every `FACTION_LIBRARY` trait is read through a default (`profile.frontWing||…` 1135, `siteWing||6` 985, `reliefPeriod||86` 971, `bomberEvery&&` 969), so the profiles that omit `frontWing` (machine/reavers/choir/crystal/pirates) and `bomberEvery` (pirates) are fine; `WEAPONS` covers all 12 faction keys; `DEF`/`SHIELD_CLASS`/`TERRAN_DECKS`/`TERRAN_LOADOUT`/`IMPERIUM_LOADOUT`/`FED_LOADOUT` all carry `spear` (only `ESC_SIZE` does not → #11); `ESC_PROFILES` covers all seven enemy keys including `ancients`, which is installed by `installAncientCatalog` at `:4662`, i.e. before `loadPrefs()` at `:4663`, so a persisted `ancients` choice can never hit an uninstalled catalog. *Prefs round-trip* (`:4606-4657`) — every restored field is type-checked and clamped, `debrisSeconds`' clamp (15–30, `:4653`) matches the slider's own `min`/`max` (`:279`), `livingOptions.watch` is stored but intentionally re-derived at `:4631`; `selectRenderer`/`selectSimulation` re-apply the restored preferences at `:4684`. *`reset()` completeness* — after 600 compute steps then `#reset`: `interstellar.started 31→0`, and `warWave`, `siteCounts`, `warCounters`, `combatStats`, `terranStats`, `escalationStats`, `destruction`, `__biters`, `__ancients`, `__wingSupport`, `__origins` flight/god stats all return to zero; the one non-zero survivor (`biterStats.broodships = 1`) is legitimately re-created by world init at `:1142`. *Growth bounds* — `groups` pruned every 60 ticks (`:1160` / `:1883`), `pending` retries capped at 12/frame, `interstellar.records` capped at 500 and `jumpHistory` at 12 (`:3442`). *`spawn()`-null audit* — of 20 sites, `:659`/`:660`/`:965`/`:1142` ignore or requeue the null, `:1135-1137` use `if(s)`, and the dereferencing pair `:4162`/`:4132` is #6 / #13. *Backend parity* — matched-sim-time comparison (fresh `#reset`, 1 200 steps each): `shieldHits`, `penetrations`, `explosions`, `terranStats.mainRounds`, `escalationStats.shots`, `kills`, `wrecks` identical (all 0 — the fleets march ~20 s before first contact, so an empty `rounds` sample is not a backend defect); the only divergence was #10. *Numeric* — `aimVector` guards its discriminant (`disc>=0`, `:668`), no unclamped `acos`/`asin` on a computed ratio, `debrisOpacity`/`setDebrisLifetime` clamp both operands; 900-step WebGPU run as Starfleet Concord: `finite true`, zero non-finite ship/round fields, no `NaN`/`undefined`/`Infinity` in any HUD text, `__compute.status().errors []`.
- **Fifth round (2026-10-02, differential + surface scans):** *CPU-vs-GPU update-path differential* — extracted the `step()` call-graph and the `computeTick()`/`endComputeTick()`/`flushComputeTopology()` call-graph separately (treating `step` as opaque on the GPU side, because `computeTick` deliberately falls back to it) and diffed the reachable sets; the only CPU-only subtree besides `moveShip` itself is the nuke system (#9) and the federation shield surge (#10) — shields otherwise reach the GPU correctly through `shieldSnapshot`/`applyReferenceShield`/`applyComputeResult`, so the earlier suspicion about `updateShield` being orphaned is resolved as intentional. *WGSL field contract* — every `F.*` index written by `packComputeRecords` and read by `applyComputeResult` matches `F`/`STRIDE=96` in `01-compute.js:15`, and the shader's `shield_update` multipliers (`select(0.6,2.2,focus==i)`, `rate=v[46]/4*mult*power`, `power<0.09` shutdown, `cap*0.15` reboot) match `updateShield`/`applyReferenceShield` exactly — which is what isolates #10 as a missing term rather than a general mismatch. *CSS/JS surface* — of 44 classes referenced from JS, all exist in `01-voidfront.css`/`02-living-fleets.css` or `index.html` (`side-${team}` resolves to the styled `side-1`; the `side-0` base rules are the default); every custom property set via `setProperty` (`--blue`, `--red`, `--int`, `--side-color` ×2, `--system-color`) is consumed by a CSS rule, including `--side-color` on both `.vessel-row` (`:3219`) and `.loss-row` (`:3240`) and `--int` with a fallback (`02-living-fleets.css:124`). *Iteration-mutation* — 6 `for…of` + same-array-mutation candidates, all false positives: `drainGameActions` iterates a `splice(0)` snapshot (`:1727`), the three mount-placement loops push to `used` only after the inner scan completes (`:2042`/`:2402`/`:4323`), `convexHull` mutates `lo`/`hi` not `points` (`:1595`), and `clearDroneAt` finishes before `spawnRamDroneAt` pushes (`:3848`/`:3856`). *Listener lifetimes* — 31 registrations audited against `cleanup()` (`:849`) → #16.
- **Sixth round (2026-10-02, shader↔reference differential + live A/B):** *decoupled the WGSL* — decoded `MOTION`/`TOPOLOGY` out of the string constants at `01-compute.js:10-11` into plain text and compared branch by branch against `steeringVelocity` (`:1042`), `obstacleGoal` (`:1010`), `moveSafe` (`:1150`), `separateShips` (`:1154`), `updateShield` (`:1353`) and `packComputeRecords` (`:1820`). Cleared as faithful, not merely unexamined: the obstacle-detour state machine (`route_goal` ↔ `obstacleGoal`, incl. the 1.8 s stickiness, `+45` look-ahead radius, `clamp(520/R,.20,.85)` arc, `+45` side-change penalty, `+8000` blocked-waypoint penalty), the stop-clamp's dependence on the detour flag (correct — `s.route` at `:1011` *is* the detour waypoint, not a long-range plan), separation paddings `24/50/26/70`, the predictive-CPA term (`tau` clamped `0…2.3`, weights `.45/.60`, perpendicular fallback from the goal direction), the rock term (pads `80/65`, weights `2.8/2.0`, query `r+230`), the `+0.12` target bias, the `1.08` battle speed cap, `safe_move`'s 4 sweep iterations ↔ `moveSafe`'s `k<4` and identical `[r+1, W-r-1]` clamp, `exp(-dt·0.8·engine)` spin decay, `collide`'s `r+r+1.2` contact distance and `1/(mass·(0.25+0.75·structure))` weights, and the whole `shield_update` bank loop. Four divergences surfaced instead → #17, #18, #19, #20. *Live A/B for #17:* paused-campaign 2×2 over {aegis, imperium} × {cpu, webgpu} built from an identical seeded layout (one fighter at `r+120` px of a parked, disarmed enemy battleship, 12 fixed steps) plus a six-fighter 252 px ring over 180 steps; the aegis control matched to the last decimal on both backends, which is what converts the imperium gap from "numeric drift" into "code divergence". *Cleared this round:* faction data does reach the GPU everywhere else it was checked — `:1782`/`:1785` are evaluated host-side and packed as goal points, and `scanTarget`'s faction weight (`:1002`) lives inside `aiGoal`, which both backends share; `LIVE = s.alive&&!s.transit` (`:1828`) correctly reproduces the reference's `o.transit` skip (`:1048`), so GPU steering is not polluted by ships mid-jump; `computeObstacles`' identity-keyed cache (`:1841`) is sound because `rocks`/`statics` are only ever rebuilt by reassignment (`:3498-3503`) and the 440 asteroids are never moved, damaged or removed — the same reason `rg`'s single `build` is safe. *Spatial-index bounds:* `Grid.key(x,y)=y*16384+x` (`:208`) and `StaticGrid`'s twin (`:213`) checked against every instance's real extent — largest x-extent is `biterSeparationGrid` (cell 12 → 12 000 columns) and `fighterCollisions` (cell 64 → 2 250), both < 16 384 — so no key collision, and no negative coordinate is reachable because `moveSafe`/`safe_move` clamp to `[r+1, W-r-1]`; the bucket-lifetime consequence of that design is #22. *Scratch aliasing:* all six `scratch`/`scratch2` uses (`:933`, `:1047`, `:1059`, `:1154`, `:1550`, `:1551`) are sequential or pure math with no nested reuse → clean, and the reason 48 sites self-allocate (#23). *Backend policy:* `finishAutoTrial`/`maybeReprobeGPU` (`:1894`, `:1908`) probed for a "never samples" defect and cleared — an empty `performanceTrial.samples` after manual `__compute.select(…)` calls is expected, since sampling requires `preference==='auto'` (`:1895`). *DOM contract, extended:* the one `querySelector('#id')` in the file (`#fleetInspectHost`, `:3259`) is scoped to the `innerHTML` set two lines earlier (`:3258`), so the earlier `$()`/`getElementById` audit stays complete.
- **Sixth round addendum (resource lifetimes + full renderer read):** `cleanup()` (`:849`) does close the audio graph (`if(audio)audio.close().catch(()=>{})`) and `tone()` (`:787`) uses one-shot oscillators with `o.stop(now+decay)` plus a 55 ms global throttle, so there is no node or context leak across remounts; all three `URL.createObjectURL` paths — battlefield PNG (`:829`), compute diagnostics (`:1970`), casualty ledger (`:3244`) — revoke on a 1–2 s timer; `ro.disconnect()` covers the `ResizeObserver` on the canvas parent (`:848`). The single surviving listener leak is #16. *`02-renderer.js` read in full (248 lines), no new entry:* atlas growth is correct (`ensure` doubles `vertices` at `:165`, `endFrame` re-creates the GPU buffer when `used*4>gpuBufferBytes` at `:153`, and the 64 MiB ceiling throws rather than truncating); sprite slot packing (`fits`/`slot`, `:121-122`) plus the `+4` gutter and half-texel UV inset (`:134`) match the shader's `clamp-to-edge` samplers; atlas eviction (`:131`) is generation-stamped so stale `entries` are re-uploaded rather than sampled wrong; every `GPUCanvas2D` throw is caught by `render()` (`03-main.js:55-56`) and fails over to Canvas 2D with battle state intact, which is what makes the `throw`s at `:127`, `:131`, `:141`, `:165` safe. One bounded quirk worth knowing rather than fixing: `beginFrame` marks `pages[0].usedFrame` unconditionally (`:149`), so once all `maxPages` pages hold sprites drawn in the same frame the LRU pick at `:131` (stable sort → lowest index among ties) can recycle a page that is live *this* frame, costing a same-frame re-upload; it terminates because the recycled page then absorbs the new uploads, and it needs ~256 MiB of sprite data (4 × 4096²) to trigger at all.

---

## Fix pass (2026-10-02) — all 27 resolved

Verification: headless Chrome (puppeteer-core, WebGPU enabled) running the modular
app over a local server — 14/14 regression checks green, zero console/page errors.
Both simulation backends exercised (900 CPU fixed steps, 300+600 WebGPU fixed steps,
invariants: finite=true, projectileDrift=0, visualOverlapPairs=0).

| # | Fix | Verified |
|---|-----|----------|
| 1 | `triadFrontFor` fallback flipped to `sites[team?16:0]` | code |
| 2 | `status()` limits read wrapped in try/catch, returns `{}` on dead device | code |
| 3 | per-dispatch passes kept (dispatches in one pass may run concurrently — the chain needs ordering); cost instead cut ~16× by #20's generation-stamped grid, documented at the rebuild site | code+live |
| 4 | capture log uses `FACTIONS[n.owner]` | code |
| 5 | biter claim set only on successful `hatchBiter` | code |
| 6 | `loadDroneTrial` refuses Ancients with a notice before touching the sector; `[host,foe,support]` loop null-guarded; tender-null bail | live: ancients+trial → sector intact (statics 492), no crash, mode observe |
| 7 | `drainGameActions` logs the stack and labels the error 'Game command failed (host, not compute)' | code |
| 8 | `arrivalsWaiting` now decrements on arrival, on blocked jump, and on ship death (`transit.holdCounted` flag) | live: waiting stays 0 after long runs |
| 9 | `updateFlagshipNukes()` added to `computeTick()` in `step()` order | live: cooldown advances on BOTH backends (5.0 → lower) |
| 10 | surge clock extracted to `fedShieldSurgeClock()`, called from `step()` AND `computeTick()`; `shieldSnapshot` carries `fedSurge`; WGSL `shield_update` applies `v[74]` | live: fedMod ships surging on both backends |
| 11 | `spear:1.12` added to `ESC_SIZE` + mount-count map `spear:2` + explicit `federation:'longbow'` | code |
| 12 | dead `fedSwarm` terms deleted from both hangar blocks | code |
| 13 | `loadBiterTrial` + `fractureLab` spawn-null guards with notices | code |
| 14 | deleted `weaponSpec`, `controlPoint`, `legacyFighterAttackGoal`, `priorGuidedMissiles`, `systemApproach` + legacy `fortTimer/fortAngle/fortRecoil` globals + the `p.source===0` clause + the `__test.setControl` fortTimer write | syntax+live boot |
| 15 | `tools/build_monolith.py` regenerates `Voidfront_Ancients_Ascendant.html` from `modular/` (asserts nothing external remains); monolith rebuilt — 3 current script blocks, nukes/federation/imperium present | file probe |
| 16 | god-mode `keydown` registered on a `godKeyAbort` signal, aborted in `cleanup()` | live: remount + detached Escape, 0 errors |
| 17 | `F.SEPBIAS` (v75) packed as imperium?.35:1; WGSL sep term multiplies it | live GPU run clean; matches reference formula |
| 18 | `F.SYSTEM` (v77) packed as `systemOf(s)`; WGSL cohesion requires `s.v[77]==o.v[77]` | live GPU run clean |
| 19 | `collisionPasses` default 6→3, matching `separateShips()` | live |
| 20 | generation-stamped linked-cell heads (12-bit gen \| 20-bit index): rebuild = 1-thread `tick_gen` + per-actor `build_grid`; full `clear_grid` once per 4096-rebuild cycle → 1.75 M clear-stores/tick → ~0. Dead agents clear `next[i]`; walks read via stamped `cell_head` | live: 9/9 self-tests, 900 GPU steps, no mapping mismatch |
| 21 | `rememberTrialFlags()` / `resetCombat()` restore `biterOptions.enabled` + `fighterBalance.drones` + checkboxes | live: flags return to pre-trial values after reset |
| 22 | bucket prune lifted into `Grid.build` (threshold rule copied from `BiterSpatialGrid`) | live |
| 23 | `staticHit` → `hitScratch`, `obstacleGoal` side-scan → `goalScratch` (non-nesting hot paths) | live |
| 24 | dead `#reset` branch deleted; `reset()` re-enables production/reinforce after the lab snapshot restore | code |
| 25 | `spear` added to all six attacker crew tables | code |
| 26 | dropdown label renders a real `·` | code |
| 27 | telegraphed nukes detonate unconditionally (guard moved after the `nukeInbound` block); dead-launch sweep keeps the ship until detonation | code (detonation path shared with #9, which is live-verified) |

WGSL pitfalls hit during this pass (documented so the shader stays editable):
no ternary operator (use `select()`), parens required around `<<` mixed with `|`,
and this Dawn rejects `atomicCompareExchangeWeak` result members — the grid push
uses `atomicExchange`, which is linearized and matches the shipped pattern.
