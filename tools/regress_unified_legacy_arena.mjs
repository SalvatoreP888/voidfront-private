// Archived arena continuation: canonical offline inlining, real reference code.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,waitAppReady} from './harness.mjs';
const dir='_scratch/unified';fs.mkdirSync(dir,{recursive:true});const root=process.env.VF_OLD_ARENA_ROOT||'_scratch/vf067/modular';let old=fs.readFileSync(path.join(root,'index.html'),'utf8');
old=old.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,p)=>'<style>\n'+fs.readFileSync(path.join(root,p),'utf8')+'\n</style>').replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>'<script>\n'+fs.readFileSync(path.join(root,p),'utf8')+'\n</script>');
const {browser}=await launchBrowser();const report={reference:'56f3435ae8af4d880cf8948b33dde38794fc5451',scope:'CPU archived arena exact continuation'};const digest=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
try{
 const {page,errors}=await openAppPage(browser);await page.evaluate(()=>{globalThis.vf=()=>document.getElementById('vf');globalThis.requestAnimationFrame=()=>0;});await page.setContent(old,{waitUntil:'load',timeout:90000});await waitAppReady(page);
 const legacy=await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),map:'open-space',scene:undefined,defender:'aegis',attacker:'dominion',seed:79321});t.pause(true);t.step(30);const saved=await v.capture();t.step(120);return{saved,control:await v.capture()};});await page.close();
 const fresh=await openAppPage(browser);await fresh.page.evaluate(()=>{globalThis.vf=()=>document.getElementById('vf');globalThis.requestAnimationFrame=()=>0;});await fresh.page.setContent(fs.readFileSync('Voidfront_Ancients_Ascendant.html','utf8'),{waitUntil:'load',timeout:90000});await waitAppReady(fresh.page);
 const got=await fresh.page.evaluate(async saved=>{const v=vf().__v3,t=vf().__test;await v.load(saved);t.pause(true);const immediate=await v.capture();t.step(120);return{immediate,future:await v.capture(),next:vf().__simulationNext.status(),finite:t.invariants().finite};},legacy.saved);
 Object.assign(report,{roundtrip:digest(legacy.saved)===digest(got.immediate),future:digest(legacy.control)===digest(got.future),digests:{saved:digest(legacy.saved),loaded:digest(got.immediate),expected:digest(legacy.control),actual:digest(got.future)},finite:got.finite,next:got.next,errors:[...errors,...fresh.errors]});
 console.log(JSON.stringify(report,null,2));assert.ok(report.roundtrip&&report.future&&report.finite&&!report.next.enabled&&!report.errors.length);
}finally{fs.writeFileSync(dir+'/legacy-arena-validation.json',JSON.stringify(report,null,2));await browser.close();}
