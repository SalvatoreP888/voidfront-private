#!/usr/bin/env python3
"""Verify and restore this evidence package using only Python's standard library."""
import hashlib, io, json, sys, tarfile
from pathlib import Path, PurePosixPath

sha = lambda b: hashlib.sha256(b).hexdigest()
base = Path(__file__).resolve().parent
receipt = json.loads((base/'receipt.json').read_text())
if len(sys.argv) != 2: raise SystemExit('Usage: python reconstruct.py NEW_DESTINATION')
dest = Path(sys.argv[1]).resolve()
if dest.exists(): raise SystemExit('Destination must not already exist')
chunks = []
for item in receipt['archive']['chunks']:
    name = PurePosixPath(item['name'])
    if len(name.parts) != 1: raise SystemExit('Unsafe chunk name')
    data = (base/item['name']).read_bytes()
    if len(data) != item['bytes'] or sha(data) != item['sha256']: raise SystemExit('Chunk mismatch: '+item['name'])
    chunks.append(data)
data = b''.join(chunks)
if len(data) != receipt['archive']['bytes'] or sha(data) != receipt['archive']['sha256']: raise SystemExit('Archive mismatch')
verified = {}
with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as archive:
    for member in archive:
        path = PurePosixPath(member.name)
        if path.is_absolute() or '..' in path.parts or '\\' in member.name or not member.isfile(): raise SystemExit('Unsafe archive entry')
        if member.name in verified or member.name not in receipt['files']: raise SystemExit('Unknown/duplicate file')
        expected = receipt['files'][member.name]
        if member.size != expected['bytes']: raise SystemExit('Size mismatch')
        content = archive.extractfile(member).read()
        if sha(content) != expected['sha256']: raise SystemExit('File hash mismatch: '+member.name)
        verified[member.name] = content
if set(verified) != set(receipt['files']): raise SystemExit('Missing files')
dest.mkdir(parents=True)
for name,content in verified.items():
    path = dest/name;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(content)
print(json.dumps({'filesVerified':len(verified),'archiveSHA256':sha(data),'destination':str(dest)},indent=2))
