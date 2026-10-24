# docs/evidence

Verification stubs for the historical vf067/vf068 evidence bundles. The chunk
files (`evidence.tar.gz.part*`) were moved to the v2026.10.24 Release assets
`vf067-evidence.tar.gz` and `vf068-evidence.tar.gz`, plus 3 vf067 sidecar
assets (`vf067-merge-readiness.tar.gz`, `vf067-windows-38343240292.tar.gz`,
`vf067-windows-receipt.json`).

`vf067/` and `vf068/` still carry `receipt.json`, `reconstruct.py` and
`SHA256SUMS`, so anyone can re-verify a downloaded asset: reassemble with
`reconstruct.py` and check `sha256sum` against the receipt's archive hash
(`archiveSHA256` for vf067, `archive.sha256` for vf068).
Release-wide hashes are in `docs/evidence/SHA256SUMS.release`.
