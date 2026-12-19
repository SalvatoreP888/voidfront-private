import functools
import http.client
import http.server
import importlib.util
import pathlib
import threading
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


def load():
    spec = importlib.util.spec_from_file_location("vf_launcher", ROOT / "modular" / "launcher.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class LauncherSecurityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.launcher = load()
        handler = functools.partial(cls.launcher.Quiet, directory=str(ROOT / "modular"))
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, path, host):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.request("GET", path, headers={"Host": host})
        response = conn.getresponse()
        body = response.read()
        conn.close()
        return response.status, body

    def test_loopback_host_serves_game(self):
        status, body = self.request("/", f"127.0.0.1:{self.port}")
        self.assertEqual(status, 200)
        self.assertIn(b"VOIDFRONT", body)

    def test_foreign_host_header_rejected(self):
        status, _ = self.request("/", "evil.example")
        self.assertEqual(status, 403)

    def test_directory_listing_disabled(self):
        status, body = self.request("/css/", f"127.0.0.1:{self.port}")
        self.assertEqual(status, 404)
        self.assertNotIn(b"Directory listing", body)


if __name__ == "__main__":
    unittest.main()
