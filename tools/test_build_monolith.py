import importlib.util, json, pathlib, shutil, tempfile, unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("build_monolith", ROOT / "tools" / "build_monolith.py")
bm = importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(bm)

class BuildManifestTests(unittest.TestCase):
    def test_manifest_includes_engine_and_rust_inputs(self):
        html, checksums = bm.build()
        for rel in ("tools/build_rust_wasm.mjs", "tools/build_engine.mjs",
                    "modular/js/shaders/motion.wgsl", "rust/crates/vf-kernels/src/lib.rs",
                    "rust/Cargo.lock", "rust/Cargo.toml"):
            self.assertIn(rel, checksums)

    def test_check_rejects_crlf_committed_artifact(self):
        html, _ = bm.build()
        with tempfile.TemporaryDirectory() as tmp:
            candidate = pathlib.Path(tmp) / "monolith.html"
            candidate.write_bytes(html.replace("\n", "\r\n").encode("utf-8"))
            code = bm.main(["--check", "--output", str(candidate)])
            self.assertNotEqual(code, 0)

    def test_monolith_csp_hashes_cover_every_inline_script(self):
        import base64, hashlib, re
        html, _ = bm.build()
        match = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">', html)
        self.assertIsNotNone(match)
        policy = match.group(1)
        scripts = re.findall(r'<script data-vf-module="[^"]+">(.*?)</script>', html, re.S)
        self.assertEqual(len(scripts), 65)
        for body in scripts:
            digest = base64.b64encode(hashlib.sha256(body.encode("utf-8")).digest()).decode("ascii")
            self.assertIn(f"'sha256-{digest}'", policy)
        self.assertNotIn("unsafe-inline", policy.split("script-src", 1)[1].split(";", 1)[0])

if __name__ == "__main__":
    unittest.main()
