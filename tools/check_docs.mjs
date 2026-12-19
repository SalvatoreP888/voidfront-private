import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const walk = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry =>
  entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
const files = ['README.md','CONTRIBUTING.md','SECURITY.md','THIRD_PARTY_NOTICES.md',
  ...walk(path.join(ROOT, 'docs')).filter(f => f.endsWith('.md')).map(f => path.relative(ROOT, f))];
let missing = [];
for (const rel of files) {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  let fenced = false;
  text.split(/\r?\n/).forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) { fenced = !fenced; return; }
    if (fenced) return;
    for (const match of line.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      let target = match[1];
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue;
      target = target.split('#')[0].split('?')[0];
      if (!target) continue;
      try { target = decodeURIComponent(target); } catch {}
      const resolved = path.resolve(path.dirname(path.join(ROOT, rel)), target);
      if (!fs.existsSync(resolved)) missing.push(`${rel}:${index + 1} -> ${match[1]}`);
    }
  });
}
if (missing.length) {
  console.error(`FAIL ${missing.length} missing local documentation links:\n` + missing.join('\n'));
  process.exitCode = 1;
} else console.log(`PASS documentation links (${files.length} files)`);
