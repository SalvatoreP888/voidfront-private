"""Regenerate the self-contained monolith from the modular app.

Voidfront_Ancients_Ascendant.html must stay byte-equivalent in behaviour to
modular/index.html: inline the stylesheets in <link> order and the
scripts in <script> order. Run from the repo root: python tools/build_monolith.py

VF-031 reproducible-build modes (no behaviour change to the default output):

  python tools/build_monolith.py --check
      Exit 0 when the committed monolith is byte-identical to a fresh build;
      exit 1 (naming the stale artifact) otherwise. Used by CI and by the
      "verify, then merge" gate — never hand-edit the monolith.

  python tools/build_monolith.py --manifest tools/build_manifest.json
      Write a JSON manifest of SHA-256 checksums for every build input
      (index, inlined stylesheets/scripts, builder/toolchain scripts, Rust
      sources and Cargo files, WGSL shaders, the engine build manifest and
      its inputs) and the output artifact, plus the builder version. The
      manifest is the artifact-parity record for a release; regenerate it
      per release.

  python tools/build_monolith.py --output _scratch/monolith_test.html
      Write to an alternate path (scratch comparison without touching the
      committed artifact).

Reproducibility notes: all file I/O uses explicit LF newlines
(`newline="\n"`) so a Windows checkout produces byte-identical output to a
Unix one; inputs are inlined in a fixed order from the INPUTS table below,
which matches the replacement tag order in `modular/index.html`.
`--manifest` records builder/toolchain, Rust and WGSL input hashes in
addition to the inlined assets and output artifact. Future bundled-module
inputs (e.g. extracted .wgsl shaders, VF-012) extend the INPUTS table
rather than adding ad-hoc replace blocks.
"""
import argparse
import base64
import hashlib
import json
import pathlib
import re
import sys
import subprocess

BUILDER_VERSION = "fleet-warfare-v1"

ROOT = pathlib.Path(__file__).resolve().parents[1]
INDEX = ROOT / "modular" / "index.html"
OUT = ROOT / "Voidfront_Ancients_Ascendant.html"

# (kind, index-relative path, tag template). Order is part of the artifact.
INPUTS = [
    ("css", "css/05-fleet-warfare.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/01-voidfront.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/02-living-fleets.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/03-v2.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/04-shipyard.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/05-fleet-studio.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/06-catastrophe.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/07-observatory.css", '<link rel="stylesheet" href="{rel}">'),
    ("css", "css/08-living-fleets.css", '<link rel="stylesheet" href="{rel}">'),
    ("js", "js/01-compute.js", '<script src="{rel}"></script>'),
    ("js", "js/02-renderer.js", '<script src="{rel}"></script>'),
    ("js", "js/04-engine-core.js", '<script src="{rel}"></script>'),
    ("js", "js/06-v2-core.js", '<script src="{rel}"></script>'),
    ("js", "js/24-faction-expansion.js", '<script src="{rel}"></script>'),
    ("js", "js/27-frontier-fleet.js", '<script src="{rel}"></script>'),
    ("js", "js/28-prismatic-synod.js", '<script src="{rel}"></script>'),
    ("js", "js/29-obsidian-dominion.js", '<script src="{rel}"></script>'),
    ("js", "js/30-free-worlds.js", '<script src="{rel}"></script>'),
    ("js", "js/31-sporehost-communion.js", '<script src="{rel}"></script>'),
    ("js", "js/32-assimilation-conclave.js", '<script src="{rel}"></script>'),
    ("js", "js/41-grave-tide.js", '<script src="{rel}"></script>'),
    ("js", "js/33-sci-fi-fleets.js", '<script src="{rel}"></script>'),
    ("js", "js/05-save-codec.js", '<script src="{rel}"></script>'),
    ("js", "js/07-v2-assets.js", '<script src="{rel}"></script>'),
    ("js", "js/09-performance-core.js", '<script src="{rel}"></script>'),
    ("js", "js/38-fleet-hulls.js", '<script src="{rel}"></script>'),
    ("js", "js/10-component-core.js", '<script src="{rel}"></script>'),
    ("js", "js/12-battle-pacing.js", '<script src="{rel}"></script>'),
    ("js", "js/13-combat-refinement.js", '<script src="{rel}"></script>'),
    ("js", "js/14-veyra.js", '<script src="{rel}"></script>'),
    ("js", "js/15-frontline.js", '<script src="{rel}"></script>'),
    ("js", "js/16-damage-presentation.js", '<script src="{rel}"></script>'),
    ("js", "js/17-fleet-teamwork.js", '<script src="{rel}"></script>'),
    ("js", "js/18-input-controller.js", '<script src="{rel}"></script>'),
    ("js", "js/19-hud-metrics.js", '<script src="{rel}"></script>'),
    ("js", "js/20-custom-factions.js", '<script src="{rel}"></script>'),
    ("js", "js/21-combat-presentation.js", '<script src="{rel}"></script>'),
    ("js", "js/22-asset-recipes.js", '<script src="{rel}"></script>'),
    ("js", "js/23-art-pipeline.js", '<script src="{rel}"></script>'),
    ("js", "js/24-recipe-loader.js", '<script src="{rel}"></script>'),
    ("js", "js/22d-militia-fighters.js", '<script src="{rel}"></script>'),
    ("js", "js/23-destruction-core.js", '<script src="{rel}"></script>'),
    ("js", "js/25-exotic-arsenal.js", '<script src="{rel}"></script>'),
    ("js", "js/26-catastrophe-presentation.js", '<script src="{rel}"></script>'),
    ("js", "js/34-sci-fi-arsenal.js", '<script src="{rel}"></script>'),
    ("js", "js/35-sci-fi-presentation.js", '<script src="{rel}"></script>'),
    ("js", "js/36-sci-fi-resource-host.js", '<script src="{rel}"></script>'),
    ("js", "js/37-sci-fi-inspector.js", '<script src="{rel}"></script>'),
    ("js", "js/39-capital-tactics.js", '<script src="{rel}"></script>'),
    ("js", "js/40-arena-armadas.js", '<script src="{rel}"></script>'),
    ("js", "js/43-cinematic-art.js", '<script src="{rel}"></script>'),
    ("js", "js/44-battle-audio.js", '<script src="{rel}"></script>'),
    ("js", "js/45-cinematic-engine.js", '<script src="{rel}"></script>'),
    ("js", "js/vendor/rapier2d-0.21.0.js", '<script src="{rel}"></script>'),
    ("js", "js/46-living-physics.js", '<script src="{rel}"></script>'),
    ("js", "js/47-routed-systems.js", '<script src="{rel}"></script>'),
    ("js", "js/48-room-art.js", '<script src="{rel}"></script>'),
    ("js", "js/50-weapon-feel.js", '<script src="{rel}"></script>'),
    ("js", "js/55-layered-damage.js", '<script src="{rel}"></script>'),
    ("js", "js/56-fleet-tactics.js", '<script src="{rel}"></script>'),
    ("js", "js/57-fleet-balance.js", '<script src="{rel}"></script>'),
    ("js", "js/60-engine.js", '<script src="{rel}"></script>'),
    ("js", "js/51-simulation-core.js", '<script src="{rel}"></script>'),
    ("js", "js/52-simulation-host.js", '<script src="{rel}"></script>'),
    ("js", "js/54-frame-wire.js", '<script src="{rel}"></script>'),
    ("js", "js/53-simulation-worker.js", '<script src="{rel}"></script>'),
    ("js", "js/03-main.js", '<script src="{rel}"></script>'),
    ("js", "js/08-v2-ui.js", '<script src="{rel}"></script>'),
    ("js", "js/11-shipyard-ui.js", '<script src="{rel}"></script>'),
    ("js", "js/22-fleet-studio-ui.js", '<script src="{rel}"></script>'),
    ("js", "js/42-observatory.js", '<script src="{rel}"></script>'),
    ("js", "js/49-living-ui.js", '<script src="{rel}"></script>'),
    ("js", "js/58-fleet-warfare-ui.js", '<script src="{rel}"></script>'),
    ("js", "js/59-worker-execution.js", '<script src="{rel}"></script>'),
]

EXTRA_INPUTS = [
    "tools/build_monolith.py",
    "tools/build_engine.mjs",
    "tools/build_simulation_core.cjs",
    "tools/embed_wgsl.mjs",
    "tools/build_rapier.mjs",
    "tools/build_rust_wasm.mjs",
    "rust/Cargo.toml",
    "rust/Cargo.lock",
]


def read_lf(path):
    # Universal-newline read (newline=None): CRLF/CR in a Windows checkout
    # are normalized to \n, so the build is identical on every platform.
    with open(path, "r", encoding="utf-8", newline=None) as f:
        return f.read()


def sha256_text(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def build():
    """Return (html, checksums) where checksums maps rel path -> sha256."""
    checksums = {}
    script_hashes = []
    html = read_lf(INDEX)
    checksums["modular/index.html"] = sha256_text(html)
    for kind, rel, tag_tpl in INPUTS:
        tag = tag_tpl.format(rel=rel)
        assert tag in html, f"missing {'stylesheet' if kind == 'css' else 'script'} tag: {tag}"
        body = read_lf(INDEX.parent / rel)
        checksums[f"modular/{rel}"] = sha256_text(body)
        if kind == "css":
            html = html.replace(tag, f"<style>\n{body}\n</style>")
        else:
            inline = f"\n{body}\n"
            script_hashes.append(base64.b64encode(hashlib.sha256(inline.encode("utf-8")).digest()).decode("ascii"))
            html = html.replace(tag, f'<script data-vf-module="{rel}">{inline}</script>')
    if script_hashes:
        # The self-contained bundle inlines every module as an inline script.
        # Keep the meta CSP strict by allowing exactly these script bodies via
        # their hashes (works from file:// without response headers).
        needle = "script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval' blob:"
        assert needle in html, "index.html CSP script-src policy is missing or changed"
        allowed = " ".join(f"'sha256-{digest}'" for digest in script_hashes)
        html = html.replace(needle, f"{needle} {allowed}", 1)
    extra = list(EXTRA_INPUTS)
    extra += sorted(str(p.relative_to(ROOT)).replace("\\", "/")
                    for p in (ROOT / "rust").rglob("*.rs") if "target" not in p.parts)
    extra += sorted(str(p.relative_to(ROOT)).replace("\\", "/")
                    for p in (ROOT / "rust").rglob("Cargo.toml") if "target" not in p.parts)
    extra += sorted(str(p.relative_to(ROOT)).replace("\\", "/")
                    for p in (ROOT / "modular" / "js" / "shaders").glob("*.wgsl"))
    for rel in dict.fromkeys(extra):
        checksums[rel] = sha256_text(read_lf(ROOT / rel))
    assert '<link rel="stylesheet"' not in html and "<script src=" not in html, (
        "monolith still references external files"
    )
    return html, checksums


def write_lf(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true",
                    help="verify the committed monolith matches a fresh build")
    ap.add_argument("--manifest", metavar="PATH", default=None,
                    help="write a JSON SHA-256 manifest of inputs + output")
    ap.add_argument("--output", metavar="PATH", default=None,
                    help="write the built monolith to PATH instead of the default")
    args = ap.parse_args(argv)

    subprocess.run(["node", str(ROOT / "tools/build_engine.mjs"), *( ["--check"] if args.check else [])], check=True, cwd=ROOT)
    subprocess.run(["node", str(ROOT / "tools/build_simulation_core.cjs"), *( ["--check"] if args.check else [])], check=True, cwd=ROOT)
    for tool in (["embed_wgsl.mjs", "--check"], ["build_rapier.mjs", "--check"]):
        subprocess.run(["node", str(ROOT / "tools" / tool[0]), *tool[1:]], check=True, cwd=ROOT)
    html, checksums = build()
    engine_manifest = json.loads(read_lf(ROOT / 'tools/engine_build_manifest.json'))
    checksums.update(engine_manifest['inputs'])
    checksums['tools/engine_build_manifest.json'] = sha256_text(read_lf(ROOT / 'tools/engine_build_manifest.json'))
    data = html.encode("utf-8")
    out_path = pathlib.Path(args.output) if args.output else OUT
    if args.check:
        current = out_path.read_bytes() if out_path.exists() else None
        if current != data:
            print(f"STALE: {out_path} does not match a fresh build "
                  f"(expected sha256 {sha256_text(html)} bytes; compare bytes, not normalized newlines); "
                  f"run: python tools/build_monolith.py", file=sys.stderr)
            return 1
        print(f"OK: {out_path} matches fresh build "
              f"(sha256 {sha256_text(html)}, {len(data)} bytes)")
    else:
        write_lf(out_path, html)
        print(f"wrote {out_path} ({len(html)} chars)")

    if args.manifest:
        manifest = {
            "builder": BUILDER_VERSION,
            "inputs": checksums,
            "output": {
                "path": out_path.name,
                "sha256": sha256_text(html),
                "chars": len(html),
            },
        }
        mpath = pathlib.Path(args.manifest)
        with open(mpath, "w", encoding="utf-8", newline="\n") as f:
            json.dump(manifest, f, indent=2)
            f.write("\n")
        print(f"wrote {mpath} ({len(checksums)} inputs)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
