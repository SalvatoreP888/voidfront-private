"""Voidfront localhost launcher (stdlib only).

Serves this directory over loopback and opens it in Chromium.
Loopback is required: WebGPU only initializes in a secure context,
so double-clicking index.html directly would fall back to Canvas 2D.
"""
import functools
import http.server
import os
import shutil
import subprocess
import sys
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
CANDIDATE_PORTS = list(range(8099, 8111))
BROWSER_NAMES = ("chrome", "google-chrome", "msedge", "microsoft-edge")
BROWSER_PATHS = (
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
)


def create_server(handler):
    """Bind loopback serving HERE, preferring CANDIDATE_PORTS (best effort)."""
    for port in CANDIDATE_PORTS:
        try:
            return http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
        except OSError:
            continue
    # All preferred ports occupied (or raced): let the OS pick an ephemeral port.
    return http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)


def pick_browser():
    for path in BROWSER_PATHS:
        if os.path.isfile(path):
            return [path]
    for name in BROWSER_NAMES:
        found = shutil.which(name)
        if found:
            return [found]
    return None


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _host_ok(self):
        port = self.server.server_address[1]
        return self.headers.get("Host", "") in (
            "127.0.0.1:%d" % port, "localhost:%d" % port)

    def do_GET(self):
        if not self._host_ok():
            self.send_error(403, "Forbidden host header")
            return
        super().do_GET()

    def do_HEAD(self):
        if not self._host_ok():
            self.send_error(403, "Forbidden host header")
            return
        super().do_HEAD()

    def list_directory(self, path):
        self.send_error(404, "Not found")
        return None

    def end_headers(self):
        # Never cache game files: after an update, a stale cached 03-main.js
        # is indistinguishable from "the new stuff isn't there".
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    no_browser = "--no-browser" in sys.argv[1:]
    handler = functools.partial(Quiet, directory=HERE)
    httpd = create_server(handler)
    port = httpd.server_address[1]
    url = "http://127.0.0.1:%d/index.html" % port
    print("Voidfront: serving %s" % HERE)
    print("  %s" % url)
    print("Close this window (Ctrl+C) to stop.")
    sys.stdout.flush()
    if not no_browser:
        exe = pick_browser()
        try:
            if exe:
                subprocess.Popen(exe + [url])
            else:
                webbrowser.open(url)
        except Exception as exc:
            print("Could not open a browser (%s); open the URL above manually." % exc)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
