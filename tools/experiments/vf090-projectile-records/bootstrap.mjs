// Restore private research files only; never installs a production transport.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const directory=path.dirname(fileURLToPath(import.meta.url)),root=process.cwd(),manifest=JSON.parse(fs.readFileSync(path.join(directory,'templates.json'))),baseline=JSON.parse(fs.readFileSync(path.join(directory,'baseline-production.json'))),archive=path.join(directory,'templates.tar.gz');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
assert.equal(sha(fs.readFileSync(archive)),manifest.bundleSHA256,'Template archive changed.');
const names=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).trim().split('\n').sort();assert.deepEqual(names,Object.keys(manifest.files).sort());
for(const name of names)assert(!path.isAbsolute(name)&&!name.split('/').includes('..'),'Unsafe template path.');
for(const [file,hash]of Object.entries(baseline.inputs))assert.equal(sha(fs.readFileSync(path.join(root,file))),hash,'Use the pinned production inputs: '+file);
assert.equal(sha(fs.readFileSync(path.join(root,baseline.output.path))),baseline.output.sha256);
if(process.argv.includes('--verify-only')){console.log(JSON.stringify({templates:names.length,baselineProductionInputs:Object.keys(baseline.inputs).length,archiveExact:true,installed:false}));process.exit(0);}
const target=path.join(root,manifest.expectedScratch);assert(!fs.existsSync(target),'Keep prior results; use a fresh clone/scratch prefix.');fs.mkdirSync(target,{recursive:true});execFileSync('tar',['-xzf',archive,'-C',target]);
for(const [file,hash]of Object.entries(manifest.files))assert.equal(sha(fs.readFileSync(path.join(target,file))),hash);
const copies=[];
for(const file of names)if(file.includes('/harness/')||file.startsWith('harness/')){
 if(!/\.(mjs|cjs)$/.test(file))continue;const source=path.join(target,file),original=fs.readFileSync(source,'utf8');let replay=original;
 for(const suffix of ['', '/revision-owned']){const old=manifest.originalRepositoryRoot+'/'+manifest.expectedScratch+suffix+'/full-game',current=path.join(target,...suffix.split('/').filter(Boolean),'full-game');replay=replay.split(JSON.stringify(old)).join(JSON.stringify(current));}
 const destination=source.replace(/\.(mjs|cjs)$/,'.replay.$1');fs.writeFileSync(destination,replay);copies.push({source:file,replay:path.relative(target,destination),measuredSHA256:sha(original),replaySHA256:sha(replay)});
}
fs.writeFileSync(path.join(target,'REPLAY_COPIES.json'),JSON.stringify({root,measuredOriginalsPreserved:true,copies},null,2)+'\n');
console.log(JSON.stringify({installed:target,templates:names.length,replayCopies:copies.length,measuredOriginalsPreserved:true}));
