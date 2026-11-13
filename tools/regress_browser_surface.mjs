import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';import {sourceManifest} from './engine_evidence.mjs';import {createStaticServer} from './serve.mjs';
const server=createStaticServer({root:path.resolve('.')});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const ownBase='http://127.0.0.1:'+server.address().port+'/';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf094/browser-surface';fs.mkdirSync(out,{recursive:true});const {browser}=await launchBrowser(),report={provenance:sourceManifest(),cases:[],complete:false};const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v,serial=v=>JSON.stringify(canonical(v));
try{
 for(const app of ['modular','standalone']){
  const {page,errors}=await openAppPage(browser);try{
   await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});const url=new URL(app==='standalone'?'Voidfront_Ancients_Ascendant.html?execution=sync':'modular/index.html?execution=sync',ownBase);await gotoApp(page,url.href);await waitAppReady(page);if(app==='standalone')await page.setOfflineMode(true);
   const fixture=await page.evaluate(prepareFleetBattle,256);assert.equal(fixture.ships,256);
   const boot=await page.evaluate(async()=>{
    const g=vf(),initial=await g.__v3.capture(),r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]} ]));
    const embedded=new Map([...document.scripts].filter(s=>s.dataset.vfModule).map(s=>[s.dataset.vfModule,s.textContent])),sources=await Promise.all(VFEngine.workerModules.map(async name=>{if(embedded.has(name))return embedded.get(name);const response=await fetch(new URL(name,document.baseURI));if(!response.ok)throw Error('Missing worker source '+name);return response.text();}));
    const prefix='globalThis.window=globalThis;globalThis.OffscreenCanvas=undefined;globalThis.__vfNoCanvasFixture=true;\n',source=prefix+sources.join('\n;\n')+'\nVFEngine.runWorker();';globalThis.__surfaceClients=[];
    for(const missing of [false,true]){const client=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},search:location.search,allowFallback:false,...(missing?{workerSource:async()=>source}:{})});await client.load(initial);__surfaceClients.push(client);}
    return __surfaceClients.map(c=>c.ready);
   });assert(boot.every(r=>r.execution==='worker'&&r.documentAvailable===false));
   const realms=[];for(const worker of page.workers()){const r=await worker.client.send('Runtime.evaluate',{expression:'({forced:globalThis.__vfNoCanvasFixture===true,canvas:typeof OffscreenCanvas,document:typeof document})',returnByValue:true});assert(!r.exceptionDetails);realms.push(r.result.value);}assert(realms.some(r=>r.forced&&r.canvas==='undefined'&&r.document==='undefined'));
   const checkpoints=[];for(const ticks of [60,60]){const saves=await page.evaluate(async ticks=>{const values=[];for(const client of __surfaceClients){await client.advance(ticks);await client.snapshot();values.push(await client.capture());}return values;},ticks);assert.equal(serial(saves[0]),serial(saves[1]));checkpoints.push({tick:await page.evaluate(async()=>(await __surfaceClients[0].barrier()).tick),fullSaveExact:true});}
   await page.evaluate(()=>{for(const client of __surfaceClients)client.close();});assert.deepEqual(errors,[]);report.cases.push({app,fixture,boot,realms,checkpoints,offline:app==='standalone',errors});console.log('PASS '+app+' actual worker without document/OffscreenCanvas matches normal worker through120ticks');
  }finally{await page.close();}
 }
 report.complete=true;fs.writeFileSync(path.join(out,'browser-surface.json'),JSON.stringify(report,null,2)+'\n');
}catch(error){report.failure=error.stack;fs.writeFileSync(path.join(out,'browser-surface.json'),JSON.stringify(report,null,2)+'\n');throw error;}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
