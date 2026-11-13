import fs from 'node:fs';import assert from 'node:assert/strict';
import {launchBrowser} from '../../../tools/harness.mjs';
import {browserRuntimeIdentity,summary} from '../../../tools/engine_evidence.mjs';
const sources=Object.fromEntries(['baseline','element-index'].map(n=>[n,fs.readFileSync('_scratch/vf085/prototype/'+n+'.cjs','utf8')]));
const {browser}=await launchBrowser([],{protocolTimeout:300000}),report={label:'Predeclared long-window isolated Chrome-worker diagnostic; not full-game timing or hardware qualification',protocol:'long-v2: 16384 warm queries, 65536 measured queries, fixed 300M arithmetic calibration before/after; original 18% tolerance',browserRuntime:await browserRuntimeIdentity(browser),cases:[],complete:false};
try{const page=await browser.newPage();for(let pair=0;pair<5;pair++)for(const name of pair%2?['element-index','baseline']:['baseline','element-index']){
 const result=await page.evaluate(async source=>{
  const workerSource='const module={exports:{}};\n'+source+'\n('+String(function(){onmessage=()=>{
   const C=module.exports;let seed=85085;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const rounds=Array.from({length:4096},(_,i)=>({x:4000+(random()-.5)*2200,y:4000+(random()-.5)*2200,vx:(random()-.5)*1200,vy:(random()-.5)*1200,r:1+random()*4,blastRadius:random()*50,damage:random()*400,team:i%2,source:i,age:random(),maxAge:2+random()*3}));
   const ships=Array.from({length:512},(_,i)=>({id:90000+i,x:4000+i%24,y:4000+(i>>4)%24,vx:(i%7-3)*5,vy:(i%11-5)*3,r:6+i%3,team:i%2,d:{hp:90}}));
   const field=new C.ThreatField();field.build(rounds);let sink=0;const batch=()=>{for(const s of ships){const h=field.nearest(s,130);if(h)sink+=h.p.source+h.time+h.x+h.y;}};
   for(let i=0;i<32;i++)batch();
   const calibration=()=>{let x=1;const t=performance.now();for(let i=0;i<300000000;i++)x=x*1.0000001+1e-9;return{ms:performance.now()-t,sink:x};};calibration();const first=calibration(),times=[];
   for(let i=0;i<128;i++){const t=performance.now();batch();times.push(performance.now()-t);}
   postMessage({times,calibration:{first,last:calibration()},sink,kernels:C.kernels(),queries:128*ships.length});
  };})+')();';
  const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'})),worker=new Worker(url);try{return await new Promise((resolve,reject)=>{worker.onmessage=e=>resolve(e.data);worker.onerror=e=>reject(Error(e.message));worker.postMessage(0);});}finally{worker.terminate();URL.revokeObjectURL(url);}
 },sources[name]);
 assert.equal(result.kernels.engine,'rust-wasm');assert.equal(result.kernels.fallbacks,0);report.cases.push({pair,name,...result,summary:summary(result.times)});console.log(JSON.stringify({pair,name,median:summary(result.times).median,calibration:result.calibration}));
 }
 assert.equal(new Set(report.cases.map(c=>c.sink)).size,1);report.aggregate=Object.fromEntries(Object.keys(sources).map(n=>[n,summary(report.cases.filter(c=>c.name===n).flatMap(c=>c.times))]));const values=report.cases.flatMap(c=>[c.calibration.first.ms,c.calibration.last.ms]),median=summary(values).median;report.calibration={values,spreadFraction:(Math.max(...values)-Math.min(...values))/median,tolerance:.18};report.timingUsable=report.calibration.spreadFraction<=.18;report.complete=true;
}catch(error){report.failure=error.stack;throw error;}finally{fs.writeFileSync('_scratch/vf085/prototype/benchmark-long.json',JSON.stringify(report,null,2)+'\n');await browser.close();}
