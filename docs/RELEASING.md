# Releasing (VF-031 procedure + distribution stages)

## Reproducible build

```bash
python tools/build_monolith.py --check                      # gate: stale? exit 1
python tools/build_monolith.py                               # rebuild artifact
python tools/build_monolith.py --manifest tools/build_manifest.json
```

- Default output is byte-identical on Windows and Unix (LF-normalized I/O,
  fixed input order from the builder's INPUTS table).
- The manifest (`tools/build_manifest.json`) records a SHA-256 checksum for every
  input read by the builders — `modular/index.html`, every inlined stylesheet and
  script, the engine build manifest and its inputs, and the Rust/WGSL build inputs
  added by `tools/verify_build_inputs.mjs` — plus the output artifact. Regenerate
  with `python tools/build_monolith.py --manifest tools/build_manifest.json`; the
  current input count is the number of keys under `inputs` in that JSON.
- Never hand-edit `Voidfront_Ancients_Ascendant.html`.

## Archived evidence

Bulk historical performance evidence (558 JSON files) moved on 2026-10-24 to the
Release asset `perf-evidence-removed-2026-10-24.tar.gz`, with
`perf-evidence-removed-manifest.json` listing per-file hashes. Docs that cite an
archived filename keep the filename as inline code and link here.

## Current validation entrypoints

Use `npm --prefix tools run test:compatibility` for pinned archive/standalone
continuation gates and `npm --prefix tools run test:release` for the complete
software battery, including the 900-second soak. The runner prepares references,
manages servers and keeps browser jobs serial. Inspect the exact matrix with
`node tools/run_tests.mjs release --list`; listing is not validation. See
[README](../README.md#test) and [current status](VF_STATUS.md) for GPU-required mode
and hardware qualification limits. Exact completed runs are recorded in
[VF-060 verification](VF060_VERIFICATION.md), not inferred from command availability.

## Both-entrypoints gate (VF-031)

`modular/` (via `node tools/serve.mjs 8742`) and the built monolith (served
as `index.html` from a scratch copy) must pass the same fixtures. Procedure:

```bash
node tools/serve.mjs 8742              # foreground; kill when done
node tools/regress_alpha.mjs          # modular entrypoint
# serve a scratch copy of the monolith as index.html on another port,
# then with VF_BASE_URL pointed at it:
VF_BASE_URL=http://127.0.0.1:<port>/ node tools/regress_alpha.mjs
```

This two-entrypoint alpha check is a focused parity diagnostic, not the complete
current release matrix. Require no failures, account for every capability skip,
and use `VF_REQUIRE_GPU=1` when GPU coverage is required. The standalone build
must also pass `build_monolith.py --check`; the compatibility/release profiles
provide the wider source-bound continuation and functional evidence. Monolith-only deviations are builder
bugs, not game bugs — fix the builder.

## Desktop packaging (VF-032, packaging only)

`electron/` is a thin wrapper: same game, minimal host code, security-first
defaults (context isolation, sandbox, restricted navigation, limited IPC).
Packaging makes no speed claim — benchmark the packaged runtime separately
from the browser (see `electron/README.md`). Ship only tested OS packages;
label unsigned previews honestly. `SaveCodec` and portable saves are implemented; use the existing format rather
than a separate desktop-only state model. Install the pinned desktop graph with
`npm ci --prefix electron` and run `npm run test:policy --prefix electron` before
local packaging. `npm run package --prefix electron` creates an unsigned directory;
`npm run package:archive --prefix electron` creates an unsigned archive for the
current platform with publication disabled. These are local development artifacts,
not signing, distribution, auto-update or cross-platform qualification evidence.
See `electron/README.md` for completed checks and platform limits.

## Distribution stages

- **Preview:** stable functionality, documented hardware-tested envelope,
  diagnostics, known issues. Source release may precede desktop packaging
  once the `LICENSE_DEFERRED.md` checklist passes.
- **Alpha:** clean install, repeatable build (`--check` + manifest),
  functional CI, regression fixtures, versioned saves (VF-020), sustained
  combat testing for the advertised tier (`docs/ALPHA_ENVELOPE.md`).
- **Beta:** qualified large-battle backend, longer campaign/thermal tests,
  migration stability, packaging/update tests.
- **1.0:** frozen support envelope, no blocking corruption or
  disappearing-unit issues, documented recovery, contribution workflow,
  core gameplay/tutorial complete.

Not prerequisites for the first release: multiplayer, Steam integration, a
mod scripting engine, a mobile port, a new campaign generator.

## Standing prohibitions

No history rewrite, no publication, and no license change without explicit
owner instruction. Code-sign/notarize where appropriate; never assume
browser success proves installer/update success.
