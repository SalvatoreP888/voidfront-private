# Secret / history audit (VF-030)

Date: 2026-10-03. Method: pattern sweep over first-party sources
(`modular/`, `tools/*.mjs`, `tools/*.py`, `Voidfront.cmd`) for
`password|passwd|api[_-]?key|secret|token|private[_-]?key|BEGIN … PRIVATE KEY`,
plus author/URL review over all 28 commits. `node_modules/` hits are
third-party test tooling (gitignored, not shipped) and were excluded.

## Findings

- **No credentials, API keys, private keys, or tokens.** The only `token`
  hits in `modular/js/03-main.js` are an in-memory async-generation counter
  (`graphics.token`, `simulation.token`) used to invalidate stale backend
  probes — not a credential.
- **Authors:** single author `SalvatoreP888 <…@users.noreply.github.com>`
  across all commits. No personal emails or PII in history.
- **URLs in code:** only public specification/reference links
  (`gpuweb.github.io`, `red3d.com`, `box2d.org`, `arxiv.org`, two public
  GitHub research repos cited in comments) plus `127.0.0.1` loopback. No
  private endpoints, no internal hosts.
- **Plan docs** reference the owner's own private repo
  (`github.com/SalvatoreP888/voidfront-private`) as evidence pins. That is
  expected pre-publication; confirm before making the repo public whether
  those pins stay (they 404 for outsiders) or are reworded.
- **Ignored paths verified:** `tools/node_modules/`, `_scratch/`, `.audit/`,
  `.hermes/` are gitignored and carry no tracked secrets.

## Standing rule

Re-run this sweep before any visibility change. Do not publish or rewrite
history without explicit owner authorization (see `SECURITY.md`).
