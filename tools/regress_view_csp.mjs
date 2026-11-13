import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {createStaticServer} from './serve.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
import {sourceManifest} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf086/csp';fs.mkdirSync(out,{recursive:true});
const policy="script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:";
const server=createStaticServer({root:path.resolve('.')});server.prependListener('request',(_request,response)=>response.setHeader('Content-Security-Policy',policy));
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const {browser}=await launchBrowser([],{protocolTimeout:300000}),report={provenance:sourceManifest(),policy,cases:[],complete:false};
try{
 for(const distribution of ['modular/index.html','Voidfront_Ancients_Ascendant.html']){
  const {page,errors}=await openAppPage(browser);await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;globalThis.__viewCsp=[];document.addEventListener('securitypolicyviolation',event=>__viewCsp.push({directive:event.effectiveDirective,blockedURI:event.blockedURI,disposition:event.disposition}));});
  await gotoApp(page,`http://127.0.0.1:${server.address().port}/${distribution}?execution=sync`);await waitAppReady(page);await page.evaluate(prepareFleetBattle,64);
  const row=await page.evaluate(async()=>{
   const g=vf();g.__test.step(20);const save=await g.__v3.capture(),r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));
   const cases=[];
   for(const execution of ['worker','main']){
    const host=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},execution,search:'?transport=packed-v1&view=schema-v1'});
    try{await host.load(save);await host.advance(10);const view=await host.snapshot(),captured=await host.capture(),before=JSON.stringify(captured);g.__test.render(.5);cases.push({execution:host.ready.execution,programs:host.metadata.viewPrograms,tick:view.tick,finite:view.ships.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.y)),capture:before,readOnly:JSON.stringify(await host.capture())===before});}
    finally{host.close();}
   }
   await new Promise(resolve=>setTimeout(resolve,0));return{cases,violations:__viewCsp};
  });
  assert.equal(row.cases[0].capture,row.cases[1].capture,'Worker and fallback preserve complete saves under CSP.');
  for(const arm of row.cases){assert.equal(arm.programs.backend,'generic-csp-fallback');assert.equal(arm.programs.writers,0);assert.equal(arm.programs.factories,0);assert(arm.finite&&arm.readOnly);delete arm.capture;}
  assert(row.violations.some(v=>v.blockedURI==='eval'&&v.disposition==='enforce'),'A real enforced CSP must reject the optional Function compiler.');
  const expected=errors.filter(error=>/Evaluating a string as JavaScript violates|Refused to evaluate a string as JavaScript/.test(error));assert.deepEqual(errors.filter(error=>!expected.includes(error)),[]);row.expectedCspConsole=expected;report.cases.push({distribution,...row});console.log('PASS '+distribution+': enforced no-eval CSP, actual worker/fallback, exact saves and generic decoder');await page.close();
 }
 report.complete=true;
}catch(error){report.failure=error.stack;throw error;}
finally{fs.writeFileSync(path.join(out,'csp.json'),JSON.stringify(report,null,2)+'\n');await browser.close();await new Promise(resolve=>server.close(resolve));}
