# Security policy

## Supported versions

Pre-release software. Only the latest `main` receives fixes; there are no
supported older releases yet.

## Reporting a vulnerability

Report privately to the repository owner (see `.github/ISSUE_TEMPLATE/` for
the public bug channel — **do not** file vulnerabilities as public issues).
Include: affected commit, reproduction steps, and whether the packaged
(Electron) build, the browser build, or both are affected.

## Desktop-packaging posture (VF-032)

The Electron scaffold follows Electron's security guidance:

- Context isolation on, sandbox on, remote module off.
- No Node integration in the renderer; renderer ↔ main communication only
  through an explicit preload bridge (`electron/preload.js`).
- Navigation restricted to the bundled game; no arbitrary remote content.
- No production `--no-sandbox` shortcut; no exposed filesystem bridge beyond
  what save/load needs (and save/load itself waits on VF-020 `SaveCodec`).

## History review

Before any visibility change (private → public), the owner must complete the
checklist in `LICENSE_DEFERRED.md`, including the credential/secret/PII sweep
recorded in `docs/SECRET_AUDIT.md`. Do not publish or rewrite history without
explicit owner authorization.
