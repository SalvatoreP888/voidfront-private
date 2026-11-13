// Compare the entire decoded presentation graph, including aliases and material,
// at identical paid ticks. Two workers are used for correctness, not timing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
import {sourceManifest} from './engine_evidence.mjs';
const transports=process.env.VF_VIEW_TRANSPORTS?.split(',')||['retained-v1','lanes-v1'];assert.equal(transports.length,2);
const publications=process.env.VF_VIEW_PUBLICATIONS?.split(',')||['default','default'];assert.equal(publications.length,2);assert(publications.every(v=>['default','fresh'].includes(v)));
const views=process.env.VF_VIEW_PROGRAMS?.split(',')||['generic','generic'];assert.equal(views.length,2);assert(views.every(v=>['generic','schema-v1'].includes(v)));
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf077/view-graphs',size=Number(process.env.VF_FLEET_SHIPS||1024);fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser([],{protocolTimeout:600000}),report={label:'Exact decoded graph differential; simultaneous worlds are correctness-only',provenance:sourceManifest(),transports,publications,views,cases:[],complete:false};
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 const url=new URL(resolveBaseUrl());url.searchParams.set('execution','sync');await gotoApp(page,url.href);await waitAppReady(page);report.fixture=await page.evaluate(prepareFleetBattle,size);
 report.identities=await page.evaluate(async ({transports,publications,views})=>{
  vf().__test.step(20);const save=await vf().__v3.capture(),r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));
  globalThis.__viewExactLayout=transports[0]===transports[1]||transports.every(t=>['packed-v1','islands-v1'].includes(t));globalThis.__viewWorkers=[];for(let i=0;i<transports.length;i++){const transport=transports[i],query=new URLSearchParams({transport});if(publications[i]==='fresh')query.set('publication','fresh');if(views[i]==='schema-v1')query.set('view','schema-v1');const w=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},search:'?'+query});await w.load(save);__viewWorkers.push(w);}return __viewWorkers.map(w=>w.ready);
 },{transports,publications,views});
 assert.equal(report.identities[0].transport,transports[0]);assert.equal(report.identities[1].transport,transports[1]);
 for(const ticks of [0,1,19,40,60]){
  const row=await page.evaluate(async ticks=>{
   const [a,b]=__viewWorkers;if(ticks){await a.advance(ticks);await b.advance(ticks);}const roots=[await a.snapshot(),await b.snapshot()],seen=[new WeakMap(),new WeakMap()],work=[[roots[0],roots[1],'$']];let nodes=0,fields=0,trajectoryValues=0;
   const traces=roots[1].presentation.projectiles,packed=traces.format==='trace-f64-v1'&&roots[0].presentation.projectiles.format!=='trace-f64-v1',traceRows=new WeakSet(),tracePoints=new WeakMap();if(packed)for(const row of [...traces.rows.map(pair=>pair[1]),...traces.terminal.map(t=>t.row)]){traceRows.add(row);tracePoints.set(row.points,row.count);}
   const fail=(path,reason,x,y)=>({path,reason,a:typeof x==='object'?x?.constructor?.name:String(x),b:typeof y==='object'?y?.constructor?.name:String(y)});
   while(work.length){
    const [x,y,p]=work.pop();if(p==='$.physics')continue;if(Object.is(x,y))continue;fields++;
    if(typeof x!==typeof y||!x||!y||typeof x!=='object')return{ticks,failure:fail(p,'value',x,y)};
    if(seen[0].has(x)||seen[1].has(y)){if(seen[0].get(x)!==y||seen[1].get(y)!==x)return{ticks,failure:fail(p,'alias identity',x,y)};continue;}
    seen[0].set(x,y);seen[1].set(y,x);nodes++;
    if(tracePoints.has(y)){const count=tracePoints.get(y);if(!Array.isArray(x)||x.length!==count||!(y instanceof Float64Array)||y.length<count*5)return{ticks,failure:fail(p,'trajectory shape',x,y)};for(let i=0;i<count;i++){const names=['t','x','y','vx','vy'];if(Object.keys(x[i]).sort().join(',')!=='t,vx,vy,x,y')return{ticks,failure:fail(p,'point fields',x[i],y)};for(let j=0;j<5;j++){trajectoryValues++;if(!Object.is(x[i][names[j]],y[i*5+j]))return{ticks,failure:fail(p+'['+i+'].'+names[j],'trajectory value',x[i][names[j]],y[i*5+j])};}}continue;}
    if(x.constructor!==y.constructor)return{ticks,failure:fail(p,'constructor',x,y)};
    if(ArrayBuffer.isView(x)){if(x.length!==y.length)return{ticks,failure:fail(p,'typed length',x,y)};for(let i=0;i<x.length;i++)if(!Object.is(x[i],y[i]))return{ticks,failure:fail(p+'['+i+']','material',x[i],y[i])};continue;}
    if(Array.isArray(x)&&x.length!==y.length)return{ticks,failure:fail(p,'array length',x,y)};
    if(x instanceof Map||x instanceof Set){const left=[...x],right=[...y];if(left.length!==right.length)return{ticks,failure:fail(p,'collection size',x,y)};for(let i=0;i<left.length;i++)work.push([left[i],right[i],p+'['+i+']']);continue;}
    if(__viewExactLayout){const left=Reflect.ownKeys(x),right=Reflect.ownKeys(y);if(left.join('\0')!==right.join('\0'))return{ticks,failure:{path:p,reason:'property order',left,right}};for(const key of left){const a=Object.getOwnPropertyDescriptor(x,key),b=Object.getOwnPropertyDescriptor(y,key);for(const attr of ['writable','enumerable','configurable','get','set'])if(!Object.is(a[attr],b[attr]))return{ticks,failure:fail(p+'.'+key,'property descriptor '+attr,a,b)};}}
    const left=Object.keys(x).sort(),right=Object.keys(y).filter(k=>!(packed&&y===traces&&k==='format')&&!(traceRows.has(y)&&k==='count')).sort();if(left.join('\0')!==right.join('\0'))return{ticks,failure:{path:p,reason:'keys',left,right}};
    for(const k of left)work.push([x[k],y[k],p+'.'+k]);
   }
   return{ticks,nodes,fields,trajectoryValues,rounds:roots[0].rounds.length,ships:roots[0].ships.length,transports:__viewWorkers.map(w=>w.metadata.transport),viewPrograms:__viewWorkers.map(w=>w.metadata.viewPrograms)};
  },ticks);
  report.cases.push(row);assert(!row.failure,JSON.stringify(row.failure));for(let i=0;i<views.length;i++){if(views[i]==='schema-v1'){assert.equal(row.viewPrograms[i].backend,'schema-v1');assert(row.viewPrograms[i].shaped>0&&row.viewPrograms[i].writes>0,'The candidate must actually consume predeclared objects and numeric programs.');}if(transports[i]==='islands-v1'){assert(row.transports[i].immutableReach?.builds>0,'Immutable reachability must actually be built.');if(ticks)assert(row.transports[i].immutableReach?.hits>0,'Later snapshots must reuse immutable reachability.');}}console.log('PASS '+size+'-ship presentation graph, aliases and material after '+ticks+' paid ticks; '+row.nodes+' nodes');
 }
 assert.deepEqual(errors,[]);report.errors=errors;report.complete=true;
}catch(error){report.failure=error.stack;throw error;}
finally{fs.writeFileSync(path.join(out,'view-graphs.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
