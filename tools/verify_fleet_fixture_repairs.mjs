// Supplement a completed full release when only the reference-construction
// fixture changes. Original results stay immutable. Every captured assertion,
// runtime input, standalone byte and RNG golden must remain exactly the same.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createStaticServer} from './serve.mjs';
import {profileSteps} from './test-manifest.mjs';
import {childSettings} from './run_tests.mjs';

const releaseFile=path.resolve(process.argv[2]||''),release=JSON.parse(fs.readFileSync(releaseFile,'utf8'));
assert.equal(release.profile,'release');assert.notEqual(release.result,'running');assert.equal(release.steps.length,profileSteps('release').length);
const root=process.cwd(),out=path.resolve(process.env.VF_REPAIR_DIR||'_scratch/fleet-warfare/fixture-repairs');
const directory=path.join(out,new Date().toISOString().replaceAll(':','-'));
fs.mkdirSync(directory,{recursive:true});
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function unchanged(){for(const [file,expected]of Object.entries(release.sourceHashes))assert.equal(hash(file),expected,'A captured release input changed; this supplement cannot cover it: '+file);}
unchanged();
const originalHelper=path.resolve('_scratch/fleet-warfare/release-final/performance_reference-original.mjs');
assert.equal(hash(originalHelper),crypto.createHash('sha256').update(execFileSync('git',['show',release.commit+':tools/performance_reference.mjs'])).digest('hex'));
assert.equal(hash('tools/swarm_fixture.mjs'),crypto.createHash('sha256').update(execFileSync('git',['show',release.commit+':tools/swarm_fixture.mjs'])).digest('hex'));
const report={label:'Unchanged full release plus targeted reference-fixture repair; original failed results are preserved',createdAt:new Date().toISOString(),releaseFile,directory,originalSourceHashes:release.sourceHashes,buildManifest:JSON.parse(fs.readFileSync('tools/build_manifest.json','utf8')),dependencyChanges:[{file:'tools/performance_reference.mjs',before:hash(originalHelper),after:hash('tools/performance_reference.mjs')}],assertionsChanged:false,runtimeChanged:false,cases:[],complete:false};
report.provenance={runner:hash('tools/verify_fleet_fixture_repairs.mjs'),contract:hash('tools/regress_performance_reference.mjs'),helper:hash('tools/performance_reference.mjs'),swarmFixture:hash('tools/swarm_fixture.mjs')};
const persist=()=>{const text=JSON.stringify(report,null,2)+'\n';fs.writeFileSync(path.join(directory,'repairs.json'),text);fs.writeFileSync(path.join(out,'repairs.json'),text);};
const servers=[],urls={};
async function serve(directory){const server=createStaticServer({root:directory});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});servers.push(server);return 'http://127.0.0.1:'+server.address().port+'/';}
async function run(file,args,env,logFile){return new Promise(resolve=>{const log=fs.createWriteStream(logFile),child=spawn(process.execPath,[file,...args],{cwd:root,env,stdio:['ignore','pipe','pipe']});child.stdout.pipe(log,{end:false});child.stderr.pipe(log,{end:false});child.once('error',error=>log.write(String(error)));child.once('close',(code,signal)=>log.end(()=>resolve({code,signal})));});}
try{
 urls.candidate=await serve(path.join(root,'modular'));urls.standalone=await serve(root);
 const contractLog=path.join(directory,'reference-contract.log');
 const contract=await run('tools/regress_performance_reference.mjs',[],{...process.env,VF_EVIDENCE_DIR:directory},contractLog);assert.equal(contract.code,0,'The strict oracle contract must pass: '+contractLog);
 report.contractFile=path.join(directory,'reference-contract.json');report.contract=JSON.parse(fs.readFileSync(report.contractFile,'utf8'));assert(report.contract.baselineDerivedIdentical);
 const ids=['pure-catastrophe_presentation','render_parity','standalone-render_parity'];
 for(const id of ids){
  const step=profileSteps('release').find(s=>s.id===id);assert(step);assert.equal(hash(step.args[0]),release.sourceHashes[step.args[0]]);
  const caseDirectory=path.join(directory,id);fs.mkdirSync(caseDirectory,{recursive:true});
  const {env,settings}=childSettings(step,{urls,directory:caseDirectory,chrome:process.env.CHROME_BIN||'/usr/bin/chromium'});
  const row={id,args:step.args,assertionSHA256:hash(step.args[0]),settings,startedAt:new Date().toISOString(),logFile:path.join(caseDirectory,'test.log')};report.cases.push(row);persist();
  const result=await run(step.args[0],step.args.slice(1),env,row.logFile),failedAssertions=fs.readFileSync(row.logFile,'utf8').split('\n').filter(line=>/^FAIL /.test(line));
  Object.assign(row,result,{endedAt:new Date().toISOString(),failedAssertions,passed:result.code===0&&failedAssertions.length===0});
  if(id.includes('render_parity')){row.evidenceFile=path.join(caseDirectory,settings.VF_EVIDENCE_NAME);const evidence=JSON.parse(fs.readFileSync(row.evidenceFile,'utf8'));row.passed=row.passed&&evidence.result.fails===0&&evidence.result.fatal===null&&evidence.errors.length===0;}
  unchanged();persist();console.log((row.passed?'PASS ':'FAIL ')+id);
 }
 report.passedIds=report.cases.filter(c=>c.passed).map(c=>c.id);report.complete=true;unchanged();persist();
 if(report.cases.some(c=>!c.passed))process.exitCode=1;
}finally{for(const server of servers)await new Promise(resolve=>server.close(resolve));persist();}
