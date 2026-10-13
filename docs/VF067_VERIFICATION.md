# VF067 — source-bound software qualification

The final runtime passes the required software release gates and the source-matched CPU matrix. This record separates passing checks, historical failures, adverse timings and hardware limits. The [battle lifecycle guide](VF067_BATTLE_LIFECYCLE.md) explains the player-facing changes.

## Final runtime and release result

The complete `release` run at **`fa6f06e54531ab730cdbb79deeafacf58f955ab9`** finished with exit **0**. The worktree was clean when the runner captured its identity. All **157 required suite invocations passed**; the separate historical golden audit exited **1** with its known Linux fingerprint mismatch. The runner's exact result is `required-gates-passed-with-historical-audit-failure`.

Evidence directory: `_scratch/vf059/test-runs/2026-10-13T03-45-49-477Z-413469`. Start: 2026-10-13 03:45:49.478 UTC. End: 2026-10-13 04:56:58.036 UTC. Its `run.json` records all 158 steps, their command arguments, environment settings, exit codes, timestamps and logs, plus runtime/build source hashes. The software backend policy was CPU/Canvas; hardware GPU qualification was not requested.

The standalone HTML SHA256 recorded by the release is:

```text
f7be37fbfcd53575dad78b1ea2c2272ef2aa34f575eb837727969db7bf6fe711
```

The final performance snapshot identifies the same runtime commit and standalone hash. Its candidate-manifest SHA256 is `dfbb3d887dd114933c640350c6b089492fb7299a4c06e6e33cae47450ffd6ac7`. Its preparation, lock-acquired, matrix-completed and packaging source gates all passed. Every copied runtime byte, live source input, shared harness and frozen reference remained matched.

| Manifest membership | Required invocations | Historical audits | Covered by the completed release union |
| --- | ---: | ---: | --- |
| Core | 59 | 0 | Yes |
| Smoke | 82 | 0 | Yes |
| Compatibility | 42 | 1 | Yes |
| Release | 157 | 1 | Yes |

These are overlapping profile memberships, not four separately executed profile commands. The completed release executed the manifest's deduplicated union once. Invocation counts are not individual assertion counts. The evidence supports these specific required gates; it is not a claim that every possible regression or hardware configuration has been tested.

## Real wall-clock soaks

Both final soaks began with **2,000 physical ships**, used actual **CPU simulation and Canvas rendering**, and completed **30 real wall-clock windows** with their normal RAF simulation, production and relief waves. Both reported `completed:true`, `fails:0`, `skips:0`, no fatal error, finite live state and exact roster checks. Their elapsed simulation time is reported separately from wall time.

| Final soak | Wall seconds | Simulated seconds | Final live actors | Final physical wrecks | Outcome |
| --- | ---: | ---: | ---: | ---: | --- |
| Mixed / Aegis–Xenohive | 900.124084989 | 219.28333333339998 | 1,672 | 98 | Completed, 0 failures, 0 skips |
| Conclave–Sporehost | 900.1834638980001 | 238.75000000008214 | 1,616 | 548 | Completed, 0 failures, 0 skips |

Reports: `battle-soak-vf_soak_output.json` and `sci-fi-soak-vf_soak_output.json` in the final release directory. Both retain every time window, actual backend readbacks, native-kernel diagnostics, physical activity, production/relief evidence, source hashes and continuation results. These changing workloads are long-run behavior checks and diagnostics, not matched-pair throughput measurements or a proof about memory leaks.

Both soaks restored the complete saved state exactly, then reproduced the complete ordered **120-tick future and tactical minimap**. Their continuation checks reported finite state, the expected V3 factions and no roster mismatch. **Portable battlefield pixels were unequal in both reports** (`portableBattlePixelsEqual:false`), reflecting the existing save format's transient visual particles/presentation clocks. Battlefield pixel equality is therefore not claimed; minimap and saved-state equality are separate verified facts.

| Soak | Exact saved/loaded SHA256 | Exact control/replay future SHA256 |
| --- | --- | --- |
| Mixed | `a4c7677adcbcaf14d2ac61dc7c4f584f2c43290c297d2de8edb76195e10a9f61` | `103ffee190f9935a96afc2406bec6f50c2106fea2ba12f62015b644e0b1bba17` |
| Conclave–Sporehost | `fdaf739824d087684c670709d9697c19bb890dfae5bc589825c6fbc888bb5484` | `82044a2cad51b3ab08e38e6e44194ac00f4ac7ab53141153478329394311c398` |

## Historical negative and earlier failures

The historical golden audit runs a frozen historical reference against its existing recorded expected fingerprint. In the final Linux run, actual `bdf78c316f3d14a3cf746a399ad7f7b122e8fe588334aea6b20d536f931a3be5` differs from expected `a80212f3907adca4b8972b58666e7c5f7ec482a518ce158d2196152674dca4d0`. `historical-golden.log` retains the field differences and exit 1. This remains a failed audit, excluded from the 157 required passes; it was not converted into a passing assertion.

Earlier runs remain part of the evidence:

- Release 1, `2026-10-13T02-48-16-976Z-385761`, stopped with exit 130 after 75 recorded steps. Its nonzero steps included the three pure harness contexts listed below, `expansion_hardening` and `sci-fi-fleets`. It is not a completed release qualification.
- Release 2, `2026-10-13T02-55-57-908Z-390279`, stopped with exit 130 after 157 recorded steps. `pure-discarded_goals` failed with `ReferenceError: arenaActive is not defined`; `pure-compact_fighter_tactics` failed with `ReferenceError: legacyPilotCombatGoal is not defined`; `pure-fighter_fragment_conservation` failed with `ReferenceError: spentHulksEnabled is not defined`. These were real failures in the old extracted-function harness contexts, which lacked the newly referenced globals/helpers. The corrected contexts passed in the complete final release; the original failed logs remain preserved.
- Release 2 also retains the separate historical golden failure and an interrupted `battle-soak` that exited 1. Its report has `completed:false`, one recorded window, about **60.005551052 aborted wall seconds**, and a detached-frame error. Its second soak was unrun. It must not be described as a 900-second pass or as all functional checks passing.
- Targeted arena run `2026-10-13T02-37-40-079Z-381780` passed 168 checks in each build. Lifecycle run `2026-10-13T02-53-40-485Z-389517` passed the two 77-check lifecycle cases and two 32-check expansion cases. The later arena-v2 run `2026-10-13T03-44-17-575Z-412795` passed **184 checks in each build**. These are prior targeted results, retained separately from the complete final release.
- `_scratch/vf067/agents/astra_perf_final/UNRUN.json` records cancellation before lock acquisition, exit 143 and no browser measurement. It contributes no benchmark samples or qualification. The source-preparation record remains evidence of preparation only.
- The earlier failed `pushdown-ab` experiment failed its source-immutability check. The missing mutated source version is identified explicitly; raw failed data is retained. Completed older performance experiments retain their actual frozen source identities and adverse samples rather than being relabeled as final-source results.

## Final-source CPU matrix

The final matrix completed **60 samples and 368/368 checks**, with zero browser errors. It includes 60 complete ordered initial/future state, RNG and battlefield/minimap comparisons; 60 actual served-source byte checks; and 60 native-kernel readiness, memory and execution checks. It used five alternating matched pairs for each of six scenes, 60 warmup ticks, 120 measured ticks and 40 paused render calls. Managed Linux reported AMD EPYC 9V74 and five logical CPUs, Chrome 154.0.8037.57, CPU compute and Canvas rendering. WebAssembly is CPU execution.

Both variants loaded the same frozen `8ba562c` checkpoint, with `capitalAdvance` and `spentHulks` absent and no arena. These measurements isolate compatible query work in the final runtime; the new capital, retirement and arena rules are covered separately by release and soak checks. No actor cap or lower simulation cadence was introduced.

Times are milliseconds. Medians below are medians of the five run means; positive percentage changes are adverse.

| Scene | Tick reference → candidate | Change | Paused render reference → candidate | Change |
| --- | ---: | ---: | ---: | ---: |
| Synod / Dominion, 2,000 dense | 57.421 → 41.325 | -28.03% | 12.017 → 12.458 | +3.66% |
| Synod / Dominion, 1,000 dense | 29.073 → 21.695 | -25.38% | 10.523 → 10.335 | -1.78% |
| Synod / Dominion, 2,000 distributed | 62.798 → 46.533 | -25.90% | 9.765 → 9.985 | +2.25% |
| Free Worlds / Sporehost, 1,000 dense | 13.026 → 13.705 | +5.21% | 7.033 → 6.835 | -2.81% |
| Free Worlds / Sporehost, 2,000 distributed | 29.620 → 27.637 | -6.70% | 7.025 → 7.068 | +0.60% |
| Conclave / Synod, 2,000 distributed | 35.432 → 36.103 | +1.89% | 9.040 → 9.520 | +5.31% |

Pooled tails use the nearest-rank quantile across all measured calls per variant (600 tick calls and 200 render calls per case). They are stage measurements, not complete-frame timings.

| Scene | Tick p95 / p99, reference → candidate | Render p95 / p99, reference → candidate |
| --- | --- | --- |
| Synod / Dominion, 2,000 dense | 74.4 / 88.1 → 57.0 / 67.4 | 35.3 / 41.2 → 38.7 / 49.9 |
| Synod / Dominion, 1,000 dense | 38.5 / 46.3 → 30.7 / 42.3 | 40.7 / 50.4 → 40.5 / 42.8 |
| Synod / Dominion, 2,000 distributed | 85.1 / 101.2 → 64.0 / 78.4 | 41.8 / 45.8 → 41.7 / 44.2 |
| Free Worlds / Sporehost, 1,000 dense | 20.4 / 25.3 → 20.7 / 24.9 | 36.1 / 41.4 → 36.1 / 40.3 |
| Free Worlds / Sporehost, 2,000 distributed | 43.6 / 52.6 → 42.9 / 51.0 | 40.0 / 43.1 → 38.6 / 45.7 |
| Conclave / Synod, 2,000 distributed | 51.1 / 60.7 → 50.5 / 61.6 | 42.5 / 60.2 → 43.7 / 61.0 |

Synod/Dominion has a repeatable CPU gain across its three tested layouts: every paired tick mean improved. Other matchups are mixed; there is no dependable general speedup claim. Free Worlds 1,000 dense has a **+5.21% adverse median tick result**, and Conclave/Synod has **+1.89% tick / +5.31% render** medians. A Synod/Dominion render pair worsened **38.70%**, and a Free Worlds tick pair worsened **21.12%**. All 30 pair means, deltas and final actor counts remain in the [derived results](VF067_PERFORMANCE_RESULTS.json), with full individual timings in the durable raw report. The earlier render-only and micro-optimization experiments were not adopted after mixed or adverse results.

These CPU ticks and paused render calls do not establish full-frame throughput, native GPU performance or gaming-hardware 60 FPS. The two real-time software soaks advanced only 219.283 and 238.750 simulated seconds over 900 wall seconds; they are endurance checks, not 60 Hz qualification. The [next performance plan](VF067_NEXT_PERFORMANCE_PLAN.md) starts with re-profiling the remaining movement, traversal and allocation costs.

## Durable evidence and reproduction

The [content-addressed receipt](evidence/vf067/receipt.json) binds **1,233 original paths to 855 unique objects**, including exact source/harness inputs, raw reports, checkpoints, screenshots, logs, all adverse pairs and earlier failed/interrupted runs. Eight chunks preserve **63,574,435 compressed bytes**; seven are 8 MiB and the final chunk is 4,854,179 bytes. The complete package is 64,015,589 bytes. [SHA256SUMS](evidence/vf067/SHA256SUMS) records every chunk, receipt and decoder.

Combined archive SHA256: `cc673fb41b0cec3e02bf151ee6bb05bb13d4eb88aaccbf1e6fdf3806e52eb7f1`. Receipt SHA256: `0f8a7d379a4adfd2c4353b32337209411b125b4ff0def66c26964ad20ab72e4f`.

The independent standard-library decoder verifies chunk/archive/object hashes and safe paths before restoring files; it refuses an existing destination. Actual reconstruction verified all 1,233 original bindings and 825 replay bindings. Replay materialization requires the recorded repository history and pinned tools dependencies for the original browser harness.

```bash
python3 docs/evidence/vf067/reconstruct.py /tmp/voidfront-vf067-evidence --materialize-replays
```

Final original records are restored under `_scratch/vf059/test-runs/2026-10-13T03-45-49-477Z-413469` and `_scratch/vf067/agents/astra_perf_final_v2`. The latter includes `results/report.json`, `summary.json`, `FINDINGS.md`, all four `source-gates.jsonl` records, source inventories, checkpoints and the executed harness. Failed mutated-source evidence remains explicitly incomplete; the cancelled matrix remains UNRUN. Neither supplies current qualification.

## Platform status

Windows run [38343240292](https://github.com/SalvatoreP888/voidfront-private/actions/runs/38343240292) completed successfully on head `fa6f06e`. Its PR synthetic merge commit was `6e0203d`; actual downloaded content hashes match all 39 modular scripts, the modular entry, all 46 standalone inputs and the final standalone hash above. The downloaded source records agree before and after execution.

Both builds pass **184 arena, 54 capital and 77 lifecycle checks**, with zero failures/skips; the pure capital contract contributes 19 further checks. The actual Windows soak completed **900.1189373 wall seconds / 145.1000000000076 simulated seconds**, beginning with 2,000 ships, zero failures/skips/errors, and exact saved-state, ordered 120-tick future and minimap continuation. Portable transient battlefield pixels differ here too. Its historical golden audit actually returned `ok:true` and the recorded expected fingerprint; this does not erase the separate Linux negative.

The workflow omitted `_scratch/vf067-ci/` from artifact upload paths. Those six feature JSON reports were therefore unavailable; feature counts and outcomes were recovered from the full Actions log rather than claimed from missing uploaded JSON. This verification commit adds the missing upload directory for future runs, without changing runtime code. The [derived Windows verification](VF067_WINDOWS_VERIFICATION.json) records source hashes, exact outcomes and this limitation. A [separate Windows evidence receipt](evidence/vf067/windows-receipt.json) binds the compressed full Actions log, API metadata and downloaded raw soak/standalone source reports; the original Linux CAS package remains unchanged. No future workflow run or hardware frame-rate result is claimed.

## Merge follow-up

A later Windows run, [38352278885](https://github.com/SalvatoreP888/voidfront-private/actions/runs/38352278885), failed on documentation/evidence head `78e2013` during the standalone Shipyard-to-battle-setup transition. Thirteen UI checks passed before its 30-second timeout; remaining specialist/soak/golden steps were skipped, not passed. All six arena/capital/lifecycle reports were successfully retained and passed in this run, confirming the upload-path correction.

The Shipyard harness used a generic “deployed” notice that could accept the previous side's message before the current deployment finished. It now waits for the actual side-specific notice and enabled deployment control, and uses visible locator clicks that wait for stable layout. Every previous assertion remains. Five independent local repetitions of the original UI transition passed; this does not erase the Windows timeout or establish its precise cause.

The corrected harness passes both complete Shipyard suites (**64 checks each**), the exact CPU/ordered-JS host bridge and standalone specialist-registry continuation, plus standalone reproducibility: **five targeted gates**, zero failures/skips/errors. The [merge-readiness record](VF067_MERGE_VERIFICATION.json) and compressed raw supplement preserve execution identities, the changed harness, original failed log and retained feature reports. All runtime/build bytes remain identical to the original qualified `fa6f06e` source. These targeted results do not claim a new full-release or Windows run. PR #7 now targets main and includes the fighter-blaster dependency in its preserved history.

## Rollback

Restore the complete source and generated build at `8ba562cc54e0118ef04d1b45484334524b64c8b2` to return to the pre-VF067 fleet/editor version. Restore `54626a079817853fd0228ffbd40ed90d490e8114` to roll back the fleet rebuild too. Preserve exported saves containing new rule markers, arena-v2 state or large blueprints for a compatible loader. Do not strip markers or hand-edit the generated HTML. Implementation is in reviewable commits `6265d12`, `a045a7a` (CI) and `fa6f06e`; this verification adds no runtime changes.
