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

if __name__ == "__main__":
    unittest.main()
