import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ENGINE_ORACLE,sourceManifest,sha256} from './engine_evidence.mjs';

assert.equal(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),'','Commit the reviewable candidate before packaging.');
const provenance=sourceManifest(),results=JSON.parse(fs.readFileSync('docs/evidence/VF075_ENGINE_RESULTS.json','utf8'));
for(const [file,hash]of Object.entries(provenance.source))assert.equal(results.product.sourceHashes[file],hash,'Report predates '+file);
assert.equal(results.correctness.engine.result,'passed');
const target=path.resolve(process.env.VF_PACKAGE_DIR||'/workspace/artifacts/vf075-engine-continuation');
assert(!fs.existsSync(target),'Choose a new package directory; do not overwrite prior evidence.');
fs.mkdirSync(target,{recursive:true});
fs.cpSync('_scratch/vf075',path.join(target,'verification'),{recursive:true,filter:file=>path.basename(file)!=='NEXT.md'});
for(const profile of ['engine','core','performanceTools']){
 const file=results.correctness[profile].file;
 assert.equal(sha256(fs.readFileSync(file)),results.correctness[profile].sha256);
 fs.cpSync(path.dirname(file),path.join(target,'verification',profile+'-profile'),{recursive:true});
}
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'source.tar.gz'),'HEAD']);
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'frozen-oracle.tar.gz'),ENGINE_ORACLE]);
fs.copyFileSync('Voidfront_Ancients_Ascendant.html',path.join(target,'Voidfront_Ancients_Ascendant.html'));
fs.copyFileSync('docs/VF075_ENGINE_CONTINUATION.md',path.join(target,'VERIFICATION.md'));
fs.copyFileSync('docs/evidence/VF075_ENGINE_RESULTS.json',path.join(target,'RESULTS.json'));
fs.writeFileSync(path.join(target,'PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
fs.writeFileSync(path.join(target,'README.md'),`# VF-075 verified continuation

Source commit: ${provenance.commit}
Correctness oracle: ${ENGINE_ORACLE}

The full overhaul and reference-device performance contract remain incomplete.
Legacy transport remains the default; packet, projection and numeric-cache
paths are experimental. See VERIFICATION.md and RESULTS.json for failures,
limitations, rejected experiments and reproducible commands. Cloud software
does not qualify Core i5/Iris Xe hardware. No historical goldens were repinned.

source.tar.gz includes modular and standalone distributions, maintained sources,
lockfiles, maps and build manifests. frozen-oracle.tar.gz preserves the independent
correctness source. These archives contain no Git credentials or Git metadata;
use a private clone with history for Git-based comparisons. Install dependencies
with PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools. Set CHROME_BIN to Chrome,
then use npm run test:engine --prefix tools and the commands in VERIFICATION.md.

verification contains raw comparisons, traces, heap snapshots, browser screenshots,
matched-start footage, research copies and failed attempts. Original absolute
JSON paths refer to the execution checkout; the corresponding files are retained
here. Earlier VF-074 reports remain separate and unchanged.
`);
const files={};
function index(directory){
 for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  const file=path.join(directory,entry.name);
  if(entry.isDirectory())index(file);else files[path.relative(target,file)]=sha256(fs.readFileSync(file));
 }
}
index(target);
fs.writeFileSync(path.join(target,'SHA256.json'),JSON.stringify(files,null,2)+'\n');
const archive=target+'.tar.gz';
execFileSync('tar',['-czf',archive,'-C',path.dirname(target),path.basename(target)]);
console.log(JSON.stringify({directory:target,archive,files:Object.keys(files).length,sha256:sha256(fs.readFileSync(archive)),referenceHardwareQualified:false}));
