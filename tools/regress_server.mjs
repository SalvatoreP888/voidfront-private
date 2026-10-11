// Failure cases must leave subsequent requests usable; no browser required.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createStaticServer} from './serve.mjs';
import {waitForServer} from './wait_server.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-server-'));
fs.writeFileSync(path.join(root, 'index.html'), 'test index');
fs.writeFileSync(path.join(root, 'space name.js'), 'test script');
const server = createStaticServer({root});
const listen = () => new Promise((resolve, reject) => {server.once('error', reject); server.listen(0, '127.0.0.1', resolve);});
const request = route => new Promise((resolve, reject) => {
  const request = http.get({host:'127.0.0.1', port:server.address().port, path:route}, response => {
    let body = ''; response.setEncoding('utf8'); response.on('data', chunk => {body += chunk;});
    response.on('end', () => resolve({status:response.statusCode, headers:response.headers, body}));
  });
  request.on('error', reject);
});
function cli(port, overrides = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url)), String(port)],
      {env:{...process.env, VF_SERVE_ROOT:root, ...overrides}, stdio:['ignore','pipe','pipe']});
    let output = ''; const timer = setTimeout(() => {child.kill(); reject(new Error('server startup diagnostic timed out'));}, 10000);
    child.stdout.on('data', data => {output += data;}); child.stderr.on('data', data => {output += data;});
    child.on('error', error => {clearTimeout(timer); reject(error);});
    child.on('close', code => {clearTimeout(timer); resolve({code, output});});
  });
}
try {
  await listen();
  assert.equal(server.address().address, '127.0.0.1');
  for (const route of ['/%ZZ','/%','/%E0%A4','/%00']) {
    assert.equal((await request(route)).status, 400, route);
    const next = await request('/'); assert.equal(next.status, 200); assert.equal(next.body, 'test index');
  }
  assert.equal((await request('/%2e%2e/outside')).status, 403);
  const encoded = await request('/space%20name.js?cache=1');
  assert.equal(encoded.status, 200); assert.equal(encoded.body, 'test script');
  assert.match(encoded.headers['content-type'], /javascript/); assert.equal(encoded.headers['cache-control'], 'no-store');
  assert.equal((await request('/missing')).status, 404);
  const collision = await cli(server.address().port); assert.equal(collision.code, 1); assert.match(collision.output, /127\.0\.0\.1:\d+: EADDRINUSE/);
  const invalid = await cli('not-a-port'); assert.equal(invalid.code, 1); assert.match(invalid.output, /Invalid port/);
  const missing = await cli(0, {VF_SERVE_ROOT:path.join(root, 'absent')}); assert.equal(missing.code, 1); assert.match(missing.output, /Cannot start development server/);
  let attempts = 0;
  const readiness = http.createServer((req, res) => {
    if (req.url === '/headers-stall') return;
    if (req.url === '/body-stall') {res.writeHead(200); res.write('<html>'); return;}
    if (req.url === '/retry' && ++attempts === 1) {res.writeHead(503); res.end('starting'); return;}
    res.end('<main id="vf"></main>');
  });
  await new Promise(resolve => readiness.listen(0, '127.0.0.1', resolve));
  const readinessURL = 'http://127.0.0.1:' + readiness.address().port;
  try {
    for (const route of ['/headers-stall', '/body-stall']) {
      const started = Date.now();
      await assert.rejects(waitForServer(readinessURL + route, {timeoutMs:150, intervalMs:10}), /did not become ready/);
      assert.ok(Date.now() - started < 2000, 'readiness deadline must abort stalled headers and bodies');
    }
    await waitForServer(readinessURL + '/retry', {timeoutMs:2000, intervalMs:10});
    assert.equal(attempts, 2);
    await waitForServer(readinessURL + '/', {timeoutMs:2000});
  } finally {
    readiness.closeAllConnections();
    await new Promise(resolve => readiness.close(resolve));
  }
  console.log('PASS server malformed paths, recovery, containment, loopback, startup diagnostics and bounded readiness');
} finally {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(root, {recursive:true, force:true});
}
