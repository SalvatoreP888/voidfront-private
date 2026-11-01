"""Bounded exact source transfer and reviewed follow-up corrections."""
import base64,gzip,hashlib,runpy,subprocess
from pathlib import Path
parts=sorted(Path('tools/unified-stage').glob('part-*.b64'));assert len(parts)==4
encoded=''.join(p.read_text().strip() for p in parts).replace('QXryLpXXGG9','QXryLpXXG9').replace('entycXFjYjh','entycXFyjh')
compressed=base64.b64decode(encoded,validate=True)
assert hashlib.sha256(compressed).hexdigest()=='8a65f6aaa623ef7a618432384d8e37c80922db56b5e484c473b4276a0b51fa93'
patch=gzip.decompress(compressed);assert len(patch)==87291
path=Path('_scratch/unified-source.patch');path.parent.mkdir(exist_ok=True);path.write_bytes(patch)
subprocess.run(['git','apply','--check',str(path)],check=True);subprocess.run(['git','apply',str(path)],check=True)
for script in ['refine.py','diagnostic-patch.py','compiler-fix.py']:runpy.run_path('tools/unified-stage/'+script,run_name='__main__')
print('Verified source and precise refinements applied; GPU gate requires actual startup and execution.')
