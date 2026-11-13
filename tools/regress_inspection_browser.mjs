import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {sourceManifest,browserRuntimeIdentity} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf084/inspection-browser';fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser([],{protocolTimeout:300000}),report={label:'Actual canonical hosts with deliberately delayed cold inspection delivery; correctness only',provenance:sourceManifest(),browserRuntime:await browserRuntimeIdentity(browser),cases:[],complete:false};
try{
 for(const execution of ['worker','fallback']){
  const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});
  await page.evaluateOnNewDocument(fallback=>{requestAnimationFrame=()=>0;if(fallback)globalThis.Worker=class{constructor(){throw Error('Deliberate unavailable worker');}};},execution==='fallback');
  const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());url.searchParams.set('execution','sync');await gotoApp(page,url.href);await waitAppReady(page);
  const setup=await page.evaluate(async()=>{
   globalThis.__inspectionCalls=0;globalThis.__heldInspections=[];globalThis.__holdNextInspection=false;
   const create=VFSimulationWorker.create;VFSimulationWorker.create=async(...args)=>{const client=await create(...args),inspect=client.inspect;client.inspect=async id=>{const hold=__holdNextInspection;__holdNextInspection=false;__inspectionCalls++;const row=await inspect(id);return hold?await new Promise(resolve=>__heldInspections.push({row,resolve})):row;};return client;};
   const g=vf();globalThis.__inspectionConfig={...g.__v3.configuration(),map:'open-space',defender:'aegis',attacker:'machine',seed:84084,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1100,teams:['aegis','machine'].map(f=>[{blueprint:g.__shipyard.preset(f,'frigate'),count:1}])}};
   await g.__v3.start(__inspectionConfig);g.__studio.pause(true);g.__test.step(2);await g.__execution.activate();await g.__execution.barrier();globalThis.__inspectionId=g.__test.state().ships.find(s=>s.alive&&s.catastrophe?.reactors.length).id;
   globalThis.__inspectionBeforeSave=JSON.stringify(await g.__v3.capture());const beforeCalls=__inspectionCalls,first=g.__shipSystems.inspect(__inspectionId);return{execution:g.__execution.status().execution,id:__inspectionId,beforeCalls,first};
  });
  assert.equal(setup.execution,execution==='worker'?'worker':'main');assert.equal(setup.first,null);
  await page.waitForFunction(()=>vf().__shipSystems.inspect(__inspectionId)!==null);
  const paused=await page.evaluate(async()=>{
   const g=vf(),before=g.__shipSystems.inspect(__inspectionId),beforeSaveUnchanged=JSON.stringify(await g.__v3.capture())===__inspectionBeforeSave,tick=g.__test.state().tick;
   const scrammed=await g.__catastrophe.scram(__inspectionId),reference=await g.__execution.inspect(__inspectionId);globalThis.__inspectionExpected=JSON.stringify(reference.systems);
   const calls=__inspectionCalls,cached=g.__shipSystems.inspect(__inspectionId);return{tick,afterTick:g.__test.state().tick,scrammed,beforeSaveUnchanged,before,after:reference.systems,calls,afterCalls:__inspectionCalls,cached};
  });
  assert(paused.beforeSaveUnchanged);assert(paused.scrammed);assert.equal(paused.afterTick,paused.tick);assert.notDeepEqual(paused.after,paused.before,'The paused reactor intervention changes real inspection data.');assert.equal(paused.afterCalls,paused.calls+1,'The acknowledged same-tick publication queues a fresh report.');
  await page.waitForFunction(()=>JSON.stringify(vf().__shipSystems.inspect(__inspectionId))===__inspectionExpected);
  await page.evaluate(async()=>{const g=vf();await g.__v3.start(__inspectionConfig);g.__studio.pause(true);await g.__execution.activate();globalThis.__inspectionId=g.__test.state().ships.find(s=>s.alive).id;__holdNextInspection=true;g.__shipSystems.inspect(__inspectionId);});
  await page.waitForFunction(()=>__heldInspections.length===1);
  const replacement=await page.evaluate(async()=>{const g=vf();await g.__v3.start(__inspectionConfig);g.__studio.pause(true);await g.__execution.activate();globalThis.__inspectionId=g.__test.state().ships.find(s=>s.alive).id;const calls=__inspectionCalls;__holdNextInspection=true;const details=g.__shipSystems.inspect(__inspectionId);return{calls,afterCalls:__inspectionCalls,details};});
  assert.equal(replacement.details,null);assert.equal(replacement.afterCalls,replacement.calls+1);
  await page.waitForFunction(()=>__heldInspections.length===2);
  const settled=await page.evaluate(async()=>{const g=vf(),before=JSON.stringify(await g.__v3.capture()),calls=__inspectionCalls;__heldInspections[0].resolve({...__heldInspections[0].row,systems:{obsolete:true}});await new Promise(resolve=>setTimeout(resolve,0));const pending=g.__shipSystems.inspect(__inspectionId),afterOldCalls=__inspectionCalls;__heldInspections[1].resolve(__heldInspections[1].row);await new Promise(resolve=>setTimeout(resolve,0));const current=g.__shipSystems.inspect(__inspectionId);return{calls,afterOldCalls,pending,current,expected:__heldInspections[1].row.systems,unchanged:JSON.stringify(await g.__v3.capture())===before};});
  assert.equal(settled.pending,null);assert.equal(settled.afterOldCalls,settled.calls,'Old cleanup does not admit a duplicate while the real new request is held.');assert.deepEqual(settled.current,settled.expected);assert(settled.unchanged);assert.deepEqual(errors,[]);assert.equal(page.workers().length,execution==='worker'?1:0);
  report.cases.push({execution,actual:setup.execution,pausedCommandTick:paused.tick,pausedDataChanged:true,pausedRefreshQueued:true,lateReplyIgnored:true,cleanupOwned:true,captureUnchanged:true,errors});console.log('PASS '+execution+': actual paused SCRAM refresh, world/ID replacement and delayed reply cleanup without authority changes');await page.close();
 }
 report.complete=true;
}catch(error){report.failure=error.stack;throw error;}
finally{fs.writeFileSync(path.join(out,'inspection-browser.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
