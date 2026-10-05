// serve.mjs — static file server for the modular Voidfront app (regression + perf harness)
// Run: node tools/serve.mjs [port]
// Env: VF_PORT (default 8742; argv[2] overrides env). The regression suites
//   default to VF_BASE_URL=http://127.0.0.1:<VF_PORT>/ — keep them in sync.
// Sends `cache-control: no-store` so harness runs never read stale JS.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(process.env.VF_SERVE_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '../modular'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const PORT = Number(process.argv[2] || process.env.VF_PORT || 8742);
http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]);
  const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { r.writeHead(403); r.end(); return; }
  fs.readFile(file, (e, d) => {
    if (e) { r.writeHead(404, { 'content-type': 'text/plain' }); r.end('not found'); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store' });
    r.end(d);
  });
}).listen(PORT, () => console.log('serving ' + ROOT + ' on ' + PORT));