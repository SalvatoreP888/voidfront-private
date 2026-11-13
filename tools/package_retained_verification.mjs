// Package this independently reviewable milestone without relabeling rejected
// timing attempts or inheriting a hardware qualification claim.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ENGINE_ORACLE,sourceManifest,sha256} from './engine_evidence.mjs';
import {profiles} from './test-manifest.mjs';
assert.equal(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),'','Commit before packaging.');
const provenance=sourceManifest(),results=JSON.parse(fs.readFileSync('docs/evidence/VF076_PUBLICATION_RESULTS.json','utf8'));
for(const [file,hash]of Object.entries(provenance.source))assert.equal(results.product.sourceHashes[file],hash,'Report predates '+file);
assert.equal(results.qualification.referenceHardwareQualified,false);
const engine=JSON.parse(fs.readFileSync(results.correctness.engine.file,'utf8'));
assert.equal(engine.result,'passed');assert.deepEqual(engine.steps.map(row=>row.id),profiles.engine);
for(const [file,hash]of Object.entries(provenance.source))assert.equal(engine.sourceHashes[file],hash,'Engine checks predate '+file);
const target=path.resolve(process.env.VF_PACKAGE_DIR||'/workspace/artifacts/vf076-retained-publication');
assert(!fs.existsSync(target),'Keep previous verification packages; choose a new directory.');fs.mkdirSync(target,{recursive:true});
fs.cpSync('_scratch/vf076',path.join(target,'verification'),{recursive:true});
for(const [name,proof]of Object.entries(results.correctness)){
 if(!proof.file)continue;assert.equal(sha256(fs.readFileSync(proof.file)),proof.sha256,'Verification record changed: '+name);
 if(['engine','core','performanceTools'].includes(name))fs.cpSync(path.dirname(proof.file),path.join(target,'verification',name+'-profile'),{recursive:true});
}
fs.cpSync('_scratch/vf075/research',path.join(target,'verification/research'),{recursive:true});
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'source.tar.gz'),'HEAD']);
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'frozen-oracle.tar.gz'),ENGINE_ORACLE]);
for(const [source,destination]of [['Voidfront_Ancients_Ascendant.html','Voidfront_Ancients_Ascendant.html'],['docs/VF076_RETAINED_PUBLICATION.md','VERIFICATION.md'],['docs/evidence/VF076_PUBLICATION_RESULTS.json','RESULTS.json']])fs.copyFileSync(source,path.join(target,destination));
fs.writeFileSync(path.join(target,'PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
fs.writeFileSync(path.join(target,'README.md'),`# VF-076 publication verification

Delivery source: ${provenance.commit}
Correctness oracle: ${ENGINE_ORACLE}

Legacy remains the production transport. retained-v1 is an experimental path;
this package does not complete the full overhaul or qualify reference-device
performance. Rejected comparisons, CPU drift, inherited failures and migration
limits remain explicit in VERIFICATION.md and RESULTS.json.

The archives include modular and standalone builds, pinned sources/toolchains,
maps and lockfiles. Git-based comparisons require a private clone with history;
the archives contain no Git metadata or credentials. Install dependencies using
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools, build with
python3 tools/build_monolith.py --manifest tools/build_manifest.json, then run
npm run test:engine --prefix tools. Set CHROME_BIN to the installed Chromium.
Run one suite at a time. The verification directory preserves raw comparisons,
profiles, heaps and screenshots; paths in JSON refer to the original checkout.
Research source copies are unchanged from VF-075. Full arXiv text was not read.
`);
const files={};
function index(directory){for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);if(entry.isDirectory())index(file);else files[path.relative(target,file)]=sha256(fs.readFileSync(file));}}
index(target);fs.writeFileSync(path.join(target,'SHA256.json'),JSON.stringify(files,null,2)+'\n');
const archive=target+'.tar.gz';execFileSync('tar',['-czf',archive,'-C',path.dirname(target),path.basename(target)]);
console.log(JSON.stringify({directory:target,archive,files:Object.keys(files).length,sha256:sha256(fs.readFileSync(archive)),referenceHardwareQualified:false}));
