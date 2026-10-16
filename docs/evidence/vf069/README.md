# VF069 raw qualification evidence

Runtime `2ea1bbb944d263b38084fcbce2d8582996c8f76d`, verification harness
`892c740db3aa02e876d5149f9c5ef0b03c01220c`, reference VF068
`db27ba8234ef04832a5e94d0d8e3efa91b683525`.

- [Qualification](qualification.json): all 168 required suite commands/outcomes,
  both actual 900-second soaks, source bindings and separate platform negatives.
- [Benchmark summary](summary.json): all four schema-2 matrices, every pair,
  adverse timings, batch means and actual live-frame distributions.
- [Playtest](playtest.json): six visually reviewed modular/standalone PNGs and
  the actual armada UI suites. PNGs are inside the archive.
- [Receipt](receipt.json): complete per-file and per-chunk SHA-256/size inventory.
- [Reconstruction](reconstruction.json): independent verification of all 1,082
  archived files and byte-identical qualification/summary/playtest sidecars.

The archive is 79,242,738 bytes in ten ordered parts, each at most 8 MiB.
It contains complete final reports, compressed reference checkpoints, CDP
profiles, source/harness/shader/data bytes, screenshots, release logs and both
endurance reports. It also retains earlier failed/adverse/interrupted attempts,
including the stale strict source matcher and the GC oracle's original failure.
The failed/interrupted first release remains failed; the fresh final release
passes all 168 required suites. Pinned historical source trees can be recreated
from their Git references and are omitted from duplicated runner archives.

From the repository root, reconstruct into a new directory using Python's
standard library:

```bash
python docs/evidence/vf069/reconstruct.py /tmp/voidfront-vf069-restored
```

The destination must not exist. The script checks chunk/archive/file sizes and
hashes, rejects unsafe or duplicate entries, and verifies every file before
writing. On Windows, choose a new local destination path instead of `/tmp/...`.
`SHA256SUMS` also covers all package files except itself.

Schema-1 debug-hook timings include per-tick HUD synchronization and are not
pure physics measurements. Schema-2 raw-loop values are batch means, not
individual-tick percentiles. Instrumented CDP timings are diagnostic only.
Live wall windows may end at different simulation ticks and therefore different
actor/ordnance loads; raw counts and actual simulation rates remain recorded.

All timings are managed Linux CPU/Canvas observations. Three optional GPU
assertions skip, the physical GPU probe has no native adapter, and Windows CI
executes zero steps because of billing/spending limits. The pinned historical
Linux golden audit remains a separate unchanged negative. Portable-restoration
particle pixels are not exact; complete physical state, future/RNG and tactical
minimap assertions pass. See [verification](../../VF069_VERIFICATION.md) for the
precise scope and rollback.
