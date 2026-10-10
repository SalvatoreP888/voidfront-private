// Static loopback server for the modular app and frozen regression references.
// Run: node tools/serve.mjs [port]; VF_PORT defaults to 8742, VF_SERVE_ROOT
// defaults to modular/. Port 0 selects an unused port for managed test runs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const DEFAULT_ROOT = fileURLToPath(new URL('../modular/', import.meta.url));
const MIME = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.png':'image/png', '.json':'application/json'};

export function createStaticServer({root = DEFAULT_ROOT} = {}) {
  const resolvedRoot = path.resolve(root);
  if (!fs.statSync(resolvedRoot).isDirectory()) throw new Error(`Serve root is not a directory: ${resolvedRoot}`);
  return http.createServer((request, response) => {
    let relative;
    try {
      relative = decodeURIComponent((request.url || '/').split('?')[0]);
      if (relative.includes('\0')) throw new URIError('NUL in request path');
    } catch {
      response.writeHead(400, {'content-type':'text/plain; charset=utf-8', 'cache-control':'no-store'});
      response.end('bad request');
      return;
    }
    const file = path.join(resolvedRoot, relative === '/' ? 'index.html' : relative);
    if (file !== resolvedRoot && !file.startsWith(resolvedRoot + path.sep)) {
      response.writeHead(403, {'cache-control':'no-store'});
      response.end();
      return;
    }
    fs.readFile(file, (error, contents) => {
      if (error) {
        response.writeHead(404, {'content-type':'text/plain; charset=utf-8', 'cache-control':'no-store'});
        response.end('not found');
        return;
      }
      response.writeHead(200, {'content-type':MIME[path.extname(file)] || 'application/octet-stream',
        'cache-control':'no-store'});
      response.end(contents);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.env.VF_SERVE_ROOT || DEFAULT_ROOT);
  const port = Number(process.argv[2] ?? process.env.VF_PORT ?? 8742);
  try {
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error(`Invalid port: ${process.argv[2] ?? process.env.VF_PORT}`);
    const server = createStaticServer({root});
    server.on('error', error => {
      console.error(`Cannot serve ${root} on 127.0.0.1:${port}: ${error.code || error.message}`);
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => {
      console.log(`serving ${root} on http://127.0.0.1:${server.address().port}/`);
    });
  } catch (error) {
    console.error(`Cannot start development server: ${error.message}`);
    process.exitCode = 1;
  }
}
