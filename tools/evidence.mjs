import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Omit the override to retain historical command-line output locations.
export function evidencePath(filename) {
  const directory = process.env.VF_EVIDENCE_DIR
    ? path.resolve(process.env.VF_EVIDENCE_DIR)
    : fileURLToPath(new URL('./perf_evidence/', import.meta.url));
  fs.mkdirSync(directory, {recursive: true});
  return path.join(directory, filename);
}
