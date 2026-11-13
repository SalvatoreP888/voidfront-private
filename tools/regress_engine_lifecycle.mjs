import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {sourceManifest} from './engine_evidence.mjs';
const out=path.resolve(process.env.VF_EVIDENCE_DIR||'_scratch/vf074/lifecycle');fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser([],{protocolTimeout:300000}),report={provenance:sourceManifest(),cachedInspection:process.env.VF_LIFECYCLE_CACHED_INSPECTION==='1',cycles:[],complete:false,label:'20 real world/start/load/build/trial/dispose cycles; main-heap retainer analysis and separate worker usage'};
const persist=()=>fs.writeFileSync(path.join(out,'lifecycle.json'),JSON.stringify(report,null,2)+'\n');
try{
 const mainFallback=process.env.VF_LIFECYCLE_EXECUTION==='main';report.execution=mainFallback?'main':'worker';
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(main=>{requestAnimationFrame=()=>0;if(main)globalThis.Worker=undefined;},mainFallback);const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());if(process.env.VF_FLEET_TRANSPORT)url.searchParams.set('transport',process.env.VF_FLEET_TRANSPORT);await gotoApp(page,url.href);await waitAppReady(page);
 const cdp=await page.createCDPSession();
 const reset=()=>page.evaluate(async()=>{const g=vf();g.__studio.pause(true);await g.__execution.barrier();await g.__v3.start({...g.__v3.configuration(),map:'open-space',defender:'aegis',attacker:'veyra',seed:74074,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1100,teams:['aegis','veyra'].map(f=>[['fighter',24],['frigate',4],['destroyer',2],['cruiser',2]].map(([type,count])=>({blueprint:g.__shipyard.preset(f,type),count})))}});g.__studio.pause(true);await g.__execution.barrier();});
 async function cycle(index){
  await reset();const result=await page.evaluate(async({index,cachedInspection})=>{const g=vf();await g.__execution.advance(60);g.__test.render(.5);const id=g.__test.state().ships.find(s=>s.alive).id,inspection=await g.__execution.inspect(id);const save=await g.__v3.capture();await g.__v3.load(save);await g.__execution.advance(1);const bp=g.__shipyard.preset('aegis','frigate');await g.__shipyard.deploy(bp,0,1);await g.__execution.barrier();if(index%5===0){await g.__studio.trial(bp,'aegis','frigate',74074);await g.__execution.advance(30);await g.__studio.retry();await g.__studio.return();await g.__execution.barrier();}g.__test.render(.25);g.__test.render(.75);let cachedReport=false;
   if(cachedInspection){
    const body=g.__test.state().ships.find(s=>s.alive&&s.type==='cruiser')||g.__test.state().ships.find(s=>s.alive),reference=await g.__execution.inspect(body.id),expected=JSON.stringify(reference.systems),deadline=Date.now()+30000;
    while(JSON.stringify(g.__shipSystems.inspect(body.id))!==expected&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,0));
    if(!reference.systems||JSON.stringify(g.__shipSystems.inspect(body.id))!==expected)throw Error('The real UI inspector cache did not publish the acknowledged current report.');
    cachedReport=true;
   }
   return{tick:g.__test.state().tick,ships:g.__test.state().ships.length,inspection:!!inspection.systems,cachedReport,execution:g.__execution.status().execution};},{index,cachedInspection:report.cachedInspection});
  await cdp.send('HeapProfiler.collectGarbage');const workers=page.workers();assert.equal(workers.length,mainFallback?0:1,'Only the current authoritative host survives.');if(workers.length)await workers[0].client.send('HeapProfiler.collectGarbage');const main=await cdp.send('Runtime.getHeapUsage'),worker=workers.length?await workers[0].client.send('Runtime.getHeapUsage'):null;assert(result.inspection);if(report.cachedInspection)assert(result.cachedReport,'Every measured lifecycle populates the UI-owned inspection report.');assert.deepEqual(errors,[]);const row={index,...result,workers:workers.length,main,worker};report.cycles.push(row);persist();console.log(JSON.stringify({cycle:index,workers:row.workers,mainBytes:main.usedSize,workerBytes:worker?.usedSize??null}));
 }
 async function snapshot(name){await cdp.send('HeapProfiler.collectGarbage');const file=path.join(out,name+'.heapsnapshot'),fd=fs.openSync(file,'w'),listener=({chunk})=>fs.writeSync(fd,chunk);cdp.on('HeapProfiler.addHeapSnapshotChunk',listener);try{await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false});}finally{cdp.off('HeapProfiler.addHeapSnapshotChunk',listener);fs.closeSync(fd);}return file;}
 for(let i=-3;i<0;i++)await cycle(i);report.cycles.length=0;await reset();const baseline=await snapshot('baseline');
 for(let i=0;i<20;i++)await cycle(i);const target=await snapshot('target');await reset();await cdp.send('HeapProfiler.collectGarbage');report.finalHeap=await cdp.send('Runtime.getHeapUsage');const final=await snapshot('final');
 report.snapshots={baseline,target,final};report.errors=errors;report.complete=true;persist();await browser.close();
 // MemLab analyzes a single persistent main VM. New worker VMs have distinct
 // heap ID spaces, so their samples are reported separately, never diffed as
 // though they were one heap.
 if(process.stdout.columns===undefined)process.stdout.columns=120;
 const require=createRequire(import.meta.url),{findLeaksBySnapshotFilePaths}=require('@memlab/api');
 const leaks=await findLeaksBySnapshotFilePaths(baseline,target,final,{workDir:path.join(out,'memlab'),consoleMode:'SILENT'});
 report.memlab={version:'2.0.6',leakClusters:leaks.length,traces:leaks};persist();
 console.log('MemLab retained clusters: '+leaks.length+'; raw traces and all heap snapshots retained.');
}catch(error){report.failure=error.stack;persist();throw error;}finally{if(browser.connected)await browser.close();}
