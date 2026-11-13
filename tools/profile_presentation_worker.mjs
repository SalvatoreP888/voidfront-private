// Instrumented publication investigation, separate from unprofiled comparisons.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
import {sourceManifest,summary,sha256,browserRuntimeIdentity} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf076/publication-profile',transport=process.env.VF_FLEET_TRANSPORT||'retained-v1',size=Number(process.env.VF_FLEET_SHIPS||1024),ticks=Number(process.env.VF_PUBLICATION_TICKS||30),publication=process.env.VF_PUBLICATION_STORAGE||'default';
assert(['default','fresh'].includes(publication));
assert(Number.isInteger(ticks)&&ticks>=10&&ticks<=600);fs.mkdirSync(out,{recursive:true});
const {browser,args}=await launchBrowser([],{protocolTimeout:600000}),report={label:'Instrumented publication diagnostic; not performance adoption or hardware qualification',provenance:sourceManifest(),transport,publication,size,ticks,args,browser:await browser.version(),complete:false};
try{
 report.browserRuntime=await browserRuntimeIdentity(browser);
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 const url=new URL(resolveBaseUrl());url.searchParams.set('execution','sync');url.searchParams.set('transport',transport);if(publication==='fresh')url.searchParams.set('publication','fresh');await gotoApp(page,url.href);await waitAppReady(page);
 report.fixture=await page.evaluate(prepareFleetBattle,size);
 report.identity=await page.evaluate(async()=>{
  vf().__test.step(20);const save=await vf().__v3.capture(),r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));
  globalThis.__publicationWorker=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},search:location.search});await __publicationWorker.load(save);await __publicationWorker.snapshot();await __publicationWorker.snapshot();return __publicationWorker.ready;
 });
 assert.equal(page.workers().length,1);assert.equal(report.identity.transport,transport);
 const client=page.workers()[0].client;await client.send('Profiler.enable');await client.send('Profiler.start');
 report.samples=await page.evaluate(async ticks=>{const samples=[];for(let i=0;i<ticks;i++){await __publicationWorker.advance(1);const at=performance.now();await __publicationWorker.snapshot();samples.push({roundTripMs:performance.now()-at,...__publicationWorker.metadata});}return samples;},ticks);
 const profile=await client.send('Profiler.stop');fs.writeFileSync(path.join(out,'worker.cpuprofile'),JSON.stringify(profile.profile));
 report.groups=await page.evaluate(()=>__publicationWorker.call('transportDiagnostic'));
 report.readMs=summary(report.samples.map(row=>row.publication.readMs));report.encodeMs=summary(report.samples.map(row=>row.publication.encodeMs));report.roundTripMs=summary(report.samples.map(row=>row.roundTripMs));
 report.capture=await page.evaluate(async()=>{const before=await __publicationWorker.capture();for(let i=0;i<4;i++)await __publicationWorker.snapshot();return{before,after:await __publicationWorker.capture()};});
 assert.deepEqual(report.capture.before,report.capture.after,'Publication cannot change any saved field, RNG or solver.');report.captureSHA256=sha256(JSON.stringify(report.capture.before));delete report.capture;assert.deepEqual(errors,[]);report.errors=errors;report.complete=true;
 console.log(JSON.stringify({complete:true,readMs:report.readMs,encodeMs:report.encodeMs,roundTripMs:report.roundTripMs,transport:report.samples.at(-1).transport},null,2));
}catch(error){report.failure=error.stack;throw error;}
finally{fs.writeFileSync(path.join(out,'publication-profile.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
