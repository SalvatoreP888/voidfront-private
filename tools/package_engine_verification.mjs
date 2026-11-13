// Package a measured implementation without inventing a qualification result.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ENGINE_ORACLE,sourceManifest,sha256} from './engine_evidence.mjs';
import {profiles} from './test-manifest.mjs';
const [reportFile,documentFile,rawRoot]=process.argv.slice(2);
assert(reportFile&&documentFile&&rawRoot,'Provide a results JSON, verification document and raw-evidence directory.');
assert(/^_scratch\/vf\d{3}$/.test(rawRoot),'Package a specific work item, not arbitrary filesystem data.');
assert.equal(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),'','Commit before packaging.');
const provenance=sourceManifest(),results=JSON.parse(fs.readFileSync(reportFile,'utf8'));
assert(/^VF-?\d{3}$/.test(results.workItem));assert.equal(results.qualification.referenceHardwareQualified,false);
for(const [file,hash]of Object.entries(provenance.source))assert.equal(results.product.sourceHashes[file],hash,'Report predates '+file);
const engine=JSON.parse(fs.readFileSync(results.correctness.engine.file,'utf8'));
assert.equal(engine.result,'passed');assert.deepEqual(engine.steps.map(row=>row.id),profiles.engine);
for(const [file,hash]of Object.entries(provenance.source))assert.equal(engine.sourceHashes[file],hash,'Engine checks predate '+file);
const target=path.resolve(process.env.VF_PACKAGE_DIR||'/workspace/artifacts/'+results.workItem.toLowerCase().replace('-','')+'-engine-verification');
assert(!fs.existsSync(target),'Keep existing verification packages; choose a new directory.');fs.mkdirSync(target,{recursive:true});
fs.cpSync(rawRoot,path.join(target,'verification'),{recursive:true});
for(const [name,proof]of Object.entries(results.correctness)){
 if(!proof.file)continue;assert.equal(sha256(fs.readFileSync(proof.file)),proof.sha256,'Verification record changed: '+name);
 if(['engine','core','performanceTools'].includes(name))fs.cpSync(path.dirname(proof.file),path.join(target,'verification',name+'-profile'),{recursive:true});
}
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'source.tar.gz'),'HEAD']);
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'frozen-oracle.tar.gz'),ENGINE_ORACLE]);
for(const [source,destination]of [['Voidfront_Ancients_Ascendant.html','Voidfront_Ancients_Ascendant.html'],[documentFile,'VERIFICATION.md'],[reportFile,'RESULTS.json']])fs.copyFileSync(source,path.join(target,destination));
fs.writeFileSync(path.join(target,'PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
fs.writeFileSync(path.join(target,'README.md'),`# ${results.workItem} engine verification

Delivery source: ${provenance.commit}
Correctness oracle: ${ENGINE_ORACLE}

${results.status}

The production transport is ${results.product.defaultTransport}. Hardware
qualification remains false. Read VERIFICATION.md and RESULTS.json for timing
failures, inherited failures, memory scope and remaining work. Source archives
contain pinned sources, modular/standalone builds, maps and lockfiles. Git-based
comparisons require a private clone with history; archives have no Git metadata
or credentials. Install with PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools,
set CHROME_BIN, and run the documented commands one suite at a time.

Raw paths refer to the execution checkout. Corresponding comparisons, profiles,
heaps and screenshots remain under verification. SHA256.json indexes every
payload file. Cloud software does not qualify the named reference device.
`);
const files={};
function index(directory){for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);assert(!entry.isSymbolicLink(),'Do not package external symlinks.');if(entry.isDirectory())index(file);else files[path.relative(target,file)]=sha256(fs.readFileSync(file));}}
index(target);fs.writeFileSync(path.join(target,'SHA256.json'),JSON.stringify(files,null,2)+'\n');
const archive=target+'.tar.gz';execFileSync('tar',['-czf',archive,'-C',path.dirname(target),path.basename(target)]);
console.log(JSON.stringify({directory:target,archive,files:Object.keys(files).length,sha256:sha256(fs.readFileSync(archive)),referenceHardwareQualified:false}));
