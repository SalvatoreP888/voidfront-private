// Player entry points must enable V2 and preview a new battle before replacing
// the current one. Exercise actual selects/buttons in modular and standalone.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const appUrl=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const filename=process.env.VF_EVIDENCE_NAME||'vf044-v2-selection.json';
if(!/^[\w-]+\.json$/.test(filename))throw Error('Invalid evidence filename');
const mark=()=>page.evaluate(()=>{const t=vf().__test;globalThis.selectionCheckpoint={ships:t.state().ships.slice(),rng:t.rngState(),tick:t.state().tick,edition:vf().__v2.configuration().edition};});
const intact=()=>page.evaluate(()=>{const t=vf().__test,a=selectionCheckpoint,s=t.state();return a.tick===s.tick&&a.rng===t.rngState()&&a.edition===vf().__v2.configuration().edition&&a.ships.length===s.ships.length&&a.ships.every((ship,i)=>ship===s.ships[i]);});
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1440,height:1000});await gotoApp(page,appUrl);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(()=>{vf().__test.pause(true);vf().__test.setUXV2(true);});await page.click('[data-command-tab="settings"]');
 const enabled=await page.evaluate(()=>{const option=document.querySelector('#hullStyle option[value="v2"]');return!!option&&!document.getElementById('hullStyle').disabled&&!option.disabled;});
 check('Hull geometry allows selecting V2',enabled);if(!enabled)throw Error('V2 option is disabled');
 await mark();await page.focus('#hullStyle');await page.select('#hullStyle','v2');await page.waitForFunction(()=>document.getElementById('v2Dialog').open);
 check('Hull geometry opens New battle with V2 selected',await page.evaluate(()=>document.getElementById('v2Edition').value==='v2'&&!document.getElementById('v2PanelSetup').hidden));
 check('Selecting V2 preserves the existing fight before Start',await intact());
 await page.keyboard.press('Escape');check('Cancel restores the current hull choice and selector focus',await intact()&&await page.evaluate(()=>document.getElementById('hullStyle').value==='rebuilt'&&document.activeElement.id==='hullStyle'));
 await page.click('#v2Workspace');check('Header V2 Preview selects V2 directly',await page.evaluate(()=>document.getElementById('v2Edition').value==='v2'&&!document.getElementById('v2PanelSetup').hidden));
 await page.focus('#v2Edition');await page.keyboard.press('Home');const choseV1=await page.$eval('#v2Edition',select=>select.value==='v1');await page.keyboard.press('End');
 check('Game version allows either edition by keyboard without changing the battle',choseV1&&await page.$eval('#v2Edition',select=>select.value==='v2')&&await intact());
 await page.click('#v2Start');await page.waitForFunction(()=>!document.getElementById('v2Dialog').open);await page.evaluate(()=>vf().__test.pause(true));
 check('Start launches real V2 hulls and updates the current choice',await page.evaluate(()=>vf().__v2.configuration().edition==='v2'&&vf().__test.state().ships.every(s=>s.model.assetVersion===2)&&document.getElementById('hullStyle').value==='v2'));
 await page.reload({waitUntil:'load'});await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 check('Remembered V2 preferences leave the hull selector enabled on reload',await page.evaluate(()=>vf().__v2.configuration().edition==='v2'&&!document.getElementById('hullStyle').disabled&&!document.querySelector('#hullStyle option[value="v2"]').disabled&&document.getElementById('hullStyle').value==='v2'));
 await page.click('[data-command-tab="settings"]');await mark();await page.focus('#hullStyle');await page.select('#hullStyle','legacy');await page.waitForFunction(()=>document.getElementById('v2Dialog').open);
 check('Choosing older hulls from V2 opens V1 setup before resetting',await intact()&&await page.evaluate(()=>document.getElementById('v2Edition').value==='v1'));
 await page.keyboard.press('Escape');check('Cancelling V1 keeps the V2 battle intact',await intact()&&await page.evaluate(()=>document.getElementById('hullStyle').value==='v2'));
 await page.select('#hullStyle','legacy');await page.waitForFunction(()=>document.getElementById('v2Dialog').open);await page.click('#v2Start');await page.waitForFunction(()=>!document.getElementById('v2Dialog').open);await page.evaluate(()=>vf().__test.pause(true));
 check('Confirmed V1 switch applies the selected legacy geometry',await page.evaluate(()=>vf().__v2.configuration().edition==='v1'&&vf().__v2.rules().art==='legacy'&&document.getElementById('hullStyle').value==='legacy'&&vf().__test.state().ships.every(s=>s.model.assetVersion!==2)));
 await page.click('[data-command-tab="settings"]');await page.select('#hullStyle','rebuilt');
 check('Existing V1 art changes still apply normally',await page.evaluate(()=>vf().__v2.configuration().edition==='v1'&&vf().__v2.rules().art==='rebuilt'&&!document.getElementById('v2Dialog').open));
 await page.evaluate(()=>vf().__test.step(30));check('Battle remains finite with a valid roster',await page.evaluate(()=>vf().__test.invariants().finite&&vf().__test.rosterAudit().mismatches.length===0));
 check('No console or page errors',errors.length===0,errors.join(' | '));summary('V2 selection');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
 const modules=Object.fromEntries(['03-main.js','08-v2-ui.js'].map(name=>[name,hash(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url)))]));
 fs.writeFileSync(new URL('./perf_evidence/'+filename,import.meta.url),JSON.stringify({capturedAt:new Date().toISOString(),label:'software CPU/Canvas; V2 entry point regression',base:appUrl,browser:await browser.version(),args,modules,bundleSHA256:process.env.VF_APP_PATH?hash(fs.readFileSync(new URL('../Voidfront_Ancients_Ascendant.html',import.meta.url))):null,errors,result:{fails:reporter.fails,skips:reporter.skips,completed,fatalError}},null,2)+'\n');
 await browser.close();
}
applyExit();
