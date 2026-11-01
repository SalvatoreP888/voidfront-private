// Player-facing activation and rollback, real Chromium DOM and Canvas.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,waitAppReady} from './harness.mjs';
const dir=process.env.VF_EVIDENCE_DIR||'_scratch/simulation-next';fs.mkdirSync(dir,{recursive:true});
const {browser}=await launchBrowser();
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1440,height:1000});
 await page.evaluate(()=>{globalThis.vf=()=>document.getElementById('vf');globalThis.__nativeRaf=requestAnimationFrame.bind(globalThis);globalThis.requestAnimationFrame=()=>0;});
 await page.setContent(fs.readFileSync('Voidfront_Ancients_Ascendant.html','utf8'),{waitUntil:'load',timeout:90000});await waitAppReady(page);
 await page.evaluate(()=>{vf().__test.pause(true);vf().__v2UI.open({setup:true});globalThis.requestAnimationFrame=__nativeRaf;});
 assert.equal(await page.$eval('#v2SimulationNext',n=>n.checked),true);await page.screenshot({path:path.join(dir,'simulation-next-setup.png')});
 await page.click('#v2Start');await page.waitForFunction(()=>vf().__simulationNext.status().enabled,{timeout:30000,polling:100});
 const enabled=await page.evaluate(()=>{vf().__test.pause(true);vf().__test.step(120);return{next:vf().__simulationNext.status(),rules:vf().__v3.configuration().rules,finite:vf().__test.invariants().finite};});
 assert.equal(enabled.next.enabled,true);assert.equal(enabled.next.backend,'cpu');assert.equal(enabled.rules.pilots,'tactical');assert.equal(enabled.rules.thrusters,true);assert.equal(enabled.finite,true);
 await page.evaluate(()=>vf().__v2UI.open({setup:true}));assert.equal(await page.$eval('#v2SimulationNext',n=>n.checked),true);
 await page.click('#v2SimulationNext');await page.click('#v2Start');await page.waitForFunction(()=>!vf().__simulationNext.status().enabled,{timeout:30000,polling:100});
 assert.equal(await page.evaluate(()=>vf().__v3.configuration().rules.simulationNext),undefined);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(dir,'simulation-next-ui.json'),JSON.stringify({passed:true,enabled,rollback:true,errors},null,2));console.log('PASS Simulation Next default checkbox starts the unified rule and a new unchecked battle returns to legacy rules.');
}finally{await browser.close();}
