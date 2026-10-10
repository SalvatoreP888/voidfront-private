// Failure-first import isolation, worker recovery and reachable mobile action.
// Run serially with other browser suites (software CPU/Canvas functional gate).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,evidencePath} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'vf-import-ui-')),results=[];
const appUrl=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const capture=()=>page.evaluate(async()=>VFSaveCodec.encode(await vf().__v2.capture()));
const upload=async file=>{await(await page.$('#v2Import')).uploadFile(file);};
const idle=()=>page.waitForFunction(()=>!document.getElementById('v2Dialog').hasAttribute('aria-busy'),{timeout:60000});
const saveResult=async label=>{const state=await page.evaluate(()=>({message:document.getElementById('v2WorkStatus').textContent,error:document.getElementById('v2WorkStatus').dataset.error,input:document.getElementById('v2Import').value,open:document.getElementById('v2Dialog').open,...vf().__v2UI.compression()}));results.push({label,...state});return state;};
try{
 await gotoApp(page,appUrl);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const before=await capture();
 const forwarding=await page.evaluate(async text=>{let rejected=false;try{await vf().__v2.load(text,{importLimits:{maxDecodedBytes:1}});}catch(error){rejected=error.code==='VF_SAVE_LIMIT';}return rejected;},before);
 check('Direct load honors caller budgets before touching the battle',forwarding&&await capture()===before);
 const plain=path.join(folder,'valid.json'),gzip=path.join(folder,'valid.vfb'),bomb=path.join(folder,'expansion.vfb');fs.writeFileSync(plain,before);fs.writeFileSync(gzip,gzipSync(before));fs.writeFileSync(bomb,gzipSync('x'.repeat(2*1048576)));
 await page.click('#v2Workspace');await page.click('#v2TabSaves');
 await page.evaluate(()=>vf().__v2UI.importLimits({maxInputBytes:32}));await upload(plain);await idle();const inputLimited=await saveResult('input');
 check('Oversized input rejects before read, clears file selection and retains battle',inputLimited.error==='true'&&inputLimited.message.includes('input byte limit')&&inputLimited.open&&inputLimited.input===''&&await capture()===before);
 await page.evaluate(()=>vf().__v2UI.importLimits({maxOutputBytes:1024}));await upload(bomb);await idle();const expanded=await saveResult('gzip-expansion');
 check('Streamed gzip budget rejects expansion and retains battle',expanded.error==='true'&&expanded.message.includes('byte limit')&&expanded.open&&expanded.input===''&&await capture()===before);
 await page.evaluate(()=>vf().__v2UI.importLimits({maxDecodedBytes:1}));await upload(gzip);await idle();const arrays=await saveResult('decoded-arrays');
 check('Aggregate decoded arrays reject before load and retain battle',arrays.error==='true'&&arrays.message.includes('Decoded hull arrays')&&await capture()===before);
 await page.evaluate(()=>vf().__v2UI.importLimits(VFSaveCodec.IMPORT_LIMITS));
 // Terminate the existing worker by beginning and cancelling a hung input read.
 await page.evaluate(()=>{window.__fileStream=File.prototype.stream;File.prototype.stream=function(){return new ReadableStream({start(){},cancel(){window.__readCancelled=true;}});};});
 await upload(gzip);await page.waitForFunction(()=>document.getElementById('v2Dialog').hasAttribute('aria-busy'));await page.click('#v2CancelImport');await idle();
 await page.evaluate(()=>{File.prototype.stream=window.__fileStream;delete window.__fileStream;});const readingCancelled=await saveResult('cancel-read');
 check('Cancel aborts a pending input read and keeps the full battle',readingCancelled.error==='false'&&readingCancelled.message.includes('cancelled')&&!readingCancelled.worker&&!readingCancelled.pending&&await page.evaluate(()=>window.__readCancelled===true)&&await capture()===before);
 // Transfer ownership, then intentionally hold the worker request until Cancel.
 await page.evaluate(()=>{window.__Worker=window.Worker;window.Worker=class extends window.__Worker{postMessage(message,transfer){if(message.kind==='import'){structuredClone(message,{transfer});return;}return super.postMessage(message,transfer);}};});
 await upload(gzip);await page.waitForFunction(()=>vf().__v2UI.compression().pending===1);await page.click('#v2CancelImport');await idle();await page.evaluate(()=>window.Worker=window.__Worker);const transferredCancelled=await saveResult('cancel-transfer');
 check('Cancel disposes transferred worker jobs and resets worker readiness',transferredCancelled.error==='false'&&transferredCancelled.message.includes('cancelled')&&!transferredCancelled.worker&&!transferredCancelled.pending&&await capture()===before);
 // An actual transferred task fails asynchronously; fresh subsequent jobs work.
 await page.evaluate(()=>{window.Worker=class extends window.__Worker{postMessage(message,transfer){super.postMessage(message,transfer);if(message.kind==='import')queueMicrotask(()=>this.dispatchEvent(new ErrorEvent('error',{message:'Injected worker failure',cancelable:true})));}};});
 await upload(gzip);await idle();await page.evaluate(()=>window.Worker=window.__Worker);const workerFailed=await saveResult('worker-failure');
 check('A worker failure after transfer retains battle and permits retry',workerFailed.error==='true'&&workerFailed.message.includes('worker failed')&&!workerFailed.worker&&!workerFailed.pending&&await capture()===before);
 await upload(gzip);await page.waitForFunction(()=>!document.getElementById('v2Dialog').open,{timeout:60000});
 check('A future gzip import succeeds with complete state after failure and cancellation',await capture()===before&&await page.evaluate(()=>vf().__test.state().paused&&vf().__v2UI.compression().pending===0));
 await page.click('#v2Workspace');await page.click('#v2TabSaves');await upload(plain);await page.waitForFunction(()=>!document.getElementById('v2Dialog').open,{timeout:60000});
 check('Plain JSON import preserves the complete state',await capture()===before);
 await page.click('#v2Workspace');await page.click('#v2TabSetup');await page.setViewport({width:390,height:844});
 const mobile=await page.evaluate(()=>{const d=document.getElementById('v2Dialog'),body=d.querySelector('.v2-work-body'),button=document.getElementById('v2StartMobile'),dr=d.getBoundingClientRect(),br=button.getBoundingClientRect(),wr=body.getBoundingClientRect();return{visible:br.top>=dr.top&&br.bottom<=dr.bottom&&br.width>0,inside:wr.bottom<=br.top,scrollable:body.scrollHeight>body.clientHeight,overflow:d.scrollWidth>d.clientWidth+1};});
 await page.screenshot({path:path.join(folder,'mobile-setup.png')});
 fs.mkdirSync(process.env.VF_EVIDENCE_DIR||folder,{recursive:true});fs.copyFileSync(path.join(folder,'mobile-setup.png'),path.join(process.env.VF_EVIDENCE_DIR||folder,'mobile-setup.png'));
 check('Mobile Start action is visible from initial setup and leaves fields in a separate scroller',mobile.visible&&mobile.inside&&mobile.scrollable&&!mobile.overflow,JSON.stringify(mobile));
 const fields=await page.evaluate(()=>{const body=document.querySelector('.v2-work-body');return['v2Defender','v2Attacker','v2Seed'].map(id=>{const input=document.getElementById(id);input.scrollIntoView({block:'center'});const r=input.getBoundingClientRect(),b=body.getBoundingClientRect();return r.top>=b.top&&r.bottom<=b.bottom;});});
 check('Both factions and seed can be scrolled fully into view without action overlap',fields.every(Boolean),JSON.stringify(fields));
 await page.evaluate(()=>document.getElementById('v2Seed').value='-1');await page.click('#v2StartMobile');
 check('Mobile Start retains native form validation',await page.evaluate(()=>document.getElementById('v2Dialog').open&&!document.getElementById('v2Seed').checkValidity()));
 await page.evaluate(()=>document.getElementById('v2Seed').value='12345');await page.click('#v2StartMobile');await page.waitForFunction(()=>!document.getElementById('v2Dialog').open,{timeout:60000});
 check('Mobile action submits the existing battle form',await page.evaluate(()=>vf().__v2.configuration().seed===12345));
 await page.setViewport({width:1440,height:1000});await page.click('#v2Workspace');const desktop=await page.evaluate(()=>({mobile:getComputedStyle(document.getElementById('v2MobileActions')).display,normal:getComputedStyle(document.getElementById('v2Start')).display}));
 check('Desktop keeps the original inline Start action',desktop.mobile==='none'&&desktop.normal!=='none');
 check('Zero page and console errors',errors.length===0,errors.join(' | '));summary('Import isolation/mobile regress');
 fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME||'review-import-ui.json'),JSON.stringify({label:'software CPU/Canvas functional checks',appUrl,args,browser:await browser.version(),mobile,fields,desktop,results,errors,result:{fails:reporter.fails,skips:reporter.skips}},null,2)+'\n');
}finally{await browser.close();fs.rmSync(folder,{recursive:true,force:true});}
applyExit();
