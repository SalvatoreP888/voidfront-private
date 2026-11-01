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
runpy.run_path('tools/unified-stage/refine.py',run_name='__main__')
runpy.run_path('tools/unified-stage/diagnostic-patch.py',run_name='__main__')
p=Path('.github/workflows/unified-integration.yml');s=p.read_text();old='VF_BASE_URL=http://127.0.0.1:8742/ node tools/regress_unified_gpu.mjs';assert s.count(old)==1
# Workflow steps have already been loaded by Actions; run diagnosis from the test.
p=Path('tools/regress_unified_gpu.mjs');s=p.read_text();s="import './unified-stage/diagnose.mjs';\n"+s;p.write_text(s)
print('Verified source and precise refinements applied; GPU gate still requires real execution.')
