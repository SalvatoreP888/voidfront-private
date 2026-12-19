# perf fixtures (VF-003) — `tools/perf_fixtures.mjs`

> Scope note: this document describes `tools/perf_fixtures.mjs` (VF-003). The
> frozen fixtures consumed by regression suites live in `tools/fixtures/`
> (`vf045-kernels.mjs`, `vf055-scan-target.cjs`, `vf056-flat-scan-target.cjs`,
> `vf056-steering-kernel.ts`, `vf061-fighter-goals.js`).

Deterministic performance fixtures + evidence recorder. Game code untouched:
it only drives existing hooks (`__test.pause/step/spawn/damageHull/bench/state`,
`__graphics`/`__compute` status) plus the real faction `<select>`s and `#reset`.

## Run

```sh
node tools/serve.mjs            # game server (separate shell)
node tools/perf_fixtures.mjs [fixture] [baseUrl] [--chrome=PATH] [--repeat=N]
```

`fixture`: `opening` | `dense-fleet` | `projectile-heavy` | `machine-production` |
`destruction` | `all` (default). `baseUrl` defaults to `VF_BASE_URL` (or
`http://127.0.0.1:<VF_PORT>/`, `VF_PORT` default 8742).
`--chrome` overrides the Chrome path (`CHROME_BIN` env preferred per
`tools/harness.mjs`, `CHROME` also accepted); `--repeat`
overrides the 3 samples per fixture (`VF_REPEAT` env also works).

Do NOT run full browser passes casually — the orchestrator schedules them.
`node --check tools/perf_fixtures.mjs` validates syntax without a browser.

## Fixtures

| fixture | setup |
|---|---|
| `opening` | aegis vs xenohive, reset, 300 steps, bench(600,180) |
| `dense-fleet` | 9 capitals + 24 fighters per team at fixed coords, 600 steps, bench(600,180) |
| `projectile-heavy` | opposing battleships ~1400 apart + attack orders, step until rounds > 100 (cap 2400), bench(400,120) |
| `machine-production` | enemy `machine` via select + team-1 carrier, 1800 steps for production waves, bench(600,180) |
| `destruction` | close battleship duel + 20000-energy `damageHull` hits, 600 settling steps, bench(600,180) |

Every sample re-runs setup from `#reset`, so all samples share one deterministic
start. Stats are min/median/max only — never p99 from 3 samples.

## Stage stats (opt-in recorder)

When the app build exposes the opt-in stage recorder (`vf().__test.perf`), each
fixture's measurement phase is recorded: `perf(true)` arms it before the REPEAT
benches (enables + resets counters), the raw `perf()` report is fetched after
them, then `perf(false)` disarms it so normal runs pay nothing. The report is
stored verbatim as `evidence.stageStats[<fixture>]` — the raw recorder object
(`enabled`, `cap`, `requested`, `actual`, `stages` with per-stage `{count, n,
totalMs, p50, p95, p99, max}` over `step`, `frameSteps`, `computeTick`,
`hostPrepare`, `pack`, `motionAwait`, `apply`, `validate`, `flushTopology`,
`flushDamage`, `updateRounds`, `updateWrecks`, `renderScene`, `endFrame`,
`updateHUD`, plus the `safetyRepair` counter). The harness never recomputes
percentiles — p50/p95/p99 are recorder-computed or absent. If the hook is
missing (older build), stage stats are skipped with a note and the run proceeds
normally.

**Software vs hardware:** stage timings inherit the backend honesty note below.
Under headless Chrome + SwiftShader they are SOFTWARE numbers, never hardware
performance. Any hardware claim requires a verifiably physical GPU run.

## Honesty notes (also stamped into every evidence file)

- **Seed:** `reset()` reseeds to 79321; no hook sets an arbitrary seed.
  `seed.controllable` is recorded as `false`.
- **Backends:** requested vs ACTUAL render/compute backends recorded separately
  from `__graphics.status()` / `__compute.status()`.
  Headless + SwiftShader = software. Software-flag runs are NOT hardware GPU
  evidence — never present them as hardware performance. This applies to every
  number in the file, including `stageStats` stage timings and percentiles:
  label them SOFTWARE unless the run verifiably used a physical GPU.
- Evidence: one JSON per run in `tools/perf_evidence/<YYYYMMDD-HHMMSS>-<commit>.json`
  with the full VF-003 schema: commit hash + dirty flag, browser version +
  userAgent, requested vs actual viewport, DPR, requested vs ACTUAL backends,
  seed value + honesty note, per-fixture settings, ship/round/wreck populations,
  3× raw sample arrays with min/median/max (never p99), raw per-fixture
  `stageStats` recorder reports (when the opt-in hook exists), and console/page
  errors.
- Exit code is 1 if any fixture threw or any console/page error fired
  (same policy as `perf_bench.mjs`).
