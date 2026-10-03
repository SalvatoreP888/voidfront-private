# Stable-alpha envelope (VF-033 — provisional, hardware pending)

Date: 2026-10-03. This envelope reports **measured** state only. Anything
not measured below is a blocker, not a claim.

## Verified today (SwiftShader software rendering, headless Chrome 154)

- All 8 regression suites exit 0 with 0 fail / 0 skip: alpha (25 checks),
  imperium, probe, rounds, roster, recovery, pool, obstacles.
- Golden fingerprint `a80212f3…4ca4d0` bit-identical (forced-CPU scenario).
- Both entrypoints (`modular/` + built monolith) pass `regress_alpha`
  (see release evidence in CHANGELOG; procedure in `docs/RELEASING.md`).
- Reproducible build: `build_monolith.py --check` exit 0 + committed
  `tools/build_manifest.json` checksums.
- Fixed `1/60` timestep, production governors (500/1,000) unchanged, no
  silent caps, ordered gameplay preserved.

## Not verified (alpha blockers)

- [ ] **Hardware-GPU run.** Zero hardware numbers exist. Required: repeat
      the suite battery + fixtures on the plan §4.3 machines (Windows
      RTX 5070, AMD mini PC, Apple Silicon Mac, plus a low-end target),
      labeled hardware, before any advertised tier.
- [ ] **Save/load round-trip** (needs VF-020 `SaveCodec`).
- [ ] **Packaged install/start/update test** (needs VF-032 + VF-031 parity).
- [ ] **Sustained soak** (long campaign/thermal; `tools/longrun_alpha.mjs`
      exists but its results are not yet part of a release gate).
- [ ] **License choice + public-source checklist** (`LICENSE_DEFERRED.md`).

## Provisional targets (not results)

Release-candidate tier: 1,000 ship actors / 5,000 ordnance sustained at
60 FPS with sim ≥0.98× at 1× (plan §3). The tier and hardware profile are
selected **after** the first hardware measurements. If hardware says 30 FPS
on the reference machine, the honest 30-FPS profile ships — fidelity is
never lowered silently to hit a number.

## No-release-blocker rule

A repeatable crash, state corruption, disappearing units, unbounded memory
growth, or event-buffer drop in any supported scenario blocks alpha,
regardless of FPS.
