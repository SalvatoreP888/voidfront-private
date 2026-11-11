// Re-run failing legacy assertions against actual 905b642 runtime files.
// Candidate assertions and browser glue stay the same; no golden is repinned.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createStaticServer} from './serve.mjs';
import {profileSteps} from './test-manifest.mjs';
import {childSettings} from './run_tests.mjs';

const releaseFile=path.resolve(process.argv[2]||''),record=JSON.parse(fs.readFileSync(releaseFile,'utf8'));
assert(record.profile==='release'&&record.result!=='running');
const root=process.cwd(),baseline='905b6428ceda46454863c5248bd9f7496f490353';
const baselineRoot=path.resolve('_scratch/fleet-warfare/baseline'),out=path.resolve('_scratch/fleet-warfare/inherited');
fs.mkdirSync(out,{recursive:true});
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
fs.mkdirSync(baselineRoot,{recursive:true});const archive=path.join(out,'baseline.tar');
execFileSync('git',['archive','--format=tar','--output='+archive,baseline,'modular','tools','Voidfront_Ancients_Ascendant.html']);execFileSync('tar',['-xf',archive,'-C',baselineRoot]);
const modules=path.join(baselineRoot,'tools/node_modules');if(!fs.existsSync(modules))fs.symlinkSync(path.join(root,'tools/node_modules'),modules,'dir');
assert.equal(hash(fs.readFileSync(path.join(baselineRoot,'modular/js/03-main.js'))),hash(execFileSync('git',['show',baseline+':modular/js/03-main.js'])));
for(const file of ['harness.mjs','evidence.mjs','legacy_presentation_fixture.cjs'])fs.copyFileSync(path.join(root,'tools',file),path.join(baselineRoot,'tools',file));
const report={baseline,candidateReport:releaseFile,candidateSourceHashes:record.sourceHashes,baselineSourceSHA256:hash(fs.readFileSync(path.join(baselineRoot,'modular/js/03-main.js'))),node:process.version,chrome:process.env.CHROME_BIN||'/usr/bin/chromium',label:'Identical candidate assertions on frozen predecessor runtime; matching failures are retained separately, never called passing assertions',cases:[],complete:false};
const persist=()=>fs.writeFileSync(path.join(out,'inherited.json'),JSON.stringify(report,null,2)+'\n');
report.fixtureDependencies=Object.fromEntries(['harness.mjs','evidence.mjs','legacy_presentation_fixture.cjs'].map(file=>[file,hash(fs.readFileSync(path.join(root,'tools',file)))]));
assert.equal(report.fixtureDependencies['legacy_presentation_fixture.cjs'],record.sourceHashes['tools/legacy_presentation_fixture.cjs'],'Compare the exact candidate fixture context.');
const servers=[],urls={};
async function serve(directory){const server=createStaticServer({root:directory});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});servers.push(server);return 'http://127.0.0.1:'+server.address().port+'/';}
function failures(text){
 const clean=text.replace(/\x1b\[[0-9;]*m/g,''),named=clean.split('\n').filter(s=>/^FAIL /.test(s)).map(s=>s.slice(5).split(' — ')[0]);
 const fatal=clean.split('\n').find(s=>/^(ReferenceError|TypeError|AssertionError(?: \[[^\]]+\])?|Error):/.test(s))||null;
 return{named:[...new Set(named)].sort(),fatal};
}
async function run(file,args,env,logFile){
 return new Promise(resolve=>{const log=fs.createWriteStream(logFile);const child=spawn(process.execPath,[file,...args],{cwd:baselineRoot,env,stdio:['ignore','pipe','pipe']});child.stdout.pipe(log,{end:false});child.stderr.pipe(log,{end:false});child.once('error',error=>{log.write(String(error));});child.once('close',(code,signal)=>{log.end(()=>resolve({code,signal}));});});
}
try{
 urls.candidate=await serve(path.join(baselineRoot,'modular'));urls.standalone=await serve(baselineRoot);
 for(const [name,ref]of Object.entries(record.references))urls[name]=await serve(path.join(ref.root,'modular'));
 const declared=new Map(profileSteps('release').map(s=>[s.id,s]));
 for(const candidate of record.steps.filter(s=>s.result==='failed'&&s.id!=='rust-kernel-build')){
  const step=declared.get(candidate.id),directory=path.join(out,candidate.id);fs.mkdirSync(directory,{recursive:true});
  const original=path.join(baselineRoot,step.args[0]),candidateFile=path.join(root,step.args[0]);
  const row={id:candidate.id,candidateCode:candidate.code,candidateFailures:failures(fs.readFileSync(candidate.logFile,'utf8')),candidateLog:candidate.logFile,baselineLog:path.join(directory,'baseline.log'),testSHA256:hash(fs.readFileSync(candidateFile)),matched:false};
  assert.equal(row.testSHA256,record.sourceHashes[step.args[0]],'Compare the exact candidate assertions before changing a fixture.');
  report.cases.push(row);
  if(!step.browser||!fs.existsSync(original)){row.unavailable='No predecessor browser fixture; requires a current-code repair.';persist();continue;}
  row.archivedTestSHA256=hash(execFileSync('git',['show',baseline+':'+step.args[0]]));fs.copyFileSync(candidateFile,original);
  const {env,settings}=childSettings(step,{urls,directory,chrome:report.chrome});row.settings=settings;
  const result=await run(original,step.args.slice(1),env,row.baselineLog);Object.assign(row,{baselineCode:result.code,signal:result.signal});
  row.baselineFailures=failures(fs.readFileSync(row.baselineLog,'utf8'));
  const a=row.candidateFailures,b=row.baselineFailures;
  row.matched=Number.isInteger(result.code)&&result.code!==0&&(a.named.length?a.named.every(name=>b.named.includes(name)):!!a.fatal&&a.fatal===b.fatal);
  console.log((row.matched?'BASELINE FAILURE ':'REQUIRES REPAIR ')+row.id+' ('+result.code+')');persist();
 }
 report.inherited=report.cases.filter(c=>c.matched).map(c=>c.id);report.requiresRepair=report.cases.filter(c=>!c.matched).map(c=>c.id);report.complete=true;persist();
 if(report.requiresRepair.length)process.exitCode=1;
}finally{for(const server of servers)await new Promise(resolve=>server.close(resolve));persist();}
