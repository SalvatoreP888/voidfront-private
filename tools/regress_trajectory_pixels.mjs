// Compare full live trajectory images. Simultaneous worlds are correctness-only.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
import {sourceManifest} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf078/trajectory-pixels';fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser([],{protocolTimeout:600000}),report={provenance:sourceManifest(),label:'Full native Canvas pixels at identical committed live projectile steps; correctness only',cases:[],complete:false};
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});const url=new URL(resolveBaseUrl());url.searchParams.set('execution','sync');await gotoApp(page,url.href);await waitAppReady(page);
 for(const kind of ['mixed','ordnance']){
  const fixture=await page.evaluate(prepareFleetBattle,{size:256,kind});
  await page.evaluate(async()=>{
   const g=vf();g.__test.step(20);const save=await g.__v3.capture(),rect=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));
   globalThis.__trajectoryWorkers=[];for(const transport of ['lanes-v1','packed-v1']){const w=await VFSimulationWorker.create({controls,viewport:{width:rect.width,height:rect.height},search:'?transport='+transport});await w.load(save);__trajectoryWorkers.push(w);}
  });
  for(const ticks of [1,39,60]){
   const result=await page.evaluate(async({ticks,bounds})=>{
    const workers=__trajectoryWorkers;for(const w of workers)await w.advance(ticks);const frames=[];for(const w of workers)frames.push(await w.snapshot());const before=await Promise.all(workers.map(w=>w.capture())),images=[];
    for(const frame of frames){
     const g=vf(),mirror=g.__simulationMirror;mirror.newBattle();mirror.publish(frame);g.__v3.visitCamera({x:bounds.x+bounds.w/2,y:bounds.y+bounds.h/2,z:90});
     const hashes=[];for(const fraction of [0,.125,.5,.875,1]){g.__test.render(fraction);const c=document.getElementById('space'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;hashes.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))].map(n=>n.toString(16).padStart(2,'0')).join(''));}images.push(hashes);
    }
    const after=await Promise.all(workers.map(w=>w.capture())),packed=frames[1].presentation.projectiles;
    return{ticks,tick:frames[0].tick,rounds:frames[0].rounds.length,activeSamples:packed.rows.length,terminals:packed.terminal.length,points:packed.rows.reduce((n,p)=>n+p[1].count,0)+packed.terminal.reduce((n,t)=>n+t.row.count,0),images,workerStateUnchanged:JSON.stringify(before)===JSON.stringify(after)};
   },{ticks,bounds:fixture.bounds});
   report.cases.push({kind,...result});assert(result.workerStateUnchanged,'Rendering never changes an authoritative field.');assert.deepEqual(result.images[1],result.images[0],kind+' full live trajectory pixels differ');console.log('PASS '+kind+' tick '+result.tick+': '+result.activeSamples+' live traces, '+result.terminals+' terminal traces, five full-image hashes');
  }
  await page.screenshot({path:path.join(out,kind+'.png')});await page.evaluate(()=>{for(const w of __trajectoryWorkers)w.close();});
  // The mirror replaced the local render world; the next fixture begins from
  // its last committed save to restore authoritative local ownership.
  if(kind==='mixed')await page.reload({waitUntil:'load'});if(kind==='mixed')await waitAppReady(page);
 }
 assert(report.cases.some(row=>row.activeSamples>0));assert(report.cases.some(row=>row.terminals>0),'Exercise consumed projectile presentation in actual paid combat.');assert.deepEqual(errors,[]);report.errors=errors;report.complete=true;
}catch(error){report.failure=error.stack;throw error;}
finally{fs.writeFileSync(path.join(out,'trajectory-pixels.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
