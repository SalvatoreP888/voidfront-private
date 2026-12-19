# tools/perf_evidence

Small suite-produced performance outputs that ship with the repo. The 31 JSON
files kept here are current inputs/outputs of the perf suites; nothing in this
directory is read by code or CI (CI only uploads freshly generated files).

The 558 historical JSONs that used to live here were moved to the
v2026.10.24 Release asset `perf-evidence-removed-2026-10-24.tar.gz`, with a
per-file manifest in `perf-evidence-removed-manifest.json`.
