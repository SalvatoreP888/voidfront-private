# Rejected presentation graph links

The fixed prototype replaces private numeric child IDs with direct row links
and deduplicates reachability enqueueing. It preserves 2,408 complete packets,
getter order, decoded aliases and all four codec modes against exact merged
commit `5b8cfc3fffa0a6a6986096ba429df0273468df4d`. The synthetic retained cases
remove about 190,000 Map.get calls over 602 frames.

Five fresh-page paired 1,024-ship comparisons preserve one identical full saved
future, RNG and solver. Raw snapshot medians are 147.2 ms for the predecessor
and 164.6 ms for the prototype. Four of five raw pair medians are worse; CPU
calibration spread is 82.2% against an unchanged 18% gate. Timing cannot
establish a causal regression or a gain. No repeatable memory gain is shown.
The prototype is rejected from production rather than promoted on operation
counts. No physics, gameplay, actor coverage or goldens change.

Prototype commit: `bf406c52b1e2485e58eeb48d2f918ac3ee7df43a`. Its source and generated bundle remain
in private Git history; `differential.cjs` loads both exact bundles from Git.
Run from the repository root:

```sh
node tools/experiments/vf087-graph-links/differential.cjs
```

Raw paid-combat comparisons and the preceding source-mapped profile are under
`_scratch/vf087` in the verification package. They are cloud diagnostics, not
named-hardware or FPS qualification.
