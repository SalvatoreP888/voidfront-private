// Shared provenance for performance evidence. Never substitute a historical
// label for the actual checkout, or a source hash for the served build.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
export const ENGINE_ORACLE='aeb706cfe7e7d76f2c8e523bd017262df9c926ba';
export const sha256=value=>crypto.createHash('sha256').update(value).digest('hex');
export function verifyOracle(root){
 const manifest=JSON.parse(execFileSync('git',['show',ENGINE_ORACLE+':tools/build_manifest.json'],{encoding:'utf8',maxBuffer:8*1024*1024}));
 for(const [file,expected] of Object.entries(manifest.inputs)){
  const actual=sha256(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n'));
  if(actual!==expected)throw Error('Frozen oracle archive differs: '+file);
 }
 return{commit:ENGINE_ORACLE,inputs:manifest.inputs,output:manifest.output};
}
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
  toolchain:{node:process.version,platform:process.platform,arch:process.arch,lockSHA256:sha256(fs.readFileSync(path.join(root,'tools/package-lock.json')))},
  host:{cpu:os.cpus()[0]?.model,logicalCPUs:os.cpus().length,memoryBytes:os.totalmem(),cpuMax:read('/sys/fs/cgroup/cpu.max'),memoryMax:read('/sys/fs/cgroup/memory.max')},
  qualification:{referenceHardware:'Core i5-1135G7 / Iris Xe / 16 GB dual-channel / current Chrome / 1920×1080 DPR 1',qualified:false,reason:'Requires explicit reference-device validation; software/cloud evidence cannot qualify hardware.'}};
}
export function summary(values){
 const a=values.filter(Number.isFinite).toSorted((a,b)=>a-b),at=p=>a.length?a[Math.min(a.length-1,Math.ceil(a.length*p)-1)]:null;
 return{count:a.length,median:at(.5),p95:at(.95),p99:at(.99),max:a.at(-1)??null,total:a.reduce((n,v)=>n+v,0),missedBudgets:a.filter(n=>n>1000/60+.05).length};
}
export class BrowserTrace{
 constructor(client,file){this.client=client;this.file=file;this.events=[];this.started=false;}
 async start(){
  if(this.started)throw Error('Trace already started.');this.started=true;
  this.listener=({value})=>this.events.push(...value);this.client.on('Tracing.dataCollected',this.listener);
  await this.client.send('Tracing.start',{categories:'toplevel,devtools.timeline,disabled-by-default-devtools.timeline.frame,blink.user_timing,cc,gpu,benchmark',options:'record-as-much-as-possible',transferMode:'ReportEvents'});
 }
 async stop(){
  if(!this.started)return null;const complete=new Promise(resolve=>this.client.once('Tracing.tracingComplete',resolve));
  await this.client.send('Tracing.end');await complete;this.client.off('Tracing.dataCollected',this.listener);this.started=false;
  fs.writeFileSync(this.file,JSON.stringify({traceEvents:this.events}));
  const counts={},durations={};for(const e of this.events){counts[e.name]=(counts[e.name]||0)+1;if(e.ph==='X'&&Number.isFinite(e.dur))(durations[e.name]??=[]).push(e.dur/1000);}
  const presented=this.events.filter(e=>['FramePresented','Display::FrameDisplayed','PresentationFeedback'].includes(e.name)).map(e=>e.ts/1000).sort((a,b)=>a-b);
  const result={file:this.file,eventCount:this.events.length,eventCounts:counts,durations:Object.fromEntries(Object.entries(durations).map(([k,v])=>[k,summary(v)])),
   presentedIntervalsMs:summary(presented.slice(1).map((at,i)=>at-presented[i])),presentationSupported:presented.length>1,
   note:'DrawFrame and requestAnimationFrame are submission diagnostics, not proof of display presentation. Missing presentation feedback cannot pass a presented-frame hardware gate.'};
  this.events.length=0;return result;
 }
}
