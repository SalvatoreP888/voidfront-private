// Shared provenance for performance evidence. Never substitute a historical
// label for the actual checkout, or a source hash for the served build.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
export const ENGINE_ORACLE='aeb706cfe7e7d76f2c8e523bd017262df9c926ba';
export const sha256=value=>crypto.createHash('sha256').update(value).digest('hex');
export function verifyRevision(commit,root){
 if(!/^[a-f0-9]{40}$/.test(commit)||execFileSync('git',['rev-parse',commit+'^{commit}'],{encoding:'utf8'}).trim()!==commit)throw Error('A comparison requires an exact commit.');
 const manifest=JSON.parse(execFileSync('git',['show',commit+':tools/build_manifest.json'],{encoding:'utf8',maxBuffer:8*1024*1024}));
 for(const [file,expected] of Object.entries(manifest.inputs)){
  const actual=sha256(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n'));
  if(actual!==expected)throw Error('Frozen archive '+commit+' differs: '+file);
 }
 const output=sha256(fs.readFileSync(path.join(root,manifest.output.path),'utf8').replace(/\r\n?/g,'\n'));if(output!==manifest.output.sha256)throw Error('Frozen standalone differs: '+commit);
 return{commit,inputs:manifest.inputs,output:manifest.output};
}
export const verifyOracle=root=>verifyRevision(ENGINE_ORACLE,root);
export function sourceManifest(root=process.cwd()){
 const git=(...args)=>{try{return execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{return null;}};
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'tools/build_manifest.json'),'utf8'));
 const actual={};for(const file of Object.keys(manifest.inputs))actual[file]=sha256(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n'));
 const stale=Object.keys(actual).filter(file=>actual[file]!==manifest.inputs[file]);
 const output=sha256(fs.readFileSync(path.join(root,manifest.output.path),'utf8').replace(/\r\n?/g,'\n'));
 if(output!==manifest.output.sha256)stale.push(manifest.output.path);
 if(stale.length)throw Error('Stale build manifest: '+stale.join(', ')+'; rebuild before measuring.');
 const read=file=>{try{return fs.readFileSync(file,'utf8').trim();}catch{return null;}};
 const harness=process.argv[1]&&fs.existsSync(process.argv[1])?{path:path.relative(root,process.argv[1]),sha256:sha256(fs.readFileSync(process.argv[1]))}:null;
 return{schema:1,oracle:ENGINE_ORACLE,commit:git('rev-parse','HEAD'),dirtyWorktree:!!git('status','--porcelain'),source:actual,harness,build:manifest,
  toolchain:{node:process.version,controllerV8:process.versions.v8,platform:process.platform,arch:process.arch,lockSHA256:sha256(fs.readFileSync(path.join(root,'tools/package-lock.json')))},
  host:{cpu:os.cpus()[0]?.model,logicalCPUs:os.cpus().length,memoryBytes:os.totalmem(),cpuMax:read('/sys/fs/cgroup/cpu.max'),memoryMax:read('/sys/fs/cgroup/memory.max')},
  qualification:{referenceHardware:'Core i5-1135G7 / Iris Xe / 16 GB dual-channel / current Chrome / 1920×1080 DPR 1',qualified:false,reason:'Requires explicit reference-device validation; software/cloud evidence cannot qualify hardware.'}};
}
// Read before a timed window. A Node controller and a Chromium simulation may
// have different transcendental implementations even on the same machine.
export async function browserRuntimeIdentity(browser){
 const client=await browser.target().createCDPSession();let failed=false;
 try{
  const version=await client.send('Browser.getVersion');
  for(const key of ['product','revision','jsVersion','protocolVersion'])if(typeof version[key]!=='string'||!version[key].trim())throw Error('Missing browser runtime identity: '+key);
  return{schema:1,engine:'chromium-v8',...version,controller:{node:process.version,v8:process.versions.v8}};
 }catch(error){failed=true;throw error;}
 finally{try{await client.detach();}catch(error){if(!failed)throw error;}}
}
export function summary(values){
 const a=values.filter(Number.isFinite).toSorted((a,b)=>a-b),at=p=>a.length?a[Math.min(a.length-1,Math.ceil(a.length*p)-1)]:null;
 return{count:a.length,median:at(.5),p95:at(.95),p99:at(.99),max:a.at(-1)??null,total:a.reduce((n,v)=>n+v,0),missedBudgets:a.filter(n=>n>1000/60+.05).length};
}
export class BrowserTrace{
 constructor(client,file){this.client=client;this.file=file;this.started=false;this.fd=null;this.first=true;}
 async start(){
  if(this.started)throw Error('Trace already started.');
  this.fd=fs.openSync(this.file,'wx');fs.writeSync(this.fd,'{"traceEvents":[\n');this.first=true;this.started=true;
  // Keep trace objects out of the timed window's retained controller heap.
  // Each CDP chunk is written immediately; statistics are computed after stop.
  this.listener=({value})=>{if(!value.length)return;fs.writeSync(this.fd,(this.first?'':',\n')+value.map(event=>JSON.stringify(event)).join(',\n'));this.first=false;};
  this.client.on('Tracing.dataCollected',this.listener);
  try{await this.client.send('Tracing.start',{categories:'toplevel,devtools.timeline,disabled-by-default-devtools.timeline.frame,blink.user_timing,cc,gpu,benchmark',options:'record-as-much-as-possible',transferMode:'ReportEvents'});}
  catch(error){this.client.off('Tracing.dataCollected',this.listener);fs.writeSync(this.fd,'\n]}\n');fs.closeSync(this.fd);this.fd=null;this.started=false;throw error;}
 }
 async stop(){
  if(!this.started)return null;let onComplete;const complete=new Promise(resolve=>{onComplete=resolve;this.client.once('Tracing.tracingComplete',onComplete);});
  try{await this.client.send('Tracing.end');await complete;}
  finally{this.client.off('Tracing.dataCollected',this.listener);this.client.off('Tracing.tracingComplete',onComplete);this.started=false;fs.writeSync(this.fd,'\n]}\n');fs.closeSync(this.fd);this.fd=null;}
  const counts={},durations={},presented=[];let eventCount=0;
  const lines=createInterface({input:fs.createReadStream(this.file),crlfDelay:Infinity});
  for await(const raw of lines){const line=raw.trim();if(!line||line==='{"traceEvents":['||line===']}')continue;const e=JSON.parse(line.endsWith(',')?line.slice(0,-1):line);eventCount++;counts[e.name]=(counts[e.name]||0)+1;if(e.ph==='X'&&Number.isFinite(e.dur))(durations[e.name]??=[]).push(e.dur/1000);if(['FramePresented','Display::FrameDisplayed','PresentationFeedback'].includes(e.name))presented.push(e.ts/1000);}
  presented.sort((a,b)=>a-b);
  const result={file:this.file,eventCount,eventCounts:counts,durations:Object.fromEntries(Object.entries(durations).map(([k,v])=>[k,summary(v)])),
   presentedIntervalsMs:summary(presented.slice(1).map((at,i)=>at-presented[i])),presentationSupported:presented.length>1,
   note:'DrawFrame and requestAnimationFrame are submission diagnostics, not proof of display presentation. Missing presentation feedback cannot pass a presented-frame hardware gate.'};
  return result;
 }
}
