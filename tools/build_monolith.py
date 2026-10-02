"""Regenerate the self-contained monolith from the modular app.

Voidfront_Ancients_Ascendant.html must stay byte-equivalent in behaviour to
modular/index.html: inline the two stylesheets in <link> order and the three
scripts in <script> order. Run from the repo root: python tools/build_monolith.py
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
INDEX = ROOT / "modular" / "index.html"
OUT = ROOT / "Voidfront_Ancients_Ascendant.html"

html = INDEX.read_text(encoding="utf-8")

for rel in ["css/01-voidfront.css", "css/02-living-fleets.css"]:
    tag = f'<link rel="stylesheet" href="{rel}">'
    assert tag in html, f"missing stylesheet tag: {tag}"
    css = (INDEX.parent / rel).read_text(encoding="utf-8")
    html = html.replace(tag, f"<style>\n{css}\n</style>")

for rel in ["js/01-compute.js", "js/02-renderer.js", "js/03-main.js"]:
    tag = f'<script src="{rel}"></script>'
    assert tag in html, f"missing script tag: {tag}"
    js = (INDEX.parent / rel).read_text(encoding="utf-8")
    html = html.replace(tag, f"<script>\n{js}\n</script>")

assert '<link rel="stylesheet"' not in html and '<script src=' not in html, "monolith still references external files"
OUT.write_text(html, encoding="utf-8")
print(f"wrote {OUT} ({len(html)} chars)")
