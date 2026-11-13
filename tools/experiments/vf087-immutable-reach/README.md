# Rejected immutable reachability prototype

Prototype commit: `cd119772d63f79fec74c4467a9e0e6dbdc11fed8`. It retains packed protocol 4 and caches
reachability through explicitly immutable asset entries, following mutable
boundaries normally and invalidating after member-edge changes. It passes
2,408 exact packet/getter-order comparisons and all five 64-ship full-graph
checkpoints, including property order and descriptors.

Five fresh-page 1,024-ship pairs preserve identical full saved futures. Three
raw snapshot medians are worse, retained worker heap rises overall and CPU
calibration fails. There is no adoption, CPU/FPS or memory improvement claim.
The implementation and its worker option are absent from production.

Run the pinned codec differential from the repository root:

```sh
node tools/experiments/vf087-immutable-reach/differential.cjs
```

Full game reproduction requires private history at the prototype commit, the
pinned dependencies and that commit's `packed,islands` paired runner. It uses
`?transport=islands-v1`; this option is intentionally absent from the shipping
main branch. Original sources, raw paid-combat runs and the actor-read audit
remain in the verification package. No historical goldens are repinned.
