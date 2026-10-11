// Readiness check shared by CI's detached static servers.
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export async function waitForServer(url, {timeoutMs = 15000, intervalMs = 100} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) throw new RangeError('timeoutMs must be a positive integer');
  if (!Number.isInteger(intervalMs) || intervalMs <= 0) throw new RangeError('intervalMs must be a positive integer');
  const deadline = Date.now() + timeoutMs;
  // One deadline covers connection establishment and the complete response
  // body. A server that accepts a socket but stalls must not hang CI.
  const signal = AbortSignal.timeout(timeoutMs);
  while (!signal.aborted && Date.now() < deadline) {
    try {
      const response = await fetch(url, {signal});
      if (response.ok) {
        if ((await response.text()).includes('id="vf"')) return;
      } else await response.body?.cancel();
    } catch {}
    const remaining = deadline - Date.now();
    if (remaining <= 0 || signal.aborted) break;
    await new Promise(resolve => setTimeout(resolve, Math.min(intervalMs, remaining)));
  }
  throw new Error('Voidfront server did not become ready: ' + url);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const urls = process.argv.slice(2);
  if (!urls.length) throw new Error('Pass at least one server URL');
  for (const url of urls) {
    await waitForServer(url);
    console.log('Ready: ' + url);
  }
}
