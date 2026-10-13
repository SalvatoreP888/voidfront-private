#!/usr/bin/env python3
"""Independently verify chunk/archive/member SHA256 and reconstruct raw evidence.
python reconstruct.py DESTINATION [--materialize-replays]
Requires only Python's standard library; destination must not exist.
"""
import hashlib,json,pathlib,sys,tarfile,tempfile,shutil
root=pathlib.Path(__file__).resolve().parent
receipt=json.loads((root/'receipt.json').read_text())
dest=pathlib.Path(sys.argv[1]).resolve()
if dest.exists(): raise SystemExit('Destination exists; refusing overwrite')
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''): h.update(b)
 return h.hexdigest()
with tempfile.TemporaryDirectory() as tmp:
 archive=pathlib.Path(tmp)/'evidence.tar.gz';whole=hashlib.sha256()
 with archive.open('wb') as out:
  for row in receipt['chunks']:
   name=row['name']
   if pathlib.PurePosixPath(name).name!=name: raise SystemExit('Unsafe chunk name')
   p=root/name
   if p.stat().st_size!=row['bytes'] or digest(p)!=row['sha256']: raise SystemExit('Chunk mismatch: '+name)
   with p.open('rb') as f:
    for b in iter(lambda:f.read(1048576),b''):out.write(b);whole.update(b)
 if whole.hexdigest()!=receipt['archiveSHA256']:raise SystemExit('Archive mismatch')
 objects=pathlib.Path(tmp)/'objects';objects.mkdir()
 with tarfile.open(archive,'r:gz') as t:
  seen=set()
  for m in t:
   p=pathlib.PurePosixPath(m.name)
   if not m.isfile() or p.is_absolute() or '..' in p.parts or '\\' in m.name or m.name in seen:raise SystemExit('Unsafe or duplicate member: '+m.name)
   row=receipt['objects'].get(m.name)
   if row is None or row['bytes']!=m.size:raise SystemExit('Unexpected member: '+m.name)
   if m.name!='objects/'+row['sha256']:raise SystemExit('Invalid content-addressed object name')
   h=hashlib.sha256();f=t.extractfile(m)
   with (objects/row['sha256']).open('xb') as out:
    for b in iter(lambda:f.read(1048576),b''):h.update(b);out.write(b)
   if h.hexdigest()!=row['sha256']:raise SystemExit('Member mismatch: '+m.name)
   seen.add(m.name)
  if seen!=set(receipt['objects']):raise SystemExit('Missing archive objects')
 for name,row in receipt['files'].items():
  p=pathlib.PurePosixPath(name)
  if p.is_absolute() or '..' in p.parts or '\\' in name:raise SystemExit('Unsafe original path: '+name)
  if receipt['objects'].get('objects/'+row['sha256'])!=row:raise SystemExit('Invalid original-to-object binding')
 for name,row in receipt['files'].items():
  p=dest/name;p.parent.mkdir(parents=True,exist_ok=True)
  with (objects/row['sha256']).open('rb') as src,p.open('xb') as out:shutil.copyfileobj(src,out)
if '--materialize-replays' in sys.argv:
 for key,replay in json.loads((dest/'replays.json').read_text()).items():
  for category in ['recordedInputs','supplementalDependenciesNotHistoricallyHashed']:
   for name,h in replay[category].items():
    rel=pathlib.PurePosixPath(name)
    if rel.is_absolute() or '..' in rel.parts or '\\' in name:raise SystemExit('Unsafe replay path')
    source=dest/'source-blobs'/h
    if digest(source)!=h:raise SystemExit('Replay blob mismatch')
    target=dest/'replay'/key/name;target.parent.mkdir(parents=True,exist_ok=True)
    with source.open('rb') as src,target.open('xb') as out:shutil.copyfileobj(src,out)
print(json.dumps({'verifiedFiles':len(receipt['files']),'archiveSHA256':receipt['archiveSHA256'],'destination':str(dest),'qualification':receipt['qualification']},indent=2))
