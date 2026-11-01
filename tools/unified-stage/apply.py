"""Bounded exact source transfer and reviewed follow-up corrections."""
import base64
import gzip
import hashlib
from pathlib import Path
import subprocess
import runpy
parts = sorted(Path('tools/unified-stage').glob('part-*.b64'))
assert len(parts) == 4
encoded = ''.join(p.read_text().strip() for p in parts)
encoded = encoded.replace('QXryLpXXGG9', 'QXryLpXXG9').replace('entycXFjYjh', 'entycXFyjh')
compressed = base64.b64decode(encoded, validate=True)
expected = '8a65f6aaa623ef7a618432384d8e37c80922db56b5e484c473b4276a0b51fa93'
actual = hashlib.sha256(compressed).hexdigest()
assert actual == expected, f'Transfer digest mismatch: {actual}'
patch = gzip.decompress(compressed)
assert len(patch) == 87291
path = Path('_scratch/unified-source.patch');path.parent.mkdir(exist_ok=True);path.write_bytes(patch)
subprocess.run(['git', 'apply', '--check', str(path)], check=True)
subprocess.run(['git', 'apply', str(path)], check=True)
runpy.run_path('tools/unified-stage/refine.py',run_name='__main__')
print('Verified source delta and exact-anchor refinements applied; canonical builder and real backend tests follow.')
