// Sequential, reproducible paid-combat runs. Never infer reference hardware
// qualification from this runner's completion or from callback cadence.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {sourceManifest} from './engine_evidence.mjs';
const mode=process.argv[2]||'diagnostic';
if(!['diagnostic','stability','qualification'].includes(mode))throw Error('Choose diagnostic, stability or qualification.');
const root=path.resolve(process.env.VF_EVIDENCE_DIR||'_scratch/vf074/performance-'+mode);
fs.mkdirSync(root,{recursive:true});
const report={mode,provenance:sourceManifest(),referenceHardwareQualified:false,runs:[],complete:false};
const persist=()=>fs.writeFileSync(path.join(root,'runs.json'),JSON.stringify(report,null,2)+'\n');
const cases=mode==='stability'?[{name:'2048-a',size:2048,seconds:900},{name:'2048-b',size:2048,seconds:900}]:[
 ...[64,128,256,512,1024,2048].map(size=>({name:'scale-'+size,size,seconds:mode==='qualification'?300:15})),
 ...['capital','ordnance','terrain'].map(kind=>({name:kind+'-1024',size:1024,kind,seconds:mode==='qualification'?300:15})),
 {name:'damaged-1024',size:1024,warmup:600,seconds:mode==='qualification'?300:15},
 ...(mode==='diagnostic'?[{name:'trace-1024',size:1024,seconds:15,trace:true}]:[])
];
let child,interrupted=false;
const selected=process.env.VF_PERF_CASES?.split(',');if(selected?.some(name=>!cases.some(c=>c.name===name)))throw Error('Unknown performance fixture selection.');report.selectedCases=selected||cases.map(c=>c.name);
const stop=()=>{interrupted=true;child?.kill('SIGTERM');};process.once('SIGINT',stop);process.once('SIGTERM',stop);
try{
 for(const fixture of cases.filter(c=>!selected||selected.includes(c.name))){
  if(interrupted)break;
  const env={...process.env,VF_EVIDENCE_DIR:path.join(root,fixture.name),VF_FLEET_SHIPS:String(fixture.size),VF_FLEET_SECONDS:String(fixture.seconds),VF_FLEET_RUNS:mode==='qualification'?'3':'1',VF_FLEET_WARMUP_TICKS:String(fixture.warmup||0),VF_FLEET_FIXTURE:fixture.kind||'mixed',VF_FLEET_TRACE:mode==='qualification'||fixture.trace?'1':'0',VF_FLEET_NATIVE_CANVAS:mode==='qualification'?'1':process.env.VF_FLEET_NATIVE_CANVAS||'0',VF_FLEET_PROFILE:'0',VF_FLEET_QUALITY:'high'};
  const row={...fixture,directory:env.VF_EVIDENCE_DIR,complete:false};report.runs.push(row);persist();
  const status=await new Promise((resolve,reject)=>{child=spawn(process.execPath,['tools/benchmark_fleet_warfare.mjs'],{env,stdio:'inherit'});child.once('error',reject);child.once('exit',(code,signal)=>resolve({code,signal}));});
  row.status=status;row.complete=status.code===0;persist();
 }
 report.cancelled=interrupted;report.complete=!interrupted&&report.runs.length===report.selectedCases.length&&report.runs.every(row=>row.complete);persist();
 if(interrupted)throw Error('Performance run interrupted; partial evidence retained.');
 if(!report.complete)throw Error('Failed performance runs: '+report.runs.filter(row=>!row.complete).map(row=>row.name).join(', '));
}catch(error){report.failure=error.stack;persist();throw error;}
finally{process.off('SIGINT',stop);process.off('SIGTERM',stop);}
