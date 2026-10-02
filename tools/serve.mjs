// serve.mjs — static file server for the modular Voidfront app (regression + perf harness)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve('C:/Users/sal/Desktop/New folder/modular');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const PORT = Number(process.argv[2] || 8742);
http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]);
  const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(file, (e, d) => {
    if (e) { r.writeHead(404, { 'content-type': 'text/plain' }); r.end('not found'); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store' });
    r.end(d);
  });
}).listen(PORT, () => console.log('serving ' + ROOT + ' on ' + PORT));