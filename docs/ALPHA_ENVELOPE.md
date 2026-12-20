# Resident-alpha envelope (VF-069 — hardware-measured, AMD RDNA-3)

Date: 2026-10-20. This envelope reports **measured** state only. Anything
not measured below is a blocker, not a claim. Hardware: AMD Ryzen AI MAX+
395 w/ Radeon 8060S (`amd/rdna-3`, non-fallback), Chrome/155.0.8059.80
headless=new, 1280x800, DPR 1, `VF_HARDWARE=1`, seed 79321 throughout.
Recorded in the repository at commit `53d39a0a6922a50d7c51bf4f9cb215b12e1d8bf1` (see VF069 record).
Full proof: `docs/VF069_RESIDENT_VERIFICATION.md`.

## Verified on hardware (resident path graduated, VF-028/VF-029)

- GPU-resident simulation GRADUATED: `residentStatus()` =
  `{graduated:true, mode:'resident', blockers:[]}`; `requestResident()`
  grants resident; CPU reference stays one click away in Simulation
  (evidence `tools/perf_evidence/resident-step9-graduation-*.json`).
- Device-loss reconstruction proven on modular AND standalone: resume at
  committed tick, identical roster digest, zero lost commands
  (`resident-step9-recovery-modular.json`, `-standalone.json`).
- OFF-vs-ON agreement at every step: identical fingerprints/digests, ordered
  commit protocol, zero dropped / zero unordered / zero unexpected fallback
  (Steps 2–8 evidence, incl. adverse pairs reported honestly: Step 4
  sort-grid +100 % slower → atomic contingency; Step 5/6 `updateRounds`
  +0.2 ms advisory-verify cost; Step 7 beams −9 % ON-slower; Step 8
  flushTopology delta 0 on the 2-ship duel).
- Production governors (500/1,000) UNCHANGED; no governor edit anywhere in
  this track. The 5,000-ship tier is scenario composition, not governor
  changes.

## Large tier (5,000 ships / 25,000 ordnance) — NOT PROMOTED (Gate 1 FAIL)

Step 10 battery LANDED (`tools/resident_step10_battery.mjs`, evidence
`tools/perf_evidence/resident-step10-<scenario>-*.json` + `-summary-*.json`,
60 s live-RAF window at 1× per scenario, warmup excluded). All 8 scenarios
FAIL throughput: sim 0.10–0.22× (need ≥0.98×), p95 67–117 ms (need ≤20 ms),
p99 83–134 ms (need ≤40 ms). Fidelity holds 8/8 (ordered, zero drops,
zero overflows, behavioral OFF-vs-ON agreement). **No Large-tier claim.**
Honestly achieved resident tier: 2,000-ship arenas with agreement +
graduation + soak-clean proven. Next: profiling/optimization track, not a
battery re-run. Full table: `docs/VF069_RESIDENT_VERIFICATION.md` §Step 10.

## Pre-existing knowns (unchanged)

- Golden status: superseded — the 2026-10-24 owner-approved re-baselines are
  recorded in CHANGELOG; current V3 goldens are maintained and the frozen
  historical dataset remains `tools/golden/rounds_cpu_vf048.json`. See
  `CONTRIBUTING.md` for the current rule.
- SwiftShader-era VF-033 claims below are superseded by the hardware numbers
  above wherever they overlap.

## Sustained soak — DONE on resident path (Gate 4 PASS)

- 2× 900 s 2,000-ship soaks + 1× 30-min 5,000-ship soak, all GPU toggles ON:
  heap growth −3.2 %/−1.3 %/−21.5 % (rule: <25 %), 15/15 full replants,
  ordered + monotonic throughout, zero page errors (~60 min wall clock).
  Evidence `tools/perf_evidence/resident-step10-soak-*.json`.
  (Soak A logged 1 transient driver sampling-race `soakError` at window 20 —
  pre-fix driver sampled between `#reset` and re-warm; not a resident
  regression, Soak B with the fix is fully clean.)

## Still not verified (alpha blockers)

- [x] **Save/load round-trip** — VF-020 `SaveCodec` shipped; covered by `tools/regress_save.mjs` and the versioned save suites.
- [ ] **Packaged install/start/update test** (needs VF-032 + VF-031 parity).
- [x] **License choice** — MIT License adopted in the root [`LICENSE`](../LICENSE).


## No-release-blocker rule

A repeatable crash, state corruption, disappearing units, unbounded memory
growth, or event-buffer drop in any supported scenario blocks alpha,
regardless of FPS.
