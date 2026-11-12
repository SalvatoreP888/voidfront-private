// Unprofiled paired fixed-work comparisons. RPC and decode time are included;
// this is a throughput diagnostic, never a presented-frame qualification.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {createStaticServer} from './serve.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
import {ENGINE_ORACLE,sourceManifest,summary,sha256,verifyOracle} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf074/paired',size=Number(process.env.VF_FLEET_SHIPS||1024),runs=Number(process.env.VF_PAIR_RUNS||5),ticks=Number(process.env.VF_PAIR_TICKS||60);fs.mkdirSync(out,{recursive:true});
if(!Number.isInteger(runs)||runs<5||!Number.isInteger(ticks)||ticks<30)throw Error('At least five pairs and thirty paid ticks are required.');
verifyOracle(path.resolve('_scratch/vf074/oracle'));
const server=createStaticServer({root:path.resolve('_scratch/vf074/oracle/modular')});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const {browser,args}=await launchBrowser([],{protocolTimeout:600000}),report={oracle:ENGINE_ORACLE,provenance:sourceManifest(),size,runs,ticks,browser:await browser.version(),args,instrumented:false,label:'Fixed paid combat; includes ordered RPC/transfer/decode; no CPU profiler and no display FPS claim',cases:[],orders:[],complete:false};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v,hash=v=>sha256(JSON.stringify(canonical(v)));
const persist=()=>fs.writeFileSync(path.join(out,'paired.json'),JSON.stringify(report,null,2)+'\n');
try{
 const selected=(process.env.VF_PAIR_CASES||'baseline,packet').split(',');const pages=[];for(const [name,base,transport]of [['baseline',`http://127.0.0.1:${server.address().port}/`,'legacy'],['packet',resolveBaseUrl(),'packet-v3'],['legacy',resolveBaseUrl(),'legacy'],['projection',resolveBaseUrl(),'projection-v1'],['numeric',resolveBaseUrl(),'numeric-v1']].filter(([name])=>selected.includes(name))){
  const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});const url=new URL(base);url.searchParams.set('execution','sync');if(name!=='baseline')url.searchParams.set('transport',transport);await gotoApp(page,url.href);await waitAppReady(page);pages.push({name,page,errors});
 }
 report.fixture={...await pages[0].page.evaluate(prepareFleetBattle,size),sha256:sha256(fs.readFileSync(new URL('./fleet_warfare_fixture.mjs',import.meta.url)))};const checkpoint=await pages[0].page.evaluate(async()=>{vf().__test.step(20);return vf().__v3.capture();});report.checkpointSHA256=hash(checkpoint);fs.writeFileSync(path.join(out,'checkpoint.json'),JSON.stringify(checkpoint));
 for(const {page}of pages)await page.evaluate(async save=>{await vf().__v3.load(save);vf().__studio.pause(true);const r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));globalThis.__pairedWorker=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},search:location.search});},checkpoint);
 for(let pair=0;pair<runs;pair++){
  const offset=pair%pages.length,rotated=[...pages.slice(offset),...pages.slice(0,offset)],order=Math.floor(pair/pages.length)%2?rotated.reverse():rotated;report.orders.push(order.map(p=>p.name));let expected=null;
  for(const {name,page,errors}of order){
   await page.bringToFront();
   await page.evaluate(async save=>{await __pairedWorker.load(save);await __pairedWorker.advance(10);await __pairedWorker.snapshot();await __pairedWorker.snapshot();},checkpoint);
   const workerClient=page.workers()[0].client;await workerClient.send('HeapProfiler.collectGarbage');const workerHeapBefore=await workerClient.send('Runtime.getHeapUsage');
   const result=await page.evaluate(async ticks=>{const w=__pairedWorker,step=[],publication=[],combined=[],encodes=[];for(let i=0;i<ticks;i++){const t=performance.now();await w.advance(1);step.push(performance.now()-t);}for(let i=0;i<16;i++){const t=performance.now();await w.advance(1);const p=performance.now();await w.snapshot();publication.push(performance.now()-p);combined.push(performance.now()-t);if(w.metadata?.publication)encodes.push(w.metadata.publication);}return{step,publication,combined,encodes,save:await w.capture()};},ticks);
   const identity=await page.evaluate(()=>__pairedWorker.ready);if(name==='packet')assert.equal(identity.transport,'packet-v3');if(name==='projection')assert.equal(identity.transport,'projection-v1');if(name==='numeric')assert.equal(identity.transport,'numeric-v1');await workerClient.send('HeapProfiler.collectGarbage');const workerHeapAfter=await workerClient.send('Runtime.getHeapUsage');const digest=hash(result.save);if(expected===null)expected=digest;assert.equal(digest,expected,'Every saved field, solver and RNG agree for paired fixed work.');delete result.save;assert.deepEqual(errors,[]);
   report.cases.push({pair,name,identity,workerHeapBefore,workerHeapAfter,sha256:digest,...result,stepMs:summary(result.step),publicationMs:summary(result.publication),combinedMs:summary(result.combined)});persist();console.log(JSON.stringify({pair,name,stepMs:report.cases.at(-1).stepMs.median,publicationMs:report.cases.at(-1).publicationMs.median,combinedMs:report.cases.at(-1).combinedMs.median}));
  }
 }
 const aggregate=name=>{const rows=report.cases.filter(r=>r.name===name);return{stepMs:summary(rows.flatMap(r=>r.step)),publicationMs:summary(rows.flatMap(r=>r.publication)),combinedMs:summary(rows.flatMap(r=>r.combined))};};report.aggregate=Object.fromEntries(pages.map(p=>[p.name,aggregate(p.name)]));
 report.complete=true;persist();
}catch(error){report.failure=error.stack;persist();throw error;}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
