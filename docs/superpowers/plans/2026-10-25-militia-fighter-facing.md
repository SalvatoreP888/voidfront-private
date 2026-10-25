# Militia Fighter Facing Fix — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the 14 auto-generated Militia squadron fighters fly nose-first (blueprint nose = +x) instead of sideways, by rotating the generator's masks and kit targets 90° clockwise and regenerating the data.

**Architecture:** One generator script (`tools/militia_fighters.cjs`) deterministically grows `modular/js/22d-militia-fighters.js`, a pure-data ship book consumed unchanged by the game spawn hook and the preview tool. Fixing the generator's orientation and regenerating fixes every consumer at the source; no game, renderer, or sim code changes.

**Tech Stack:** Node.js (CommonJS `.cjs` tools), Python monolith builder, existing Component analyzer (`modular/js/10-component-core.js`).

**Spec:** `docs/superpowers/specs/2026-10-25-militia-fighter-facing-design.md`

## Global Constraints

- The ship book is generated output: **regenerate, never hand-edit** (file header rule).
- Fixed seeds only; output must be byte-identical across runs on the same code.
- `Voidfront_Ancients_Ascendant.html` is generated — never hand-edit; rebuild with `python tools/build_monolith.py`, gate with `--check` (exit 1 if stale).
- Every book entry must pass `C.normalize + C.analyze` with `valid: true` and **zero warnings**; the book must contain exactly 14 ships.
- Browser suites run foreground, one at a time; profile runs go through `npm --prefix tools run test:<profile>` (the runner manages its own servers).
- Do not touch `modular/js/03-main.js`, the simulation, or the golden fingerprint files.
- Branch: work directly on `main`; finish by pushing to `origin main` (repo convention).

## Review Focus

- Book data regrows with a wrong facing later (hand-edit or future mask change): the facing gate in `tools/regress_asset_recipes.cjs` must fail with named ships, not warn silently.
- Footprint drift changes fighter radius/collision: every ship must keep grid `w:14, h:12`; a taller/wider grid is a defect.
- A role fails to regrow warning-free and someone relaxes the analyzer or drops the ship: generator must exit non-zero (`valid: 14/14` line) and the suite count check must stay at exactly 14.
- Double-click monolith goes stale vs modular source: `build_monolith.py --check` must be green at the final commit.
- Determinism claim in the header comment: two consecutive generator runs must produce identical bytes.

---

### Task 1: Facing gate + generator orientation fix + regenerated book

**Files:**
- Modify: `tools/regress_asset_recipes.cjs` (append one `check(...)` before the final `console.log`)
- Modify: `tools/militia_fighters.cjs:18` (comment), `:87` (mask call), `:67-70` (kit target math)
- Regenerate: `modular/js/22d-militia-fighters.js` (output of the generator, never hand-edited)

**Interfaces:**
- Consumes: `shape.generateMask(rng, {width, height, seed}) → {mask, W, H}` (nose-up mask); `C.normalize/C.analyze` unchanged.
- Produces: `modular/js/22d-militia-fighters.js` with `SHIPS: 14` entries, same schema `{id,name,lore,grid:{w:14,h:12},parts:[{kind,x,y,rotation}]}`, nose pointing to high x. Consumers (`03-main.js` spawn hook, `tools/militia_squadron_preview.cjs`) read the same schema — no changes there.

- [ ] **Step 1: Write the failing facing check**

Append to `tools/regress_asset_recipes.cjs` (before the final `console.log`) a check named `militia squadron blueprints face the game's +x forward` that, for each ship in `require('../modular/js/22d-militia-fighters.js').SHIPS`:
- asserts `s.grid.w === 14 && s.grid.h === 12` (footprint kept);
- computes mean cell-center `(x + 1/2, y + 1/2)` over thruster parts and over bow parts (kinds `bridge`, `cannon`, `laser`, `railgun`, `flak`);
- asserts `dx = bowCx - thrusterCx > 2 * Math.abs(bowCy - thrusterCy)` and `dx > 2` (bow sits right of engines along x, not along y), failing with the ship `s.id` in the message.

- [ ] **Step 2: Run it and verify it fails on the current sideways book**

Run: `node tools/regress_asset_recipes.cjs`
Expected: FAIL — the new check names ships (current book is nose-up: engines below bridge, `dx ≈ 0`). Do not commit yet.

- [ ] **Step 3: Fix the generator orientation in `tools/militia_fighters.cjs`**

Three edits, nothing else in the file:
1. Line 18 comment: the kit targets are now stated in the **game convention**: nose = high-x. Keep the target numbers as authored — the transform in step 3b maps them.
2. Kit target math (inside the `for (const [kind, rot, fx, fy, req] of role.kit)` loop, lines 67–69): map the authored nose-up fractions through a quarter-turn clockwise before the bbox scaling: `tx = x0 + (1 - fy) * (x1 - x0 + 1), ty = y0 + fx * (y1 - y0 + 1)` (was `fx`/`fy` used directly).
3. Mask call (line 87): generate the mask portrait then rotate it 90° clockwise so hull length runs along x: `const res0 = shape.generateMask(shape.makeShapeRng(1), { width: H, height: W, seed });` then build `mask = new Uint8Array(W * H)` with `mask[x * W + (W - 1 - y)] = res0.mask[y * H + x]` iterating `y < res0.H, x < res0.W`, and pass `{mask, W, H}` (14×12) to `growHull`. Verify dimensions with the rule `res0.W === H && res0.H === W` before rotating.
4. Update the file header comment (lines 2–6): grown masks are rotated 90° clockwise; targets follow the game's nose = +x convention.

- [ ] **Step 4: Regenerate the book and verify the generator self-report**

Run: `node tools/militia_fighters.cjs`
Expected: 14 `PASS <role> ...` lines, `valid: 14/14`, `wrote 22d-militia-fighters.js ... ships=14`, exit code 0.
If any role prints FAIL (no clean seed): extend **only that role's** seed list by appending `7800 + i * 131` (and `7900 + i * 131` if still failing) — fixed values, never random. Re-run until `valid: 14/14`.

- [ ] **Step 5: Prove determinism**

Run `node tools/militia_fighters.cjs` again and compare the file hash between the two runs, e.g.:
`node -e "const c=require('crypto'),f=require('fs');console.log(c.createHash('sha256').update(f.readFileSync('modular/js/22d-militia-fighters.js')).digest('hex'))"` before and after.
Expected: identical hashes.

- [ ] **Step 6: Run the recipe suite and verify all checks pass**

Run: `node tools/regress_asset_recipes.cjs`
Expected: all PASS including the new facing check; final line `{"ok":true,"checks":7}`.

- [ ] **Step 7: Regenerate the visual preview (evidence, not committed)**

Run: `node tools/militia_squadron_preview.cjs`
Then open `_scratch/shots/militia-squadron.png` and confirm all 14 ships visibly face **right** (cockpit/gun side right, engine flame left). This is the before/after proof against the old nose-up sheet.

- [ ] **Step 8: Commit**

```bash
git add tools/militia_fighters.cjs tools/regress_asset_recipes.cjs modular/js/22d-militia-fighters.js
git commit -m "fix(game): militia squadron faces flight direction - rotate grown masks and kit targets to game +x rule"
```

### Task 2: Monolith, manifest, profile gates, merge to GitHub

**Files:**
- Modify: `Voidfront_Ancients_Ascendant.html` (generated), `tools/build_manifest.json` (hashes)

**Interfaces:**
- Consumes: regenerated `modular/js/22d-militia-fighters.js` from Task 1.
- Produces: fresh monolith + manifest on `origin/main`.

- [ ] **Step 1: Rebuild the monolith and refresh the manifest**

```bash
python tools/build_monolith.py
python tools/build_monolith.py --check
python tools/build_monolith.py --manifest tools/build_manifest.json
```
Expected: `--check` exits 0; manifest now records a new sha256 for `modular/js/22d-militia-fighters.js`.

- [ ] **Step 2: Run the core profile (includes `asset_recipes`)**

Run: `npm --prefix tools test`
Expected: exit 0, no failures.

- [ ] **Step 3: Run the compatibility profile (browser + standalone gates)**

Run: `npm --prefix tools run test:compatibility`
Expected: exit 0. Foreground, one run at a time; if it exceeds the shell timeout, re-run in the background and wait for completion, then verify exit code.

- [ ] **Step 4: Commit and push to GitHub**

```bash
git add Voidfront_Ancients_Ascendant.html tools/build_manifest.json
git commit -m "build: regenerate monolith and manifest for militia facing fix"
git push origin main
```
Expected: push succeeds; `git status` clean.
