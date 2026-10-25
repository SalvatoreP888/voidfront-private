# Staged Destruction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Star Wars-feel staged destruction: punchier impacts, multi-stage capital deaths, distance-scaled camera kick — presentation-only.

**Architecture:** Emit staged sequences from existing `Destruction` status/timeline state via the existing `expansionEffect` → `catastropheArt.note` fan-out; render new kinds in the two presentation modules behind current budgets; fold camera kick into the existing `shake` scalar. No sim, codec, or damage-number changes.

**Tech Stack:** Vanilla JS (Canvas2D/WebGPU game), Node `assert/strict` recorder-pattern regress suites, monolith built by `tools/build_monolith.py`.

**Spec:** `docs/superpowers/specs/2026-10-25-staged-destruction-design.md`

## Global Constraints

- Presentation-only: no changes to sim outcomes, damage numbers, save format, or codec fields.
- Deterministic and world-RNG-free; scatter only via existing integer hashes (`mix`, FNV `hash`).
- Budget structures unchanged: `hitEffects` cap 240, catastrophe ring `CAPACITY` 512, Visual events 800, `BLOOM_BUDGET` 520 / `TRAIL_BUDGET` 200 / `SPARK_BUDGET` 520.
- Every new pass respects `reducedFlash`; spectacle-off frozen digest `OFF_DIGEST` stays green unless re-baselined via `--print-digest` with the diff limited to intended modules.
- `Voidfront_Ancients_Ascendant.html` + `tools/build_manifest.json` only via `python tools/build_monolith.py` (`--manifest` to refresh both), then `--check` green.
- Frozen VF061 contact digest `2c6bf5d0...` in `tools/regress_contact_effect_routing.cjs:42` must stay green: do not touch `combatEffect` record shape or `drawOrdnanceEffectsReference` drawing code.

## Review Focus

- Reduced-flash mode with a fresh staged capital death on screen: peak alpha must stay at or below the legacy off-path peak (pin in owning task's tests).
- Spectacle/presentation fully disabled: staged kinds emit zero canvas ops (pin in owning task's tests).
- Paused battle: re-drawing a mid-sequence staged death at the same sim time yields identical rows (pin in owning task's tests).
- A 500+ event staged-death burst stays within the 512/800 caps and per-frame budgets reset each frame (pin in owning task's tests).
- Old saves (no staged fields anywhere — none are added to the codec): round-trip byte-identical and continuations match (pinned by Task 2 Step 4 running `regress_save.mjs`).

## File map

- Modify `modular/js/21-combat-presentation.js`: punch up `drawHits` spark/shock branches (Task 1).
- Modify `modular/js/03-main.js`: staged-death emission in `explodeWreck`/`destroy` region + death-kick in `blast` (Tasks 2, 3).
- Modify `modular/js/26-catastrophe-presentation.js`: new staged-death draw branch (Task 2).
- Modify `tools/regress_spectacle_effects.cjs`: `OFF_DIGEST` re-baseline only (Task 1, if off-path moves).
- Extend `tools/regress_contact_effect_routing.cjs`, `tools/regress_catastrophe_presentation.cjs`, `tools/regress_warp_cinematics.cjs` (Tasks 1–3).
- Rebuild `Voidfront_Ancients_Ascendant.html`, `tools/build_manifest.json` (Task 4).

---

### Task 1: Punchier impacts in `Visual.drawHits`

**Files:**
- Modify: `modular/js/21-combat-presentation.js` (`drawHits`, spark/shock branches only; shield branch byte-identical)
- Modify: `tools/regress_contact_effect_routing.cjs` (new assertions; frozen VF061 digest line untouched)
- Modify: `tools/regress_spectacle_effects.cjs` (`OFF_DIGEST` line only, only if the suite's own `--print-digest` differs)

**Interfaces:**
- Consumes: `hitEffects` records `{kind,x,y,size,color,a,life,max}` from `03-main.js:2616` (unchanged); `fighter-loss` impact notes from `blast()` (unchanged emission).
- Produces: punchier `drawHits` output for `spark`/`shock` (longer spokes, faster-expanding shock ring, same call sequence and counts); punchier `fighter-loss` draw branch (bigger flash + small fireball dots, still expiring in .30s); shield output and `drawOrdnanceEffectsReference` bit-identical.

- [ ] **Step 1: Write the failing tests.** In `tools/regress_contact_effect_routing.cjs` add `check('Shock rings expand and sparks reach further',...)` using the file's existing `fixture()` + `recorder()`: emit `shock` size 30, draw twice at increasing `life` progress, assert the drawn shock `arc` radius grows between the two draws and a `spark` spoke endpoint distance exceeds the pre-change value; assert the same draws under `reducedFlash` stay dimmer than normal. Add `check('Fighter losses flash harder but still end by .30s',...)`: emit `fighter-loss`, assert the drawn flash `arc`/fill radius exceeds the pre-change value at `age .1` and zero stroke/fill rows at `age .31`. Run: `node tools/regress_contact_effect_routing.cjs`. Expected: FAIL on the two new checks, all existing checks PASS (proves the reference path and VF061 digest are untouched).
- [ ] **Step 2: Implement the punch-up.** In `21-combat-presentation.js`, scale the `drawHits` `shock` arc radius progression and `spark`/`armor` spoke lengths up (~1.5x reach, same stroke counts, same alphas — sizes only) and enlarge the `fighter-loss` flash + fireball in the `draw()` legacy branch (still expiring by .30s). Keep the `shield` branch and the `drawOrdnanceEffectsReference` path byte-identical.
- [ ] **Step 3: Run the contact suite.** Run: `node tools/regress_contact_effect_routing.cjs`. Expected: all checks PASS including the frozen VF061 digest.
- [ ] **Step 4: Run the spectacle suite and re-baseline only if the off-path moved.** Run: `node tools/regress_spectacle_effects.cjs`. If the `OFF_DIGEST` check fails, run `node tools/regress_spectacle_effects.cjs --print-digest`, verify the only behavioral delta is intended impact drawing, replace the `OFF_DIGEST` constant, re-run. Expected: `{"ok":true,"checks":11}`.
- [ ] **Step 5: Commit.** `git add modular/js/21-combat-presentation.js tools/regress_contact_effect_routing.cjs tools/regress_spectacle_effects.cjs; git commit -m "feat(game): punchier impact rings and spark fans (presentation-only)"`

### Task 2: Staged capital-ship deaths

**Files:**
- Modify: `modular/js/03-main.js` (`explodeWreck`/`destroy` region: emit staged notes; no damage/timing logic changes)
- Modify: `modular/js/26-catastrophe-presentation.js` (new `breakup` family + draw branch; existing families untouched)
- Modify: `tools/regress_catastrophe_presentation.cjs` (new checks)

**Interfaces:**
- Consumes: `catastrophe.status(b).active[]` → `{part,uid,kind,status,fuse,x,y}` world-space failing parts (`23-destruction-core.js:181`); `timeline(b,{descendants:true})` kinds; existing `expansionEffect(e)` → `catastropheArt.note(e)` fan-out (`03-main.js:772`).
- Produces: for hulls with `s.r>=95` (cruiser threshold per `DEF`), `stageCapitalDeath(s)` emits `note()` calls for 2–4 `reactor-breach`/`magazine-burst` secondaries at real failing-part positions with fuse-derived delays, one main `hull-loss` blast, and one new `hull-breakup` note (shockwave + debris); fighters/capitals below threshold emit exactly what they do today.

- [ ] **Step 1: Write the failing test.** In `tools/regress_catastrophe_presentation.cjs` add `check('Capital hull-loss stages secondaries then breakup',...)` using the file's `canvas()` recorder and a mock body exposing `catastrophe.status().active` with two failing parts: call the new `stageCapitalDeath(s)` entry point, assert secondary notes carry the parts' world `x,y`, assert draw rows show secondaries before the main blast across increasing `time`, assert `draw` emits zero canvas ops when preferences are disabled, assert `draw` output is identical for two draws at the same `time` (pause-safety), and assert `eventCount()` stays within `CAPACITY` for a 500-note burst. Run: `node tools/regress_catastrophe_presentation.cjs`. Expected: FAIL (`stageCapitalDeath` missing), all existing checks PASS.
- [ ] **Step 2: Implement staged emission + `breakup` family.** In `03-main.js`, add `stageCapitalDeath(s)` (called from the `explodeWreck`/`destroy` region): when a dying hull has `s.r>=95`, emit secondary notes at failing-part world positions with fuse-derived delays plus the existing `hull-loss` and a new `hull-breakup` note; smaller hulls keep the exact current emission. In `26-catastrophe-presentation.js`, add the `breakup` family (expanding shockwave + drifting debris points, deterministic hash scatter, `reducedFlash`-dimmed) reusing the module's `note`/`draw`/budget patterns. No changes to existing families, `compact` handling, or `drawShield`.
- [ ] **Step 3: Run the catastrophe suite.** Run: `node tools/regress_catastrophe_presentation.cjs`. Expected: all checks PASS, including budget, determinism, compact, and metadata-followup checks.
- [ ] **Step 4: Prove no sim/save impact.** Run: `node tools/regress_pool.mjs` (golden fingerprint must still match) and `node tools/regress_save.mjs` (continuation fingerprints must still match). Expected: 0 fail.
- [ ] **Step 5: Commit.** `git add modular/js/03-main.js modular/js/26-catastrophe-presentation.js tools/regress_catastrophe_presentation.cjs; git commit -m "feat(game): staged capital-ship deaths with secondaries and breakup (presentation-only)"`

### Task 3: Distance-scaled death camera kick

**Files:**
- Modify: `modular/js/03-main.js` (`blast()`: death-kick term honoring `options.shakes`, `reduceMotion`, `reducedFlash`)
- Modify: `tools/regress_warp_cinematics.cjs` (new shake assertion in the file's `vm`-extraction style)

**Interfaces:**
- Consumes: `blast(x,y,size,team,compact)` at `03-main.js:435`; `options.shakes`; `shake` decay in `updatedCamera` (`shake*=Math.exp(-dt*8)`, unpaused only).
- Produces: hull-loss-scale blasts (the sizes `explodeWreck` already passes: `min(100,r*.62+12)`) set `shake=max(shake,min(9,size*.09))` when shakes are on and motion is allowed; all other `blast` callers see the existing formula unchanged; shake still cools to rest and freezes while paused.

- [ ] **Step 1: Write the failing test.** In `tools/regress_warp_cinematics.cjs` add a check in the file's extraction style: build a `blast` fixture with stubbed `Visual`/`addParticle`, call it with a battleship-scale size, assert `shake` reaches the new death-kick floor and that repeated `updatedCamera` ticks cool it toward zero while paused ticks leave it frozen. Run: `node tools/regress_warp_cinematics.cjs`. Expected: FAIL on the new check, existing shake-cooling check PASS.
- [ ] **Step 2: Implement the death kick.** In `blast()`, add the hull-loss-scale term gated on `options.shakes && !reduceMotion` (mirror the existing `spectacle&&!reduceMotion&&!reducedFlash` pattern); leave the standard branch formula untouched.
- [ ] **Step 3: Run the suite.** Run: `node tools/regress_warp_cinematics.cjs`. Expected: all checks PASS.
- [ ] **Step 4: Commit.** `git add modular/js/03-main.js tools/regress_warp_cinematics.cjs; git commit -m "feat(game): distance-scaled camera kick on large deaths (presentation-only)"`

### Task 4: Rebuild monolith and run the gates

**Files:**
- Modify (generated only): `Voidfront_Ancients_Ascendant.html`, `tools/build_manifest.json`

**Interfaces:**
- Consumes: all prior tasks' modular changes.
- Produces: standalone bundle matching a fresh build; green gates.

- [ ] **Step 1: Rebuild.** Run: `python tools/build_monolith.py --manifest tools/build_manifest.json`. Expected: `wrote ... (N chars)` + `wrote tools\build_manifest.json (51 inputs)`.
- [ ] **Step 2: Verify the build.** Run: `python tools/build_monolith.py --check`. Expected: `OK: ... matches fresh build`.
- [ ] **Step 3: Run core.** Run: `node run_tests.mjs core` from `tools/`. Expected: `core: passed`.
- [ ] **Step 4: Run render parity (modular).** Run: `node tools/regress_render_parity.mjs` from repo root. Expected: `0 fail, 0 skip` (candidate and perf-reversed reference both carry the new look; saves/RNG identical).
- [ ] **Step 5: Commit and push.** `git add Voidfront_Ancients_Ascendant.html tools/build_manifest.json; git commit -m "feat(game): rebuild monolith for staged destruction"; git push origin main`
