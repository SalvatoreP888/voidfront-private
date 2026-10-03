# License — DECISION DEFERRED (not a license)

There is **no `LICENSE` file in this repository yet**. Nothing here is
licensed for redistribution. Do not add one, do not publish, and do not
rewrite history without explicit owner instruction.

## Owner decision required: MIT vs GPLv3

The master plan (§14) proposes two candidates with different objectives
(see <https://choosealicense.com/>):

- **MIT** — simple permissive default. Allows closed-source redistribution
  of the game and derivatives. Least friction for players, packagers, and
  contributors who want maximum reuse.
- **GPLv3** — copyleft. Requires source availability when distributing
  covered derivatives. Keeps the game and its derivatives open; more
  obligations for anyone shipping modified builds (including desktop
  packages).

This is a deliberate owner choice, not an engineering default. The agent
working VF-030 must not pick unilaterally.

## When the owner decides

1. Add the chosen license text as root `LICENSE` (verbatim, unmodified).
2. Update `tools/package.json` `license` field if a JS package publishes
   under it (currently placeholder `ISC` — see `docs/DEPENDENCY_AUDIT.md`).
3. Record asset/documentation exceptions here (art, fonts, third-party
   snippets with their own terms) if any are not covered by the main license.
4. Complete the public-source readiness checklist below, then date and sign
   this file's replacement.

## Public-source readiness checklist (VF-030 gate)

- [ ] License chosen by owner; root `LICENSE` added verbatim.
- [ ] `README.md`, `CONTRIBUTING.md`, `SECURITY.md` present and accurate.
- [ ] Architecture / performance / fidelity / release docs present
      (`docs/ARCHITECTURE.md`, `PERFORMANCE.md`, `FIDELITY.md`, `RELEASING.md`).
- [ ] Issue templates + functional CI workflow present (`.github/`).
- [ ] Dependency audit current (`docs/DEPENDENCY_AUDIT.md`): every bundled
      and tooling dependency named with its license and obligation.
- [ ] Asset provenance reviewed: all art/audio/fonts either original or
      redistributable under the chosen license.
- [ ] History swept for credentials, private URLs, and personal data
      (`docs/SECRET_AUDIT.md`); publication explicitly authorized.
- [ ] No history rewrite performed as part of cleanup (sweep first, then a
      single authorized visibility change — never rewrite published history).
- [ ] Alpha envelope published from measured runs (`docs/ALPHA_ENVELOPE.md`);
      hardware runs labeled hardware, SwiftShader runs labeled software.
