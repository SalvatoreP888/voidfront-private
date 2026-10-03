# Releasing (VF-031 procedure + distribution stages)

## Reproducible build

```bash
python tools/build_monolith.py --check                      # gate: stale? exit 1
python tools/build_monolith.py                               # rebuild artifact
python tools/build_monolith.py --manifest tools/build_manifest.json
```

- Default output is byte-identical on Windows and Unix (LF-normalized I/O,
  fixed input order from the builder's INPUTS table).
- `tools/build_manifest.json` is the committed parity record: SHA-256 of the
  6 inputs + output hash. Regenerate it with every release commit; `--check`
  in CI rejects a stale artifact or a stale claim.
- Never hand-edit `Voidfront_Ancients_Ascendant.html`.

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

Both runs green with 0 fail / 0 skip, plus `build_monolith.py --check`
exit 0, is the release-parity evidence. Monolith-only deviations are builder
bugs, not game bugs — fix the builder.

## Desktop packaging (VF-032, packaging only)

`electron/` is a thin wrapper: same game, minimal host code, security-first
defaults (context isolation, sandbox, restricted navigation, limited IPC).
Packaging makes no speed claim — benchmark the packaged runtime separately
from the browser (see `electron/README.md`). Ship only tested OS packages;
label unsigned previews honestly. Save integration waits on VF-020
`SaveCodec`; until then the package must not design around unsaved state.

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
